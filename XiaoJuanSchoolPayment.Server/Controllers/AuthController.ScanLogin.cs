using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.IdentityModel.Tokens;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services.Security;
using XiaoJuanSchoolPayment.Server.Services.WeChat;

namespace MyProject.Controllers
{
  /// <summary>
  /// 微信扫码登录官网 and 员工微信一键登录 (user request 2026-12-04: "可以做扫码登陆，那么顾问可以也做扫码登陆吗").
  ///
  /// The website shows a one-time 小程序码 (scene q=TICKET). Whoever is signed in to the mini program on the phone that scans it
  /// confirms there, and the browser that asked for the code is signed in to that same account: a student lands on 学员中心,
  /// an employee on the employee backend. Tickets live 3 minutes in memory only; the browser polls with a secret that never
  /// leaves it, so seeing the code on screen is not enough to take the login. Employees bind their WeChat once on the mini
  /// program's staff page, after which 微信一键登录 signs them in there without a password.
  /// </summary>
  public partial class AuthController
  {
    private static readonly TimeSpan ScanLoginLifetime = TimeSpan.FromMinutes(3);
    // No look-alike characters, so a ticket survives being read aloud in a support call.
    private const string ScanLoginAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    private const string ScanWaiting = "waiting", ScanScanned = "scanned", ScanConfirmed = "confirmed", ScanCancelled = "cancelled",
      ScanExpired = "expired", ScanUsed = "used";

    private sealed class ScanLoginTicket
    {
      public required byte[] SecretHash { get; init; }
      public required DateTime ExpiresAt { get; init; }
      public string State { get; set; } = ScanWaiting;
      public string? UserId { get; set; }
    }

    private static string ScanLoginKey(string ticket) => "scan-login:" + ticket;

    /// <summary>A plain grey 1×1 PNG, shown instead of the 小程序码 in Development only.</summary>
    private static readonly byte[] DevelopmentStandInPng = Convert.FromBase64String(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGM4AwAAzgDN1GaQsAAAAABJRU5ErkJggg==");

    private ScanLoginTicket? FindScanTicket(string ticket)
    {
      if (string.IsNullOrWhiteSpace(ticket) || ticket.Length > 40) return null;
      return _memoryCache.TryGetValue(ScanLoginKey(ticket.Trim()), out ScanLoginTicket? found) && found != null && found.ExpiresAt > DateTime.UtcNow
        ? found
        : null;
    }

    /// <summary>A new code for the login page. 503 with a message when WeChat is not set up or the mini program page is not out yet.</summary>
    [AllowAnonymous]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    [HttpPost("qr-login")]
    public async Task<IActionResult> CreateScanLogin([FromServices] WeChatCodeClient codes, CancellationToken cancellationToken)
    {
      // Development has no WeChat: a stand-in image lets the whole flow be tried with the scan and confirm calls by hand.
      var standIn = !codes.Enabled && _environment.IsDevelopment();
      if (!codes.Enabled && !standIn) return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "微信扫码登录暂未开通，请用账号密码登录。" });
      var ticket = RandomNumberGenerator.GetString(ScanLoginAlphabet, 24);
      var secret = Base64UrlEncoder.Encode(RandomNumberGenerator.GetBytes(32));
      var image = standIn ? DevelopmentStandInPng : await codes.ScanLoginCodeAsync(ticket, cancellationToken);
      if (image == null)
      {
        return StatusCode(StatusCodes.Status503ServiceUnavailable,
          new { message = "微信扫码登录还没开通（要等小程序新版本发布），请先用账号密码登录。" });
      }
      var expiresAt = DateTime.UtcNow.Add(ScanLoginLifetime);
      _memoryCache.Set(ScanLoginKey(ticket),
        new ScanLoginTicket { SecretHash = SHA256.HashData(Encoding.UTF8.GetBytes(secret)), ExpiresAt = expiresAt },
        new DateTimeOffset(expiresAt.AddMinutes(1), TimeSpan.Zero));
      return Ok(new ScanLoginCreatedDTO
      {
        Ticket = ticket,
        Secret = secret,
        Image = "data:image/png;base64," + Convert.ToBase64String(image),
        ExpiresAt = expiresAt,
      });
    }

    /// <summary>
    /// Polled by the browser that asked for the code. Answers waiting, scanned, cancelled or expired; once the phone confirmed,
    /// answers confirmed with the same login as the password form, a single time.
    /// </summary>
    [AllowAnonymous]
    [HttpPost("qr-login/status")]
    public async Task<ActionResult<ScanLoginStatusDTO>> ScanLoginStatus(ScanLoginPollDTO request)
    {
      var ticket = FindScanTicket(request.Ticket);
      // A wrong secret reads like an expired code, so a ticket seen on screen tells nothing.
      if (ticket == null || !CryptographicOperations.FixedTimeEquals(ticket.SecretHash, SHA256.HashData(Encoding.UTF8.GetBytes(request.Secret ?? ""))))
      {
        return Ok(new ScanLoginStatusDTO { State = ScanExpired });
      }

      string state;
      string? userId;
      lock (ticket)
      {
        state = ticket.State;
        userId = ticket.UserId;
        if (state == ScanConfirmed) ticket.State = ScanUsed;
      }
      if (state == ScanUsed) return Ok(new ScanLoginStatusDTO { State = ScanExpired });
      if (state != ScanConfirmed) return Ok(new ScanLoginStatusDTO { State = state });

      _memoryCache.Remove(ScanLoginKey(request.Ticket.Trim()));
      var user = userId == null ? null : await _userManager.FindByIdAsync(userId);
      if (user == null || user.DeactivatedAt != null)
      {
        return Ok(new ScanLoginStatusDTO { State = ScanCancelled, Message = "这个账号已停用，请联系管理员。" });
      }
      return Ok(new ScanLoginStatusDTO { State = ScanConfirmed, Login = await CreateTokenAsync(user) });
    }

    /// <summary>The mini program opened the code: says whose account the computer will be signed in to, before the person confirms.</summary>
    [Authorize]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    [HttpPost("qr-login/scan")]
    public async Task<ActionResult<ScanLoginAccountDTO>> ScanLoginScan(ScanLoginTicketDTO request)
    {
      var (user, error) = await ScanLoginUserAsync();
      if (user == null) return error!;
      var ticket = FindScanTicket(request.Ticket);
      if (ticket == null) return StatusCode(StatusCodes.Status410Gone, new { message = "二维码已过期，请在电脑上刷新二维码再扫一次。" });
      lock (ticket)
      {
        var mine = ticket.State == ScanScanned && ticket.UserId == user.Id;
        if (ticket.State != ScanWaiting && !mine) return Conflict(new { message = "这个二维码已经用过了，请在电脑上刷新二维码再扫一次。" });
        ticket.State = ScanScanned;
        ticket.UserId = user.Id;
      }
      var roles = await _userManager.GetRolesAsync(user);
      return Ok(new ScanLoginAccountDTO
      {
        Name = string.Join(" ", new[] { user.FirstName, user.LastName }.Where(x => !string.IsNullOrWhiteSpace(x))),
        Role = roles.Contains("Admin") ? "老板" : roles.Contains("Manager") ? "管理" : roles.Contains("Staff") ? "顾问"
          : roles.Contains("Agent") ? "代理" : "学员",
      });
    }

    [Authorize]
    [HttpPost("qr-login/confirm")]
    public async Task<IActionResult> ScanLoginConfirm(ScanLoginTicketDTO request)
    {
      var (user, error) = await ScanLoginUserAsync();
      if (user == null) return error!;
      var ticket = FindScanTicket(request.Ticket);
      if (ticket == null) return StatusCode(StatusCodes.Status410Gone, new { message = "二维码已过期，请在电脑上刷新二维码再扫一次。" });
      lock (ticket)
      {
        if (ticket.State != ScanScanned || ticket.UserId != user.Id) return Conflict(new { message = "这个二维码已经用过了，请在电脑上刷新二维码再扫一次。" });
        ticket.State = ScanConfirmed;
      }
      _logger.LogInformation("Website scan login confirmed on the phone of user {UserId}", user.Id);
      return Ok(new { message = "已确认，电脑上马上就登录了。" });
    }

    [Authorize]
    [HttpPost("qr-login/cancel")]
    public IActionResult ScanLoginCancel(ScanLoginTicketDTO request)
    {
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      var ticket = FindScanTicket(request.Ticket);
      if (ticket != null)
      {
        lock (ticket)
        {
          if (ticket.State == ScanScanned && ticket.UserId == userId) ticket.State = ScanCancelled;
        }
      }
      return NoContent();
    }

    private async Task<(SchoolUser? User, ActionResult? Error)> ScanLoginUserAsync()
    {
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      var user = string.IsNullOrEmpty(userId) ? null : await _userManager.FindByIdAsync(userId);
      if (user == null) return (null, Unauthorized(new { message = "请先在小程序里登录。" }));
      if (user.DeactivatedAt != null) return (null, Unauthorized(new { message = "该账号已停用，请联系管理员。" }));
      return (user, null);
    }

    // ================= 员工微信一键登录 =================

    /// <summary>Whether this employee's WeChat signs them in to the mini program (and so to the website by scanning) without a password.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("wechat-login/bind")]
    public async Task<ActionResult<StaffWeChatLoginDTO>> StaffWeChatLogin([FromServices] WeChatApiClient weChat)
    {
      var (user, error) = await ScanLoginUserAsync();
      if (user == null) return error!;
      return Ok(new StaffWeChatLoginDTO { Available = weChat.Enabled, Bound = user.WeChatLoginOpenId != null });
    }

    /// <summary>Binds the WeChat that sends this wx.login code to the signed-in employee, for 微信一键登录 from then on.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    [HttpPost("wechat-login/bind")]
    public async Task<ActionResult<StaffWeChatLoginDTO>> BindStaffWeChatLogin(
      [FromBody] WeChatLoginRequestDTO request, [FromServices] WeChatApiClient weChat, CancellationToken cancellationToken)
    {
      var (user, error) = await ScanLoginUserAsync();
      if (user == null) return error!;
      if (!weChat.Enabled) return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "微信登录暂未开通。" });
      var openId = await weChat.GetOpenIdAsync(request.Code.Trim(), cancellationToken);
      if (openId == null) return BadRequest(new { message = "微信登录已过期，请再点一次。" });
      if (user.WeChatLoginOpenId == openId) return Ok(new StaffWeChatLoginDTO { Available = true, Bound = true });
      if (await _userManager.Users.AnyAsync(x => x.WeChatLoginOpenId == openId && x.Id != user.Id, cancellationToken))
      {
        return Conflict(new { message = "这个微信已经绑定了另一个账号（可能是测试用的学员账号），不能再绑定员工账号。请联系老板处理。" });
      }
      user.WeChatLoginOpenId = openId;
      var updated = await _userManager.UpdateAsync(user);
      if (!updated.Succeeded) return StatusCode(StatusCodes.Status500InternalServerError, new { message = "绑定失败，请稍后再试。" });
      _logger.LogInformation("Employee {UserId} turned on WeChat sign-in", user.Id);
      return Ok(new StaffWeChatLoginDTO { Available = true, Bound = true });
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpDelete("wechat-login/bind")]
    public async Task<ActionResult<StaffWeChatLoginDTO>> UnbindStaffWeChatLogin([FromServices] WeChatApiClient weChat)
    {
      var (user, error) = await ScanLoginUserAsync();
      if (user == null) return error!;
      if (user.WeChatLoginOpenId != null)
      {
        user.WeChatLoginOpenId = null;
        var updated = await _userManager.UpdateAsync(user);
        if (!updated.Succeeded) return StatusCode(StatusCodes.Status500InternalServerError, new { message = "关闭失败，请稍后再试。" });
        _logger.LogInformation("Employee {UserId} turned off WeChat sign-in", user.Id);
      }
      return Ok(new StaffWeChatLoginDTO { Available = weChat.Enabled, Bound = false });
    }
  }
}

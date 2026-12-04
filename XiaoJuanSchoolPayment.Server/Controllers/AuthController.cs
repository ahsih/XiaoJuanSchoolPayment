using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.IdentityModel.Tokens;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Notifications;
using XiaoJuanSchoolPayment.Server.Services.Security;

namespace MyProject.Controllers
{
  [ApiController]
  [Route("auth")]
  public partial class AuthController : ControllerBase
  {
    private readonly UserManager<SchoolUser> _userManager;
    private readonly SignInManager<SchoolUser> _signInManager;
    private readonly AppDbContext _context;
    private readonly IConfiguration _config;
    private readonly IMemoryCache _memoryCache;
    private readonly IAccountEmailService _accountEmailService;
    private readonly JwtSigningKey _jwtSigningKey;
    private readonly IWebHostEnvironment _environment;
    private readonly ILogger<AuthController> _logger;

    /// <summary>
    /// Every sign-in lasts 30 days (owner decision 2026-12-04: the production server's Jwt__ExpiresInMinutes=60 made employees sign
    /// in again after every idle hour). Jwt:ExpiresInMinutes is no longer read. A password change or reset, an employee-type change
    /// and deactivation still revoke a token at once through the security stamp.
    /// </summary>
    private const double TokenLifetimeMinutes = 30 * 24 * 60;

    private readonly EmployeeNotifier _notifier;

    public AuthController(
      UserManager<SchoolUser> userManager,
      SignInManager<SchoolUser> signInManager,
      AppDbContext context,
      IConfiguration config,
      IMemoryCache memoryCache,
      IAccountEmailService accountEmailService,
      JwtSigningKey jwtSigningKey,
      IWebHostEnvironment environment,
      ILogger<AuthController> logger,
      EmployeeNotifier notifier)
    {
      _notifier = notifier;
      _userManager = userManager;
      _signInManager = signInManager;
      _context = context;
      _config = config;
      _memoryCache = memoryCache;
      _accountEmailService = accountEmailService;
      _jwtSigningKey = jwtSigningKey;
      _environment = environment;
      _logger = logger;
    }

        [AllowAnonymous]
        [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
        [HttpPost("register")]
        public async Task<IActionResult> Register(SchoolUserDTO request, CancellationToken cancellationToken)
        {
            if (!AccountIdentifier.TryCreate(request.Email, out var email, out var emailError)
              || email == null
              || email.Type != "Email")
            {
                return BadRequest(emailError ?? "邮箱格式不正确。");
            }

            if (await email.FindUserAsync(_userManager, _context) != null)
            {
                return Conflict("该邮箱已注册，请直接登录。");
            }

            AccountIdentifier? phone = null;
            if (!string.IsNullOrWhiteSpace(request.PhoneNumber))
            {
                if (!AccountIdentifier.TryCreate(request.PhoneNumber, out phone, out var phoneError)
                  || phone == null
                  || phone.Type != "Phone")
                {
                    return BadRequest(phoneError ?? "手机号码格式不正确。");
                }

                if (await phone.FindUserAsync(_userManager, _context) != null)
                {
                    return Conflict("该手机号码已注册，请直接登录。");
                }
            }

            await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
            var now = DateTime.UtcNow;
            InvitationCode? invitation = null;
            var role = string.Empty;
            var accessCode = RevokedSecrets.UsableAccessCode(_config);
            var usesAdminAccessCode = accessCode != null
              && !string.IsNullOrEmpty(request.AccessCode)
              && CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(accessCode),
                Encoding.UTF8.GetBytes(request.AccessCode));

            if (usesAdminAccessCode)
            {
                role = "Admin";
            }
            else
            {
                var invitationHash = XiaoJuanSchoolPayment.Server.Controllers.InvitationCodesController.HashCode(request.InvitationCode);
                invitation = await _context.InvitationCodes.AsNoTracking()
                  .FirstOrDefaultAsync(x => x.CodeHash == invitationHash, cancellationToken);
                if (invitation == null
                  || invitation.UsedAt.HasValue
                  || invitation.RevokedAt.HasValue
                  || invitation.ExpiresAt <= now)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return BadRequest("邀请码或管理员访问码无效、已使用或已过期。");
                }
                role = invitation.Role;
                // 代理 accounts (user decision 2026-12-04): the invitation names the agency; a stopped agency takes no new accounts.
                if (string.Equals(role, "Agent", StringComparison.OrdinalIgnoreCase)
                  && (invitation.ReferralAgentId is not Guid agencyId
                    || !await _context.ReferralAgents.AnyAsync(x => x.Id == agencyId && x.ArchivedAt == null, cancellationToken)))
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return BadRequest("这个代理邀请码对应的代理已停用，请联系思达启航顾问。");
                }
            }

            var displayName = request.Name.Trim();
            // 推荐链接 (user decision 2026-12-01): a student who registers after opening a referral link keeps its referrer.
            var referralCode = request.ReferralCode?.Trim().ToUpperInvariant();
            var referrer = string.IsNullOrEmpty(referralCode) || !string.Equals(role, "Student", StringComparison.OrdinalIgnoreCase)
                ? null
                : await _context.StudentProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.ReferralCode == referralCode, cancellationToken);
            var user = new SchoolUser
            {
                Email = email.Value,
                EmailConfirmed = false,
                PhoneNumber = phone?.Value,
                PhoneNumberConfirmed = false,
                FirstName = displayName,
                LastName = string.Empty,
                UserName = email.UserName,
                ReferredByProfileId = referrer?.Id,
                ReferralAgentId = string.Equals(role, "Agent", StringComparison.OrdinalIgnoreCase) ? invitation?.ReferralAgentId : null,
                IsAgentStaff = string.Equals(role, "Agent", StringComparison.OrdinalIgnoreCase) && invitation?.IsAgentStaff == true,
            };

            var createResult = await _userManager.CreateAsync(user, request.Password);
            if (!createResult.Succeeded)
            {
                await transaction.RollbackAsync(cancellationToken);
                return BadRequest(createResult.Errors.Select(x => x.Description));
            }

            var roleResult = await _userManager.AddToRoleAsync(user, role);
            if (!roleResult.Succeeded)
            {
                await transaction.RollbackAsync(cancellationToken);
                return BadRequest(roleResult.Errors.Select(x => x.Description));
            }

            if (string.Equals(role, "Student", StringComparison.OrdinalIgnoreCase))
            {
                await _context.StudentApplications
                  .Where(application => application.StudentUserId == null
                    && application.StudentEmail != null
                    && application.StudentEmail.ToLower() == email.Value.ToLower())
                  .ExecuteUpdateAsync(setters => setters
                    .SetProperty(application => application.StudentUserId, user.Id), cancellationToken);
                if (referrer != null)
                {
                    var referrerName = string.IsNullOrWhiteSpace(referrer.ChineseName) ? referrer.PassportName : referrer.ChineseName;
                    await _context.StudentApplications
                      .Where(application => application.StudentUserId == user.Id
                        && application.ReferrerProfileId == null && application.ReferrerName == null)
                      .ExecuteUpdateAsync(setters => setters
                        .SetProperty(application => application.ReferrerProfileId, referrer.Id)
                        .SetProperty(application => application.ReferrerName, referrerName.Length <= 100 ? referrerName : referrerName.Substring(0, 100))
                        .SetProperty(application => application.ReferralFee, application => application.ReferralFee ?? referrer.ReferralFeeAmount), cancellationToken);
                }
            }

            if (invitation != null)
            {
                var consumedInvitations = await _context.InvitationCodes
                  .Where(x => x.Id == invitation.Id
                    && x.UsedAt == null
                    && x.RevokedAt == null
                    && x.ExpiresAt > now)
                  .ExecuteUpdateAsync(setters => setters
                    .SetProperty(x => x.UsedAt, now)
                    .SetProperty(x => x.UsedByUserId, user.Id), cancellationToken);
                if (consumedInvitations != 1)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Conflict("该邀请码刚刚已被使用，请向邀请人获取新的邀请码。");
                }
            }

            await transaction.CommitAsync(cancellationToken);
            // Employee reminders (user request 2026-12-04): the inviter hears that the code was used; a new owner account made with
            // the access code is told to every other owner, because that code is an administrator credential.
            var roleName = role switch { "Admin" => "老板", "Manager" => "管理", "Staff" => "顾问", "Student" => "学生", "Agent" => "代理", _ => role };
            if (invitation != null)
            {
                _notifier.Send(Recipients.Users(invitation.CreatedByUserId), new Notice(NoticeCategory.Staff, "invitation-used",
                  $"{user.FirstName} 用你的邀请码注册了{roleName}账号", user.Email,
                  string.Equals(role, "Student", StringComparison.OrdinalIgnoreCase) ? null
                    : string.Equals(role, "Agent", StringComparison.OrdinalIgnoreCase) ? "/admin/referral-agents" : AdminLinks.StaffPermissions), user.Id, user.FirstName);
            }
            else if (string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase))
            {
                _notifier.Send(Recipients.Owners, new Notice(NoticeCategory.Staff, "owner-registered",
                  $"新的老板账号已注册：{user.FirstName}", $"{user.Email} 用老板注册码注册。如果不是你们安排的，请马上更换注册码。",
                  AdminLinks.StaffPermissions), user.Id, user.FirstName);
            }
            return Ok();
        }

    [AllowAnonymous]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDTO request, CancellationToken cancellationToken)
    {
      if (!AccountIdentifier.TryCreate(request.Account, out var account, out var accountError) || account == null)
      {
        return BadRequest(accountError);
      }

      var user = await account.FindUserAsync(_userManager, _context);
      if (user == null)
      {
        return Unauthorized("账号或登录凭证不正确。");
      }

      var passwordResult = await _signInManager.CheckPasswordSignInAsync(
        user,
        request.Password,
        lockoutOnFailure: true);
      if (!passwordResult.Succeeded)
      {
        return Unauthorized(passwordResult.IsLockedOut
          ? "登录尝试过多，请稍后再试。"
          : "账号或密码不正确。");
      }
      if (user.DeactivatedAt != null)
      {
        return Unauthorized("该账号已停用，请联系管理员。");
      }

      // A student who logs in (website or mini program) sees every order made with their email, even one created after they
      // registered, without opening the 专属链接 first (user decision 2026-12-03).
      if (!string.IsNullOrWhiteSpace(user.Email) && await _userManager.IsInRoleAsync(user, "Student"))
      {
        var email = user.Email.Trim().ToLower();
        await _context.StudentApplications
          .Where(application => application.StudentUserId == null && application.StudentEmail != null && application.StudentEmail.ToLower() == email)
          .ExecuteUpdateAsync(setters => setters.SetProperty(application => application.StudentUserId, user.Id), cancellationToken);
      }

      return Ok(await CreateTokenAsync(user));
    }

    /// <summary>
    /// 微信一键登录 for students in the mini program (user request 2026-12-03). A WeChat that signed in before goes straight in. The
    /// first time, the student brings the order's bind code (scanned 小程序码 or typed): the order is bound to this WeChat, to the
    /// order's existing account or a new one, so nobody registers, types an email or tells us an account. The code then stops working.
    /// </summary>
    [AllowAnonymous]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    [HttpPost("wechat-login")]
    public async Task<IActionResult> WeChatLogin(
      [FromBody] WeChatLoginRequestDTO request,
      [FromServices] XiaoJuanSchoolPayment.Server.Services.WeChat.WeChatApiClient weChat,
      CancellationToken cancellationToken)
    {
      if (!weChat.Enabled) return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "微信登录暂未开通，请用账号密码登录。" });
      var openId = await weChat.GetOpenIdAsync(request.Code.Trim(), cancellationToken);
      if (openId == null) return BadRequest(new { message = "微信登录已过期，请再点一次。" });
      var user = await _userManager.Users.FirstOrDefaultAsync(x => x.WeChatLoginOpenId == openId, cancellationToken);

      var bindCode = WeChatBindCodes.Normalize(request.BindCode);
      if (bindCode.Length > 0)
      {
        var hash = WeChatBindCodes.Hash(bindCode);
        var order = await _context.StudentApplications.Include(x => x.StudentUser)
          .FirstOrDefaultAsync(x => x.WeChatBindCodeHash == hash, cancellationToken);
        if (order == null || order.WeChatBindCodeExpiresAt <= DateTime.UtcNow || order.Status == "已取消")
        {
          return BadRequest(new { message = "绑定码不对或已过期，请让顾问重新发一个。" });
        }

        var owner = order.StudentUser;
        if (owner == null && !string.IsNullOrWhiteSpace(order.StudentEmail))
        {
          // A student who registered with the order's email earlier keeps that account.
          var byEmail = await _userManager.FindByEmailAsync(order.StudentEmail.Trim());
          if (byEmail != null && await _userManager.IsInRoleAsync(byEmail, "Student")) owner = byEmail;
        }
        if (owner != null)
        {
          if (user != null && user.Id != owner.Id) return Conflict(new { message = "这个微信已经绑定了另一个学员账号，请联系顾问。" });
          if (owner.WeChatLoginOpenId != null && owner.WeChatLoginOpenId != openId) return Conflict(new { message = "这个订单已经绑定了另一个微信，请联系顾问。" });
          if (owner.WeChatLoginOpenId != openId)
          {
            owner.WeChatLoginOpenId = openId;
            var updated = await _userManager.UpdateAsync(owner);
            if (!updated.Succeeded) return StatusCode(StatusCodes.Status500InternalServerError, new { message = "绑定失败，请稍后再试。" });
          }
          user = owner;
        }
        else if (user == null)
        {
          user = await CreateWeChatStudentAsync(order, openId);
          if (user == null) return StatusCode(StatusCodes.Status500InternalServerError, new { message = "绑定失败，请稍后再试。" });
        }

        order.StudentUserId = user.Id;
        order.WeChatBindCodeHash = null;
        order.WeChatBindCodeExpiresAt = null;
        await _context.SaveChangesAsync(cancellationToken);
      }

      if (user == null)
      {
        return NotFound(new { message = "第一次用微信登录，请扫顾问发的小程序码，或输入顾问给的 6 位绑定码。", needCode = true });
      }
      if (user.DeactivatedAt != null) return Unauthorized(new { message = "该账号已停用，请联系顾问。" });
      return Ok(await CreateTokenAsync(user));
    }

    /// <summary>A Student account for a WeChat sign-in: the order's email when no account has it, otherwise a placeholder never mailed.</summary>
    private async Task<SchoolUser?> CreateWeChatStudentAsync(StudentApplication order, string openId)
    {
      var email = order.StudentEmail?.Trim();
      if (string.IsNullOrEmpty(email) || await _userManager.FindByEmailAsync(email) != null)
      {
        email = $"wx-{Guid.NewGuid():N}"[..19] + "@" + WeChatBindCodes.PlaceholderEmailDomain;
      }
      var name = $"{order.StudentFirstName} {order.StudentLastName}".Trim();
      var user = new SchoolUser
      {
        Email = email,
        EmailConfirmed = false,
        FirstName = string.IsNullOrEmpty(name) ? "学员" : name,
        LastName = string.Empty,
        UserName = "wx" + Guid.NewGuid().ToString("N")[..20],
        WeChatLoginOpenId = openId,
      };
      var created = await _userManager.CreateAsync(user);
      if (!created.Succeeded) return null;
      var role = await _userManager.AddToRoleAsync(user, "Student");
      if (!role.Succeeded)
      {
        await _userManager.DeleteAsync(user);
        return null;
      }
      return user;
    }

    [AllowAnonymous]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(
      ForgotPasswordDTO request,
      CancellationToken cancellationToken)
    {
      if (!AccountIdentifier.TryCreate(request.Account, out var account, out var accountError) || account == null)
      {
        return BadRequest(accountError);
      }

      var resetOrigin = PasswordResetOrigin();
      if (resetOrigin == null)
      {
        _logger.LogError(
          "Password reset is disabled: set Authentication__PublicOrigin to the site's public https origin. " +
          "Outside Development, reset links are never built from the request Host header.");
        return StatusCode(StatusCodes.Status503ServiceUnavailable, "密码重置邮件暂时无法发送，请稍后重试。");
      }

      var cooldownKey = $"password-reset:{account.Type}:{account.Value}";
      if (_memoryCache.TryGetValue(cooldownKey, out _))
      {
        return Accepted(new { message = "如果该账号存在，密码重置邮件将发送至注册邮箱。" });
      }
      _memoryCache.Set(cooldownKey, true, TimeSpan.FromMinutes(1));

      var user = await account.FindUserAsync(_userManager, _context);
      if (user == null || string.IsNullOrWhiteSpace(user.Email))
      {
        return Accepted(new { message = "如果该账号存在，密码重置邮件将发送至注册邮箱。" });
      }

      var token = await _userManager.GeneratePasswordResetTokenAsync(user);
      var resetUrl = $"{resetOrigin}/reset-password?email={Uri.EscapeDataString(user.Email)}&token={Uri.EscapeDataString(token)}";
      var displayName = string.Join(" ", new[] { user.FirstName, user.LastName }
        .Where(x => !string.IsNullOrWhiteSpace(x)));

      try
      {
        await _accountEmailService.SendPasswordResetAsync(
          user.Email,
          displayName,
          resetUrl,
          cancellationToken);
      }
      catch (Exception ex)
      {
        _memoryCache.Remove(cooldownKey);
        _logger.LogError(ex, "Failed to send a password reset email.");
        return StatusCode(
          StatusCodes.Status503ServiceUnavailable,
          "密码重置邮件暂时无法发送，请稍后重试。");
      }

      return Accepted(new { message = "如果该账号存在，密码重置邮件将发送至注册邮箱。" });
    }

    [AllowAnonymous]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordDTO request)
    {
      var email = request.Email.Trim().ToLowerInvariant();
      var user = await _userManager.FindByEmailAsync(email);
      if (user == null)
      {
        return BadRequest("密码重置链接无效或已过期，请重新申请。");
      }

      user.EmailConfirmed = true;
      var result = await _userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
      if (!result.Succeeded)
      {
        return BadRequest(result.Errors.Any(x => x.Code.Contains("Password", StringComparison.OrdinalIgnoreCase))
          ? result.Errors.Select(x => x.Description)
          : new[] { "密码重置链接无效或已过期，请重新申请。" });
      }

      return Ok();
    }

        [Authorize]
    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordDTO model)
    {
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      var user = string.IsNullOrWhiteSpace(userId) ? null : await _userManager.FindByIdAsync(userId);
      if (user == null)
      {
        return Unauthorized();
      }

      var result = await _userManager.ChangePasswordAsync(user, model.CurrentPassword, model.NewPassword);
      if (!result.Succeeded)
      {
        return BadRequest(result.Errors.Select(x => x.Description));
      }

      // Changing the password rotates the security stamp, which signs out every other session.
      // Return a fresh token so the session that made the change stays signed in.
      return Ok(await CreateTokenAsync(user));
    }

    /// <summary>
    /// Renews a signed-in user's token (user request 2026-12-04: stay signed in while working). The admin area calls it once
    /// the token is a day old, so someone who keeps using it is never signed out by the 7-day lifetime; after 7 idle days the
    /// token still runs out. The sent token must still be valid: JwtSecurityStamp has already rejected revoked tokens and
    /// deactivated accounts before this runs.
    /// </summary>
    [Authorize]
    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh()
    {
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      var user = string.IsNullOrWhiteSpace(userId) ? null : await _userManager.FindByIdAsync(userId);
      if (user == null || user.DeactivatedAt != null)
      {
        return Unauthorized();
      }

      return Ok(await CreateTokenAsync(user));
    }

    /// <summary>
    /// The origin used in emailed reset links. Uses only configuration outside Development so an
    /// attacker-supplied Host header can never redirect a victim's reset token to another site.
    /// </summary>
    private string? PasswordResetOrigin()
    {
      var configuredOrigin = _config["Authentication:PublicOrigin"]?.Trim().TrimEnd('/');
      if (!string.IsNullOrWhiteSpace(configuredOrigin))
      {
        return Uri.TryCreate(configuredOrigin, UriKind.Absolute, out var uri)
          && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp)
          ? configuredOrigin
          : null;
      }

      return _environment.IsDevelopment() ? $"{Request.Scheme}://{Request.Host}" : null;
    }

    private async Task<JWTLoginTokenDTO> CreateTokenAsync(SchoolUser user)
    {
      if (string.IsNullOrEmpty(user.SecurityStamp))
      {
        await _userManager.UpdateSecurityStampAsync(user);
      }

      var roles = await _userManager.GetRolesAsync(user);
      var displayName = string.Join(" ", new[] { user.FirstName, user.LastName }.Where(x => !string.IsNullOrWhiteSpace(x)));
      var claims = new List<Claim>
      {
        new(JwtRegisteredClaimNames.Sub, user.Id),
        new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
        // Lets the browser tell how old its token is, to renew it in time (POST /auth/refresh).
        new(JwtRegisteredClaimNames.Iat, EpochTime.GetIntDate(DateTime.UtcNow).ToString(), ClaimValueTypes.Integer64),
        new(ClaimTypes.NameIdentifier, user.Id),
        new(ClaimTypes.Name, displayName),
        new(JwtSecurityStamp.ClaimType, JwtSecurityStamp.Hash(user.SecurityStamp!)),
      };
      if (!string.IsNullOrWhiteSpace(user.Email))
      {
        claims.Add(new Claim(ClaimTypes.Email, user.Email));
      }
      if (!string.IsNullOrWhiteSpace(user.PhoneNumber))
      {
        claims.Add(new Claim(ClaimTypes.MobilePhone, user.PhoneNumber));
      }
      foreach (var role in roles)
      {
        claims.Add(new Claim(ClaimTypes.Role, role));
      }

      var expiresMinutes = TokenLifetimeMinutes;
      var token = new JwtSecurityToken(
        issuer: _config["Jwt:Issuer"],
        audience: _config["Jwt:Audience"],
        claims: claims,
        expires: DateTime.UtcNow.AddMinutes(expiresMinutes),
        signingCredentials: new SigningCredentials(_jwtSigningKey.Key, SecurityAlgorithms.HmacSha256));

      return new JWTLoginTokenDTO
      {
        Token = new JwtSecurityTokenHandler().WriteToken(token),
        ExpiryDate = token.ValidTo,
        Roles = roles,
        Name = displayName,
        Account = user.Email ?? user.PhoneNumber ?? user.UserName ?? string.Empty,
        Email = user.Email,
        PhoneNumber = user.PhoneNumber,
      };
    }

  }
}

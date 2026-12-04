using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Notifications;
using XiaoJuanSchoolPayment.Server.Services.Security;
using XiaoJuanSchoolPayment.Server.Services.WeChat;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  public sealed class EmployeeNotificationDTO
  {
    public Guid Id { get; set; }
    public string Category { get; set; } = "";
    public string Kind { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Body { get; set; }
    public string? Link { get; set; }
    public string? ActorName { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ReadAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public string? ResolvedByName { get; set; }
  }

  public sealed class EmployeeNotificationListDTO
  {
    public IList<EmployeeNotificationDTO> Items { get; set; } = [];
    public int UnreadCount { get; set; }
    public bool HasMore { get; set; }
  }

  public sealed class EmployeeNotificationUnreadDTO
  {
    public int UnreadCount { get; set; }
    /// <summary>The server's clock, the <c>since</c> of the next poll (the browser's clock may be off).</summary>
    public DateTime Now { get; set; }
    /// <summary>Unread reminders written after <c>since</c> (at most 5), for the browser's desktop pop-up.</summary>
    public IList<EmployeeNotificationDTO> Fresh { get; set; } = [];
  }

  /// <summary>One line of 提醒设置 as one employee sees it.</summary>
  public sealed class NoticeSettingDTO
  {
    public string Key { get; set; } = "";
    public string Category { get; set; } = "";
    public string Label { get; set; } = "";
    public string Hint { get; set; } = "";
    /// <summary>A reminder that asks for work; by default employees cannot turn it off.</summary>
    public bool NeedsAction { get; set; }
    /// <summary>The owner's switch: sent to anybody at all.</summary>
    public bool Enabled { get; set; }
    /// <summary>The owner's switch: each employee may turn it off for themself.</summary>
    public bool StaffMayMute { get; set; }
    /// <summary>The owner's switches are still the defaults.</summary>
    public bool IsDefault { get; set; }
    /// <summary>This employee turned it off (counts only while <see cref="StaffMayMute"/>).</summary>
    public bool Muted { get; set; }
    /// <summary>This employee can receive it; the owner also sees the lines that do not concern them, for 全员设置.</summary>
    public bool AppliesToMe { get; set; }
    /// <summary>This employee also gets it on WeChat (their choice, else on for reminders that ask for work).</summary>
    public bool WeChat { get; set; }
  }

  public sealed class NoticeSettingsDTO
  {
    /// <summary>The owner: may change 全员设置.</summary>
    public bool CanManage { get; set; }
    public IList<NoticeSettingDTO> Items { get; set; } = [];
    public EmployeeWeChatStatusDTO WeChat { get; set; } = new();
  }

  /// <summary>微信提醒 of one employee, for the mini program's staff page and 我的提醒.</summary>
  public sealed class EmployeeWeChatStatusDTO
  {
    /// <summary>The staff template and the AppSecret are configured.</summary>
    public bool Available { get; set; }
    /// <summary>For wx.requestSubscribeMessage on the mini program's staff page.</summary>
    public string? TemplateId { get; set; }
    public bool Bound { get; set; }
    /// <summary>About how many more messages WeChat will let us send (还能收 N 条).</summary>
    public int Credits { get; set; }
    public DateTime? LastSentAt { get; set; }
  }

  public sealed class EmployeeWeChatBindDTO
  {
    [Required]
    [MaxLength(128)]
    public string Code { get; set; } = "";
    /// <summary>How many times the employee just pressed 允许 (WeChat's answer to wx.requestSubscribeMessage).</summary>
    [Range(0, 3)]
    public int Granted { get; set; }
  }

  public sealed class EmployeeWeChatGrantDTO
  {
    [Range(1, 10)]
    public int Count { get; set; } = 1;
  }

  public sealed class SetNoticeWeChatDTO
  {
    public bool WeChat { get; set; }
  }

  public sealed class SetNoticeMuteDTO
  {
    public bool Muted { get; set; }
  }

  public sealed class SetNoticeSettingDTO
  {
    public bool Enabled { get; set; }
    public bool StaffMayMute { get; set; }
  }

  /// <summary>The 提醒 bell of the employee backend (user request 2026-12-04): every employee reads and clears only their own.</summary>
  [ApiController]
  [Route("employee-notifications")]
  [Authorize(Roles = "Admin,Manager,Staff")]
  public sealed class EmployeeNotificationsController : ControllerBase
  {
    private const int PageSize = 30;
    private readonly AppDbContext _context;
    private readonly EmployeeWeChatReminders _weChatReminders;
    private readonly WeChatApiClient _weChat;

    public EmployeeNotificationsController(AppDbContext context, EmployeeWeChatReminders weChatReminders, WeChatApiClient weChat)
    {
      _context = context;
      _weChatReminders = weChatReminders;
      _weChat = weChat;
    }

    [HttpGet]
    public async Task<ActionResult<EmployeeNotificationListDTO>> List(
      [FromQuery] DateTime? before, [FromQuery] bool unreadOnly, [FromQuery] string? category, CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      var query = Mine(userId);
      if (unreadOnly) query = query.Where(item => item.ReadAt == null);
      if (!string.IsNullOrWhiteSpace(category)) query = query.Where(item => item.Category == category);
      if (before is DateTime cursor) query = query.Where(item => item.CreatedAt < cursor);
      var rows = await query.OrderByDescending(item => item.CreatedAt).Take(PageSize + 1).ToListAsync(cancellationToken);
      return Ok(new EmployeeNotificationListDTO
      {
        Items = rows.Take(PageSize).Select(ToDto).ToList(),
        HasMore = rows.Count > PageSize,
        UnreadCount = await Mine(userId).CountAsync(item => item.ReadAt == null, cancellationToken),
      });
    }

    [HttpGet("unread")]
    public async Task<ActionResult<EmployeeNotificationUnreadDTO>> Unread([FromQuery] DateTime? since, CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      var now = DateTime.UtcNow;
      var unread = Mine(userId).Where(item => item.ReadAt == null);
      var fresh = since is DateTime from
        ? await unread.Where(item => item.CreatedAt > from).OrderByDescending(item => item.CreatedAt).Take(5).ToListAsync(cancellationToken)
        : [];
      return Ok(new EmployeeNotificationUnreadDTO
      {
        UnreadCount = await unread.CountAsync(cancellationToken),
        Now = now,
        Fresh = fresh.Select(ToDto).ToList(),
      });
    }

    [HttpPost("{id:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      var now = DateTime.UtcNow;
      await Mine(userId).Where(item => item.Id == id && item.ReadAt == null)
        .ExecuteUpdateAsync(setters => setters.SetProperty(item => item.ReadAt, now), cancellationToken);
      return NoContent();
    }

    [HttpPost("{id:guid}/unread")]
    public async Task<IActionResult> MarkUnread(Guid id, CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      await Mine(userId).Where(item => item.Id == id)
        .ExecuteUpdateAsync(setters => setters.SetProperty(item => item.ReadAt, (DateTime?)null), cancellationToken);
      return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead([FromQuery] string? category, CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      var now = DateTime.UtcNow;
      var query = Mine(userId).Where(item => item.ReadAt == null);
      if (!string.IsNullOrWhiteSpace(category)) query = query.Where(item => item.Category == category);
      await query.ExecuteUpdateAsync(setters => setters.SetProperty(item => item.ReadAt, now), cancellationToken);
      return NoContent();
    }

    /// <summary>
    /// 提醒设置 (user request 2026-12-04): every line this employee can receive, with the owner's switches and their own choice;
    /// the owner gets every line, for 全员设置.
    /// </summary>
    [HttpGet("settings")]
    public async Task<ActionResult<NoticeSettingsDTO>> Settings(CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      var isOwner = User.IsInRole("Admin");
      var audience = (isOwner ? NoticeAudience.Owner : NoticeAudience.None)
        | (User.IsInRole("Manager") ? NoticeAudience.Manager : NoticeAudience.None)
        | (User.IsInRole("Staff") ? NoticeAudience.Staff : NoticeAudience.None);
      var rights = new Dictionary<string, bool>();
      foreach (var right in new[] { MoneyRights.Receipts, MoneyRights.SchoolPayments, MoneyRights.Refunds })
      {
        rights[right] = await MoneyRights.CanAsync(_context, User, right, cancellationToken);
      }
      var settings = await _context.EmployeeNoticeSettings.AsNoTracking().ToDictionaryAsync(item => item.SettingKey, cancellationToken);
      var muted = (await _context.EmployeeNoticeMutes.AsNoTracking()
        .Where(item => item.UserId == userId).Select(item => item.SettingKey).ToListAsync(cancellationToken)).ToHashSet();
      var weChatChoices = await _context.EmployeeNoticeWeChats.AsNoTracking()
        .Where(item => item.UserId == userId).ToDictionaryAsync(item => item.SettingKey, item => item.WeChat, cancellationToken);

      var items = new List<NoticeSettingDTO>();
      foreach (var kind in NoticeCatalog.All)
      {
        var applies = (kind.Audience & audience) != 0 || (kind.MoneyRight != null && rights[kind.MoneyRight]);
        if (!applies && !isOwner) continue;
        settings.TryGetValue(kind.Key, out var setting);
        var enabled = setting?.Enabled ?? true;
        var staffMayMute = setting?.StaffMayMute ?? kind.DefaultStaffMayMute;
        items.Add(new NoticeSettingDTO
        {
          Key = kind.Key,
          Category = kind.Category,
          Label = kind.Label,
          Hint = kind.Hint,
          NeedsAction = kind.NeedsAction,
          Enabled = enabled,
          StaffMayMute = staffMayMute,
          IsDefault = enabled && staffMayMute == kind.DefaultStaffMayMute,
          Muted = muted.Contains(kind.Key),
          AppliesToMe = applies,
          WeChat = EmployeeWeChatReminders.IsOn(kind, weChatChoices.TryGetValue(kind.Key, out var choice) ? choice : null),
        });
      }
      return Ok(new NoticeSettingsDTO { CanManage = isOwner, Items = items, WeChat = await WeChatStatusAsync(userId, cancellationToken) });
    }

    /// <summary>An employee chooses whether one kind of 提醒 also comes to their WeChat.</summary>
    [HttpPut("settings/mine/{key}/wechat")]
    public async Task<IActionResult> SetMineWeChat(string key, [FromBody] SetNoticeWeChatDTO request, CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      var kind = NoticeCatalog.Find(key);
      if (kind == null) return NotFound(new { message = "没有这类提醒。" });

      var choice = await _context.EmployeeNoticeWeChats.FirstOrDefaultAsync(item => item.UserId == userId && item.SettingKey == kind.Key, cancellationToken);
      if (choice == null)
      {
        choice = new EmployeeNoticeWeChat { UserId = userId, SettingKey = kind.Key };
        _context.EmployeeNoticeWeChats.Add(choice);
      }
      choice.WeChat = request.WeChat;
      choice.UpdatedAt = DateTime.UtcNow;
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch (DbUpdateException)
      {
        // Two clicks at once: the other one saved the row first; write this choice onto it.
        _context.ChangeTracker.Clear();
        var now = DateTime.UtcNow;
        await _context.EmployeeNoticeWeChats.Where(item => item.UserId == userId && item.SettingKey == kind.Key)
          .ExecuteUpdateAsync(setters => setters.SetProperty(item => item.WeChat, request.WeChat).SetProperty(item => item.UpdatedAt, now), cancellationToken);
      }
      return NoContent();
    }

    /// <summary>微信提醒 of the signed-in employee: whether it can be turned on, and how many messages are left.</summary>
    [HttpGet("wechat")]
    public async Task<ActionResult<EmployeeWeChatStatusDTO>> WeChatStatus(CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      return Ok(await WeChatStatusAsync(userId, cancellationToken));
    }

    /// <summary>
    /// 接收微信提醒 on the mini program's staff page: the employee allowed the staff template, and the mini program sends a fresh
    /// wx.login code, which WeChat turns into the openid that messages go to. Binding another WeChat starts its count again.
    /// </summary>
    [HttpPost("wechat/bind")]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    public async Task<ActionResult<EmployeeWeChatStatusDTO>> BindWeChat([FromBody] EmployeeWeChatBindDTO request, CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      if (!_weChatReminders.Available)
      {
        return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "微信提醒暂未开通。" });
      }
      var openId = await _weChat.GetOpenIdAsync(request.Code.Trim(), cancellationToken);
      if (openId == null) return BadRequest(new { message = "微信登录已过期，请再点一次。" });

      var now = DateTime.UtcNow;
      var link = await _context.EmployeeWeChatLinks.FirstOrDefaultAsync(item => item.UserId == userId, cancellationToken);
      if (link == null)
      {
        link = new EmployeeWeChatLink { UserId = userId, OpenId = openId, BoundAt = now };
        _context.EmployeeWeChatLinks.Add(link);
      }
      else if (link.OpenId != openId)
      {
        link.OpenId = openId;
        link.BoundAt = now;
        link.Credits = 0;
        link.LastSentAt = null;
      }
      if (request.Granted > 0)
      {
        link.Credits = Math.Min(link.Credits + request.Granted, EmployeeWeChatReminders.MaxCredits);
        link.LastGrantAt = now;
      }
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch (DbUpdateException)
      {
        // Two taps at once: the other one already bound this account.
        _context.ChangeTracker.Clear();
        if (!await _context.EmployeeWeChatLinks.AnyAsync(item => item.UserId == userId, cancellationToken)) throw;
      }
      return Ok(await WeChatStatusAsync(userId, cancellationToken));
    }

    /// <summary>
    /// The employee pressed 允许 again (or WeChat allowed it silently after 总是保持以上选择): one more message can be sent.
    /// </summary>
    [HttpPost("wechat/grants")]
    public async Task<ActionResult<EmployeeWeChatStatusDTO>> AddWeChatGrants([FromBody] EmployeeWeChatGrantDTO request, CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      var count = Math.Clamp(request.Count, 1, 10);
      var now = DateTime.UtcNow;
      var max = EmployeeWeChatReminders.MaxCredits;
      var updated = await _context.EmployeeWeChatLinks.Where(item => item.UserId == userId)
        .ExecuteUpdateAsync(setters => setters
          .SetProperty(item => item.Credits, item => item.Credits + count > max ? max : item.Credits + count)
          .SetProperty(item => item.LastGrantAt, now), cancellationToken);
      if (updated == 0) return BadRequest(new { message = "这个账号还没有开启微信提醒，请先点“接收微信提醒”。" });
      return Ok(await WeChatStatusAsync(userId, cancellationToken));
    }

    /// <summary>关闭微信提醒, and on 退出登录 in the mini program: nothing more goes to that WeChat; the bell keeps every reminder.</summary>
    [HttpDelete("wechat")]
    public async Task<ActionResult<EmployeeWeChatStatusDTO>> UnbindWeChat(CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      await _context.EmployeeWeChatLinks.Where(item => item.UserId == userId).ExecuteDeleteAsync(cancellationToken);
      return Ok(await WeChatStatusAsync(userId, cancellationToken));
    }

    private async Task<EmployeeWeChatStatusDTO> WeChatStatusAsync(string userId, CancellationToken cancellationToken)
    {
      var link = await _context.EmployeeWeChatLinks.AsNoTracking().FirstOrDefaultAsync(item => item.UserId == userId, cancellationToken);
      var available = _weChatReminders.Available;
      return new EmployeeWeChatStatusDTO
      {
        Available = available,
        TemplateId = available ? _weChatReminders.TemplateId : null,
        Bound = link != null,
        Credits = link?.Credits ?? 0,
        LastSentAt = link?.LastSentAt,
      };
    }

    /// <summary>An employee turns one kind of 提醒 off or back on for themself; only kinds the owner lets employees turn off.</summary>
    [HttpPut("settings/mine/{key}")]
    public async Task<IActionResult> SetMine(string key, [FromBody] SetNoticeMuteDTO request, CancellationToken cancellationToken)
    {
      var userId = UserId();
      if (userId == null) return Forbid();
      var kind = NoticeCatalog.Find(key);
      if (kind == null) return NotFound(new { message = "没有这类提醒。" });

      var existing = _context.EmployeeNoticeMutes.Where(item => item.UserId == userId && item.SettingKey == kind.Key);
      if (!request.Muted)
      {
        await existing.ExecuteDeleteAsync(cancellationToken);
        return NoContent();
      }

      var setting = await _context.EmployeeNoticeSettings.AsNoTracking()
        .FirstOrDefaultAsync(item => item.SettingKey == kind.Key, cancellationToken);
      if (!(setting?.StaffMayMute ?? kind.DefaultStaffMayMute))
      {
        return BadRequest(new { message = "这类提醒老板设为必收，不能自己关闭。" });
      }
      if (await existing.AnyAsync(cancellationToken)) return NoContent();
      _context.EmployeeNoticeMutes.Add(new EmployeeNoticeMute { UserId = userId, SettingKey = kind.Key, CreatedAt = DateTime.UtcNow });
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch (DbUpdateException)
      {
        // Two clicks at once: fine if the other one already saved it.
        _context.ChangeTracker.Clear();
        if (!await existing.AnyAsync(cancellationToken)) throw;
      }
      return NoContent();
    }

    /// <summary>The owner switches one kind of 提醒 on or off for everybody, and decides whether employees may turn it off.</summary>
    [HttpPut("settings/company/{key}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetCompany(string key, [FromBody] SetNoticeSettingDTO request, CancellationToken cancellationToken)
    {
      var kind = NoticeCatalog.Find(key);
      if (kind == null) return NotFound(new { message = "没有这类提醒。" });
      var setting = await _context.EmployeeNoticeSettings.FirstOrDefaultAsync(item => item.SettingKey == kind.Key, cancellationToken);
      if (setting == null)
      {
        setting = new EmployeeNoticeSetting { SettingKey = kind.Key };
        _context.EmployeeNoticeSettings.Add(setting);
      }
      setting.Enabled = request.Enabled;
      setting.StaffMayMute = request.StaffMayMute;
      setting.UpdatedAt = DateTime.UtcNow;
      setting.UpdatedByName = EmployeeNotifier.ActorName(User);
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    private IQueryable<EmployeeNotification> Mine(string userId) =>
      _context.EmployeeNotifications.Where(item => item.RecipientUserId == userId);

    private string? UserId()
    {
      var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
      return string.IsNullOrWhiteSpace(id) ? null : id;
    }

    private static EmployeeNotificationDTO ToDto(EmployeeNotification item) => new()
    {
      Id = item.Id,
      Category = item.Category,
      Kind = item.Kind,
      Title = item.Title,
      Body = item.Body,
      Link = item.Link,
      ActorName = item.ActorName,
      CreatedAt = item.CreatedAt,
      ReadAt = item.ReadAt,
      ResolvedAt = item.ResolvedAt,
      ResolvedByName = item.ResolvedByName,
    };
  }
}

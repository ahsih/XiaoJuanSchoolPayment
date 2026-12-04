using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Notifications;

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
  }

  public sealed class NoticeSettingsDTO
  {
    /// <summary>The owner: may change 全员设置.</summary>
    public bool CanManage { get; set; }
    public IList<NoticeSettingDTO> Items { get; set; } = [];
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

    public EmployeeNotificationsController(AppDbContext context)
    {
      _context = context;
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
        });
      }
      return Ok(new NoticeSettingsDTO { CanManage = isOwner, Items = items });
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

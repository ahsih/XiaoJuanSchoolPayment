using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;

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

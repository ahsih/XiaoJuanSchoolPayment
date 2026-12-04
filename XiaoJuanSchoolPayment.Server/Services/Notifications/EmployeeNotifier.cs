using System.Security.Claims;
using System.Threading.Channels;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services.Notifications
{
  public static class NoticeCategory
  {
    public const string Review = "review";
    public const string Money = "money";
    public const string Student = "student";
    public const string Order = "order";
    public const string Staff = "staff";
    public const string Website = "website";
  }

  /// <summary>
  /// What one reminder says. <paramref name="TopicKey"/> marks a reminder that asks for work; <see cref="EmployeeNotifier.Resolve"/>
  /// closes every open reminder with that key once anybody has done it.
  /// </summary>
  public sealed record Notice(string Category, string Kind, string Title, string? Body = null, string? Link = null, string? TopicKey = null);

  /// <summary>Finds who gets a reminder, inside the worker's own database scope.</summary>
  public delegate Task<IEnumerable<string?>> RecipientQuery(AppDbContext context, CancellationToken cancellationToken);

  /// <summary>
  /// The groups a reminder goes to. Each reads the database when the reminder is written, so a deactivated account, a changed
  /// employee type or a money right opened a minute ago counts at once.
  /// </summary>
  public static class Recipients
  {
    public static RecipientQuery Users(params string?[] userIds) =>
      (_, _) => Task.FromResult<IEnumerable<string?>>(userIds);

    /// <summary>老板 and 管理.</summary>
    public static RecipientQuery Publishers { get; } = async (context, ct) => await InRolesAsync(context, ct, "Admin", "Manager");

    /// <summary>老板 only.</summary>
    public static RecipientQuery Owners { get; } = async (context, ct) => await InRolesAsync(context, ct, "Admin");

    /// <summary>Who reviews school pages and school-library files: 老板, 管理 and every 主顾问 (助理顾问 only submit).</summary>
    public static RecipientQuery ContentReviewers { get; } = async (context, ct) =>
      (await InRolesAsync(context, ct, "Admin", "Manager")).Concat(await MainConsultantsAsync(context, ct));

    /// <summary>Who reviews one order: 老板, 管理 and the order's 主顾问 when that is a 主顾问 (not a 助理顾问).</summary>
    public static RecipientQuery OrderReviewers(string? consultantUserId) => async (context, ct) =>
    {
      var publishers = await InRolesAsync(context, ct, "Admin", "Manager");
      if (consultantUserId == null) return publishers;
      var isMain = (await MainConsultantsAsync(context, ct)).Contains(consultantUserId);
      return isMain ? publishers.Append(consultantUserId) : (IEnumerable<string?>)publishers;
    };

    /// <summary>The order's 主顾问 and 助理顾问; an order linked to nobody goes to 老板 and 管理 instead.</summary>
    public static RecipientQuery OrderTeam(string? consultantUserId, string? assistantUserId) => async (context, ct) =>
      consultantUserId == null && assistantUserId == null
        ? await InRolesAsync(context, ct, "Admin", "Manager")
        : (IEnumerable<string?>)new[] { consultantUserId, assistantUserId };

    /// <summary>
    /// Who may confirm this kind of money on this order (<see cref="MoneyRights"/>): the owner, plus every employee the owner opened
    /// it to who can see the order (管理 see every order; a 顾问 only their own; 助理顾问 never pay schools).
    /// </summary>
    public static RecipientQuery MoneyHandlers(string right, string? consultantUserId, string? assistantUserId) => async (context, ct) =>
    {
      var owners = await InRolesAsync(context, ct, "Admin");
      var managers = (await InRolesAsync(context, ct, "Manager")).ToHashSet();
      var active = context.Users.AsNoTracking().Where(user => user.DeactivatedAt == null);
      var holders = right switch
      {
        MoneyRights.Receipts => active.Where(user => user.CanConfirmReceipts),
        MoneyRights.SchoolPayments => active.Where(user => user.CanPaySchools && !user.IsAssistantConsultant),
        MoneyRights.Refunds => active.Where(user => user.CanConfirmRefunds),
        _ => active.Where(user => false),
      };
      var granted = await holders.Select(user => user.Id).ToListAsync(ct);
      return owners.Concat(granted.Where(id => managers.Contains(id) || StudentOwnership.CanSee(consultantUserId, assistantUserId, id)));
    };

    public static RecipientQuery Combine(params RecipientQuery[] parts) => async (context, ct) =>
    {
      var all = new List<string?>();
      foreach (var part in parts) all.AddRange(await part(context, ct));
      return all;
    };

    private static async Task<List<string>> InRolesAsync(AppDbContext context, CancellationToken ct, params string[] roles) =>
      await (from link in context.UserRoles.AsNoTracking()
             join role in context.Roles.AsNoTracking() on link.RoleId equals role.Id
             where role.Name != null && roles.Contains(role.Name)
             select link.UserId).Distinct().ToListAsync(ct);

    private static async Task<List<string>> MainConsultantsAsync(AppDbContext context, CancellationToken ct)
    {
      var staff = await InRolesAsync(context, ct, "Staff");
      return await context.Users.AsNoTracking()
        .Where(user => staff.Contains(user.Id) && !user.IsAssistantConsultant)
        .Select(user => user.Id).ToListAsync(ct);
    }
  }

  /// <summary>
  /// Writes employee reminders on a background queue, so a reminder that fails never fails the review, payment or upload that
  /// caused it, and never slows the request down. One reader keeps the order: a Resolve queued before a new Send runs first.
  /// </summary>
  public sealed class EmployeeNotifier
  {
    private readonly Channel<Func<AppDbContext, CancellationToken, Task>> _queue =
      Channel.CreateBounded<Func<AppDbContext, CancellationToken, Task>>(new BoundedChannelOptions(5000) { FullMode = BoundedChannelFullMode.DropOldest });

    private readonly EmployeeWeChatReminders? _weChat;

    public EmployeeNotifier(EmployeeWeChatReminders? weChat = null)
    {
      _weChat = weChat;
    }

    internal ChannelReader<Func<AppDbContext, CancellationToken, Task>> Reader => _queue.Reader;

    public void Send(RecipientQuery to, Notice notice, ClaimsPrincipal? actor) =>
      Send(to, notice, ActorId(actor), ActorName(actor));

    /// <summary>Queues one reminder for everybody <paramref name="to"/> finds, except the employee who caused it.</summary>
    public void Send(RecipientQuery to, Notice notice, string? actorUserId = null, string? actorName = null) =>
      _queue.Writer.TryWrite((context, ct) => SendCoreAsync(context, to, notice, actorUserId, actorName, ct, _weChat));

    /// <summary>The work behind <paramref name="topicKey"/> is done: every open reminder about it is marked handled (and read).</summary>
    public void Resolve(string topicKey, ClaimsPrincipal? actor) => Resolve(topicKey, ActorName(actor));

    public void Resolve(string topicKey, string? byName) =>
      _queue.Writer.TryWrite((context, ct) => ResolveCoreAsync(context, topicKey, byName, ct));

    /// <summary>For the background service: writes at once, in the caller's scope.</summary>
    internal static async Task SendCoreAsync(
      AppDbContext context, RecipientQuery to, Notice notice, string? actorUserId, string? actorName, CancellationToken ct,
      EmployeeWeChatReminders? weChat = null)
    {
      var wanted = (await to(context, ct))
        .Where(id => !string.IsNullOrWhiteSpace(id) && id != actorUserId)
        .Select(id => id!)
        .Distinct()
        .ToList();
      if (wanted.Count == 0) return;
      var recipients = await context.Users.AsNoTracking()
        .Where(user => wanted.Contains(user.Id) && user.DeactivatedAt == null)
        .Select(user => user.Id).ToListAsync(ct);
      if (recipients.Count == 0) return;

      // 提醒设置 (user request 2026-12-04): the owner may switch a kind off for everybody, and let each employee switch it off.
      var kind = NoticeCatalog.ForKind(notice.Kind);
      if (kind != null)
      {
        var setting = await context.EmployeeNoticeSettings.AsNoTracking()
          .FirstOrDefaultAsync(item => item.SettingKey == kind.Key, ct);
        if (setting is { Enabled: false }) return;
        if (setting?.StaffMayMute ?? kind.DefaultStaffMayMute)
        {
          var muted = await context.EmployeeNoticeMutes.AsNoTracking()
            .Where(item => item.SettingKey == kind.Key && recipients.Contains(item.UserId))
            .Select(item => item.UserId).ToListAsync(ct);
          recipients = recipients.Except(muted).ToList();
          if (recipients.Count == 0) return;
        }
      }

      if (actorName == null && actorUserId != null)
      {
        actorName = await context.Users.AsNoTracking().Where(user => user.Id == actorUserId)
          .Select(user => (user.FirstName + " " + user.LastName).Trim()).FirstOrDefaultAsync(ct);
      }

      // A newer submission of the same work replaces the unread reminder about the older one instead of stacking a second.
      if (notice.TopicKey != null)
      {
        await context.EmployeeNotifications
          .Where(item => item.TopicKey == notice.TopicKey && item.Kind == notice.Kind && recipients.Contains(item.RecipientUserId)
            && item.ReadAt == null && item.ResolvedAt == null)
          .ExecuteDeleteAsync(ct);
      }

      var now = DateTime.UtcNow;
      var rows = new List<EmployeeNotification>();
      foreach (var recipient in recipients)
      {
        rows.Add(new EmployeeNotification
        {
          Id = Guid.NewGuid(),
          RecipientUserId = recipient,
          Category = notice.Category,
          Kind = Limit(notice.Kind, 60)!,
          Title = Limit(notice.Title, 200)!,
          Body = Limit(notice.Body, 1000),
          Link = Limit(notice.Link, 500),
          TopicKey = Limit(notice.TopicKey, 200),
          ActorName = Limit(string.IsNullOrWhiteSpace(actorName) ? null : actorName, 256),
          CreatedAt = now,
        });
      }
      context.EmployeeNotifications.AddRange(rows);
      await context.SaveChangesAsync(ct);

      // 微信提醒 (2026-12-04): after the bell has them, so a WeChat failure never loses a reminder.
      if (weChat != null) await weChat.QueueAsync(context, kind, rows, ct);
    }

    internal static async Task ResolveCoreAsync(AppDbContext context, string topicKey, string? byName, CancellationToken ct)
    {
      var now = DateTime.UtcNow;
      var name = Limit(byName, 256);
      await context.EmployeeNotifications
        .Where(item => item.TopicKey == topicKey && item.ResolvedAt == null)
        .ExecuteUpdateAsync(setters => setters
          .SetProperty(item => item.ResolvedAt, now)
          .SetProperty(item => item.ResolvedByName, name)
          .SetProperty(item => item.ReadAt, item => item.ReadAt ?? now), ct);
    }

    private static string? ActorId(ClaimsPrincipal? actor) => actor?.FindFirstValue(ClaimTypes.NameIdentifier);

    internal static string? ActorName(ClaimsPrincipal? actor)
    {
      var name = actor?.FindFirstValue(ClaimTypes.Name);
      return string.IsNullOrWhiteSpace(name) ? null : name.Trim();
    }

    internal static string? Limit(string? value, int max)
    {
      if (string.IsNullOrWhiteSpace(value)) return null;
      var text = value.Trim();
      return text.Length <= max ? text : text[..(max - 1)] + "…";
    }
  }

  /// <summary>Drains <see cref="EmployeeNotifier"/>'s queue, one item at a time, each in its own database scope.</summary>
  public sealed class EmployeeNotificationWorker : BackgroundService
  {
    private readonly EmployeeNotifier _notifier;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<EmployeeNotificationWorker> _logger;

    public EmployeeNotificationWorker(EmployeeNotifier notifier, IServiceScopeFactory scopeFactory, ILogger<EmployeeNotificationWorker> logger)
    {
      _notifier = notifier;
      _scopeFactory = scopeFactory;
      _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
      try
      {
        await foreach (var work in _notifier.Reader.ReadAllAsync(stoppingToken))
        {
          try
          {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await work(context, stoppingToken);
          }
          catch (Exception exception) when (exception is not OperationCanceledException)
          {
            _logger.LogError(exception, "An employee reminder could not be written.");
          }
        }
      }
      catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
      {
      }
    }
  }
}

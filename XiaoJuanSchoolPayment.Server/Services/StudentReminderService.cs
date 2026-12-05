using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Controllers;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// Automatic follow-up reminders, checked every hour between 09:00 and 21:00 China time.
  /// Fees: an unpaid fee item is reminded <see cref="FeeDueDays"/> days before its due date and once more from
  /// <see cref="FeeFinalDays"/> day before. Departure: while requested documents are missing or fees are unpaid,
  /// <see cref="DepartureDays"/> days before the course starts and once more from <see cref="DepartureFinalDays"/> days before.
  /// A student with an account is reminded by email (and WeChat when turned on) from what they can already see,
  /// the last published version. Every reminder also goes into one staff email per check, which says whether the
  /// student was reminded; a student without an account, or whose file is not published yet, is listed there
  /// from the employees' current version so a consultant contacts them. Each reminder is recorded once in
  /// StudentReminderLogs, so nothing repeats after a restart. Cancelled and on-hold applications are left out.
  /// </summary>
  public sealed class StudentReminderService : BackgroundService
  {
    public const int FeeDueDays = 7;
    public const int FeeFinalDays = 1;
    public const int DepartureDays = 14;
    public const int DepartureFinalDays = 3;
    private const string FeeDueKind = "fee-due";
    private const string DepartureKind = "departure";
    private const string CancelledStatus = "已取消";
    private const string OnHoldStatus = "保留";
    private static readonly string[] AlreadyThereStatuses = ["已入学", "已完成"];

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IStudentNotifications _notifications;
    private readonly ILogger<StudentReminderService> _logger;
    private readonly Notifications.EmployeeNotifier _employees;

    public StudentReminderService(IServiceScopeFactory scopeFactory, IStudentNotifications notifications, ILogger<StudentReminderService> logger,
      Notifications.EmployeeNotifier employees)
    {
      _scopeFactory = scopeFactory;
      _notifications = notifications;
      _logger = logger;
      _employees = employees;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
      try
      {
        // Let startup finish its database migration first.
        await Task.Delay(TimeSpan.FromMinutes(3), stoppingToken);
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        do
        {
          try
          {
            await RunOnceAsync(stoppingToken);
          }
          catch (Exception exception) when (exception is not OperationCanceledException)
          {
            _logger.LogError(exception, "Student reminders could not be checked.");
          }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
      }
      catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
      {
      }
    }

    private async Task RunOnceAsync(CancellationToken cancellationToken)
    {
      var chinaNow = StudentNotifications.ChinaNow();
      if (chinaNow.Hour < 9 || chinaNow.Hour >= 21) return;
      var today = chinaNow.Date;

      using var scope = _scopeFactory.CreateScope();
      var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
      var applications = await context.StudentApplications
        .Where(application => application.Status != CancelledStatus && application.Status != OnHoldStatus)
        .Include(application => application.StudentUser).Include(application => application.School)
        .Include(application => application.Documents).Include(application => application.Payments).ThenInclude(payment => payment.Refunds)
        .Include(application => application.Submissions)
        .AsSplitQuery()
        .ToListAsync(cancellationToken);
      if (applications.Count == 0) return;

      // Older entries can never match again: every reminder key holds a date at most two weeks ahead.
      var logsSince = DateTime.UtcNow.AddDays(-60);
      var sent = (await context.StudentReminderLogs
          .Where(log => log.SentAt >= logsSince)
          .Select(log => new { log.StudentApplicationId, log.Kind, log.ReminderKey })
          .ToListAsync(cancellationToken))
        .Select(log => (log.StudentApplicationId, log.Kind, log.ReminderKey))
        .ToHashSet();

      var outgoing = new List<Action>();
      var staff = new List<StaffFollowUp>();
      var team = new List<(StudentApplication Application, StaffFollowUp FollowUp)>();
      foreach (var application in applications)
      {
        var student = application.StudentUser;
        var published = StudentApplicationsController.StudentView(application);
        var canRemindStudent = student != null && published != null;
        // The student is reminded only about what they can see; staff hear about the rest from their own version.
        var view = canRemindStudent ? published! : StudentApplicationsController.WorkingView(application);
        if (view.Status is CancelledStatus or OnHoldStatus) continue;

        // The balance-week rule needs the start date; without one the fee due dates still drive reminders, as before.
        var quote = StudentApplicationsController.FeeQuote.Of(application);
        // Every confirmed payment counts, also one hidden from the student (an imported 定金 without a receipt, 2026-12-05).
        var paid = StudentApplicationsController.PaidPayments(application);
        var balance = BalanceDue(view, paid, today, quote);
        var fees = (balance == null ? DueSoon(view, paid, today, quote) : balance.Concat(EarlierDueSoon(view, paid, today, balance, quote)))
          .Where(fee => !sent.Contains((application.Id, FeeDueKind, FeeKey(fee, today))))
          .ToList();
        var departure = DepartureDue(view, today);
        if (departure != null && sent.Contains((application.Id, DepartureKind, DepartureKey(departure)))) departure = null;
        if (fees.Count == 0 && departure == null) continue;

        foreach (var fee in fees) context.StudentReminderLogs.Add(Log(application.Id, FeeDueKind, FeeKey(fee, today)));
        if (departure != null) context.StudentReminderLogs.Add(Log(application.Id, DepartureKind, DepartureKey(departure)));

        if (canRemindStudent)
        {
          outgoing.Add(() =>
          {
            if (fees.Count > 0) _notifications.FeesDueSoon(view, fees, student!);
            if (departure != null) _notifications.DepartureSoon(view, departure, student!);
          });
        }

        var followUp = new StaffFollowUp(
          application.Id,
          string.IsNullOrWhiteSpace(view.StudentName) ? "未填姓名" : view.StudentName,
          view.SchoolName,
          view.ConsultantName ?? application.ConsultantName,
          fees,
          departure,
          canRemindStudent ? null : student == null ? "学员还没有注册账号" : "档案还没有发布，学员看不到");
        staff.Add(followUp);
        team.Add((application, followUp));
      }

      if (staff.Count == 0) return;
      // Record first, so a failure never makes the next check send the same reminder again.
      await context.SaveChangesAsync(cancellationToken);
      foreach (var send in outgoing) send();
      _notifications.StaffFollowUps(staff);
      foreach (var (application, followUp) in team) RemindTeam(application, followUp);
    }

    /// <summary>
    /// The same follow-up as an in-app reminder for the order's 主顾问 and 助理顾问 (user request 2026-12-04), so the consultant
    /// knows without reading the shared inbox; when the student could not be reminded, it says the consultant must contact them.
    /// </summary>
    private void RemindTeam(StudentApplication application, StaffFollowUp item)
    {
      var lines = new List<string>();
      foreach (var fee in item.Fees.OrderBy(fee => fee.DaysLeft)) lines.Add($"付款：{StudentNotifications.FeeLine(fee)}");
      if (item.Departure != null)
      {
        lines.Add($"出发：{item.Departure.StartDate:yyyy-MM-dd} 开课（{StudentNotifications.DaysLeftText(item.Departure.DaysLeft)}）"
          + string.Concat(StudentNotifications.DepartureLines(item.Departure).Select(line => $"，{line}")));
      }
      lines.Add(item.NotRemindedReason == null ? "系统已提醒学生。" : $"{item.NotRemindedReason}，系统没有提醒，请直接联系学生。");
      var what = item.Fees.Count > 0 && item.Departure != null ? "付款和开课" : item.Fees.Count > 0 ? "付款截止" : "开课";
      _employees.Send(Notifications.Recipients.OrderTeam(application.ConsultantUserId, application.AssistantUserId),
        new Notifications.Notice(Notifications.NoticeCategory.Student, "student-due",
          $"{Notifications.NoticeText.Order(application)} 的{what}快到了" + (item.NotRemindedReason == null ? "" : "，需要你联系学生"),
          string.Join("\n", lines), Notifications.AdminLinks.Order(application.Id, "money")));
    }

    /// <summary>
    /// Unpaid fee items due today or within the next <see cref="FeeDueDays"/> days. Overdue items are not
    /// reminded again; the employee list keeps showing them.
    /// </summary>
    public static IList<FeeReminder> DueSoon(StudentApplicationDTO view, IList<StudentPaymentDTO> paid, DateTime today, StudentApplicationsController.FeeQuote? quote = null) =>
      StudentApplicationsController.UnpaidFeeItems(view.FeeItems, paid, quote)
        .Where(fee => fee.Item.DueDate.HasValue)
        .Select(fee => new FeeReminder(fee.Item, fee.Remaining, (fee.Item.DueDate!.Value.Date - today).Days))
        .Where(fee => fee.DaysLeft >= 0 && fee.DaysLeft <= FeeDueDays)
        .ToList();

    /// <summary>
    /// Balance reminders of the reminder week (BalanceDeadline.cs): every unpaid fee item, on each day from that Monday to Friday,
    /// with the Friday as its due date. Empty outside the week, after the balance is paid, or once the student is at the school; null
    /// when the start date is unknown, so the caller falls back to the fee due dates.
    /// </summary>
    public static IList<FeeReminder>? BalanceDue(StudentApplicationDTO view, IList<StudentPaymentDTO> paid, DateTime today, StudentApplicationsController.FeeQuote? quote = null)
    {
      if (view.StartDate is not DateTime start) return null;
      if (AlreadyThereStatuses.Contains(view.Status)) return [];
      var (monday, friday) = BalanceDeadline.ReminderWeek(start, view.SchoolName);
      if (today.Date < monday || today.Date > friday) return [];
      return StudentApplicationsController.UnpaidFeeItems(view.FeeItems, paid, quote)
        .Select(fee => new FeeReminder(CopyWithDueDate(fee.Item, friday), fee.Remaining, (friday - today.Date).Days, BalanceDeadline: true))
        .ToList();
    }

    /// <summary>Fee items with their own due date before the balance week (a deposit, for example) keep their 7-day and 1-day reminders.</summary>
    private static IEnumerable<FeeReminder> EarlierDueSoon(StudentApplicationDTO view, IList<StudentPaymentDTO> paid, DateTime today, IList<FeeReminder> balance, StudentApplicationsController.FeeQuote? quote)
    {
      var monday = BalanceDeadline.ReminderWeek(view.StartDate!.Value, view.SchoolName).Monday;
      var balanceKeys = balance.Select(fee => fee.Item.Key).ToHashSet();
      return DueSoon(view, paid, today, quote).Where(fee => fee.Item.DueDate!.Value.Date < monday && !balanceKeys.Contains(fee.Item.Key));
    }

    private static StudentFeeItemDTO CopyWithDueDate(StudentFeeItemDTO item, DateTime dueDate) => new()
    {
      Key = item.Key,
      Name = item.Name,
      Amount = item.Amount,
      CurrencyCode = item.CurrencyCode,
      DueDate = dueDate,
      Note = item.Note,
    };

    /// <summary>
    /// The course starts within <see cref="DepartureDays"/> days (not today or earlier) and requested documents
    /// are still missing or fees are unpaid; null otherwise, and for students who are already at the school.
    /// </summary>
    public static DepartureReminder? DepartureDue(StudentApplicationDTO view, DateTime today)
    {
      if (view.StartDate is not DateTime start || AlreadyThereStatuses.Contains(view.Status)) return null;
      // 在校续费 (user decision 2026-12-04): the student is already at school, so there is no 出发 reminder; fees are still reminded.
      if (view.OrderKind == StudentApplicationsController.InSchoolRenewal) return null;
      var daysLeft = (start.Date - today).Days;
      if (daysLeft < 1 || daysLeft > DepartureDays) return null;
      var missing = MissingDocuments(view);
      var unpaid = view.FeeSummaries.Where(summary => summary.Remaining > 0).ToList();
      return missing.Count == 0 && unpaid.Count == 0 ? null : new DepartureReminder(start.Date, daysLeft, missing, unpaid);
    }

    /// <summary>Requested documents the student still has to upload (never uploaded, or returned).</summary>
    public static IList<string> MissingDocuments(StudentApplicationDTO view) =>
      view.RequestedDocuments
        .Where(request => request.UploadStatus is "未上传" or "需重新上传")
        .Select(request => request.DocumentType)
        .Distinct()
        .ToList();

    // Each key ends with its stage, so the first and the last reminder are recorded separately, and a changed
    // due date or start date is reminded again.
    // A balance-week reminder is sent once a day, so its key holds the day.
    private static string FeeKey(FeeReminder fee, DateTime today) => fee.BalanceDeadline
      ? Limit($"balance:{today:yyyy-MM-dd}:{fee.Item.Key}")
      : Limit($"{fee.Item.DueDate:yyyy-MM-dd}:{Stage(fee.DaysLeft, FeeFinalDays)}:{fee.Item.Key}");

    private static string DepartureKey(DepartureReminder departure) =>
      $"{departure.StartDate:yyyy-MM-dd}:{Stage(departure.DaysLeft, DepartureFinalDays)}";

    private static string Stage(int daysLeft, int finalDays) => daysLeft <= finalDays ? "final" : "first";

    private static string Limit(string value) => value.Length <= 120 ? value : value[..120];

    private static StudentReminderLog Log(Guid applicationId, string kind, string key) => new()
    {
      Id = Guid.NewGuid(),
      StudentApplicationId = applicationId,
      Kind = kind,
      ReminderKey = key,
      SentAt = DateTime.UtcNow,
    };
  }
}

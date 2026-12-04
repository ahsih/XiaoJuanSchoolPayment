using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;

namespace XiaoJuanSchoolPayment.Server.Services.Notifications
{
  /// <summary>
  /// Timed employee reminders (user request 2026-12-04), checked hourly between 09:00 and 21:00 China time:
  /// a 付学校申请 still unpaid 3 days before the school's deadline, on the day, and once after it passed. Once a day it also clears
  /// old reminders (read ones after 180 days, every one after a year).
  /// </summary>
  public sealed class EmployeeReminderService : BackgroundService
  {
    public const int SchoolPaymentDueDays = 3;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly EmployeeNotifier _notifier;
    private readonly ILogger<EmployeeReminderService> _logger;
    private DateTime _lastCleanup = DateTime.MinValue;

    public EmployeeReminderService(IServiceScopeFactory scopeFactory, EmployeeNotifier notifier, ILogger<EmployeeReminderService> logger)
    {
      _scopeFactory = scopeFactory;
      _notifier = notifier;
      _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
      try
      {
        // Let startup finish its database migration first.
        await Task.Delay(TimeSpan.FromMinutes(4), stoppingToken);
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        do
        {
          try
          {
            await RunOnceAsync(stoppingToken);
          }
          catch (Exception exception) when (exception is not OperationCanceledException)
          {
            _logger.LogError(exception, "Employee reminders could not be checked.");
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
      using var scope = _scopeFactory.CreateScope();
      var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
      var now = DateTime.UtcNow;
      if (now - _lastCleanup > TimeSpan.FromDays(1))
      {
        _lastCleanup = now;
        await context.EmployeeNotifications
          .Where(item => item.CreatedAt < now.AddDays(-365) || (item.ReadAt != null && item.CreatedAt < now.AddDays(-180)))
          .ExecuteDeleteAsync(cancellationToken);
      }

      var chinaNow = StudentNotifications.ChinaNow();
      if (chinaNow.Hour < 9 || chinaNow.Hour >= 21) return;
      await RemindSchoolPaymentDeadlinesAsync(context, chinaNow.Date, cancellationToken);
      if (chinaNow.Day <= 3) await AskPayrollCheckAsync(scope.ServiceProvider, context, chinaNow.Date, cancellationToken);
    }

    /// <summary>The month whose 核对 reminder already went out from this process.</summary>
    private string? _payrollAskedMonth;

    /// <summary>
    /// On the 1st (or the next two days, if the server was down), once per month: everyone checks last month's pay lines, as the
    /// owner's 通知员工核对 button does, and the owner hears that the month is ready (user decision 2026-12-04).
    /// </summary>
    private async Task AskPayrollCheckAsync(IServiceProvider services, AppDbContext context, DateTime today, CancellationToken cancellationToken)
    {
      var month = today.AddMonths(-1).ToString("yyyy-MM");
      if (_payrollAskedMonth == month) return;
      var key = Topics.PayrollMonth(month);
      if (await context.EmployeeNotifications.AnyAsync(item => item.TopicKey == key, cancellationToken))
      {
        _payrollAskedMonth = month;
        return;
      }
      var payroll = ActivatorUtilities.CreateInstance<Controllers.PayrollController>(services);
      var asked = await payroll.AskCheckAsync(month, key, cancellationToken);
      _payrollAskedMonth = month;
      _notifier.Send(Recipients.Owners, new Notice(NoticeCategory.Staff, "payroll-check", $"{month} 工资明细已生成",
        asked > 0 ? $"已自动通知 {asked} 人核对提成；都核对完会再提醒你。" : "这个月没有要员工核对的提成，可以直接看工资明细。",
        AdminLinks.PayrollMonth(month), key));
    }

    private async Task RemindSchoolPaymentDeadlinesAsync(AppDbContext context, DateTime today, CancellationToken cancellationToken)
    {
      var until = today.AddDays(SchoolPaymentDueDays);
      var requests = await context.SchoolPaymentRequests.AsNoTracking()
        .Include(x => x.StudentApplication).ThenInclude(x => x!.School)
        .Where(x => x.Status == "Pending" && x.DueDate != null && x.DueDate <= until && x.DueDate >= today.AddDays(-30))
        .ToListAsync(cancellationToken);
      if (requests.Count == 0) return;

      var keys = requests.Select(x => Topics.SchoolRequest(x.Id)).ToList();
      var sent = (await context.EmployeeNotifications.AsNoTracking()
          .Where(item => item.TopicKey != null && keys.Contains(item.TopicKey) && item.Kind.StartsWith("school-request-due"))
          .Select(item => new { item.TopicKey, item.Kind })
          .Distinct()
          .ToListAsync(cancellationToken))
        .Select(item => (item.TopicKey!, item.Kind))
        .ToHashSet();

      foreach (var request in requests)
      {
        var order = request.StudentApplication;
        if (order == null) continue;
        var daysLeft = (int)(request.DueDate!.Value.Date - today).TotalDays;
        var (kind, when) = daysLeft switch
        {
          < 0 => ("school-request-due-overdue", $"已过学校截止日期 {-daysLeft} 天"),
          0 => ("school-request-due-today", "今天是学校截止日期"),
          _ => ("school-request-due-soon", $"离学校截止日期还有 {daysLeft} 天"),
        };
        var key = Topics.SchoolRequest(request.Id);
        if (sent.Contains((key, kind))) continue;
        _notifier.Send(
          Recipients.Combine(
            Recipients.MoneyHandlers(MoneyRights.SchoolPayments, order.ConsultantUserId, order.AssistantUserId),
            Recipients.Users(request.SubmittedByUserId)),
          new Notice(NoticeCategory.Money, kind,
            $"学校款还没付：{NoticeText.Order(order)} {request.Stage} {NoticeText.Money(request.Amount, request.CurrencyCode)}",
            $"{when}（{request.DueDate:yyyy-MM-dd}）· {NoticeText.School(order)}",
            AdminLinks.OrderSchoolRequest(order.Id, request.Id), key));
      }
    }
  }
}

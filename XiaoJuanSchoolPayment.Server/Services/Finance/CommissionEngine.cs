using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Controllers;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services.Finance
{
  /// <summary>One amount owed to an employee for one reason, belonging to a month (yyyy-MM). Keys stay the same when amounts change.</summary>
  public sealed record Entitlement(
    string EmployeeUserId, string Key, string Month, decimal Amount, string Category, string Label,
    Guid? OrderId, string? OrderNumber, bool Online, string? Detail, string? MainUserId = null);

  /// <param name="Month">The order's latest activity month (start, receipt or school payment); before the payroll start month the pay
  /// sheets settled the order, so the payroll page leaves the issue out.</param>
  public sealed record CommissionIssue(Guid? OrderId, string? OrderNumber, bool Online, string Message, string? Month = null);

  /// <summary>Looks up the rule in force on a date: the latest row of the kind, employee and key effective on or before it.</summary>
  public sealed class RuleBook
  {
    private readonly List<FinanceRule> _rules;
    public RuleBook(IEnumerable<FinanceRule> rules) => _rules = rules.OrderByDescending(x => x.EffectiveFrom).ToList();

    public decimal? Get(string kind, string? employeeUserId, string? key, DateTime date) =>
      _rules.FirstOrDefault(x => x.Kind == kind && x.EmployeeUserId == employeeUserId && x.Key == key && x.EffectiveFrom.Date <= date.Date)?.Value;

    public bool IsSet(string kind, string? employeeUserId, DateTime date) => Get(kind, employeeUserId, null, date) is 1m;

    /// <summary>The rule row in force on a date, for its note (a monthly deduction's name).</summary>
    public FinanceRule? Find(string kind, string? employeeUserId, DateTime date) =>
      _rules.FirstOrDefault(x => x.Kind == kind && x.EmployeeUserId == employeeUserId && x.Key == null && x.EffectiveFrom.Date <= date.Date);

    /// <summary>The first payroll month the backend computes; earlier months were paid from the spreadsheet.</summary>
    public string StartMonth(DateTime today) =>
      Month(_rules.Where(x => x.Kind == FinanceRuleKinds.PayrollStart).OrderBy(x => x.EffectiveFrom).Select(x => (DateTime?)x.EffectiveFrom).FirstOrDefault()
        ?? new DateTime(today.Year, today.Month, 1));

    public static string Month(DateTime date) => date.ToString("yyyy-MM");
  }

  /// <summary>
  /// Commission rules (finance requirement section 5, owner and finance decisions 2026-12-01; docs/agents/finance.md):
  /// offline main consultant = (student money received − school cost − referral fee − assistant commission) × rate chosen by the deposit
  /// date; staged consultants get rate × each deposit in its month, the rest (or a take-back) once the school balance is paid, in the
  /// later of the start month and that month; a cancelled order takes everything back in its cancel month. Offline assistant = amount per
  /// 4 weeks × course weeks / 4, in the start month. Online orders count in the month they are fully paid: self-run = received −
  /// purchased lessons × floor price, split by the order's shares; partner courses = (received − partner cost − assistant) × the main
  /// consultant's rate, the assistant getting received × assistant rate × the main consultant's factor. Agency orders earn nothing.
  /// 学校直收 (user decision 2026-12-03, "顾问提成正常算"): a receipt the student paid to the school counts as received; its 中介金额
  /// becomes a 付学校款 and the rest 在校佣金 at that school. School cost is what was paid to the school for the student, by transfer,
  /// from such a direct payment or out of 在校佣金, whichever student's money it was; the final amount comes once the school's 全款 or 尾款 is recorded. What the school later sends
  /// us from a balance (在校佣金) does not change commissions.
  /// </summary>
  public static class CommissionEngine
  {
    private const string Confirmed = "Confirmed";
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public static async Task<(List<Entitlement> Items, List<CommissionIssue> Issues)> ComputeAsync(
      AppDbContext context, RuleBook rules, CancellationToken cancellationToken)
    {
      var items = new List<Entitlement>();
      var issues = new List<CommissionIssue>();
      var ledger = await context.LedgerEntries.AsNoTracking()
        .Where(x => x.EntryType == "学生收款")
        .Select(x => new { x.StudentPaymentId, x.OnlineOrderPaymentId, x.CnyAmount })
        .ToListAsync(cancellationToken);
      var offlineCny = ledger.Where(x => x.StudentPaymentId != null).ToDictionary(x => x.StudentPaymentId!.Value, x => x.CnyAmount);
      var onlineCny = ledger.Where(x => x.OnlineOrderPaymentId != null).ToDictionary(x => x.OnlineOrderPaymentId!.Value, x => x.CnyAmount);

      // Refunds (学生退款 ledger rows, e.g. imported from the spreadsheet) reduce what the student paid.
      var refunds = await context.LedgerEntries.AsNoTracking().Where(x => x.EntryType == "学生退款")
        .Select(x => new { x.StudentApplicationId, x.OnlineOrderId, x.CnyAmount }).ToListAsync(cancellationToken);
      var offlineRefunds = refunds.Where(x => x.StudentApplicationId != null).GroupBy(x => x.StudentApplicationId!.Value).ToDictionary(g => g.Key, g => g.Sum(x => x.CnyAmount));
      var onlineRefunds = refunds.Where(x => x.OnlineOrderId != null).GroupBy(x => x.OnlineOrderId!.Value).ToDictionary(g => g.Key, g => g.Sum(x => x.CnyAmount));

      await OfflineAsync(context, rules, offlineCny, offlineRefunds, items, issues, cancellationToken);
      await OnlineAsync(context, rules, onlineCny, onlineRefunds, items, issues, cancellationToken);
      return (items, issues);
    }

    private static async Task OfflineAsync(AppDbContext context, RuleBook rules, Dictionary<Guid, decimal> paymentCny, Dictionary<Guid, decimal> refunds,
      List<Entitlement> items, List<CommissionIssue> issues, CancellationToken cancellationToken)
    {
      var orders = await context.StudentApplications.AsNoTracking().Include(x => x.Payments).AsSplitQuery()
        .Where(x => x.Payments.Any(p => p.ReviewStatus == Confirmed) || x.AssistantUserId != null)
        .ToListAsync(cancellationToken);
      var schoolPayments = (await context.SchoolPayments.AsNoTracking().ToListAsync(cancellationToken))
        .GroupBy(x => x.StudentApplicationId).ToDictionary(g => g.Key, g => g.ToList());

      foreach (var order in orders)
      {
        var name = $"{order.StudentFirstName} {order.StudentLastName}".Trim();
        var payments = schoolPayments.GetValueOrDefault(order.Id) ?? new List<SchoolPayment>();
        var activity = new[] { order.StartDate }
          .Concat(order.Payments.Where(x => x.ReviewStatus == Confirmed).Select(x => (DateTime?)x.PaidAt))
          .Concat(payments.Select(x => (DateTime?)x.Date)).Max();
        var activityMonth = activity == null ? null : RuleBook.Month(activity.Value);
        void Issue(string message) => issues.Add(new CommissionIssue(order.Id, order.OrderNumber, false, $"{name}：{message}", activityMonth));
        var cancelled = order.Status == "已取消";
        var cancelMonth = RuleBook.Month(order.CancelledAt ?? order.LastUpdated);
        var confirmed = order.Payments.Where(x => x.ReviewStatus == Confirmed).OrderBy(x => x.PaidAt).ToList();
        decimal? Cny(StudentPayment payment) => PaymentCny(payment, paymentCny);

        // Assistant: a fixed amount per 4 weeks of course, counted once the student starts.
        decimal assistantAmount = 0;
        if (order.AssistantUserId != null && order.StartDate is DateTime start)
        {
          var weeks = Plans(order.CoursePlansJson).Sum(plan => plan.Weeks ?? 0);
          var per4 = rules.Get(FinanceRuleKinds.AssistantPer4Weeks, order.AssistantUserId, null, start);
          if (weeks <= 0) Issue("助理提成缺课程周数");
          else if (per4 == null) Issue("助理顾问缺“每 4 周提成”规则");
          else
          {
            assistantAmount = Math.Round(per4.Value * weeks / 4m, 2);
            items.Add(new Entitlement(order.AssistantUserId, $"offline-assistant:{order.Id}", RuleBook.Month(start), cancelled ? 0 : assistantAmount,
              "线下助理提成", $"{order.OrderNumber ?? "未编号"} {name}", order.Id, order.OrderNumber, false,
              $"{weeks} 周 × ¥{per4.Value:0.##}/4 周{(cancelled ? "（已取消）" : "")}", order.ConsultantUserId));
          }
        }

        if (confirmed.Count == 0) continue;
        // The backend stamps CancelledAt whenever staff cancel; an order without it was cancelled in the finance spreadsheet before the
        // import, and the pay sheets already settled it (owner decision 2026-12-04, 方倩: 定金没退，不扣回): nothing more to pay or take back.
        if (cancelled && order.CancelledAt == null) continue;
        var consultant = order.ConsultantUserId;
        if (consultant == null) { Issue("没有关联主顾问，不能算提成"); continue; }
        var dealDate = confirmed[0].PaidAt;
        if (rules.IsSet(FinanceRuleKinds.NoCommission, consultant, dealDate)) continue;
        var rate = rules.Get(FinanceRuleKinds.OfflineRate, consultant, null, dealDate);
        if (rate == null) { Issue("主顾问缺“线下提成比例”规则"); continue; }
        var staged = rules.IsSet(FinanceRuleKinds.Staged, consultant, dealDate);

        decimal prepaid = 0;
        if (staged)
        {
          foreach (var deposit in confirmed.Where(x => x.PaymentType == "定金"))
          {
            var cny = Cny(deposit);
            if (cny == null) { Issue($"定金 {deposit.Amount:0.##} {deposit.CurrencyCode} 缺人民币金额，不能预发"); continue; }
            var amount = Math.Round(cny.Value * rate.Value, 2);
            prepaid += amount;
            items.Add(new Entitlement(consultant, $"offline-prepay:{deposit.Id}", RuleBook.Month(deposit.PaidAt), amount,
              "线下主顾问提成", $"{order.OrderNumber ?? "未编号"} {name} 定金预发", order.Id, order.OrderNumber, false,
              $"定金 ¥{cny.Value:#,0.##} × {rate.Value:0.##%}"));
          }
        }

        var direct = confirmed.Where(x => x.PaidToSchool).ToList();
        var schoolFinal = SchoolPaidInFull(payments);
        if (cancelled)
        {
          if (prepaid != 0)
          {
            items.Add(new Entitlement(consultant, $"offline-final:{order.Id}", cancelMonth, -prepaid, "线下主顾问提成",
              $"{order.OrderNumber ?? "未编号"} {name} 取消冲回", order.Id, order.OrderNumber, false, "订单已取消，冲回已预发的提成"));
          }
          continue;
        }
        if (direct.Any(x => x.SchoolNetAmount == null)) Issue("学生直付学校的收款还没填中介金额，学校成本和在校佣金都算不出");
        if (order.StartDate == null || schoolFinal == null) continue;

        var received = confirmed.Sum(x => Cny(x) ?? 0) - refunds.GetValueOrDefault(order.Id);
        if (confirmed.Any(x => Cny(x) == null)) Issue("有外币收款缺人民币金额，学生实收可能偏少");
        // School cost is what was paid to the school for this student: by transfer, from 在校佣金 (any student's), or the 中介金额 part
        // of a student's direct payment (user decision 2026-12-03). The student's direct payment counts as received in full.
        var schoolCost = payments.Sum(x => x.CnyActual ?? x.CnyEstimate);
        // A school payment of ¥0 (some imported 全款 rows had no amount) is a missing cost, not a free course: wait for the real amount.
        if (schoolCost <= 0) { Issue("付学校款金额是 0，补上学校实际成本后才算尾款提成"); continue; }
        var referral = order.ReferralFee ?? 0;
        var net = received - schoolCost - referral - assistantAmount;
        // Usually a receipt is missing (owner review 2026-12-04, 赵丽秀): hold the final amount rather than take the deposit commission back.
        if (net < 0) { Issue("可分配净利润是负数（多半是学生收款没录全），尾款提成先不算"); continue; }
        var whole = Math.Max(0, Math.Round(net * rate.Value, 2));
        var month = string.CompareOrdinal(RuleBook.Month(order.StartDate.Value), RuleBook.Month(schoolFinal.Value)) >= 0
          ? RuleBook.Month(order.StartDate.Value) : RuleBook.Month(schoolFinal.Value);
        var estimate = (payments.Any(x => x.CnyActual == null) ? "；学校成本含暂估" : "")
          + (direct.Count > 0 ? $"；实收含学生直付学校 ¥{direct.Sum(x => Cny(x) ?? 0):#,0.##}" : "");
        items.Add(new Entitlement(consultant, $"offline-final:{order.Id}", month, whole - prepaid, "线下主顾问提成",
          $"{order.OrderNumber ?? "未编号"} {name} {(staged ? "尾款补发" : "整单提成")}", order.Id, order.OrderNumber, false,
          $"（实收 ¥{received:#,0.##} − 学校 ¥{schoolCost:#,0.##} − 推荐费 ¥{referral:#,0.##} − 助理 ¥{assistantAmount:#,0.##}）× {rate.Value:0.##%} = ¥{whole:#,0.##}"
          + (staged ? $"，已预发 ¥{prepaid:#,0.##}" : "") + estimate));
      }
    }

    /// <summary>Yuan of a receipt: its ledger row, the yuan kept on a 学校直收 receipt, or the amount itself in yuan.</summary>
    public static decimal? PaymentCny(StudentPayment payment, IReadOnlyDictionary<Guid, decimal> ledgerCny) =>
      ledgerCny.TryGetValue(payment.Id, out var cny) ? cny
        : payment.PaidToSchool && payment.CnyAmount != null ? payment.CnyAmount
        : payment.CurrencyCode.Equals("CNY", StringComparison.OrdinalIgnoreCase) ? payment.Amount : null;

    /// <summary>
    /// When the school was paid in full: the first 尾款/全款 paid to it, by transfer or from money it holds for us. A student's
    /// payment straight to the school counts through the 付学校款 its 中介金额 records (定金, 尾款 or 全款).
    /// </summary>
    public static DateTime? SchoolPaidInFull(IEnumerable<SchoolPayment> schoolPayments) =>
      schoolPayments.Where(x => x.Stage is "尾款" or "全款").Select(x => (DateTime?)x.Date).Min();

    private static async Task OnlineAsync(AppDbContext context, RuleBook rules, Dictionary<Guid, decimal> paymentCny, Dictionary<Guid, decimal> refunds,
      List<Entitlement> items, List<CommissionIssue> issues, CancellationToken cancellationToken)
    {
      var orders = await context.OnlineOrders.AsNoTracking().Include(x => x.Payments).Include(x => x.StudentProfile).AsSplitQuery()
        .Where(x => !x.IsAgency && x.Payments.Any(p => p.ReviewStatus == Confirmed))
        .ToListAsync(cancellationToken);
      foreach (var order in orders)
      {
        var name = order.StudentProfile == null ? "" : StudentProfilesController.DisplayName(order.StudentProfile);
        var lastPaid = order.Payments.Where(x => x.ReviewStatus == Confirmed).Select(x => (DateTime?)x.PaidAt).Max();
        var activityMonth = lastPaid == null ? null : RuleBook.Month(lastPaid.Value);
        void Issue(string message) => issues.Add(new CommissionIssue(order.Id, order.OrderNumber, true, $"{name}：{message}", activityMonth));
        var label = $"{order.OrderNumber} {name}";

        decimal received = 0;
        DateTime? fullyPaid = null;
        foreach (var payment in order.Payments.Where(x => x.ReviewStatus == Confirmed).OrderBy(x => x.PaidAt))
        {
          var cny = paymentCny.TryGetValue(payment.Id, out var value) ? value : payment.CurrencyCode == "CNY" ? payment.Amount : 0;
          received += cny;
          if (fullyPaid == null && received >= order.DealAmount) fullyPaid = payment.PaidAt;
        }
        if (fullyPaid == null) continue;
        received -= refunds.GetValueOrDefault(order.Id);
        var cancelled = order.Status == "已取消";
        var month = RuleBook.Month(fullyPaid.Value);
        var date = fullyPaid.Value;

        if (order.Partner == "思达启航")
        {
          var floor = rules.Get(FinanceRuleKinds.FloorPrice, null, order.LessonMinutes.ToString(), date);
          if (floor == null) { Issue($"缺 {order.LessonMinutes} 分钟课的底价规则"); continue; }
          var whole = Math.Round(received - order.LessonsPurchased * floor.Value, 2);
          if (whole < 0) { Issue("成交金额低于底价，提成按 0 计"); whole = 0; }
          var detail = $"实收 ¥{received:#,0.##} − {order.LessonsPurchased} 节 × ¥{floor.Value:0.##} = ¥{whole:#,0.##}";
          Distribute(order, rules, date, whole, cancelled, month, label, detail, items, Issue, requireShares: true);
          continue;
        }

        var costKey = order.Partner == "11 Talk" ? $"11 Talk/{order.CourseType}" : order.Partner;
        var costRate = rules.Get(FinanceRuleKinds.PartnerCostRate, null, costKey, date);
        if (costRate == null) { Issue($"缺“{costKey}”的合作方成本比例规则"); continue; }
        var cost = Math.Round(received * costRate.Value, 2);

        decimal assistantAmount = 0;
        if (order.AssistantUserId != null)
        {
          // 11 Talk fixed courses pay the assistant 20%, 自由预约 15% (Lisa's and Iris's pay sheets, 2026-12-04).
          var assistantRate = (order.Partner == "11 Talk" && order.CourseType == "固定课程"
              ? rules.Get(FinanceRuleKinds.AssistantFixedCourseRate, order.AssistantUserId, null, date) : null)
            ?? rules.Get(FinanceRuleKinds.AssistantOnlineRate, order.AssistantUserId, null, date);
          if (assistantRate == null) Issue("助理顾问缺“线上合作课提成比例”规则，按 0 计");
          else
          {
            var factor = order.ConsultantUserId == null ? 1m
              : rules.Get(FinanceRuleKinds.AssistantOnlineFactor, order.ConsultantUserId, null, date) ?? 1m;
            assistantAmount = Math.Round(received * assistantRate.Value * factor, 2);
            items.Add(new Entitlement(order.AssistantUserId, $"online-assistant:{order.Id}", month, cancelled ? 0 : assistantAmount,
              "线上课程提成", $"{label} 助理", order.Id, order.OrderNumber, true,
              $"实收 ¥{received:#,0.##} × {assistantRate.Value:0.##%}{(factor != 1m ? $" × {factor:0.##}" : "")}", order.ConsultantUserId));
          }
        }

        var main = order.ConsultantUserId;
        if (main == null) { Issue("没有负责顾问，不能算提成"); continue; }
        if (rules.IsSet(FinanceRuleKinds.NoCommission, main, date)) continue;
        var rate = rules.Get(FinanceRuleKinds.OnlinePartnerRate, main, null, date);
        if (rate == null) { Issue("负责顾问缺“线上合作课提成比例”规则"); continue; }
        var net = received - cost - assistantAmount;
        var mainAmount = Math.Max(0, Math.Round(net * rate.Value, 2));
        var mainDetail = $"（实收 ¥{received:#,0.##} − 合作方 ¥{cost:#,0.##} − 助理 ¥{assistantAmount:#,0.##}）× {rate.Value:0.##%} = ¥{mainAmount:#,0.##}";
        Distribute(order, rules, date, mainAmount, cancelled, month, label, mainDetail, items, Issue, requireShares: false);
      }
    }

    /// <summary>Splits an online commission by the order's shares (rounded to 0.01, the remainder to the first person).</summary>
    private static void Distribute(OnlineOrder order, RuleBook rules, DateTime date, decimal whole, bool cancelled, string month, string label,
      string detail, List<Entitlement> items, Action<string> issue, bool requireShares)
    {
      var shares = Splits(order.CommissionSplitsJson);
      if (shares.Count == 0)
      {
        if (requireShares || order.ConsultantUserId == null) { issue("没填提成比例，不进工资单"); return; }
        shares = new List<CommissionSplitDTO> { new() { UserId = order.ConsultantUserId, Percent = 100 } };
      }
      // Someone without commission (Jenny) keeps no share: that part stays with the company.
      if (shares.Any(x => rules.IsSet(FinanceRuleKinds.NoCommission, x.UserId, date))) issue("提成比例里有不参与提成的员工，她那一份不发");
      var amounts = shares.Select(x => Math.Round(whole * x.Percent / 100m, 2, MidpointRounding.ToZero)).ToList();
      amounts[0] += whole - amounts.Sum();
      for (var i = 0; i < shares.Count; i++)
      {
        if (rules.IsSet(FinanceRuleKinds.NoCommission, shares[i].UserId, date)) continue;
        items.Add(new Entitlement(shares[i].UserId, $"online:{order.Id}:{shares[i].UserId}", month, cancelled ? 0 : amounts[i], "线上课程提成",
          label, order.Id, order.OrderNumber, true, shares.Count > 1 ? $"{detail}，分 {shares[i].Percent:0.##}%" : detail));
      }
    }

    private static List<StudentApplicationPlanDTO> Plans(string? json)
    {
      if (string.IsNullOrWhiteSpace(json)) return new();
      try { return JsonSerializer.Deserialize<List<StudentApplicationPlanDTO>>(json, Json) ?? new(); }
      catch (JsonException) { return new(); }
    }

    private static List<CommissionSplitDTO> Splits(string? json)
    {
      if (string.IsNullOrWhiteSpace(json)) return new();
      try { return JsonSerializer.Deserialize<List<CommissionSplitDTO>>(json, Json) ?? new(); }
      catch (JsonException) { return new(); }
    }
  }
}

using System.Globalization;
using System.Text.RegularExpressions;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services.Finance
{
  /// <summary>
  /// 异常待办 sorting and wording (owner decision 2026-12-05, "影响到顾问们的工资了，影响到公司11月和12月做账了，那你就放出来要修改调整；
  /// 学生都学习结束了，不影响工资和公司现在12月做账，那么就直接登记为历史订单"). The cutoff is the payroll start (PayrollStart, 2026-11-01):
  /// months before it were paid from the pay sheets, so a problem only matters now when its order starts on or after it, has not started
  /// (待入学 / 保留), or has money moving from it on. Everything else is history: kept for lookup, nothing to change. Each item says in plain
  /// words what to do and links to the exact place it is fixed.
  /// </summary>
  public static partial class AnomalyTriage
  {
    public const string HistoryGroup = "历史订单（不用改）";
    public const string IncompleteGroup = "待入学·保留资料不全";
    public const string ConsultantHandles = "顾问";
    public const string OwnerHandles = "老板/管理";

    public sealed record Guide(string Group, string Handler, string Action, AnomalyFixDTO Fix);

    // ----- what to do for an item of the finance sheet's 问题明细 -----

    public static Guide ForSheetIssue(ImportedIssue issue, bool online, bool hasOrder)
    {
      var type = issue.IssueType;
      bool Has(params string[] words) => words.Any(type.Contains);
      if (!hasOrder)
      {
        var text = $"{issue.Reference} {issue.Suggestion} {issue.Note}";
        if (Has("工资")) return new("工资、借款和学校余额", OwnerHandles, "在「工资」页打开这个人这个月，看是否已发；已发的不用改，没发的在工资页补发。", Page("去工资页", "/admin/payroll"));
        if (Has("借款") || text.Contains("借款")) return new("工资、借款和学校余额", OwnerHandles, "在「余额」页找到这笔借款，发工资时登记扣回多少、还剩多少。", Page("去余额页", "/admin/balances"));
        if (Has("余额", "留佣") || BalanceNumber().IsMatch(text)) return new("工资、借款和学校余额", OwnerHandles, "在「余额」页核对这笔放在学校的钱：从哪个学生来、已经抵扣了多少、还剩多少。", Page("去余额页", "/admin/balances"));
        return new("工资、借款和学校余额", OwnerHandles, "在「收付款流水」里核对这笔公司支出有没有重复算成本。", Page("去收付款流水", "/admin/ledger"));
      }
      if (online)
      {
        if (Has("计佣", "课程", "教师")) return new("线上课程与提成待核", ConsultantHandles,
          "打开线上订单，在「课程套餐」里选对课程类型（固定课程或自由预约）和总节数，在「顾问与提成归属」核对负责顾问和助理；保存后提成按规则自动算。",
          new AnomalyFixDTO { Label = "去订单改课程套餐", Target = "online:course" });
        return new("学生收款待核对", ConsultantHandles, "打开线上订单的「收款」，核对成交价和已收；少收的补登收款（附转账截图）。",
          new AnomalyFixDTO { Label = "去订单核对收款", Target = "online:payments" });
      }
      if (Has("取消", "注册失败", "违约金")) return new("取消订单待结清", OwnerHandles,
        "核对取消后的钱：退给学生的在「费用付款 → 退款」登记并上传凭证；付给学校的违约金在「付学校款」登记。取消前已发的定金提成，后台在取消当月自动扣回。",
        Window("去订单登记退款或违约金", "money", "part-refunds"));
      if (Has("退款", "返利", "返款", "押金")) return new("退款和返利待登记", ConsultantHandles,
        "在订单「费用付款 → 退款」点申请退款，写金额和原因；老板付出去以后上传凭证确认，这笔钱就记进当月的账。",
        Window("去订单申请退款", "money", "part-refunds"));
      if (Has("提成", "发放", "助理")) return new("提成待核对", OwnerHandles,
        "在编辑订单第 3 步核对主顾问和助理顾问是否填对；以前工资表里已发过的定金提成，后台算尾款提成时会自动扣掉。核对好点「处理好了」。",
        Edit("去订单核对顾问", "consultant"));
      if (Has("推荐费")) return new("推荐费待补", ConsultantHandles,
        "在编辑订单第 4 步「推荐人与推荐费」填推荐人和推荐费金额；钱付出去以后由老板勾「推荐费已付」。",
        Edit("去订单填推荐费", "referral"));
      if (Has("学校")) return SchoolGuide();
      if (Has("尾款", "实收", "报价", "总额", "差额", "抵扣")) return new("学生收款待核对", ConsultantHandles,
        "在订单「费用付款」核对学生应付和已收：少收的补登收款（附转账截图）；是优惠或汇率差，就在编辑订单里把应付改成最后谈好的价，并写原因。",
        Window("去订单核对收款", "money", "part-fees"));
      return SchoolGuide();
    }

    private static Guide SchoolGuide() => new("学校账单和付款待补", OwnerHandles,
      "在订单「费用付款 → 付学校款」补：学校账单金额（上传账单）、实际付款日期和账户、人民币实际扣款和凭证；佣金比例在「内部佣金政策」补。补齐后利润和提成自动重算。",
      Window("去订单补付学校款", "money", "part-school"));

    // ----- what to do for the checks the backend computes itself -----

    public static (string Group, string Handler, string Action, AnomalyFixDTO? Fix) ForNative(string type, bool online)
    {
      return type switch
      {
        "待确认收款" => (type, OwnerHandles, "核对到账后在这笔收款上点「确认到账」。", online ? Online("去确认收款", "payments") : Window("去确认收款", "money", "")),
        "疑似重复收款" => (type, OwnerHandles, "打开收款，对比两张截图是不是同一笔；重复的那笔点「退回」。", Window("去核对收款", "money", "")),
        "多收待退" => (type, ConsultantHandles, "在「退款」申请把多收的退给学生，或者把应付改成实际价。", Window("去订单处理多收", "money", "part-refunds")),
        "收款缺账户" => (type, ConsultantHandles, "在这笔收款上补收款账户。", Window("去补收款账户", "money", "")),
        "外币收款缺人民币" => (type, OwnerHandles, "在这笔收款上补实际到账的人民币。", Window("去补人民币金额", "money", "")),
        "学校付款暂估" => (type, OwnerHandles, "在「付学校款」补实际人民币扣款和凭证。", Window("去补付学校款", "money", "part-school")),
        "已收尾款未付学校" => (type, OwnerHandles, "学生尾款已到：按学校账单付学校尾款，付完在「付学校款」登记（附凭证）。", Window("去付学校款", "money", "part-school")),
        "直付学校缺中介金额" => (type, ConsultantHandles, "在这笔「学生直付学校」收款上填应付学校的中介金额。", Window("去补中介金额", "money", "")),
        "学校账单不符" => (type, OwnerHandles, "核对学校账单和已付金额：少付的补付，多付的找学校退或留作下次抵扣。", Window("去核对学校账单", "money", "part-school")),
        "推荐费未付" => (type, OwnerHandles, "付推荐费后，在编辑订单第 4 步勾「推荐费已付」。", Edit("去订单登记推荐费", "referral")),
        "在校佣金超90天" => (type, OwnerHandles, "在「余额」页决定：抵扣下一个学生的学校款，或者让学校打回来。", Page("去余额页", "/admin/balances")),
        "提成算不出" => (type, OwnerHandles, "按说明补上缺的资料（顾问、学校付款或提成规则），补齐后自动算。", online ? Online("去订单核对", "consultant") : Edit("去订单核对", "consultant")),
        "线上账号未开通" => (type, ConsultantHandles, "开通课程账号后，在线上订单勾「账号已开通」。", Online("去订单登记开通", "course")),
        "线上缺有效期" => (type, ConsultantHandles, "在线上订单「课程套餐」填开课日期和有效期。", Online("去订单补有效期", "course")),
        "线上多收待退" => (type, ConsultantHandles, "在线上订单「退款」申请把多收的退给学生，或者把成交金额改成实际价（写原因）。", Online("去订单处理多收", "refunds")),
        "线上未付合作方" => (type, ConsultantHandles, "在线上订单「付合作方」提交付款申请（金额按合作方成本比例已经算好），老板付完会自动消失。", Online("去申请付合作方", "partner")),
        "待顾问确认" => (type, ConsultantHandles, "按说明在订单里改好，再回这里点「确认」写一句结果。", online ? Online("去订单修改", "consultant") : Edit("去订单修改", "")),
        _ => (type, OwnerHandles, "打开订单按说明处理。", online ? Online("去订单", "") : Window("去订单", "", "")),
      };
    }

    // ----- does it matter now? -----

    /// <summary>Why a problem on this order matters now (pay or the books from the cutoff on, or a student not started), or null: history.</summary>
    public static string? OfflineImpact(StudentApplication order, DateTime cutoff, DateTime today, IEnumerable<DateTime> moneyDates)
    {
      var reasons = new List<string>();
      var start = order.StartDate?.Date;
      if (order.Status == "已取消")
      {
        if (start >= cutoff) reasons.Add($"原定 {start:yyyy-MM-dd} 入学、已取消：退款、违约金和提成扣回都算在现在的账里");
      }
      else if (order.Status == "保留") reasons.Add("保留中的学生，随时可能回来上课");
      else if (start == null) reasons.Add($"还没开学（{order.Status}，入学日期未定）");
      else if (start > today) reasons.Add($"{start:yyyy-MM-dd} 入学、还没开学：开学那个月算提成和做账");
      else if (start >= cutoff) reasons.Add($"{MonthText(start.Value, cutoff)}入学：算进 {MonthText(start.Value, cutoff)}的提成和账");
      var months = MoneyMonths(moneyDates, cutoff);
      if (months != null) reasons.Add($"{months}有收付款记录");
      return reasons.Count == 0 ? null : string.Join("；", reasons);
    }

    public static string OfflineHistoryReason(StudentApplication order, DateTime cutoff)
    {
      var from = $"{cutoff.Month} 月起";
      if (order.StartDate is not DateTime start) return $"{order.Status}，{from}没有收付款：不影响 {from}的工资和做账，留作记录";
      return $"{start:yyyy-MM-dd} 入学（{order.Status}）：提成已按当时的工资表发过，这单的账算在 {MonthText(start, cutoff)}；{from}没有收付款，不影响 {from}的工资和做账，留作记录";
    }

    /// <summary>Why a 待入学 / 保留 student's file must be complete.</summary>
    public static string UpcomingImpact(StudentApplication order) =>
      order.Status == "保留" ? "保留中的学生，随时可能回来上课：资料要齐"
        : order.StartDate is DateTime start ? $"{start:yyyy-MM-dd} 入学、还没开学：学生随时会来问，资料要齐"
        : $"还没开学（{order.Status}，入学日期未定）：学生随时会来问，资料要齐";

    public static string? OnlineImpact(OnlineOrder order, DateTime? fullyPaid, DateTime cutoff, IEnumerable<DateTime> moneyDates)
    {
      var reasons = new List<string>();
      if (fullyPaid == null) reasons.Add("还没收齐：收齐那个月算提成和做账");
      else if (fullyPaid.Value.Date >= cutoff) reasons.Add($"{MonthText(fullyPaid.Value, cutoff)}收齐：算进 {MonthText(fullyPaid.Value, cutoff)}的提成和账");
      else if (order.StartDate?.Date >= cutoff) reasons.Add($"{order.StartDate:yyyy-MM-dd} 开课");
      var months = MoneyMonths(moneyDates, cutoff);
      if (months != null) reasons.Add($"{months}有收付款记录");
      return reasons.Count == 0 ? null : string.Join("；", reasons);
    }

    public static string OnlineHistoryReason(DateTime? fullyPaid, DateTime cutoff)
    {
      var from = $"{cutoff.Month} 月起";
      return fullyPaid is DateTime paid
        ? $"{paid:yyyy-MM-dd} 已收齐：提成和利润算在 {MonthText(paid, cutoff)}，已按工资表结算，{from}没有收付款，不影响 {from}的工资和做账，留作记录"
        : $"{from}没有收付款，不影响 {from}的工资和做账，留作记录";
    }

    /// <summary>
    /// A sheet item with no order: a salary month before the cutoff was paid from the pay sheets; a balance (BAL-…) matters while money is
    /// left in it; anything else matters when it names a date from the cutoff on. Null: history.
    /// </summary>
    public static string? NoOrderImpact(ImportedIssue issue, DateTime cutoff, Func<string, decimal?> balanceLeft)
    {
      var text = $"{issue.Reference} {issue.OriginalValue} {issue.Suggestion} {issue.Status} {issue.Note}";
      if (issue.IssueType.Contains("工资"))
      {
        var month = MonthPattern().Matches(text).Select(m => DateTime.TryParseExact(m.Value, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d) ? d : (DateTime?)null)
          .Where(d => d != null).Select(d => d!.Value).DefaultIfEmpty(DateTime.MaxValue).Max();
        return month < cutoff ? null : "这个月的工资还没在工资页发";
      }
      foreach (Match number in BalanceNumber().Matches(text))
      {
        var left = balanceLeft(number.Value);
        if (left is > 0) return $"{number.Value} 还剩 {left:#,0.##}：抵扣或扣回会进 {cutoff.Month} 月起的账";
      }
      var dates = Dates(text).ToList();
      if (dates.Count == 0 || dates.Any(d => d >= cutoff)) return "涉及的钱还没结清";
      return null;
    }

    public static string NoOrderHistoryReason(ImportedIssue issue, DateTime cutoff) => issue.IssueType.Contains("工资")
      ? $"{cutoff.Month} 月以前的工资已按各人工资表发放并录入工资页，不影响 {cutoff.Month} 月起的工资和做账，留作记录"
      : $"只涉及 {cutoff.Month} 月以前的钱，不影响 {cutoff.Month} 月起的工资和做账，留作记录";

    /// <summary>The sheet itself says money is still to be paid (status 待付 / 待支付 / 未支付): it moves from now on.</summary>
    public static bool SheetSaysUnpaid(ImportedIssue issue)
    {
      var status = issue.Status ?? "";
      return new[] { "待付", "待支付", "未支付" }.Any(status.Contains);
    }

    /// <summary>The sheet's own words: what it suggests, its status and notes, Excel day numbers shown as dates.</summary>
    public static string? SheetText(ImportedIssue issue)
    {
      var parts = new[] { issue.Suggestion, issue.Status == null ? null : $"状态：{issue.Status}", issue.Note }
        .Where(x => !string.IsNullOrWhiteSpace(x))
        .SelectMany(x => x!.Split('；', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        .Select(x => ExcelDay(x) is DateTime day ? $"登记于 {day:yyyy-MM-dd}" : x)
        .ToList();
      return parts.Count == 0 ? null : string.Join("；", parts);
    }

    // ----- 待入学 / 保留: what is missing -----

    public sealed record Missing(string Field, string Where);

    /// <summary>
    /// The gaps of an order that has not started (owner decision 2026-12-05: "待入学，保留的学生，这些都要登记信息完整，不能有空缺，因为学生随时
    /// 可能找我们的"): contact, what was booked and the student file's red flags. Where says where it is filled in: the order editor
    /// (people, course, room, consultant, fees, hold), the student file (profile) or the order's files.
    /// </summary>
    public static List<Missing> MissingInfo(StudentApplication a, IEnumerable<OrderCheckDTO> openRed)
    {
      var list = new List<Missing>();
      var hold = a.Status == "保留";
      if (string.IsNullOrWhiteSpace(a.StudentPhone)) list.Add(new("学生手机号", "people"));
      if (string.IsNullOrWhiteSpace(a.StudentEmail)) list.Add(new("学生邮箱", "people"));
      if (a.ConsultantUserId == null) list.Add(new("主顾问", "consultant"));
      if (!a.SchoolPending && !hold)
      {
        if (a.StartDate == null) list.Add(new("入学日期", "course"));
        if (a.StartDate != null && a.EndDate == null) list.Add(new("结束日期（周数）", "course"));
        if (!HasPlans(a.CoursePlansJson) && string.IsNullOrWhiteSpace(a.CourseName)) list.Add(new("课程", "course"));
        if (!HasPlans(a.AccommodationPlansJson) && string.IsNullOrWhiteSpace(a.AccommodationName)) list.Add(new("房型", "room"));
      }
      if (hold && a.HoldUntil == null) list.Add(new("保留到期日", "hold"));
      foreach (var flag in openRed)
      {
        switch (flag.Key)
        {
          case "profile": list.Add(new("学生档案", "people")); break;
          case "gender": list.Add(new("性别", "profile")); break;
          case "passport-number": list.Add(new("护照号和有效期", "profile")); break;
          case "emergency": list.Add(new("紧急联系人", "profile")); break;
          case "guardian": list.Add(new("监护人", "profile")); break;
          case "birth": list.Add(new("出生日期", "profile")); break;
          case "quote": list.Add(new("学生报价", "fees")); break;
          case "passport-file": list.Add(new("护照首页", "files")); break;
        }
      }
      return list;
    }

    private static bool HasPlans(string? json) => !string.IsNullOrWhiteSpace(json) && json.Trim() is not ("[]" or "null");

    /// <summary>The day the confirmed yuan reached the deal price, as the online order list shows it.</summary>
    public static DateTime? FullyPaid(OnlineOrder order)
    {
      decimal paid = 0;
      foreach (var payment in order.Payments.Where(x => x.ReviewStatus == "Confirmed" && x.CurrencyCode == "CNY").OrderBy(x => x.PaidAt).ThenBy(x => x.SubmittedAt))
      {
        paid += payment.Amount;
        if (paid >= order.DealAmount) return payment.PaidAt;
      }
      return null;
    }

    // ----- links -----

    public static AnomalyFixDTO Edit(string label, string anchor) => new() { Label = label, Target = $"edit:{anchor}" };
    public static AnomalyFixDTO Window(string label, string section, string item) => new() { Label = label, Target = $"window:{section}:{item}" };
    public static AnomalyFixDTO Online(string label, string part) => new() { Label = label, Target = $"online:{part}" };
    public static AnomalyFixDTO Page(string label, string path) => new() { Label = label, Target = path };

    // ----- helpers -----

    private static string MonthText(DateTime date, DateTime cutoff) => date.Year == cutoff.Year ? $"{date.Month} 月" : $"{date.Year} 年 {date.Month} 月";

    private static string? MoneyMonths(IEnumerable<DateTime> dates, DateTime cutoff)
    {
      var months = dates.Where(d => d.Date >= cutoff).Select(d => new DateTime(d.Year, d.Month, 1)).Distinct().OrderBy(d => d).ToList();
      return months.Count == 0 ? null : string.Join("、", months.Select(m => MonthText(m, cutoff)));
    }

    /// <summary>A whole segment that is an Excel day number of 2023–2030 (the sheet's date columns came through as numbers).</summary>
    private static DateTime? ExcelDay(string segment) =>
      int.TryParse(segment, NumberStyles.None, CultureInfo.InvariantCulture, out var day) && day is >= 44927 and <= 47848
        ? new DateTime(1899, 12, 30).AddDays(day) : null;

    private static IEnumerable<DateTime> Dates(string text)
    {
      foreach (Match m in DatePattern().Matches(text))
      {
        if (DateTime.TryParse(m.Value.Replace('/', '-'), CultureInfo.InvariantCulture, DateTimeStyles.None, out var date)) yield return date;
      }
      foreach (var segment in text.Split(new[] { '；', ' ', '，', '、' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
      {
        if (ExcelDay(segment) is DateTime day) yield return day;
      }
    }

    [GeneratedRegex(@"BAL-\d{4}")]
    private static partial Regex BalanceNumber();

    [GeneratedRegex(@"20\d\d-\d\d(?!-\d)")]
    private static partial Regex MonthPattern();

    [GeneratedRegex(@"20\d\d[-/]\d{1,2}[-/]\d{1,2}")]
    private static partial Regex DatePattern();
  }
}

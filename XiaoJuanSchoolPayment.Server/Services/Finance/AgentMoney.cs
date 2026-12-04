using XiaoJuanSchoolPayment.Server.Controllers;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// 代理返佣 (user decisions 2026-12-04, docs/agents/agents.md). An agency earns each order's 推荐费 (its rule: a fixed yuan amount or
  /// a percentage of the quote in yuan, local fees excluded). The fee counts in the start month and becomes 待结算 from the month after
  /// (the 推荐费 rule); a cancelled order earns nothing, so what was already settled for it is taken back in the next settlement (待扣回).
  /// What an order has been settled is the sum of its settlement lines, or, for an order marked 已付 before settlements existed, its fee.
  /// </summary>
  public static class AgentMoney
  {
    public const string Settled = "已结算";
    public const string Due = "待结算";
    public const string NotDue = "未到结算";
    public const string ClawBack = "待扣回";
    public const string Nothing = "无返佣";

    /// <summary>Ledger rows of a settlement: money paid to the agency (out) and money it returns (in).</summary>
    public const string PaymentEntryType = "推荐费付款";
    public const string ReturnEntryType = "推荐费退回";

    public static readonly string[] Methods = { "银行转账", "微信", "支付宝", "现金", "其他" };

    public sealed record OrderInput(
      Guid Id, string? Status, DateTime? StartDate, DateTime? EndDate, decimal? ReferralFee, bool ReferralFeePaid, DateTime? ReferralFeePaidAt);

    public sealed record LineInput(Guid OrderId, decimal Amount, bool IsOpening, DateTime PaidOn);

    public sealed record OrderMoney(
      Guid OrderId, string Status, decimal Owed, decimal Settled, decimal Outstanding, string State, string? DueMonth, DateTime? LastSettledOn, bool HasLines);

    public static OrderMoney Compute(OrderInput order, IEnumerable<LineInput> orderLines, DateTime chinaToday)
    {
      // The status as the order list shows it: a past start date reads 已入学 and a past end date 已完成.
      var status = StudentApplicationsController.EffectiveStatus(order.Status, order.StartDate, order.EndDate);
      var fee = Math.Max(order.ReferralFee ?? 0, 0);
      var owed = status == "已取消" ? 0 : fee;
      var lines = orderLines.Where(line => line.OrderId == order.Id).ToList();
      var settled = lines.Count > 0 ? lines.Sum(line => line.Amount) : order.ReferralFeePaid ? fee : 0;
      var outstanding = owed - settled;
      DateTime? due = order.StartDate is DateTime start ? new DateTime(start.Year, start.Month, 1).AddMonths(1) : null;
      var thisMonth = new DateTime(chinaToday.Year, chinaToday.Month, 1);
      string state;
      if (outstanding < 0) state = ClawBack;
      else if (outstanding > 0) state = status != "保留" && due is DateTime dueMonth && dueMonth <= thisMonth ? Due : NotDue;
      else state = settled != 0 ? Settled : Nothing;
      var paidDays = lines.Where(line => !line.IsOpening).Select(line => (DateTime?)line.PaidOn).ToList();
      DateTime? last = paidDays.Count > 0 ? paidDays.Max() : lines.Count == 0 && order.ReferralFeePaid ? order.ReferralFeePaidAt : null;
      return new OrderMoney(order.Id, status, owed, settled, outstanding, state, due?.ToString("yyyy-MM"), last, lines.Count > 0);
    }

    /// <summary>The settlement now: 待结算 and 待扣回 lines (outstanding that is due).</summary>
    public static bool IsPayableNow(OrderMoney money) => money.State == Due || money.State == ClawBack;

    /// <summary>未入学, 在读, 已结课, 保留 or 已取消 (the 线下订单 status chips).</summary>
    public static string Group(string status) => status switch
    {
      "已入学" => "在读",
      "已完成" => "已结课",
      "保留" => "保留",
      "已取消" => "已取消",
      _ => "未入学",
    };

    /// <summary>Weeks between a Sunday arrival (or Monday start) and a Saturday (or Friday) end.</summary>
    public static int? Weeks(DateTime? start, DateTime? end) =>
      start is DateTime s && end is DateTime e && e >= s ? (int)Math.Max(1, Math.Round(((e.Date - s.Date).TotalDays + 1) / 7.0)) : null;

    public static string FeeRule(string? mode, decimal? amount, decimal? percent) =>
      mode == ReferralFees.Percent
        ? $"学生报价（人民币，不含到校学杂费）的 {percent ?? 0:0.##}%"
        : $"每位学生 ¥{amount ?? 0:#,0.##}";
  }
}

namespace XiaoJuanSchoolPayment.Server.Services
{
  using Microsoft.EntityFrameworkCore;
  using XiaoJuanSchoolPayment.Server.Data;
  using XiaoJuanSchoolPayment.Server.Data.Models;

  /// <summary>Loads agency orders with their settlement lines and computes each order's 返佣 state.</summary>
  public static class AgentMoneyData
  {
    public sealed record Row(
      Guid Id, Guid AgentId, string? OrderNumber, string StudentName, string SchoolName, DateTime? StartDate, DateTime? EndDate,
      string? ConsultantName, decimal? QuoteCny, AgentMoney.OrderMoney Money);

    public static async Task<List<Row>> LoadAsync(AppDbContext context, IQueryable<StudentApplication> orders, CancellationToken cancellationToken)
    {
      var list = await orders.AsNoTracking().Where(x => x.ReferralAgentId != null)
        .Select(x => new
        {
          x.Id, AgentId = x.ReferralAgentId!.Value, x.OrderNumber, x.StudentFirstName, x.StudentLastName, SchoolName = x.School!.Name,
          x.StartDate, x.EndDate, x.ConsultantName, x.QuoteCnyAmount, x.Status, x.ReferralFee, x.ReferralFeePaid, x.ReferralFeePaidAt,
        })
        .ToListAsync(cancellationToken);
      var ids = list.Select(x => x.Id).ToList();
      var lines = ids.Count == 0
        ? new List<AgentMoney.LineInput>()
        : await context.AgentSettlementLines.AsNoTracking().Where(line => ids.Contains(line.StudentApplicationId))
          .Select(line => new AgentMoney.LineInput(line.StudentApplicationId, line.Amount, line.IsOpening, line.AgentSettlement!.PaidOn))
          .ToListAsync(cancellationToken);
      var byOrder = lines.ToLookup(line => line.OrderId);
      var today = StudentNotifications.ChinaToday();
      return list.Select(x => new Row(
          x.Id, x.AgentId, x.OrderNumber, $"{x.StudentFirstName} {x.StudentLastName}".Trim(), x.SchoolName ?? "", x.StartDate, x.EndDate,
          x.ConsultantName, x.QuoteCnyAmount,
          AgentMoney.Compute(new AgentMoney.OrderInput(x.Id, x.Status, x.StartDate, x.EndDate, x.ReferralFee, x.ReferralFeePaid, x.ReferralFeePaidAt),
            byOrder[x.Id], today)))
        .ToList();
    }
  }
}

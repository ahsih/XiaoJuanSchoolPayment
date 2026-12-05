using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// 学生退款 rows the finance spreadsheet import wrote straight into the ledger, with no refund on the order's payment: the order kept
  /// showing the money as paid (owner question 2026-12-05, "其他的有没有订单你明知道是错误的，但是你没改的": 孙蕊 LX-0165 showed 7,727 paid
  /// after 6,997 went back). At startup each such row is attached to the order's confirmed payments as a confirmed refund that points
  /// at the existing ledger row, so the books are not touched and nothing is counted twice; rows already attached are skipped.
  /// </summary>
  public static class ImportedRefunds
  {
    public const string ActorName = "财务总表导入";

    private static ClaimsPrincipal Actor { get; } =
      new(new ClaimsIdentity(new[] { new Claim(ClaimTypes.Name, ActorName) }, "system"));

    public static async Task<int> LinkAsync(AppDbContext context, CancellationToken cancellationToken)
    {
      var attached = await context.StudentRefunds.Where(x => x.LedgerEntryId != null).Select(x => x.LedgerEntryId!.Value)
        .Distinct().ToListAsync(cancellationToken);
      var rows = await context.LedgerEntries
        .Where(x => x.EntryType == "学生退款" && x.StudentApplicationId != null && !attached.Contains(x.Id))
        .OrderBy(x => x.Date).ToListAsync(cancellationToken);
      if (rows.Count == 0) return 0;

      var orderIds = rows.Select(x => x.StudentApplicationId!.Value).Distinct().ToList();
      var orders = await context.StudentApplications.Include(x => x.Payments).ThenInclude(x => x.Refunds)
        .Where(x => orderIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, cancellationToken);
      var log = new ChangeLog(context, Actor);
      var linked = 0;
      foreach (var row in rows)
      {
        if (!orders.TryGetValue(row.StudentApplicationId!.Value, out var order)) continue;
        var currency = row.CurrencyCode.ToUpperInvariant();
        var left = Math.Abs(row.Amount);
        // Newest money first: a 多付 or cancellation refund comes off the last payment; a 定金 refund off the 定金 when it is the only one.
        var payments = order.Payments
          .Where(x => x.ReviewStatus == StudentReceipts.ConfirmedStatus && !x.PaidToSchool
            && x.CurrencyCode.Equals(currency, StringComparison.OrdinalIgnoreCase))
          .OrderByDescending(x => x.PaidAt).ThenByDescending(x => x.SubmittedAt).ToList();
        var parts = new List<StudentRefund>();
        foreach (var payment in payments)
        {
          if (left <= 0) break;
          var refundable = payment.Amount - payment.Refunds.Where(x => x.Status != "Returned").Sum(x => x.Amount);
          var amount = Math.Min(left, refundable);
          if (amount <= 0) continue;
          parts.Add(new StudentRefund
          {
            Id = Guid.NewGuid(), StudentApplicationId = order.Id, StudentPaymentId = payment.Id, StudentPayment = payment,
            Amount = decimal.Round(amount, 2), CurrencyCode = currency,
            Kind = order.Status == "已取消" ? "取消报名退款" : "多付退回", Method = "其他",
            Reason = Limit($"{row.Number} {row.Stage}：{row.Note}".Trim(), 500),
            Status = "Confirmed", RefundedAt = row.Date, CnyAmount = currency == "CNY" ? decimal.Round(amount, 2) : null,
            LedgerEntryId = row.Id, SubmittedByName = ActorName, SubmittedAt = row.CreatedAt,
            ReviewedByName = ActorName, ReviewedAt = DateTime.UtcNow,
            ReviewNote = $"财务总表登记的退款 {row.Number}，补记到这笔收款（2026-12-05），流水不变",
          });
          left -= amount;
        }
        // Not enough confirmed money on the order to carry it (袁海忠 LX-0177: the refund is there, his payment never was): left as it is.
        if (parts.Count == 0 || left > 0.005m) continue;
        foreach (var part in parts)
        {
          context.StudentRefunds.Add(part);
          part.StudentPayment!.Refunds.Add(part);
          log.Field("StudentRefund", part.Id.ToString(), order.Id, "退款状态", null,
            $"已退款 · {row.Number} · {ChangeLog.Money(part.Amount, part.CurrencyCode)}（财务总表的退款补记到 {part.StudentPayment.PaymentType}）");
        }
        linked++;
      }
      await context.SaveChangesAsync(cancellationToken);
      return linked;
    }

    private static string Limit(string text, int max) => text.Length <= max ? text : text[..max];
  }
}

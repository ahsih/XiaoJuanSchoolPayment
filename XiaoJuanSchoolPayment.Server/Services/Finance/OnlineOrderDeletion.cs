using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services.Finance
{
  /// <summary>
  /// Deleting an online order made by mistake (2026-12-05, the same rule as offline orders): only the owner deletes, everybody else
  /// asks in 审核与发布. An order with receipts, refunds, partner payments, ledger rows or a renewal after it is refused: cancel it
  /// instead, so money keeps its order. The change log keeps a 删除订单 line.
  /// </summary>
  public static class OnlineOrderDeletion
  {
    public const string LogOrder = "OnlineOrder";

    public static async Task<string?> BlockerAsync(AppDbContext context, OnlineOrder order, CancellationToken cancellationToken)
    {
      var id = order.Id;
      string? blocked =
        await context.OnlineOrderPayments.AnyAsync(x => x.OnlineOrderId == id, cancellationToken) ? "收款"
        : await context.OnlineOrderRefunds.AnyAsync(x => x.OnlineOrderId == id, cancellationToken) ? "退款"
        : await context.OnlinePartnerPayments.AnyAsync(x => x.OnlineOrderId == id, cancellationToken) ? "付合作方"
        : await context.LedgerEntries.AnyAsync(x => x.OnlineOrderId == id, cancellationToken) ? "流水"
        : await context.OnlineOrders.AnyAsync(x => x.PreviousOrderId == id, cancellationToken) ? "续费订单"
        : null;
      return blocked == null ? null : $"这张线上订单有{blocked}记录，不能删除；请改为取消订单。";
    }

    /// <summary>Removes the order (the caller saves) and closes its waiting delete requests; returns those requests.</summary>
    public static async Task<List<OrderDeletionRequest>> DeleteAsync(AppDbContext context, ChangeLog log, OnlineOrder order, string? studentName,
      Action<OrderDeletionRequest> decide, CancellationToken cancellationToken)
    {
      log.Field(LogOrder, order.Id.ToString(), null, "删除订单", $"{order.OrderNumber} · {studentName} · {order.Partner} · {order.PackageName}", null);
      foreach (var issue in await context.ImportedIssues.Where(x => x.OnlineOrderId == order.Id).ToListAsync(cancellationToken)) issue.OnlineOrderId = null;
      context.OnlineOrders.Remove(order);
      var waiting = await context.OrderDeletionRequests.Where(x => x.OnlineOrderId == order.Id && x.Status == OrderDeletionRequest.Pending).ToListAsync(cancellationToken);
      foreach (var row in waiting) decide(row);
      return waiting;
    }
  }
}

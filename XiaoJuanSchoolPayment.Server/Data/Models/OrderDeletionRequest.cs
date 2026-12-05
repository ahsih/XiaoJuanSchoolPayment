using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// An employee's request to delete an order made by mistake, such as a duplicate (owner decision 2026-12-05: 删除提交给老板审核).
  /// Only the owner deletes; 管理, 顾问 and 助理顾问 ask here and the owner approves or returns it in 审核与发布. The row stays as a
  /// record after the order is gone, so it has no foreign key to the order.
  /// </summary>
  public class OrderDeletionRequest
  {
    public const string Pending = "Pending";
    public const string Deleted = "Deleted";
    public const string Returned = "Returned";

    public Guid Id { get; set; }
    /// <summary>The offline order; Guid.Empty for an online order (OnlineOrderId set, 2026-12-05).</summary>
    public Guid StudentApplicationId { get; set; }
    /// <summary>An online order (OL) to delete; null for offline orders.</summary>
    public Guid? OnlineOrderId { get; set; }
    [MaxLength(40)]
    public string? OrderNumber { get; set; }
    [MaxLength(200)]
    public string? StudentName { get; set; }
    [MaxLength(500)]
    public required string Reason { get; set; }
    [MaxLength(450)]
    public string? RequestedByUserId { get; set; }
    [MaxLength(256)]
    public string? RequestedByName { get; set; }
    public DateTime RequestedAt { get; set; }
    [MaxLength(20)]
    public string Status { get; set; } = Pending;
    [MaxLength(500)]
    public string? DecisionNote { get; set; }
    [MaxLength(256)]
    public string? DecidedByName { get; set; }
    public DateTime? DecidedAt { get; set; }
  }
}

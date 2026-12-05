using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// An open item from the finance spreadsheet's 问题明细 sheet, imported so nothing still to be filled in is lost (finance review
  /// 2026-12-01). Shown in 异常待办 until 管理 marks it handled. Rows with <c>Sheet</c> 订单核对 are 待顾问确认 items instead (owner
  /// request 2026-12-04): something the order's 顾问 must confirm, shown to them in 异常待办 until they confirm it with a note.
  /// </summary>
  public class ImportedIssue
  {
    public Guid Id { get; set; }
    [MaxLength(80)]
    public string? Sheet { get; set; }
    [MaxLength(120)]
    public string? Reference { get; set; }
    [MaxLength(120)]
    public string? StudentName { get; set; }
    [MaxLength(80)]
    public required string IssueType { get; set; }
    [MaxLength(500)]
    public string? OriginalValue { get; set; }
    [MaxLength(1000)]
    public string? Suggestion { get; set; }
    [MaxLength(80)]
    public string? Status { get; set; }
    [MaxLength(40)]
    public string? AffectsProfit { get; set; }
    [MaxLength(1000)]
    public string? Note { get; set; }
    public Guid? StudentApplicationId { get; set; }
    public Guid? OnlineOrderId { get; set; }
    /// <summary>The employee a 待顾问确认 item without an order is addressed to (a student with no order yet: should one be made?).</summary>
    [MaxLength(255)]
    public string? AssignedUserId { get; set; }
    public bool Resolved { get; set; }
    [MaxLength(256)]
    public string? ResolvedByName { get; set; }
    public DateTime? ResolvedAt { get; set; }
    /// <summary>What whoever closed a finance-sheet item wrote (2026-12-05); 待顾问确认 items keep their answer in Note.</summary>
    [MaxLength(500)]
    public string? ResolutionNote { get; set; }
    public DateTime ImportedAt { get; set; }
  }
}

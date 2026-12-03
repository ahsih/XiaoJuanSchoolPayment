using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// One recorded change (user decision 2026-11-30, finance requirement): who changed which field of which record, when, the
  /// value before and after, and why. Amounts, statuses, dates, employee links and account changes are logged; rows are never
  /// edited or deleted.
  /// </summary>
  public class ChangeLogEntry
  {
    public Guid Id { get; set; }
    /// <summary>StudentApplication, StudentPayment, Employee or QuoteAccess.</summary>
    [MaxLength(40)]
    public required string EntityType { get; set; }
    [MaxLength(255)]
    public required string EntityId { get; set; }
    /// <summary>The student record a payment belongs to, so a record's history shows its payments too.</summary>
    public Guid? StudentApplicationId { get; set; }
    /// <summary>Chinese field label shown in the history, for example 状态 or 应付费用.</summary>
    [MaxLength(100)]
    public required string Field { get; set; }
    [MaxLength(2000)]
    public string? OldValue { get; set; }
    [MaxLength(2000)]
    public string? NewValue { get; set; }
    [MaxLength(500)]
    public string? Reason { get; set; }
    [MaxLength(255)]
    public string? ChangedByUserId { get; set; }
    [MaxLength(256)]
    public string? ChangedByName { get; set; }
    public DateTime ChangedAt { get; set; }
  }
}

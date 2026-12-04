using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// A reschedule (改期), deposit hold (保留) or cancellation (取消) a consultant recorded for an enrolled student
  /// (user decision 2026-12-03). It changes the order like 快速改状态: a reviewer's change (管理, the owner, the order's
  /// 主顾问) reaches the student's published view at once, a 助理顾问's goes to the 主顾问's review. Only Admin/Manager may
  /// approve a reschedule or hold asked for less than 4 weeks before the start. Students never create these.
  /// </summary>
  public class StudentApplicationChange : AuditableEntity
  {
    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }

    /// <summary>Reschedule, Hold or Cancel.</summary>
    [MaxLength(20)]
    public required string ChangeType { get; set; }

    /// <summary>The day the student asked; the 4-week rule counts from it.</summary>
    public DateTime RequestedOn { get; set; }

    [MaxLength(500)]
    public required string Reason { get; set; }

    public DateTime? OriginalStartDate { get; set; }

    public DateTime? NewStartDate { get; set; }

    /// <summary>Days from <see cref="RequestedOn"/> to <see cref="OriginalStartDate"/>.</summary>
    public int? DaysBeforeStart { get; set; }

    /// <summary>What happens to the 2,000-yuan registration deposit, in one short Chinese line.</summary>
    [MaxLength(100)]
    public required string DepositOutcome { get; set; }

    public DateTime? DepositRetainedUntil { get; set; }

    [MaxLength(50)]
    public required string PreviousStatus { get; set; }

    [MaxLength(50)]
    public required string NewStatus { get; set; }

    [MaxLength(500)]
    public string? SpecialApprovalReason { get; set; }

    /// <summary>Employees only: the school's answer, its change or cancellation fees, refunds.</summary>
    [MaxLength(1000)]
    public string? InternalNote { get; set; }

    [MaxLength(450)]
    public string? CreatedByUserId { get; set; }

    [MaxLength(256)]
    public string? CreatedByName { get; set; }

    public DateTime CreatedAt { get; set; }
  }
}

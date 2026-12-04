using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// An employee's check of one commission line of their payroll (owner decision 2026-12-04): the employee sees how the line was
  /// calculated and marks it 已核对, or 有异议 with a note and the amount they think is right. An assistant's line also needs the order's
  /// main consultant to check it. The owner sees a month as 待发工资明细，请核对 once every line is checked, and answers each dispute.
  /// One row per employee and line key; a check holds only for the <see cref="Amount"/> it was made on and only until that line is paid,
  /// so a later difference asks again.
  /// </summary>
  public class PayrollLineCheck
  {
    public Guid Id { get; set; }
    [MaxLength(255)]
    public required string EmployeeUserId { get; set; }
    [MaxLength(160)]
    public required string LineKey { get; set; }
    /// <summary>The line amount the checks below were made on.</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    /// <summary>When the row was (re)started for <see cref="Amount"/>; a payroll run paid after it makes the row stale.</summary>
    public DateTime AmountSetAt { get; set; }

    /// <summary>The employee's own check: 已核对 or 有异议.</summary>
    [MaxLength(20)]
    public string? Status { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal? ClaimedAmount { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    public DateTime? CheckedAt { get; set; }

    /// <summary>The main consultant's check of an assistant line: 已核对 or 有异议.</summary>
    [MaxLength(20)]
    public string? MainStatus { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal? MainClaimedAmount { get; set; }
    [MaxLength(500)]
    public string? MainNote { get; set; }
    [MaxLength(256)]
    public string? MainCheckedByName { get; set; }
    public DateTime? MainCheckedAt { get; set; }

    /// <summary>The owner's answer to a dispute; a resolved line counts as checked.</summary>
    [MaxLength(500)]
    public string? Resolution { get; set; }
    [MaxLength(256)]
    public string? ResolvedByName { get; set; }
    public DateTime? ResolvedAt { get; set; }
  }
}

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// Money an employee paid for the company and claims back (报销, owner decision 2026-12-04): a SIM card bought for a student, the fee
  /// for filling in the entry QR code, an office expense. Each claim carries a proof (invoice, payment screenshot or the platform's order
  /// number); the owner approves it and it is paid with that month's payroll as a 报销 line.
  /// </summary>
  public class ExpenseClaim
  {
    public Guid Id { get; set; }
    /// <summary>BX-0001.</summary>
    [MaxLength(20)]
    public string? Number { get; set; }
    [MaxLength(255)]
    public required string EmployeeUserId { get; set; }
    [MaxLength(256)]
    public string? EmployeeName { get; set; }
    /// <summary>手机卡, 入境二维码, 行政 or 其他.</summary>
    [MaxLength(20)]
    public required string Kind { get; set; }
    /// <summary>Yuan.</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [WallClockTime]
    public DateTime SpentOn { get; set; }
    /// <summary>The order the money was spent for (a student's SIM card or entry QR code).</summary>
    public Guid? StudentApplicationId { get; set; }
    /// <summary>The shop's order number (淘宝, 拼多多, 京东 …), kept unique across claims.</summary>
    [MaxLength(80)]
    public string? PlatformOrderNumber { get; set; }
    [MaxLength(500)]
    public string? ProofPath { get; set; }
    [MaxLength(255)]
    public string? ProofFileName { get; set; }
    [MaxLength(100)]
    public string? ProofContentType { get; set; }
    [MaxLength(64)]
    public string? ProofSha256 { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    /// <summary>Why a second claim of the same kind for the same student is right (a lost card, a second trip).</summary>
    [MaxLength(300)]
    public string? DuplicateReason { get; set; }
    /// <summary>待审核, 已批准 or 已退回.</summary>
    [MaxLength(20)]
    public required string Status { get; set; }
    [MaxLength(500)]
    public string? ReviewNote { get; set; }
    [MaxLength(256)]
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    /// <summary>The payroll month an approved claim is paid with (the month it was spent, or the first month the backend computes).</summary>
    [MaxLength(7)]
    public string? PayrollMonth { get; set; }
    public DateTime CreatedAt { get; set; }
  }
}

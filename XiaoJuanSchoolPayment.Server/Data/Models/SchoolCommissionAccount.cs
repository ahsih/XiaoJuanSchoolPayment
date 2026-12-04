using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// 在校佣金转校 (user request 2026-12-04): a school that holds our commission pays part of it to another school for us. The amount
  /// leaves the first school's 在校佣金 (FinanceBalanceUse rows, oldest first) and opens a 在校佣金 balance at the second school, which
  /// may be in another currency (ToAmount is what the second school confirms it received). No cash moves, so there is no ledger row.
  /// </summary>
  public class SchoolCommissionTransfer
  {
    public Guid Id { get; set; }
    [MaxLength(150)]
    public required string FromHolder { get; set; }
    [MaxLength(10)]
    public required string FromCurrencyCode { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal FromAmount { get; set; }
    [MaxLength(150)]
    public required string ToHolder { get; set; }
    [MaxLength(10)]
    public required string ToCurrencyCode { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal ToAmount { get; set; }
    [WallClockTime]
    public DateTime Date { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    /// <summary>The balance opened at the receiving school.</summary>
    public Guid? ToBalanceId { get; set; }
    [MaxLength(255)]
    public string? ProofFileName { get; set; }
    [MaxLength(500)]
    public string? ProofFilePath { get; set; }
    [MaxLength(100)]
    public string? ProofContentType { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  /// <summary>
  /// 在校佣金调整 (2026-12-04): a change to what a school holds for us that no order payment explains. Adding (学校奖励佣金, 补登佣金,
  /// 对账差额, 其他调整) opens a 在校佣金 balance (BalanceId); taking off (学校扣回佣金, 对账差额, 其他调整; Amount below 0) takes it from
  /// the school's balances oldest first (FinanceBalanceUse.SchoolCommissionAdjustmentId), never more than the school holds.
  /// </summary>
  public class SchoolCommissionAdjustment
  {
    public Guid Id { get; set; }
    [MaxLength(150)]
    public required string Holder { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }
    /// <summary>Above 0 adds, below 0 takes off.</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(30)]
    public required string Reason { get; set; }
    [WallClockTime]
    public DateTime Date { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    /// <summary>The order it concerns, for the record only (an order's profit still comes from its payments).</summary>
    public Guid? StudentApplicationId { get; set; }
    /// <summary>The balance an addition opened.</summary>
    public Guid? BalanceId { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  /// <summary>
  /// 学校对账 (2026-12-04): the balance a school states for us on a date, beside what our statement shows then, so a difference is
  /// seen at once. A record only; it changes no balance (a difference is fixed with an adjustment).
  /// </summary>
  public class SchoolCommissionCheck
  {
    public Guid Id { get; set; }
    [MaxLength(150)]
    public required string Holder { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }
    [WallClockTime]
    public DateTime Date { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal SchoolAmount { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal OurAmount { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    [MaxLength(255)]
    public string? ProofFileName { get; set; }
    [MaxLength(500)]
    public string? ProofFilePath { get; set; }
    [MaxLength(100)]
    public string? ProofContentType { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }
}

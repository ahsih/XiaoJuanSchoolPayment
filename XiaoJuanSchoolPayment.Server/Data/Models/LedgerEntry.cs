using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// A money movement (收付款流水, number LS-00001), always tied to an order (finance requirement: every amount is a ledger row under
  /// an order). Phase 1 writes a 学生收款 row when 管理 confirms a student payment; school payments, refunds and expenses follow in
  /// later phases. Foreign-currency rows keep the rate they used, its date and source, so later rate changes never alter them.
  /// </summary>
  public class LedgerEntry
  {
    public Guid Id { get; set; }

    [MaxLength(20)]
    public required string Number { get; set; }

    [WallClockTime]
    public DateTime Date { get; set; }

    /// <summary>The offline order (LX) this row belongs to; exactly one of this and OnlineOrderId is set.</summary>
    public Guid? StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }

    /// <summary>The confirmed student payment this row records, when it comes from one.</summary>
    public Guid? StudentPaymentId { get; set; }

    /// <summary>The online order (OL) this row belongs to.</summary>
    public Guid? OnlineOrderId { get; set; }
    public OnlineOrder? OnlineOrder { get; set; }

    /// <summary>The confirmed online-order payment this row records.</summary>
    public Guid? OnlineOrderPaymentId { get; set; }

    /// <summary>线下游学 or 线上课程.</summary>
    [MaxLength(20)]
    public required string BusinessType { get; set; }

    /// <summary>学生收款, 学生退款, 学校付款, 学校代收学生款, 顾问工资付款, 公司支出 or 调整.</summary>
    [MaxLength(20)]
    public required string EntryType { get; set; }

    /// <summary>The payment stage, e.g. 定金 or 尾款.</summary>
    [MaxLength(50)]
    public string? Stage { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }

    [MaxLength(10)]
    public required string CurrencyCode { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal CnyAmount { get; set; }

    /// <summary>The yuan amount is an estimate at the live rate (暂估) until the actual deduction is known.</summary>
    public bool IsEstimate { get; set; }

    /// <summary>The school payment this row records.</summary>
    public Guid? SchoolPaymentId { get; set; }

    /// <summary>Yuan per unit of the currency (1 for 人民币).</summary>
    [Column(TypeName = "decimal(18,6)")]
    public decimal Rate { get; set; }

    [WallClockTime]
    public DateTime? RateDate { get; set; }

    [MaxLength(50)]
    public string? RateSource { get; set; }

    [MaxLength(150)]
    public string? Account { get; set; }

    [MaxLength(150)]
    public string? Counterparty { get; set; }

    [MaxLength(500)]
    public string? Note { get; set; }

    [MaxLength(255)]
    public string? CreatedByUserId { get; set; }

    [MaxLength(256)]
    public string? CreatedByName { get; set; }

    public DateTime CreatedAt { get; set; }
  }
}

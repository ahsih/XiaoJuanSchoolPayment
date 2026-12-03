using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// 付学校申请 (user decision 2026-12-03): the 主顾问 (or 管理/the owner) asks for a payment to the school from the school's agency
  /// invoice, naming the school's receiving account. It is not money yet: CommissionEngine and the finance pages read only
  /// SchoolPayment, which is created when the owner (or an employee given CanPaySchools) pays the request.
  /// </summary>
  public class SchoolPaymentRequest
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }

    /// <summary>定金, 尾款, 全款, 违约金 or 其他, as on SchoolPayment.</summary>
    [MaxLength(20)]
    public required string Stage { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }

    /// <summary>The school's payment deadline from its invoice, when it gives one.</summary>
    [WallClockTime]
    public DateTime? DueDate { get; set; }

    public Guid? SchoolPayeeAccountId { get; set; }
    public SchoolPayeeAccount? SchoolPayeeAccount { get; set; }

    /// <summary>The account details as submitted, so a later edit to the account cannot change what was asked.</summary>
    [MaxLength(1000)]
    public required string PayeeAccountSnapshot { get; set; }

    [MaxLength(500)]
    public string? Note { get; set; }

    /// <summary>Pending, Paid or Returned.</summary>
    [MaxLength(20)]
    public string Status { get; set; } = "Pending";

    [MaxLength(450)]
    public string? SubmittedByUserId { get; set; }
    [MaxLength(256)]
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }

    [MaxLength(256)]
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    [MaxLength(500)]
    public string? ReviewNote { get; set; }

    /// <summary>The school payment that paid this request.</summary>
    public Guid? SchoolPaymentId { get; set; }
  }

  /// <summary>
  /// 退款申请 (user decision 2026-12-03), for example a WeChat deposit returned after the student paid everything to the company
  /// account for an invoice. The order's 主顾问 or 助理顾问 asks; the owner (or an employee given CanConfirmRefunds) refunds and
  /// confirms, which writes the 学生退款 ledger row. A refund always belongs to one confirmed student payment and never exceeds
  /// what is left of it.
  /// </summary>
  public class StudentRefund
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }

    public Guid StudentPaymentId { get; set; }
    public StudentPayment? StudentPayment { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }

    /// <summary>多付退回, 改付对公退回, 取消报名退款 or 其他 (user decision 2026-12-03).</summary>
    [MaxLength(20)]
    public string Kind { get; set; } = "其他";
    /// <summary>
    /// A 定金 refunded on cancellation: the company's registration deposit is not refundable, so this is an exception that only the
    /// owner may confirm.
    /// </summary>
    public bool DepositException { get; set; }

    /// <summary>How the money goes back (原路退回, 微信, 支付宝, 银行转账 or 其他).</summary>
    [MaxLength(50)]
    public required string Method { get; set; }

    [MaxLength(500)]
    public required string Reason { get; set; }

    /// <summary>Pending, Confirmed or Returned.</summary>
    [MaxLength(20)]
    public string Status { get; set; } = "Pending";

    /// <summary>When the money went back, to the minute; set on confirmation.</summary>
    [WallClockTime]
    public DateTime? RefundedAt { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal? CnyAmount { get; set; }
    public Guid? LedgerEntryId { get; set; }
    /// <summary>The refund screenshot, required on confirmation.</summary>
    [MaxLength(255)]
    public string? ProofFileName { get; set; }
    [MaxLength(500)]
    public string? ProofFilePath { get; set; }
    [MaxLength(100)]
    public string? ProofContentType { get; set; }

    [MaxLength(450)]
    public string? SubmittedByUserId { get; set; }
    [MaxLength(256)]
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }

    [MaxLength(256)]
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    [MaxLength(500)]
    public string? ReviewNote { get; set; }
  }

  /// <summary>
  /// 在校佣金 (user decision 2026-12-03): on a 学校直收 order the school keeps our commission. The 主顾问 (or 管理/the owner) enters
  /// it from the school's invoice; the owner (or an employee given CanPaySchools) confirms it with its yuan value, which opens a
  /// 在校佣金 balance (FinanceBalance) held by the school. The balance is later collected (SchoolCommissionReceipt) or used to pay
  /// that school for other students (SchoolPayment from a balance). Commissions treat the yuan value as the order's profit.
  /// </summary>
  public class SchoolHeldCommission
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }

    /// <summary>Pending, Confirmed or Returned.</summary>
    [MaxLength(20)]
    public string Status { get; set; } = "Pending";
    [Column(TypeName = "decimal(18,2)")]
    public decimal? CnyAmount { get; set; }
    [WallClockTime]
    public DateTime? RateDate { get; set; }
    /// <summary>The 在校佣金 balance opened on confirmation.</summary>
    public Guid? FinanceBalanceId { get; set; }

    [MaxLength(450)]
    public string? SubmittedByUserId { get; set; }
    [MaxLength(256)]
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }
    [MaxLength(256)]
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    [MaxLength(500)]
    public string? ReviewNote { get; set; }
  }

  /// <summary>
  /// 学校转来佣金 (user decision 2026-12-03): a school sends us the commission it held. The amount is taken from that school's open
  /// 在校佣金 balances of the same currency, oldest first (one FinanceBalanceUse each), and the yuan received is a ledger row.
  /// </summary>
  public class SchoolCommissionReceipt
  {
    public Guid Id { get; set; }
    /// <summary>The school as the balances name it (FinanceBalance.Holder).</summary>
    [MaxLength(150)]
    public required string Holder { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal CnyAmount { get; set; }
    [WallClockTime]
    public DateTime ReceivedAt { get; set; }
    /// <summary>Our account the money arrived in.</summary>
    [MaxLength(150)]
    public string? Account { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    public Guid? LedgerEntryId { get; set; }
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

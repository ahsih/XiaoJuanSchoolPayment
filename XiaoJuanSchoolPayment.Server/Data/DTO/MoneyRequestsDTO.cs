using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  /// <summary>The signed-in employee's money rights (user decision 2026-12-03); the owner has all three.</summary>
  public class MoneyRightsDTO
  {
    public bool Receipts { get; set; }
    public bool SchoolPayments { get; set; }
    public bool Refunds { get; set; }
  }

  /// <summary>The owner opens or closes an employee's money rights.</summary>
  public class SetMoneyRightsDTO
  {
    public bool CanConfirmReceipts { get; set; }
    public bool CanPaySchools { get; set; }
    public bool CanConfirmRefunds { get; set; }
  }

  public class SchoolPayeeAccountDTO
  {
    public Guid Id { get; set; }
    public Guid SchoolId { get; set; }
    public required string AccountName { get; set; }
    public required string BankName { get; set; }
    public required string AccountNumber { get; set; }
    public string? SwiftCode { get; set; }
    public string? BankAddress { get; set; }
    public string? CurrencyCode { get; set; }
    public string? Note { get; set; }
    public bool IsDefault { get; set; }
    public bool IsArchived { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    public string? VerifiedByName { get; set; }
    public DateTime? VerifiedAt { get; set; }
  }

  public class SaveSchoolPayeeAccountDTO
  {
    public Guid SchoolId { get; set; }
    [Required, MaxLength(150)]
    public required string AccountName { get; set; }
    [Required, MaxLength(150)]
    public required string BankName { get; set; }
    [Required, MaxLength(100)]
    public required string AccountNumber { get; set; }
    [MaxLength(30)]
    public string? SwiftCode { get; set; }
    [MaxLength(300)]
    public string? BankAddress { get; set; }
    [MaxLength(10)]
    public string? CurrencyCode { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    public bool IsDefault { get; set; }
  }

  public class SchoolPaymentRequestDTO
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public string? SchoolName { get; set; }
    public required string Stage { get; set; }
    public decimal Amount { get; set; }
    public required string CurrencyCode { get; set; }
    public DateTime? DueDate { get; set; }
    public Guid? SchoolPayeeAccountId { get; set; }
    public required string PayeeAccountSnapshot { get; set; }
    /// <summary>Verified (paid to before, unchanged), Unverified (never paid to), Changed (edited since the request) or Missing.</summary>
    public required string PayeeAccountStatus { get; set; }
    public bool PayeeAccountIsDefault { get; set; }
    public string? Note { get; set; }
    public required string Status { get; set; }
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewNote { get; set; }
    public Guid? SchoolPaymentId { get; set; }
    /// <summary>The part to take from OffsetHolder's 在校佣金 (2026-12-04); the rest is paid by bank.</summary>
    public decimal? OffsetAmount { get; set; }
    public string? OffsetHolder { get; set; }
  }

  public class SubmitSchoolPaymentRequestDTO
  {
    [Required, MaxLength(20)]
    public required string Stage { get; set; }
    [Range(0.01, 100000000)]
    public decimal Amount { get; set; }
    [Required, MaxLength(10)]
    public required string CurrencyCode { get; set; }
    public DateTime? DueDate { get; set; }
    /// <summary>Required unless 在校佣金 pays the whole amount.</summary>
    public Guid? SchoolPayeeAccountId { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    /// <summary>The part to take from OffsetHolder's 在校佣金 (2026-12-04), in the request's currency.</summary>
    public decimal? OffsetAmount { get; set; }
    [MaxLength(150)]
    public string? OffsetHolder { get; set; }
  }

  public class StudentRefundDTO
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public string? SchoolName { get; set; }
    public Guid StudentPaymentId { get; set; }
    /// <summary>The refunded payment in one line: type, method, account, date and amount.</summary>
    public string? PaymentSummary { get; set; }
    public decimal Amount { get; set; }
    public required string CurrencyCode { get; set; }
    public required string Method { get; set; }
    public required string Reason { get; set; }
    public required string Status { get; set; }
    public DateTime? RefundedAt { get; set; }
    public decimal? CnyAmount { get; set; }
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewNote { get; set; }
    /// <summary>多付退回, 改付对公退回, 取消报名退款 or 其他.</summary>
    public string Kind { get; set; } = "其他";
    /// <summary>A 定金 refunded on cancellation against the company rule; only the owner confirms it.</summary>
    public bool DepositException { get; set; }
    public string? ProofFileName { get; set; }
    public string? ProofUrl { get; set; }
  }

  public class SubmitStudentRefundDTO
  {
    public Guid StudentPaymentId { get; set; }
    [Range(0.01, 100000000)]
    public decimal Amount { get; set; }
    [Required, MaxLength(50)]
    public required string Method { get; set; }
    [Required, MaxLength(500)]
    public required string Reason { get; set; }
    [MaxLength(20)]
    public string? Kind { get; set; }
    public bool DepositException { get; set; }
  }

  public class ConfirmStudentRefundDTO
  {
    /// <summary>
    /// The amount actually refunded, in the refund's currency (user report 2026-12-04: "退款金额不是固定的"); the requested amount
    /// when left out. At most what the payment still has to refund.
    /// </summary>
    public decimal? Amount { get; set; }
    /// <summary>When the money went back; now when left out.</summary>
    public DateTime? RefundedAt { get; set; }
    /// <summary>Yuan actually refunded, required for a foreign-currency refund.</summary>
    public decimal? CnyAmount { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
  }

  public class ReturnMoneyRequestDTO
  {
    [Required, MaxLength(500)]
    public required string Reason { get; set; }
  }

  /// <summary>Requests waiting for the signed-in employee: only the kinds they may confirm.</summary>
  public class MoneyQueueDTO
  {
    public IList<SchoolPaymentRequestDTO> SchoolPaymentRequests { get; set; } = [];
    public IList<StudentRefundDTO> Refunds { get; set; } = [];
    /// <summary>线上订单 refunds and 付合作方 requests (2026-12-05).</summary>
    public IList<OnlineOrderRefundDTO> OnlineRefunds { get; set; } = [];
    public IList<OnlinePartnerPaymentDTO> PartnerPayments { get; set; } = [];
  }

  /// <summary>Money one school holds for us in one currency: what it holds, what it sent us, what paid students' school fees.</summary>
  public class SchoolHeldSummaryDTO
  {
    public required string Holder { get; set; }
    public required string CurrencyCode { get; set; }
    public decimal Total { get; set; }
    public decimal Collected { get; set; }
    public decimal Offset { get; set; }
    public decimal OtherUsed { get; set; }
    public decimal Remaining { get; set; }
    public IList<SchoolHeldBalanceDTO> Balances { get; set; } = [];
    public IList<SchoolCommissionReceiptDTO> Receipts { get; set; } = [];
  }

  public class SchoolHeldBalanceDTO
  {
    public Guid BalanceId { get; set; }
    public required string Number { get; set; }
    public Guid? StudentApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public decimal Amount { get; set; }
    public decimal Remaining { get; set; }
    public DateTime Date { get; set; }
    public string? Kind { get; set; }
    /// <summary>Where the money came from: the student's payment type (学生直付学校) or the balance note.</summary>
    public string? Source { get; set; }
    /// <summary>Where it went: which student's school fee it paid, or sent to us.</summary>
    public IList<SchoolHeldUseDTO> Uses { get; set; } = [];
  }

  public class SchoolHeldUseDTO
  {
    public DateTime Date { get; set; }
    public decimal Amount { get; set; }
    public required string Text { get; set; }
  }

  public class SchoolCommissionReceiptDTO
  {
    public Guid Id { get; set; }
    public required string Holder { get; set; }
    public decimal Amount { get; set; }
    public required string CurrencyCode { get; set; }
    public decimal CnyAmount { get; set; }
    public DateTime ReceivedAt { get; set; }
    public string? Account { get; set; }
    public string? Note { get; set; }
    public string? LedgerNumber { get; set; }
    public string? ProofFileName { get; set; }
    public string? ProofUrl { get; set; }
    public string? CreatedByName { get; set; }
    public string Method { get; set; } = "银行转账";
    public string? CollectedBy { get; set; }
    public string? ReceivedCurrencyCode { get; set; }
    public decimal? ReceivedAmount { get; set; }
  }

  public class SaveSchoolCommissionReceiptDTO
  {
    [Required, MaxLength(150)]
    public required string Holder { get; set; }
    [Required, MaxLength(10)]
    public required string CurrencyCode { get; set; }
    [Range(0.01, 100000000)]
    public decimal Amount { get; set; }
    /// <summary>Yuan that actually arrived.</summary>
    [Range(0.01, 100000000)]
    public decimal CnyAmount { get; set; }
    public DateTime ReceivedAt { get; set; }
    [MaxLength(150)]
    public string? Account { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    /// <summary>银行转账 (default) or 现金 (collected at the school, 2026-12-04).</summary>
    [MaxLength(20)]
    public string? Method { get; set; }
    [MaxLength(100)]
    public string? CollectedBy { get; set; }
    /// <summary>What was handed over when it is another currency than the balance (pesos for a dollar balance).</summary>
    [MaxLength(10)]
    public string? ReceivedCurrencyCode { get; set; }
    public decimal? ReceivedAmount { get; set; }
  }
}

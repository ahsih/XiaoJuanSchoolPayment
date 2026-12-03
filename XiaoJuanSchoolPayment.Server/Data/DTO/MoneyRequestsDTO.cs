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
    public Guid SchoolPayeeAccountId { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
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
  }

  public class ConfirmStudentRefundDTO
  {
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
  }
}

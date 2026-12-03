using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  public class CommissionSplitDTO
  {
    [Required, MaxLength(255)]
    public required string UserId { get; set; }
    /// <summary>Read-only: the employee's name.</summary>
    public string? Name { get; set; }
    [Range(1, 100)]
    public decimal Percent { get; set; }
  }

  public class OnlineOrderDTO
  {
    public Guid Id { get; set; }
    public required string OrderNumber { get; set; }
    public Guid StudentProfileId { get; set; }
    public string? StudentName { get; set; }
    public string? StudentPhone { get; set; }
    public required string Partner { get; set; }
    public required string PackageName { get; set; }
    public string? CourseType { get; set; }
    public int LessonMinutes { get; set; }
    public int Months { get; set; }
    public int LessonsPerMonth { get; set; }
    public int LessonsPurchased { get; set; }
    public int BonusLessons { get; set; }
    public DateTime EnrollmentDate { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public decimal DealAmount { get; set; }
    public required string Status { get; set; }
    public string? CancelReason { get; set; }
    public DateTime? CancelledAt { get; set; }
    public bool AccountOpened { get; set; }
    public DateTime? AccountOpenedAt { get; set; }
    public string? ConsultantUserId { get; set; }
    public string? ConsultantName { get; set; }
    public string? AssistantUserId { get; set; }
    public string? AssistantName { get; set; }
    public bool IsAgency { get; set; }
    public IList<CommissionSplitDTO> CommissionSplits { get; set; } = new List<CommissionSplitDTO>();
    public string? Note { get; set; }
    /// <summary>Confirmed yuan received and what is still owed.</summary>
    public decimal PaidCny { get; set; }
    public decimal RemainingCny { get; set; }
    /// <summary>The confirmed payment that brought the total to the deal price (全款收齐日期).</summary>
    public DateTime? FullyPaidDate { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime LastUpdated { get; set; }
    public IList<OnlineOrderPaymentDTO> Payments { get; set; } = new List<OnlineOrderPaymentDTO>();
  }

  public class SaveOnlineOrderDTO
  {
    public Guid StudentProfileId { get; set; }
    [Required, MaxLength(30)]
    public required string Partner { get; set; }
    [Required, MaxLength(100)]
    public required string PackageName { get; set; }
    [MaxLength(20)]
    public string? CourseType { get; set; }
    public int LessonMinutes { get; set; }
    [Range(0, 120)]
    public int Months { get; set; }
    [Range(0, 1000)]
    public int LessonsPerMonth { get; set; }
    [Range(0, 10000)]
    public int LessonsPurchased { get; set; }
    [Range(0, 10000)]
    public int BonusLessons { get; set; }
    public DateTime? EnrollmentDate { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? ExpiryDate { get; set; }
    [Range(0, 10000000)]
    public decimal DealAmount { get; set; }
    [MaxLength(20)]
    public string? Status { get; set; }
    [MaxLength(500)]
    public string? CancelReason { get; set; }
    public bool AccountOpened { get; set; }
    [MaxLength(255)]
    public string? ConsultantUserId { get; set; }
    [MaxLength(255)]
    public string? AssistantUserId { get; set; }
    public bool IsAgency { get; set; }
    public IList<CommissionSplitDTO> CommissionSplits { get; set; } = new List<CommissionSplitDTO>();
    [MaxLength(1000)]
    public string? Note { get; set; }
    /// <summary>Required when the deal price changes.</summary>
    [MaxLength(500)]
    public string? ChangeReason { get; set; }
  }

  public class OnlineOrderPaymentDTO
  {
    public Guid Id { get; set; }
    public Guid OnlineOrderId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public required string PayerName { get; set; }
    public required string Stage { get; set; }
    public decimal Amount { get; set; }
    public required string CurrencyCode { get; set; }
    public DateTime PaidAt { get; set; }
    public string? ReceivingAccount { get; set; }
    public string? Note { get; set; }
    public required string ReviewStatus { get; set; }
    public string? ReviewNote { get; set; }
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public required string OriginalFileName { get; set; }
    /// <summary>Warnings the submitter accepted (疑似重复, 多收).</summary>
    public string? Warning { get; set; }
  }

  public class OnlineOrderPaymentSubmissionDTO
  {
    public IFormFile? File { get; set; }
    [Required, MaxLength(100)]
    public required string PayerName { get; set; }
    [Required, MaxLength(20)]
    public required string Stage { get; set; }
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public string CurrencyCode { get; set; } = "CNY";
    public DateTime PaidAt { get; set; }
    [MaxLength(150)]
    public string? ReceivingAccount { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    /// <summary>Submit even though the server warned (疑似重复, 多收).</summary>
    public bool ConfirmWarnings { get; set; }
  }
}

using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  public class StudentApplicationDTO
  {
    public Guid Id { get; set; }
    public required string StudentFirstName { get; set; }
    public required string StudentLastName { get; set; }
    public required string StudentName { get; set; }
    public string? StudentEmail { get; set; }
    public string? StudentPhone { get; set; }
    public bool HasStudentAccount { get; set; }
    public string EnrollmentType { get; set; } = "单人报名";
    public DateTime? EnrollmentDate { get; set; }
    public string VisaStatus { get; set; } = "未确认";
    public IList<StudentApplicationMemberDTO> Members { get; set; } = new List<StudentApplicationMemberDTO>();
    public IList<StudentApplicationPlanDTO> CoursePlans { get; set; } = new List<StudentApplicationPlanDTO>();
    public IList<StudentApplicationPlanDTO> AccommodationPlans { get; set; } = new List<StudentApplicationPlanDTO>();
    public int? StudyWeeks { get; set; }
    public Guid SchoolId { get; set; }
    public required string SchoolName { get; set; }
    public string? CourseName { get; set; }
    public string? AccommodationName { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public required string Status { get; set; }
    public string? StudentVisibleNotes { get; set; }
    /// <summary>Sections hidden from the student: personal, plans, fees, notes, requested; student views always add visa.</summary>
    public IList<string> StudentHiddenSections { get; set; } = [];
    /// <summary>
    /// Student views only, filled live from the student's profile (user request 2026-12-04: the student sees their own gender and
    /// passport number); left out with the 个人信息 section.
    /// </summary>
    public string? StudentGender { get; set; }
    public string? StudentPassportNumber { get; set; }
    /// <summary>Employees only: who last changed the order.</summary>
    public string? LastEditedByName { get; set; }
    public string? InternalNotes { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime LastUpdated { get; set; }
    public string ReviewStatus { get; set; } = "Published";
    public string? ChangeSummary { get; set; }
    public string? SubmittedByName { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public string? PublishedByName { get; set; }
    public DateTime? PublishedAt { get; set; }
    public IList<StudentApplicationDocumentDTO> Documents { get; set; } = new List<StudentApplicationDocumentDTO>();
    public IList<StudentPaymentDTO> Payments { get; set; } = new List<StudentPaymentDTO>();
    public IList<StudentFeeItemDTO> FeeItems { get; set; } = new List<StudentFeeItemDTO>();
    /// <summary>Computed on every read: per currency, the fees due, the confirmed payments and what is left.</summary>
    public IList<StudentFeeSummaryDTO> FeeSummaries { get; set; } = new List<StudentFeeSummaryDTO>();
    public IList<StudentRequestedDocumentDTO> RequestedDocuments { get; set; } = new List<StudentRequestedDocumentDTO>();
    public string? ConsultantName { get; set; }
    /// <summary>Employee accounts linked to the record; filled for employees only, never for the student.</summary>
    public string? ConsultantUserId { get; set; }
    public string? AssistantUserId { get; set; }
    /// <summary>Order fields (finance phase 1). Sent only to employees.</summary>
    public StudentOrderFieldsDTO? Order { get; set; }
    /// <summary>
    /// 续费订单 for the student's own page (user decision 2026-12-04): 在校续费 / 再次报名 or null, and the order it follows. Always the
    /// live values, also for an older published snapshot.
    /// </summary>
    public string? OrderKind { get; set; }
    public Guid? PreviousApplicationId { get; set; }
    /// <summary>Files the student uploaded; live data, never part of the published snapshot.</summary>
    public IList<StudentSubmissionDTO> Submissions { get; set; } = new List<StudentSubmissionDTO>();
    /// <summary>Employees only, while not published: what the student will see change (StudentChangeList).</summary>
    public IList<string> PendingChanges { get; set; } = new List<string>();
    /// <summary>Employees only: what the student can see but has not been told, and the last 提醒学生 (StudentNotice).</summary>
    public StudentNoticeDTO? StudentNotice { get; set; }
    /// <summary>Employees only: 改期, 保留 and 取消 recorded with the 4-week deposit rule, newest first.</summary>
    public IList<StudentApplicationChangeDTO> Changes { get; set; } = new List<StudentApplicationChangeDTO>();
  }

  public class StudentApplicationChangeDTO
  {
    public Guid Id { get; set; }
    public required string ChangeType { get; set; }
    public DateTime RequestedOn { get; set; }
    public required string Reason { get; set; }
    public DateTime? OriginalStartDate { get; set; }
    public DateTime? NewStartDate { get; set; }
    public int? DaysBeforeStart { get; set; }
    public required string DepositOutcome { get; set; }
    public DateTime? DepositRetainedUntil { get; set; }
    public required string PreviousStatus { get; set; }
    public required string NewStatus { get; set; }
    public string? SpecialApprovalReason { get; set; }
    public string? InternalNote { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  /// <summary>A consultant records what the student asked for: Reschedule, Hold or Cancel.</summary>
  public class CreateStudentApplicationChangeDTO
  {
    [Required, MaxLength(20)]
    public required string ChangeType { get; set; }
    public DateTime RequestedOn { get; set; }
    /// <summary>For a cancellation also the refund handling, like the editor's 取消原因.</summary>
    [Required, MaxLength(500)]
    public required string Reason { get; set; }
    /// <summary>Reschedule only: the new first day; every course and accommodation period moves by the same number of days.</summary>
    public DateTime? NewStartDate { get; set; }
    [MaxLength(1000)]
    public string? InternalNote { get; set; }
    /// <summary>Admin/Manager only, required when a reschedule or hold is asked for less than 4 weeks before the start.</summary>
    [MaxLength(500)]
    public string? SpecialApprovalReason { get; set; }
  }

  public class StudentFeeItemDTO
  {
    [Required, MaxLength(50)]
    public required string Key { get; set; }
    [Required, MaxLength(100)]
    public required string Name { get; set; }
    public decimal Amount { get; set; }
    [Required, MaxLength(10)]
    public required string CurrencyCode { get; set; }
    public DateTime? DueDate { get; set; }
    [MaxLength(200)]
    public string? Note { get; set; }
  }

  public class StudentFeeSummaryDTO
  {
    public required string CurrencyCode { get; set; }
    public decimal TotalDue { get; set; }
    public decimal Paid { get; set; }
    public decimal Remaining { get; set; }
    /// <summary>Paid beyond what is due (多收), to be refunded or carried over (user decision 2026-12-03).</summary>
    public decimal Overpaid { get; set; }
    /// <summary>Due date of the first fee that confirmed payments do not cover yet.</summary>
    public DateTime? NextDueDate { get; set; }
    /// <summary>What is still owed up to and including that fee.</summary>
    public decimal? NextDueAmount { get; set; }
    /// <summary>
    /// Still short on a cancelled order or a history order (started before the payroll start), not chased (owner decision 2026-12-05);
    /// Remaining is 0 then.
    /// </summary>
    public decimal NotCollected { get; set; }
    /// <summary>Paid beyond what is due on a history order (started before the payroll start): not refunded, Overpaid is 0 then.</summary>
    public decimal ClosedOverpaid { get; set; }
  }

  public class StudentRequestedDocumentDTO
  {
    [Required, MaxLength(50)]
    public required string Key { get; set; }
    [Required, MaxLength(50)]
    public required string DocumentType { get; set; }
    [MaxLength(200)]
    public string? Note { get; set; }
    /// <summary>Computed on read from the student's latest upload of this type: 未上传, 待确认, 已收到 or 需重新上传.</summary>
    public string? UploadStatus { get; set; }
  }

  public class StudentSubmissionDTO
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    public required string DocumentType { get; set; }
    public string? StudentNote { get; set; }
    public required string OriginalFileName { get; set; }
    public long SizeBytes { get; set; }
    public required string ReviewStatus { get; set; }
    public DateTime SubmittedAt { get; set; }
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewNote { get; set; }
    public required string DownloadUrl { get; set; }
  }

  public class StudentSubmissionUploadDTO
  {
    public required IFormFile File { get; set; }
    [Required, MaxLength(50)]
    public required string DocumentType { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
    /// <summary>The file's own name. The mini program uploads a temporary file, so it sends the real name here.</summary>
    [MaxLength(255)]
    public string? FileName { get; set; }
  }

  public class ReturnStudentSubmissionDTO
  {
    [Required, MaxLength(500)]
    public required string Reason { get; set; }
  }

  public class StudentApplicationMemberDTO
  {
    [Required, MaxLength(50)]
    public required string Key { get; set; }
    [Required, MaxLength(100)]
    public required string Name { get; set; }
    [MaxLength(50)]
    public string? Relationship { get; set; }
    [EmailAddress, MaxLength(256)]
    public string? Email { get; set; }
    [MaxLength(32)]
    public string? PhoneNumber { get; set; }
    /** Optional (2026-12-02): the order's 系统报价 reads 未成年 and a CIEC child's age from it. */
    public DateOnly? BirthDate { get; set; }
  }

  public class StudentApplicationPlanDTO
  {
    [Required, MaxLength(50)]
    public required string Key { get; set; }
    [Required, MaxLength(50)]
    public required string ParticipantKey { get; set; }
    [Required, MaxLength(200)]
    public required string Name { get; set; }
    public DateTime? StartDate { get; set; }
    [Range(1, 104)]
    public int? Weeks { get; set; }
    public DateTime? EndDate { get; set; }
  }

  public class StudentApplicationDocumentDTO
  {
    public Guid Id { get; set; }
    public required string DocumentType { get; set; }
    public required string DisplayName { get; set; }
    public required string OriginalFileName { get; set; }
    public long SizeBytes { get; set; }
    public bool IsVisibleToStudent { get; set; }
    public DateTime UploadedAt { get; set; }
    public required string DownloadUrl { get; set; }
  }

  public class CreateStudentApplicationDTO
  {
    [EmailAddress, MaxLength(256)]
    public string? Email { get; set; }
    [MaxLength(32)]
    public string? PhoneNumber { get; set; }
    [MaxLength(20)]
    public string EnrollmentType { get; set; } = "单人报名";
    public DateTime? EnrollmentDate { get; set; }
    [MaxLength(30)]
    public string VisaStatus { get; set; } = "未确认";
    public IList<StudentApplicationMemberDTO> Members { get; set; } = new List<StudentApplicationMemberDTO>();
    public IList<StudentApplicationPlanDTO> CoursePlans { get; set; } = new List<StudentApplicationPlanDTO>();
    public IList<StudentApplicationPlanDTO> AccommodationPlans { get; set; } = new List<StudentApplicationPlanDTO>();
    [Required, MaxLength(100)]
    public required string FirstName { get; set; }
    [MaxLength(100)]
    public string? LastName { get; set; }
    public Guid SchoolId { get; set; }
    [MaxLength(200)]
    public string? CourseName { get; set; }
    [MaxLength(200)]
    public string? AccommodationName { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    [MaxLength(50)]
    public string? Status { get; set; }
    [MaxLength(2000)]
    public string? StudentVisibleNotes { get; set; }
    public IList<string>? StudentHiddenSections { get; set; }
    [MaxLength(2000)]
    public string? InternalNotes { get; set; }
    public IList<StudentFeeItemDTO> FeeItems { get; set; } = new List<StudentFeeItemDTO>();
    public IList<StudentRequestedDocumentDTO> RequestedDocuments { get; set; } = new List<StudentRequestedDocumentDTO>();
    [MaxLength(50)]
    public string? ConsultantName { get; set; }
    [MaxLength(255)]
    public string? ConsultantUserId { get; set; }
    [MaxLength(255)]
    public string? AssistantUserId { get; set; }
    /// <summary>Order fields (finance phase 1). Sent only to employees.</summary>
    public StudentOrderFieldsDTO? Order { get; set; }
  }

  public class UpdateStudentApplicationDTO
  {
    [Required, MaxLength(100)]
    public required string FirstName { get; set; }
    [MaxLength(100)]
    public string? LastName { get; set; }
    [EmailAddress, MaxLength(256)]
    public string? Email { get; set; }
    [MaxLength(32)]
    public string? PhoneNumber { get; set; }
    [MaxLength(20)]
    public string EnrollmentType { get; set; } = "单人报名";
    public DateTime? EnrollmentDate { get; set; }
    [MaxLength(30)]
    public string VisaStatus { get; set; } = "未确认";
    public IList<StudentApplicationMemberDTO> Members { get; set; } = new List<StudentApplicationMemberDTO>();
    public IList<StudentApplicationPlanDTO> CoursePlans { get; set; } = new List<StudentApplicationPlanDTO>();
    public IList<StudentApplicationPlanDTO> AccommodationPlans { get; set; } = new List<StudentApplicationPlanDTO>();
    public Guid SchoolId { get; set; }
    [MaxLength(200)]
    public string? CourseName { get; set; }
    [MaxLength(200)]
    public string? AccommodationName { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    [Required, MaxLength(50)]
    public required string Status { get; set; }
    [MaxLength(2000)]
    public string? StudentVisibleNotes { get; set; }
    public IList<string>? StudentHiddenSections { get; set; }
    [MaxLength(2000)]
    public string? InternalNotes { get; set; }
    public IList<StudentFeeItemDTO> FeeItems { get; set; } = new List<StudentFeeItemDTO>();
    public IList<StudentRequestedDocumentDTO> RequestedDocuments { get; set; } = new List<StudentRequestedDocumentDTO>();
    [MaxLength(50)]
    public string? ConsultantName { get; set; }
    [MaxLength(255)]
    public string? ConsultantUserId { get; set; }
    [MaxLength(255)]
    public string? AssistantUserId { get; set; }
    /// <summary>Order fields (finance phase 1). Sent only to employees.</summary>
    public StudentOrderFieldsDTO? Order { get; set; }
    /// <summary>Why the record changed; required when any amount in the fees changes (written to the change log).</summary>
    [MaxLength(500)]
    public string? ChangeReason { get; set; }
  }

  public class StudentDocumentUploadDTO
  {
    public required IFormFile File { get; set; }
    [Required, MaxLength(50)]
    public required string DocumentType { get; set; }
    [MaxLength(255)]
    public string? DisplayName { get; set; }
    public bool IsVisibleToStudent { get; set; } = true;
  }

  public class StudentPaymentDTO
  {
    public Guid Id { get; set; }
    /// <summary>Confirmed refunds of this payment (user decision 2026-12-03); totals count Amount − RefundedAmount.</summary>
    public decimal RefundedAmount { get; set; }
    public Guid StudentApplicationId { get; set; }
    public required string StudentName { get; set; }
    public required string SchoolName { get; set; }
    public required string PayerName { get; set; }
    public required string PaymentType { get; set; }
    public decimal Amount { get; set; }
    public required string CurrencyCode { get; set; }
    public DateTime PaidAt { get; set; }
    public required string PaymentMethod { get; set; }
    public string? ReceivingAccount { get; set; }
    public string? ReferenceNumber { get; set; }
    public string? Note { get; set; }
    public required string ReviewStatus { get; set; }
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewNote { get; set; }
    public required string OriginalFileName { get; set; }
    public long SizeBytes { get; set; }
    public bool IsVisibleToStudent { get; set; }
    public required string DownloadUrl { get; set; }
    public string? OrderNumber { get; set; }
    /// <summary>学校直收: the student paid the school directly; no money reached the company (user decision 2026-12-03).</summary>
    public bool PaidToSchool { get; set; }
    /// <summary>Yuan value of a confirmed 学校直收 payment.</summary>
    public decimal? CnyAmount { get; set; }
    /// <summary>学生直付学校: the school's own price (中介金额) within this payment; the rest is our 在校佣金.</summary>
    public decimal? SchoolNetAmount { get; set; }
    /// <summary>One transfer for several orders: the group, its total and its parts (employees only).</summary>
    public Guid? PaymentGroupId { get; set; }
    public decimal? GroupTotal { get; set; }
    public IList<string>? GroupParts { get; set; }
    /// <summary>Warnings the submitter accepted (疑似重复, 多收), employees only.</summary>
    public string? Warning { get; set; }
  }

  /// <summary>One transfer that pays several orders (user decision 2026-12-03): one screenshot, one part per order.</summary>
  public class SharedStudentPaymentDTO
  {
    public IFormFile? File { get; set; }
    [Required, MaxLength(100)]
    public required string PayerName { get; set; }
    [Required, RegularExpression("^[A-Za-z]{3}$")]
    public required string CurrencyCode { get; set; }
    public DateTime PaidAt { get; set; }
    [Required, MaxLength(50)]
    public required string PaymentMethod { get; set; }
    [MaxLength(150)]
    public string? ReceivingAccount { get; set; }
    [MaxLength(100)]
    public string? ReferenceNumber { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    public bool PaidToSchool { get; set; }
    public bool ConfirmWarnings { get; set; }
    /// <summary>JSON: [{ "studentApplicationId": "...", "paymentType": "定金", "amount": 2000 }], at least two orders.</summary>
    [Required]
    public required string Parts { get; set; }
  }

  public class SharedStudentPaymentPartDTO
  {
    public Guid StudentApplicationId { get; set; }
    public string? PaymentType { get; set; }
    public decimal Amount { get; set; }
  }

  public class StudentPaymentSubmissionDTO
  {
    public IFormFile? File { get; set; }
    [Required, MaxLength(100)]
    public required string PayerName { get; set; }
    [Required, MaxLength(50)]
    public required string PaymentType { get; set; }
    [Range(typeof(decimal), "0.01", "9999999999999999")]
    public decimal Amount { get; set; }
    [Required, RegularExpression("^[A-Za-z]{3}$")]
    public required string CurrencyCode { get; set; }
    public DateTime PaidAt { get; set; }
    [Required, MaxLength(50)]
    public required string PaymentMethod { get; set; }
    [MaxLength(150)]
    public string? ReceivingAccount { get; set; }
    [MaxLength(100)]
    public string? ReferenceNumber { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    /// <summary>学校直收: the student paid the school directly (no company receiving account).</summary>
    public bool PaidToSchool { get; set; }
    /// <summary>学生直付学校: the school's own price (中介金额) within this payment; the rest is our 在校佣金.</summary>
    [Range(0, 100000000)]
    public decimal? SchoolNetAmount { get; set; }
    /// <summary>Submit even though the server warned (疑似重复, 多收); the warnings are kept for whoever confirms.</summary>
    public bool ConfirmWarnings { get; set; }
  }

  public class StudentPaymentReviewDTO
  {
    [MaxLength(500)]
    public string? Note { get; set; }
    /// <summary>Yuan actually received, required for a foreign-currency payment; recorded in the ledger with its rate.</summary>
    [Range(0.01, 100000000)]
    public decimal? CnyAmount { get; set; }
    public DateTime? RateDate { get; set; }
    [MaxLength(50)]
    public string? RateSource { get; set; }
  }

  public class ReturnStudentPaymentReviewDTO
  {
    [Required, MaxLength(500)]
    public required string Reason { get; set; }
  }

  public class SubmitStudentApplicationReviewDTO
  {
    /// <summary>Optional since 2026-12-03: an empty summary is filled from StudentChangeList.</summary>
    [MaxLength(500)]
    public string? ChangeSummary { get; set; }
  }

  public class PublishStudentApplicationDTO
  {
    [MaxLength(500)]
    public string? ChangeSummary { get; set; }
  }

  public class ReturnStudentApplicationReviewDTO
  {
    [Required, MaxLength(500)]
    public required string Reason { get; set; }
  }

  public class DocumentVisibilityDTO
  {
    public bool IsVisibleToStudent { get; set; }
  }

  /// <summary>The order's 学生能看到 switches, set from the order window: the keys of the sections the student must not see.</summary>
  public class StudentSectionsDTO
  {
    public IList<string> HiddenSections { get; set; } = [];
  }

  public class SchoolNetDTO
  {
    [Range(0, 100000000)]
    public decimal SchoolNetAmount { get; set; }
  }

  /// <summary>
  /// 提醒学生 (user decision 2026-12-04): what waits to be told (Lines, in the student's words), whether the system can send it
  /// (an account; an email address; WeChat reminders turned on) and the last time someone sent it or set it aside.
  /// </summary>
  public class StudentNoticeDTO
  {
    public bool Pending { get; set; }
    public DateTime? Since { get; set; }
    public IList<string> Lines { get; set; } = new List<string>();
    /// <summary>The message's first line, so the employee sees what the student will read.</summary>
    public string? Preview { get; set; }
    public bool HasAccount { get; set; }
    public bool CanEmail { get; set; }
    public bool CanWeChat { get; set; }
    public DateTime? SentAt { get; set; }
    public string? SentByName { get; set; }
    public string? SentHow { get; set; }
  }

  public class SendStudentNoticeDTO
  {
    public bool Email { get; set; }
    public bool WeChat { get; set; }
  }

  public class SkipStudentNoticeDTO
  {
    /// <summary>True: the consultant told the student themself (no account, or by phone); false: nothing to tell.</summary>
    public bool ToldInPerson { get; set; }
  }

  public class StudentNoticeResultDTO
  {
    public required StudentApplicationDTO Application { get; set; }
    /// <summary>The channels used: 邮件、微信 / 邮件 / 微信.</summary>
    public required string How { get; set; }
    /// <summary>A change of channel, for example no WeChat reminders so an email instead.</summary>
    public string? Note { get; set; }
  }
}

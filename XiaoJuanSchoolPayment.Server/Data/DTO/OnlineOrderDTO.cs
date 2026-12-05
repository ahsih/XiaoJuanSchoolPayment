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

    // ----- 2026-12-05: refunds, partner payments, renewals, reminders, deletion -----
    /// <summary>Receipts waiting for confirmation, in yuan (foreign currency at its amount; only yuan receipts count).</summary>
    public decimal PendingCny { get; set; }
    /// <summary>Confirmed refunds in yuan; PaidCny − RefundedCny is what the student has paid net.</summary>
    public decimal RefundedCny { get; set; }
    public IList<OnlineOrderRefundDTO> Refunds { get; set; } = new List<OnlineOrderRefundDTO>();
    /// <summary>Whether the signed-in employee sees what we pay the partner (never a 助理顾问, as with 付学校款).</summary>
    public bool CanSeePartner { get; set; }
    /// <summary>What the partner cost rule gives for the money received (11 Talk 70%/75%, CPILS 70%); null for 思达启航 or no rule.</summary>
    public decimal? PartnerDueCny { get; set; }
    public decimal? PartnerCostRate { get; set; }
    public decimal PartnerPaidCny { get; set; }
    public decimal PartnerPendingCny { get; set; }
    /// <summary>Empty unless CanSeePartner.</summary>
    public IList<OnlinePartnerPaymentDTO> PartnerPayments { get; set; } = new List<OnlinePartnerPaymentDTO>();
    public Guid? PreviousOrderId { get; set; }
    public string? PreviousOrderNumber { get; set; }
    /// <summary>The renewal that continues this order, if any.</summary>
    public Guid? NextOrderId { get; set; }
    public string? NextOrderNumber { get; set; }
    public IDictionary<string, OnlineReminderMarkDTO> ReminderMarks { get; set; } = new Dictionary<string, OnlineReminderMarkDTO>();
    public bool DeleteRequested { get; set; }
    /// <summary>Lesson counts and the next lesson (2026-12-05), worked out by OnlineLessonPlan.</summary>
    public OnlineLessonSummaryDTO? LessonSummary { get; set; }
    public IList<OnlineScheduleDTO> Schedules { get; set; } = new List<OnlineScheduleDTO>();
    public DateTime? PausedFrom { get; set; }
    public DateTime? PausedUntil { get; set; }
    public string? PauseReason { get; set; }
    public int PauseCount { get; set; }
    public IList<OnlinePauseDTO> Pauses { get; set; } = new List<OnlinePauseDTO>();
  }

  public class OnlineReminderMarkDTO
  {
    public DateTime At { get; set; }
    public string? By { get; set; }
  }

  /// <summary>提醒 mark on an online order: kind pay (已提醒收款), start (已回访), renew (已问续费), no-renew (不续费).</summary>
  public class OnlineReminderMarkRequestDTO
  {
    [Required, MaxLength(20)]
    public required string Kind { get; set; }
    public bool Undo { get; set; }
  }

  /// <summary>Changes from a to-do row without opening the order: status (with a reason for 已取消) and the course account.</summary>
  public class OnlineQuickStatusDTO
  {
    [MaxLength(20)]
    public string? Status { get; set; }
    [MaxLength(500)]
    public string? CancelReason { get; set; }
    public bool? AccountOpened { get; set; }
  }

  public class OnlineOrderRefundDTO
  {
    public Guid Id { get; set; }
    public Guid OnlineOrderId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public Guid OnlineOrderPaymentId { get; set; }
    public string? PaymentText { get; set; }
    public decimal Amount { get; set; }
    public required string CurrencyCode { get; set; }
    public required string Kind { get; set; }
    /// <summary>A 取消退款 after the course account was opened (须知: no refund once opened): only the owner confirms it.</summary>
    public bool PolicyException { get; set; }
    public required string Method { get; set; }
    public required string Reason { get; set; }
    public required string Status { get; set; }
    public DateTime? RefundedAt { get; set; }
    public decimal? CnyAmount { get; set; }
    public bool HasProof { get; set; }
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewNote { get; set; }
  }

  public class SubmitOnlineRefundDTO
  {
    public Guid OnlineOrderPaymentId { get; set; }
    public decimal Amount { get; set; }
    [MaxLength(20)]
    public string? Kind { get; set; }
    [Required, MaxLength(50)]
    public required string Method { get; set; }
    [MaxLength(500)]
    public string? Reason { get; set; }
  }

  public class OnlinePartnerPaymentDTO
  {
    public Guid Id { get; set; }
    public Guid OnlineOrderId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public string? PackageName { get; set; }
    public required string Partner { get; set; }
    public decimal Amount { get; set; }
    public required string CurrencyCode { get; set; }
    public DateTime? DueDate { get; set; }
    public string? Note { get; set; }
    public required string Status { get; set; }
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }
    public DateTime? PaidAt { get; set; }
    public decimal? CnyAmount { get; set; }
    public string? Account { get; set; }
    public Guid? TransferGroupId { get; set; }
    public bool HasProof { get; set; }
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewNote { get; set; }
    /// <summary>Confirmed yuan the student paid on the order (for the payer to check the amount).</summary>
    public decimal? OrderReceivedCny { get; set; }
  }

  public class SubmitPartnerPaymentDTO
  {
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public string CurrencyCode { get; set; } = "CNY";
    public DateTime? DueDate { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
  }

  /// <summary>Paying one or several 付合作方 requests with one transfer (form fields; the bank slip is the file).</summary>
  public class PayPartnerDTO
  {
    /// <summary>Request ids, comma separated; all of one partner. Several only in yuan.</summary>
    public string? Ids { get; set; }
    public DateTime? PaidAt { get; set; }
    [MaxLength(150)]
    public string? Account { get; set; }
    /// <summary>One request in a foreign currency: the yuan actually paid.</summary>
    public decimal? CnyAmount { get; set; }
    /// <summary>One request: the amount actually paid when it differs from the request.</summary>
    public decimal? Amount { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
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
    /// <summary>续费: the order this one continues (same student record).</summary>
    public Guid? PreviousOrderId { get; set; }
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

  public class OnlineLessonSummaryDTO
  {
    public int Total { get; set; }
    public int Taken { get; set; }
    public int Upcoming { get; set; }
    public int Unscheduled { get; set; }
    public int Left { get; set; }
    public int Expired { get; set; }
    public DateTime? NextAt { get; set; }
    public string? NextTeacherName { get; set; }
    public DateTime? LastAt { get; set; }
    /// <summary>The fixed times now: "周一、周三 19:00 · Anna".</summary>
    public IList<string> PlanLines { get; set; } = new List<string>();
    public IList<string> TeacherNames { get; set; } = new List<string>();
    public int Deferred { get; set; }
    public int OpenMakeUps { get; set; }
    /// <summary>老师请假 and 代课 of today or later that the student has not been told about.</summary>
    public int Unnotified { get; set; }
    /// <summary>请假 and 调课 in the current week (须知: at most one a week).</summary>
    public int StudentChangesThisWeek { get; set; }
    /// <summary>The last day lessons can run: the expiry date, or later for 顺延 lessons.</summary>
    public DateTime? EndsOn { get; set; }
    /// <summary>预计结课: the day of the last lesson once every lesson is scheduled, else EndsOn (the 续课 reminder starts a week before).</summary>
    public DateTime? FinishOn { get; set; }
  }

  public class OnlinePauseDTO
  {
    public DateTime From { get; set; }
    public DateTime? To { get; set; }
    public int Days { get; set; }
    public string? Reason { get; set; }
    public string? Kind { get; set; }
  }

  public class PauseOnlineOrderDTO
  {
    public DateTime From { get; set; }
    public DateTime Until { get; set; }
    [MaxLength(300)]
    public string? Reason { get; set; }
    public bool Confirm { get; set; }
  }

  public class ResumeOnlineOrderDTO
  {
    /// <summary>The first day of lessons again; the pause's first day undoes a pause entered by mistake.</summary>
    public DateTime Date { get; set; }
  }

  public class OnlineTeacherDTO
  {
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public required string Partner { get; set; }
    public string? Note { get; set; }
    public bool Active { get; set; }
    /// <summary>Students with a fixed time with this teacher now.</summary>
    public int StudentCount { get; set; }
    public bool Used { get; set; }
  }

  public class SaveOnlineTeacherDTO
  {
    [MaxLength(100)]
    public string? Name { get; set; }
    [MaxLength(30)]
    public string? Partner { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
    public bool Active { get; set; } = true;
  }

  public class OnlineScheduleDTO
  {
    public Guid Id { get; set; }
    public Guid TeacherId { get; set; }
    public string? TeacherName { get; set; }
    public IList<int> Weekdays { get; set; } = new List<int>();
    public required string StartTime { get; set; }
    public int Minutes { get; set; }
    public DateTime From { get; set; }
    public DateTime? To { get; set; }
    public string? Note { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    /// <summary>past, current or future, by today's date.</summary>
    public required string State { get; set; }
    public required string Text { get; set; }
  }

  public class SaveOnlineScheduleDTO
  {
    public Guid TeacherId { get; set; }
    public IList<int> Weekdays { get; set; } = new List<int>();
    public string? StartTime { get; set; }
    public int? Minutes { get; set; }
    public DateTime From { get; set; }
    public DateTime? To { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
    /// <summary>换时间或换老师: the segment that ends the day before From.</summary>
    public Guid? ReplacesId { get; set; }
    public bool Confirm { get; set; }
  }

  public class OnlineLessonEventDTO
  {
    public Guid Id { get; set; }
    public required string Kind { get; set; }
    public DateTime? OriginalAt { get; set; }
    public DateTime? At { get; set; }
    public Guid? TeacherId { get; set; }
    public string? TeacherName { get; set; }
    public int Minutes { get; set; }
    public string? Note { get; set; }
    public string? Warning { get; set; }
    public string? Remedy { get; set; }
    public Guid? MakeUpForId { get; set; }
    public bool MadeUp { get; set; }
    public DateTime? NotifiedAt { get; set; }
    public string? NotifiedByName { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  public class SaveOnlineLessonDTO
  {
    public string? Kind { get; set; }
    public DateTime? OriginalAt { get; set; }
    public DateTime? At { get; set; }
    public Guid? TeacherId { get; set; }
    public int? Minutes { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
    public string? Remedy { get; set; }
    public Guid? MakeUpForId { get; set; }
    public bool Confirm { get; set; }
  }

  /// <summary>One lesson of the plan, with its order when it comes from the 每日课表.</summary>
  public class OnlineLessonDTO
  {
    public DateTime At { get; set; }
    public int Minutes { get; set; }
    public Guid? TeacherId { get; set; }
    public string? TeacherName { get; set; }
    public string? OriginalTeacherName { get; set; }
    public required string Status { get; set; }
    public bool Counted { get; set; }
    public bool Planned { get; set; }
    public Guid? ScheduleId { get; set; }
    public Guid? EventId { get; set; }
    public DateTime? MovedFrom { get; set; }
    public DateTime? MovedTo { get; set; }
    public bool Deferred { get; set; }
    public bool OverTotal { get; set; }
    public string? Note { get; set; }
    public string? Remedy { get; set; }
    public DateTime? NotifiedAt { get; set; }
    public string? NotifiedByName { get; set; }
    /// <summary>The lesson number among the counted lessons (第 n 节), 0 when not counted.</summary>
    public int Number { get; set; }
    public Guid? OrderId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public string? StudentPhone { get; set; }
    public string? StudentWeChat { get; set; }
    public string? Partner { get; set; }
    public string? PackageName { get; set; }
    public string? ConsultantName { get; set; }
    public string? AssistantName { get; set; }
    public int LessonsLeft { get; set; }
  }

  public class OnlineOrderLessonsDTO
  {
    public required OnlineLessonSummaryDTO Summary { get; set; }
    public IList<OnlineScheduleDTO> Schedules { get; set; } = new List<OnlineScheduleDTO>();
    public IList<OnlineLessonDTO> Lessons { get; set; } = new List<OnlineLessonDTO>();
    public IList<OnlineLessonEventDTO> Events { get; set; } = new List<OnlineLessonEventDTO>();
  }

  public class TeacherLeaveLessonDTO
  {
    public Guid OrderId { get; set; }
    public DateTime At { get; set; }
  }

  public class TeacherLeaveDTO
  {
    public Guid TeacherId { get; set; }
    public IList<TeacherLeaveLessonDTO> Lessons { get; set; } = new List<TeacherLeaveLessonDTO>();
    /// <summary>补课 or 顺延; 代课 with CoverTeacherId gives the lessons to another teacher instead.</summary>
    public string? Remedy { get; set; }
    public Guid? CoverTeacherId { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
  }

  public class LessonNotifiedDTO
  {
    public bool Undo { get; set; }
  }
}

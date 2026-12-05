using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  /// <summary>The order part of a student record (finance phase 1). Fields marked read-only are ignored on save.</summary>
  public class StudentOrderFieldsDTO
  {
    /// <summary>Read-only: LX-0001.</summary>
    public string? OrderNumber { get; set; }
    public Guid? StudentProfileId { get; set; }
    /// <summary>Read-only: the linked student's name.</summary>
    public string? StudentProfileName { get; set; }
    [MaxLength(30)]
    public string? Country { get; set; }
    public Guid? PreviousApplicationId { get; set; }
    /// <summary>在校续费 / 再次报名, or null; needs PreviousApplicationId.</summary>
    [MaxLength(10)]
    public string? OrderKind { get; set; }
    [Range(0, 100000000)]
    public decimal? QuoteAmount { get; set; }
    /// <summary>Read only: the school's bill for this order (学校账单应付), to prefill the 中介金额 of a 学生直付学校 receipt.</summary>
    public decimal? SchoolBillAmount { get; set; }
    public string? SchoolBillCurrency { get; set; }
    [MaxLength(10)]
    public string? QuoteCurrencyCode { get; set; }
    [Range(0, 100000000)]
    public decimal? QuoteCnyAmount { get; set; }
    public DateTime? QuoteRateDate { get; set; }
    public Guid? ReferrerProfileId { get; set; }
    [MaxLength(100)]
    public string? ReferrerName { get; set; }
    [Range(0, 10000000)]
    public decimal? ReferralFee { get; set; }
    public bool ReferralFeePaid { get; set; }
    /// <summary>无推荐人 (user request 2026-12-05): no referrer, agency or referral fee.</summary>
    public bool NoReferrer { get; set; }
    /// <summary>走读 (user request 2026-12-05): no room plans; StayAddress is where the student stays.</summary>
    public bool NoAccommodation { get; set; }
    [MaxLength(200)]
    public string? StayAddress { get; set; }
    /// <summary>Read-only: the order has 代理 settlement lines, so its agency cannot change here (undo the settlement first). Set by the
    /// order list and the order save; null elsewhere.</summary>
    public bool? AgentSettled { get; set; }
    /// <summary>Somebody asked the owner to delete this order and it is still waiting (2026-12-05).</summary>
    public bool? DeleteRequested { get; set; }
    [MaxLength(500)]
    public string? CancelReason { get; set; }
    /// <summary>Read-only.</summary>
    public DateTime? CancelledAt { get; set; }
    /// <summary>保留 until (status 保留 only); empty when saving 保留 means one year from today.</summary>
    public DateTime? HoldUntil { get; set; }
    /// <summary>Read-only: date of the first confirmed student payment (the order counts as a deal in that month).</summary>
    public DateTime? DealDate { get; set; }
    /// <summary>Read-only here (set through /school-library/applications/{id}): 合同已签, who and when, and the order's campus.</summary>
    public DateTime? ContractSignedAt { get; set; }
    public string? ContractSignedByName { get; set; }
    public string? Campus { get; set; }
    /// <summary>定金已交，学校和日期待定 (user decision 2026-12-02).</summary>
    public bool SchoolPending { get; set; }
    /// <summary>The system quote's total (set once, from 用这份报价新建订单) and the reason a different 学生报价 was given.</summary>
    public decimal? SystemQuoteAmount { get; set; }
    public string? QuoteDifferenceReason { get; set; }
    /// <summary>An agency referrer (代理); read-only name for the lists.</summary>
    public Guid? ReferralAgentId { get; set; }
    public string? ReferralAgentName { get; set; }
    /// <summary>Red flags not yet fixed or accepted as checked; the order cannot be submitted for review while any is left.</summary>
    public List<string> OpenChecks { get; set; } = [];
    /// <summary>Warnings that do not block (passport valid for less than a year at entry).</summary>
    public List<string> Warnings { get; set; } = [];
    /// <summary>Read-only here (set through POST /student-applications/{id}/reminders): reminders already sent to the student.</summary>
    public IList<OrderReminderMarkDTO> ReminderMarks { get; set; } = new List<OrderReminderMarkDTO>();
    /// <summary>Read-only, from 报名服务: a SIM tracking number is filled in, the entry QR is uploaded, the flight's arrival time.</summary>
    public bool SimShipped { get; set; }
    public bool EntryQrUploaded { get; set; }
    public DateTime? ArrivalAt { get; set; }
    /// <summary>Read-only: someone confirmed the student is at school (学生服务 or 我的待办), so travel reminders stop.</summary>
    public bool Arrived { get; set; }
  }

  /// <summary>One 提醒学员 item a consultant marked as done: payment (收款), visa (签证), entry (入境二维码) or sim (手机卡).</summary>
  public class OrderReminderMarkDTO
  {
    public required string Kind { get; set; }
    public DateTime RemindedAt { get; set; }
    public string? RemindedByName { get; set; }
    /// <summary>The course start date the reminder was for; a later 改期 brings the reminder back.</summary>
    public DateTime? ForStartDate { get; set; }
  }

  /// <summary>Quick change from the 提醒 to-do list (2026-12-03): 学生状态 and/or 签证状态 without opening the order editor.</summary>
  public class QuickOrderStatusDTO
  {
    [MaxLength(30)]
    public string? Status { get; set; }
    [MaxLength(30)]
    public string? VisaStatus { get; set; }
    /// <summary>Required when the status becomes 已取消 (user request 2026-12-03), as in the editor.</summary>
    [MaxLength(500)]
    public string? CancelReason { get; set; }
  }

  public class MarkOrderReminderDTO
  {
    [Required, MaxLength(20)]
    public required string Kind { get; set; }
    /// <summary>true marks the reminder as sent, false takes the mark back.</summary>
    public bool Reminded { get; set; }
  }

  public class StudentProfileDTO
  {
    public Guid Id { get; set; }
    public string? ChineseName { get; set; }
    public required string PassportName { get; set; }
    public string? Gender { get; set; }
    public DateTime? BirthDate { get; set; }
    public int? Age { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? WeChat { get; set; }
    public string? EmergencyContactName { get; set; }
    public string? EmergencyContactPhone { get; set; }
    public string? GuardianName { get; set; }
    public string? GuardianPhone { get; set; }
    public Guid? ReferrerProfileId { get; set; }
    public string? ReferrerName { get; set; }
    /// <summary>Fixed referral fee (yuan) this student earns per referred friend who enrolls.</summary>
    public decimal? ReferralFeeAmount { get; set; }
    public string? ReferralFeeMode { get; set; }
    public decimal? ReferralFeePercent { get; set; }
    public string? PassportNumber { get; set; }
    public DateTime? PassportExpiry { get; set; }
    public string? Note { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime LastUpdated { get; set; }
    public IList<StudentProfileOrderDTO> Orders { get; set; } = new List<StudentProfileOrderDTO>();
  }

  public class StudentProfileOrderDTO
  {
    public Guid Id { get; set; }
    public string? OrderNumber { get; set; }
    public required string SchoolName { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public required string Status { get; set; }
    /// <summary>Offline orders: 签证 and the 主顾问 / 助理顾问 (user request 2026-12-03: see every student's situation on 学生档案).</summary>
    public string? VisaStatus { get; set; }
    public string? ConsultantUserId { get; set; }
    public string? AssistantUserId { get; set; }
    /// <summary>true for an online (OL) order, which opens on the online orders page.</summary>
    public bool Online { get; set; }
  }

  /// <summary>An offline order with no 学生档案 yet, listed on 学生档案 so every student can be found (user request 2026-12-03).</summary>
  public class UnlinkedStudentOrderDTO
  {
    public Guid Id { get; set; }
    public required string StudentName { get; set; }
    public string? Phone { get; set; }
    public string? OrderNumber { get; set; }
    public required string SchoolName { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public required string Status { get; set; }
    public string? VisaStatus { get; set; }
    public string? ConsultantUserId { get; set; }
    public string? AssistantUserId { get; set; }
  }

  public class SaveStudentProfileDTO
  {
    [MaxLength(100)]
    public string? ChineseName { get; set; }
    [Required, MaxLength(100)]
    public required string PassportName { get; set; }
    [MaxLength(10)]
    public string? Gender { get; set; }
    public DateTime? BirthDate { get; set; }
    [MaxLength(32)]
    public string? Phone { get; set; }
    [EmailAddress, MaxLength(256)]
    public string? Email { get; set; }
    [MaxLength(64)]
    public string? WeChat { get; set; }
    [MaxLength(100)]
    public string? EmergencyContactName { get; set; }
    [MaxLength(32)]
    public string? EmergencyContactPhone { get; set; }
    [MaxLength(100)]
    public string? GuardianName { get; set; }
    [MaxLength(32)]
    public string? GuardianPhone { get; set; }
    public Guid? ReferrerProfileId { get; set; }
    [Range(0, 1000000)]
    public decimal? ReferralFeeAmount { get; set; }
    [MaxLength(10)]
    public string? ReferralFeeMode { get; set; }
    [Range(0, 100)]
    public decimal? ReferralFeePercent { get; set; }
    [MaxLength(20)]
    public string? PassportNumber { get; set; }
    public DateTime? PassportExpiry { get; set; }
    [MaxLength(1000)]
    public string? Note { get; set; }
    /// <summary>Set after the employee confirmed that a same-name record is a different person.</summary>
    public bool ConfirmSameName { get; set; }
  }

  public class LedgerEntryDTO
  {
    public Guid Id { get; set; }
    public required string Number { get; set; }
    public DateTime Date { get; set; }
    public Guid? StudentApplicationId { get; set; }
    public Guid? OnlineOrderId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public string? SchoolName { get; set; }
    public required string BusinessType { get; set; }
    public required string EntryType { get; set; }
    public string? Stage { get; set; }
    public decimal Amount { get; set; }
    public required string CurrencyCode { get; set; }
    public decimal CnyAmount { get; set; }
    public bool IsEstimate { get; set; }
    public decimal Rate { get; set; }
    public DateTime? RateDate { get; set; }
    public string? RateSource { get; set; }
    public string? Account { get; set; }
    public string? Counterparty { get; set; }
    public string? Note { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  public class PerformanceRowDTO
  {
    public string? UserId { get; set; }
    public required string Name { get; set; }
    public int Deals { get; set; }
    public int People { get; set; }
    public int Weeks { get; set; }
    public int Rank { get; set; }
  }

  public class PerformanceBoardDTO
  {
    public required string Month { get; set; }
    public IList<PerformanceRowDTO> Consultants { get; set; } = new List<PerformanceRowDTO>();
    public IList<PerformanceRowDTO> Assistants { get; set; } = new List<PerformanceRowDTO>();
    /// <summary>Orders whose course starts in the month (本月入学).</summary>
    public IList<PerformanceRowDTO> EntryConsultants { get; set; } = new List<PerformanceRowDTO>();
    public IList<PerformanceRowDTO> EntryAssistants { get; set; } = new List<PerformanceRowDTO>();
  }
}

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  /// <summary>One record's details from the consultants' registration table (registration-sync); every field is optional.</summary>
  public class RegistrationSyncItemDTO
  {
    public Guid ApplicationId { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? VisaStatus { get; set; }
    public string? Gender { get; set; }
    public DateTime? BirthDate { get; set; }
    public string? EmergencyContactName { get; set; }
    public string? EmergencyContactPhone { get; set; }
    /// <summary>Links the 主顾问 / 助理顾问 when the record has none yet (Zoe's orders, 2026-12-04).</summary>
    public string? ConsultantUserId { get; set; }
    public string? AssistantUserId { get; set; }
  }

  /// <summary>
  /// One order for bulk-create (owner request 2026-12-04): finance rows that had no order number and registered students without a
  /// phone. The order number is generated; nothing here is required except the name, the school and the status.
  /// </summary>
  public class BulkOrderDTO
  {
    public string FirstName { get; set; } = "";
    public List<string> Companions { get; set; } = new();
    public Guid? SchoolId { get; set; }
    /// <summary>A backend-only school created once by this name when no school was picked (as the finance import does).</summary>
    public string? NewSchoolName { get; set; }
    public string? Country { get; set; }
    public string? CourseName { get; set; }
    public string? AccommodationName { get; set; }
    public DateTime? StartDate { get; set; }
    public int? Weeks { get; set; }
    public string Status { get; set; } = "已注册";
    public DateTime? EnrollmentDate { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? VisaStatus { get; set; }
    public string? ConsultantUserId { get; set; }
    public string? AssistantUserId { get; set; }
    /// <summary>应收总额 in yuan, as the finance sheet gives it.</summary>
    public decimal? Receivable { get; set; }
    public string? ReferrerName { get; set; }
    public decimal? ReferralFee { get; set; }
    public string? CancelReason { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? InternalNotes { get; set; }
    /// <summary>Where the order came from, shown as its publisher and in the change log.</summary>
    public string Source { get; set; } = "补导入";
    /// <summary>Money the sheet lists without a ledger row: recorded as 待审核付款 for 管理 to confirm.</summary>
    public List<BulkPaymentDTO> Payments { get; set; } = new();
  }

  public class BulkPaymentDTO
  {
    public string PaymentType { get; set; } = "定金";
    public decimal Amount { get; set; }
    public DateTime? PaidAt { get; set; }
    public string? Account { get; set; }
  }

  /// <summary>One thing an order's 顾问 must confirm (owner request 2026-12-04), shown in 异常待办 as 待顾问确认.</summary>
  public class ConsultantCheckDTO
  {
    /// <summary>The offline order; or <see cref="OnlineOrderId"/>; or neither, with <see cref="UserId"/> (a student with no order yet).</summary>
    public Guid? ApplicationId { get; set; }
    public Guid? OnlineOrderId { get; set; }
    /// <summary>Who is asked when there is no order.</summary>
    public string? UserId { get; set; }
    /// <summary>The student's name when there is no order.</summary>
    public string? StudentName { get; set; }
    /// <summary>Short kind, such as 名字待确认 or 登记表和后台不一致.</summary>
    public string IssueType { get; set; } = "";
    /// <summary>What differs and what the 顾问 should check or fix.</summary>
    public string Message { get; set; } = "";
    /// <summary>Employees asked besides the order's 主顾问 and 助理顾问 (for example the consultant another list names).</summary>
    public List<string> AlsoNotifyUserIds { get; set; } = new();
  }

  public class ConsultantCheckResultDTO
  {
    public Guid? ApplicationId { get; set; }
    public Guid? OnlineOrderId { get; set; }
    public string? UserId { get; set; }
    public Guid? CheckId { get; set; }
    public string? Skipped { get; set; }
  }

  public class OrderDeleteReasonDTO
  {
    /// <summary>Why the order should go (request) or why the request is returned (return).</summary>
    public string Reason { get; set; } = "";
  }

  public class OrderDeletionRequestDTO
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    /// <summary>Set for an online order (OL); SchoolName then reads 线上 · partner · package.</summary>
    public Guid? OnlineOrderId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public string? SchoolName { get; set; }
    public DateTime? StartDate { get; set; }
    public string? Status { get; set; }
    public required string Reason { get; set; }
    public string? RequestedByName { get; set; }
    public DateTime RequestedAt { get; set; }
    /// <summary>Why the order cannot be deleted now (money, files, a student account), or null.</summary>
    public string? Blocked { get; set; }
  }

  public class ConsultantCheckConfirmDTO
  {
    /// <summary>The 顾问's answer, such as 以登记表为准，订单已改.</summary>
    public string Note { get; set; } = "";
    /// <summary>撤回 only: file it as history (学生已结课，不影响 11 月起的工资和做账), shown under 历史订单 (2026-12-05).</summary>
    public bool History { get; set; }
  }

  public class BulkOrderResultDTO
  {
    public int Index { get; set; }
    public string? OrderNumber { get; set; }
    public Guid? ApplicationId { get; set; }
    /// <summary>Why the row was not created (already there, school missing, ...).</summary>
    public string? Skipped { get; set; }
  }

  public class RegistrationSyncResultDTO
  {
    /// <summary>Records that got at least one field.</summary>
    public int Updated { get; set; }
    /// <summary>Fields filled, counted by label (联系电话, 签证状态, ...).</summary>
    public Dictionary<string, int> Filled { get; set; } = new();
    public List<Guid> Missing { get; set; } = new();
  }
}

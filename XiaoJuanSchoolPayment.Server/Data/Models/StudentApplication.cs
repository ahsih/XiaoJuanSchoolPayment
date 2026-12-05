using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  public class StudentApplication : AuditableEntity
  {
    [MaxLength(450)]
    public string? StudentUserId { get; set; }
    public SchoolUser? StudentUser { get; set; }

    [MaxLength(100)]
    public string? StudentFirstName { get; set; }

    [MaxLength(100)]
    public string? StudentLastName { get; set; }

    [MaxLength(256)]
    public string? StudentEmail { get; set; }

    [MaxLength(32)]
    public string? StudentPhone { get; set; }

    [MaxLength(20)]
    public string EnrollmentType { get; set; } = "单人报名";

    [WallClockTime]
    public DateTime? EnrollmentDate { get; set; }

    [MaxLength(30)]
    public string VisaStatus { get; set; } = "未确认";

    public string? MembersJson { get; set; }

    public string? CoursePlansJson { get; set; }

    public string? AccommodationPlansJson { get; set; }

    public Guid SchoolId { get; set; }
    public School? School { get; set; }

    [MaxLength(200)]
    public string? CourseName { get; set; }

    [MaxLength(200)]
    public string? AccommodationName { get; set; }

    [WallClockTime]
    public DateTime? StartDate { get; set; }
    [WallClockTime]
    public DateTime? EndDate { get; set; }

    [MaxLength(50)]
    public required string Status { get; set; }

    [MaxLength(2000)]
    public string? StudentVisibleNotes { get; set; }

    /// <summary>
    /// Sections the student does not see (user decision 2026-12-03), comma separated: personal, plans, fees, visa, notes, requested.
    /// Each file has its own switch (StudentApplicationDocument.IsVisibleToStudent). Like every edit, a change reaches the student
    /// when the order is published.
    /// </summary>
    [MaxLength(200)]
    public string? StudentHiddenSections { get; set; }

    /// <summary>The employee who last changed the order (its draft), shown in the 草稿 lists.</summary>
    [MaxLength(256)]
    public string? LastEditedByName { get; set; }

    [MaxLength(2000)]
    public string? InternalNotes { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime LastUpdated { get; set; }

    [MaxLength(20)]
    public string ReviewStatus { get; set; } = "Published";

    [MaxLength(500)]
    public string? ChangeSummary { get; set; }

    [MaxLength(450)]
    public string? SubmittedByUserId { get; set; }

    [MaxLength(256)]
    public string? SubmittedByName { get; set; }

    public DateTime? SubmittedAt { get; set; }

    [MaxLength(450)]
    public string? PublishedByUserId { get; set; }

    [MaxLength(256)]
    public string? PublishedByName { get; set; }

    public DateTime? PublishedAt { get; set; }

    public string? PublishedSnapshotJson { get; set; }

    /// <summary>Fees the student owes (name, amount, currency, due date), shown to the student after publishing.</summary>
    public string? FeeItemsJson { get; set; }

    /// <summary>Files the consultant asks the student to upload (document type and an optional note).</summary>
    public string? RequestedDocumentsJson { get; set; }

    /// <summary>The 思达启航 consultant in charge (Jenny, Lemon, Perrin, Iris or Lisa); the clients add the avatar and QR code.</summary>
    [MaxLength(50)]
    public string? ConsultantName { get; set; }

    /// <summary>
    /// The employee accounts on this record (user decision 2026-11-30): the 主顾问 in charge and the 助理顾问. A 顾问 or 助理顾问 sees
    /// only records they are linked to; 管理 and Admin see all. A record linked to neither (created before this) stays visible to
    /// every employee until the data migration links it.
    /// </summary>
    [MaxLength(255)]
    public string? ConsultantUserId { get; set; }
    [MaxLength(255)]
    public string? AssistantUserId { get; set; }

    /// <summary>Order number LX-0001, generated on creation (finance requirement). Older records get theirs at the data migration.</summary>
    [MaxLength(20)]
    public string? OrderNumber { get; set; }

    /// <summary>The student (one record per person) this order belongs to.</summary>
    public Guid? StudentProfileId { get; set; }
    public StudentProfile? StudentProfile { get; set; }

    /// <summary>报名国家, e.g. 菲律宾 or 爱尔兰.</summary>
    [MaxLength(30)]
    public string? Country { get; set; }

    /// <summary>The earlier order this one renews (续费关联上一单).</summary>
    public Guid? PreviousApplicationId { get; set; }

    /// <summary>
    /// 续费类型 (user decision 2026-12-04): null = a first order (or an older linked order); 在校续费 = the student stays on after
    /// PreviousApplicationId, at the same school or another one, so no travel to-dos; 再次报名 = a returning student's new trip.
    /// </summary>
    [MaxLength(10)]
    public string? OrderKind { get; set; }

    /// <summary>The price quoted to the student, in the school's currency and in yuan at the rate of QuoteRateDate.</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal? QuoteAmount { get; set; }
    [MaxLength(10)]
    public string? QuoteCurrencyCode { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal? QuoteCnyAmount { get; set; }
    [WallClockTime]
    public DateTime? QuoteRateDate { get; set; }

    /// <summary>
    /// 走读 (user request 2026-12-05): the student lives outside the school, so the order has no room plans and its AccommodationName
    /// reads StudentApplicationsController.WalkInName; StayAddress says where they stay (pickup drop-off, emergencies).
    /// </summary>
    public bool NoAccommodation { get; set; }
    [MaxLength(200)]
    public string? StayAddress { get; set; }

    /// <summary>无推荐人, chosen by the consultant (user request 2026-12-05); a new order names its referral source.</summary>
    public bool NoReferrer { get; set; }

    /// <summary>Who recommended the student (a student record when possible) and the referral fee in yuan.</summary>
    public Guid? ReferrerProfileId { get; set; }
    [MaxLength(100)]
    public string? ReferrerName { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal? ReferralFee { get; set; }
    public bool ReferralFeePaid { get; set; }
    /// <summary>When and by whom the referral fee was marked paid (推荐费 page, user request 2026-12-01).</summary>
    public DateTime? ReferralFeePaidAt { get; set; }
    [MaxLength(256)]
    public string? ReferralFeePaidByName { get; set; }

    /// <summary>Required when the order is cancelled: why, and how the money is handled (refund or deposit kept).</summary>
    [MaxLength(500)]
    public string? CancelReason { get; set; }
    public DateTime? CancelledAt { get; set; }

    /// <summary>保留 until this date (the 2,000-yuan deposit is kept at most one year); reminders come before it ends.</summary>
    [WallClockTime]
    public DateTime? HoldUntil { get; set; }

    /// <summary>
    /// 提醒学员 (user request 2026-12-03): which of 收款, 签证, 入境二维码 and 手机卡 a consultant has already reminded the student of,
    /// as JSON (OrderReminderMarkDTO items). Internal: never part of the student snapshot, saved at once without review.
    /// </summary>
    public string? ReminderMarksJson { get; set; }

    /// <summary>What the school's own bill says we owe it, in its currency (学校账单); compared with what was paid (finance phase 3).</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal? SchoolInvoiceAmount { get; set; }
    [MaxLength(10)]
    public string? SchoolInvoiceCurrency { get; set; }

    /// <summary>
    /// 合同已签 (user decision 2026-12-01): the consultant confirms the deposit is in and the contract is signed. From then on the
    /// student's account shows the approved 学生可见 library files of this order's school (and campus).
    /// </summary>
    public DateTime? ContractSignedAt { get; set; }
    [MaxLength(255)]
    public string? ContractSignedByUserId { get; set; }
    [MaxLength(256)]
    public string? ContractSignedByName { get; set; }

    /// <summary>The campus of this order's school, used to pick campus-only library files; empty means school-wide files only.</summary>
    [MaxLength(100)]
    public string? Campus { get; set; }

    /// <summary>
    /// 定金已交，学校和日期待定 (user decision 2026-12-02): the order holds a tentative school and may leave course, room and dates
    /// empty; it is saved as 保留 with HoldUntil, and the student sees only company-wide files until the school is settled.
    /// </summary>
    public bool SchoolPending { get; set; }

    /// <summary>The total the system quote gave (from 用这份报价新建订单); a different 学生报价 needs QuoteDifferenceReason.</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal? SystemQuoteAmount { get; set; }
    [MaxLength(300)]
    public string? QuoteDifferenceReason { get; set; }

    /// <summary>An agency (代理) that referred the student; ReferrerProfileId stays for students who refer friends.</summary>
    public Guid? ReferralAgentId { get; set; }
    public ReferralAgent? ReferralAgent { get; set; }

    /// <summary>Who checked the red flags (OrderChecks) and which flags they accepted as correct.</summary>
    public DateTime? CheckedAt { get; set; }
    [MaxLength(256)]
    public string? CheckedByName { get; set; }
    [MaxLength(1000)]
    public string? CheckedFlags { get; set; }

    /// <summary>Travel details employees fill in directly (no review); the student sees them at once.</summary>
    [MaxLength(50)]
    public string? SimCarrier { get; set; }
    [MaxLength(60)]
    public string? SimTrackingNumber { get; set; }
    [WallClockTime]
    public DateTime? SimShippedAt { get; set; }
    [MaxLength(30)]
    public string? ArrivalFlight { get; set; }
    [WallClockTime]
    public DateTime? ArrivalAt { get; set; }
    public bool HasReturnTicket { get; set; }
    [MaxLength(1000)]
    public string? PickupNote { get; set; }
    [MaxLength(500)]
    public string? EntryQrPath { get; set; }
    public DateTime? EntryQrUploadedAt { get; set; }
    public DateTime? ArrivedAt { get; set; }
    /// <summary>Follow-up calls done: {"day2":"2027-01-05 Lemon", ...}.</summary>
    public string? FollowUpsJson { get; set; }
    /// <summary>Take-off time of the outbound flight (China time), so 我的待办 lists who flies today (user request 2026-12-03).</summary>
    [WallClockTime]
    public DateTime? DepartureAt { get; set; }

    /// <summary>
    /// Telling the student is a separate click (user decision 2026-12-04, "先自己确认了，再手动点击同步给学生"): syncing and school files
    /// opening never email or WeChat the student; they leave a notice here until an employee presses 提醒学生 or 不用提醒
    /// (Services/Students/StudentNotice.cs). Since: when the first untold change was synced; null = nothing waits.
    /// </summary>
    public DateTime? StudentNoticeSince { get; set; }
    /// <summary>The published snapshot the student was last told about; null while a notice waits = never told (the first sync).</summary>
    public string? StudentNoticeBaseJson { get; set; }
    /// <summary>School library lines waiting for the notice (files opened, added or updated), JSON list of key + text, one per file.</summary>
    public string? StudentNoticeExtraJson { get; set; }
    public DateTime? StudentNoticeSentAt { get; set; }
    [MaxLength(256)]
    public string? StudentNoticeSentByName { get; set; }
    /// <summary>How the last notice ended: 邮件、微信 / 邮件 / 微信 / 不用提醒 / 已自己告诉学生.</summary>
    [MaxLength(100)]
    public string? StudentNoticeSentHow { get; set; }

    /// <summary>
    /// 小红书 review after the course (user request 2026-12-03): the student posts a review, and if the post is still there a
    /// month later we give 3 free one-to-one online lessons. Rewarded: true lessons given, false the post was taken down.
    /// </summary>
    [MaxLength(500)]
    public string? SocialReviewLink { get; set; }
    [WallClockTime]
    public DateTime? SocialReviewPostedAt { get; set; }
    public DateTime? SocialReviewCheckedAt { get; set; }
    public bool? SocialReviewRewarded { get; set; }
    [MaxLength(256)]
    public string? SocialReviewCheckedBy { get; set; }

    /// <summary>One-time code the student enters (or scans as a 小程序码) to sign in with WeChat and bind this order; only its SHA-256 is kept.</summary>
    [MaxLength(64)]
    public string? WeChatBindCodeHash { get; set; }
    public DateTime? WeChatBindCodeExpiresAt { get; set; }

    public ICollection<StudentApplicationDocument> Documents { get; set; } = new List<StudentApplicationDocument>();
    public ICollection<StudentPayment> Payments { get; set; } = new List<StudentPayment>();
    public ICollection<StudentSubmission> Submissions { get; set; } = new List<StudentSubmission>();
    /// <summary>改期, 保留 and 取消 recorded with the 4-week deposit rule (StudentApplicationsController.RecordChange).</summary>
    public ICollection<StudentApplicationChange> Changes { get; set; } = new List<StudentApplicationChange>();
  }
}

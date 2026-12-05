using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// An online English course order (线上订单, number OL-0001; finance requirement): partner, package, lesson length, months, lessons
  /// per month, purchased and bonus lessons, dates, the deal price in yuan, who shares the commission and whether the course account is
  /// open. The backend never stores the student's course account or password, only whether it is open.
  /// </summary>
  public class OnlineOrder
  {
    public Guid Id { get; set; }

    [MaxLength(20)]
    public required string OrderNumber { get; set; }

    public Guid StudentProfileId { get; set; }
    public StudentProfile? StudentProfile { get; set; }

    /// <summary>思达启航, 11 Talk or CPILS.</summary>
    [MaxLength(30)]
    public required string Partner { get; set; }

    [MaxLength(100)]
    public required string PackageName { get; set; }

    /// <summary>11 Talk only: 固定课程 or 自由预约 (the partner keeps 70% or 75% of what the student pays; user decision 2026-12-01).</summary>
    [MaxLength(20)]
    public string? CourseType { get; set; }

    /// <summary>25 or 50.</summary>
    public int LessonMinutes { get; set; }
    public int Months { get; set; }
    public int LessonsPerMonth { get; set; }
    public int LessonsPurchased { get; set; }
    public int BonusLessons { get; set; }

    /// <summary>成交日期 (the day the student signed up).</summary>
    [WallClockTime]
    public DateTime EnrollmentDate { get; set; }
    [WallClockTime]
    public DateTime? StartDate { get; set; }
    [WallClockTime]
    public DateTime? ExpiryDate { get; set; }

    /// <summary>Deal price in yuan.</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal DealAmount { get; set; }

    /// <summary>进行中, 已结束 or 已取消.</summary>
    [MaxLength(20)]
    public required string Status { get; set; }

    [MaxLength(500)]
    public string? CancelReason { get; set; }
    public DateTime? CancelledAt { get; set; }

    public bool AccountOpened { get; set; }
    public DateTime? AccountOpenedAt { get; set; }

    /// <summary>The 顾问 in charge; a 顾问 sees online orders they are in charge of or share commission in.</summary>
    [MaxLength(255)]
    public string? ConsultantUserId { get; set; }

    /// <summary>The 助理顾问 on a partner course (Lisa earns a share of what the student paid; finance phase 2).</summary>
    [MaxLength(255)]
    public string? AssistantUserId { get; set; }

    /// <summary>An order taken for an agency (e.g. 优启思达 renewals): no internal commission.</summary>
    public bool IsAgency { get; set; }

    /// <summary>Commission shares as JSON [{ userId, percent }], adding up to 100 (提成归属人，可多人分).</summary>
    public string? CommissionSplitsJson { get; set; }

    [MaxLength(1000)]
    public string? Note { get; set; }

    /// <summary>续费 (2026-12-05): the order this one continues; it must belong to the same student record.</summary>
    public Guid? PreviousOrderId { get; set; }

    /// <summary>
    /// The 提醒 marks (2026-12-05) as JSON {kind: {at, by, until?}}: 已提醒收款, 已回访, 已问续费, 不续费. See online-order-follow-ups.ts.
    /// </summary>
    public string? ReminderMarksJson { get; set; }

    /// <summary>
    /// 暂停 (after the course started) or 保留 (before it started), user's 线上课程报名须知 2026-12-05: once per order, at most 6 months.
    /// Status is 暂停 or 保留 while it runs; 恢复上课 moves the expiry date on by the paused days and adds the span to PausesJson.
    /// </summary>
    [WallClockTime]
    public DateTime? PausedFrom { get; set; }
    [WallClockTime]
    public DateTime? PausedUntil { get; set; }
    [MaxLength(300)]
    public string? PauseReason { get; set; }
    public int PauseCount { get; set; }
    /// <summary>Finished pauses as JSON [{from, to, days}], so the timetable leaves those days out.</summary>
    public string? PausesJson { get; set; }

    [MaxLength(255)]
    public string? CreatedByUserId { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime LastUpdated { get; set; }

    public ICollection<OnlineOrderPayment> Payments { get; set; } = new List<OnlineOrderPayment>();
    public ICollection<OnlineOrderRefund> Refunds { get; set; } = new List<OnlineOrderRefund>();
    public ICollection<OnlinePartnerPayment> PartnerPayments { get; set; } = new List<OnlinePartnerPayment>();
    public ICollection<OnlineSchedule> Schedules { get; set; } = new List<OnlineSchedule>();
    public ICollection<OnlineLesson> Lessons { get; set; } = new List<OnlineLesson>();
  }

  /// <summary>
  /// 固定排课 (2026-12-05): one teacher on fixed weekdays at one time (北京时间) from a date, until a date or the course expiry. Most
  /// online courses have a fixed time and teacher that may change later: a change ends the segment the day before and starts a new
  /// one, so the history stays. A student with two times a week has two segments.
  /// </summary>
  public class OnlineSchedule
  {
    public Guid Id { get; set; }
    public Guid OnlineOrderId { get; set; }
    public OnlineOrder? OnlineOrder { get; set; }
    public Guid TeacherId { get; set; }
    public OnlineTeacher? Teacher { get; set; }
    /// <summary>Weekdays 1 (Monday) to 7 (Sunday), comma separated: "1,3,5".</summary>
    [MaxLength(20)]
    public required string Weekdays { get; set; }
    /// <summary>"19:00", 北京时间.</summary>
    [MaxLength(5)]
    public required string StartTime { get; set; }
    public int Minutes { get; set; }
    [WallClockTime]
    public DateTime From { get; set; }
    [WallClockTime]
    public DateTime? To { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  /// <summary>
  /// One dated lesson event (2026-12-05). 预约 (a booked lesson of a 自由预约 course), 调课 (a lesson moved: OriginalAt is the old time, At
  /// the new one, TeacherId the new teacher if it changes) and 补课 add a lesson at At; 代课 changes the teacher of the lesson at
  /// OriginalAt; 请假 (student leave), 老师请假 and 缺席 (late over 15 minutes or no-show, counted as taken) act on the lesson at
  /// OriginalAt. Times are 北京时间.
  /// </summary>
  public class OnlineLesson
  {
    public Guid Id { get; set; }
    public Guid OnlineOrderId { get; set; }
    public OnlineOrder? OnlineOrder { get; set; }
    [MaxLength(20)]
    public required string Kind { get; set; }
    [WallClockTime]
    public DateTime? OriginalAt { get; set; }
    [WallClockTime]
    public DateTime? At { get; set; }
    /// <summary>The lesson's teacher: the new one for 调课/代课/补课/预约, the teacher on leave for 老师请假.</summary>
    public Guid? TeacherId { get; set; }
    public OnlineTeacher? Teacher { get; set; }
    public int Minutes { get; set; }
    /// <summary>老师请假 only: 补课 (a make-up lesson to arrange) or 顺延 (one more lesson at the end of the fixed schedule).</summary>
    [MaxLength(10)]
    public string? Remedy { get; set; }
    /// <summary>补课 only: the 老师请假 or 请假 row this lesson makes up.</summary>
    public Guid? MakeUpForId { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
    /// <summary>The 须知 rules this change broke (提前 4 小时, 每周 1 次), accepted by whoever entered it.</summary>
    [MaxLength(300)]
    public string? Warning { get; set; }
    /// <summary>老师请假 and other changes the student must hear about: when and by whom the student was told.</summary>
    public DateTime? NotifiedAt { get; set; }
    [MaxLength(256)]
    public string? NotifiedByName { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  /// <summary>A payment a 顾问 submits for an online order (with its screenshot); 管理 confirms it into the ledger or returns it.</summary>
  public class OnlineOrderPayment
  {
    public Guid Id { get; set; }
    public Guid OnlineOrderId { get; set; }
    public OnlineOrder? OnlineOrder { get; set; }

    [MaxLength(100)]
    public required string PayerName { get; set; }
    /// <summary>定金, 尾款, 全款 or 其他.</summary>
    [MaxLength(20)]
    public required string Stage { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }
    [WallClockTime]
    public DateTime PaidAt { get; set; }
    [MaxLength(150)]
    public string? ReceivingAccount { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }

    [MaxLength(20)]
    public string ReviewStatus { get; set; } = "PendingReview";
    [MaxLength(500)]
    public string? ReviewNote { get; set; }
    [MaxLength(255)]
    public string? SubmittedByUserId { get; set; }
    [MaxLength(256)]
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }
    [MaxLength(256)]
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }

    [MaxLength(255)]
    public required string OriginalFileName { get; set; }
    [MaxLength(500)]
    public required string FilePath { get; set; }
    [MaxLength(100)]
    public required string ContentType { get; set; }
    /// <summary>SHA-256 of the screenshot, to warn when the same screenshot is submitted again (user decision 2026-12-03).</summary>
    [MaxLength(64)]
    public string? FileSha256 { get; set; }
    /// <summary>Warnings the submitter accepted (疑似重复, 多收), shown to whoever confirms.</summary>
    [MaxLength(500)]
    public string? Warning { get; set; }
  }

  /// <summary>
  /// 线上退款申请 (2026-12-05, as StudentRefund for offline orders): the order's 主顾问 or 助理顾问 (or 管理/the owner) asks to refund
  /// part or all of one confirmed receipt; the owner, or an employee given refunds, sends it back and confirms with the screenshot,
  /// which writes the 学生退款 ledger row (业务类型 线上课程) that commissions and the overview already subtract.
  /// </summary>
  public class OnlineOrderRefund
  {
    public Guid Id { get; set; }
    public Guid OnlineOrderId { get; set; }
    public OnlineOrder? OnlineOrder { get; set; }
    public Guid OnlineOrderPaymentId { get; set; }
    public OnlineOrderPayment? OnlineOrderPayment { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }
    /// <summary>多付退回, 改付对公退回, 取消退款 or 其他.</summary>
    [MaxLength(20)]
    public string Kind { get; set; } = "其他";
    /// <summary>
    /// 课程开通后不支持退款 (线上课程报名须知): a 取消退款 on an order whose course account is open is an exception that only the
    /// owner confirms.
    /// </summary>
    public bool PolicyException { get; set; }
    /// <summary>原路退回, 微信, 支付宝, 银行转账 or 其他.</summary>
    [MaxLength(50)]
    public required string Method { get; set; }
    [MaxLength(500)]
    public required string Reason { get; set; }
    /// <summary>Pending, Confirmed or Returned.</summary>
    [MaxLength(20)]
    public string Status { get; set; } = "Pending";

    [WallClockTime]
    public DateTime? RefundedAt { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal? CnyAmount { get; set; }
    public Guid? LedgerEntryId { get; set; }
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
  /// 付合作方款 (2026-12-05, user request: "如果是合作机构的订单那也有付款确认"): what we pay 11 Talk or CPILS for a partner course. The
  /// order's 主顾问 (or 管理/the owner) asks with the amount (prefilled from the partner cost rule); the owner, or an employee given
  /// school payments, pays it with the bank slip, which writes a 合作方付款 ledger row (money out). One row is the request and, once
  /// paid, the payment. 助理顾问 never see it, as with 付学校款. Commission still uses the partner cost rule (CommissionEngine).
  /// </summary>
  public class OnlinePartnerPayment
  {
    public const string Pending = "Pending";
    public const string Paid = "Paid";
    public const string Returned = "Returned";

    public Guid Id { get; set; }
    public Guid OnlineOrderId { get; set; }
    public OnlineOrder? OnlineOrder { get; set; }
    [MaxLength(30)]
    public required string Partner { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }
    [WallClockTime]
    public DateTime? DueDate { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    /// <summary>Pending (asked), Paid or Returned.</summary>
    [MaxLength(20)]
    public string Status { get; set; } = Pending;

    [MaxLength(450)]
    public string? SubmittedByUserId { get; set; }
    [MaxLength(256)]
    public string? SubmittedByName { get; set; }
    public DateTime SubmittedAt { get; set; }

    /// <summary>When the money left, to the minute; set when paid.</summary>
    [WallClockTime]
    public DateTime? PaidAt { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal? CnyAmount { get; set; }
    /// <summary>Our account the money left from.</summary>
    [MaxLength(150)]
    public string? Account { get; set; }
    public Guid? LedgerEntryId { get; set; }
    /// <summary>One transfer for several orders of the same partner shares this id and the slip.</summary>
    public Guid? TransferGroupId { get; set; }
    [MaxLength(255)]
    public string? ProofFileName { get; set; }
    [MaxLength(500)]
    public string? ProofFilePath { get; set; }
    [MaxLength(100)]
    public string? ProofContentType { get; set; }
    [MaxLength(256)]
    public string? ReviewedByName { get; set; }
    [MaxLength(450)]
    public string? ReviewedByUserId { get; set; }
    public DateTime? ReviewedAt { get; set; }
    [MaxLength(500)]
    public string? ReviewNote { get; set; }
  }

  /// <summary>
  /// The fixed teacher list of online courses (user request 2026-12-05): each teacher is added once, then schedules and lessons pick
  /// from it, so a search for a teacher on leave finds every student. A teacher who leaves is set inactive, not deleted.
  /// </summary>
  public class OnlineTeacher
  {
    public Guid Id { get; set; }
    [MaxLength(100)]
    public required string Name { get; set; }
    /// <summary>11 Talk, CPILS or 思达启航.</summary>
    [MaxLength(30)]
    public required string Partner { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
    public bool Active { get; set; } = true;
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }
}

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

    [MaxLength(255)]
    public string? CreatedByUserId { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime LastUpdated { get; set; }

    public ICollection<OnlineOrderPayment> Payments { get; set; } = new List<OnlineOrderPayment>();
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
}

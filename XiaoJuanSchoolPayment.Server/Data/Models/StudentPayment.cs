using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  public class StudentPayment : AuditableEntity
  {
    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }

    [MaxLength(100)]
    public required string PayerName { get; set; }

    [MaxLength(50)]
    public required string PaymentType { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }

    [MaxLength(10)]
    public required string CurrencyCode { get; set; }

    [WallClockTime]
    public DateTime PaidAt { get; set; }

    [MaxLength(50)]
    public required string PaymentMethod { get; set; }

    [MaxLength(150)]
    public string? ReceivingAccount { get; set; }

    [MaxLength(100)]
    public string? ReferenceNumber { get; set; }

    [MaxLength(500)]
    public string? Note { get; set; }

    [MaxLength(20)]
    public string ReviewStatus { get; set; } = "PendingReview";

    [MaxLength(450)]
    public string? SubmittedByUserId { get; set; }

    [MaxLength(256)]
    public string? SubmittedByName { get; set; }

    public DateTime SubmittedAt { get; set; }

    [MaxLength(450)]
    public string? ReviewedByUserId { get; set; }

    [MaxLength(256)]
    public string? ReviewedByName { get; set; }

    public DateTime? ReviewedAt { get; set; }

    [MaxLength(500)]
    public string? ReviewNote { get; set; }

    [MaxLength(255)]
    public required string OriginalFileName { get; set; }

    [MaxLength(255)]
    public required string StoredFileName { get; set; }

    [MaxLength(500)]
    public required string FilePath { get; set; }

    [MaxLength(100)]
    public required string ContentType { get; set; }

    public long SizeBytes { get; set; }
    public bool IsVisibleToStudent { get; set; } = true;

    /// <summary>
    /// 学校直收 (user decision 2026-12-03): the student paid the school directly (often pesos) and the school keeps our commission
    /// (在校佣金). No money reached the company, so confirming writes no ledger row; for commissions it counts as money received and
    /// as school cost, so only the 在校佣金 is profit, as for an ordinary order.
    /// </summary>
    public bool PaidToSchool { get; set; }

    /// <summary>
    /// 学生直付学校 (user decision 2026-12-03): the part of this payment that is the school's own price for us (中介金额, in the
    /// payment's currency). On confirmation the order gets a 付学校款 of that amount (no slip, no cash) and the rest becomes our
    /// 在校佣金 at the school, so nobody records the school payment or the commission by hand. Empty until the consultant knows it.
    /// </summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal? SchoolNetAmount { get; set; }
    /// <summary>Yuan value of a 学校直收 payment, set on confirmation at the day's rate (company receipts keep theirs on the ledger row).</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal? CnyAmount { get; set; }
    [WallClockTime]
    public DateTime? RateDate { get; set; }
    [MaxLength(50)]
    public string? RateSource { get; set; }
    /// <summary>One transfer that pays several orders (家庭、团报): every part carries the same group id and screenshot.</summary>
    public Guid? PaymentGroupId { get; set; }
    /// <summary>SHA-256 of the screenshot, to warn when the same screenshot is submitted again.</summary>
    [MaxLength(64)]
    public string? FileSha256 { get; set; }
    /// <summary>Warnings the submitter accepted (疑似重复, 多收), shown to whoever confirms.</summary>
    [MaxLength(500)]
    public string? Warning { get; set; }

    /// <summary>Refunds of this payment (user decision 2026-12-03); confirmed ones come off what the student has paid.</summary>
    public ICollection<StudentRefund> Refunds { get; set; } = [];
    public DateTime CreatedAt { get; set; }
    public DateTime LastUpdated { get; set; }
  }
}

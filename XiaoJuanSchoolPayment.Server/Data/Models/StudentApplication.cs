using System.ComponentModel.DataAnnotations;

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

    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }

    [MaxLength(50)]
    public required string Status { get; set; }

    [MaxLength(2000)]
    public string? StudentVisibleNotes { get; set; }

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

    public ICollection<StudentApplicationDocument> Documents { get; set; } = new List<StudentApplicationDocument>();
    public ICollection<StudentPayment> Payments { get; set; } = new List<StudentPayment>();
    public ICollection<StudentSubmission> Submissions { get; set; } = new List<StudentSubmission>();
  }
}

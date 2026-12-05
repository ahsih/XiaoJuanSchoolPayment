using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// One file of a school's fixed library (user decisions 2026-12-01): rules, new-student handbook, holiday calendar, offers.
  /// Students are linked to the document, never sent a copy, so they always see its current approved version.
  /// </summary>
  public class SchoolLibraryDocument
  {
    public Guid Id { get; set; }

    public Guid SchoolId { get; set; }
    public School? School { get; set; }

    /// <summary>Empty for the whole school; otherwise the file is only for orders at this campus.</summary>
    [MaxLength(100)]
    public string? Campus { get; set; }

    /// <summary>规章制度, 新生手册, 假期表, 优惠信息 or 其他.</summary>
    [MaxLength(20)]
    public required string Category { get; set; }

    [MaxLength(200)]
    public required string Title { get; set; }

    /// <summary>The year or dates the file applies to, as written by staff (for example 2026年 or 2026-12-01 至 2027-02-28).</summary>
    [MaxLength(100)]
    public required string AppliesTo { get; set; }

    /// <summary>Student (学生可见), Internal (仅内部, everyone in the company) or Leads (仅管理: 老板, 管理, 主顾问). Only Student files ever reach a student.</summary>
    [MaxLength(20)]
    public required string Visibility { get; set; }

    [MaxLength(255)]
    public string? CreatedByUserId { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }

    /// <summary>
    /// When the file was first available to students (approved and 可给学生). Set once: orders already open at that moment get a hidden
    /// choice instead of the file (user decision 2026-12-05, each order chooses its files); orders opened later get the defaults.
    /// </summary>
    public DateTime? FirstGivableAt { get; set; }

    /// <summary>Deleted by 管理 or the owner: hidden everywhere, files and history kept.</summary>
    public DateTime? ArchivedAt { get; set; }
    [MaxLength(256)]
    public string? ArchivedByName { get; set; }

    public ICollection<SchoolLibraryFileVersion> Versions { get; set; } = new List<SchoolLibraryFileVersion>();
  }

  /// <summary>
  /// One uploaded file of a library document. Every upload, the first and each replacement, is reviewed once by a 主顾问 or
  /// 管理; only approved versions can reach students. Older versions stay in the history.
  /// </summary>
  public class SchoolLibraryFileVersion
  {
    public Guid Id { get; set; }

    public Guid DocumentId { get; set; }
    public SchoolLibraryDocument? Document { get; set; }

    public int VersionNumber { get; set; }

    [MaxLength(255)]
    public required string OriginalFileName { get; set; }
    [MaxLength(100)]
    public required string ContentType { get; set; }
    public long SizeBytes { get; set; }

    /// <summary>cos (private Tencent COS object key) or local (path under the private student-documents root).</summary>
    [MaxLength(10)]
    public required string StorageKind { get; set; }
    [MaxLength(500)]
    public required string StoragePath { get; set; }

    /// <summary>What is new in this version, written by the uploader.</summary>
    [MaxLength(300)]
    public string? Note { get; set; }

    /// <summary>PendingReview, Approved or Returned.</summary>
    [MaxLength(20)]
    public required string ReviewStatus { get; set; }

    [MaxLength(255)]
    public string? UploadedByUserId { get; set; }
    [MaxLength(256)]
    public string? UploadedByName { get; set; }
    public DateTime UploadedAt { get; set; }

    [MaxLength(255)]
    public string? ReviewedByUserId { get; set; }
    [MaxLength(256)]
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    [MaxLength(300)]
    public string? ReturnReason { get; set; }
  }

  /// <summary>
  /// One order's choice about one library document (user decision 2026-12-05): shown to its student (ticked, no review needed once the
  /// file is approved) or, with <see cref="Hidden"/>, kept from them. Without a row the order follows the default
  /// (SchoolLibraryService.DefaultCategories of its school and campus).
  /// </summary>
  public class StudentLibraryGrant
  {
    public Guid Id { get; set; }

    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }

    public Guid DocumentId { get; set; }
    public SchoolLibraryDocument? Document { get; set; }

    [MaxLength(255)]
    public string? GrantedByUserId { get; set; }
    [MaxLength(256)]
    public string? GrantedByName { get; set; }
    public DateTime GrantedAt { get; set; }

    /// <summary>Unticked: the order's student does not see this document even if it is one of the defaults.</summary>
    public bool Hidden { get; set; }
  }
}

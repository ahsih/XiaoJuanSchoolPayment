using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// The school's invoice to us for an order (中介发票, user decision 2026-12-01). Only the order's 主顾问, 管理 and the owner see it;
  /// 助理顾问 and students never do, because it shows the agency price. Kept apart from StudentApplicationDocument, which can
  /// reach the student.
  /// </summary>
  public class SchoolInvoiceFile
  {
    public Guid Id { get; set; }

    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }

    [MaxLength(255)]
    public required string OriginalFileName { get; set; }
    [MaxLength(100)]
    public required string ContentType { get; set; }
    public long SizeBytes { get; set; }

    /// <summary>Path under the private student-documents root: &lt;application&gt;/school-invoices/&lt;id&gt;.&lt;ext&gt;.</summary>
    [MaxLength(500)]
    public required string StoragePath { get; set; }

    [MaxLength(300)]
    public string? Note { get; set; }

    [MaxLength(255)]
    public string? UploadedByUserId { get; set; }
    [MaxLength(256)]
    public string? UploadedByName { get; set; }
    public DateTime UploadedAt { get; set; }
  }
}

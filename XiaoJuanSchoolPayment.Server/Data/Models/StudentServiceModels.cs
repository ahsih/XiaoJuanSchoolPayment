using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// A referrer that is not one of our students (代理, user decision 2026-12-02): it refers students over time for a fixed amount or a
  /// percentage of the school fees paid. Set by 主顾问, 管理 and the owner; never shown to students.
  /// </summary>
  public class ReferralAgent
  {
    public Guid Id { get; set; }
    [MaxLength(100)]
    public required string Name { get; set; }
    [MaxLength(40)]
    public string? Phone { get; set; }
    [MaxLength(60)]
    public string? WeChat { get; set; }
    /// <summary>金额 or 百分比.</summary>
    [MaxLength(10)]
    public string FeeMode { get; set; } = "金额";
    [Column(TypeName = "decimal(18,2)")]
    public decimal? FeeAmount { get; set; }
    [Column(TypeName = "decimal(5,2)")]
    public decimal? FeePercent { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ArchivedAt { get; set; }
  }

  /// <summary>
  /// The student's own link (学生专属链接, user decision 2026-12-02): opens the order's published view without an account, and lets the
  /// student upload documents and confirm the booking. Only a SHA-256 hash of the token is stored.
  /// </summary>
  public class StudentAccessLink
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }
    [MaxLength(64)]
    public required string TokenHash { get; set; }
    public DateTime CreatedAt { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
    public DateTime? LastOpenedAt { get; set; }
  }

  /// <summary>A problem the student reports from the link while studying (在校问题反馈); the consultant answers and closes it.</summary>
  public class StudentFeedback
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }
    [MaxLength(20)]
    public required string Category { get; set; }
    [MaxLength(1000)]
    public required string Message { get; set; }
    public DateTime CreatedAt { get; set; }
    [MaxLength(1000)]
    public string? Resolution { get; set; }
    public DateTime? ResolvedAt { get; set; }
    [MaxLength(256)]
    public string? ResolvedByName { get; set; }
  }
}

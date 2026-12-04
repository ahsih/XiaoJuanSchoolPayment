using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// The owner's switches for one kind of 提醒 (user request 2026-12-04: "有些提醒可以设置开关，有些提醒对应的工作人员可以设置关闭"):
  /// whether it is sent at all, and whether each employee may turn it off for themself. No row means the defaults in
  /// <c>NoticeCatalog</c>.
  /// </summary>
  public class EmployeeNoticeSetting
  {
    /// <summary>A <c>NoticeCatalog</c> key such as <c>payment-confirmed</c>.</summary>
    [Key]
    [MaxLength(60)]
    public required string SettingKey { get; set; }

    public bool Enabled { get; set; } = true;

    public bool StaffMayMute { get; set; }

    public DateTime UpdatedAt { get; set; }

    [MaxLength(256)]
    public string? UpdatedByName { get; set; }
  }

  /// <summary>
  /// One employee turned one kind of 提醒 off for themself. It counts only while the owner lets employees turn that kind off;
  /// the row stays when the owner takes that back, so the choice returns if the owner allows it again.
  /// </summary>
  public class EmployeeNoticeMute
  {
    [MaxLength(450)]
    public required string UserId { get; set; }

    [MaxLength(60)]
    public required string SettingKey { get; set; }

    public DateTime CreatedAt { get; set; }
  }
}

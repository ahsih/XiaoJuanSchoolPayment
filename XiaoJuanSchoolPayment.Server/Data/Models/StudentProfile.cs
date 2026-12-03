using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// One record per person (finance requirement, phase 1): the student's own details, reused by every order (StudentApplication) of
  /// that student, so a renewal does not retype them and the same person is not registered twice. Duplicates are found by passport
  /// name plus phone. Personal details are shown only to the 顾问 of the student's orders and to 管理 (StudentProfilesController).
  /// </summary>
  public class StudentProfile
  {
    public Guid Id { get; set; }

    [MaxLength(100)]
    public string? ChineseName { get; set; }

    /// <summary>Name as printed in the passport (pinyin), the key for finding duplicates.</summary>
    [MaxLength(100)]
    public required string PassportName { get; set; }

    /// <summary>PassportName in upper case without spaces, so "Zhang San" and "ZHANGSAN" match.</summary>
    [MaxLength(100)]
    public required string NameKey { get; set; }

    [MaxLength(10)]
    public string? Gender { get; set; }

    [WallClockTime]
    public DateTime? BirthDate { get; set; }

    [MaxLength(32)]
    public string? Phone { get; set; }

    [MaxLength(256)]
    public string? Email { get; set; }

    [MaxLength(64)]
    public string? WeChat { get; set; }

    [MaxLength(100)]
    public string? EmergencyContactName { get; set; }

    [MaxLength(32)]
    public string? EmergencyContactPhone { get; set; }

    /// <summary>Required when the student is under 18.</summary>
    [MaxLength(100)]
    public string? GuardianName { get; set; }

    [MaxLength(32)]
    public string? GuardianPhone { get; set; }

    /// <summary>The student who recommended this one (picked from the student records, finance requirement).</summary>
    public Guid? ReferrerProfileId { get; set; }

    /// <summary>
    /// This student's own referral code (推荐链接 sidaqihang.com/?ref=CODE, user decision 2026-12-01). A new student who arrives through
    /// the link and registers gets this record as referrer on their orders automatically.
    /// </summary>
    [MaxLength(16)]
    public string? ReferralCode { get; set; }

    /// <summary>
    /// The fixed referral fee (yuan) this student earns for each friend who enrolls (user decision 2026-12-01: a fixed amount per
    /// referring student, entered by the consultant). A referred order's ReferralFee starts from it and can still be changed.
    /// </summary>
    public decimal? ReferralFeeAmount { get; set; }

    /// <summary>Referral fee rule of this referring student (user decision 2026-12-02): 金额 (yuan, ReferralFeeAmount) or 百分比 of the school fees paid.</summary>
    [MaxLength(10)]
    public string? ReferralFeeMode { get; set; }
    public decimal? ReferralFeePercent { get; set; }

    /// <summary>Passport number and expiry (checked against the course end: at least six months).</summary>
    [MaxLength(20)]
    public string? PassportNumber { get; set; }
    [WallClockTime]
    public DateTime? PassportExpiry { get; set; }

    [MaxLength(1000)]
    public string? Note { get; set; }

    [MaxLength(255)]
    public string? CreatedByUserId { get; set; }

    [MaxLength(256)]
    public string? CreatedByName { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime LastUpdated { get; set; }
  }
}

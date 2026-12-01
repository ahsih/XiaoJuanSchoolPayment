using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// A friend who opened the mini program through a former student's referral code (user decision 2026-12-01). One lead per
  /// WeChat openid: the first referrer wins and is never replaced. When the friend later logs in as a student (claim) or
  /// gets a student record with the phone number left here, the lead is linked and the referrer is filled in.
  /// </summary>
  public class ReferralLead
  {
    public Guid Id { get; set; }

    /// <summary>The friend's mini program openid (unique). Never shown to employees or students.</summary>
    [MaxLength(64)]
    public required string OpenId { get; set; }

    public Guid ReferrerProfileId { get; set; }

    [MaxLength(16)]
    public required string ReferralCode { get; set; }

    /// <summary>What the friend chose to leave on the landing page (optional).</summary>
    [MaxLength(100)]
    public string? ContactName { get; set; }

    [MaxLength(32)]
    public string? Phone { get; set; }

    /// <summary>The friend's own student record once known.</summary>
    public Guid? StudentProfileId { get; set; }

    public DateTime FirstSeenAt { get; set; }
    public DateTime LastSeenAt { get; set; }
    public DateTime? LinkedAt { get; set; }

    [MaxLength(256)]
    public string? LinkedByName { get; set; }
  }
}

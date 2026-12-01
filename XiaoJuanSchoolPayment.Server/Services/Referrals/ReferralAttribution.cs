using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services.Referrals
{
  /// <summary>
  /// Referral sharing (user decision 2026-12-01). Every student record has a short code. A friend who scans a former student's
  /// mini program code becomes a <see cref="ReferralLead"/>, and the lead's referrer later becomes the referrer of the friend's
  /// student record and orders. Rules: the first referrer wins; a friend who was already our student or client when they
  /// first scanned keeps their existing referrer (none); there is no time limit; an order's referral fee defaults to the
  /// referrer's fixed fee, which the consultant enters on the referrer's record.
  /// </summary>
  public static class ReferralAttribution
  {
    // No 0/O, 1/I/L, so a code read aloud or typed is unambiguous.
    private const string Alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
    public const int CodeLength = 6;

    public static string Digits(string? phone) => new((phone ?? "").Where(char.IsDigit).ToArray());

    public static string NormalizeCode(string? code) => new((code ?? "").Trim().ToUpperInvariant().Where(c => Alphabet.Contains(c)).ToArray());

    /// <summary>The profile's code, created and saved on first use.</summary>
    public static async Task<string> EnsureCodeAsync(AppDbContext context, StudentProfile profile, CancellationToken cancellationToken)
    {
      if (!string.IsNullOrWhiteSpace(profile.ReferralCode)) return profile.ReferralCode;
      for (var attempt = 0; attempt < 20; attempt++)
      {
        var code = new string(Enumerable.Range(0, CodeLength).Select(_ => Alphabet[Random.Shared.Next(Alphabet.Length)]).ToArray());
        if (await context.StudentProfiles.AnyAsync(x => x.ReferralCode == code, cancellationToken)) continue;
        profile.ReferralCode = code;
        await context.SaveChangesAsync(cancellationToken);
        return code;
      }
      throw new InvalidOperationException("Could not create a unique referral code.");
    }

    /// <summary>
    /// Links a lead to the friend's student record and, when the rules allow, fills in the referrer on the record and on its
    /// orders that have none yet. Returns true when the referrer was applied. The caller saves.
    /// </summary>
    public static async Task<bool> LinkAsync(AppDbContext context, ReferralLead lead, StudentProfile friend, string byName, CancellationToken cancellationToken)
    {
      var now = DateTime.UtcNow;
      lead.StudentProfileId ??= friend.Id;
      lead.LinkedAt ??= now;
      lead.LinkedByName ??= byName;
      if (lead.ReferrerProfileId == friend.Id) return false; // own code
      if (friend.ReferrerProfileId != null) return false; // first referrer wins
      // Already our student or client before the first scan: no referral (user decision 2026-12-01).
      if (friend.CreatedAt < lead.FirstSeenAt) return false;

      var referrer = await context.StudentProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.Id == lead.ReferrerProfileId, cancellationToken);
      if (referrer == null) return false;
      friend.ReferrerProfileId = referrer.Id;
      friend.LastUpdated = now;
      var orders = await context.StudentApplications
        .Where(x => x.StudentProfileId == friend.Id && x.ReferrerProfileId == null && x.ReferrerName == null && x.Status != "已取消")
        .ToListAsync(cancellationToken);
      foreach (var order in orders) Apply(order, referrer);
      // Like a registration through the 推荐链接: orders created later for this student account get the referrer too.
      var userIds = await context.StudentApplications.Where(x => x.StudentProfileId == friend.Id && x.StudentUserId != null)
        .Select(x => x.StudentUserId!).Distinct().ToListAsync(cancellationToken);
      var users = await context.Users.Where(x => userIds.Contains(x.Id) && x.ReferredByProfileId == null).ToListAsync(cancellationToken);
      foreach (var user in users) user.ReferredByProfileId = referrer.Id;
      return true;
    }

    /// <summary>Fills an order's referrer from the referrer's record, with the referrer's fixed fee when the order has none.</summary>
    public static void Apply(StudentApplication order, StudentProfile referrer)
    {
      order.ReferrerProfileId = referrer.Id;
      order.ReferrerName = Name(referrer);
      order.ReferralFee ??= referrer.ReferralFeeAmount;
    }

    public static string Name(StudentProfile profile)
    {
      var name = string.IsNullOrWhiteSpace(profile.ChineseName) ? profile.PassportName : profile.ChineseName;
      return name.Length > 100 ? name[..100] : name;
    }

    /// <summary>Fallback for friends who never log in to the mini program: a new record whose phone a lead left.</summary>
    public static async Task<bool> LinkByPhoneAsync(AppDbContext context, StudentProfile friend, string byName, CancellationToken cancellationToken)
    {
      var digits = Digits(friend.Phone);
      if (digits.Length < 7 || friend.ReferrerProfileId != null) return false;
      var leads = await context.ReferralLeads.Where(x => x.StudentProfileId == null && x.Phone != null).OrderBy(x => x.FirstSeenAt).ToListAsync(cancellationToken);
      var lead = leads.FirstOrDefault(x => Digits(x.Phone) == digits);
      return lead != null && await LinkAsync(context, lead, friend, byName, cancellationToken);
    }

    /// <summary>"张三" → "张*", "Zhang San" → "Z*": enough for the friend to recognise who shared it.</summary>
    public static string MaskedName(StudentProfile profile)
    {
      var name = string.IsNullOrWhiteSpace(profile.ChineseName) ? profile.PassportName : profile.ChineseName;
      name = name.Trim();
      return name.Length == 0 ? "你的朋友" : name[..1] + "*";
    }
  }
}

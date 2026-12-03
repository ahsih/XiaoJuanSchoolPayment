using System.Security.Cryptography;
using System.Text;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// 微信一键登录 bind codes (user request 2026-12-03): the consultant sends the order's 小程序码 or this 6-character code, the
  /// student taps 微信一键登录 in the mini program, and the order is bound to that WeChat. Only the SHA-256 is stored; a code works
  /// once and for 30 days. The alphabet leaves out 0/O, 1/I/L so a code read aloud or typed from a screenshot is not mistaken.
  /// </summary>
  public static class WeChatBindCodes
  {
    public const string LoginPage = "pages/student-login/student-login";
    /// <summary>Accounts made by WeChat sign-in get a placeholder email at this domain; StudentEmailQueue never sends to it.</summary>
    public const string PlaceholderEmailDomain = "wechat.invalid";
    public static readonly TimeSpan Lifetime = TimeSpan.FromDays(30);
    private const string Alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    public static string Create()
    {
      var chars = new char[6];
      for (var i = 0; i < chars.Length; i++) chars[i] = Alphabet[RandomNumberGenerator.GetInt32(Alphabet.Length)];
      return new string(chars);
    }

    /// <summary>Upper case, without spaces or dashes, and the scene prefix of a scanned 小程序码 ("b=ABC234").</summary>
    public static string Normalize(string? code)
    {
      var value = (code ?? "").Trim();
      if (value.StartsWith("b=", StringComparison.OrdinalIgnoreCase)) value = value[2..];
      return new string(value.Where(char.IsLetterOrDigit).ToArray()).ToUpperInvariant();
    }

    public static string Hash(string code) =>
      Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Normalize(code)))).ToLowerInvariant();

    public static bool IsPlaceholderEmail(string? email) =>
      email != null && email.EndsWith("@" + PlaceholderEmailDomain, StringComparison.OrdinalIgnoreCase);
  }
}

using System.Globalization;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace XiaoJuanSchoolPayment.Server.Services
{
  public sealed record PassportReading(
    string? Surname, string? GivenNames, string? PassportNumber, DateTime? BirthDate, DateTime? Expiry, string? Gender, bool MrzValid, string? Error);

  /// <summary>
  /// Passport OCR (user decision 2026-12-02, batch 5): Tencent Cloud OCR PassportOCR (中国大陆护照) reads the passport page; the two
  /// machine-readable lines (CodeSet, CodeCrc) are then checked here with their ICAO 9303 check digits, so a misread number or date is
  /// caught. Off unless TencentOcr:SecretId and TencentOcr:SecretKey are configured (server environment only, never committed).
  /// </summary>
  public static class PassportOcr
  {
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(20) };
    private const string Host = "ocr.tencentcloudapi.com";

    public static bool IsConfigured(IConfiguration configuration) =>
      !string.IsNullOrWhiteSpace(configuration["TencentOcr:SecretId"]) && !string.IsNullOrWhiteSpace(configuration["TencentOcr:SecretKey"]);

    public static async Task<PassportReading> ReadAsync(IConfiguration configuration, byte[] image, CancellationToken cancellationToken)
    {
      var secretId = configuration["TencentOcr:SecretId"]!;
      var secretKey = configuration["TencentOcr:SecretKey"]!;
      var region = configuration["TencentOcr:Region"] ?? "ap-guangzhou";
      var payload = JsonSerializer.Serialize(new { ImageBase64 = Convert.ToBase64String(image), Type = "CN" });
      var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
      var date = DateTimeOffset.FromUnixTimeSeconds(timestamp).UtcDateTime.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

      // TC3-HMAC-SHA256 signature (Tencent Cloud API 3.0).
      var canonicalRequest = $"POST\n/\n\ncontent-type:application/json; charset=utf-8\nhost:{Host}\n\ncontent-type;host\n{Hex(SHA256.HashData(Encoding.UTF8.GetBytes(payload)))}";
      var scope = $"{date}/ocr/tc3_request";
      var stringToSign = $"TC3-HMAC-SHA256\n{timestamp}\n{scope}\n{Hex(SHA256.HashData(Encoding.UTF8.GetBytes(canonicalRequest)))}";
      var secretDate = HMACSHA256.HashData(Encoding.UTF8.GetBytes("TC3" + secretKey), Encoding.UTF8.GetBytes(date));
      var secretService = HMACSHA256.HashData(secretDate, Encoding.UTF8.GetBytes("ocr"));
      var secretSigning = HMACSHA256.HashData(secretService, Encoding.UTF8.GetBytes("tc3_request"));
      var signature = Hex(HMACSHA256.HashData(secretSigning, Encoding.UTF8.GetBytes(stringToSign)));

      using var request = new HttpRequestMessage(HttpMethod.Post, $"https://{Host}/");
      request.Headers.TryAddWithoutValidation("Authorization",
        $"TC3-HMAC-SHA256 Credential={secretId}/{scope}, SignedHeaders=content-type;host, Signature={signature}");
      request.Headers.TryAddWithoutValidation("X-TC-Action", "PassportOCR");
      request.Headers.TryAddWithoutValidation("X-TC-Version", "2018-11-19");
      request.Headers.TryAddWithoutValidation("X-TC-Timestamp", timestamp.ToString(CultureInfo.InvariantCulture));
      request.Headers.TryAddWithoutValidation("X-TC-Region", region);
      request.Content = new StringContent(payload, Encoding.UTF8);
      request.Content.Headers.ContentType = MediaTypeHeaderValue.Parse("application/json; charset=utf-8");

      using var response = await Http.SendAsync(request, cancellationToken);
      var body = await response.Content.ReadAsByteArrayAsync(cancellationToken);
      using var json = JsonDocument.Parse(body);
      var result = json.RootElement.GetProperty("Response");
      if (result.TryGetProperty("Error", out var error))
      {
        return new PassportReading(null, null, null, null, null, null, false, $"识别失败：{error.GetProperty("Message").GetString()}");
      }
      string? Field(string name) => result.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
      var mrz = ParseMrz(Field("CodeSet"), Field("CodeCrc"));
      if (mrz != null) return mrz;
      // Without readable machine lines, fall back to the printed fields and say they were not cross-checked.
      return new PassportReading(Field("FamilyName"), Field("FirstName"), Field("PassportNo"), ParseDate(Field("BirthDate")),
        ParseDate(Field("ExpiryDate")), Field("Sex"), false, "护照底部两行机读码没有读出来，请对照护照人工核对。");
    }

    /// <summary>Line 1 P&lt;CHNZHANG&lt;&lt;SAN..., line 2 number, check, nationality, birth YYMMDD, check, sex, expiry YYMMDD, check.</summary>
    public static PassportReading? ParseMrz(string? line1, string? line2)
    {
      if (string.IsNullOrWhiteSpace(line1) || string.IsNullOrWhiteSpace(line2)) return null;
      line1 = line1.Replace(" ", "").ToUpperInvariant();
      line2 = line2.Replace(" ", "").ToUpperInvariant();
      if (line1.Length < 30 || line2.Length < 28) return null;
      var names = line1[5..].Split("<<", 2);
      var surname = names[0].Replace('<', ' ').Trim();
      var given = names.Length > 1 ? names[1].Replace('<', ' ').Trim() : "";
      var number = line2[..9];
      var birth = line2[13..19];
      var expiry = line2[21..27];
      var valid = CheckDigit(number) == line2[9] && CheckDigit(birth) == line2[19] && CheckDigit(expiry) == line2[27];
      var sex = line2[20] switch { 'M' => "男", 'F' => "女", _ => null };
      return new PassportReading(surname, given, number.TrimEnd('<'), MrzDate(birth, past: true), MrzDate(expiry, past: false), sex, valid,
        valid ? null : "机读码校验位不对，可能识别错了，请对照护照人工核对。");
    }

    private static char CheckDigit(string value)
    {
      int[] weights = [7, 3, 1];
      var sum = 0;
      for (var i = 0; i < value.Length; i++)
      {
        var c = value[i];
        var n = c == '<' ? 0 : char.IsDigit(c) ? c - '0' : c - 'A' + 10;
        sum += n * weights[i % 3];
      }
      return (char)('0' + sum % 10);
    }

    private static DateTime? MrzDate(string yymmdd, bool past)
    {
      if (!DateTime.TryParseExact(yymmdd, "yyMMdd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed)) return null;
      // yy is ambiguous: birth dates are in the past, expiry dates within the next 20 years.
      var year = 2000 + parsed.Year % 100;
      var date = new DateTime(year, parsed.Month, parsed.Day);
      if (past && date > DateTime.UtcNow) date = date.AddYears(-100);
      if (!past && date > DateTime.UtcNow.AddYears(30)) date = date.AddYears(-100);
      return date;
    }

    private static DateTime? ParseDate(string? value) =>
      DateTime.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.None, out var date) ? date.Date :
      DateTime.TryParseExact(value, ["yyyyMMdd", "dd MMM yyyy"], CultureInfo.InvariantCulture, DateTimeStyles.None, out date) ? date.Date : null;

    private static string Hex(byte[] bytes) => Convert.ToHexString(bytes).ToLowerInvariant();
  }
}

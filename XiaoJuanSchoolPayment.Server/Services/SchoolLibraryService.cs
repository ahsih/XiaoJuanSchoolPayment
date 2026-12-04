using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Interface;
using XiaoJuanSchoolPayment.Server.Services.Security;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// School file library (user decisions 2026-12-01, docs/agents/school-library.md): storage of library files (private COS when
  /// enabled, else the private student-documents folder), short-lived signed links, and the one rule for which files a student sees.
  /// </summary>
  public sealed class SchoolLibraryService
  {
    public const string Pending = "PendingReview";
    public const string Approved = "Approved";
    public const string Returned = "Returned";
    public const string StudentVisible = "Student";
    public const string Internal = "Internal";
    public const string CancelledStatus = "已取消";

    /// <summary>
    /// User decision 2026-12-02: a student sees the school's 学生可见 files as soon as the order is registered (published once, 报名后),
    /// not only after 合同已签; an order whose school is still 待定 sees none. Keep in step with the query in SchoolLibraryController.
    /// </summary>
    public static bool OpensSchoolFiles(StudentApplication a) =>
      a.Status != CancelledStatus && !a.SchoolPending && (a.ContractSignedAt != null || a.PublishedAt != null);
    public const long MaxFileBytes = 30 * 1024 * 1024;

    public static readonly string[] Categories = ["规章制度", "新生手册", "假期表", "优惠信息", "其他"];

    public static readonly IReadOnlyDictionary<string, string> FileTypes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
    {
      [".pdf"] = "application/pdf",
      [".png"] = "image/png",
      [".jpg"] = "image/jpeg",
      [".jpeg"] = "image/jpeg",
      [".webp"] = "image/webp",
      [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      [".xlsx"] = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    };

    /// <summary>Staff 打开 links and the file links of a 转发 page last an hour.</summary>
    public static readonly TimeSpan ViewLinkLifetime = TimeSpan.FromHours(1);

    /// <summary>
    /// A 转发 page link (/file/&lt;token&gt;) sent to a student's WeChat lasts 7 days (default chosen 2026-12-04). The page is
    /// checked again on every open and shows the document's current approved version; the file itself only ever travels
    /// through hour-long links made on that open.
    /// </summary>
    public static readonly TimeSpan ForwardLinkLifetime = TimeSpan.FromDays(7);

    private readonly AppDbContext _context;
    private readonly ISchoolMediaStorage _cos;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;
    private readonly byte[] _linkKey;

    public SchoolLibraryService(
      AppDbContext context,
      ISchoolMediaStorage cos,
      IConfiguration configuration,
      IWebHostEnvironment environment,
      JwtSigningKey jwtSigningKey)
    {
      _context = context;
      _cos = cos;
      _configuration = configuration;
      _environment = environment;
      // A key of its own, derived from the JWT key, so a link signature can never be used as anything else.
      using var derive = new HMACSHA256(jwtSigningKey.Key.Key);
      _linkKey = derive.ComputeHash(Encoding.UTF8.GetBytes("school-library-link-v1"));
    }

    // ---------- files ----------

    public sealed record SavedFile(string? Error, string StorageKind = "", string StoragePath = "", string ContentType = "", string FileName = "", long SizeBytes = 0);

    public async Task<SavedFile> SaveAsync(Guid schoolId, Guid versionId, IFormFile? file, CancellationToken cancellationToken)
    {
      if (file == null || file.Length == 0 || file.Length > MaxFileBytes) return new SavedFile("请选择文件，大小不能超过 30MB。");
      var extension = Path.GetExtension(file.FileName);
      if (!FileTypes.TryGetValue(extension, out var contentType))
      {
        return new SavedFile("只能上传 PDF、JPG、PNG、WebP 图片、Word（DOCX）或 Excel（XLSX）文件。");
      }
      await using (var head = file.OpenReadStream())
      {
        if (!await HasExpectedSignatureAsync(head, extension, cancellationToken))
        {
          return new SavedFile("文件内容和扩展名不一致，请重新导出后再上传。");
        }
      }

      var storedName = $"{versionId:N}{extension.ToLowerInvariant()}";
      var fileName = Limit(Path.GetFileName(file.FileName), 255) ?? storedName;
      if (_cos.Enabled)
      {
        var key = _cos.BuildLibraryObjectKey(schoolId, storedName);
        await using var stream = file.OpenReadStream();
        await _cos.UploadPrivateAsync(key, stream, file.Length, contentType, cancellationToken);
        return new SavedFile(null, "cos", key, contentType, fileName, file.Length);
      }

      var relative = $"school-library/{schoolId:N}/{storedName}";
      var target = ResolveLocalPath(relative);
      Directory.CreateDirectory(Path.GetDirectoryName(target)!);
      await using (var output = new FileStream(target, FileMode.CreateNew, FileAccess.Write, FileShare.None))
      {
        await file.CopyToAsync(output, cancellationToken);
      }
      return new SavedFile(null, "local", relative, contentType, fileName, file.Length);
    }

    public async Task DeleteStoredAsync(SchoolLibraryFileVersion version, CancellationToken cancellationToken)
    {
      try
      {
        if (version.StorageKind == "cos")
        {
          if (_cos.Enabled) await _cos.DeleteAsync(version.StoragePath, cancellationToken);
          return;
        }
        var path = ResolveLocalPath(version.StoragePath);
        if (File.Exists(path)) File.Delete(path);
      }
      catch (Exception) when (!cancellationToken.IsCancellationRequested)
      {
        // The database row is already gone; a leftover private object is harmless.
      }
    }

    public string ResolveLocalPath(string relativePath)
    {
      var configuredRoot = _configuration["StudentDocuments:RootPath"];
      var rootPath = string.IsNullOrWhiteSpace(configuredRoot)
        ? Path.Combine(_environment.ContentRootPath, "App_Data", "student-documents")
        : Path.IsPathRooted(configuredRoot) ? configuredRoot : Path.Combine(_environment.ContentRootPath, configuredRoot);
      var root = Path.GetFullPath(rootPath).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
      var candidate = Path.GetFullPath(Path.Combine(root, relativePath.Replace('/', Path.DirectorySeparatorChar)));
      if (!candidate.StartsWith($"{root}{Path.DirectorySeparatorChar}", StringComparison.OrdinalIgnoreCase))
      {
        throw new InvalidOperationException("Invalid library path.");
      }
      return candidate;
    }

    public string CreateCosReadUrl(SchoolLibraryFileVersion version, string httpMethod) => _cos.CreateSignedReadUrl(version.StoragePath, httpMethod);

    // ---------- signed links ----------

    /// <summary>
    /// v: staff view link; s: a student's file link (approved 学生可见 files only; the 转发 page's links); m: a student's own view link.
    /// </summary>
    public string CreateLink(Guid versionId, char purpose, TimeSpan lifetime, bool download, out DateTime expiresAt)
    {
      var expires = DateTimeOffset.UtcNow.Add(lifetime).ToUnixTimeSeconds();
      expiresAt = DateTimeOffset.FromUnixTimeSeconds(expires).UtcDateTime;
      var signature = Sign(versionId, expires, purpose);
      return $"/school-library/f/{versionId:N}?e={expires}&p={purpose}&s={signature}{(download ? "&dl=1" : "")}";
    }

    public string CreateLink(Guid versionId, char purpose, TimeSpan lifetime, bool download) =>
      CreateLink(versionId, purpose, lifetime, download, out _);

    public bool IsValidLink(Guid versionId, long expires, char purpose, string? signature)
    {
      if (string.IsNullOrWhiteSpace(signature)) return false;
      var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
      if (expires < now || expires > now + (long)MaxFileLinkLifetime.TotalSeconds + 300) return false;
      var expected = Encoding.ASCII.GetBytes(Sign(versionId, expires, purpose));
      var supplied = Encoding.ASCII.GetBytes(signature.Trim());
      return expected.Length == supplied.Length && CryptographicOperations.FixedTimeEquals(expected, supplied);
    }

    /// <summary>The former 复制学生链接 made day-long file links; ones already sent keep working until they run out.</summary>
    private static readonly TimeSpan MaxFileLinkLifetime = TimeSpan.FromHours(24);

    private string Sign(Guid versionId, long expires, char purpose)
    {
      using var hmac = new HMACSHA256(_linkKey);
      var bytes = hmac.ComputeHash(Encoding.UTF8.GetBytes($"{versionId:N}:{expires}:{purpose}"));
      return Convert.ToHexString(bytes, 0, 20).ToLowerInvariant();
    }

    // ---------- 转发 page tokens ----------

    // A token is the document id (22 base64url characters), the expiry in base-36 seconds, and a 128-bit signature
    // (22 base64url characters), with no separator: the SPA fallback ({*path:nonfile}) never serves a path whose
    // last segment contains a dot.
    private const int IdChars = 22;
    private const int SignatureChars = 22;

    /// <summary>The token of a /file/&lt;token&gt; page for one document (always its current approved version).</summary>
    public string CreateForwardToken(Guid documentId, out DateTime expiresAt)
    {
      var expires = DateTimeOffset.UtcNow.Add(ForwardLinkLifetime).ToUnixTimeSeconds();
      expiresAt = DateTimeOffset.FromUnixTimeSeconds(expires).UtcDateTime;
      return $"{Base64Url.EncodeToString(documentId.ToByteArray())}{ToBase36(expires)}{ForwardSignature(documentId, expires)}";
    }

    /// <summary>Reads a /file/ token; false when it is malformed, forged or expired.</summary>
    public bool TryReadForwardToken(string? token, out Guid documentId, out DateTime expiresAt)
    {
      documentId = Guid.Empty;
      expiresAt = default;
      if (string.IsNullOrWhiteSpace(token)) return false;
      token = token.Trim();
      if (token.Length < IdChars + SignatureChars + 1 || token.Length > IdChars + SignatureChars + 13) return false;
      var idPart = token[..IdChars];
      var expiryPart = token[IdChars..^SignatureChars];
      var signaturePart = token[^SignatureChars..];
      byte[] idBytes;
      try
      {
        idBytes = Base64Url.DecodeFromChars(idPart);
      }
      catch (FormatException)
      {
        return false;
      }
      if (idBytes.Length != 16 || !TryFromBase36(expiryPart, out var expires)) return false;
      var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
      if (expires < now || expires > now + (long)ForwardLinkLifetime.TotalSeconds + 300) return false;
      var id = new Guid(idBytes);
      var expected = Encoding.ASCII.GetBytes(ForwardSignature(id, expires));
      var supplied = Encoding.ASCII.GetBytes(signaturePart);
      if (expected.Length != supplied.Length || !CryptographicOperations.FixedTimeEquals(expected, supplied)) return false;
      documentId = id;
      expiresAt = DateTimeOffset.FromUnixTimeSeconds(expires).UtcDateTime;
      return true;
    }

    private string ForwardSignature(Guid documentId, long expires)
    {
      using var hmac = new HMACSHA256(_linkKey);
      var bytes = hmac.ComputeHash(Encoding.UTF8.GetBytes($"forward:{documentId:N}:{expires}"));
      return Base64Url.EncodeToString(bytes.AsSpan(0, 16));
    }

    private const string Base36Digits = "0123456789abcdefghijklmnopqrstuvwxyz";

    private static string ToBase36(long value)
    {
      var chars = new Stack<char>();
      do
      {
        chars.Push(Base36Digits[(int)(value % 36)]);
        value /= 36;
      } while (value > 0);
      return new string(chars.ToArray());
    }

    private static bool TryFromBase36(string text, out long value)
    {
      value = 0;
      if (text.Length is 0 or > 12) return false;
      foreach (var c in text)
      {
        var digit = Base36Digits.IndexOf(c);
        if (digit < 0) return false;
        value = value * 36 + digit;
      }
      return true;
    }

    /// <summary>
    /// The name a forwarded file goes by (page heading, WeChat card and the copied message): the school's short name, then
    /// the title, unless the title already names the school. 「菲律宾克拉克TALK Academy语言学校」 + 「2026年行事历」 gives
    /// 「TALK Academy 2026年行事历」; 「TALK 2026年行事历」 stays as it is.
    /// </summary>
    public static string ForwardTitle(string? schoolName, string title)
    {
      var school = ShortSchoolName(schoolName);
      if (school.Length == 0 || title.Contains(school, StringComparison.OrdinalIgnoreCase)) return title;
      // The school's first word (TALK, CIA, SMEAG, I.BREEZE), as a whole word.
      var key = Regex.Match(school, @"^[A-Za-z0-9.&']+").Value;
      if (key.Length >= 2 && Regex.IsMatch(title, $@"(?<![A-Za-z]){Regex.Escape(key)}(?![A-Za-z])", RegexOptions.IgnoreCase)) return title;
      return $"{school} {title}";
    }

    /// <summary>「菲律宾克拉克TALK Academy语言学校」 → 「TALK Academy」: without the leading country and city and a trailing 语言学校.</summary>
    public static string ShortSchoolName(string? schoolName)
    {
      var name = schoolName?.Trim() ?? "";
      if (!Regex.IsMatch(name, "[A-Za-z]")) return name;
      name = Regex.Replace(name, @"^[\p{IsCJKUnifiedIdeographs}\s]+(?=[A-Za-z0-9])", "");
      name = Regex.Replace(name, "(语言学校|学校)$", "").Trim();
      return name;
    }

    // ---------- what students see ----------

    /// <summary>The newest approved version, or null.</summary>
    public static SchoolLibraryFileVersion? CurrentVersion(SchoolLibraryDocument document) =>
      document.Versions.Where(v => v.ReviewStatus == Approved).OrderByDescending(v => v.VersionNumber).FirstOrDefault();

    /// <summary>Whether a 合同已签 order of this school and campus picks the document up automatically.</summary>
    public static bool MatchesOrder(SchoolLibraryDocument document, Guid schoolId, string? campus) =>
      document.SchoolId == schoolId &&
      (string.IsNullOrWhiteSpace(document.Campus) ||
        string.Equals(document.Campus.Trim(), campus?.Trim(), StringComparison.OrdinalIgnoreCase));

    public static bool IsGivable(SchoolLibraryDocument document) =>
      document.ArchivedAt == null && document.Visibility == StudentVisible && CurrentVersion(document) != null;

    /// <summary>
    /// The files each order shows its student: with 合同已签 (and not cancelled) every approved 学生可见 file of the order's school
    /// that is school-wide or for the order's campus, plus every approved 学生可见 file added to the order by hand. 仅内部,
    /// unapproved and deleted files never appear. When <paramref name="assumeContractSigned"/> is set, the automatic files are
    /// listed as if 合同已签 were confirmed (the order panel's preview).
    /// </summary>
    public async Task<Dictionary<Guid, List<StudentLibraryFileDTO>>> FilesForApplicationsAsync(
      IReadOnlyCollection<StudentApplication> applications,
      bool assumeContractSigned,
      Func<SchoolLibraryDocument, SchoolLibraryFileVersion, string>? viewUrl,
      CancellationToken cancellationToken)
    {
      var result = applications.ToDictionary(a => a.Id, _ => new List<StudentLibraryFileDTO>());
      if (applications.Count == 0) return result;

      bool AutoApplies(StudentApplication application) =>
        (OpensSchoolFiles(application) || (assumeContractSigned && !application.SchoolPending)) && application.Status != CancelledStatus;

      var applicationIds = applications.Select(a => a.Id).ToList();
      var schoolIds = applications.Where(AutoApplies).Select(a => a.SchoolId).Distinct().ToList();
      var grants = await _context.StudentLibraryGrants.AsNoTracking()
        .Where(g => applicationIds.Contains(g.StudentApplicationId))
        .ToListAsync(cancellationToken);
      var grantedIds = grants.Select(g => g.DocumentId).Distinct().ToList();

      var documents = await _context.SchoolLibraryDocuments.AsNoTracking()
        .Include(d => d.School)
        .Include(d => d.Versions)
        .Where(d => d.ArchivedAt == null && d.Visibility == StudentVisible &&
          (schoolIds.Contains(d.SchoolId) || grantedIds.Contains(d.Id)))
        .AsSplitQuery()
        .ToListAsync(cancellationToken);

      foreach (var application in applications)
      {
        var files = result[application.Id];
        var seen = new HashSet<Guid>();
        if (AutoApplies(application))
        {
          foreach (var document in documents.Where(d => MatchesOrder(d, application.SchoolId, application.Campus)))
          {
            var version = CurrentVersion(document);
            if (version != null && seen.Add(document.Id)) files.Add(ToStudentFile(document, version, "auto", viewUrl));
          }
        }
        foreach (var grant in grants.Where(g => g.StudentApplicationId == application.Id).OrderBy(g => g.GrantedAt))
        {
          var document = documents.FirstOrDefault(d => d.Id == grant.DocumentId);
          var version = document == null ? null : CurrentVersion(document);
          if (document != null && version != null && seen.Add(document.Id)) files.Add(ToStudentFile(document, version, "manual", viewUrl));
        }
        files.Sort((a, b) => CategoryOrder(a.Category).CompareTo(CategoryOrder(b.Category)) != 0
          ? CategoryOrder(a.Category).CompareTo(CategoryOrder(b.Category))
          : string.Compare(a.Title, b.Title, StringComparison.Ordinal));
      }
      return result;
    }

    public static int CategoryOrder(string category)
    {
      var index = Array.IndexOf(Categories, category);
      return index < 0 ? Categories.Length : index;
    }

    private static StudentLibraryFileDTO ToStudentFile(
      SchoolLibraryDocument document,
      SchoolLibraryFileVersion version,
      string source,
      Func<SchoolLibraryDocument, SchoolLibraryFileVersion, string>? viewUrl) => new()
    {
      DocumentId = document.Id,
      VersionId = version.Id,
      SchoolName = document.School?.Name ?? "",
      Campus = document.Campus,
      Category = document.Category,
      Title = document.Title,
      AppliesTo = document.AppliesTo,
      FileName = version.OriginalFileName,
      SizeBytes = version.SizeBytes,
      UpdatedAt = version.ReviewedAt ?? version.UploadedAt,
      Source = source,
      DownloadPath = $"/school-library/me/files/{document.Id:N}",
      ViewUrl = viewUrl?.Invoke(document, version) ?? "",
    };

    // ---------- helpers ----------

    internal static async Task<bool> HasExpectedSignatureAsync(Stream stream, string extension, CancellationToken cancellationToken)
    {
      var head = new byte[12];
      var read = 0;
      while (read < head.Length)
      {
        var count = await stream.ReadAsync(head.AsMemory(read, head.Length - read), cancellationToken);
        if (count == 0) break;
        read += count;
      }
      bool StartsWith(params byte[] bytes) => read >= bytes.Length && bytes.Select((value, index) => head[index] == value).All(match => match);
      return extension.ToLowerInvariant() switch
      {
        ".pdf" => StartsWith(0x25, 0x50, 0x44, 0x46),
        ".png" => StartsWith(0x89, 0x50, 0x4E, 0x47),
        ".jpg" or ".jpeg" => StartsWith(0xFF, 0xD8, 0xFF),
        ".webp" => StartsWith(0x52, 0x49, 0x46, 0x46) && read >= 12 && head[8] == 0x57 && head[9] == 0x45 && head[10] == 0x42 && head[11] == 0x50,
        ".docx" or ".xlsx" => StartsWith(0x50, 0x4B, 0x03, 0x04),
        _ => false,
      };
    }

    public static string? Limit(string? value, int max)
    {
      if (string.IsNullOrWhiteSpace(value)) return null;
      var trimmed = value.Trim();
      return trimmed.Length <= max ? trimmed : trimmed[..max];
    }
  }
}

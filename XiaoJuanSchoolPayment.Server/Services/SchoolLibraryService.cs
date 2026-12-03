using System.Security.Cryptography;
using System.Text;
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

    /// <summary>Staff 打开 links last an hour; a link copied for a student lasts a day.</summary>
    public static readonly TimeSpan ViewLinkLifetime = TimeSpan.FromHours(1);
    public static readonly TimeSpan ShareLinkLifetime = TimeSpan.FromHours(24);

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

    /// <summary>v: staff view link; s: link copied for a student (approved 学生可见 files only); m: a student's own view link.</summary>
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
      if (expires < now || expires > now + (long)ShareLinkLifetime.TotalSeconds + 300) return false;
      var expected = Encoding.ASCII.GetBytes(Sign(versionId, expires, purpose));
      var supplied = Encoding.ASCII.GetBytes(signature.Trim());
      return expected.Length == supplied.Length && CryptographicOperations.FixedTimeEquals(expected, supplied);
    }

    private string Sign(Guid versionId, long expires, char purpose)
    {
      using var hmac = new HMACSHA256(_linkKey);
      var bytes = hmac.ComputeHash(Encoding.UTF8.GetBytes($"{versionId:N}:{expires}:{purpose}"));
      return Convert.ToHexString(bytes, 0, 20).ToLowerInvariant();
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

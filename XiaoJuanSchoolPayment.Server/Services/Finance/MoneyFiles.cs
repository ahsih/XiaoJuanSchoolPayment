using System.Security.Cryptography;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>A proof file saved in the private student-documents folder.</summary>
  public sealed record MoneyFile(string OriginalName, string RelativePath, string ContentType, long Size, string Sha256);

  /// <summary>
  /// Proof files for money (user decision 2026-12-03): bank slips for school payments and school refunds, refund screenshots and
  /// school commission transfers. They live beside the payment screenshots in the private StudentDocuments:RootPath folder and are
  /// served only through endpoints that check who may see the record.
  /// </summary>
  public static class MoneyFiles
  {
    public const long MaxBytes = 15 * 1024 * 1024;
    private static readonly Dictionary<string, string> Types = new(StringComparer.OrdinalIgnoreCase)
    {
      [".pdf"] = "application/pdf",
      [".png"] = "image/png",
      [".jpg"] = "image/jpeg",
      [".jpeg"] = "image/jpeg",
      [".webp"] = "image/webp",
    };

    public static string Resolve(IConfiguration configuration, IWebHostEnvironment environment, string relativePath)
    {
      var configured = configuration["StudentDocuments:RootPath"];
      var rootPath = string.IsNullOrWhiteSpace(configured)
        ? Path.Combine(environment.ContentRootPath, "App_Data", "student-documents")
        : Path.IsPathRooted(configured) ? configured : Path.Combine(environment.ContentRootPath, configured);
      var root = Path.GetFullPath(rootPath).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
      var candidate = Path.GetFullPath(Path.Combine(root, relativePath.Replace('/', Path.DirectorySeparatorChar)));
      if (!candidate.StartsWith($"{root}{Path.DirectorySeparatorChar}", StringComparison.OrdinalIgnoreCase)) throw new InvalidOperationException("Invalid document path.");
      return candidate;
    }

    /// <summary>Checks the file, saves it under <paramref name="folder"/> and returns it, or the Chinese error to show.</summary>
    public static async Task<(string? Error, MoneyFile? File)> SaveAsync(
      IConfiguration configuration, IWebHostEnvironment environment, string folder, IFormFile? file, string label, CancellationToken cancellationToken)
    {
      if (file == null || file.Length == 0) return ($"请上传{label}。", null);
      if (file.Length > MaxBytes) return ($"{label}不能超过 15MB。", null);
      var extension = Path.GetExtension(file.FileName);
      if (!Types.TryGetValue(extension, out var contentType)) return ($"{label}仅支持 PDF、PNG、JPG 和 WebP。", null);
      var relative = $"{folder.Trim('/')}/{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
      var target = Resolve(configuration, environment, relative);
      Directory.CreateDirectory(Path.GetDirectoryName(target)!);
      await using (var output = new FileStream(target, FileMode.CreateNew, FileAccess.Write, FileShare.None))
      {
        await file.CopyToAsync(output, cancellationToken);
      }
      return (null, new MoneyFile(Path.GetFileName(file.FileName), relative, contentType, file.Length, await HashAsync(file, cancellationToken)));
    }

    public static async Task<string> HashAsync(IFormFile file, CancellationToken cancellationToken)
    {
      await using var stream = file.OpenReadStream();
      return Convert.ToHexString(await SHA256.HashDataAsync(stream, cancellationToken)).ToLowerInvariant();
    }

    public static void Delete(IConfiguration configuration, IWebHostEnvironment environment, string? relativePath)
    {
      if (string.IsNullOrWhiteSpace(relativePath)) return;
      try
      {
        var path = Resolve(configuration, environment, relativePath);
        if (File.Exists(path)) File.Delete(path);
      }
      catch (IOException) { }
      catch (UnauthorizedAccessException) { }
    }
  }
}

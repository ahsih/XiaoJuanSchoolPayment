using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Net.Http.Headers;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  public class SchoolInvoiceFileDTO
  {
    public Guid Id { get; set; }
    public string OriginalFileName { get; set; } = "";
    public long SizeBytes { get; set; }
    public string? Note { get; set; }
    public string? UploadedByName { get; set; }
    public DateTime UploadedAt { get; set; }
    public bool CanDelete { get; set; }
  }

  public class SchoolInvoiceUploadDTO
  {
    public string? Note { get; set; }
    public IFormFile? File { get; set; }
  }

  /// <summary>
  /// 中介发票 on an order (user decision 2026-12-01, docs/agents/finance.md): the school's invoice file next to the 学校账单 amount.
  /// The order's 主顾问 (its ConsultantUserId, not a 助理顾问) uploads and sees it on their own orders; 管理 and the owner see all;
  /// 助理顾问 never, even on orders they work on; students never (no Student role here, and the file is not an application document).
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("student-applications/{applicationId:guid}/school-invoices")]
  public class SchoolInvoicesController : ControllerBase
  {
    private const long MaxBytes = 15 * 1024 * 1024;
    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly SchoolLibraryService _files;

    public SchoolInvoicesController(AppDbContext context, UserManager<SchoolUser> userManager, SchoolLibraryService files)
    {
      _context = context;
      _userManager = userManager;
      _files = files;
    }

    [HttpGet]
    public async Task<ActionResult<IList<SchoolInvoiceFileDTO>>> List(Guid applicationId, CancellationToken cancellationToken)
    {
      var application = await _context.StudentApplications.AsNoTracking().FirstOrDefaultAsync(a => a.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanSeeAsync(application)) return StatusCode(StatusCodes.Status403Forbidden, "中介发票只有订单的主顾问和管理能看。");
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      var files = await _context.SchoolInvoiceFiles.AsNoTracking()
        .Where(f => f.StudentApplicationId == applicationId)
        .OrderByDescending(f => f.UploadedAt)
        .ToListAsync(cancellationToken);
      return Ok(files.Select(f => ToDto(f, userId)).ToList());
    }

    [HttpPost]
    [RequestSizeLimit(MaxBytes + 1024 * 1024)]
    public async Task<ActionResult<SchoolInvoiceFileDTO>> Upload(Guid applicationId, [FromForm] SchoolInvoiceUploadDTO request, CancellationToken cancellationToken)
    {
      var application = await _context.StudentApplications.AsNoTracking().FirstOrDefaultAsync(a => a.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanSeeAsync(application)) return StatusCode(StatusCodes.Status403Forbidden, "中介发票只有订单的主顾问和管理能上传。");
      var file = request.File;
      if (file == null || file.Length == 0 || file.Length > MaxBytes) return BadRequest("请选择文件，大小不能超过 15MB。");
      var extension = Path.GetExtension(file.FileName);
      if (!SchoolLibraryService.FileTypes.TryGetValue(extension, out var contentType))
      {
        return BadRequest("只能上传 PDF、JPG、PNG、WebP 图片、Word（DOCX）或 Excel（XLSX）文件。");
      }
      await using (var head = file.OpenReadStream())
      {
        if (!await SchoolLibraryService.HasExpectedSignatureAsync(head, extension, cancellationToken)) return BadRequest("文件内容和扩展名不一致，请重新导出后再上传。");
      }

      var id = Guid.NewGuid();
      var relative = $"{applicationId:N}/school-invoices/{id:N}{extension.ToLowerInvariant()}";
      var target = _files.ResolveLocalPath(relative);
      Directory.CreateDirectory(Path.GetDirectoryName(target)!);
      await using (var output = new FileStream(target, FileMode.CreateNew, FileAccess.Write, FileShare.None))
      {
        await file.CopyToAsync(output, cancellationToken);
      }
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      var record = new SchoolInvoiceFile
      {
        Id = id,
        StudentApplicationId = applicationId,
        OriginalFileName = SchoolLibraryService.Limit(Path.GetFileName(file.FileName), 255) ?? $"{id:N}{extension}",
        ContentType = contentType,
        SizeBytes = file.Length,
        StoragePath = relative,
        Note = SchoolLibraryService.Limit(request.Note, 300),
        UploadedByUserId = userId,
        UploadedByName = SchoolLibraryService.Limit(User.Identity?.Name ?? User.FindFirstValue(ClaimTypes.Email), 256),
        UploadedAt = DateTime.UtcNow,
      };
      _context.SchoolInvoiceFiles.Add(record);
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        if (System.IO.File.Exists(target)) System.IO.File.Delete(target);
        throw;
      }
      return Ok(ToDto(record, userId));
    }

    [HttpGet("{fileId:guid}/file")]
    public async Task<IActionResult> Download(Guid applicationId, Guid fileId, CancellationToken cancellationToken)
    {
      var record = await _context.SchoolInvoiceFiles.AsNoTracking().Include(f => f.StudentApplication)
        .FirstOrDefaultAsync(f => f.Id == fileId && f.StudentApplicationId == applicationId, cancellationToken);
      if (record?.StudentApplication == null) return NotFound();
      if (!await CanSeeAsync(record.StudentApplication)) return StatusCode(StatusCodes.Status403Forbidden);
      var path = _files.ResolveLocalPath(record.StoragePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      var disposition = new ContentDispositionHeaderValue("attachment");
      disposition.SetHttpFileName(record.OriginalFileName);
      Response.Headers.ContentDisposition = disposition.ToString();
      Response.Headers.CacheControl = "private, no-store";
      return PhysicalFile(path, record.ContentType, enableRangeProcessing: true);
    }

    /// <summary>The uploader, 管理 or the owner may delete an invoice file.</summary>
    [HttpDelete("{fileId:guid}")]
    public async Task<IActionResult> Delete(Guid applicationId, Guid fileId, CancellationToken cancellationToken)
    {
      var record = await _context.SchoolInvoiceFiles.Include(f => f.StudentApplication)
        .FirstOrDefaultAsync(f => f.Id == fileId && f.StudentApplicationId == applicationId, cancellationToken);
      if (record?.StudentApplication == null) return NotFound();
      if (!await CanSeeAsync(record.StudentApplication)) return StatusCode(StatusCodes.Status403Forbidden);
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      if (!IsPublisher() && record.UploadedByUserId != userId) return StatusCode(StatusCodes.Status403Forbidden, "只能删除自己上传的发票。");
      var path = _files.ResolveLocalPath(record.StoragePath);
      _context.SchoolInvoiceFiles.Remove(record);
      await _context.SaveChangesAsync(cancellationToken);
      if (System.IO.File.Exists(path)) System.IO.File.Delete(path);
      return NoContent();
    }

    private bool IsPublisher() => User.IsInRole("Admin") || User.IsInRole("Manager");

    /// <summary>管理 and the owner: every order. A Staff account: only as the order's 主顾问 and never as a 助理顾问.</summary>
    private async Task<bool> CanSeeAsync(StudentApplication application)
    {
      if (IsPublisher()) return true;
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      if (string.IsNullOrWhiteSpace(userId) || application.ConsultantUserId != userId) return false;
      var user = await _userManager.FindByIdAsync(userId);
      return user != null && !user.IsAssistantConsultant && user.DeactivatedAt == null;
    }

    private SchoolInvoiceFileDTO ToDto(SchoolInvoiceFile file, string? userId) => new()
    {
      Id = file.Id,
      OriginalFileName = file.OriginalFileName,
      SizeBytes = file.SizeBytes,
      Note = file.Note,
      UploadedByName = file.UploadedByName,
      UploadedAt = DateTime.SpecifyKind(file.UploadedAt, DateTimeKind.Utc),
      CanDelete = IsPublisher() || file.UploadedByUserId == userId,
    };
  }
}

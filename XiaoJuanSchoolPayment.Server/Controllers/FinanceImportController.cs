using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Finance;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Imports the finance spreadsheet (Admin only): preview first (counts, existing numbers, the schools, people and accounts to map),
  /// then commit with the confirmed mapping. Also lets 管理 close the imported 问题明细 items.
  /// </summary>
  [ApiController]
  [Route("finance")]
  public class FinanceImportController : ControllerBase
  {
    private const long MaxBytes = 30 * 1024 * 1024;
    private readonly AppDbContext _context;

    public FinanceImportController(AppDbContext context) => _context = context;

    [Authorize(Roles = "Admin")]
    [HttpPost("import/preview")]
    [RequestSizeLimit(MaxBytes)]
    public async Task<ActionResult<ImportPreviewDTO>> Preview(IFormFile file, CancellationToken cancellationToken)
    {
      var import = await OpenAsync(file);
      if (import.Error != null) return BadRequest(import.Error);
      return Ok(await import.Import!.PreviewAsync(_context, cancellationToken));
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("import/commit")]
    [RequestSizeLimit(MaxBytes)]
    public async Task<ActionResult<Dictionary<string, int>>> Commit(IFormFile file, [FromForm] string mapping, CancellationToken cancellationToken)
    {
      var import = await OpenAsync(file);
      if (import.Error != null) return BadRequest(import.Error);
      ImportMappingDTO? map;
      try
      {
        map = JsonSerializer.Deserialize<ImportMappingDTO>(mapping, new JsonSerializerOptions(JsonSerializerDefaults.Web));
      }
      catch (JsonException)
      {
        return BadRequest("对应关系格式不对，请重新预览。");
      }
      if (map == null) return BadRequest("缺少对应关系。");
      try
      {
        var counts = await import.Import!.CommitAsync(_context, map, cancellationToken);
        _context.ChangeTracker.Clear();
        new ChangeLog(_context, User).Field("FinanceImport", file.FileName, null, "导入财务总表", null,
          string.Join("，", counts.Select(x => $"{x.Key} {x.Value}")));
        await _context.SaveChangesAsync(cancellationToken);
        return Ok(counts);
      }
      catch (InvalidOperationException ex)
      {
        return BadRequest(ex.Message);
      }
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("imported-issues/{id:guid}/resolve")]
    public async Task<IActionResult> Resolve(Guid id, CancellationToken cancellationToken)
    {
      var issue = await _context.ImportedIssues.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (issue == null) return NotFound();
      issue.Resolved = true;
      issue.ResolvedAt = DateTime.UtcNow;
      issue.ResolvedByName = User.Identity?.Name;
      new ChangeLog(_context, User).Field("ImportedIssue", id.ToString(), issue.StudentApplicationId, "处理财务总表遗留问题", $"{issue.IssueType} · {issue.Reference}", "已处理");
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    private static async Task<(SpreadsheetImport? Import, string? Error)> OpenAsync(IFormFile? file)
    {
      if (file == null || file.Length == 0) return (null, "请选择财务总表文件。");
      if (!file.FileName.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase)) return (null, "只支持 .xlsx 文件。");
      var buffer = new MemoryStream();
      await file.CopyToAsync(buffer);
      buffer.Position = 0;
      try
      {
        return (new SpreadsheetImport(buffer), null);
      }
      catch (Exception ex) when (ex is InvalidDataException or System.Xml.XmlException or KeyNotFoundException or NullReferenceException)
      {
        return (null, "文件读不出来，请确认是 Excel 保存的 .xlsx 财务总表。");
      }
    }
  }
}

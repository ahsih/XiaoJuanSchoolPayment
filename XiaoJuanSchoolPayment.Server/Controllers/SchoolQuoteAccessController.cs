using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Per-page quote calculator switch (user decision 2026-11-30): public, or only for signed-in employees.
  /// Anyone may read it, because every school page needs it; only Admin and Manager may change it, because it
  /// changes the public website at once.
  /// </summary>
  [ApiController]
  [Route("school/quote-access")]
  [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
  public partial class SchoolQuoteAccessController : ControllerBase
  {
    /// <summary>The CIA page is locked (AGENTS.md); its switch stays public until the user unlocks it.</summary>
    private const string LockedCiaPath = "/philippines-study/cebu/cia-cebu-international-academy";

    private readonly AppDbContext _context;

    public SchoolQuoteAccessController(AppDbContext context) { _context = context; }

    public sealed class QuoteAccessDTO
    {
      public string PagePath { get; set; } = string.Empty;
      public bool EmployeeOnly { get; set; }
      public string? UpdatedBy { get; set; }
      public DateTime? UpdatedAt { get; set; }
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IList<QuoteAccessDTO>>> GetAll(CancellationToken cancellationToken)
    {
      var includeAudit = User.IsInRole("Admin") || User.IsInRole("Manager") || User.IsInRole("Staff");
      var rows = await _context.SchoolQuoteAccess.AsNoTracking().OrderBy(x => x.PagePath).ToListAsync(cancellationToken);
      return Ok(rows.Select(row => new QuoteAccessDTO
      {
        PagePath = row.PagePath,
        EmployeeOnly = row.EmployeeOnly,
        UpdatedBy = includeAudit ? row.UpdatedBy : null,
        UpdatedAt = includeAudit ? AsUtc(row.UpdatedAt) : null,
      }).ToList());
    }

    [HttpPut]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<ActionResult<QuoteAccessDTO>> Set([FromBody] QuoteAccessDTO request, CancellationToken cancellationToken)
    {
      var path = (request.PagePath ?? string.Empty).Trim().TrimEnd('/');
      if (path.Length is 0 or > 200 || !PagePathPattern().IsMatch(path))
      {
        return BadRequest(new { message = "页面地址无效。" });
      }
      if (string.Equals(path, LockedCiaPath, StringComparison.OrdinalIgnoreCase))
      {
        return BadRequest(new { message = "CIA 页面已锁定，暂不能修改报价开关。" });
      }

      var row = await _context.SchoolQuoteAccess.FirstOrDefaultAsync(x => x.PagePath == path, cancellationToken);
      if (row is null)
      {
        row = new SchoolQuoteAccess { PagePath = path };
        _context.SchoolQuoteAccess.Add(row);
      }
      new XiaoJuanSchoolPayment.Server.Services.ChangeLog(_context, User)
        .Field("QuoteAccess", path, null, "报价开放范围", row.EmployeeOnly ? "仅员工" : "公开", request.EmployeeOnly ? "仅员工" : "公开");
      row.EmployeeOnly = request.EmployeeOnly;
      row.UpdatedBy = User.Identity?.Name;
      row.UpdatedAt = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);

      return Ok(new QuoteAccessDTO { PagePath = row.PagePath, EmployeeOnly = row.EmployeeOnly, UpdatedBy = row.UpdatedBy, UpdatedAt = AsUtc(row.UpdatedAt) });
    }

    /// <summary>MySQL returns the stored UTC time without a kind; mark it so the JSON carries "Z" and the admin page shows local time.</summary>
    private static DateTime AsUtc(DateTime value) => DateTime.SpecifyKind(value, DateTimeKind.Utc);

    [GeneratedRegex("^(/[a-z0-9-]+)+$")]
    private static partial Regex PagePathPattern();
  }
}

using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Services;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  public class ReferralFeeRowDTO
  {
    public Guid ApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public string StudentName { get; set; } = "";
    public string SchoolName { get; set; } = "";
    public DateTime? StartDate { get; set; }
    public string ReferrerName { get; set; } = "";
    public string? ReferrerPhone { get; set; }
    public decimal ReferralFee { get; set; }
    /// <summary>yyyy-MM: the month after the student's start month; null while the start date is unknown.</summary>
    public string? DueMonth { get; set; }
    public bool Paid { get; set; }
    public DateTime? PaidAt { get; set; }
    public string? PaidByName { get; set; }
    /// <summary>Unpaid and its due month is before the month being viewed.</summary>
    public bool Overdue { get; set; }
    /// <summary>The 代理 of the order: its fee is paid by a settlement on the 代理 page (2026-12-04), not marked here.</summary>
    public Guid? AgentId { get; set; }
  }

  public class ReferralFeeListDTO
  {
    public string Month { get; set; } = "";
    public bool CanMarkPaid { get; set; }
    public decimal UnpaidTotal { get; set; }
    public decimal PaidTotal { get; set; }
    public IList<ReferralFeeRowDTO> Rows { get; set; } = new List<ReferralFeeRowDTO>();
  }

  public class ReferralPaidDTO
  {
    public bool Paid { get; set; }
  }

  /// <summary>
  /// 推荐费 (user decision 2026-12-01, docs/agents/finance.md): a referral fee counts in the student's start month and is paid in the
  /// following month. The list shows each month's fees as 待付 or 已付, plus earlier unpaid ones as 逾期; 顾问 see their own orders,
  /// 管理 and the owner all, and only they mark a fee paid. Referral codes make the 推荐链接 that records the referrer automatically.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("finance/referrals")]
  public class ReferralsController : ControllerBase
  {
    private const string Cancelled = "已取消";
    /// <summary>An agency's fee is paid only by a settlement on the 代理 page (also refused in the order editor).</summary>
    public const string AgencyFeeMessage = "代理的推荐费请在“代理”页结算（要上传转账截图），代理那边也会看到。";
    private readonly AppDbContext _context;

    public ReferralsController(AppDbContext context)
    {
      _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<ReferralFeeListDTO>> List([FromQuery] string? month, [FromQuery] string? status, CancellationToken cancellationToken)
    {
      var chinaToday = DateTime.UtcNow.AddHours(8).Date;
      var viewed = ParseMonth(month) ?? new DateTime(chinaToday.Year, chinaToday.Month, 1);
      var rows = await RowsAsync(cancellationToken);
      var selected = rows.Where(row =>
          row.DueMonth == viewed.ToString("yyyy-MM")
          || (!row.Paid && row.DueMonth != null && string.CompareOrdinal(row.DueMonth, viewed.ToString("yyyy-MM")) < 0)
          || (!row.Paid && row.DueMonth == null))
        .ToList();
      foreach (var row in selected) row.Overdue = !row.Paid && row.DueMonth != null && string.CompareOrdinal(row.DueMonth, viewed.ToString("yyyy-MM")) < 0;
      var filtered = status switch
      {
        "paid" => selected.Where(row => row.Paid),
        "unpaid" => selected.Where(row => !row.Paid),
        _ => selected,
      };
      return Ok(new ReferralFeeListDTO
      {
        Month = viewed.ToString("yyyy-MM"),
        CanMarkPaid = SeesAll(),
        UnpaidTotal = selected.Where(row => !row.Paid).Sum(row => row.ReferralFee),
        PaidTotal = selected.Where(row => row.Paid).Sum(row => row.ReferralFee),
        Rows = filtered
          .OrderBy(row => row.Paid)
          .ThenByDescending(row => row.Overdue)
          .ThenBy(row => row.DueMonth ?? "9999")
          .ThenBy(row => row.StartDate)
          .ToList(),
      });
    }

    /// <summary>我的待办: unpaid referral fees due this month or earlier.</summary>
    [HttpGet("todo")]
    public async Task<ActionResult<object>> Todo(CancellationToken cancellationToken)
    {
      var chinaToday = DateTime.UtcNow.AddHours(8).Date;
      var thisMonth = chinaToday.ToString("yyyy-MM");
      var rows = await RowsAsync(cancellationToken);
      var due = rows.Where(row => !row.Paid && row.DueMonth != null && string.CompareOrdinal(row.DueMonth, thisMonth) <= 0).ToList();
      return Ok(new { dueUnpaid = due.Count, dueUnpaidTotal = due.Sum(row => row.ReferralFee) });
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPut("{applicationId:guid}/paid")]
    public async Task<IActionResult> SetPaid(Guid applicationId, ReferralPaidDTO request, CancellationToken cancellationToken)
    {
      var application = await _context.StudentApplications.FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (application.ReferralFee is not > 0) return BadRequest("这张订单没有推荐费。");
      if (application.ReferralAgentId != null) return BadRequest(AgencyFeeMessage);
      if (application.ReferralFeePaid == request.Paid) return NoContent();
      var name = User.Identity?.Name ?? User.FindFirstValue(ClaimTypes.Email);
      new ChangeLog(_context, User).Field("StudentApplication", application.Id.ToString(), application.Id, "推荐费",
        application.ReferralFeePaid ? "已付" : "未付", request.Paid ? "已付" : "未付");
      application.ReferralFeePaid = request.Paid;
      application.ReferralFeePaidAt = request.Paid ? DateTime.UtcNow : null;
      application.ReferralFeePaidByName = request.Paid ? (name?.Length > 256 ? name[..256] : name) : null;
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    /// <summary>The student's 推荐链接 code; created on first use. Any employee who can see the student record may get it.</summary>
    [HttpPost("code/{profileId:guid}")]
    public async Task<ActionResult<object>> Code(Guid profileId, CancellationToken cancellationToken)
    {
      var query = _context.StudentProfiles.Where(x => x.Id == profileId);
      if (!SeesAll())
      {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
        query = query.Where(StudentOwnership.ProfileVisibleTo(_context.StudentApplications, _context.OnlineOrders, userId));
      }
      var profile = await query.FirstOrDefaultAsync(cancellationToken);
      if (profile == null) return NotFound();
      if (string.IsNullOrEmpty(profile.ReferralCode))
      {
        for (var attempt = 0; attempt < 5 && string.IsNullOrEmpty(profile.ReferralCode); attempt++)
        {
          var code = NewCode();
          if (!await _context.StudentProfiles.AnyAsync(x => x.ReferralCode == code, cancellationToken)) profile.ReferralCode = code;
        }
        if (string.IsNullOrEmpty(profile.ReferralCode)) return StatusCode(StatusCodes.Status503ServiceUnavailable, "推荐码生成失败，请再试一次。");
        await _context.SaveChangesAsync(cancellationToken);
      }
      return Ok(new { code = profile.ReferralCode });
    }

    private bool SeesAll() => User.IsInRole("Admin") || User.IsInRole("Manager");

    private async Task<List<ReferralFeeRowDTO>> RowsAsync(CancellationToken cancellationToken)
    {
      var query = _context.StudentApplications.AsNoTracking()
        .Where(x => x.ReferralFee > 0 && x.Status != Cancelled && (x.ReferrerProfileId != null || x.ReferrerName != null));
      if (!SeesAll())
      {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
        query = query.Where(StudentOwnership.VisibleTo(userId));
      }
      var orders = await query
        .Select(x => new
        {
          x.Id, x.OrderNumber, x.StudentFirstName, x.StudentLastName, SchoolName = x.School!.Name, x.StartDate, x.ReferrerName,
          x.ReferrerProfileId, x.ReferralFee, x.ReferralFeePaid, x.ReferralFeePaidAt, x.ReferralFeePaidByName, x.ReferralAgentId,
        })
        .ToListAsync(cancellationToken);
      var referrerIds = orders.Where(x => x.ReferrerProfileId != null).Select(x => x.ReferrerProfileId!.Value).Distinct().ToList();
      var phones = await _context.StudentProfiles.AsNoTracking().Where(x => referrerIds.Contains(x.Id))
        .Select(x => new { x.Id, x.Phone }).ToDictionaryAsync(x => x.Id, x => x.Phone, cancellationToken);
      return orders.Select(x => new ReferralFeeRowDTO
      {
        ApplicationId = x.Id,
        OrderNumber = x.OrderNumber,
        StudentName = $"{x.StudentFirstName} {x.StudentLastName}".Trim(),
        SchoolName = x.SchoolName,
        StartDate = x.StartDate,
        ReferrerName = x.ReferrerName ?? "",
        ReferrerPhone = x.ReferrerProfileId is Guid id ? phones.GetValueOrDefault(id) : null,
        ReferralFee = x.ReferralFee ?? 0,
        DueMonth = x.StartDate is DateTime start ? new DateTime(start.Year, start.Month, 1).AddMonths(1).ToString("yyyy-MM") : null,
        Paid = x.ReferralFeePaid,
        PaidAt = x.ReferralFeePaidAt.HasValue ? DateTime.SpecifyKind(x.ReferralFeePaidAt.Value, DateTimeKind.Utc) : null,
        PaidByName = x.ReferralFeePaidByName,
        AgentId = x.ReferralAgentId,
      }).ToList();
    }

    private static DateTime? ParseMonth(string? month) =>
      DateTime.TryParseExact(month, "yyyy-MM", null, System.Globalization.DateTimeStyles.None, out var value) ? value : null;

    /// <summary>Six characters without look-alikes (no 0/O, 1/I/L).</summary>
    private static string NewCode()
    {
      const string alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
      return string.Concat(Enumerable.Range(0, 6).Select(_ => alphabet[RandomNumberGenerator.GetInt32(alphabet.Length)]));
    }
  }
}

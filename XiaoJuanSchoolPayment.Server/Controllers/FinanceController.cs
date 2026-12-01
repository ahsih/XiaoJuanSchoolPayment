using System.Globalization;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Finance phase 1: the ledger (收付款流水) and the monthly performance board (本月业绩榜). A 顾问 or 助理顾问 sees ledger rows of
  /// their own orders only; the board shows counts and weeks, no money, to every employee.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("finance")]
  public class FinanceController : ControllerBase
  {
    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;

    public FinanceController(AppDbContext context, UserManager<SchoolUser> userManager)
    {
      _context = context;
      _userManager = userManager;
    }

    [HttpGet("ledger")]
    public async Task<ActionResult<IList<LedgerEntryDTO>>> GetLedger([FromQuery] string? month, CancellationToken cancellationToken)
    {
      if (!TryMonth(month, out var from)) return BadRequest("月份格式应为 2026-12。");
      var to = from.AddMonths(1);
      var query = _context.LedgerEntries.AsNoTracking().Where(x => x.Date >= from && x.Date < to);
      if (!SeesAll())
      {
        var userId = await CurrentUserIdAsync() ?? "";
        var visible = _context.StudentApplications.Where(StudentOwnership.VisibleTo(userId));
        var visibleOnline = _context.OnlineOrders.Where(StudentOwnership.OnlineVisibleTo(userId));
        query = query.Where(x => visible.Any(application => application.Id == x.StudentApplicationId)
          || visibleOnline.Any(order => order.Id == x.OnlineOrderId));
      }
      var rows = await query.OrderByDescending(x => x.Date).ThenByDescending(x => x.Number)
        .Select(x => new LedgerEntryDTO
        {
          Id = x.Id,
          Number = x.Number,
          Date = x.Date,
          StudentApplicationId = x.StudentApplicationId,
          OnlineOrderId = x.OnlineOrderId,
          OrderNumber = x.StudentApplicationId != null ? x.StudentApplication!.OrderNumber : x.OnlineOrder!.OrderNumber,
          StudentName = x.StudentApplicationId != null
            ? ((x.StudentApplication!.StudentFirstName ?? "") + " " + (x.StudentApplication.StudentLastName ?? "")).Trim()
            : (x.OnlineOrder!.StudentProfile!.ChineseName ?? x.OnlineOrder.StudentProfile.PassportName),
          SchoolName = x.StudentApplicationId != null ? x.StudentApplication!.School!.Name : "线上 · " + x.OnlineOrder!.Partner + " · " + x.OnlineOrder.PackageName,
          BusinessType = x.BusinessType,
          EntryType = x.EntryType,
          Stage = x.Stage,
          Amount = x.Amount,
          CurrencyCode = x.CurrencyCode,
          CnyAmount = x.CnyAmount,
          Rate = x.Rate,
          RateDate = x.RateDate,
          RateSource = x.RateSource,
          Account = x.Account,
          Counterparty = x.Counterparty,
          Note = x.Note,
          CreatedByName = x.CreatedByName,
          CreatedAt = x.CreatedAt,
        })
        .ToListAsync(cancellationToken);
      foreach (var row in rows) row.CreatedAt = DateTime.SpecifyKind(row.CreatedAt, DateTimeKind.Utc);
      return Ok(rows);
    }

    /// <summary>
    /// Deals of the month (finance requirement): an order counts in the month of its first confirmed student payment, for its 主顾问
    /// and its 助理顾问 separately. People are the order's participants; weeks are the course weeks of all participants. Cancelled
    /// orders are left out.
    /// </summary>
    [HttpGet("performance")]
    public async Task<ActionResult<PerformanceBoardDTO>> GetPerformance([FromQuery] string? month, CancellationToken cancellationToken)
    {
      if (!TryMonth(month, out var from)) return BadRequest("月份格式应为 2026-12。");
      var to = from.AddMonths(1);
      var firstPayments = await _context.StudentPayments.AsNoTracking()
        .Where(x => x.ReviewStatus == "Confirmed")
        .GroupBy(x => x.StudentApplicationId)
        .Select(g => new { ApplicationId = g.Key, First = g.Min(x => x.PaidAt) })
        .ToListAsync(cancellationToken);
      var dealIds = firstPayments.Where(x => x.First >= from && x.First < to).Select(x => x.ApplicationId).ToList();
      var deals = await _context.StudentApplications.AsNoTracking()
        .Where(x => dealIds.Contains(x.Id) && x.Status != "已取消")
        .Select(x => new { x.ConsultantUserId, x.AssistantUserId, x.CoursePlansJson })
        .ToListAsync(cancellationToken);

      var measured = deals.Select(x =>
      {
        var plans = Plans(x.CoursePlansJson);
        var people = Math.Max(1, plans.Select(plan => plan.ParticipantKey).Distinct().Count());
        var weeks = plans.Sum(plan => plan.Weeks ?? 0);
        return (x.ConsultantUserId, x.AssistantUserId, people, weeks);
      }).ToList();

      return Ok(new PerformanceBoardDTO
      {
        Month = from.ToString("yyyy-MM"),
        Consultants = await RankAsync(measured.GroupBy(x => x.ConsultantUserId).Select(g => (g.Key, g.Count(), g.Sum(x => x.people), g.Sum(x => x.weeks)))),
        Assistants = await RankAsync(measured.Where(x => x.AssistantUserId != null).GroupBy(x => x.AssistantUserId)
          .Select(g => (g.Key, g.Count(), g.Sum(x => x.people), g.Sum(x => x.weeks)))),
      });
    }

    private async Task<IList<PerformanceRowDTO>> RankAsync(IEnumerable<(string? UserId, int Deals, int People, int Weeks)> groups)
    {
      var rows = new List<PerformanceRowDTO>();
      foreach (var group in groups)
      {
        var user = group.UserId == null ? null : await _userManager.FindByIdAsync(group.UserId);
        var name = user == null ? (group.UserId == null ? "未关联顾问" : "已删除账号") : $"{user.FirstName} {user.LastName}".Trim();
        rows.Add(new PerformanceRowDTO { UserId = group.UserId, Name = string.IsNullOrWhiteSpace(name) ? user!.Email ?? "员工" : name, Deals = group.Deals, People = group.People, Weeks = group.Weeks });
      }
      var ordered = rows.OrderByDescending(x => x.People).ThenByDescending(x => x.Weeks).ToList();
      for (var i = 0; i < ordered.Count; i++)
      {
        var same = i > 0 && ordered[i].People == ordered[i - 1].People && ordered[i].Weeks == ordered[i - 1].Weeks;
        ordered[i].Rank = same ? ordered[i - 1].Rank : i + 1;
      }
      return ordered;
    }

    private static List<StudentApplicationPlanDTO> Plans(string? json)
    {
      if (string.IsNullOrWhiteSpace(json)) return new();
      try
      {
        return JsonSerializer.Deserialize<List<StudentApplicationPlanDTO>>(json, new JsonSerializerOptions(JsonSerializerDefaults.Web)) ?? new();
      }
      catch (JsonException)
      {
        return new();
      }
    }

    private static bool TryMonth(string? month, out DateTime start)
    {
      if (string.IsNullOrWhiteSpace(month))
      {
        var now = DateTime.UtcNow.AddHours(8);
        start = new DateTime(now.Year, now.Month, 1);
        return true;
      }
      return DateTime.TryParseExact(month.Trim(), "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out start);
    }

    private bool SeesAll() => User.IsInRole("Admin") || User.IsInRole("Manager");

    private async Task<string?> CurrentUserIdAsync()
    {
      var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
      if (!string.IsNullOrWhiteSpace(id)) return id;
      var email = User.FindFirstValue(ClaimTypes.Email);
      return string.IsNullOrWhiteSpace(email) ? null : (await _userManager.FindByEmailAsync(email))?.Id;
    }
  }
}

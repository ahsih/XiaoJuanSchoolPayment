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
      // Salary payouts are private (user decision 2026-12-02): only the owner sees them here; everyone sees their own pay on 工资单.
      if (!User.IsInRole("Admin")) query = query.Where(x => x.EntryType != "顾问工资付款");
      if (!SeesAll())
      {
        var userId = await CurrentUserIdAsync() ?? "";
        var visible = _context.StudentApplications.Where(StudentOwnership.VisibleTo(userId));
        var visibleOnline = _context.OnlineOrders.Where(StudentOwnership.OnlineVisibleTo(userId));
        query = query.Where(x => visible.Any(application => application.Id == x.StudentApplicationId)
          || visibleOnline.Any(order => order.Id == x.OnlineOrderId));
        // A 助理顾问 sees only the students' own money (user decision 2026-12-01): 学校付款 and every other type would reveal
        // the agency price or company costs.
        var me = await _userManager.FindByIdAsync(userId);
        if (me == null || me.IsAssistantConsultant)
        {
          query = query.Where(x => x.EntryType == "学生收款" || x.EntryType == "学生退款");
        }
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
          IsEstimate = x.IsEstimate,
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
      // Imported payments without a date sit on a placeholder date, so they are left out until their date is filled in.
      var firstPayments = await _context.StudentPayments.AsNoTracking()
        .Where(x => x.ReviewStatus == "Confirmed" && !_context.LedgerEntries.Any(l => l.StudentPaymentId == x.Id && l.Note != null
          && l.Note.StartsWith(Services.Finance.SpreadsheetImport.DateMissing)))
        .GroupBy(x => x.StudentApplicationId)
        .Select(g => new { ApplicationId = g.Key, First = g.Min(x => x.PaidAt) })
        .ToListAsync(cancellationToken);
      var dealIds = firstPayments.Where(x => x.First >= from && x.First < to).Select(x => x.ApplicationId).ToList();
      var deals = await MeasureAsync(_context.StudentApplications.Where(x => dealIds.Contains(x.Id)), cancellationToken);
      // 本月入学 (finance practice): orders whose course starts this month, reported beside the deals.
      var entries = await MeasureAsync(_context.StudentApplications.Where(x => x.StartDate >= from && x.StartDate < to), cancellationToken);

      return Ok(new PerformanceBoardDTO
      {
        Month = from.ToString("yyyy-MM"),
        Consultants = await RankAsync(ByConsultant(deals)),
        Assistants = await RankAsync(ByAssistant(deals)),
        EntryConsultants = await RankAsync(ByConsultant(entries)),
        EntryAssistants = await RankAsync(ByAssistant(entries)),
      });
    }

    private async Task<List<(string? ConsultantUserId, string? AssistantUserId, int People, int Weeks)>> MeasureAsync(
      IQueryable<StudentApplication> orders, CancellationToken cancellationToken)
    {
      var rows = await orders.AsNoTracking().Where(x => x.Status != "已取消")
        .Select(x => new { x.ConsultantUserId, x.AssistantUserId, x.CoursePlansJson })
        .ToListAsync(cancellationToken);
      return rows.Select(x =>
      {
        var plans = Plans(x.CoursePlansJson);
        var people = Math.Max(1, plans.Select(plan => plan.ParticipantKey).Distinct().Count());
        return (x.ConsultantUserId, x.AssistantUserId, people, plans.Sum(plan => plan.Weeks ?? 0));
      }).ToList();
    }

    private static IEnumerable<(string? UserId, int Deals, int People, int Weeks)> ByConsultant(
      IEnumerable<(string? ConsultantUserId, string? AssistantUserId, int People, int Weeks)> rows) =>
      rows.GroupBy(x => x.ConsultantUserId).Select(g => (g.Key, g.Count(), g.Sum(x => x.People), g.Sum(x => x.Weeks)));

    private static IEnumerable<(string? UserId, int Deals, int People, int Weeks)> ByAssistant(
      IEnumerable<(string? ConsultantUserId, string? AssistantUserId, int People, int Weeks)> rows) =>
      rows.Where(x => x.AssistantUserId != null).GroupBy(x => x.AssistantUserId).Select(g => (g.Key, g.Count(), g.Sum(x => x.People), g.Sum(x => x.Weeks)));

    private async Task<IList<PerformanceRowDTO>> RankAsync(IEnumerable<(string? UserId, int Deals, int People, int Weeks)> groups)
    {
      var rows = new List<PerformanceRowDTO>();
      foreach (var group in groups)
      {
        var user = group.UserId == null ? null : await _userManager.FindByIdAsync(group.UserId);
        var name = user == null ? (group.UserId == null ? "未关联顾问" : "已删除账号") : $"{user.FirstName} {user.LastName}".Trim();
        rows.Add(new PerformanceRowDTO { UserId = group.UserId, Name = string.IsNullOrWhiteSpace(name) ? user!.Email ?? "员工" : name, Deals = group.Deals, People = group.People, Weeks = group.Weeks });
      }
      // Ranked by weeks first, then people (the finance spreadsheet's order).
      var ordered = rows.OrderByDescending(x => x.Weeks).ThenByDescending(x => x.People).ToList();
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

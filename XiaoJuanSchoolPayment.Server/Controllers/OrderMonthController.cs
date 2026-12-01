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
using XiaoJuanSchoolPayment.Server.Interface;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Finance;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// 订单按月查看 (user decision 2026-12-01): which visible offline orders were 本月报名, 本月入学, 本月已收款, 本月代收款, 本月改期 and
  /// 本月取消, with counts, people, weeks and CNY sums. 本月报名 is the month of the first confirmed student payment, the same rule as the
  /// performance board. Rows still marked 【日期待补】 count in no month. Also returns every order that was ever rescheduled (改期过).
  /// </summary>
  [ApiController]
  [Route("student-applications/monthly")]
  [Authorize(Roles = "Admin,Manager,Staff")]
  public class OrderMonthController : ControllerBase
  {
    private const string ChangeLogStartField = "入学日期";
    private readonly AppDbContext _context;
    private readonly IStaffPermissionService _permissions;
    private readonly UserManager<SchoolUser> _userManager;

    public OrderMonthController(AppDbContext context, IStaffPermissionService permissions, UserManager<SchoolUser> userManager)
    {
      _context = context;
      _permissions = permissions;
      _userManager = userManager;
    }

    [HttpGet]
    public async Task<ActionResult<OrderMonthSummaryDTO>> Get([FromQuery] string? month, CancellationToken cancellationToken)
    {
      if (!DateTime.TryParseExact(month, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var from))
      {
        return BadRequest("月份格式应为 2026-12。");
      }
      var to = from.AddMonths(1);

      // The same visibility as the order list: school permission, and a 顾问 sees only the orders they are linked to.
      var allowedSchoolIds = await _permissions.GetSchoolIdsAsync(User, StaffPermissionScopes.Students, cancellationToken);
      var visible = _context.StudentApplications.AsNoTracking().Where(x => allowedSchoolIds.Contains(x.SchoolId));
      if (!User.IsInRole("Admin") && !User.IsInRole("Manager"))
      {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
          ?? (User.FindFirstValue(ClaimTypes.Email) is string email ? (await _userManager.FindByEmailAsync(email))?.Id : null);
        if (string.IsNullOrWhiteSpace(userId)) return Forbid();
        visible = visible.Where(StudentOwnership.VisibleTo(userId));
      }
      var orders = await visible.Select(x => new { x.Id, x.Status, x.StartDate, x.CancelledAt, x.CoursePlansJson }).ToListAsync(cancellationToken);
      var byId = orders.ToDictionary(x => x.Id);
      var ids = byId.Keys.ToList();

      var undatedPayments = _context.LedgerEntries.Where(l => l.StudentPaymentId != null && l.Note != null && l.Note.StartsWith(SpreadsheetImport.DateMissing))
        .Select(l => l.StudentPaymentId);
      var payments = await _context.StudentPayments.AsNoTracking()
        .Where(p => ids.Contains(p.StudentApplicationId) && p.ReviewStatus == "Confirmed" && !undatedPayments.Contains(p.Id))
        .Select(p => new { p.Id, p.StudentApplicationId, p.PaidAt, p.Amount, p.CurrencyCode })
        .ToListAsync(cancellationToken);
      var paidIds = payments.Select(p => p.Id).ToList();
      var ledgerCny = await _context.LedgerEntries.AsNoTracking().Where(l => l.StudentPaymentId != null && paidIds.Contains(l.StudentPaymentId.Value))
        .Select(l => new { Id = l.StudentPaymentId!.Value, l.CnyAmount }).ToListAsync(cancellationToken);
      var cnyByPayment = ledgerCny.GroupBy(x => x.Id).ToDictionary(g => g.Key, g => g.First().CnyAmount);

      var collected = await _context.LedgerEntries.AsNoTracking()
        .Where(l => l.EntryType == "学校代收学生款" && l.StudentApplicationId != null && ids.Contains(l.StudentApplicationId.Value)
          && l.Date >= from && l.Date < to && (l.Note == null || !l.Note.StartsWith(SpreadsheetImport.DateMissing)))
        .Select(l => new { Id = l.StudentApplicationId!.Value, l.CnyAmount }).ToListAsync(cancellationToken);

      var dateChanges = await _context.ChangeLogEntries.AsNoTracking()
        .Where(c => c.Field == ChangeLogStartField && c.StudentApplicationId != null && ids.Contains(c.StudentApplicationId.Value)
          && c.OldValue != null && c.OldValue != "" && c.OldValue != c.NewValue)
        .Select(c => new { Id = c.StudentApplicationId!.Value, c.ChangedAt }).ToListAsync(cancellationToken);

      var deals = payments.GroupBy(p => p.StudentApplicationId).Where(g => g.Min(p => p.PaidAt) >= from && g.Min(p => p.PaidAt) < to)
        .Select(g => g.Key).Where(id => byId[id].Status != "已取消");
      var paidThisMonth = payments.Where(p => p.PaidAt >= from && p.PaidAt < to).ToList();
      decimal? Cny(Guid paymentId, decimal amount, string currency) =>
        cnyByPayment.TryGetValue(paymentId, out var cny) ? cny : currency == "CNY" ? amount : null;

      OrderMonthCategoryDTO Category(string key, string label, IEnumerable<Guid> orderIds, decimal? amount = null, int? items = null, int missingCny = 0)
      {
        var list = orderIds.Distinct().ToList();
        var measured = list.Select(id => Measure(byId[id].CoursePlansJson)).ToList();
        return new OrderMonthCategoryDTO
        {
          Key = key, Label = label, OrderIds = list, Orders = list.Count, People = measured.Sum(x => x.People), Weeks = measured.Sum(x => x.Weeks),
          CnyAmount = amount, Items = items, MissingCnyItems = missingCny,
        };
      }

      var paidCny = paidThisMonth.Select(p => Cny(p.Id, p.Amount, p.CurrencyCode)).ToList();
      return Ok(new OrderMonthSummaryDTO
      {
        Month = from.ToString("yyyy-MM"),
        Categories = new()
        {
          Category("registered", "本月报名", deals),
          Category("entered", "本月入学", orders.Where(x => x.Status != "已取消" && x.StartDate >= from && x.StartDate < to).Select(x => x.Id)),
          Category("paid", "本月已收款", paidThisMonth.Select(p => p.StudentApplicationId),
            paidCny.Where(x => x != null).Sum(x => x!.Value), paidThisMonth.Count, paidCny.Count(x => x == null)),
          Category("collected", "本月代收款", collected.Select(x => x.Id), collected.Sum(x => x.CnyAmount), collected.Count),
          Category("rescheduled", "本月改期", dateChanges.Where(c => c.ChangedAt >= from && c.ChangedAt < to).Select(c => c.Id)),
          Category("cancelled", "本月取消", orders.Where(x => x.Status == "已取消" && x.CancelledAt >= from && x.CancelledAt < to).Select(x => x.Id)),
        },
        RescheduledOrderIds = dateChanges.Select(c => c.Id).Distinct().ToList(),
      });
    }

    private static (int People, int Weeks) Measure(string? coursePlansJson)
    {
      List<StudentApplicationPlanDTO> plans;
      try
      {
        plans = string.IsNullOrWhiteSpace(coursePlansJson) ? new()
          : JsonSerializer.Deserialize<List<StudentApplicationPlanDTO>>(coursePlansJson, new JsonSerializerOptions(JsonSerializerDefaults.Web)) ?? new();
      }
      catch (JsonException)
      {
        plans = new();
      }
      return (Math.Max(1, plans.Select(plan => plan.ParticipantKey).Distinct().Count()), plans.Sum(plan => plan.Weeks ?? 0));
    }
  }

  public class OrderMonthSummaryDTO
  {
    public required string Month { get; set; }
    public List<OrderMonthCategoryDTO> Categories { get; set; } = new();
    /// <summary>Every visible order whose start date was ever moved (改期过), for the tag in the list.</summary>
    public List<Guid> RescheduledOrderIds { get; set; } = new();
  }

  public class OrderMonthCategoryDTO
  {
    public required string Key { get; set; }
    public required string Label { get; set; }
    public List<Guid> OrderIds { get; set; } = new();
    public int Orders { get; set; }
    public int People { get; set; }
    public int Weeks { get; set; }
    /// <summary>本月已收款 / 本月代收款 only: the CNY sum and the number of payments or ledger rows.</summary>
    public decimal? CnyAmount { get; set; }
    public int? Items { get; set; }
    /// <summary>本月已收款: payments in another currency without a CNY ledger row, left out of the sum.</summary>
    public int MissingCnyItems { get; set; }
  }
}

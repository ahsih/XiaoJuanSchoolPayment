using System.Globalization;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Finance;
using XiaoJuanSchoolPayment.Server.Services.Notifications;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Finance phase 3: balances (BAL), company expenses, school bills, the anomaly to-do list (异常待办) and the monthly overview
  /// (财务总览: operating profit by the month an order belongs to, cash flow by the day money moved). 管理 sees and edits all; a 顾问
  /// sees only the anomalies of their own orders that they can fix.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("finance")]
  public class FinanceOpsController : ControllerBase
  {
    private static readonly string[] BalanceKinds = { "学校可抵扣余额", "在校佣金", "待结算佣金", "个人代付余额", "员工借款" };
    private static readonly string[] ExpenseCategories = { "房租", "工资社保", "软件订阅", "广告推广", "办公", "差旅", "教师工资", "退款损失", "其他" };
    private static readonly string[] OutTypes = { "学校付款", "学生退款", "顾问工资付款", "公司支出", AgentMoney.PaymentEntryType, OnlineOrdersController.PartnerEntryType };
    /// <summary>About one US dollar in each currency, for the school bill check (finance requirement: difference over USD 1).</summary>
    private static readonly Dictionary<string, decimal> OneDollar = new(StringComparer.OrdinalIgnoreCase)
    {
      ["USD"] = 1, ["EUR"] = 1, ["GBP"] = 1, ["SGD"] = 1.4m, ["MYR"] = 4.5m, ["CNY"] = 7.2m, ["PHP"] = 58m,
    };

    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly EmployeeNotifier _notifier;

    public FinanceOpsController(AppDbContext context, UserManager<SchoolUser> userManager, EmployeeNotifier notifier)
    {
      _context = context;
      _userManager = userManager;
      _notifier = notifier;
    }

    // ----- balances -----

    [Authorize(Roles = "Admin,Manager")]
    [HttpGet("balances")]
    public async Task<ActionResult<IList<FinanceBalanceDTO>>> GetBalances(CancellationToken cancellationToken)
    {
      var balances = await _context.FinanceBalances.AsNoTracking().Include(x => x.Uses).OrderByDescending(x => x.Date).ToListAsync(cancellationToken);
      var orderIds = balances.SelectMany(x => x.Uses.Select(u => u.StudentApplicationId).Append(x.StudentApplicationId)).Where(x => x != null).Select(x => x!.Value).Distinct().ToList();
      var orders = await _context.StudentApplications.AsNoTracking().Where(x => orderIds.Contains(x.Id))
        .Select(x => new { x.Id, x.OrderNumber, x.StudentFirstName, x.StudentLastName, x.SchoolId }).ToDictionaryAsync(x => x.Id, cancellationToken);
      var numbers = orders.ToDictionary(x => x.Key, x => x.Value.OrderNumber ?? x.Value.StudentFirstName ?? "");
      return Ok(balances.Select(x => new FinanceBalanceDTO
      {
        Id = x.Id, Number = x.Number, Kind = x.Kind, Holder = x.Holder, StudentApplicationId = x.StudentApplicationId,
        OrderNumber = x.StudentApplicationId is Guid id ? numbers.GetValueOrDefault(id) : null, CurrencyCode = x.CurrencyCode,
        StudentName = x.StudentApplicationId is Guid sid && orders.TryGetValue(sid, out var order) ? $"{order.StudentFirstName} {order.StudentLastName}".Trim() : null,
        SchoolId = x.StudentApplicationId is Guid schoolOrderId && orders.TryGetValue(schoolOrderId, out var schoolOrder) ? schoolOrder.SchoolId : null,
        CnyValue = x.CnyValue,
        OriginalAmount = x.OriginalAmount, Used = x.Uses.Sum(u => u.Amount), Remaining = x.OriginalAmount - x.Uses.Sum(u => u.Amount),
        Date = x.Date, Closed = x.Closed, Note = x.Note, CreatedByName = x.CreatedByName,
        Uses = x.Uses.OrderBy(u => u.Date).Select(u => new FinanceBalanceUseDTO
        {
          Id = u.Id, Date = u.Date, Amount = u.Amount, StudentApplicationId = u.StudentApplicationId,
          OrderNumber = u.StudentApplicationId is Guid uid ? numbers.GetValueOrDefault(uid) : null, SchoolPaymentId = u.SchoolPaymentId, Note = u.Note,
        }).ToList(),
      }).ToList());
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("balances")]
    public async Task<IActionResult> AddBalance([FromBody] SaveFinanceBalanceDTO request, CancellationToken cancellationToken)
    {
      if (!BalanceKinds.Contains(request.Kind)) return BadRequest("余额类型无效。");
      var holder = Clean(request.Holder);
      if (holder == null) return BadRequest("请填写持有方（学校或个人）。");
      if (request.OriginalAmount <= 0) return BadRequest("金额必须大于 0。");
      if (request.Date == default) return BadRequest("请选择日期。");
      var currency = (request.CurrencyCode ?? "").Trim().ToUpperInvariant();
      if (!OneDollar.ContainsKey(currency)) return BadRequest("币种无效。");
      if (request.StudentApplicationId is Guid orderId && !await _context.StudentApplications.AnyAsync(x => x.Id == orderId, cancellationToken)) return BadRequest("找不到关联订单。");
      var balance = new FinanceBalance
      {
        Id = Guid.NewGuid(), Number = await OrderNumbers.NextAsync(_context.FinanceBalances.Select(x => (string?)x.Number), "BAL-", 4, cancellationToken),
        Kind = request.Kind, Holder = holder, StudentApplicationId = request.StudentApplicationId, CurrencyCode = currency,
        OriginalAmount = decimal.Round(request.OriginalAmount, 2), Date = request.Date.Date, Note = Clean(request.Note),
        CreatedByName = await CurrentUserNameAsync(), CreatedAt = DateTime.UtcNow,
      };
      _context.FinanceBalances.Add(balance);
      new ChangeLog(_context, User).Field("FinanceBalance", balance.Id.ToString(), request.StudentApplicationId, "新增余额", null,
        $"{balance.Number} {balance.Kind} · {balance.Holder} · {ChangeLog.Money(balance.OriginalAmount, currency)}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new { balance.Id, balance.Number });
    }

    /// <summary>A use that is not a school payment (an employee loan paid back, a commission settled), or a correction.</summary>
    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("balances/{id:guid}/uses")]
    public async Task<IActionResult> AddBalanceUse(Guid id, [FromBody] SaveFinanceBalanceUseDTO request, CancellationToken cancellationToken)
    {
      var balance = await _context.FinanceBalances.Include(x => x.Uses).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (balance == null) return NotFound();
      if (balance.Closed) return BadRequest("这笔余额已关闭。");
      if (request.Amount <= 0) return BadRequest("金额必须大于 0。");
      var remaining = balance.OriginalAmount - balance.Uses.Sum(x => x.Amount);
      if (request.Amount > remaining) return BadRequest($"余额只剩 {ChangeLog.Money(remaining, balance.CurrencyCode)}。");
      if (Clean(request.Note) == null) return BadRequest("请写明用途。");
      _context.FinanceBalanceUses.Add(new FinanceBalanceUse
      {
        Id = Guid.NewGuid(), FinanceBalanceId = id, Date = request.Date == default ? DateTime.UtcNow.AddHours(8).Date : request.Date.Date,
        Amount = decimal.Round(request.Amount, 2), StudentApplicationId = request.StudentApplicationId, Note = Clean(request.Note),
        CreatedByName = await CurrentUserNameAsync(), CreatedAt = DateTime.UtcNow,
      });
      new ChangeLog(_context, User) { Reason = Clean(request.Note) }.Field("FinanceBalance", id.ToString(), request.StudentApplicationId, "使用余额",
        null, $"{balance.Number} 使用 {ChangeLog.Money(request.Amount, balance.CurrencyCode)}");
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPut("balances/{id:guid}/closed")]
    public async Task<IActionResult> CloseBalance(Guid id, [FromBody] bool closed, CancellationToken cancellationToken)
    {
      var balance = await _context.FinanceBalances.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (balance == null) return NotFound();
      new ChangeLog(_context, User).Field("FinanceBalance", id.ToString(), balance.StudentApplicationId, "余额状态", balance.Closed ? "已关闭" : "使用中", closed ? "已关闭" : "使用中");
      balance.Closed = closed;
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    private static List<StudentFeeItemDTO> DeserializeFees(string? json)
    {
      if (string.IsNullOrWhiteSpace(json)) return new List<StudentFeeItemDTO>();
      try
      {
        return System.Text.Json.JsonSerializer.Deserialize<List<StudentFeeItemDTO>>(json, new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true })
          ?? new List<StudentFeeItemDTO>();
      }
      catch (System.Text.Json.JsonException)
      {
        return new List<StudentFeeItemDTO>();
      }
    }

    // ----- expenses -----

    [Authorize(Roles = "Admin,Manager")]
    [HttpGet("expenses")]
    public async Task<ActionResult<IList<CompanyExpense>>> GetExpenses([FromQuery] string? month, CancellationToken cancellationToken)
    {
      if (!TryMonth(month, out var target, out var from)) return BadRequest("月份格式应为 2026-12。");
      var to = from.AddMonths(1);
      return Ok(await _context.CompanyExpenses.AsNoTracking()
        .Where(x => x.ProfitMonth == target || (x.Date >= from && x.Date < to) || !x.Paid)
        .OrderByDescending(x => x.Date).ToListAsync(cancellationToken));
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("expenses")]
    public async Task<IActionResult> AddExpense([FromBody] SaveCompanyExpenseDTO request, CancellationToken cancellationToken)
    {
      if (!ExpenseCategories.Contains(request.Category)) return BadRequest("支出分类无效。");
      if (request.Amount <= 0) return BadRequest("金额必须大于 0。");
      if (request.Date == default) return BadRequest("请选择日期。");
      var currency = (request.CurrencyCode ?? "CNY").Trim().ToUpperInvariant();
      if (!OneDollar.ContainsKey(currency)) return BadRequest("币种无效。");
      var cny = currency == "CNY" ? request.Amount : request.CnyAmount;
      if (cny is not > 0) return BadRequest("外币支出请填写折合人民币。");
      if (!TryMonth(request.ProfitMonth, out var profitMonth, out _)) return BadRequest("利润归属月份格式应为 2026-12。");
      var expense = new CompanyExpense
      {
        Id = Guid.NewGuid(), Date = request.Date.Date, Category = request.Category, Amount = decimal.Round(request.Amount, 2), CurrencyCode = currency,
        CnyAmount = decimal.Round(cny.Value, 2), Account = Clean(request.Account), Payee = Clean(request.Payee), CountsInProfit = request.CountsInProfit,
        ProfitMonth = profitMonth, Note = Clean(request.Note), CreatedByName = await CurrentUserNameAsync(), CreatedAt = DateTime.UtcNow,
      };
      _context.CompanyExpenses.Add(expense);
      if (request.Paid) await MarkPaidAsync(expense, request.PaidDate ?? request.Date, cancellationToken);
      new ChangeLog(_context, User).Field("CompanyExpense", expense.Id.ToString(), null, "登记公司支出", null,
        $"{expense.Category} {ChangeLog.Money(expense.Amount, currency)} · {expense.Payee} · {(expense.Paid ? "已付" : "待付")}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new { expense.Id });
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("expenses/{id:guid}/paid")]
    public async Task<IActionResult> PayExpense(Guid id, [FromBody] PayExpenseDTO request, CancellationToken cancellationToken)
    {
      var expense = await _context.CompanyExpenses.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (expense == null) return NotFound();
      if (expense.Paid) return BadRequest("这笔支出已经记为已付。");
      if (Clean(request.Account) != null) expense.Account = Clean(request.Account);
      await MarkPaidAsync(expense, request.PaidDate ?? DateTime.UtcNow.AddHours(8).Date, cancellationToken);
      new ChangeLog(_context, User).Field("CompanyExpense", id.ToString(), null, "支出状态", "待付", $"已付 {ChangeLog.Date(expense.PaidDate)}");
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpDelete("expenses/{id:guid}")]
    public async Task<IActionResult> DeleteExpense(Guid id, CancellationToken cancellationToken)
    {
      var expense = await _context.CompanyExpenses.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (expense == null) return NotFound();
      if (expense.Paid) return BadRequest("已付的支出不能删除，请登记一笔调整。");
      new ChangeLog(_context, User).Field("CompanyExpense", id.ToString(), null, "删除公司支出", $"{expense.Category} {ChangeLog.Money(expense.Amount, expense.CurrencyCode)}", null);
      _context.CompanyExpenses.Remove(expense);
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    private async Task MarkPaidAsync(CompanyExpense expense, DateTime paidDate, CancellationToken cancellationToken)
    {
      expense.Paid = true;
      expense.PaidDate = paidDate.Date;
      var ledger = new LedgerEntry
      {
        Id = Guid.NewGuid(),
        Number = await OrderNumbers.NextAsync(_context.LedgerEntries.Select(x => (string?)x.Number), OrderNumbers.LedgerPrefix, 5, cancellationToken),
        Date = paidDate.Date, BusinessType = "公司", EntryType = "公司支出", Stage = expense.Category, Amount = expense.Amount,
        CurrencyCode = expense.CurrencyCode, CnyAmount = expense.CnyAmount, Rate = expense.Amount == 0 ? 1 : Math.Round(expense.CnyAmount / expense.Amount, 6),
        Account = expense.Account, Counterparty = expense.Payee, Note = expense.Note, CreatedByUserId = await CurrentUserIdAsync(),
        CreatedByName = await CurrentUserNameAsync(), CreatedAt = DateTime.UtcNow,
      };
      _context.LedgerEntries.Add(ledger);
      expense.LedgerEntryId = ledger.Id;
    }

    // ----- school bill -----

    /// <summary>Records what the school's own bill says we owe it (学校账单), compared with what was paid in the anomaly list.</summary>
    [Authorize(Roles = "Admin,Manager")]
    [HttpPut("school-bill/{applicationId:guid}")]
    public async Task<IActionResult> SetSchoolBill(Guid applicationId, [FromBody] SchoolBillDTO request, CancellationToken cancellationToken)
    {
      var order = await _context.StudentApplications.FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (order == null) return NotFound();
      var currency = request.Amount == null ? null : (request.CurrencyCode ?? "").Trim().ToUpperInvariant();
      if (currency != null && !OneDollar.ContainsKey(currency)) return BadRequest("币种无效。");
      if (request.Amount is <= 0) return BadRequest("金额必须大于 0。");
      var before = order.SchoolInvoiceAmount == null ? null : ChangeLog.Money(order.SchoolInvoiceAmount.Value, order.SchoolInvoiceCurrency ?? "USD");
      order.SchoolInvoiceAmount = request.Amount == null ? null : decimal.Round(request.Amount.Value, 2);
      order.SchoolInvoiceCurrency = currency;
      new ChangeLog(_context, User).Field("StudentApplication", order.Id.ToString(), order.Id, "学校账单应付", before,
        order.SchoolInvoiceAmount == null ? null : ChangeLog.Money(order.SchoolInvoiceAmount.Value, currency!));
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpGet("school-bill/{applicationId:guid}")]
    public async Task<ActionResult<SchoolBillDTO>> GetSchoolBill(Guid applicationId, CancellationToken cancellationToken)
    {
      var order = await _context.StudentApplications.AsNoTracking().FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (order == null) return NotFound();
      return Ok(new SchoolBillDTO { Amount = order.SchoolInvoiceAmount, CurrencyCode = order.SchoolInvoiceCurrency });
    }

    // ----- anomalies -----

    [HttpGet("anomalies")]
    public async Task<ActionResult<IList<AnomalyDTO>>> GetAnomalies(CancellationToken cancellationToken)
    {
      var seesAll = SeesAll();
      var userId = await CurrentUserIdAsync() ?? "";
      var list = new List<AnomalyDTO>();
      var today = DateTime.UtcNow.AddHours(8).Date;
      var rules = new RuleBook(await _context.FinanceRules.AsNoTracking().ToListAsync(cancellationToken));
      // Owner decision 2026-12-05: a problem matters when it touches pay from the payroll start (2026-11) on or the books of those
      // months, or a student who has not started; the rest is history, kept for lookup.
      var cutoff = DateTime.ParseExact(rules.StartMonth(today), "yyyy-MM", CultureInfo.InvariantCulture);
      var people = (await _context.Users.AsNoTracking().Select(x => new { x.Id, x.FirstName, x.LastName, x.Email }).ToListAsync(cancellationToken))
        .ToDictionary(x => x.Id, x => string.IsNullOrWhiteSpace($"{x.FirstName} {x.LastName}".Trim()) ? (x.Email ?? "员工") : $"{x.FirstName} {x.LastName}".Trim());
      string? Person(string? id) => id == null ? null : people.GetValueOrDefault(id);
      // Money that moved from the cutoff on, by order (rows whose date the import could not read sit on a placeholder date: left out).
      var moneyDates = (await _context.LedgerEntries.AsNoTracking()
          .Where(x => x.Date >= cutoff && (x.StudentApplicationId != null || x.OnlineOrderId != null) && (x.Note == null || !x.Note.StartsWith(SpreadsheetImport.DateMissing)))
          .Select(x => new { Id = x.StudentApplicationId ?? x.OnlineOrderId, x.Date }).ToListAsync(cancellationToken))
        .GroupBy(x => x.Id!.Value).ToDictionary(g => g.Key, g => g.Select(x => x.Date).ToList());
      List<DateTime> MoneyOf(Guid id, IEnumerable<DateTime>? pending = null) =>
        (moneyDates.GetValueOrDefault(id) ?? new List<DateTime>()).Concat(pending ?? Enumerable.Empty<DateTime>()).ToList();
      string? OfflineImpact(StudentApplication order, IEnumerable<DateTime>? pending = null) =>
        AnomalyTriage.OfflineImpact(order, cutoff, today, MoneyOf(order.Id, pending));

      void Add(string type, StudentApplication? order, OnlineOrder? onlineOrder, Guid? id, string? number, string? student, string message,
        bool managerOnly = false, string? impact = null)
      {
        if (managerOnly && !seesAll) return;
        var online = onlineOrder != null;
        var (group, handler, action, fix) = AnomalyTriage.ForNative(type, online);
        list.Add(new AnomalyDTO
        {
          Type = type, Group = group, OrderId = id, OrderNumber = number, StudentName = student, Message = message, Online = online,
          Handler = handler, Action = action, Impact = impact, ConsultantName = Person(order?.ConsultantUserId ?? onlineOrder?.ConsultantUserId),
          Fixes = fix == null || id == null && !fix.Target.StartsWith('/') ? new() : new() { fix },
        });
      }

      IQueryable<StudentApplication> offline = _context.StudentApplications.AsNoTracking();
      if (!seesAll) offline = offline.Where(StudentOwnership.VisibleTo(userId));
      var orders = await offline.Include(x => x.Payments).AsSplitQuery().Where(x => x.Status != "已取消").ToListAsync(cancellationToken);
      // Orders from the spreadsheet import share its run time as CreatedAt (the import's ledger rows carry the same time). For them
      // only problems that can cost the company money are listed; orders created by hand still list every gap to fill in (user
      // decision 2026-12-04).
      var importRuns = (await _context.LedgerEntries.AsNoTracking().Where(x => x.CreatedByName == SpreadsheetImport.Importer)
        .Select(x => x.CreatedAt).Distinct().ToListAsync(cancellationToken)).ToHashSet();
      var ledgered = (await _context.LedgerEntries.AsNoTracking().Where(x => x.StudentPaymentId != null).Select(x => x.StudentPaymentId!.Value).ToListAsync(cancellationToken)).ToHashSet();
      var schoolPayments = (await _context.SchoolPayments.AsNoTracking().ToListAsync(cancellationToken)).GroupBy(x => x.StudentApplicationId).ToDictionary(g => g.Key, g => g.ToList());
      var refundedByPayment = (await _context.StudentRefunds.AsNoTracking().Where(x => x.Status == "Confirmed")
        .Select(x => new { x.StudentPaymentId, x.Amount }).ToListAsync(cancellationToken))
        .GroupBy(x => x.StudentPaymentId).ToDictionary(g => g.Key, g => g.Sum(x => x.Amount));
      // The same screenshot on two receipts that are not parts of one transfer (user decision 2026-12-03).
      var duplicateShas = (await _context.StudentPayments.AsNoTracking()
          .Where(x => x.FileSha256 != null && x.ReviewStatus != "Returned")
          .Select(x => new { x.FileSha256, x.PaymentGroupId, x.Id }).ToListAsync(cancellationToken))
        .GroupBy(x => x.FileSha256!).Where(g => g.Select(x => x.PaymentGroupId ?? x.Id).Distinct().Count() > 1)
        .Select(g => g.Key).ToHashSet();

      foreach (var order in orders)
      {
        var name = $"{order.StudentFirstName} {order.StudentLastName}".Trim();
        var confirmed = order.Payments.Where(x => x.ReviewStatus == "Confirmed").ToList();
        var paid = schoolPayments.GetValueOrDefault(order.Id) ?? new List<SchoolPayment>();
        var pending = order.Payments.Where(x => x.ReviewStatus == "PendingReview").Select(x => x.PaidAt).ToList();
        var impact = OfflineImpact(order, pending) ?? "钱还没结清";
        void AddOffline(string type, string message, bool managerOnly = false, string? why = null) =>
          Add(type, order, null, order.Id, order.OrderNumber, name, message, managerOnly, why ?? impact);
        if (pending.Count > 0) AddOffline("待确认收款", "有顾问提交的收款等待确认到账", managerOnly: true);
        // A student who has started is done (user decision 2026-12-03): no anomalies, only the 推荐费 still to pay.
        var started = StudentApplicationsController.HasStarted(order);
        if (confirmed.Count == 0 || started)
        {
          if (started && order.ReferralFee > 0 && !order.ReferralFeePaid && order.StartDate is DateTime begun && today >= new DateTime(begun.Year, begun.Month, 1).AddMonths(2))
          {
            AddOffline("推荐费未付", $"推荐人 {order.ReferrerName} ¥{order.ReferralFee:#,0.##}，应在 {new DateTime(begun.Year, begun.Month, 1).AddMonths(1):yyyy-MM} 付", true,
              $"推荐费 ¥{order.ReferralFee:#,0.##} 还没付：付的那个月要记账");
          }
          continue;
        }
        var imported = importRuns.Contains(order.CreatedAt);
        foreach (var payment in order.Payments.Where(x => x.ReviewStatus != "Returned" && x.FileSha256 != null && duplicateShas.Contains(x.FileSha256)))
        {
          AddOffline("疑似重复收款", $"{payment.PaymentType} {ChangeLog.Money(payment.Amount, payment.CurrencyCode)}（{ChangeLog.Date(payment.PaidAt)}）的截图在别的收款里也用过", managerOnly: true);
        }
        foreach (var group in DeserializeFees(order.FeeItemsJson).GroupBy(x => x.CurrencyCode.ToUpperInvariant()))
        {
          var due = group.Sum(x => x.Amount);
          var paidIn = confirmed.Where(x => x.CurrencyCode.Equals(group.Key, StringComparison.OrdinalIgnoreCase))
            .Sum(x => x.Amount - refundedByPayment.GetValueOrDefault(x.Id));
          if (due > 0 && paidIn > due + 0.005m)
          {
            AddOffline("多收待退", $"已收 {ChangeLog.Money(paidIn, group.Key)}，应收 {ChangeLog.Money(due, group.Key)}，多收 {ChangeLog.Money(paidIn - due, group.Key)}，请退款或转到下一笔");
          }
        }
        if (!imported)
        {
          foreach (var payment in confirmed.Where(x => !x.PaidToSchool && string.IsNullOrWhiteSpace(x.ReceivingAccount)))
          {
            AddOffline("收款缺账户", $"{payment.PaymentType} {ChangeLog.Money(payment.Amount, payment.CurrencyCode)}（{ChangeLog.Date(payment.PaidAt)}）没有收款账户");
          }
          foreach (var payment in confirmed.Where(x => !x.CurrencyCode.Equals("CNY", StringComparison.OrdinalIgnoreCase) && !ledgered.Contains(x.Id) && !(x.PaidToSchool && x.CnyAmount != null)))
          {
            AddOffline("外币收款缺人民币", $"{ChangeLog.Money(payment.Amount, payment.CurrencyCode)} 没有实际到账人民币", managerOnly: true);
          }
          foreach (var payment in paid.Where(x => x.CnyActual == null && x.FinanceBalanceId == null))
          {
            AddOffline("学校付款暂估", $"{payment.Stage} {ChangeLog.Money(payment.Amount, payment.CurrencyCode)} 还是暂估 ¥{payment.CnyEstimate:#,0.##}，实际扣款待补", managerOnly: true);
          }
        }
        var schoolFull = CommissionEngine.SchoolPaidInFull(paid) != null;
        if (confirmed.Any(x => x.PaymentType is "尾款" or "学费/住宿费" or "全款") && !schoolFull)
        {
          AddOffline("已收尾款未付学校", $"学生尾款已到账，学校尾款还没登记{(order.StartDate is DateTime s ? $"（{ChangeLog.Date(s)} 入学）" : "")}", managerOnly: true);
        }
        // 学生直付学校 without the school's own price: its 付学校款 and 在校佣金 are recorded by themselves once it is filled in.
        var noNet = confirmed.Where(x => x.PaidToSchool && x.SchoolNetAmount == null).ToList();
        if (noNet.Count > 0)
        {
          AddOffline("直付学校缺中介金额", $"学生直接付给学校 {string.Join("、", noNet.Select(x => ChangeLog.Money(x.Amount, x.CurrencyCode)))}，还没填应付学校的中介金额；填好后自动记付学校款和在校佣金");
        }
        // What we paid the school (by transfer or from money it holds for us) against its bill; only comparable in one currency.
        if (order.SchoolInvoiceAmount is decimal invoice && order.SchoolInvoiceCurrency is string billCurrency && (schoolFull || paid.Count > 0)
          && paid.All(x => x.CurrencyCode.Equals(billCurrency, StringComparison.OrdinalIgnoreCase)))
        {
          var sameCurrency = paid.Sum(x => x.Amount);
          var diff = sameCurrency - invoice;
          if ((schoolFull || diff > 0) && Math.Abs(diff) > OneDollar.GetValueOrDefault(billCurrency, 1))
          {
            AddOffline("学校账单不符", $"学校账单 {ChangeLog.Money(invoice, billCurrency)}，已付 {ChangeLog.Money(sameCurrency, billCurrency)}，差 {ChangeLog.Money(diff, billCurrency)}", managerOnly: true);
          }
        }
        // Due the month after the start month (user decision 2026-12-01); flagged once that month is over.
        if (order.ReferralFee > 0 && !order.ReferralFeePaid && order.StartDate is DateTime start && today >= new DateTime(start.Year, start.Month, 1).AddMonths(2))
        {
          AddOffline("推荐费未付", $"推荐人 {order.ReferrerName} ¥{order.ReferralFee:#,0.##}，应在 {new DateTime(start.Year, start.Month, 1).AddMonths(1):yyyy-MM} 付", managerOnly: true);
        }
      }

      // 待入学 and 保留 students (owner decision 2026-12-05): every gap is listed, imported orders included, because the student may
      // contact us any day. One line per order, with a button for each place the gaps are filled in.
      var upcoming = await offline.Include(x => x.StudentProfile).Include(x => x.Documents).Include(x => x.Submissions).AsSplitQuery()
        .Where(x => x.Status != "已取消" && x.Status != "已完成" && x.Status != "已入学").ToListAsync(cancellationToken);
      foreach (var order in upcoming.Where(x => !StudentApplicationsController.HasStarted(x)).OrderBy(x => x.StartDate ?? DateTime.MaxValue))
      {
        var missing = AnomalyTriage.MissingInfo(order, OrderChecks.Open(order, returning: false));
        if (missing.Count == 0) continue;
        string Fields(IEnumerable<AnomalyTriage.Missing> items) => string.Join("、", items.Select(x => x.Field));
        var fixes = new List<AnomalyFixDTO>();
        var inOrder = missing.Where(x => x.Where is not ("profile" or "files")).ToList();
        if (inOrder.Count > 0) fixes.Add(AnomalyTriage.Edit($"去订单补{Fields(inOrder)}", inOrder[0].Where));
        var inProfile = missing.Where(x => x.Where == "profile").ToList();
        if (inProfile.Count > 0 && order.StudentProfileId is Guid profileId) fixes.Add(new AnomalyFixDTO { Label = $"去学生档案补{Fields(inProfile)}", Target = $"profile:{profileId}" });
        if (missing.Any(x => x.Where == "files")) fixes.Add(AnomalyTriage.Window("去上传护照首页", "files", ""));
        list.Add(new AnomalyDTO
        {
          Type = "资料不全", Group = AnomalyTriage.IncompleteGroup, OrderId = order.Id, OrderNumber = order.OrderNumber,
          StudentName = $"{order.StudentFirstName} {order.StudentLastName}".Trim(), Message = $"缺 {Fields(missing)}",
          Impact = AnomalyTriage.UpcomingImpact(order), Handler = AnomalyTriage.ConsultantHandles, ConsultantName = Person(order.ConsultantUserId),
          Action = "点下面的按钮直接打开要补的地方：订单里的在「编辑订单」补，性别、护照、紧急联系人、出生日期在学生档案补，护照首页在订单「资料」里上传。补齐后这一条自动消失。",
          Fixes = fixes,
        });
      }

      IQueryable<OnlineOrder> online = _context.OnlineOrders.AsNoTracking();
      if (!seesAll) online = online.Where(StudentOwnership.OnlineVisibleTo(userId));
      var onlineOrders = await online.Include(x => x.Payments).Include(x => x.Refunds).Include(x => x.PartnerPayments).Include(x => x.StudentProfile).AsSplitQuery()
        .Where(x => x.Status != "已取消").ToListAsync(cancellationToken);
      var viewerIsAssistant = await MoneyRights.IsAssistantAsync(_context, User, cancellationToken);
      string? OnlineImpactOf(OnlineOrder order) => AnomalyTriage.OnlineImpact(order, AnomalyTriage.FullyPaid(order), cutoff,
        MoneyOf(order.Id, order.Payments.Where(x => x.ReviewStatus == "PendingReview").Select(x => x.PaidAt)));
      foreach (var order in onlineOrders)
      {
        var name = order.StudentProfile == null ? null : StudentProfilesController.DisplayName(order.StudentProfile);
        var impact = OnlineImpactOf(order) ?? "钱还没结清";
        if (order.Payments.Any(x => x.ReviewStatus == "PendingReview")) Add("待确认收款", null, order, order.Id, order.OrderNumber, name, "有线上收款等待确认到账", true, impact);
        if (order.CreatedByName == SpreadsheetImport.Importer) continue;
        var received = order.Payments.Where(x => x.ReviewStatus == "Confirmed" && x.CurrencyCode == "CNY").Sum(x => x.Amount);
        if (received >= order.DealAmount && !order.AccountOpened) Add("线上账号未开通", null, order, order.Id, order.OrderNumber, name, "已收齐，课程账号还没开通", impact: "学生已付清，等着上课");
        if (order.ExpiryDate == null) Add("线上缺有效期", null, order, order.Id, order.OrderNumber, name, "没有填开课日期或有效期", impact: impact);
        // 2026-12-05: money out of online orders, as for offline ones.
        var refunded = order.Refunds.Where(x => x.Status == "Confirmed" && x.CurrencyCode == "CNY").Sum(x => x.Amount);
        var pendingRefund = order.Refunds.Any(x => x.Status == "Pending");
        var over = received - refunded - order.DealAmount;
        if (over > 0.005m && !pendingRefund)
          Add("线上多收待退", null, order, order.Id, order.OrderNumber, name, $"已收 {ChangeLog.Money(received - refunded, "CNY")}，成交价 {ChangeLog.Money(order.DealAmount, "CNY")}，多收 {ChangeLog.Money(over, "CNY")}", impact: impact);
        var fullyPaidOn = AnomalyTriage.FullyPaid(order);
        if (!viewerIsAssistant && order.Partner != "思达启航" && fullyPaidOn != null && fullyPaidOn >= cutoff
          && !order.PartnerPayments.Any(x => x.Status is OnlinePartnerPayment.Paid or OnlinePartnerPayment.Pending))
          Add("线上未付合作方", null, order, order.Id, order.OrderNumber, name, $"{fullyPaidOn:yyyy-MM-dd} 已收齐，还没付 {order.Partner}", impact: "合作方的课费还没付");
      }

      // 待顾问确认 (owner request 2026-12-04): what 老板 or 管理 asked an order's 顾问 to confirm, on every order the employee can see,
      // cancelled ones included, until somebody confirms it with a note. Closed ones stay under history for lookup (2026-12-05).
      var checks = await _context.ImportedIssues.AsNoTracking()
        .Where(x => x.Sheet == StudentApplicationsController.OrderCheckSheet)
        .OrderBy(x => x.ImportedAt).ToListAsync(cancellationToken);
      // Finance-sheet items (问题明细), open and closed.
      var sheetIssues = await _context.ImportedIssues.AsNoTracking().Where(x => x.Sheet != StudentApplicationsController.OrderCheckSheet)
        .OrderBy(x => x.IssueType).ToListAsync(cancellationToken);
      var offlineIds = checks.Concat(sheetIssues).Where(x => x.StudentApplicationId != null).Select(x => x.StudentApplicationId!.Value).Distinct().ToList();
      var onlineIds = checks.Concat(sheetIssues).Where(x => x.OnlineOrderId != null).Select(x => x.OnlineOrderId!.Value).Distinct().ToList();
      var issueOrders = await offline.Include(x => x.Payments).AsSplitQuery().Where(x => offlineIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, cancellationToken);
      var issueOnline = await online.Include(x => x.Payments).Where(x => onlineIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, cancellationToken);
      string NameOf(StudentApplication order) => $"{order.StudentFirstName} {order.StudentLastName}".Trim();
      static string Closed(ImportedIssue issue, string? note) =>
        $"{issue.Status ?? "已处理"}（{issue.ResolvedByName}{(issue.ResolvedAt is DateTime at ? " " + at.AddHours(8).ToString("yyyy-MM-dd") : "")}）{(string.IsNullOrWhiteSpace(note) ? "" : "：" + note)}";

      foreach (var check in checks)
      {
        var item = new AnomalyDTO
        {
          Type = "待顾问确认", Group = "待顾问确认", OrderCheckId = check.Id, StudentName = check.StudentName, Message = $"{check.IssueType}：{check.Suggestion}",
          Handler = AnomalyTriage.ConsultantHandles, Action = AnomalyTriage.ForNative("待顾问确认", false).Action,
        };
        if (check.StudentApplicationId is Guid applicationId)
        {
          if (!issueOrders.TryGetValue(applicationId, out var order)) continue;
          item.OrderId = order.Id;
          item.OrderNumber = order.OrderNumber;
          item.StudentName = NameOf(order);
          item.ConsultantName = Person(order.ConsultantUserId);
          item.Impact = OfflineImpact(order);
          item.Fixes.Add(AnomalyTriage.Edit("去订单修改", ""));
        }
        else if (check.OnlineOrderId is Guid onlineId)
        {
          if (!issueOnline.TryGetValue(onlineId, out var order)) continue;
          item.OrderId = order.Id;
          item.OrderNumber = order.OrderNumber;
          item.Online = true;
          item.ConsultantName = Person(order.ConsultantUserId);
          item.Impact = OnlineImpactOf(order);
          item.Fixes.Add(AnomalyTriage.Online("去订单修改", "consultant"));
        }
        else if (!seesAll && check.AssignedUserId != userId) continue;
        else item.ConsultantName = Person(check.AssignedUserId);
        if (check.Resolved)
        {
          item.History = true;
          item.Outcome = Closed(check, check.Note);
        }
        item.Impact ??= "老板或管理请你确认";
        list.Add(item);
      }

      var balances = await _context.FinanceBalances.AsNoTracking().Include(x => x.Uses).ToListAsync(cancellationToken);
      decimal? BalanceLeft(string number) => balances.FirstOrDefault(x => x.Number == number) is FinanceBalance b
        ? (b.Closed ? 0 : b.OriginalAmount - b.Uses.Sum(u => u.Amount)) : null;
      foreach (var issue in sheetIssues)
      {
        StudentApplication? order = null;
        OnlineOrder? onlineOrder = null;
        if (issue.StudentApplicationId is Guid applicationId && !issueOrders.TryGetValue(applicationId, out order)) continue;
        if (issue.OnlineOrderId is Guid onlineId && !issueOnline.TryGetValue(onlineId, out onlineOrder)) continue;
        var hasOrder = order != null || onlineOrder != null;
        if (!hasOrder && !seesAll) continue;
        var guide = AnomalyTriage.ForSheetIssue(issue, onlineOrder != null, hasOrder);
        var item = new AnomalyDTO
        {
          Type = $"财务总表 · {issue.IssueType}", Group = guide.Group, OrderId = order?.Id ?? onlineOrder?.Id, Online = onlineOrder != null,
          OrderNumber = order?.OrderNumber ?? onlineOrder?.OrderNumber, StudentName = order != null ? NameOf(order) : issue.StudentName,
          ImportedIssueId = issue.Id, Message = issue.IssueType, Detail = AnomalyTriage.SheetText(issue), Handler = guide.Handler, Action = guide.Action,
          ConsultantName = Person(order?.ConsultantUserId ?? onlineOrder?.ConsultantUserId), Fixes = new() { guide.Fix },
        };
        string? impact = null;
        if (issue.Resolved)
        {
          item.Outcome = Closed(issue, issue.ResolutionNote);
        }
        else if (!AffectsCompanyMoney(issue))
        {
          item.Outcome = "不涉及钱款（缺日期、凭证、口径说明之类），不用改";
        }
        else
        {
          impact = order != null ? OfflineImpact(order, order.Payments.Where(x => x.ReviewStatus == "PendingReview").Select(x => x.PaidAt))
            : onlineOrder != null ? OnlineImpactOf(onlineOrder)
            : AnomalyTriage.NoOrderImpact(issue, cutoff, BalanceLeft);
          // The sheet says money is still to be paid: it will move from now on (a referral fee, a refund, a school balance).
          if (AnomalyTriage.SheetSaysUnpaid(issue) && !(issue.IssueType.Contains("工资") && impact == null))
          {
            impact = impact == null ? "财务总表标着这笔钱还没付：付出去那个月要记账" : $"{impact}；财务总表标着钱还没付";
          }
          if (impact == null) item.Outcome = "不用改";
        }
        if (impact != null)
        {
          // 顾问 see what they fix on their own orders; 老板 and 管理 see everything.
          if (!seesAll && guide.Handler != AnomalyTriage.ConsultantHandles) continue;
          item.Impact = impact;
        }
        else
        {
          item.History = true;
          item.Impact = order != null ? AnomalyTriage.OfflineHistoryReason(order, cutoff)
            : onlineOrder != null ? AnomalyTriage.OnlineHistoryReason(AnomalyTriage.FullyPaid(onlineOrder), cutoff)
            : AnomalyTriage.NoOrderHistoryReason(issue, cutoff);
        }
        list.Add(item);
      }

      if (seesAll)
      {
        // Money a school has held for over 90 days without paying a school fee or coming back to us (user request 2026-12-03).
        var heldSince = today.AddDays(-90);
        foreach (var balance in balances.Where(x => !x.Closed && MoneyRequestsController.SchoolHeldKinds.Contains(x.Kind) && x.Date < heldSince
          && x.OriginalAmount - x.Uses.Sum(u => u.Amount) > 0))
        {
          var left = balance.OriginalAmount - balance.Uses.Sum(u => u.Amount);
          Add("在校佣金超90天", null, null, balance.StudentApplicationId, null, null,
            $"{balance.Holder} {balance.Number} 还有 {ChangeLog.Money(left, balance.CurrencyCode)} 放在学校 {(today - balance.Date.Date).Days} 天，没抵扣学校款也没打回",
            impact: "钱还在学校：抵扣或打回那个月要记账");
        }
        var (_, issues) = await CommissionEngine.ComputeAsync(_context, rules, cancellationToken);
        // Only orders still in progress (user decisions 2026-12-03 and 2026-12-04): started and finished students, cancelled orders
        // and the orders from the spreadsheet import, whose commission the spreadsheet settled, are left out; the 工资 page still
        // shows their issues.
        var openOffline = orders.Where(x => !StudentApplicationsController.HasStarted(x) && !importRuns.Contains(x.CreatedAt)).ToDictionary(x => x.Id);
        var openOnline = onlineOrders.Where(x => x.CreatedByName != SpreadsheetImport.Importer).ToDictionary(x => x.Id);
        foreach (var issue in issues.Where(x => x.OrderId is Guid id && (openOffline.ContainsKey(id) || openOnline.ContainsKey(id))))
        {
          var order = openOffline.GetValueOrDefault(issue.OrderId!.Value);
          var onlineOrder = openOnline.GetValueOrDefault(issue.OrderId!.Value);
          Add("提成算不出", order, onlineOrder, issue.OrderId, issue.OrderNumber, order != null ? NameOf(order) : null, issue.Message,
            impact: order != null ? OfflineImpact(order) : OnlineImpactOf(onlineOrder!));
        }
      }
      return Ok(list);
    }

    /// <summary>
    /// Closes a finance-sheet item (2026-12-05): the order's 顾问 after fixing it in the order (老板 and 管理 are told what they wrote), or
    /// 老板 / 管理, who may also file it as history (nothing to change). The note goes to the order's change log.
    /// </summary>
    [HttpPost("imported-issues/{id:guid}/resolve")]
    public async Task<IActionResult> ResolveImportedIssue(Guid id, [FromBody] ResolveIssueDTO? request, CancellationToken cancellationToken)
    {
      var issue = await _context.ImportedIssues.FirstOrDefaultAsync(x => x.Id == id && x.Sheet != StudentApplicationsController.OrderCheckSheet, cancellationToken);
      if (issue == null) return NotFound();
      var seesAll = SeesAll();
      var history = request?.History == true;
      if (history && !seesAll) return Forbid();
      var note = Clean(request?.Note);
      if (note == null && !history) return BadRequest("请写一句处理结果，例如：学校账单已上传，付款已登记。");
      var userId = await CurrentUserIdAsync() ?? "";
      StudentApplication? order = issue.StudentApplicationId is Guid applicationId
        ? await _context.StudentApplications.AsNoTracking().FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken) : null;
      OnlineOrder? onlineOrder = issue.OnlineOrderId is Guid onlineId
        ? await _context.OnlineOrders.AsNoTracking().FirstOrDefaultAsync(x => x.Id == onlineId, cancellationToken) : null;
      if (!seesAll)
      {
        var mine = order != null ? StudentOwnership.CanSee(order.ConsultantUserId, order.AssistantUserId, userId)
          : onlineOrder != null && StudentOwnership.CanSee(onlineOrder.ConsultantUserId, onlineOrder.AssistantUserId, userId);
        if (!mine) return Forbid();
      }
      if (issue.Resolved) return NoContent();
      var who = await CurrentUserNameAsync();
      issue.Resolved = true;
      issue.ResolvedAt = DateTime.UtcNow;
      issue.ResolvedByName = who;
      issue.Status = history ? "历史订单" : "已处理";
      issue.ResolutionNote = note == null ? "学生已结课，不影响 11 月起的工资和做账" : note.Length > 500 ? note[..500] : note;
      new ChangeLog(_context, User).Field("ImportedIssue", id.ToString(), issue.StudentApplicationId, history ? "财务总表问题登记为历史" : "处理财务总表问题",
        $"{issue.IssueType} · {issue.Reference}", issue.ResolutionNote);
      await _context.SaveChangesAsync(cancellationToken);
      if (!seesAll)
      {
        var link = order != null ? AdminLinks.Order(order.Id) : onlineOrder != null ? AdminLinks.OnlineOrder(onlineOrder.Id) : "/admin/anomalies";
        _notifier.Send(Recipients.Publishers, new Notice(NoticeCategory.Order, "order-check-done",
          $"{order?.OrderNumber ?? onlineOrder?.OrderNumber} {issue.StudentName} 的财务问题已处理", $"{issue.IssueType}：{issue.ResolutionNote}（{who}）", link), User);
      }
      return NoContent();
    }

    // Items of the spreadsheet's 问题明细 that can cost the company money (user decision 2026-12-04): money still to collect or pay, a mismatch
    // between amounts, a school's commission, money held at a school, a duplicate or a cancellation. Missing dates, accounts,
    // vouchers, course data, accounting conventions (口径) and items the sheet already marks fixed stay out of 异常待办.
    private static readonly string[] MoneyWords =
    {
      "差异", "差额", "不一致", "不符", "不同", "风险", "待付", "待支付", "未付", "未发", "未支付", "返佣", "佣金", "留佣", "计佣", "余额",
      "退款", "返款", "返利", "违约金", "押金", "推荐费", "重复", "冲回", "作废", "借款", "已取消订单出现", "取消续费", "发放状态",
    };
    private static readonly string[] DetailWords = { "口径", "退款日期", "历史退款", "退款缺日期", "课程节数", "抵扣日期", "来源流水", "重复订单号", "订单号重复", "重复报名表" };
    private static readonly string[] UnpaidStatusWords = { "待付", "未支付", "未发" };
    private static readonly string[] FixedStatuses = { "已修复", "已更正", "已去重", "已重算" };

    private static bool AffectsCompanyMoney(ImportedIssue issue)
    {
      var status = issue.Status?.Trim() ?? "";
      if (status == "已确认" || FixedStatuses.Any(status.StartsWith)) return false;
      if (UnpaidStatusWords.Any(status.Contains)) return true;
      return MoneyWords.Any(issue.IssueType.Contains) && !DetailWords.Any(issue.IssueType.Contains);
    }

    // ----- overview -----

    [Authorize(Roles = "Admin,Manager")]
    [HttpGet("overview")]
    public async Task<ActionResult<FinanceOverviewDTO>> GetOverview([FromQuery] string? month, CancellationToken cancellationToken)
    {
      if (!TryMonth(month, out var target, out var from)) return BadRequest("月份格式应为 2026-12。");
      var to = from.AddMonths(1);
      var result = new FinanceOverviewDTO { Month = target };

      // Cash flow: what actually moved in the month (balance offsets are not cash). Imported rows without a date sit on a
      // placeholder date, so they stay out until their date is filled in.
      var cash = await _context.LedgerEntries.AsNoTracking()
        .Where(x => x.Date >= from && x.Date < to && (x.Note == null || !x.Note.StartsWith(SpreadsheetImport.DateMissing)))
        .GroupBy(x => x.EntryType).Select(g => new { Type = g.Key, Total = g.Sum(x => x.CnyAmount) }).ToListAsync(cancellationToken);
      result.CashIn = cash.Where(x => !OutTypes.Contains(x.Type)).Sum(x => x.Total);
      result.CashOut = cash.Where(x => OutTypes.Contains(x.Type)).Sum(x => x.Total);
      result.CashByType = cash.Select(x => new OverviewAmountDTO { Label = x.Type, Amount = OutTypes.Contains(x.Type) ? -x.Total : x.Total }).ToList();

      // Operating profit: orders belong to their start month (offline) or full-payment month (online).
      var rules = new RuleBook(await _context.FinanceRules.AsNoTracking().ToListAsync(cancellationToken));
      var (items, _) = await CommissionEngine.ComputeAsync(_context, rules, cancellationToken);
      var commissionByOrder = items.Where(x => x.OrderId != null).GroupBy(x => x.OrderId!.Value).ToDictionary(g => g.Key, g => g.Sum(x => x.Amount));
      var ledgerCny = await _context.LedgerEntries.AsNoTracking().Where(x => x.EntryType == "学生收款")
        .Select(x => new { x.StudentPaymentId, x.OnlineOrderPaymentId, x.CnyAmount }).ToListAsync(cancellationToken);
      var offlineCny = ledgerCny.Where(x => x.StudentPaymentId != null).ToDictionary(x => x.StudentPaymentId!.Value, x => x.CnyAmount);
      var onlineCny = ledgerCny.Where(x => x.OnlineOrderPaymentId != null).ToDictionary(x => x.OnlineOrderPaymentId!.Value, x => x.CnyAmount);
      var refunds = (await _context.LedgerEntries.AsNoTracking().Where(x => x.EntryType == "学生退款").Select(x => new { x.StudentApplicationId, x.OnlineOrderId, x.CnyAmount }).ToListAsync(cancellationToken))
        .GroupBy(x => x.StudentApplicationId ?? x.OnlineOrderId ?? Guid.Empty).ToDictionary(g => g.Key, g => g.Sum(x => x.CnyAmount));

      var starters = await _context.StudentApplications.AsNoTracking().Include(x => x.Payments).AsSplitQuery()
        .Where(x => x.Status != "已取消" && x.StartDate >= from && x.StartDate < to).ToListAsync(cancellationToken);
      var starterIds = starters.Select(x => x.Id).ToList();
      var school = (await _context.SchoolPayments.AsNoTracking().Where(x => starterIds.Contains(x.StudentApplicationId)).ToListAsync(cancellationToken))
        .GroupBy(x => x.StudentApplicationId).ToDictionary(g => g.Key, g => g.ToList());
      foreach (var order in starters)
      {
        // 学校直收 receipts count as received; the school cost is what was paid to the school, by transfer, from 在校佣金 or as the 中介金额 part of a direct payment.
        var confirmedReceipts = order.Payments.Where(x => x.ReviewStatus == "Confirmed").ToList();
        var received = confirmedReceipts.Sum(x => CommissionEngine.PaymentCny(x, offlineCny) ?? 0) - refunds.GetValueOrDefault(order.Id);
        var payments = school.GetValueOrDefault(order.Id) ?? new List<SchoolPayment>();
        var schoolCost = payments.Sum(x => x.CnyActual ?? x.CnyEstimate);
        var commission = commissionByOrder.GetValueOrDefault(order.Id);
        var referral = order.ReferralFee ?? 0;
        var realized = CommissionEngine.SchoolPaidInFull(payments) != null
          && payments.All(x => x.CnyActual != null || x.FinanceBalanceId != null || x.CurrencyCode == "CNY");
        result.Orders.Add(new OverviewOrderDTO
        {
          OrderId = order.Id, OrderNumber = order.OrderNumber, StudentName = $"{order.StudentFirstName} {order.StudentLastName}".Trim(), Online = false,
          Received = received, Cost = schoolCost, Commission = commission, Referral = referral, Profit = received - schoolCost - commission - referral, Realized = realized,
        });
      }
      var onlineOrders = await _context.OnlineOrders.AsNoTracking().Include(x => x.Payments).Include(x => x.StudentProfile).AsSplitQuery()
        .Where(x => x.Status != "已取消").ToListAsync(cancellationToken);
      foreach (var order in onlineOrders)
      {
        decimal received = 0;
        DateTime? fullyPaid = null;
        foreach (var payment in order.Payments.Where(x => x.ReviewStatus == "Confirmed").OrderBy(x => x.PaidAt))
        {
          received += onlineCny.TryGetValue(payment.Id, out var cny) ? cny : payment.CurrencyCode == "CNY" ? payment.Amount : 0;
          if (fullyPaid == null && received >= order.DealAmount) fullyPaid = payment.PaidAt;
        }
        if (fullyPaid == null || fullyPaid < from || fullyPaid >= to) continue;
        received -= refunds.GetValueOrDefault(order.Id);
        decimal cost = 0;
        if (order.Partner != "思达启航" && !order.IsAgency)
        {
          var key = order.Partner == "11 Talk" ? $"11 Talk/{order.CourseType}" : order.Partner;
          cost = Math.Round(received * (rules.Get(FinanceRuleKinds.PartnerCostRate, null, key, fullyPaid.Value) ?? 0), 2);
        }
        var commission = commissionByOrder.GetValueOrDefault(order.Id);
        result.Orders.Add(new OverviewOrderDTO
        {
          OrderId = order.Id, OrderNumber = order.OrderNumber, StudentName = order.StudentProfile == null ? null : StudentProfilesController.DisplayName(order.StudentProfile),
          Online = true, Received = received, Cost = cost, Commission = commission, Profit = received - cost - commission, Realized = true,
          Note = order.Partner == "思达启航" ? "自营课，未扣教师成本" : order.IsAgency ? "代理订单" : null,
        });
      }

      foreach (var employee in await EmployeeIdsAsync())
      {
        result.BaseSalaries += rules.Get(FinanceRuleKinds.BaseSalary, employee, null, from) ?? 0;
      }
      result.Expenses = await _context.CompanyExpenses.AsNoTracking().Where(x => x.CountsInProfit && x.ProfitMonth == target).SumAsync(x => x.CnyAmount, cancellationToken);
      result.OrderProfit = result.Orders.Sum(x => x.Profit);
      result.OperatingProfit = result.OrderProfit - result.BaseSalaries - result.Expenses;
      result.Orders = result.Orders.OrderBy(x => x.Online).ThenBy(x => x.OrderNumber).ToList();
      return Ok(result);
    }

    private async Task<List<string>> EmployeeIdsAsync()
    {
      var ids = new HashSet<string>();
      foreach (var role in new[] { "Admin", "Manager", "Staff" })
      {
        foreach (var user in await _userManager.GetUsersInRoleAsync(role)) ids.Add(user.Id);
      }
      return ids.ToList();
    }

    private static bool TryMonth(string? month, out string result, out DateTime start)
    {
      if (string.IsNullOrWhiteSpace(month)) start = new DateTime(DateTime.UtcNow.AddHours(8).Year, DateTime.UtcNow.AddHours(8).Month, 1);
      else if (!DateTime.TryParseExact(month.Trim(), "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out start))
      {
        result = "";
        return false;
      }
      result = start.ToString("yyyy-MM");
      return true;
    }

    private bool SeesAll() => User.IsInRole("Admin") || User.IsInRole("Manager");

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private async Task<string?> CurrentUserIdAsync()
    {
      var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
      if (!string.IsNullOrWhiteSpace(id)) return id;
      var email = User.FindFirstValue(ClaimTypes.Email);
      return string.IsNullOrWhiteSpace(email) ? null : (await _userManager.FindByEmailAsync(email))?.Id;
    }

    private async Task<string?> CurrentUserNameAsync()
    {
      var id = await CurrentUserIdAsync();
      var user = id == null ? null : await _userManager.FindByIdAsync(id);
      var name = user == null ? null : $"{user.FirstName} {user.LastName}".Trim();
      return string.IsNullOrWhiteSpace(name) ? User.Identity?.Name : name;
    }
  }
}

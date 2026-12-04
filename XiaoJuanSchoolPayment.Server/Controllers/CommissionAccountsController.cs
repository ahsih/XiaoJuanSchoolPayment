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

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// 在校佣金账户 (user request 2026-12-04): what each school holds for us (balances of MoneyRequestsController.SchoolHeldKinds), per
  /// currency, as a statement with a running balance. Every line names its order: 在校佣金 from a student who paid the school
  /// directly (+), a school payment it paid (抵扣付学校款, or 代付其他学校 when it paid another school's order), money the school sent
  /// us (转给公司) or we collected in cash (现金领取), transfers between schools, adjustments (学校奖励佣金, 补登佣金, 学校扣回佣金,
  /// 对账差额) and the school's own statements (对账). Direct payments not confirmed yet, or without their 中介金额, are listed apart.
  /// Who sees it: the owner, 管理 and 顾问 (a 顾问 sees every school, but student names only on orders they can see); 助理顾问 never.
  /// Who moves money: the owner and employees given school payments (MoneyRights.SchoolPayments). Deleting is the owner's.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("finance/commission-accounts")]
  public class CommissionAccountsController : ControllerBase
  {
    private static readonly HashSet<string> Currencies = new(StringComparer.OrdinalIgnoreCase) { "CNY", "USD", "PHP", "EUR", "GBP", "SGD", "MYR" };
    public static readonly string[] AddReasons = { "学校奖励佣金", "补登佣金", "对账差额", "其他调整" };
    public static readonly string[] TakeReasons = { "学校扣回佣金", "对账差额", "其他调整" };
    private const string LogAccount = "CommissionAccount";

    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;

    public CommissionAccountsController(AppDbContext context, UserManager<SchoolUser> userManager, IConfiguration configuration, IWebHostEnvironment environment)
    {
      _context = context;
      _userManager = userManager;
      _configuration = configuration;
      _environment = environment;
    }

    [HttpGet]
    public async Task<ActionResult<CommissionAccountsDTO>> Get(CancellationToken cancellationToken)
    {
      var canMove = await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken);
      if (!SeesAll() && !canMove && await MoneyRights.IsAssistantAsync(_context, User, cancellationToken)) return StatusCode(403, "助理顾问看不到学校佣金。");
      var accounts = await BuildAsync(canMove, cancellationToken);
      var schools = await _context.Schools.AsNoTracking().Select(x => x.Name).ToListAsync(cancellationToken);
      return Ok(new CommissionAccountsDTO
      {
        Accounts = accounts.OrderByDescending(x => x.Remaining).ThenByDescending(x => x.LastDate).ToList(),
        Schools = schools.Concat(accounts.Select(x => x.Holder)).Where(x => !string.IsNullOrWhiteSpace(x)).Distinct().OrderBy(x => x).ToList(),
        CanMove = canMove, CanCheck = canMove || SeesAll(), IsOwner = User.IsInRole("Admin"), CurrentUserName = await CurrentUserNameAsync(),
      });
    }

    // ----- 转到其他学校 -----

    /// <summary>A school pays part of what it holds for us to another school (or changes it into another currency at the same school).</summary>
    [HttpPost("transfers")]
    [RequestSizeLimit(MoneyFiles.MaxBytes + 1024 * 1024)]
    public async Task<IActionResult> AddTransfer([FromForm] SaveCommissionTransferDTO request, IFormFile? proof, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var from = Clean(request.FromHolder, 150);
      var to = Clean(request.ToHolder, 150);
      var fromCurrency = (request.FromCurrencyCode ?? "").Trim().ToUpperInvariant();
      var toCurrency = string.IsNullOrWhiteSpace(request.ToCurrencyCode) ? fromCurrency : request.ToCurrencyCode.Trim().ToUpperInvariant();
      if (from == null || to == null) return BadRequest("请选择转出和收款的学校。");
      if (!Currencies.Contains(fromCurrency) || !Currencies.Contains(toCurrency)) return BadRequest("币种无效。");
      if (from == to && fromCurrency == toCurrency) return BadRequest("转出和收款是同一所学校、同一币种。");
      var fromAmount = decimal.Round(request.FromAmount, 2);
      var toAmount = toCurrency == fromCurrency ? fromAmount : decimal.Round(request.ToAmount ?? 0, 2);
      if (fromAmount <= 0) return BadRequest("转出金额必须大于 0。");
      if (toAmount <= 0) return BadRequest($"请填写{to}收到的{ChangeLog.CurrencyName(toCurrency)}金额。");
      if (request.Date == default) return BadRequest("请选择日期。");
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, request.Date, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      var pool = await SchoolCredit.LoadAsync(_context, from, fromCurrency, cancellationToken);
      var available = SchoolCredit.Available(pool);
      if (fromAmount > available) return BadRequest($"{from} 的在校佣金只剩 {ChangeLog.Money(available, fromCurrency)}，不够转出。");

      var id = Guid.NewGuid();
      MoneyFile? file = null;
      if (proof != null)
      {
        var (proofError, saved) = await MoneyFiles.SaveAsync(_configuration, _environment, $"school-commission/transfers/{id:N}", proof, "学校确认截图", cancellationToken);
        if (proofError != null) return BadRequest(proofError);
        file = saved;
      }
      var now = DateTime.UtcNow;
      var name = await CurrentUserNameAsync();
      var date = request.Date.Date;
      var note = Clean(request.Note, 400);
      var taken = SchoolCredit.Take(_context, pool, fromAmount, source => new FinanceBalanceUse
      {
        Id = Guid.NewGuid(), Date = date, StudentApplicationId = source.StudentApplicationId, SchoolCommissionTransferId = id,
        Note = Limit($"转到 {to}（{ChangeLog.Money(toAmount, toCurrency)}）", 500), CreatedByName = name, CreatedAt = now,
      });
      // The money keeps the yuan it came in at, so a school payment it pays later costs what it was worth.
      decimal? cnyValue = toCurrency == "CNY" ? toAmount : taken.All(x => x.Cny != null) ? taken.Sum(x => x.Cny!.Value) : null;
      var balance = new FinanceBalance
      {
        Id = Guid.NewGuid(), Number = await NextBalanceNumberAsync(cancellationToken), Kind = SchoolCredit.HeldKind, Holder = to, CurrencyCode = toCurrency,
        OriginalAmount = toAmount, CnyValue = cnyValue, Date = date, Note = Limit($"由 {from} 转来 {ChangeLog.Money(fromAmount, fromCurrency)}{(note == null ? "" : " · " + note)}", 500),
        CreatedByName = name, CreatedAt = now,
      };
      var transfer = new SchoolCommissionTransfer
      {
        Id = id, FromHolder = from, FromCurrencyCode = fromCurrency, FromAmount = fromAmount, ToHolder = to, ToCurrencyCode = toCurrency, ToAmount = toAmount,
        Date = date, Note = note, ToBalanceId = balance.Id, ProofFileName = file?.OriginalName, ProofFilePath = file?.RelativePath,
        ProofContentType = file?.ContentType, CreatedByName = name, CreatedAt = now,
      };
      _context.FinanceBalances.Add(balance);
      _context.SchoolCommissionTransfers.Add(transfer);
      new ChangeLog(_context, User) { Reason = note }.Field(LogAccount, id.ToString(), null, "在校佣金转校", null,
        $"{from} {ChangeLog.Money(fromAmount, fromCurrency)} → {to} {ChangeLog.Money(toAmount, toCurrency)}");
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        MoneyFiles.Delete(_configuration, _environment, file?.RelativePath);
        throw;
      }
      return Ok(new { transfer.Id });
    }

    /// <summary>Removes a transfer entered by mistake (owner only), while the receiving school has not used it.</summary>
    [Authorize(Roles = "Admin")]
    [HttpDelete("transfers/{id:guid}")]
    public async Task<IActionResult> DeleteTransfer(Guid id, CancellationToken cancellationToken)
    {
      var transfer = await _context.SchoolCommissionTransfers.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (transfer == null) return NotFound();
      var balance = await _context.FinanceBalances.Include(x => x.Uses).FirstOrDefaultAsync(x => x.Id == transfer.ToBalanceId, cancellationToken);
      if (balance != null && balance.Uses.Count > 0) return BadRequest($"{transfer.ToHolder} 已经用过这笔转来的钱，先删掉那些使用再撤销转校。");
      _context.FinanceBalanceUses.RemoveRange(await _context.FinanceBalanceUses.Where(x => x.SchoolCommissionTransferId == id).ToListAsync(cancellationToken));
      if (balance != null) _context.FinanceBalances.Remove(balance);
      _context.SchoolCommissionTransfers.Remove(transfer);
      new ChangeLog(_context, User).Field(LogAccount, id.ToString(), null, "撤销在校佣金转校",
        $"{transfer.FromHolder} {ChangeLog.Money(transfer.FromAmount, transfer.FromCurrencyCode)} → {transfer.ToHolder} {ChangeLog.Money(transfer.ToAmount, transfer.ToCurrencyCode)}", null);
      await _context.SaveChangesAsync(cancellationToken);
      MoneyFiles.Delete(_configuration, _environment, transfer.ProofFilePath);
      return NoContent();
    }

    [HttpGet("transfers/{id:guid}/proof")]
    public async Task<IActionResult> TransferProof(Guid id, CancellationToken cancellationToken)
    {
      if (!await CanViewAsync(cancellationToken)) return Forbid();
      var row = await _context.SchoolCommissionTransfers.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (row?.ProofFilePath == null) return NotFound();
      return ProofFile(row.ProofFilePath, row.ProofContentType, row.ProofFileName);
    }

    // ----- 调整 -----

    /// <summary>
    /// Adds to or takes off a school's account when no order payment explains it: 学校奖励佣金, 补登佣金, 学校扣回佣金, 对账差额 or 其他调整.
    /// An addition opens a 在校佣金 balance; taking off uses the school's balances oldest first and never more than the school holds
    /// (when a school claws back more than it holds, we owe it money: that is a 付学校款 on the order). An order may be named for
    /// the record; the order's profit still comes from its payments.
    /// </summary>
    [HttpPost("adjustments")]
    public async Task<IActionResult> AddAdjustment([FromBody] SaveCommissionAdjustmentDTO request, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var holder = Clean(request.Holder, 150);
      var currency = (request.CurrencyCode ?? "").Trim().ToUpperInvariant();
      if (holder == null) return BadRequest("请选择学校。");
      if (!Currencies.Contains(currency)) return BadRequest("币种无效。");
      var amount = decimal.Round(request.Amount, 2);
      if (amount == 0) return BadRequest("请填写调整金额。");
      var reasons = amount > 0 ? AddReasons : TakeReasons;
      if (!reasons.Contains(request.Reason)) return BadRequest(amount > 0 ? "增加只能选：学校奖励佣金、补登佣金、对账差额或其他调整。" : "减少只能选：学校扣回佣金、对账差额或其他调整。");
      var note = Clean(request.Note, 400);
      if (note == null) return BadRequest("请写明原因（例如学校邮件说了什么）。");
      if (request.Date == default) return BadRequest("请选择日期。");
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, request.Date, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      StudentApplication? order = null;
      if (request.StudentApplicationId is Guid orderId)
      {
        order = await _context.StudentApplications.Include(x => x.School).FirstOrDefaultAsync(x => x.Id == orderId, cancellationToken);
        if (order == null) return BadRequest("找不到这张订单。");
      }
      if (request.CnyAmount is < 0) return BadRequest("折合人民币不能小于 0。");

      var now = DateTime.UtcNow;
      var name = await CurrentUserNameAsync();
      var date = request.Date.Date;
      var orderText = order == null ? "" : $"{order.OrderNumber} {order.StudentFirstName} {order.StudentLastName}".Trim() + "：";
      var adjustment = new SchoolCommissionAdjustment
      {
        Id = Guid.NewGuid(), Holder = holder, CurrencyCode = currency, Amount = amount, Reason = request.Reason, Date = date, Note = note,
        StudentApplicationId = order?.Id, CreatedByName = name, CreatedAt = now,
      };
      string? number = null;
      if (amount > 0)
      {
        var balance = new FinanceBalance
        {
          Id = Guid.NewGuid(), Number = await NextBalanceNumberAsync(cancellationToken), Kind = SchoolCredit.HeldKind, Holder = holder, CurrencyCode = currency,
          StudentApplicationId = order?.Id, OriginalAmount = amount, Date = date, Note = Limit($"{orderText}{request.Reason}：{note}", 500),
          CnyValue = currency == "CNY" ? amount : request.CnyAmount is > 0 ? decimal.Round(request.CnyAmount.Value, 2) : null,
          CreatedByName = name, CreatedAt = now,
        };
        adjustment.BalanceId = balance.Id;
        number = balance.Number;
        _context.FinanceBalances.Add(balance);
      }
      else
      {
        var pool = await SchoolCredit.LoadAsync(_context, holder, currency, cancellationToken);
        var available = SchoolCredit.Available(pool);
        if (-amount > available)
          return BadRequest($"{holder} 的在校佣金（{ChangeLog.CurrencyName(currency)}）只有 {ChangeLog.Money(available, currency)}，不够扣。多扣的部分是我们欠学校的钱，请在那个学生订单的“付学校款”里付。");
        SchoolCredit.Take(_context, pool, -amount, source => new FinanceBalanceUse
        {
          Id = Guid.NewGuid(), Date = date, StudentApplicationId = order?.Id ?? source.StudentApplicationId, SchoolCommissionAdjustmentId = adjustment.Id,
          Note = Limit($"{orderText}{request.Reason}：{note}", 500), CreatedByName = name, CreatedAt = now,
        });
      }
      _context.SchoolCommissionAdjustments.Add(adjustment);
      new ChangeLog(_context, User) { Reason = note }.Field(LogAccount, adjustment.Id.ToString(), order?.Id, $"在校佣金{request.Reason}", null,
        $"{holder} {(amount > 0 ? "+" : "")}{ChangeLog.Money(amount, currency)}{(number == null ? "" : " · " + number)}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new { adjustment.Id, Number = number });
    }

    /// <summary>Removes an adjustment entered by mistake (owner only); an addition only while nothing has been taken from it.</summary>
    [Authorize(Roles = "Admin")]
    [HttpDelete("adjustments/{id:guid}")]
    public async Task<IActionResult> DeleteAdjustment(Guid id, CancellationToken cancellationToken)
    {
      var adjustment = await _context.SchoolCommissionAdjustments.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (adjustment == null) return NotFound();
      if (adjustment.BalanceId is Guid balanceId)
      {
        var balance = await _context.FinanceBalances.Include(x => x.Uses).FirstOrDefaultAsync(x => x.Id == balanceId, cancellationToken);
        if (balance != null && balance.Uses.Count > 0) return BadRequest("这笔调整已经被抵扣、转走或领取，先删掉那些记录再撤销。");
        if (balance != null) _context.FinanceBalances.Remove(balance);
      }
      _context.FinanceBalanceUses.RemoveRange(await _context.FinanceBalanceUses.Where(x => x.SchoolCommissionAdjustmentId == id).ToListAsync(cancellationToken));
      _context.SchoolCommissionAdjustments.Remove(adjustment);
      new ChangeLog(_context, User).Field(LogAccount, id.ToString(), adjustment.StudentApplicationId, "撤销在校佣金调整",
        $"{adjustment.Holder} {adjustment.Reason} {ChangeLog.Money(adjustment.Amount, adjustment.CurrencyCode)}", null);
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    // ----- 对账 -----

    /// <summary>Records the balance a school states on a date beside ours on that date.</summary>
    [HttpPost("checks")]
    [RequestSizeLimit(MoneyFiles.MaxBytes + 1024 * 1024)]
    public async Task<IActionResult> AddCheck([FromForm] SaveCommissionCheckDTO request, IFormFile? proof, CancellationToken cancellationToken)
    {
      var canMove = await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken);
      if (!canMove && !SeesAll()) return StatusCode(403, "只有老板、管理或负责付学校款的同事可以登记对账。");
      var holder = Clean(request.Holder, 150);
      var currency = (request.CurrencyCode ?? "").Trim().ToUpperInvariant();
      if (holder == null) return BadRequest("请选择学校。");
      if (!Currencies.Contains(currency)) return BadRequest("币种无效。");
      if (request.Date == default) return BadRequest("请选择学校对账单的日期。");
      var date = request.Date.Date;
      var account = (await BuildAsync(true, cancellationToken)).FirstOrDefault(x => x.Holder == holder && x.CurrencyCode == currency);
      var ours = account?.Lines.Where(x => x.Date.Date <= date).Select(x => x.Balance).DefaultIfEmpty(0).Last() ?? 0;
      var id = Guid.NewGuid();
      MoneyFile? file = null;
      if (proof != null)
      {
        var (proofError, saved) = await MoneyFiles.SaveAsync(_configuration, _environment, $"school-commission/checks/{id:N}", proof, "学校对账单", cancellationToken);
        if (proofError != null) return BadRequest(proofError);
        file = saved;
      }
      var check = new SchoolCommissionCheck
      {
        Id = id, Holder = holder, CurrencyCode = currency, Date = date, SchoolAmount = decimal.Round(request.SchoolAmount, 2), OurAmount = ours,
        Note = Clean(request.Note, 500), ProofFileName = file?.OriginalName, ProofFilePath = file?.RelativePath, ProofContentType = file?.ContentType,
        CreatedByName = await CurrentUserNameAsync(), CreatedAt = DateTime.UtcNow,
      };
      _context.SchoolCommissionChecks.Add(check);
      new ChangeLog(_context, User).Field(LogAccount, id.ToString(), null, "在校佣金对账", null,
        $"{holder} {ChangeLog.Date(date)} 学校 {ChangeLog.Money(check.SchoolAmount, currency)} · 我们 {ChangeLog.Money(ours, currency)}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new { check.Id, check.OurAmount });
    }

    [HttpDelete("checks/{id:guid}")]
    public async Task<IActionResult> DeleteCheck(Guid id, CancellationToken cancellationToken)
    {
      if (!SeesAll() && !await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var check = await _context.SchoolCommissionChecks.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (check == null) return NotFound();
      _context.SchoolCommissionChecks.Remove(check);
      await _context.SaveChangesAsync(cancellationToken);
      MoneyFiles.Delete(_configuration, _environment, check.ProofFilePath);
      return NoContent();
    }

    [HttpGet("checks/{id:guid}/proof")]
    public async Task<IActionResult> CheckProof(Guid id, CancellationToken cancellationToken)
    {
      if (!await CanViewAsync(cancellationToken)) return Forbid();
      var row = await _context.SchoolCommissionChecks.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (row?.ProofFilePath == null) return NotFound();
      return ProofFile(row.ProofFilePath, row.ProofContentType, row.ProofFileName);
    }

    // ----- the statement -----

    private sealed record OrderInfo(Guid Id, string? OrderNumber, string? FirstName, string? LastName, string? ConsultantUserId, string? AssistantUserId, string? SchoolName);

    private async Task<List<CommissionAccountDTO>> BuildAsync(bool canMove, CancellationToken cancellationToken)
    {
      var balances = await _context.FinanceBalances.AsNoTracking().Include(x => x.Uses)
        .Where(x => MoneyRequestsController.SchoolHeldKinds.Contains(x.Kind) && !x.Closed).ToListAsync(cancellationToken);
      var uses = balances.SelectMany(b => b.Uses.Select(u => (Balance: b, Use: u))).ToList();
      var paymentIds = uses.Where(x => x.Use.SchoolPaymentId != null).Select(x => x.Use.SchoolPaymentId!.Value).Distinct().ToList();
      var payments = await _context.SchoolPayments.AsNoTracking().Where(x => paymentIds.Contains(x.Id))
        .Select(x => new { x.Id, x.StudentApplicationId, x.Stage }).ToDictionaryAsync(x => x.Id, cancellationToken);
      var receiptIds = uses.Where(x => x.Use.SchoolCommissionReceiptId != null).Select(x => x.Use.SchoolCommissionReceiptId!.Value).Distinct().ToList();
      var receipts = await _context.SchoolCommissionReceipts.AsNoTracking().Where(x => receiptIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, cancellationToken);
      var ledgerIds = receipts.Values.Where(x => x.LedgerEntryId != null).Select(x => x.LedgerEntryId!.Value).ToList();
      var ledgerNumbers = await _context.LedgerEntries.AsNoTracking().Where(x => ledgerIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, x => x.Number, cancellationToken);
      var balanceIds = balances.Select(x => x.Id).ToList();
      var transfers = await _context.SchoolCommissionTransfers.AsNoTracking().ToListAsync(cancellationToken);
      var transfersById = transfers.ToDictionary(x => x.Id);
      var transfersIn = transfers.Where(x => x.ToBalanceId != null).GroupBy(x => x.ToBalanceId!.Value).ToDictionary(x => x.Key, x => x.First());
      var adjustments = await _context.SchoolCommissionAdjustments.AsNoTracking().ToListAsync(cancellationToken);
      var adjustmentsById = adjustments.ToDictionary(x => x.Id);
      var adjustmentsIn = adjustments.Where(x => x.BalanceId != null).GroupBy(x => x.BalanceId!.Value).ToDictionary(x => x.Key, x => x.First());
      // 学生直付学校 still to come: not confirmed yet, or confirmed without the school's 中介金额.
      var pending = await _context.StudentPayments.AsNoTracking()
        .Where(x => x.PaidToSchool && (x.ReviewStatus == "PendingReview" || (x.ReviewStatus == "Confirmed" && x.SchoolNetAmount == null)))
        .Select(x => new { x.StudentApplicationId, x.Amount, x.CurrencyCode, x.SchoolNetAmount, x.PaidAt, x.ReviewStatus }).ToListAsync(cancellationToken);
      var orderIds = balances.Where(x => x.StudentApplicationId != null).Select(x => x.StudentApplicationId!.Value)
        .Concat(uses.Where(x => x.Use.StudentApplicationId != null).Select(x => x.Use.StudentApplicationId!.Value))
        .Concat(payments.Values.Select(x => x.StudentApplicationId)).Concat(pending.Select(x => x.StudentApplicationId)).Distinct().ToList();
      var orders = await _context.StudentApplications.AsNoTracking().Where(x => orderIds.Contains(x.Id))
        .Select(x => new OrderInfo(x.Id, x.OrderNumber, x.StudentFirstName, x.StudentLastName, x.ConsultantUserId, x.AssistantUserId, x.School != null ? x.School.Name : null))
        .ToDictionaryAsync(x => x.Id, cancellationToken);
      var checks = await _context.SchoolCommissionChecks.AsNoTracking().OrderByDescending(x => x.Date).ThenByDescending(x => x.CreatedAt).ToListAsync(cancellationToken);

      var userId = CurrentUserId();
      // A 顾问 sees every school's account, but a student's name only on orders they can see; proofs only who moves the money.
      var seesNames = SeesAll() || canMove;
      var isOwner = User.IsInRole("Admin");
      var accounts = new Dictionary<(string Holder, string Currency), CommissionAccountDTO>();
      var rows = new Dictionary<(string Holder, string Currency), List<(DateTime Date, DateTime CreatedAt, CommissionLineDTO Line)>>();
      CommissionAccountDTO Account(string holder, string currency)
      {
        var key = (holder, currency.ToUpperInvariant());
        if (!accounts.TryGetValue(key, out var account))
        {
          account = new CommissionAccountDTO { Holder = holder, CurrencyCode = key.Item2 };
          accounts[key] = account;
          rows[key] = new();
        }
        return account;
      }
      void Add(FinanceBalance balance, DateTime date, DateTime createdAt, CommissionLineDTO line)
      {
        Account(balance.Holder, balance.CurrencyCode);
        rows[(balance.Holder, balance.CurrencyCode.ToUpperInvariant())].Add((date, createdAt, line));
      }
      string? StudentName(OrderInfo order) => $"{order.FirstName} {order.LastName}".Trim() is { Length: > 0 } name ? name : null;
      bool CanSeeOrder(OrderInfo order) => seesNames || StudentOwnership.CanSee(order.ConsultantUserId, order.AssistantUserId, userId);
      void SetOrder(CommissionLineDTO line, Guid? orderId)
      {
        if (orderId is not Guid id || !orders.TryGetValue(id, out var order)) return;
        line.StudentApplicationId = order.Id;
        line.OrderNumber = order.OrderNumber;
        if (CanSeeOrder(order)) line.StudentName = StudentName(order);
        else line.OtherConsultant = true;
      }
      // A balance note starts with "<order> <student>：" when it names its order; the order has its own column.
      string? Why(FinanceBalance balance)
      {
        var note = balance.Note?.Trim();
        if (note == null || balance.StudentApplicationId is not Guid id || !orders.TryGetValue(id, out var order)) return note;
        var prefix = $"{order.OrderNumber} {order.FirstName} {order.LastName}".Trim() + "：";
        var why = note.StartsWith(prefix) ? note[prefix.Length..] : note;
        // A 顾问 does not see another consultant's student in the text either.
        var student = StudentName(order);
        return CanSeeOrder(order) || student == null ? why : why.Replace(student, "其他顾问的学生");
      }

      foreach (var balance in balances)
      {
        var line = new CommissionLineDTO
        {
          Key = $"b{balance.Id:N}", Date = balance.Date, Kind = "在校佣金", Amount = balance.OriginalAmount, CreatedByName = balance.CreatedByName,
          Detail = Why(balance),
        };
        if (transfersIn.TryGetValue(balance.Id, out var transfer))
        {
          line.Kind = "从其他学校转来";
          line.OtherSchool = transfer.FromHolder;
          line.Detail = $"对方转出 {ChangeLog.Money(transfer.FromAmount, transfer.FromCurrencyCode)}{(transfer.Note == null ? "" : " · " + transfer.Note)}";
          SetProof(line, transfer.ProofFilePath, $"/finance/commission-accounts/transfers/{transfer.Id}/proof", transfer.ProofFileName);
          if (isOwner) (line.DeleteKind, line.DeleteId) = ("transfer", transfer.Id);
        }
        else if (adjustmentsIn.TryGetValue(balance.Id, out var adjustment))
        {
          line.Kind = adjustment.Reason;
          line.Detail = adjustment.Note;
          if (isOwner) (line.DeleteKind, line.DeleteId) = ("adjustment", adjustment.Id);
        }
        else if (balance.StudentPaymentId != null) line.Kind = "学生直付学校";
        else if (balance.Kind != SchoolCredit.HeldKind) line.Kind = balance.Kind;
        else if (balance.StudentApplicationId == null) line.Kind = "手工登记";
        SetOrder(line, balance.StudentApplicationId);
        Add(balance, balance.Date, balance.CreatedAt, line);
      }

      // One line per event: a payment, receipt, transfer or adjustment may take from several balances of the account.
      foreach (var group in uses.GroupBy(x => (x.Balance.Holder, Currency: x.Balance.CurrencyCode.ToUpperInvariant(),
        Key: x.Use.SchoolPaymentId ?? x.Use.SchoolCommissionReceiptId ?? x.Use.SchoolCommissionTransferId ?? x.Use.SchoolCommissionAdjustmentId ?? x.Use.Id)))
      {
        var first = group.OrderBy(x => x.Use.CreatedAt).First();
        var use = first.Use;
        var line = new CommissionLineDTO
        {
          Key = $"u{group.Key.Key:N}", Date = use.Date, Kind = "其他使用", Amount = -group.Sum(x => x.Use.Amount),
          Detail = use.Note, CreatedByName = use.CreatedByName,
        };
        if (use.SchoolPaymentId is Guid paymentId && payments.TryGetValue(paymentId, out var payment))
        {
          var paidSchool = orders.TryGetValue(payment.StudentApplicationId, out var paidOrder) ? paidOrder.SchoolName : null;
          var otherSchool = paidSchool != null && paidSchool != group.Key.Holder;
          line.Kind = otherSchool ? "代付其他学校" : "抵扣付学校款";
          line.OtherSchool = otherSchool ? paidSchool : null;
          line.Detail = $"付学校款 · {payment.Stage}";
          SetOrder(line, payment.StudentApplicationId);
        }
        else if (use.SchoolCommissionReceiptId is Guid receiptId && receipts.TryGetValue(receiptId, out var receipt))
        {
          var cash = receipt.Method == MoneyRequestsController.CashMethod;
          line.Kind = cash ? "现金领取" : "转给公司";
          line.Detail = string.Join(" · ", new[]
          {
            cash ? $"{receipt.CollectedBy} 领取" : receipt.Account,
            receipt.ReceivedAmount != null ? $"实收 {ChangeLog.Money(receipt.ReceivedAmount.Value, receipt.ReceivedCurrencyCode ?? receipt.CurrencyCode)}" : null,
            $"折合 ¥{receipt.CnyAmount:#,0.##}", receipt.Note,
          }.Where(x => !string.IsNullOrWhiteSpace(x)));
          line.LedgerNumber = receipt.LedgerEntryId is Guid ledgerId ? ledgerNumbers.GetValueOrDefault(ledgerId) : null;
          SetProof(line, receipt.ProofFilePath, $"/finance/school-commission-receipts/{receipt.Id}/proof", receipt.ProofFileName);
          if (isOwner) (line.DeleteKind, line.DeleteId) = ("receipt", receipt.Id);
        }
        else if (use.SchoolCommissionTransferId is Guid transferId && transfersById.TryGetValue(transferId, out var transfer))
        {
          line.Kind = "转到其他学校";
          line.OtherSchool = transfer.ToHolder;
          line.Detail = $"对方收到 {ChangeLog.Money(transfer.ToAmount, transfer.ToCurrencyCode)}{(transfer.Note == null ? "" : " · " + transfer.Note)}";
          SetProof(line, transfer.ProofFilePath, $"/finance/commission-accounts/transfers/{transfer.Id}/proof", transfer.ProofFileName);
          if (isOwner) (line.DeleteKind, line.DeleteId) = ("transfer", transfer.Id);
        }
        else if (use.SchoolCommissionAdjustmentId is Guid adjustmentId && adjustmentsById.TryGetValue(adjustmentId, out var adjustment))
        {
          line.Kind = adjustment.Reason;
          line.Detail = adjustment.Note;
          SetOrder(line, adjustment.StudentApplicationId);
          if (isOwner) (line.DeleteKind, line.DeleteId) = ("adjustment", adjustment.Id);
        }
        else SetOrder(line, use.StudentApplicationId);
        Add(first.Balance, use.Date, use.CreatedAt, line);
      }

      void SetProof(CommissionLineDTO line, string? path, string url, string? fileName)
      {
        if (path == null || !seesNames) return;
        line.ProofUrl = url;
        line.ProofFileName = fileName;
      }

      foreach (var row in pending)
      {
        if (!orders.TryGetValue(row.StudentApplicationId, out var order) || order.SchoolName == null) continue;
        var visible = CanSeeOrder(order);
        var item = new CommissionPendingDTO
        {
          StudentApplicationId = order.Id, OrderNumber = order.OrderNumber, StudentName = visible ? StudentName(order) : null, OtherConsultant = !visible,
          Paid = row.Amount, Amount = row.SchoolNetAmount is decimal net ? row.Amount - net : null, PaidAt = row.PaidAt,
          Status = row.ReviewStatus == "PendingReview" ? "待确认到账" : "待填中介金额",
        };
        var account = Account(order.SchoolName, row.CurrencyCode);
        account.Pending.Add(item);
        account.PendingAmount += item.Amount ?? 0;
      }

      foreach (var (key, account) in accounts)
      {
        var running = 0m;
        foreach (var (_, _, line) in rows[key].OrderBy(x => x.Date).ThenBy(x => x.CreatedAt))
        {
          running += line.Amount;
          line.Balance = running;
          account.Lines.Add(line);
        }
        account.Remaining = running;
        account.TotalIn = account.Lines.Where(x => x.Amount > 0).Sum(x => x.Amount);
        account.TotalOut = -account.Lines.Where(x => x.Amount < 0).Sum(x => x.Amount);
        account.LastDate = account.Lines.Count > 0 ? account.Lines[^1].Date : null;
        account.Pending = account.Pending.OrderBy(x => x.PaidAt).ToList();
        account.Checks = checks.Where(x => x.Holder == account.Holder && x.CurrencyCode == account.CurrencyCode).Select(x => new CommissionCheckDTO
        {
          Id = x.Id, Date = x.Date, SchoolAmount = x.SchoolAmount, OurAmount = x.OurAmount, Note = x.Note, CreatedByName = x.CreatedByName,
          ProofFileName = seesNames ? x.ProofFileName : null,
          ProofUrl = x.ProofFilePath == null || !seesNames ? null : $"/finance/commission-accounts/checks/{x.Id}/proof",
        }).ToList();
        account.Orders = account.Lines.Where(x => x.StudentApplicationId != null && x.Amount > 0 && !x.OtherConsultant)
          .Select(x => new CommissionOrderOptionDTO { Id = x.StudentApplicationId!.Value, OrderNumber = x.OrderNumber, StudentName = x.StudentName })
          .GroupBy(x => x.Id).Select(x => x.First()).ToList();
      }
      return accounts.Values.ToList();
    }

    // ----- helpers -----

    /// <summary>Proof files (a school's confirmation or statement may name any student): the owner, 管理 and who moves the money.</summary>
    private async Task<bool> CanViewAsync(CancellationToken cancellationToken) =>
      SeesAll() || await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken);

    private Task<string> NextBalanceNumberAsync(CancellationToken cancellationToken) =>
      OrderNumbers.NextAsync(_context.FinanceBalances.Select(x => (string?)x.Number), "BAL-", 4, cancellationToken);

    private IActionResult ProofFile(string relativePath, string? contentType, string? fileName)
    {
      var path = MoneyFiles.Resolve(_configuration, _environment, relativePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, contentType ?? "application/octet-stream", fileName ?? "proof");
    }

    private bool SeesAll() => User.IsInRole("Admin") || User.IsInRole("Manager");

    private string? CurrentUserId() => User.FindFirstValue(ClaimTypes.NameIdentifier);

    private async Task<string?> CurrentUserNameAsync()
    {
      var id = CurrentUserId();
      var user = id == null ? null : await _userManager.FindByIdAsync(id);
      var name = user == null ? null : $"{user.FirstName} {user.LastName}".Trim();
      return string.IsNullOrWhiteSpace(name) ? User.Identity?.Name : name;
    }

    private static string? Clean(string? value, int max)
    {
      if (string.IsNullOrWhiteSpace(value)) return null;
      var trimmed = value.Trim();
      return trimmed.Length <= max ? trimmed : trimmed[..max];
    }

    private static string Limit(string value, int max) => value.Length <= max ? value : value[..max];
  }
}

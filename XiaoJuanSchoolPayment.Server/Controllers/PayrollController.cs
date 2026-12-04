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
using XiaoJuanSchoolPayment.Server.Services.Finance;
using XiaoJuanSchoolPayment.Server.Services.Notifications;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Finance phase 2: the rules table, school payments and payroll. 管理 (finance) maintains school payments and the company-wide
  /// rules; salaries are private (user decision 2026-12-02): only the owner (Admin) sees, pays and adjusts everyone's payroll and
  /// sets per-person pay rules, while 管理, 顾问 and 助理顾问 see only their own payroll and their own pay rules. A payroll month shows each employee's items up to that month that are not paid
  /// yet, so a month left open (Zoe's irregular settlement) carries into the next one, and a change to an order after its month was
  /// paid shows up as a difference in the next open month. Paying freezes the items; only Admin can unlock a paid month.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("finance")]
  public class PayrollController : ControllerBase
  {
    private const string LogRule = "FinanceRule";
    private const string LogSchool = "SchoolPayment";
    private const string LogPayroll = "Payroll";
    private const string OwnerOnlyPayRules = "员工个人的底薪和提成规则只有老板账号可以设置。";
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private static readonly string[] SchoolStages = { "定金", "尾款", "全款", "违约金", "其他", SchoolRefundStage };
    /// <summary>Money a school sends back to us (学生提前结束、缩短周数或取消), stored as a negative school payment (user decision 2026-12-03).</summary>
    public const string SchoolRefundStage = "学校退回";
    private static readonly string[] AdjustmentKinds = { "报销", "补贴", "代扣", "借款扣回", "上月结转", "其他" };
    private static readonly HashSet<string> Currencies = new(StringComparer.OrdinalIgnoreCase) { "CNY", "USD", "PHP", "EUR", "GBP", "SGD", "MYR" };
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    /// <summary>PaidByName of a month loaded from an employee's own pay sheet (owner request 2026-12-04).</summary>
    public const string SheetImporter = "工资表导入";
    /// <summary>Key prefix of a sheet line that paid an order's deposit commission.</summary>
    private const string SheetPrepaidPrefix = "sheet-prepay:";

    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;

    private readonly EmployeeNotifier _notifier;

    public PayrollController(AppDbContext context, UserManager<SchoolUser> userManager, IConfiguration configuration, IWebHostEnvironment environment,
      EmployeeNotifier notifier)
    {
      _notifier = notifier;
      _context = context;
      _userManager = userManager;
      _configuration = configuration;
      _environment = environment;
    }

    // ----- rules -----

    [Authorize(Roles = "Admin,Manager")]
    [HttpGet("rules")]
    public async Task<ActionResult<IList<FinanceRuleDTO>>> GetRules(CancellationToken cancellationToken)
    {
      var query = _context.FinanceRules.AsNoTracking();
      if (!SeesAll())
      {
        // Per-person rules are pay (base salary, commission rates): 管理 sees only their own.
        var me = await CurrentUserIdAsync() ?? "";
        query = query.Where(x => x.EmployeeUserId == null || x.EmployeeUserId == me);
      }
      var rules = await query.OrderBy(x => x.Kind).ThenBy(x => x.EmployeeUserId).ThenBy(x => x.Key)
        .ThenByDescending(x => x.EffectiveFrom).ToListAsync(cancellationToken);
      var names = await EmployeeNamesAsync(rules.Select(x => x.EmployeeUserId), cancellationToken);
      return Ok(rules.Select(x => new FinanceRuleDTO
      {
        Id = x.Id, Kind = x.Kind, EmployeeUserId = x.EmployeeUserId, EmployeeName = x.EmployeeUserId == null ? null : names.GetValueOrDefault(x.EmployeeUserId),
        Key = x.Key, Value = x.Value, EffectiveFrom = x.EffectiveFrom, Note = x.Note, CreatedByName = x.CreatedByName,
        CreatedAt = DateTime.SpecifyKind(x.CreatedAt, DateTimeKind.Utc),
      }).ToList());
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("rules")]
    public async Task<IActionResult> AddRule([FromBody] SaveFinanceRuleDTO request, CancellationToken cancellationToken)
    {
      if (!FinanceRuleKinds.All.Contains(request.Kind)) return BadRequest("规则类型无效。");
      var perEmployee = FinanceRuleKinds.PerEmployee.Contains(request.Kind);
      if (perEmployee && !SeesAll()) return StatusCode(StatusCodes.Status403Forbidden, OwnerOnlyPayRules);
      var keyed = FinanceRuleKinds.Keyed.Contains(request.Kind);
      var employee = perEmployee ? Clean(request.EmployeeUserId) : null;
      var key = keyed ? Clean(request.Key) : null;
      if (perEmployee && (employee == null || await _userManager.FindByIdAsync(employee) == null)) return BadRequest("请选择员工。");
      if (keyed && key == null) return BadRequest("请填写适用范围。");
      if (request.EffectiveFrom == default) return BadRequest("请选择生效日期。");
      if (request.Value < 0) return BadRequest("数值不能是负数。");
      if (request.Kind is FinanceRuleKinds.Staged or FinanceRuleKinds.NoCommission && request.Value is not (0 or 1)) return BadRequest("开关只能是是或否。");
      if (request.Kind is FinanceRuleKinds.OfflineRate or FinanceRuleKinds.OnlinePartnerRate or FinanceRuleKinds.AssistantOnlineRate
        or FinanceRuleKinds.AssistantFixedCourseRate or FinanceRuleKinds.AssistantOnlineFactor or FinanceRuleKinds.PartnerCostRate && request.Value > 1) return BadRequest("比例请填 0 到 1 之间的小数，例如 51% 填 0.51。");
      if (await _context.FinanceRules.AnyAsync(x => x.Kind == request.Kind && x.EmployeeUserId == employee && x.Key == key
        && x.EffectiveFrom == request.EffectiveFrom.Date, cancellationToken)) return Conflict("同一天已经有这条规则，请删除后重新添加。");

      var rule = new FinanceRule
      {
        Id = Guid.NewGuid(), Kind = request.Kind, EmployeeUserId = employee, Key = key, Value = request.Value,
        EffectiveFrom = request.EffectiveFrom.Date, Note = Clean(request.Note), CreatedByName = await CurrentUserNameAsync(), CreatedAt = DateTime.UtcNow,
      };
      _context.FinanceRules.Add(rule);
      new ChangeLog(_context, User).Field(LogRule, rule.Id.ToString(), null, "新增规则", null, await RuleTextAsync(rule));
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new { rule.Id });
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpDelete("rules/{id:guid}")]
    public async Task<IActionResult> DeleteRule(Guid id, CancellationToken cancellationToken)
    {
      var rule = await _context.FinanceRules.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (rule == null) return NotFound();
      if (rule.EmployeeUserId != null && !SeesAll()) return StatusCode(StatusCodes.Status403Forbidden, OwnerOnlyPayRules);
      if (await _context.PayrollRuns.AnyAsync(x => string.Compare(x.Month, rule.EffectiveFrom.ToString("yyyy-MM")) >= 0, cancellationToken))
      {
        return BadRequest("这条规则生效以后已经发过工资，不能删除。请新增一条更晚生效的规则来改。");
      }
      new ChangeLog(_context, User).Field(LogRule, rule.Id.ToString(), null, "删除规则", await RuleTextAsync(rule), null);
      _context.FinanceRules.Remove(rule);
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    // ----- school payments -----

    /// <summary>
    /// Marks a 付学校申请 paid by this payment. When the school account has not changed since the request was made, paying it
    /// verifies the account, so later requests to it no longer show the new-account warning.
    /// </summary>
    private void MarkRequestPaid(SchoolPaymentRequest? paidRequest, SchoolPayment payment, DateTime now, bool verifyAccount = true)
    {
      if (paidRequest == null) return;
      paidRequest.Status = "Paid";
      paidRequest.SchoolPaymentId = payment.Id;
      paidRequest.ReviewedByName = payment.CreatedByName;
      paidRequest.ReviewedAt = now;
      var account = paidRequest.SchoolPayeeAccount;
      if (verifyAccount && account != null && account.VerifiedAt == null && SchoolPayeeAccountsController.Format(account) == paidRequest.PayeeAccountSnapshot)
      {
        account.VerifiedByName = payment.CreatedByName;
        account.VerifiedAt = now;
      }
    }

    /// <summary>Seen by the owner, 管理 and the order's 主顾问 (see MoneyRights.CanSeeSchoolMoneyAsync).</summary>
    [HttpGet("school-payments")]
    public async Task<ActionResult<IList<SchoolPaymentDTO>>> GetSchoolPayments([FromQuery] Guid applicationId, CancellationToken cancellationToken)
    {
      var visibleOrder = await _context.StudentApplications.AsNoTracking().FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (visibleOrder == null) return NotFound();
      if (!await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, visibleOrder, cancellationToken)) return Forbid();
      var payments = await _context.SchoolPayments.AsNoTracking().Where(x => x.StudentApplicationId == applicationId)
        .OrderBy(x => x.Date).ThenBy(x => x.CreatedAt).ToListAsync(cancellationToken);
      var ledgerIds = payments.Where(x => x.LedgerEntryId != null).Select(x => x.LedgerEntryId!.Value).ToList();
      var numbers = await _context.LedgerEntries.AsNoTracking().Where(x => ledgerIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, x => x.Number, cancellationToken);
      var balanceIds = payments.Where(x => x.FinanceBalanceId != null).Select(x => x.FinanceBalanceId!.Value).ToList();
      var balances = await _context.FinanceBalances.AsNoTracking().Where(x => balanceIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, x => x.Number, cancellationToken);
      return Ok(payments.Select(x => ToDto(x, x.LedgerEntryId is Guid id ? numbers.GetValueOrDefault(id) : null,
        x.FinanceBalanceId is Guid balanceId ? balances.GetValueOrDefault(balanceId) : null)).ToList());
    }

    /// <summary>
    /// Pays a school (user decision 2026-12-03): the owner, or an employee the owner opened school payments to. With
    /// SchoolPaymentRequestId it pays the 主顾问's 付学校申请, which then shows as paid. A payment may use money schools hold for
    /// us (Offsets: 在校佣金, 学校可抵扣余额, any student's) on top of the bank transfer (Amount, with its proof); each
    /// part is its own school payment row, and each balance use names the student and fee it paid.
    /// </summary>
    [HttpPost("school-payments")]
    [RequestSizeLimit(MoneyFiles.MaxBytes + 1024 * 1024)]
    public async Task<ActionResult<SchoolPaymentDTO>> AddSchoolPayment([FromForm] SaveSchoolPaymentDTO request, IFormFile? proof, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var order = await _context.StudentApplications.Include(x => x.School).FirstOrDefaultAsync(x => x.Id == request.StudentApplicationId, cancellationToken);
      if (order == null) return NotFound();
      if (!await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, order, cancellationToken)) return Forbid();
      var schoolRefund = request.Stage == SchoolRefundStage;
      // An employee the owner opened school payments to pays a 主顾问's request, never their own (user decision 2026-12-03); money a
      // school sends back is recorded directly.
      if (!User.IsInRole("Admin") && !schoolRefund && request.SchoolPaymentRequestId == null)
        return StatusCode(403, "请按顾问提交的付学校申请付款；没有申请的付款只有老板能直接登记。");
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, request.Date, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      if (!SchoolStages.Contains(request.Stage)) return BadRequest("款项类型无效。");
      if (request.Date == default) return BadRequest("请选择付款日期。");

      List<SchoolPaymentOffsetDTO> offsets;
      try
      {
        offsets = string.IsNullOrWhiteSpace(request.Offsets) ? new() : JsonSerializer.Deserialize<List<SchoolPaymentOffsetDTO>>(request.Offsets, JsonOptions) ?? new();
      }
      catch (JsonException)
      {
        return BadRequest("余额抵扣的格式不对。");
      }
      var cashAmount = request.Amount;
      // The older form sent one balance as FinanceBalanceId with the whole amount.
      if (request.FinanceBalanceId is Guid single)
      {
        offsets.Add(new SchoolPaymentOffsetDTO { FinanceBalanceId = single, Amount = request.Amount, CnyEstimate = request.CnyEstimate });
        cashAmount = 0;
      }
      if (schoolRefund && (request.SchoolPaymentRequestId != null || offsets.Count > 0)) return BadRequest("学校退回的钱直接登记，不关联付学校申请或余额。");
      if (cashAmount < 0 || offsets.Any(x => x.Amount <= 0)) return BadRequest("金额必须大于 0。");
      if (cashAmount == 0 && offsets.Count == 0) return BadRequest("请填写转账金额，或选择要抵扣的余额。");
      if (cashAmount > 0 && proof == null) return BadRequest(schoolRefund ? "请上传学校退款的到账截图或银行回单。" : "请上传付款凭证（银行回单、汇款水单或转账截图）。");

      SchoolPaymentRequest? paidRequest = null;
      if (request.SchoolPaymentRequestId is Guid requestId)
      {
        paidRequest = await _context.SchoolPaymentRequests.Include(x => x.SchoolPayeeAccount)
          .FirstOrDefaultAsync(x => x.Id == requestId && x.StudentApplicationId == order.Id, cancellationToken);
        if (paidRequest == null) return BadRequest("找不到这条付学校申请。");
        if (paidRequest.Status != "Pending") return BadRequest("这条付学校申请已经付过或已退回。");
        var selfError = MoneyRights.SelfCheck(User, paidRequest.SubmittedByUserId, "付学校申请");
        if (selfError != null) return StatusCode(403, selfError);
        if (cashAmount > 0 && !paidRequest.CurrencyCode.Equals(request.CurrencyCode.Trim(), StringComparison.OrdinalIgnoreCase))
          return BadRequest($"付学校申请是{ChangeLog.CurrencyName(paidRequest.CurrencyCode)}，转账币种要一致。");
      }
      var currency = request.CurrencyCode.Trim().ToUpperInvariant();
      decimal? actual = null, estimate = null;
      if (cashAmount > 0)
      {
        if (!Currencies.Contains(currency)) return BadRequest("币种无效。");
        actual = currency == "CNY" ? cashAmount : request.CnyActual;
        estimate = currency == "CNY" ? cashAmount : request.CnyEstimate ?? actual;
        if (estimate is not > 0) return BadRequest("外币付款请填写暂估人民币（按当天汇率），或实际扣款人民币。");
        if (actual is <= 0) return BadRequest("实际扣款人民币必须大于 0。");
      }

      var now = DateTime.UtcNow;
      var createdBy = await CurrentUserNameAsync();
      var rows = new List<(SchoolPayment Payment, FinanceBalance Balance)>();
      foreach (var offset in offsets)
      {
        var balance = await _context.FinanceBalances.Include(x => x.Uses).FirstOrDefaultAsync(x => x.Id == offset.FinanceBalanceId, cancellationToken);
        if (balance == null || balance.Closed) return BadRequest("找不到要抵扣的余额，或者它已关闭。");
        var amount = decimal.Round(offset.Amount, 2);
        var remaining = balance.OriginalAmount - balance.Uses.Sum(x => x.Amount) - rows.Where(x => x.Balance.Id == balance.Id).Sum(x => x.Payment.Amount);
        if (amount > remaining) return BadRequest($"{balance.Number} 只剩 {ChangeLog.Money(remaining, balance.CurrencyCode)}，不够抵扣。");
        var balanceCurrency = balance.CurrencyCode.ToUpperInvariant();
        // A use is worth its share of the yuan the money came in at (from a direct payment: the day's rate when the student paid the school).
        decimal? cny = balanceCurrency == "CNY" ? amount
          : balance.CnyValue is decimal value && balance.OriginalAmount > 0 ? decimal.Round(value * amount / balance.OriginalAmount, 2) : null;
        var cnyEstimate = cny ?? offset.CnyEstimate;
        if (cnyEstimate is not > 0) return BadRequest($"{balance.Number} 没有人民币价值，请按当天汇率填写抵扣部分的暂估人民币。");
        rows.Add((new SchoolPayment
        {
          Id = Guid.NewGuid(), StudentApplicationId = order.Id, Date = request.Date.Date, Stage = request.Stage, Amount = amount,
          CurrencyCode = balanceCurrency, CnyEstimate = decimal.Round(cnyEstimate.Value, 2), CnyActual = cny,
          RateDate = balanceCurrency == "CNY" ? null : cny != null ? balance.Date : request.RateDate?.Date ?? now.Date,
          Note = Clean(request.Note), CreatedByName = createdBy, CreatedAt = now, FinanceBalanceId = balance.Id,
        }, balance));
      }

      // 学校退回 is stored negative, so every sum of school cost (commissions, overview, the school bill check) takes it off.
      var sign = schoolRefund ? -1m : 1m;
      SchoolPayment? cash = null;
      LedgerEntry? ledger = null;
      MoneyFile? savedProof = null;
      if (cashAmount > 0)
      {
        var paymentId = Guid.NewGuid();
        var (proofError, file) = await MoneyFiles.SaveAsync(_configuration, _environment, $"{order.Id:N}/school-payments/{paymentId:N}", proof,
          schoolRefund ? "学校退款凭证" : "付款凭证", cancellationToken);
        if (proofError != null) return BadRequest(proofError);
        savedProof = file;
        cash = new SchoolPayment
        {
          Id = paymentId, StudentApplicationId = order.Id, Date = request.Date.Date, Stage = request.Stage, Amount = sign * decimal.Round(cashAmount, 2),
          CurrencyCode = currency, CnyEstimate = sign * decimal.Round(estimate!.Value, 2), RateDate = currency == "CNY" ? null : request.RateDate?.Date ?? now.Date,
          CnyActual = actual == null ? null : sign * decimal.Round(actual.Value, 2), Account = Clean(request.Account), Note = Clean(request.Note),
          CreatedByName = createdBy, CreatedAt = now,
          ProofFileName = savedProof?.OriginalName, ProofFilePath = savedProof?.RelativePath, ProofContentType = savedProof?.ContentType,
        };
        ledger = new LedgerEntry
        {
          Id = Guid.NewGuid(),
          Number = await OrderNumbers.NextAsync(_context.LedgerEntries.Select(x => (string?)x.Number), OrderNumbers.LedgerPrefix, 5, cancellationToken),
          Date = cash.Date, StudentApplicationId = order.Id, SchoolPaymentId = cash.Id, BusinessType = "线下游学", EntryType = schoolRefund ? "学校退款" : "学校付款",
          Stage = cash.Stage, Amount = Math.Abs(cash.Amount), CurrencyCode = currency, Account = cash.Account, Counterparty = order.School?.Name,
          Note = cash.Note, CreatedByUserId = await CurrentUserIdAsync(), CreatedByName = createdBy, CreatedAt = now,
        };
        ApplyCny(ledger, cash);
        cash.LedgerEntryId = ledger.Id;
        _context.SchoolPayments.Add(cash);
        _context.LedgerEntries.Add(ledger);
        new ChangeLog(_context, User).Field(LogSchool, cash.Id.ToString(), order.Id, schoolRefund ? "登记学校退回" : "登记付学校款", null, SchoolText(cash));
      }
      var studentLabel = $"{order.OrderNumber} {order.StudentFirstName} {order.StudentLastName}".Trim();
      foreach (var (payment, balance) in rows)
      {
        // 余额抵扣 is not a cash expense: record the use on the balance instead of a ledger row (finance requirement).
        _context.SchoolPayments.Add(payment);
        _context.FinanceBalanceUses.Add(new FinanceBalanceUse
        {
          Id = Guid.NewGuid(), FinanceBalanceId = balance.Id, Date = payment.Date, Amount = payment.Amount, StudentApplicationId = order.Id,
          SchoolPaymentId = payment.Id, Note = $"抵扣 {studentLabel} 的{payment.Stage}", CreatedByName = createdBy, CreatedAt = now,
        });
        new ChangeLog(_context, User).Field(LogSchool, payment.Id.ToString(), order.Id, "余额抵扣付学校款", null, $"{SchoolText(payment)} · {balance.Number}");
      }
      // The account counts as paid to (verified) only when money was actually sent to it.
      MarkRequestPaid(paidRequest, cash ?? rows[0].Payment, now, verifyAccount: cash != null);
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        MoneyFiles.Delete(_configuration, _environment, savedProof?.RelativePath);
        throw;
      }
      if (paidRequest != null)
      {
        _notifier.Resolve(Topics.SchoolRequest(paidRequest.Id), User);
        _notifier.Send(Recipients.Users(paidRequest.SubmittedByUserId, order.ConsultantUserId), new Notice(NoticeCategory.Money, "school-request-paid",
          $"学校款已付：{NoticeText.Order(order)} {paidRequest.Stage} {NoticeText.Money(paidRequest.Amount, paidRequest.CurrencyCode)}",
          NoticeText.School(order), AdminLinks.OrderSchoolRequest(order.Id, paidRequest.Id)), User);
      }
      return cash != null ? Ok(ToDto(cash, ledger!.Number, null)) : Ok(ToDto(rows[0].Payment, null, rows[0].Balance.Number));
    }

    /// <summary>Fills in (or corrects) the yuan actually deducted, the account or the note; the ledger row follows.</summary>
    [HttpPut("school-payments/{id:guid}")]
    public async Task<ActionResult<SchoolPaymentDTO>> UpdateSchoolPayment(Guid id, [FromBody] SaveSchoolPaymentDTO request, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var payment = await _context.SchoolPayments.Include(x => x.StudentApplication).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (payment == null) return NotFound();
      if (!await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, payment.StudentApplication!, cancellationToken)) return Forbid();
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, payment.Date, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      if (payment.StudentPaymentId != null) return BadRequest("这笔是学生直付学校时按中介金额自动记的，要改请在订单的收款记录上改中介金额。");
      if (request.CnyActual is <= 0) return BadRequest("实际扣款人民币必须大于 0。");
      var before = SchoolText(payment);
      var sign = payment.Stage == SchoolRefundStage ? -1m : 1m;
      if (payment.CurrencyCode != "CNY") payment.CnyActual = request.CnyActual == null ? null : sign * decimal.Round(request.CnyActual.Value, 2);
      payment.Account = Clean(request.Account);
      payment.Note = Clean(request.Note);
      var ledger = await _context.LedgerEntries.FirstOrDefaultAsync(x => x.Id == payment.LedgerEntryId, cancellationToken);
      if (ledger != null)
      {
        ApplyCny(ledger, payment);
        ledger.Account = payment.Account;
        ledger.Note = payment.Note;
      }
      new ChangeLog(_context, User).Field(LogSchool, payment.Id.ToString(), payment.StudentApplicationId, "修改付学校款", before, SchoolText(payment));
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(payment, ledger?.Number, null));
    }

    [HttpDelete("school-payments/{id:guid}")]
    public async Task<IActionResult> DeleteSchoolPayment(Guid id, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var payment = await _context.SchoolPayments.Include(x => x.StudentApplication).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (payment == null) return NotFound();
      if (!await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, payment.StudentApplication!, cancellationToken)) return Forbid();
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, payment.Date, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      if (payment.StudentPaymentId != null) return BadRequest("这笔是学生直付学校时按中介金额自动记的，要改请在订单的收款记录上改中介金额。");
      // A deleted payment puts its 付学校申请 back in the queue, so the request is never shown as paid without a payment.
      foreach (var paidRequest in await _context.SchoolPaymentRequests.Where(x => x.SchoolPaymentId == payment.Id).ToListAsync(cancellationToken))
      {
        paidRequest.Status = "Pending";
        paidRequest.SchoolPaymentId = null;
        paidRequest.ReviewedByName = null;
        paidRequest.ReviewedAt = null;
      }
      var ledger = await _context.LedgerEntries.FirstOrDefaultAsync(x => x.Id == payment.LedgerEntryId, cancellationToken);
      new ChangeLog(_context, User).Field(LogSchool, payment.Id.ToString(), payment.StudentApplicationId, "删除付学校款",
        $"{SchoolText(payment)}{(ledger == null ? "" : $" · 流水 {ledger.Number}")}", null);
      if (ledger != null) _context.LedgerEntries.Remove(ledger);
      _context.FinanceBalanceUses.RemoveRange(await _context.FinanceBalanceUses.Where(x => x.SchoolPaymentId == payment.Id).ToListAsync(cancellationToken));
      _context.SchoolPayments.Remove(payment);
      await _context.SaveChangesAsync(cancellationToken);
      MoneyFiles.Delete(_configuration, _environment, payment.ProofFilePath);
      return NoContent();
    }

    /// <summary>Adds or replaces the proof of a school payment (for payments recorded before proofs were required, or a wrong file).</summary>
    [HttpPost("school-payments/{id:guid}/proof")]
    [RequestSizeLimit(MoneyFiles.MaxBytes + 1024 * 1024)]
    public async Task<ActionResult<SchoolPaymentDTO>> UploadSchoolPaymentProof(Guid id, IFormFile? proof, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var payment = await _context.SchoolPayments.Include(x => x.StudentApplication).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (payment == null) return NotFound();
      if (!await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, payment.StudentApplication!, cancellationToken)) return Forbid();
      if (payment.ProofFilePath != null)
      {
        var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, payment.Date, cancellationToken);
        if (closedError != null) return StatusCode(403, closedError);
      }
      var (error, file) = await MoneyFiles.SaveAsync(_configuration, _environment, $"{payment.StudentApplicationId:N}/school-payments/{payment.Id:N}", proof, "付款凭证", cancellationToken);
      if (error != null) return BadRequest(error);
      var previous = payment.ProofFilePath;
      new ChangeLog(_context, User).Field(LogSchool, payment.Id.ToString(), payment.StudentApplicationId, "付款凭证", payment.ProofFileName, file!.OriginalName);
      payment.ProofFileName = file.OriginalName;
      payment.ProofFilePath = file.RelativePath;
      payment.ProofContentType = file.ContentType;
      await _context.SaveChangesAsync(cancellationToken);
      MoneyFiles.Delete(_configuration, _environment, previous);
      var ledger = payment.LedgerEntryId == null ? null : await _context.LedgerEntries.AsNoTracking().Where(x => x.Id == payment.LedgerEntryId).Select(x => x.Number).FirstOrDefaultAsync(cancellationToken);
      return Ok(ToDto(payment, ledger, null));
    }

    [HttpGet("school-payments/{id:guid}/proof")]
    public async Task<IActionResult> DownloadSchoolPaymentProof(Guid id, CancellationToken cancellationToken)
    {
      var payment = await _context.SchoolPayments.AsNoTracking().Include(x => x.StudentApplication).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (payment?.ProofFilePath == null) return NotFound();
      if (!await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, payment.StudentApplication!, cancellationToken)) return Forbid();
      var path = MoneyFiles.Resolve(_configuration, _environment, payment.ProofFilePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, payment.ProofContentType ?? "application/octet-stream", payment.ProofFileName ?? "proof");
    }

    // ----- payroll -----

    [HttpGet("payroll")]
    public async Task<ActionResult<PayrollMonthDTO>> GetPayroll([FromQuery] string? month, CancellationToken cancellationToken)
    {
      if (!TryMonth(month, out var target)) return BadRequest("月份格式应为 2026-12。");
      var state = await LoadAsync(cancellationToken);
      var seesAll = SeesAll();
      var me = await CurrentUserIdAsync();
      var employees = seesAll ? await EmployeesAsync(cancellationToken) : new Dictionary<string, string> { [me ?? ""] = await CurrentUserNameAsync() ?? "我" };

      var result = new PayrollMonthDTO { Month = target, StartMonth = state.StartMonth };
      foreach (var (userId, name) in employees)
      {
        var summary = Summarize(state, userId, name, target);
        if (seesAll && summary.Lines.Count == 0 && summary.Status == "待发") continue;
        result.Employees.Add(summary);
      }
      if (seesAll)
      {
        // An order whose latest activity is before the start month was settled in the pay sheets; its old gaps no longer matter.
        result.Issues = state.Issues.Where(x => x.Month == null || string.CompareOrdinal(x.Month, state.StartMonth) >= 0).Select(x => new CommissionIssueDTO { OrderId = x.OrderId, OrderNumber = x.OrderNumber, Online = x.Online, Message = x.Message }).ToList();
        result.ReferralFees = await ReferralFeesAsync(target, cancellationToken);
      }
      return Ok(result);
    }

    // Salaries: the owner sees and pays everyone; 管理, 顾问 and 助理顾问 see only their own (user decision 2026-12-02).
    [Authorize(Roles = "Admin")]
    [HttpPost("payroll/{userId}/{month}/pay")]
    public async Task<ActionResult<PayrollSummaryDTO>> Pay(string userId, string month, [FromBody] PayPayrollDTO? request, CancellationToken cancellationToken)
    {
      if (!TryMonth(month, out var target)) return BadRequest("月份格式应为 2026-12。");
      if (string.CompareOrdinal(target, RuleBook.Month(ChinaToday())) > 0) return BadRequest("还没到这个月，不能发工资。");
      if (await _context.PayrollRuns.AnyAsync(x => x.EmployeeUserId == userId && x.Month == target, cancellationToken)) return BadRequest("这个月已经发过。");
      var state = await LoadAsync(cancellationToken);
      var name = (await EmployeeNamesAsync(new[] { userId }, cancellationToken)).GetValueOrDefault(userId) ?? userId;
      var summary = Summarize(state, userId, name, target);
      if (summary.Lines.Count == 0) return BadRequest("这个月没有待发的项目。");

      var now = DateTime.UtcNow;
      var payer = await CurrentUserNameAsync();
      var run = new PayrollRun
      {
        Id = Guid.NewGuid(), EmployeeUserId = userId, Month = target, Total = summary.Total, PaidAmount = Math.Max(0, summary.Total),
        ItemsJson = JsonSerializer.Serialize(summary.Lines, Json), PaidByName = payer, PaidAt = now,
      };
      _context.PayrollRuns.Add(run);
      if (run.PaidAmount > 0)
      {
        // 实发以工资付款流水为准 (finance requirement): the amount paid out is a ledger row.
        var ledger = new LedgerEntry
        {
          Id = Guid.NewGuid(),
          Number = await OrderNumbers.NextAsync(_context.LedgerEntries.Select(x => (string?)x.Number), OrderNumbers.LedgerPrefix, 5, cancellationToken),
          Date = ChinaToday(), BusinessType = "工资", EntryType = "顾问工资付款", Stage = $"{target} 工资", Amount = run.PaidAmount, CurrencyCode = "CNY",
          CnyAmount = run.PaidAmount, Rate = 1m, Account = Clean(request?.Account), Counterparty = name, CreatedByUserId = await CurrentUserIdAsync(),
          CreatedByName = payer, CreatedAt = now,
        };
        _context.LedgerEntries.Add(ledger);
        run.LedgerEntryId = ledger.Id;
      }
      if (summary.Total < 0)
      {
        // Not enough to take back this month: the rest carries into next month (finance requirement).
        _context.PayrollAdjustments.Add(new PayrollAdjustment
        {
          Id = Guid.NewGuid(), EmployeeUserId = userId, Month = NextMonth(target), Kind = "上月结转", Amount = summary.Total,
          Note = $"{target} 结转", CreatedByName = payer, CreatedAt = now,
        });
      }
      new ChangeLog(_context, User).Field(LogPayroll, $"{userId}:{target}", null, $"工资已发 · {name} {target}", null,
        $"应发 ¥{summary.Total:#,0.##}，实发 ¥{Math.Max(0, summary.Total):#,0.##}");
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Send(Recipients.Users(userId), new Notice(NoticeCategory.Staff, "payroll-paid",
        $"你的 {target} 工资已发放：¥{Math.Max(0, summary.Total):#,0.##}", summary.Total < 0 ? "本月不足扣回的部分结转到下月。" : null,
        AdminLinks.Payroll), User);
      return Ok(Summarize(await LoadAsync(cancellationToken), userId, name, target));
    }

    /// <summary>
    /// One employee's year at a glance (owner request 2026-12-04, "让顾问能看到一目了然"): every month with what was paid, the past
    /// months still to pay, and the current month growing as students register. Employees see only their own; the owner anyone's.
    /// </summary>
    [HttpGet("payroll/overview")]
    public async Task<ActionResult<PayrollOverviewDTO>> Overview([FromQuery] string? userId, [FromQuery] int? year, CancellationToken cancellationToken)
    {
      var me = await CurrentUserIdAsync();
      var target = SeesAll() && !string.IsNullOrWhiteSpace(userId) ? userId.Trim() : me;
      if (target == null) return Forbid();
      var name = (await EmployeeNamesAsync(new[] { target }, cancellationToken)).GetValueOrDefault(target);
      if (name == null) return NotFound();
      var state = await LoadAsync(cancellationToken);
      var current = RuleBook.Month(ChinaToday());
      var shownYear = year is >= 2020 and <= 2100 ? year.Value : ChinaToday().Year;
      var result = new PayrollOverviewDTO { UserId = target, Name = name, Year = shownYear, StartMonth = state.StartMonth };
      decimal carried = 0;
      for (var m = 1; m <= 12; m++)
      {
        var month = $"{shownYear:0000}-{m:00}";
        if (string.CompareOrdinal(month, current) > 0) break;
        var run = state.Runs.FirstOrDefault(x => x.EmployeeUserId == target && x.Month == month);
        if (run != null)
        {
          carried = 0;
          result.Months.Add(new PayrollOverviewMonthDTO
          {
            Month = month, Status = "已发", Total = run.Total, PaidAmount = run.PaidAmount, PaidAt = DateTime.SpecifyKind(run.PaidAt, DateTimeKind.Utc),
            FromSheet = run.PaidByName == SheetImporter,
          });
          continue;
        }
        if (string.CompareOrdinal(month, state.StartMonth) < 0) continue;
        // The payroll page counts every unpaid month up to the chosen one; here each month shows only what it adds.
        var cumulative = Summarize(state, target, name, month).Total;
        result.Months.Add(new PayrollOverviewMonthDTO { Month = month, Status = month == current ? "本月累计" : "待发", Total = cumulative - carried });
        carried = cumulative;
      }
      return Ok(result);
    }

    /// <summary>
    /// Loads one month an employee was already paid from their own pay sheet, before the backend computed payroll (owner request
    /// 2026-12-04): the month shows as paid with the sheet's lines, and an order whose whole or final commission the sheet paid is never
    /// paid again. Loading the same month again replaces it; a month paid in the backend is never overwritten.
    /// </summary>
    [Authorize(Roles = "Admin")]
    [HttpPost("payroll/history")]
    public async Task<IActionResult> ImportHistory([FromBody] ImportPayrollHistoryDTO request, CancellationToken cancellationToken)
    {
      if (string.IsNullOrWhiteSpace(request.Month) || !TryMonth(request.Month, out var month)) return BadRequest("月份格式应为 2026-10。");
      var state = await LoadAsync(cancellationToken);
      if (string.CompareOrdinal(month, state.StartMonth) >= 0) return BadRequest($"{state.StartMonth} 起的工资由后台计算，只能导入之前已发的月份。");
      var userId = request.EmployeeUserId.Trim();
      var name = (await EmployeeNamesAsync(new[] { userId }, cancellationToken)).GetValueOrDefault(userId);
      if (name == null) return BadRequest("找不到这个员工。");
      var existing = await _context.PayrollRuns.FirstOrDefaultAsync(x => x.EmployeeUserId == userId && x.Month == month, cancellationToken);
      if (existing != null && existing.PaidByName != SheetImporter) return BadRequest("这个月已在后台发过工资，不能用工资表覆盖。");

      var orders = await _context.StudentApplications.AsNoTracking()
        .Where(x => x.ConsultantUserId == userId || x.AssistantUserId == userId)
        .Select(x => new { x.Id, x.OrderNumber, x.StudentFirstName, x.StudentLastName, x.StartDate, x.ConsultantUserId })
        .ToListAsync(cancellationToken);
      static string Plain(string? value) => new string((value ?? "").Where(char.IsLetter).ToArray()).ToLowerInvariant();
      var lines = new List<PayrollLineDTO>();
      int linked = 0, settles = 0;
      foreach (var (line, index) in request.Lines.Select((x, i) => (x, i)))
      {
        var student = Plain(line.Student);
        var byName = student.Length < 2 ? new() : orders.Where(o =>
        {
          var plain = Plain(o.StudentFirstName + o.StudentLastName);
          return plain.Length >= 2 && (student.Contains(plain) || plain.Contains(student));
        }).ToList();
        var sameStart = line.Start is DateTime start ? byName.Where(o => o.StartDate?.Date == start.Date).ToList() : new();
        var order = sameStart.Count == 1 ? sameStart[0] : byName.Count == 1 ? byName[0] : null;
        var key = $"sheet:{month}:{index + 1}";
        // Only a line matched by name and start date settles the order's commission.
        if (order != null && sameStart.Count == 1)
        {
          if (line.Settles)
          {
            key = order.ConsultantUserId == userId ? $"offline-final:{order.Id}" : $"offline-assistant:{order.Id}";
            settles++;
          }
          // A deposit commission the sheet paid: the order's final amount later deducts it (SheetPrepaidPrefix).
          else if (order.ConsultantUserId == userId) key = $"{SheetPrepaidPrefix}{order.Id}:{month}:{index + 1}";
        }
        if (order != null) linked++;
        lines.Add(new PayrollLineDTO
        {
          Key = key, Category = line.Category.Trim(), Label = line.Label.Trim(), Detail = Clean(line.Detail), Month = month, Amount = line.Amount,
          OrderId = order?.Id, OrderNumber = order?.OrderNumber,
        });
      }
      var total = lines.Sum(x => x.Amount);
      var paidAt = request.PaidAt ?? DateTime.ParseExact(NextMonth(month), "yyyy-MM", CultureInfo.InvariantCulture);
      if (existing == null)
      {
        existing = new PayrollRun { Id = Guid.NewGuid(), EmployeeUserId = userId, Month = month, ItemsJson = "[]", PaidByName = SheetImporter };
        _context.PayrollRuns.Add(existing);
      }
      existing.Total = total;
      existing.PaidAmount = request.PaidAmount;
      existing.ItemsJson = JsonSerializer.Serialize(lines, Json);
      existing.PaidByName = SheetImporter;
      existing.PaidAt = DateTime.SpecifyKind(paidAt, DateTimeKind.Utc);
      new ChangeLog(_context, User).Field(LogPayroll, $"{userId}:{month}", null, $"工资表导入 · {name} {month}", null,
        $"{lines.Count} 项，合计 ¥{total:#,0.##}，实发 ¥{request.PaidAmount:#,0.##}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new { month, name, lines = lines.Count, linked, settles, total });
    }

    /// <summary>Unlocks a paid month (Admin only, owner decision 2026-12-01); its items become unpaid again.</summary>
    [Authorize(Roles = "Admin")]
    [HttpDelete("payroll/{userId}/{month}")]
    public async Task<IActionResult> Unlock(string userId, string month, CancellationToken cancellationToken)
    {
      var run = await _context.PayrollRuns.FirstOrDefaultAsync(x => x.EmployeeUserId == userId && x.Month == month, cancellationToken);
      if (run == null) return NotFound();
      if (await _context.PayrollRuns.AnyAsync(x => x.EmployeeUserId == userId && string.Compare(x.Month, month) > 0, cancellationToken))
      {
        return BadRequest("后面的月份已经发过工资，请先解锁最近的月份。");
      }
      var next = NextMonth(month);
      var carry = await _context.PayrollAdjustments.Where(x => x.EmployeeUserId == userId && x.Month == next && x.Kind == "上月结转" && x.Note == $"{month} 结转")
        .ToListAsync(cancellationToken);
      _context.PayrollAdjustments.RemoveRange(carry);
      if (run.LedgerEntryId is Guid ledgerId)
      {
        var ledger = await _context.LedgerEntries.FirstOrDefaultAsync(x => x.Id == ledgerId, cancellationToken);
        if (ledger != null) _context.LedgerEntries.Remove(ledger);
      }
      _context.PayrollRuns.Remove(run);
      new ChangeLog(_context, User).Field(LogPayroll, $"{userId}:{month}", null, $"解锁工资 · {month}",
        $"已发 ¥{run.PaidAmount:#,0.##}（{run.PaidByName}）", "已解锁");
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("payroll/adjustments")]
    public async Task<IActionResult> AddAdjustment([FromBody] SavePayrollAdjustmentDTO request, CancellationToken cancellationToken)
    {
      if (!TryMonth(request.Month, out var target)) return BadRequest("月份格式应为 2026-12。");
      if (!AdjustmentKinds.Contains(request.Kind) || request.Kind == "上月结转") return BadRequest("项目类型无效。");
      if (request.Amount == 0) return BadRequest("请填写金额。");
      if (request.Kind is "代扣" or "借款扣回" && request.Amount > 0) request.Amount = -request.Amount;
      if (await _context.PayrollRuns.AnyAsync(x => x.EmployeeUserId == request.EmployeeUserId && string.Compare(x.Month, target) >= 0, cancellationToken))
      {
        return BadRequest("这个月（或之后）已经发过工资，请加到还没发的月份。");
      }
      var adjustment = new PayrollAdjustment
      {
        Id = Guid.NewGuid(), EmployeeUserId = request.EmployeeUserId, Month = target, Kind = request.Kind, Amount = decimal.Round(request.Amount, 2),
        Note = Clean(request.Note), CreatedByName = await CurrentUserNameAsync(), CreatedAt = DateTime.UtcNow,
      };
      _context.PayrollAdjustments.Add(adjustment);
      new ChangeLog(_context, User).Field(LogPayroll, $"{request.EmployeeUserId}:{target}", null, $"工资项目 · {request.Kind}", null,
        $"¥{adjustment.Amount:#,0.##} {adjustment.Note}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new { adjustment.Id });
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("payroll/adjustments/{id:guid}")]
    public async Task<IActionResult> DeleteAdjustment(Guid id, CancellationToken cancellationToken)
    {
      var adjustment = await _context.PayrollAdjustments.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (adjustment == null) return NotFound();
      if (adjustment.Kind == "上月结转") return BadRequest("上月结转由系统生成，解锁上个月工资时会一起取消。");
      if (await _context.PayrollRuns.AnyAsync(x => x.EmployeeUserId == adjustment.EmployeeUserId && string.Compare(x.Month, adjustment.Month) >= 0, cancellationToken))
      {
        return BadRequest("这个项目已经随工资发出，不能删除。");
      }
      new ChangeLog(_context, User).Field(LogPayroll, $"{adjustment.EmployeeUserId}:{adjustment.Month}", null, $"删除工资项目 · {adjustment.Kind}",
        $"¥{adjustment.Amount:#,0.##} {adjustment.Note}", null);
      _context.PayrollAdjustments.Remove(adjustment);
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    // ----- payroll computation -----

    private sealed record PayrollState(RuleBook Rules, string StartMonth, List<Entitlement> Items, List<CommissionIssue> Issues,
      List<PayrollAdjustment> Adjustments, List<PayrollRun> Runs);

    private async Task<PayrollState> LoadAsync(CancellationToken cancellationToken)
    {
      var rules = new RuleBook(await _context.FinanceRules.AsNoTracking().ToListAsync(cancellationToken));
      var (items, issues) = await CommissionEngine.ComputeAsync(_context, rules, cancellationToken);
      return new PayrollState(rules, rules.StartMonth(ChinaToday()), items, issues,
        await _context.PayrollAdjustments.AsNoTracking().ToListAsync(cancellationToken),
        await _context.PayrollRuns.AsNoTracking().ToListAsync(cancellationToken));
    }

    /// <param name="fromMonth">First month whose items count; the payroll page counts from the start month, so a month left unpaid carries on.</param>
    private static PayrollSummaryDTO Summarize(PayrollState state, string userId, string name, string month, string? fromMonth = null)
    {
      var from = fromMonth ?? state.StartMonth;
      var summary = new PayrollSummaryDTO { UserId = userId, Name = name, Status = "待发" };
      var run = state.Runs.FirstOrDefault(x => x.EmployeeUserId == userId && x.Month == month);
      if (run != null)
      {
        summary.Status = "已发";
        summary.PaidAmount = run.PaidAmount;
        summary.PaidAt = DateTime.SpecifyKind(run.PaidAt, DateTimeKind.Utc);
        summary.PaidByName = run.PaidByName;
        summary.Lines = JsonSerializer.Deserialize<List<PayrollLineDTO>>(run.ItemsJson, Json) ?? new();
      }
      else if (string.CompareOrdinal(month, state.StartMonth) >= 0)
      {
        var paid = new Dictionary<string, decimal>();
        // An order the employee's own pay sheet already paid in full (before the backend computed payroll) is settled: the sheet's
        // amount stands, so the backend neither pays it again nor adds a difference.
        var settled = new HashSet<string>();
        foreach (var earlier in state.Runs.Where(x => x.EmployeeUserId == userId))
        {
          foreach (var line in JsonSerializer.Deserialize<List<PayrollLineDTO>>(earlier.ItemsJson, Json) ?? new())
          {
            paid[line.Key] = paid.GetValueOrDefault(line.Key) + line.Amount;
            if (earlier.PaidByName == SheetImporter) settled.Add(line.Key);
          }
        }
        bool InRange(string m) => string.CompareOrdinal(m, from) >= 0 && string.CompareOrdinal(m, month) <= 0;
        // The final amount is the whole commission less what was prepaid. Before the start month the pay sheets paid the deposit
        // commission, sometimes a different amount than the engine's (a 全款 receipt, a capped or rounded prepayment), so the final
        // deducts what the sheet actually paid instead of the engine's own pre-start prepayment.
        var sheetPrepaid = state.Runs.Where(x => x.EmployeeUserId == userId && x.PaidByName == SheetImporter)
          .SelectMany(x => JsonSerializer.Deserialize<List<PayrollLineDTO>>(x.ItemsJson, Json) ?? new())
          .Where(x => x.OrderId != null && x.Key.StartsWith(SheetPrepaidPrefix, StringComparison.Ordinal))
          .GroupBy(x => x.OrderId!.Value).ToDictionary(g => g.Key, g => g.Sum(x => x.Amount));
        var enginePrepaidBefore = state.Items
          .Where(x => x.EmployeeUserId == userId && x.OrderId != null && x.Key.StartsWith("offline-prepay:", StringComparison.Ordinal)
            && string.CompareOrdinal(x.Month, state.StartMonth) < 0)
          .GroupBy(x => x.OrderId!.Value).ToDictionary(g => g.Key, g => g.Sum(x => x.Amount));
        var candidates = new List<PayrollLineDTO>();
        foreach (var item in state.Items.Where(x => x.EmployeeUserId == userId && InRange(x.Month)))
        {
          var amount = item.Amount;
          var detail = item.Detail;
          if (item.OrderId is Guid orderId && item.Key == $"offline-final:{orderId}" && sheetPrepaid.TryGetValue(orderId, out var sheet))
          {
            amount -= sheet - enginePrepaidBefore.GetValueOrDefault(orderId);
            detail += $"；工资表已预发 ¥{sheet:#,0.##}";
          }
          candidates.Add(new PayrollLineDTO
          {
            Key = item.Key, Category = item.Category, Label = item.Label, Detail = detail, Month = item.Month, Amount = amount,
            OrderId = item.OrderId, OrderNumber = item.OrderNumber, Online = item.Online,
          });
        }
        for (var m = from; string.CompareOrdinal(m, month) <= 0; m = NextMonth(m))
        {
          var monthStart = DateTime.ParseExact(m, "yyyy-MM", CultureInfo.InvariantCulture);
          var salary = state.Rules.Get(FinanceRuleKinds.BaseSalary, userId, null, monthStart);
          if (salary is > 0) candidates.Add(new PayrollLineDTO { Key = $"base:{m}", Category = "底薪", Label = $"{m} 底薪", Month = m, Amount = salary.Value });
        }
        foreach (var adjustment in state.Adjustments.Where(x => x.EmployeeUserId == userId && InRange(x.Month)))
        {
          candidates.Add(new PayrollLineDTO
          {
            Key = $"adjustment:{adjustment.Id}", Category = "调整", Label = adjustment.Kind, Detail = adjustment.Note, Month = adjustment.Month,
            Amount = adjustment.Amount, AdjustmentId = adjustment.Id,
          });
        }
        foreach (var candidate in candidates)
        {
          if (settled.Contains(candidate.Key)) continue;
          var already = paid.GetValueOrDefault(candidate.Key);
          var open = candidate.Amount - already;
          if (Math.Abs(open) < 0.005m) continue;
          if (already != 0) candidate.Label += $"（差额，已发 ¥{already:#,0.##}）";
          candidate.Amount = open;
          summary.Lines.Add(candidate);
        }
      }
      summary.BaseSalary = summary.Lines.Where(x => x.Category == "底薪").Sum(x => x.Amount);
      summary.OfflineMain = summary.Lines.Where(x => x.Category == "线下主顾问提成").Sum(x => x.Amount);
      summary.OfflineAssistant = summary.Lines.Where(x => x.Category == "线下助理提成").Sum(x => x.Amount);
      summary.Online = summary.Lines.Where(x => x.Category == "线上课程提成").Sum(x => x.Amount);
      summary.Adjustments = summary.Lines.Where(x => x.Category == "调整").Sum(x => x.Amount);
      summary.Total = summary.Lines.Sum(x => x.Amount);
      summary.Lines = summary.Lines.OrderBy(x => x.Category).ThenBy(x => x.Month).ThenBy(x => x.Label).ToList();
      return summary;
    }

    /// <summary>Referral fees of students who start in the month; paid with that month's payroll at the start of the next month.</summary>
    private async Task<IList<ReferralFeeDTO>> ReferralFeesAsync(string month, CancellationToken cancellationToken)
    {
      var start = DateTime.ParseExact(month, "yyyy-MM", CultureInfo.InvariantCulture);
      var end = start.AddMonths(1);
      return await _context.StudentApplications.AsNoTracking()
        .Where(x => x.ReferralFee > 0 && x.Status != "已取消" && x.StartDate >= start && x.StartDate < end)
        .OrderBy(x => x.StartDate)
        .Select(x => new ReferralFeeDTO
        {
          OrderId = x.Id, OrderNumber = x.OrderNumber, StudentName = ((x.StudentFirstName ?? "") + " " + (x.StudentLastName ?? "")).Trim(),
          ReferrerName = x.ReferrerName, Fee = x.ReferralFee ?? 0, Paid = x.ReferralFeePaid, StartDate = x.StartDate,
        })
        .ToListAsync(cancellationToken);
    }

    private async Task<Dictionary<string, string>> EmployeesAsync(CancellationToken cancellationToken)
    {
      var result = new Dictionary<string, string>();
      foreach (var role in new[] { "Admin", "Manager", "Staff" })
      {
        foreach (var user in await _userManager.GetUsersInRoleAsync(role))
        {
          var name = $"{user.FirstName} {user.LastName}".Trim();
          result[user.Id] = string.IsNullOrWhiteSpace(name) ? user.Email ?? "员工" : name;
        }
      }
      return result;
    }

    private async Task<Dictionary<string, string>> EmployeeNamesAsync(IEnumerable<string?> ids, CancellationToken cancellationToken)
    {
      var list = ids.Where(x => x != null).Select(x => x!).Distinct().ToList();
      return await _context.Users.AsNoTracking().Where(x => list.Contains(x.Id))
        .ToDictionaryAsync(x => x.Id, x => string.IsNullOrWhiteSpace((x.FirstName + " " + x.LastName).Trim()) ? (x.Email ?? "员工") : (x.FirstName + " " + x.LastName).Trim(), cancellationToken);
    }

    private async Task<string> RuleTextAsync(FinanceRule rule)
    {
      var name = rule.EmployeeUserId == null ? null : (await EmployeeNamesAsync(new[] { rule.EmployeeUserId }, CancellationToken.None)).GetValueOrDefault(rule.EmployeeUserId);
      return $"{rule.Kind}{(name == null ? "" : " · " + name)}{(rule.Key == null ? "" : " · " + rule.Key)} = {rule.Value:0.####}，{rule.EffectiveFrom:yyyy-MM-dd} 起";
    }

    private static void ApplyCny(LedgerEntry ledger, SchoolPayment payment)
    {
      // Ledger amounts are positive; the entry type (学校付款 out, 学校退款 in) gives the direction.
      var cny = Math.Abs(payment.CnyActual ?? payment.CnyEstimate);
      ledger.CnyAmount = cny;
      ledger.IsEstimate = payment.CnyActual == null;
      ledger.Rate = payment.CurrencyCode == "CNY" ? 1m : Math.Round(cny / Math.Abs(payment.Amount), 6);
      ledger.RateDate = payment.CurrencyCode == "CNY" ? null : payment.RateDate;
      ledger.RateSource = payment.CurrencyCode == "CNY" ? null : payment.CnyActual == null ? "实时汇率暂估" : "实际扣款";
    }

    private static SchoolPaymentDTO ToDto(SchoolPayment x, string? ledgerNumber, string? balanceNumber) => new()
    {
      Id = x.Id, StudentApplicationId = x.StudentApplicationId, Date = x.Date, Stage = x.Stage, Amount = x.Amount, CurrencyCode = x.CurrencyCode,
      CnyEstimate = x.CnyEstimate, RateDate = x.RateDate, CnyActual = x.CnyActual, Account = x.Account, Note = x.Note, LedgerNumber = ledgerNumber,
      FinanceBalanceId = x.FinanceBalanceId, BalanceNumber = balanceNumber,
      CreatedByName = x.CreatedByName, CreatedAt = DateTime.SpecifyKind(x.CreatedAt, DateTimeKind.Utc),
      ProofFileName = x.ProofFileName, ProofUrl = x.ProofFilePath == null ? null : $"/finance/school-payments/{x.Id}/proof",
    };

    private static string SchoolText(SchoolPayment x) =>
      $"{x.Stage} {ChangeLog.Money(x.Amount, x.CurrencyCode)} · {ChangeLog.Date(x.Date)} · "
      + (x.CnyActual != null ? $"实扣 ¥{x.CnyActual:#,0.##}" : $"暂估 ¥{x.CnyEstimate:#,0.##}") + $" · {x.Account ?? "未填账户"}";

    private static bool TryMonth(string? month, out string result)
    {
      if (string.IsNullOrWhiteSpace(month))
      {
        result = RuleBook.Month(ChinaToday());
        return true;
      }
      var ok = DateTime.TryParseExact(month.Trim(), "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed);
      result = ok ? RuleBook.Month(parsed) : "";
      return ok;
    }

    private static string NextMonth(string month) =>
      DateTime.ParseExact(month, "yyyy-MM", CultureInfo.InvariantCulture).AddMonths(1).ToString("yyyy-MM");

    private static DateTime ChinaToday() => DateTime.UtcNow.AddHours(8).Date;

    // Only the owner sees everyone's payroll and per-person pay rules (user decision 2026-12-02).
    private bool SeesAll() => User.IsInRole("Admin");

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

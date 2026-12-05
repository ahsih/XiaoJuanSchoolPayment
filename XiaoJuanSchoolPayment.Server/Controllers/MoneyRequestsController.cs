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
  /// 付学校申请 and 退款申请 (user decision 2026-12-03). Consultants ask; the owner, or an employee the owner opened the right to
  /// (MoneyRights), pays or refunds and confirms. A school payment request is paid through POST finance/school-payments with its
  /// id; a refund is confirmed here and writes the 学生退款 ledger row.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  public class MoneyRequestsController : ControllerBase
  {
    private const string LogSchoolRequest = "SchoolPaymentRequest";
    private const string LogRefund = "StudentRefund";
    private const string Pending = "Pending";
    private const string Returned = "Returned";
    private static readonly HashSet<string> SchoolStages = ["定金", "尾款", "全款", "违约金", "其他"];
    private static readonly HashSet<string> RefundMethods = ["原路退回", "微信", "支付宝", "银行转账", "其他"];
    /// <summary>User decision 2026-12-03: 多付退回 (overpaid or paid twice), 改付对公退回 (paid again to the company account), 取消报名退款.</summary>
    private static readonly HashSet<string> RefundKinds = ["多付退回", "改付对公退回", "取消报名退款", "其他"];
    private static readonly HashSet<string> Currencies = new(StringComparer.OrdinalIgnoreCase) { "CNY", "USD", "PHP", "EUR", "GBP", "SGD", "MYR" };
    /// <summary>
    /// Money a school holds for us (user decision 2026-12-03): 在校佣金 (also what a student paid the school above its 中介金额) and
    /// 学校可抵扣余额. Any 付学校款 at that school may use it, and the school may send what is left to us.
    /// </summary>
    public static readonly string[] SchoolHeldKinds = ["在校佣金", "学校可抵扣余额"];
    /// <summary>A commission collected in cash at the school (2026-12-04).</summary>
    public const string CashMethod = "现金";
    private const string DepositRule = "按公司规定，报名定金不退（入学前 4 周以上申请的，可以改期或保留一年）。";

    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;

    private readonly EmployeeNotifier _notifier;

    public MoneyRequestsController(AppDbContext context, UserManager<SchoolUser> userManager, IConfiguration configuration, IWebHostEnvironment environment,
      EmployeeNotifier notifier)
    {
      _notifier = notifier;
      _context = context;
      _userManager = userManager;
      _configuration = configuration;
      _environment = environment;
    }

    [HttpGet("finance/money-rights")]
    public async Task<ActionResult<MoneyRightsDTO>> GetMyRights(CancellationToken cancellationToken)
    {
      var rights = await MoneyRights.GetAsync(_context, User, cancellationToken);
      return Ok(new MoneyRightsDTO { Receipts = rights.Receipts, SchoolPayments = rights.SchoolPayments, Refunds = rights.Refunds });
    }

    /// <summary>Requests waiting for the signed-in employee, only of the kinds they may pay or confirm and on orders they can see.</summary>
    [HttpGet("finance/money-queue")]
    public async Task<ActionResult<MoneyQueueDTO>> GetQueue(CancellationToken cancellationToken)
    {
      var rights = await MoneyRights.GetAsync(_context, User, cancellationToken);
      var result = new MoneyQueueDTO();
      if (rights.SchoolPayments)
      {
        var requests = await _context.SchoolPaymentRequests.AsNoTracking()
          .Include(x => x.StudentApplication).ThenInclude(x => x!.School).Include(x => x.SchoolPayeeAccount)
          .Where(x => x.Status == Pending).OrderBy(x => x.DueDate ?? x.SubmittedAt).ToListAsync(cancellationToken);
        foreach (var request in requests)
        {
          if (await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, request.StudentApplication!, cancellationToken)) result.SchoolPaymentRequests.Add(ToDto(request));
        }
      }
      if (rights.Refunds)
      {
        var refunds = await _context.StudentRefunds.AsNoTracking()
          .Include(x => x.StudentApplication).ThenInclude(x => x!.School).Include(x => x.StudentPayment)
          .Where(x => x.Status == Pending).OrderBy(x => x.SubmittedAt).ToListAsync(cancellationToken);
        var userId = CurrentUserId();
        result.Refunds = refunds.Where(x => SeesOrder(x.StudentApplication!, userId)).Select(ToDto).ToList();
      }
      // 线上订单 (2026-12-05): refunds and 付合作方 requests on the online orders this employee can see.
      IQueryable<OnlineOrder> online = _context.OnlineOrders;
      if (!SeesAll()) online = online.Where(StudentOwnership.OnlineVisibleTo(CurrentUserId() ?? ""));
      var onlineIds = online.Select(x => x.Id);
      if (rights.Refunds)
      {
        var rows = await _context.OnlineOrderRefunds.AsNoTracking().Include(x => x.OnlineOrder).ThenInclude(x => x!.StudentProfile).Include(x => x.OnlineOrderPayment)
          .Where(x => x.Status == Pending && onlineIds.Contains(x.OnlineOrderId)).OrderBy(x => x.SubmittedAt).ToListAsync(cancellationToken);
        result.OnlineRefunds = rows.Select(x => OnlineOrdersController.ToRefundDto(x, x.OnlineOrder)).ToList();
      }
      if (rights.SchoolPayments)
      {
        var rows = await _context.OnlinePartnerPayments.AsNoTracking().Include(x => x.OnlineOrder).ThenInclude(x => x!.StudentProfile)
          .Where(x => x.Status == OnlinePartnerPayment.Pending && onlineIds.Contains(x.OnlineOrderId)).OrderBy(x => x.DueDate ?? x.SubmittedAt).ToListAsync(cancellationToken);
        var orderIds = rows.Select(x => x.OnlineOrderId).Distinct().ToList();
        var received = await OnlineReceivedAsync(orderIds, cancellationToken);
        result.PartnerPayments = rows.Select(x => OnlineOrdersController.ToPartnerDto(x, x.OnlineOrder, received.GetValueOrDefault(x.OnlineOrderId))).ToList();
      }
      return Ok(result);
    }

    /// <summary>Confirmed yuan received minus confirmed refunds per online order, for the payer to check a 付合作方 amount.</summary>
    private async Task<Dictionary<Guid, decimal>> OnlineReceivedAsync(List<Guid> orderIds, CancellationToken cancellationToken)
    {
      if (orderIds.Count == 0) return new();
      var rows = await _context.LedgerEntries.AsNoTracking()
        .Where(x => x.OnlineOrderId != null && orderIds.Contains(x.OnlineOrderId.Value) && (x.EntryType == "学生收款" || x.EntryType == "学生退款"))
        .Select(x => new { Id = x.OnlineOrderId!.Value, x.EntryType, x.CnyAmount }).ToListAsync(cancellationToken);
      return rows.GroupBy(x => x.Id).ToDictionary(g => g.Key, g => g.Sum(x => x.EntryType == "学生退款" ? -x.CnyAmount : x.CnyAmount));
    }

    // ----- 付学校申请 -----

    [HttpGet("student-applications/{applicationId:guid}/school-payment-requests")]
    public async Task<ActionResult<IList<SchoolPaymentRequestDTO>>> GetSchoolPaymentRequests(Guid applicationId, CancellationToken cancellationToken)
    {
      var order = await _context.StudentApplications.AsNoTracking().FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (order == null) return NotFound();
      if (!await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, order, cancellationToken)) return Forbid();
      var requests = await _context.SchoolPaymentRequests.AsNoTracking().Include(x => x.SchoolPayeeAccount)
        .Where(x => x.StudentApplicationId == applicationId).OrderByDescending(x => x.SubmittedAt).ToListAsync(cancellationToken);
      return Ok(requests.Select(ToDto).ToList());
    }

    /// <summary>The 主顾问 (or 管理/the owner) asks to pay the school from its agency invoice, which must be uploaded first.</summary>
    [HttpPost("student-applications/{applicationId:guid}/school-payment-requests")]
    public async Task<ActionResult<SchoolPaymentRequestDTO>> SubmitSchoolPaymentRequest(
      Guid applicationId, [FromBody] SubmitSchoolPaymentRequestDTO request, CancellationToken cancellationToken)
    {
      var order = await _context.StudentApplications.Include(x => x.School).FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (order == null) return NotFound();
      if (!await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, order, cancellationToken)) return Forbid();
      if (!SchoolStages.Contains(request.Stage)) return BadRequest("款项类型无效。");
      var currency = request.CurrencyCode.Trim().ToUpperInvariant();
      if (currency.Length != 3) return BadRequest("币种无效。");
      if (request.Amount <= 0) return BadRequest("金额必须大于 0。");
      if (!await _context.SchoolInvoiceFiles.AnyAsync(x => x.StudentApplicationId == applicationId, cancellationToken))
        return BadRequest("请先在“中介发票”里上传学校的中介发票，再提交付学校申请。");
      // 在校佣金抵扣 (2026-12-04): the 主顾问 may ask to pay part or all of it from a school's 在校佣金 (this school's, or another
      // school that pays for us); the payer's form starts from it and checks the balances again. When it pays everything, no bank
      // account is needed.
      var amount = decimal.Round(request.Amount, 2);
      var offset = request.OffsetAmount is > 0 ? decimal.Round(request.OffsetAmount.Value, 2) : 0m;
      var offsetHolder = offset > 0 ? Clean(request.OffsetHolder, 150) : null;
      if (offset > 0)
      {
        if (offsetHolder == null) return BadRequest("请选择用哪所学校的在校佣金抵扣。");
        if (offset > amount) return BadRequest("抵扣金额不能超过申请金额。");
        var available = SchoolCredit.Available(await SchoolCredit.LoadAsync(_context, offsetHolder, currency, cancellationToken));
        if (offset > available) return BadRequest($"{offsetHolder} 的在校佣金（{ChangeLog.CurrencyName(currency)}）现在只有 {ChangeLog.Money(available, currency)}。");
      }
      SchoolPayeeAccount? account = null;
      if (offset < amount || request.SchoolPayeeAccountId != null)
      {
        account = await _context.SchoolPayeeAccounts.FirstOrDefaultAsync(x => x.Id == request.SchoolPayeeAccountId, cancellationToken);
        if (account == null || account.IsArchived || account.SchoolId != order.SchoolId) return BadRequest("请选择这所学校的收款账户。");
      }

      var now = DateTime.UtcNow;
      var row = new SchoolPaymentRequest
      {
        Id = Guid.NewGuid(), StudentApplicationId = order.Id, Stage = request.Stage, Amount = amount,
        CurrencyCode = currency, DueDate = request.DueDate?.Date, SchoolPayeeAccountId = account?.Id, SchoolPayeeAccount = account,
        PayeeAccountSnapshot = account == null ? $"全部用 {offsetHolder} 在校佣金抵扣，不用转账" : SchoolPayeeAccountsController.Format(account),
        Note = Clean(request.Note, 500), Status = Pending, OffsetAmount = offset > 0 ? offset : null, OffsetHolder = offsetHolder,
        SubmittedByUserId = CurrentUserId(), SubmittedByName = await CurrentUserNameAsync(), SubmittedAt = now,
      };
      _context.SchoolPaymentRequests.Add(row);
      new ChangeLog(_context, User).Field(LogSchoolRequest, row.Id.ToString(), order.Id, "提交付学校申请", null, RequestText(row));
      await _context.SaveChangesAsync(cancellationToken);
      await SyncSchoolBillAsync(order, cancellationToken);
      _notifier.Send(Recipients.MoneyHandlers(MoneyRights.SchoolPayments, order.ConsultantUserId, order.AssistantUserId),
        new Notice(NoticeCategory.Money, "school-request-submitted",
          $"付学校申请待付款：{NoticeText.Order(order)} {row.Stage} {NoticeText.Money(row.Amount, row.CurrencyCode)}",
          string.Join(" · ", new[] { NoticeText.School(order), row.DueDate == null ? null : $"学校截止 {row.DueDate:yyyy-MM-dd}", $"{row.SubmittedByName} 提交" }
            .Where(part => !string.IsNullOrWhiteSpace(part))),
          AdminLinks.OrderSchoolRequest(order.Id, row.Id), Topics.SchoolRequest(row.Id)), User);
      return Ok(ToDto(row));
    }

    /// <summary>The payer sends a request back with a reason (wrong amount, wrong account); the 主顾问 then submits a new one.</summary>
    [HttpPost("student-applications/{applicationId:guid}/school-payment-requests/{requestId:guid}/return")]
    public async Task<ActionResult<SchoolPaymentRequestDTO>> ReturnSchoolPaymentRequest(
      Guid applicationId, Guid requestId, [FromBody] ReturnMoneyRequestDTO request, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var row = await _context.SchoolPaymentRequests.Include(x => x.StudentApplication).Include(x => x.SchoolPayeeAccount)
        .FirstOrDefaultAsync(x => x.Id == requestId && x.StudentApplicationId == applicationId, cancellationToken);
      if (row == null) return NotFound();
      if (!await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, row.StudentApplication!, cancellationToken)) return Forbid();
      if (row.Status != Pending) return BadRequest("只有待付款的申请可以退回。");
      var reason = Clean(request.Reason, 500);
      if (reason == null) return BadRequest("请填写退回原因。");
      row.Status = Returned;
      row.ReviewedByName = await CurrentUserNameAsync();
      row.ReviewedAt = DateTime.UtcNow;
      row.ReviewNote = reason;
      new ChangeLog(_context, User) { Reason = reason }.Field(LogSchoolRequest, row.Id.ToString(), applicationId, "付学校申请", $"待付款 · {RequestText(row)}", "退回修改");
      await _context.SaveChangesAsync(cancellationToken);
      await SyncSchoolBillAsync(row.StudentApplication!, cancellationToken);
      _notifier.Resolve(Topics.SchoolRequest(row.Id), User);
      _notifier.Send(Recipients.Users(row.SubmittedByUserId), new Notice(NoticeCategory.Money, "school-request-returned",
        $"付学校申请被退回：{NoticeText.Order(row.StudentApplication!)} {row.Stage} {NoticeText.Money(row.Amount, row.CurrencyCode)}",
        NoticeText.Reason(reason), AdminLinks.OrderSchoolRequest(applicationId, row.Id)), User);
      return Ok(ToDto(row));
    }

    /// <summary>Withdraws a request that is not paid: its submitter, 管理 or the owner.</summary>
    [HttpDelete("student-applications/{applicationId:guid}/school-payment-requests/{requestId:guid}")]
    public async Task<IActionResult> DeleteSchoolPaymentRequest(Guid applicationId, Guid requestId, CancellationToken cancellationToken)
    {
      var row = await _context.SchoolPaymentRequests.Include(x => x.StudentApplication)
        .FirstOrDefaultAsync(x => x.Id == requestId && x.StudentApplicationId == applicationId, cancellationToken);
      if (row == null) return NotFound();
      if (!await MoneyRights.CanSeeSchoolMoneyAsync(_context, User, row.StudentApplication!, cancellationToken)) return Forbid();
      if (row.Status == "Paid") return BadRequest("已付款的申请不能撤回；如付错，请先删除那笔付学校款。");
      if (!SeesAll() && row.SubmittedByUserId != CurrentUserId()) return StatusCode(403, "只有提交人、管理或老板可以撤回。");
      new ChangeLog(_context, User).Field(LogSchoolRequest, row.Id.ToString(), applicationId, "撤回付学校申请", RequestText(row), null);
      _context.SchoolPaymentRequests.Remove(row);
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.SchoolRequest(requestId), User);
      await SyncSchoolBillAsync(row.StudentApplication!, cancellationToken);
      return NoContent();
    }

    /// <summary>
    /// 学校账单应付 follows the school's invoices (user request 2026-12-03: the amount was typed twice): the sum of the order's
    /// requests that were not returned, when they share one currency. With no such request, or mixed currencies, it is left as is.
    /// </summary>
    private async Task SyncSchoolBillAsync(StudentApplication order, CancellationToken cancellationToken)
    {
      var active = await _context.SchoolPaymentRequests.AsNoTracking()
        .Where(x => x.StudentApplicationId == order.Id && x.Status != Returned).ToListAsync(cancellationToken);
      if (active.Count == 0 || active.Select(x => x.CurrencyCode).Distinct().Count() != 1) return;
      var amount = active.Sum(x => x.Amount);
      var currency = active[0].CurrencyCode;
      if (order.SchoolInvoiceAmount == amount && order.SchoolInvoiceCurrency == currency) return;
      var before = order.SchoolInvoiceAmount == null ? null : ChangeLog.Money(order.SchoolInvoiceAmount.Value, order.SchoolInvoiceCurrency ?? "USD");
      order.SchoolInvoiceAmount = amount;
      order.SchoolInvoiceCurrency = currency;
      new ChangeLog(_context, User).Field("StudentApplication", order.Id.ToString(), order.Id, "学校账单应付", before, ChangeLog.Money(amount, currency));
      await _context.SaveChangesAsync(cancellationToken);
    }

    // ----- 退款申请 -----

    [HttpGet("student-applications/{applicationId:guid}/refunds")]
    public async Task<ActionResult<IList<StudentRefundDTO>>> GetRefunds(Guid applicationId, CancellationToken cancellationToken)
    {
      var order = await _context.StudentApplications.AsNoTracking().FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (order == null) return NotFound();
      if (!SeesOrder(order, CurrentUserId())) return Forbid();
      var refunds = await _context.StudentRefunds.AsNoTracking().Include(x => x.StudentPayment)
        .Where(x => x.StudentApplicationId == applicationId).OrderByDescending(x => x.SubmittedAt).ToListAsync(cancellationToken);
      return Ok(refunds.Select(ToDto).ToList());
    }

    /// <summary>The order's 主顾问 or 助理顾问 (or 管理/the owner) asks to refund part or all of one confirmed payment.</summary>
    [HttpPost("student-applications/{applicationId:guid}/refunds")]
    public async Task<ActionResult<StudentRefundDTO>> SubmitRefund(Guid applicationId, [FromBody] SubmitStudentRefundDTO request, CancellationToken cancellationToken)
    {
      var order = await _context.StudentApplications.FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (order == null) return NotFound();
      if (!SeesOrder(order, CurrentUserId())) return Forbid();
      var payment = await _context.StudentPayments.FirstOrDefaultAsync(x => x.Id == request.StudentPaymentId && x.StudentApplicationId == applicationId, cancellationToken);
      if (payment == null || payment.ReviewStatus != "Confirmed") return BadRequest("请选择这个订单里一笔已确认到账的收款。");
      if (payment.PaidToSchool) return BadRequest("这笔钱是学生直接付给学校的，由学校退，不在这里登记。");
      var kind = (request.Kind ?? "").Trim();
      if (!RefundKinds.Contains(kind)) return BadRequest("请选择退款类型（多付退回、改付对公退回、取消报名退款或其他）。");
      if (!RefundMethods.Contains(request.Method)) return BadRequest("请选择退款方式。");
      var depositException = kind == "取消报名退款" && payment.PaymentType == "定金";
      if (depositException && !request.DepositException)
        return BadRequest($"{DepositRule}确需退定金，请勾选“定金例外”并写明原因，只有老板能确认。");
      var reason = Clean(request.Reason, 500);
      if (reason == null) return BadRequest("请填写退款原因。");
      var amount = decimal.Round(request.Amount, 2);
      if (amount <= 0) return BadRequest("退款金额必须大于 0。");
      var left = await RefundableAsync(payment, null, cancellationToken);
      if (amount > left) return BadRequest($"这笔收款最多还能退 {ChangeLog.Money(left, payment.CurrencyCode)}。");

      var now = DateTime.UtcNow;
      var row = new StudentRefund
      {
        Id = Guid.NewGuid(), StudentApplicationId = order.Id, StudentPaymentId = payment.Id, StudentPayment = payment, Amount = amount,
        CurrencyCode = payment.CurrencyCode.ToUpperInvariant(), Method = request.Method, Reason = reason, Status = Pending,
        Kind = kind, DepositException = depositException,
        SubmittedByUserId = CurrentUserId(), SubmittedByName = await CurrentUserNameAsync(), SubmittedAt = now,
      };
      _context.StudentRefunds.Add(row);
      new ChangeLog(_context, User).Field(LogRefund, row.Id.ToString(), order.Id, "提交退款申请", null, RefundText(row));
      await _context.SaveChangesAsync(cancellationToken);
      // A 定金例外 refund is the owner's alone to confirm (DepositRule), so only the owner hears about it.
      _notifier.Send(row.DepositException ? Recipients.Owners : Recipients.MoneyHandlers(MoneyRights.Refunds, order.ConsultantUserId, order.AssistantUserId),
        new Notice(NoticeCategory.Money, "refund-submitted",
          $"退款申请待确认：{NoticeText.Order(order)} {NoticeText.Money(row.Amount, row.CurrencyCode)}",
          $"{row.Kind}{(row.DepositException ? "（定金例外）" : "")} · {row.Method} · {reason}",
          AdminLinks.OrderRefund(order.Id, row.Id), Topics.Refund(row.Id)), User);
      return Ok(ToDto(row));
    }

    /// <summary>The owner (or an employee given refunds) has sent the money back: records when and writes the 学生退款 ledger row.</summary>
    [HttpPost("student-applications/{applicationId:guid}/refunds/{refundId:guid}/confirm")]
    [RequestSizeLimit(MoneyFiles.MaxBytes + 1024 * 1024)]
    public async Task<ActionResult<StudentRefundDTO>> ConfirmRefund(
      Guid applicationId, Guid refundId, [FromForm] ConfirmStudentRefundDTO? request, IFormFile? proof, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Refunds, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var row = await _context.StudentRefunds.Include(x => x.StudentApplication).Include(x => x.StudentPayment)
        .FirstOrDefaultAsync(x => x.Id == refundId && x.StudentApplicationId == applicationId, cancellationToken);
      if (row == null) return NotFound();
      if (!SeesOrder(row.StudentApplication!, CurrentUserId())) return Forbid();
      if (row.Status != Pending) return BadRequest("只有待确认的退款可以确认。");
      var selfError = MoneyRights.SelfCheck(User, row.SubmittedByUserId, "退款申请");
      if (selfError != null) return StatusCode(403, selfError);
      if (row.DepositException && !User.IsInRole("Admin")) return StatusCode(403, $"{DepositRule}这笔是定金例外退款，只有老板能确认。");
      var payment = row.StudentPayment!;
      // The amount actually sent back may differ from the request; the ledger, the paid totals and the reminder use it, and the
      // change log keeps the requested amount.
      if (request?.Amount is decimal typed && typed <= 0) return BadRequest("请填写实际退款金额。");
      var requested = row.Amount;
      var amount = request?.Amount is decimal given ? decimal.Round(given, 2) : requested;
      if (amount > await RefundableAsync(payment, row.Id, cancellationToken)) return BadRequest("退款金额超过了这笔收款还能退的金额。");
      var requestText = RefundText(row);
      if (amount != requested)
      {
        new ChangeLog(_context, User).Field(LogRefund, row.Id.ToString(), applicationId, "退款金额",
          ChangeLog.Money(requested, row.CurrencyCode), ChangeLog.Money(amount, row.CurrencyCode));
        row.Amount = amount;
      }
      var currency = row.CurrencyCode.ToUpperInvariant();
      var cny = currency == "CNY" ? row.Amount : request?.CnyAmount;
      if (cny is not > 0) return BadRequest("外币退款请填写实际退出的人民币金额。");

      var now = DateTime.UtcNow;
      var refundedAt = request?.RefundedAt is DateTime at && at != default ? MoneyRights.ToMinute(at) : MoneyRights.ToMinute(ChinaNow());
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, refundedAt, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      var (proofError, file) = await MoneyFiles.SaveAsync(_configuration, _environment, $"{row.StudentApplicationId:N}/refunds/{row.Id:N}", proof, "退款截图", cancellationToken);
      if (proofError != null) return BadRequest(proofError);
      var name = await CurrentUserNameAsync();
      var note = Clean(request?.Note, 500);
      var ledger = new LedgerEntry
      {
        Id = Guid.NewGuid(),
        Number = await OrderNumbers.NextAsync(_context.LedgerEntries.Select(x => (string?)x.Number), OrderNumbers.LedgerPrefix, 5, cancellationToken),
        Date = refundedAt.Date, StudentApplicationId = row.StudentApplicationId, BusinessType = "线下游学", EntryType = "学生退款",
        Stage = payment.PaymentType, Amount = row.Amount, CurrencyCode = currency, CnyAmount = decimal.Round(cny.Value, 2),
        Rate = currency == "CNY" ? 1m : Math.Round(cny.Value / row.Amount, 6), RateDate = currency == "CNY" ? null : refundedAt.Date,
        RateSource = currency == "CNY" ? null : "实际退款", Account = payment.ReceivingAccount ?? payment.PaymentMethod,
        Counterparty = payment.PayerName, Note = Limit($"{row.Method} · {row.Reason}{(note == null ? "" : $" · {note}")}", 500),
        CreatedByUserId = CurrentUserId(), CreatedByName = name, CreatedAt = now,
      };
      _context.LedgerEntries.Add(ledger);
      row.Status = "Confirmed";
      row.RefundedAt = refundedAt;
      row.CnyAmount = ledger.CnyAmount;
      row.LedgerEntryId = ledger.Id;
      row.ReviewedByName = name;
      row.ReviewedAt = now;
      row.ReviewNote = note;
      row.ProofFileName = file!.OriginalName;
      row.ProofFilePath = file.RelativePath;
      row.ProofContentType = file.ContentType;
      new ChangeLog(_context, User) { Reason = note }.Field(LogRefund, row.Id.ToString(), applicationId, "退款状态", $"待确认 · {requestText}", $"已退款 · {ledger.Number}");
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        MoneyFiles.Delete(_configuration, _environment, file.RelativePath);
        throw;
      }
      _notifier.Resolve(Topics.Refund(row.Id), User);
      // The order's 主顾问 and 助理顾问 hear it, so they tell the student (user report 2026-12-04: "我提交后，顾问那边就有提醒能看到进度").
      _notifier.Send(Recipients.Users(row.SubmittedByUserId, row.StudentApplication?.ConsultantUserId, row.StudentApplication?.AssistantUserId),
        new Notice(NoticeCategory.Money, "refund-confirmed",
          $"退款已退给学生：{NoticeText.Order(row.StudentApplication!)} {NoticeText.Money(row.Amount, row.CurrencyCode)}",
          $"{refundedAt:yyyy-MM-dd HH:mm} 已退{(amount != requested ? $"（申请 {NoticeText.Money(requested, row.CurrencyCode)}）" : "")} · {row.Method} · {row.Kind}。请告诉学生留意到账，凭证在订单的退款里",
          AdminLinks.OrderRefund(applicationId, row.Id)), User);
      return Ok(ToDto(row));
    }

    [HttpPost("student-applications/{applicationId:guid}/refunds/{refundId:guid}/return")]
    public async Task<ActionResult<StudentRefundDTO>> ReturnRefund(
      Guid applicationId, Guid refundId, [FromBody] ReturnMoneyRequestDTO request, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Refunds, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var row = await _context.StudentRefunds.Include(x => x.StudentApplication).Include(x => x.StudentPayment)
        .FirstOrDefaultAsync(x => x.Id == refundId && x.StudentApplicationId == applicationId, cancellationToken);
      if (row == null) return NotFound();
      if (!SeesOrder(row.StudentApplication!, CurrentUserId())) return Forbid();
      if (row.Status != Pending) return BadRequest("只有待确认的退款可以退回。");
      var reason = Clean(request.Reason, 500);
      if (reason == null) return BadRequest("请填写退回原因。");
      row.Status = Returned;
      row.ReviewedByName = await CurrentUserNameAsync();
      row.ReviewedAt = DateTime.UtcNow;
      row.ReviewNote = reason;
      new ChangeLog(_context, User) { Reason = reason }.Field(LogRefund, row.Id.ToString(), applicationId, "退款状态", $"待确认 · {RefundText(row)}", "退回修改");
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.Refund(row.Id), User);
      _notifier.Send(Recipients.Users(row.SubmittedByUserId), new Notice(NoticeCategory.Money, "refund-returned",
        $"退款申请被退回：{NoticeText.Order(row.StudentApplication!)} {NoticeText.Money(row.Amount, row.CurrencyCode)}",
        NoticeText.Reason(reason), AdminLinks.OrderRefund(applicationId, row.Id)), User);
      return Ok(ToDto(row));
    }

    /// <summary>Withdraws a refund request that is not confirmed: its submitter, 管理 or the owner.</summary>
    [HttpDelete("student-applications/{applicationId:guid}/refunds/{refundId:guid}")]
    public async Task<IActionResult> DeleteRefund(Guid applicationId, Guid refundId, CancellationToken cancellationToken)
    {
      var row = await _context.StudentRefunds.Include(x => x.StudentApplication).Include(x => x.StudentPayment)
        .FirstOrDefaultAsync(x => x.Id == refundId && x.StudentApplicationId == applicationId, cancellationToken);
      if (row == null) return NotFound();
      if (!SeesOrder(row.StudentApplication!, CurrentUserId())) return Forbid();
      if (row.Status == "Confirmed") return BadRequest("已退款的记录不能撤回。");
      if (!SeesAll() && row.SubmittedByUserId != CurrentUserId()) return StatusCode(403, "只有提交人、管理或老板可以撤回。");
      new ChangeLog(_context, User).Field(LogRefund, row.Id.ToString(), applicationId, "撤回退款申请", RefundText(row), null);
      _context.StudentRefunds.Remove(row);
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.Refund(refundId), User);
      return NoContent();
    }

    [HttpGet("student-applications/{applicationId:guid}/refunds/{refundId:guid}/proof")]
    public async Task<IActionResult> DownloadRefundProof(Guid applicationId, Guid refundId, CancellationToken cancellationToken)
    {
      var row = await _context.StudentRefunds.AsNoTracking().Include(x => x.StudentApplication)
        .FirstOrDefaultAsync(x => x.Id == refundId && x.StudentApplicationId == applicationId, cancellationToken);
      if (row?.ProofFilePath == null) return NotFound();
      if (!SeesOrder(row.StudentApplication!, CurrentUserId())) return Forbid();
      return ProofFile(row.ProofFilePath, row.ProofContentType, row.ProofFileName);
    }

    /// <summary>
    /// Money each school holds for us (user decision 2026-12-03), per school and currency: every open 在校佣金 and
    /// 学校可抵扣余额 balance with where it came from (which student paid what) and where it went (which student's school fee, or
    /// sent to us), and what is left. The owner, 管理 and employees given school payments.
    /// </summary>
    [HttpGet("finance/school-held-commissions")]
    public async Task<ActionResult<IList<SchoolHeldSummaryDTO>>> GetSchoolHeld(CancellationToken cancellationToken)
    {
      if (!SeesAll() && !await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var balances = await _context.FinanceBalances.AsNoTracking().Include(x => x.Uses).Where(x => SchoolHeldKinds.Contains(x.Kind) && !x.Closed)
        .OrderBy(x => x.Date).ThenBy(x => x.Number).ToListAsync(cancellationToken);
      var schoolPaymentIds = balances.SelectMany(x => x.Uses).Where(x => x.SchoolPaymentId != null).Select(x => x.SchoolPaymentId!.Value).ToList();
      var stages = await _context.SchoolPayments.AsNoTracking().Where(x => schoolPaymentIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, x => x.Stage, cancellationToken);
      var orderIds = balances.SelectMany(x => x.Uses.Select(u => u.StudentApplicationId).Append(x.StudentApplicationId))
        .Where(x => x != null).Select(x => x!.Value).Distinct().ToList();
      var orders = await _context.StudentApplications.AsNoTracking().Where(x => orderIds.Contains(x.Id))
        .Select(x => new { x.Id, x.OrderNumber, x.StudentFirstName, x.StudentLastName }).ToListAsync(cancellationToken);
      string OrderText(Guid? id)
      {
        var order = orders.FirstOrDefault(o => o.Id == id);
        return order == null ? "" : $"{order.OrderNumber} {order.StudentFirstName} {order.StudentLastName}".Trim();
      }
      var receipts = await _context.SchoolCommissionReceipts.AsNoTracking().OrderByDescending(x => x.ReceivedAt).ToListAsync(cancellationToken);
      var ledgerIds = receipts.Where(x => x.LedgerEntryId != null).Select(x => x.LedgerEntryId!.Value).ToList();
      var numbers = await _context.LedgerEntries.AsNoTracking().Where(x => ledgerIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, x => x.Number, cancellationToken);
      var result = new List<SchoolHeldSummaryDTO>();
      foreach (var group in balances.GroupBy(x => (x.Holder, Currency: x.CurrencyCode.ToUpperInvariant())))
      {
        var uses = group.SelectMany(x => x.Uses).ToList();
        var summary = new SchoolHeldSummaryDTO
        {
          Holder = group.Key.Holder, CurrencyCode = group.Key.Currency, Total = group.Sum(x => x.OriginalAmount),
          Collected = uses.Where(x => x.SchoolCommissionReceiptId != null).Sum(x => x.Amount),
          Offset = uses.Where(x => x.SchoolPaymentId != null).Sum(x => x.Amount),
          OtherUsed = uses.Where(x => x.SchoolCommissionReceiptId == null && x.SchoolPaymentId == null).Sum(x => x.Amount),
        };
        summary.Remaining = summary.Total - uses.Sum(x => x.Amount);
        summary.Balances = group.Select(x =>
        {
          var order = orders.FirstOrDefault(o => o.Id == x.StudentApplicationId);
          return new SchoolHeldBalanceDTO
          {
            BalanceId = x.Id, Number = x.Number, StudentApplicationId = x.StudentApplicationId, OrderNumber = order?.OrderNumber,
            StudentName = order == null ? null : $"{order.StudentFirstName} {order.StudentLastName}".Trim(),
            Amount = x.OriginalAmount, Remaining = x.OriginalAmount - x.Uses.Sum(u => u.Amount), Date = x.Date, Kind = x.Kind,
            // The note says why the school has it (学生直付学校 X − 中介金额 Y = 在校佣金 Z); the order and student have their own columns.
            Source = order != null && x.Note?.TrimStart().StartsWith($"{order.OrderNumber} {order.StudentFirstName} {order.StudentLastName}".Trim() + "：") == true
              ? x.Note.TrimStart()[($"{order.OrderNumber} {order.StudentFirstName} {order.StudentLastName}".Trim().Length + 1)..] : x.Note,
            Uses = x.Uses.OrderBy(u => u.Date).ThenBy(u => u.CreatedAt).Select(u => new SchoolHeldUseDTO
            {
              Date = u.Date, Amount = u.Amount,
              Text = u.SchoolCommissionReceiptId != null ? (u.Note?.StartsWith("现金领取") == true ? u.Note : $"学校打给我们（{u.Note}）")
                : u.SchoolPaymentId is Guid paymentId ? $"抵扣 {OrderText(u.StudentApplicationId)} 的{stages.GetValueOrDefault(paymentId) ?? "学校款"}"
                : u.Note ?? "其他使用",
            }).ToList(),
          };
        }).ToList();
        summary.Receipts = receipts.Where(x => x.Holder == group.Key.Holder && x.CurrencyCode == group.Key.Currency)
          .Select(x => ToDto(x, x.LedgerEntryId is Guid id ? numbers.GetValueOrDefault(id) : null)).ToList();
        result.Add(summary);
      }
      return Ok(result.OrderByDescending(x => x.Remaining).ToList());
    }

    /// <summary>
    /// A school sends us the commission it held (user decision 2026-12-03): taken from the money it holds for us in that currency,
    /// oldest first, with the yuan that arrived as a 学校佣金到账 ledger row. Needs the bank record.
    /// </summary>
    [HttpPost("finance/school-commission-receipts")]
    [RequestSizeLimit(MoneyFiles.MaxBytes + 1024 * 1024)]
    public async Task<ActionResult<SchoolCommissionReceiptDTO>> AddCommissionReceipt([FromForm] SaveSchoolCommissionReceiptDTO request, IFormFile? proof, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var holder = Clean(request.Holder, 150);
      var currency = (request.CurrencyCode ?? "").Trim().ToUpperInvariant();
      var cash = request.Method == CashMethod;
      var collectedBy = Clean(request.CollectedBy, 100);
      if (holder == null) return BadRequest("请选择学校。");
      if (request.Amount <= 0) return BadRequest("金额必须大于 0。");
      if (request.CnyAmount <= 0) return BadRequest(cash ? "请填写这笔现金折合的人民币（按当天汇率）。" : "请填写实际到账的人民币。");
      if (request.ReceivedAt == default) return BadRequest(cash ? "请填写领取时间。" : "请填写到账时间。");
      if (cash && collectedBy == null) return BadRequest("请填写是谁去学校领的现金。");
      // Cash may be handed over in another currency than the balance (pesos for a dollar balance, 2026-12-04).
      var receivedCurrency = (request.ReceivedCurrencyCode ?? "").Trim().ToUpperInvariant();
      if (receivedCurrency == "") receivedCurrency = currency;
      else if (receivedCurrency != currency && !Currencies.Contains(receivedCurrency)) return BadRequest("实收币种无效。");
      var receivedAmount = receivedCurrency == currency ? decimal.Round(request.Amount, 2) : decimal.Round(request.ReceivedAmount ?? 0, 2);
      if (receivedAmount <= 0) return BadRequest($"请填写实际收到的{ChangeLog.CurrencyName(receivedCurrency)}金额。");
      var receivedAt = MoneyRights.ToMinute(request.ReceivedAt);
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, receivedAt, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      var balances = await _context.FinanceBalances.Include(x => x.Uses)
        .Where(x => SchoolHeldKinds.Contains(x.Kind) && !x.Closed && x.Holder == holder && x.CurrencyCode == currency)
        .OrderBy(x => x.Date).ThenBy(x => x.Number).ToListAsync(cancellationToken);
      var amount = decimal.Round(request.Amount, 2);
      var available = balances.Sum(x => x.OriginalAmount - x.Uses.Sum(u => u.Amount));
      if (amount > available) return BadRequest($"{holder} 手里我们的钱只剩 {ChangeLog.Money(available, currency)}，不够这笔。");
      var id = Guid.NewGuid();
      var (proofError, file) = await MoneyFiles.SaveAsync(_configuration, _environment, $"school-commission/{id:N}", proof,
        cash ? "现金签收单或照片" : "到账截图或银行回单", cancellationToken);
      if (proofError != null) return BadRequest(proofError);

      var now = DateTime.UtcNow;
      var name = await CurrentUserNameAsync();
      var note = Clean(request.Note, 400);
      var receivedAccount = Clean(request.Account, 150) ?? (cash ? Limit($"现金 · {collectedBy}", 150) : null);
      var ledger = new LedgerEntry
      {
        Id = Guid.NewGuid(),
        Number = await OrderNumbers.NextAsync(_context.LedgerEntries.Select(x => (string?)x.Number), OrderNumbers.LedgerPrefix, 5, cancellationToken),
        Date = receivedAt.Date, BusinessType = "线下游学", EntryType = "学校佣金到账", Amount = receivedAmount, CurrencyCode = receivedCurrency,
        CnyAmount = decimal.Round(request.CnyAmount, 2), Rate = receivedCurrency == "CNY" ? 1m : Math.Round(request.CnyAmount / receivedAmount, 6),
        RateDate = receivedCurrency == "CNY" ? null : receivedAt.Date, RateSource = receivedCurrency == "CNY" ? null : cash ? "现金按当天汇率" : "实际到账",
        Account = receivedAccount, Counterparty = holder,
        Note = Clean(string.Join(" · ", new[] { cash ? $"现金领取（{collectedBy}）" : null,
          receivedCurrency != currency ? $"抵 {ChangeLog.Money(amount, currency)} 在校佣金" : null, note }.Where(x => x != null)), 500),
        CreatedByUserId = CurrentUserId(), CreatedByName = name, CreatedAt = now,
      };
      var receipt = new SchoolCommissionReceipt
      {
        Id = id, Holder = holder, Amount = amount, CurrencyCode = currency, CnyAmount = ledger.CnyAmount, ReceivedAt = receivedAt,
        Account = receivedAccount, Note = note, LedgerEntryId = ledger.Id, ProofFileName = file!.OriginalName,
        ProofFilePath = file.RelativePath, ProofContentType = file.ContentType, CreatedByName = name, CreatedAt = now,
        Method = cash ? CashMethod : "银行转账", CollectedBy = cash ? collectedBy : null,
        ReceivedCurrencyCode = receivedCurrency == currency ? null : receivedCurrency, ReceivedAmount = receivedCurrency == currency ? null : receivedAmount,
      };
      var left = amount;
      foreach (var balance in balances)
      {
        if (left <= 0) break;
        var take = Math.Min(left, balance.OriginalAmount - balance.Uses.Sum(u => u.Amount));
        if (take <= 0) continue;
        _context.FinanceBalanceUses.Add(new FinanceBalanceUse
        {
          Id = Guid.NewGuid(), FinanceBalanceId = balance.Id, Date = receivedAt.Date, Amount = take, StudentApplicationId = balance.StudentApplicationId,
          SchoolCommissionReceiptId = id, Note = cash ? $"现金领取（{collectedBy}）{ledger.Number}" : $"学校转来佣金 {ledger.Number}",
          CreatedByName = name, CreatedAt = now,
        });
        left -= take;
      }
      _context.LedgerEntries.Add(ledger);
      _context.SchoolCommissionReceipts.Add(receipt);
      new ChangeLog(_context, User).Field("SchoolCommissionReceipt", id.ToString(), null, cash ? "现金领取在校佣金" : "学校转来佣金", null,
        $"{holder} · {ChangeLog.Money(amount, currency)}{(receivedCurrency != currency ? $"（实收 {ChangeLog.Money(receivedAmount, receivedCurrency)}）" : "")} · ¥{ledger.CnyAmount:#,0.##} · {ledger.Number}");
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        MoneyFiles.Delete(_configuration, _environment, file.RelativePath);
        throw;
      }
      return Ok(ToDto(receipt, ledger.Number));
    }

    /// <summary>Removes a commission transfer entered by mistake (owner only): its balance uses and ledger row go with it.</summary>
    [Authorize(Roles = "Admin")]
    [HttpDelete("finance/school-commission-receipts/{id:guid}")]
    public async Task<IActionResult> DeleteCommissionReceipt(Guid id, CancellationToken cancellationToken)
    {
      var receipt = await _context.SchoolCommissionReceipts.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (receipt == null) return NotFound();
      _context.FinanceBalanceUses.RemoveRange(await _context.FinanceBalanceUses.Where(x => x.SchoolCommissionReceiptId == id).ToListAsync(cancellationToken));
      var ledger = await _context.LedgerEntries.FirstOrDefaultAsync(x => x.Id == receipt.LedgerEntryId, cancellationToken);
      if (ledger != null) _context.LedgerEntries.Remove(ledger);
      new ChangeLog(_context, User).Field("SchoolCommissionReceipt", id.ToString(), null, "删除学校转来佣金",
        $"{receipt.Holder} · {ChangeLog.Money(receipt.Amount, receipt.CurrencyCode)}{(ledger == null ? "" : $" · {ledger.Number}")}", null);
      _context.SchoolCommissionReceipts.Remove(receipt);
      await _context.SaveChangesAsync(cancellationToken);
      MoneyFiles.Delete(_configuration, _environment, receipt.ProofFilePath);
      return NoContent();
    }

    [HttpGet("finance/school-commission-receipts/{id:guid}/proof")]
    public async Task<IActionResult> DownloadCommissionReceiptProof(Guid id, CancellationToken cancellationToken)
    {
      if (!SeesAll() && !await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var receipt = await _context.SchoolCommissionReceipts.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (receipt?.ProofFilePath == null) return NotFound();
      return ProofFile(receipt.ProofFilePath, receipt.ProofContentType, receipt.ProofFileName);
    }

    // ----- helpers -----

    private IActionResult ProofFile(string relativePath, string? contentType, string? fileName)
    {
      var path = MoneyFiles.Resolve(_configuration, _environment, relativePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, contentType ?? "application/octet-stream", fileName ?? "proof");
    }

    private static SchoolCommissionReceiptDTO ToDto(SchoolCommissionReceipt row, string? ledgerNumber) => new()
    {
      Id = row.Id, Holder = row.Holder, Amount = row.Amount, CurrencyCode = row.CurrencyCode, CnyAmount = row.CnyAmount,
      ReceivedAt = row.ReceivedAt, Account = row.Account, Note = row.Note, LedgerNumber = ledgerNumber, ProofFileName = row.ProofFileName,
      ProofUrl = row.ProofFilePath == null ? null : $"/finance/school-commission-receipts/{row.Id}/proof", CreatedByName = row.CreatedByName,
      Method = row.Method, CollectedBy = row.CollectedBy, ReceivedCurrencyCode = row.ReceivedCurrencyCode, ReceivedAmount = row.ReceivedAmount,
    };

    /// <summary>What is left to refund on a payment: its amount less every refund of it that is pending or done.</summary>
    private async Task<decimal> RefundableAsync(StudentPayment payment, Guid? exceptRefundId, CancellationToken cancellationToken)
    {
      var used = await _context.StudentRefunds.Where(x => x.StudentPaymentId == payment.Id && x.Status != Returned && x.Id != exceptRefundId)
        .SumAsync(x => (decimal?)x.Amount, cancellationToken) ?? 0m;
      return Math.Max(0m, payment.Amount - used);
    }

    private bool SeesAll() => User.IsInRole("Admin") || User.IsInRole("Manager");

    private bool SeesOrder(StudentApplication order, string? userId) =>
      SeesAll() || (userId != null && StudentOwnership.CanSee(order.ConsultantUserId, order.AssistantUserId, userId));

    private string? CurrentUserId() => User.FindFirstValue(ClaimTypes.NameIdentifier);

    private async Task<string?> CurrentUserNameAsync()
    {
      var id = CurrentUserId();
      var user = id == null ? null : await _userManager.FindByIdAsync(id);
      var name = user == null ? null : $"{user.FirstName} {user.LastName}".Trim();
      return string.IsNullOrWhiteSpace(name) ? User.Identity?.Name : name;
    }

    /// <summary>China time, the time consultants and the owner read on their phones.</summary>
    private static DateTime ChinaNow() => DateTime.UtcNow.AddHours(8);

    private static string? Clean(string? value, int max)
    {
      var text = value?.Trim();
      return string.IsNullOrEmpty(text) ? null : Limit(text, max);
    }

    private static string Limit(string value, int max) => value.Length <= max ? value : value[..max];

    private static string StudentName(StudentApplication? order) =>
      order == null ? string.Empty : $"{order.StudentFirstName} {order.StudentLastName}".Trim();

    private static string RequestText(SchoolPaymentRequest row) =>
      $"{row.Stage} {ChangeLog.Money(row.Amount, row.CurrencyCode)}{(row.DueDate == null ? "" : $" · 截止 {ChangeLog.Date(row.DueDate)}")} · "
      + (row.SchoolPayeeAccountId == null && row.OffsetAmount != null ? row.PayeeAccountSnapshot : SchoolPayeeAccountsController.ShortLabelFromSnapshot(row.PayeeAccountSnapshot))
      + (row.OffsetAmount is > 0 && row.SchoolPayeeAccountId != null ? $" · 其中 {ChangeLog.Money(row.OffsetAmount.Value, row.CurrencyCode)} 用 {row.OffsetHolder} 在校佣金抵扣" : "");

    private static string RefundText(StudentRefund row) =>
      $"{row.Kind}{(row.DepositException ? "（定金例外）" : "")} · {ChangeLog.Money(row.Amount, row.CurrencyCode)} · {row.Method} · {row.Reason}";

    private static string AccountStatus(SchoolPaymentRequest row)
    {
      var account = row.SchoolPayeeAccount;
      if (account == null) return row.SchoolPayeeAccountId == null && row.OffsetAmount >= row.Amount ? "Offset" : "Missing";
      if (SchoolPayeeAccountsController.Format(account) != row.PayeeAccountSnapshot) return "Changed";
      return account.VerifiedAt == null ? "Unverified" : "Verified";
    }

    private static SchoolPaymentRequestDTO ToDto(SchoolPaymentRequest row) => new()
    {
      Id = row.Id, StudentApplicationId = row.StudentApplicationId, OrderNumber = row.StudentApplication?.OrderNumber,
      StudentName = StudentName(row.StudentApplication), SchoolName = row.StudentApplication?.School?.Name, Stage = row.Stage,
      Amount = row.Amount, CurrencyCode = row.CurrencyCode, DueDate = row.DueDate, SchoolPayeeAccountId = row.SchoolPayeeAccountId,
      PayeeAccountSnapshot = row.PayeeAccountSnapshot, PayeeAccountStatus = AccountStatus(row),
      PayeeAccountIsDefault = row.SchoolPayeeAccount?.IsDefault == true, Note = row.Note, Status = row.Status,
      SubmittedByName = row.SubmittedByName, SubmittedAt = row.SubmittedAt, ReviewedByName = row.ReviewedByName,
      ReviewedAt = row.ReviewedAt, ReviewNote = row.ReviewNote, SchoolPaymentId = row.SchoolPaymentId,
      OffsetAmount = row.OffsetAmount, OffsetHolder = row.OffsetHolder,
    };

    private static StudentRefundDTO ToDto(StudentRefund row) => new()
    {
      Id = row.Id, StudentApplicationId = row.StudentApplicationId, OrderNumber = row.StudentApplication?.OrderNumber,
      StudentName = StudentName(row.StudentApplication), SchoolName = row.StudentApplication?.School?.Name,
      StudentPaymentId = row.StudentPaymentId, PaymentSummary = row.StudentPayment == null ? null :
        $"{row.StudentPayment.PaymentType} · {row.StudentPayment.ReceivingAccount ?? row.StudentPayment.PaymentMethod} · {ChangeLog.Date(row.StudentPayment.PaidAt)} · {ChangeLog.Money(row.StudentPayment.Amount, row.StudentPayment.CurrencyCode)}",
      Amount = row.Amount, CurrencyCode = row.CurrencyCode, Method = row.Method, Reason = row.Reason, Status = row.Status,
      RefundedAt = row.RefundedAt, CnyAmount = row.CnyAmount, SubmittedByName = row.SubmittedByName, SubmittedAt = row.SubmittedAt,
      ReviewedByName = row.ReviewedByName, ReviewedAt = row.ReviewedAt, ReviewNote = row.ReviewNote,
      Kind = row.Kind, DepositException = row.DepositException, ProofFileName = row.ProofFileName,
      ProofUrl = row.ProofFilePath == null ? null : $"/student-applications/{row.StudentApplicationId}/refunds/{row.Id}/proof",
    };
  }
}

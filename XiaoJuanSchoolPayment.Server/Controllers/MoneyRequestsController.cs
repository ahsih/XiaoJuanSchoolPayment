using System.Security.Claims;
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

    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;

    public MoneyRequestsController(AppDbContext context, UserManager<SchoolUser> userManager)
    {
      _context = context;
      _userManager = userManager;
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
      return Ok(result);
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
      var account = await _context.SchoolPayeeAccounts.FirstOrDefaultAsync(x => x.Id == request.SchoolPayeeAccountId, cancellationToken);
      if (account == null || account.IsArchived || account.SchoolId != order.SchoolId) return BadRequest("请选择这所学校的收款账户。");

      var now = DateTime.UtcNow;
      var row = new SchoolPaymentRequest
      {
        Id = Guid.NewGuid(), StudentApplicationId = order.Id, Stage = request.Stage, Amount = decimal.Round(request.Amount, 2),
        CurrencyCode = currency, DueDate = request.DueDate?.Date, SchoolPayeeAccountId = account.Id, SchoolPayeeAccount = account,
        PayeeAccountSnapshot = SchoolPayeeAccountsController.Format(account), Note = Clean(request.Note, 500), Status = Pending,
        SubmittedByUserId = CurrentUserId(), SubmittedByName = await CurrentUserNameAsync(), SubmittedAt = now,
      };
      _context.SchoolPaymentRequests.Add(row);
      new ChangeLog(_context, User).Field(LogSchoolRequest, row.Id.ToString(), order.Id, "提交付学校申请", null, RequestText(row));
      await _context.SaveChangesAsync(cancellationToken);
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
      return NoContent();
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
      if (!RefundMethods.Contains(request.Method)) return BadRequest("请选择退款方式。");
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
        SubmittedByUserId = CurrentUserId(), SubmittedByName = await CurrentUserNameAsync(), SubmittedAt = now,
      };
      _context.StudentRefunds.Add(row);
      new ChangeLog(_context, User).Field(LogRefund, row.Id.ToString(), order.Id, "提交退款申请", null, RefundText(row));
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(row));
    }

    /// <summary>The owner (or an employee given refunds) has sent the money back: records when and writes the 学生退款 ledger row.</summary>
    [HttpPost("student-applications/{applicationId:guid}/refunds/{refundId:guid}/confirm")]
    public async Task<ActionResult<StudentRefundDTO>> ConfirmRefund(
      Guid applicationId, Guid refundId, [FromBody] ConfirmStudentRefundDTO? request, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Refunds, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var row = await _context.StudentRefunds.Include(x => x.StudentApplication).Include(x => x.StudentPayment)
        .FirstOrDefaultAsync(x => x.Id == refundId && x.StudentApplicationId == applicationId, cancellationToken);
      if (row == null) return NotFound();
      if (!SeesOrder(row.StudentApplication!, CurrentUserId())) return Forbid();
      if (row.Status != Pending) return BadRequest("只有待确认的退款可以确认。");
      var payment = row.StudentPayment!;
      if (row.Amount > await RefundableAsync(payment, row.Id, cancellationToken)) return BadRequest("退款金额超过了这笔收款还能退的金额。");
      var currency = row.CurrencyCode.ToUpperInvariant();
      var cny = currency == "CNY" ? row.Amount : request?.CnyAmount;
      if (cny is not > 0) return BadRequest("外币退款请填写实际退出的人民币金额。");

      var now = DateTime.UtcNow;
      var refundedAt = request?.RefundedAt is DateTime at && at != default ? MoneyRights.ToMinute(at) : MoneyRights.ToMinute(ChinaNow());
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
      new ChangeLog(_context, User) { Reason = note }.Field(LogRefund, row.Id.ToString(), applicationId, "退款状态", $"待确认 · {RefundText(row)}", $"已退款 · {ledger.Number}");
      await _context.SaveChangesAsync(cancellationToken);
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
      return NoContent();
    }

    // ----- helpers -----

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
      $"{row.Stage} {ChangeLog.Money(row.Amount, row.CurrencyCode)}{(row.DueDate == null ? "" : $" · 截止 {ChangeLog.Date(row.DueDate)}")} · {SchoolPayeeAccountsController.ShortLabelFromSnapshot(row.PayeeAccountSnapshot)}";

    private static string RefundText(StudentRefund row) =>
      $"{ChangeLog.Money(row.Amount, row.CurrencyCode)} · {row.Method} · {row.Reason}";

    private static string AccountStatus(SchoolPaymentRequest row)
    {
      var account = row.SchoolPayeeAccount;
      if (account == null) return "Missing";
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
    };
  }
}

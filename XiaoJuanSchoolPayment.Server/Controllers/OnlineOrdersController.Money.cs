using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Finance;
using XiaoJuanSchoolPayment.Server.Services.Notifications;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Money out of an online order (2026-12-05, the same rules as offline orders, docs/agents/finance.md "线上订单 like 线下订单"):
  /// 退款申请 on a confirmed receipt, confirmed by the owner or an employee given refunds with the refund screenshot (学生退款 ledger
  /// row); and 付合作方款 for 11 Talk and CPILS courses, asked by the order's 主顾问 and paid by the owner or an employee given school
  /// payments with the bank slip (合作方付款 ledger row). Nobody confirms their own request, paid months are closed, and 助理顾问
  /// never see what the partner is paid.
  /// </summary>
  public partial class OnlineOrdersController
  {
    private const string LogRefund = "OnlineOrderRefund";
    private const string LogPartner = "OnlinePartnerPayment";
    public const string PartnerEntryType = "合作方付款";
    private static readonly HashSet<string> RefundMethods = ["原路退回", "微信", "支付宝", "银行转账", "其他"];
    /// <summary>Online courses have no 2,000-yuan registration deposit, so there is no 定金例外 here.</summary>
    private static readonly HashSet<string> RefundKinds = ["多付退回", "改付对公退回", "取消退款", "其他"];
    private const string NoPartner = "思达启航自营课没有合作方，不用付合作方款。";

    // ================= 退款 =================

    [HttpPost("{id:guid}/refunds")]
    public async Task<ActionResult<OnlineOrderRefundDTO>> SubmitRefund(Guid id, [FromBody] SubmitOnlineRefundDTO request, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).Include(x => x.StudentProfile).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      var payment = await _context.OnlineOrderPayments.FirstOrDefaultAsync(x => x.Id == request.OnlineOrderPaymentId && x.OnlineOrderId == id, cancellationToken);
      if (payment == null || payment.ReviewStatus != Confirmed) return BadRequest("请选择这个订单里一笔已确认到账的收款。");
      var kind = (request.Kind ?? "").Trim();
      if (!RefundKinds.Contains(kind)) return BadRequest("请选择退款类型（多付退回、改付对公退回、取消退款或其他）。");
      if (!RefundMethods.Contains(request.Method)) return BadRequest("请选择退款方式。");
      var reason = Limit(Clean(request.Reason), 500);
      if (reason == null) return BadRequest("请填写退款原因。");
      var amount = decimal.Round(request.Amount, 2);
      if (amount <= 0) return BadRequest("退款金额必须大于 0。");
      var left = await RefundableAsync(payment, null, cancellationToken);
      if (amount > left) return BadRequest($"这笔收款最多还能退 {ChangeLog.Money(left, payment.CurrencyCode)}。");

      var userId = await CurrentUserIdAsync();
      var row = new OnlineOrderRefund
      {
        Id = Guid.NewGuid(), OnlineOrderId = id, OnlineOrderPaymentId = payment.Id, OnlineOrderPayment = payment, Amount = amount,
        CurrencyCode = payment.CurrencyCode.ToUpperInvariant(), Kind = kind, Method = request.Method, Reason = reason, Status = Pending,
        SubmittedByUserId = userId, SubmittedByName = await CurrentUserNameAsync(userId), SubmittedAt = DateTime.UtcNow,
        // 须知 7: no refund once the course is opened; such a refund is the owner's exception.
        PolicyException = kind == "取消退款" && order.AccountOpened,
      };
      _context.OnlineOrderRefunds.Add(row);
      new ChangeLog(_context, User).Field(LogRefund, row.Id.ToString(), null, "提交退款申请", null, RefundText(row));
      order.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Send(row.PolicyException ? Recipients.Owners : Recipients.MoneyHandlers(MoneyRights.Refunds, order.ConsultantUserId, order.AssistantUserId),
        new Notice(NoticeCategory.Money, "online-refund-submitted",
          $"线上订单退款申请待确认：{OnlineLabel(order)} {NoticeText.Money(row.Amount, row.CurrencyCode)}",
          $"{row.Kind} · {row.Method} · {reason}", AdminLinks.OnlineOrder(id, part: "refunds"), Topics.OnlineRefund(row.Id)), User);
      return Ok(ToRefundDto(row, order));
    }

    /// <summary>The money went back: the owner, or an employee given refunds, confirms with the screenshot and the 学生退款 ledger row.</summary>
    [HttpPost("{id:guid}/refunds/{refundId:guid}/confirm")]
    [RequestSizeLimit(MoneyFiles.MaxBytes + 1024 * 1024)]
    public async Task<ActionResult<OnlineOrderRefundDTO>> ConfirmRefund(Guid id, Guid refundId, [FromForm] ConfirmStudentRefundDTO? request, IFormFile? proof,
      CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Refunds, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var order = await (await VisibleAsync()).Include(x => x.StudentProfile).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      var row = await _context.OnlineOrderRefunds.Include(x => x.OnlineOrderPayment).FirstOrDefaultAsync(x => x.Id == refundId && x.OnlineOrderId == id, cancellationToken);
      if (row == null) return NotFound();
      if (row.Status != Pending) return BadRequest("只有待确认的退款可以确认。");
      if (row.PolicyException && !User.IsInRole("Admin")) return StatusCode(403, "课程开通后按须知不退款，这笔是例外，只有老板能确认。");
      var selfError = MoneyRights.SelfCheck(User, row.SubmittedByUserId, "退款申请");
      if (selfError != null) return StatusCode(403, selfError);
      if (request?.Amount is decimal typed && typed <= 0) return BadRequest("请填写实际退款金额。");
      var requested = row.Amount;
      var amount = request?.Amount is decimal given ? decimal.Round(given, 2) : requested;
      if (amount > await RefundableAsync(row.OnlineOrderPayment!, row.Id, cancellationToken)) return BadRequest("退款金额超过了这笔收款还能退的金额。");
      var requestText = RefundText(row);
      if (amount != requested)
      {
        new ChangeLog(_context, User).Field(LogRefund, row.Id.ToString(), null, "退款金额", ChangeLog.Money(requested, row.CurrencyCode), ChangeLog.Money(amount, row.CurrencyCode));
        row.Amount = amount;
      }
      var currency = row.CurrencyCode.ToUpperInvariant();
      var cny = currency == "CNY" ? row.Amount : request?.CnyAmount;
      if (cny is not > 0) return BadRequest("外币退款请填写实际退出的人民币金额。");
      var refundedAt = request?.RefundedAt is DateTime at && at != default ? MoneyRights.ToMinute(at) : MoneyRights.ToMinute(DateTime.UtcNow.AddHours(8));
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, refundedAt, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      var (proofError, file) = await MoneyFiles.SaveAsync(_configuration, _environment, $"online/{id:N}/refunds/{row.Id:N}", proof, "退款截图", cancellationToken);
      if (proofError != null) return BadRequest(proofError);

      var now = DateTime.UtcNow;
      var userId = await CurrentUserIdAsync();
      var name = await CurrentUserNameAsync(userId);
      var note = Limit(Clean(request?.Note), 500);
      var payment = row.OnlineOrderPayment!;
      var ledger = new LedgerEntry
      {
        Id = Guid.NewGuid(),
        Number = await OrderNumbers.NextAsync(_context.LedgerEntries.Select(x => (string?)x.Number), OrderNumbers.LedgerPrefix, 5, cancellationToken),
        Date = refundedAt.Date, OnlineOrderId = id, BusinessType = "线上课程", EntryType = "学生退款", Stage = payment.Stage,
        Amount = row.Amount, CurrencyCode = currency, CnyAmount = decimal.Round(cny.Value, 2),
        Rate = currency == "CNY" ? 1m : Math.Round(cny.Value / row.Amount, 6), RateDate = currency == "CNY" ? null : refundedAt.Date,
        RateSource = currency == "CNY" ? null : "实际退款", Account = payment.ReceivingAccount, Counterparty = payment.PayerName,
        Note = Limit($"{row.Method} · {row.Reason}{(note == null ? "" : $" · {note}")}", 500),
        CreatedByUserId = userId, CreatedByName = name, CreatedAt = now,
      };
      _context.LedgerEntries.Add(ledger);
      row.Status = Confirmed;
      row.RefundedAt = refundedAt;
      row.CnyAmount = ledger.CnyAmount;
      row.LedgerEntryId = ledger.Id;
      row.ReviewedByName = name;
      row.ReviewedAt = now;
      row.ReviewNote = note;
      row.ProofFileName = file!.OriginalName;
      row.ProofFilePath = file.RelativePath;
      row.ProofContentType = file.ContentType;
      order.LastUpdated = now;
      new ChangeLog(_context, User) { Reason = note }.Field(LogRefund, row.Id.ToString(), null, "退款状态", $"待确认 · {requestText}", $"已退款 · {ledger.Number}");
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        MoneyFiles.Delete(_configuration, _environment, file.RelativePath);
        throw;
      }
      _notifier.Resolve(Topics.OnlineRefund(row.Id), User);
      _notifier.Send(Recipients.Users(row.SubmittedByUserId, order.ConsultantUserId, order.AssistantUserId),
        new Notice(NoticeCategory.Money, "online-refund-confirmed",
          $"线上订单退款已退给学生：{OnlineLabel(order)} {NoticeText.Money(row.Amount, row.CurrencyCode)}",
          $"{refundedAt:yyyy-MM-dd HH:mm} 已退{(amount != requested ? $"（申请 {NoticeText.Money(requested, row.CurrencyCode)}）" : "")} · {row.Method}。请告诉学生留意到账",
          AdminLinks.OnlineOrder(id, part: "refunds")), User);
      return Ok(ToRefundDto(row, order));
    }

    [HttpPost("{id:guid}/refunds/{refundId:guid}/return")]
    public async Task<ActionResult<OnlineOrderRefundDTO>> ReturnRefund(Guid id, Guid refundId, [FromBody] ReturnMoneyRequestDTO request, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Refunds, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var order = await (await VisibleAsync()).Include(x => x.StudentProfile).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      var row = await _context.OnlineOrderRefunds.Include(x => x.OnlineOrderPayment).FirstOrDefaultAsync(x => x.Id == refundId && x.OnlineOrderId == id, cancellationToken);
      if (row == null) return NotFound();
      if (row.Status != Pending) return BadRequest("只有待确认的退款可以退回。");
      var reason = Limit(Clean(request.Reason), 500);
      if (reason == null) return BadRequest("请填写退回原因。");
      row.Status = Returned;
      row.ReviewedByName = await CurrentUserNameAsync(await CurrentUserIdAsync());
      row.ReviewedAt = DateTime.UtcNow;
      row.ReviewNote = reason;
      new ChangeLog(_context, User) { Reason = reason }.Field(LogRefund, row.Id.ToString(), null, "退款状态", $"待确认 · {RefundText(row)}", "退回修改");
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.OnlineRefund(row.Id), User);
      _notifier.Send(Recipients.Users(row.SubmittedByUserId), new Notice(NoticeCategory.Money, "online-refund-returned",
        $"线上订单退款申请被退回：{OnlineLabel(order)} {NoticeText.Money(row.Amount, row.CurrencyCode)}",
        NoticeText.Reason(reason), AdminLinks.OnlineOrder(id, part: "refunds")), User);
      return Ok(ToRefundDto(row, order));
    }

    /// <summary>Withdraws a refund request that is not confirmed: its submitter, 管理 or the owner.</summary>
    [HttpDelete("{id:guid}/refunds/{refundId:guid}")]
    public async Task<IActionResult> DeleteRefund(Guid id, Guid refundId, CancellationToken cancellationToken)
    {
      if (!await (await VisibleAsync()).AnyAsync(x => x.Id == id, cancellationToken)) return NotFound();
      var row = await _context.OnlineOrderRefunds.Include(x => x.OnlineOrderPayment).FirstOrDefaultAsync(x => x.Id == refundId && x.OnlineOrderId == id, cancellationToken);
      if (row == null) return NotFound();
      if (row.Status == Confirmed) return BadRequest("已退款的记录不能撤回。");
      if (!SeesAll() && row.SubmittedByUserId != await CurrentUserIdAsync()) return StatusCode(403, "只有提交人、管理或老板可以撤回。");
      new ChangeLog(_context, User).Field(LogRefund, row.Id.ToString(), null, "撤回退款申请", RefundText(row), null);
      _context.OnlineOrderRefunds.Remove(row);
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.OnlineRefund(refundId), User);
      return NoContent();
    }

    [HttpGet("{id:guid}/refunds/{refundId:guid}/proof")]
    public async Task<IActionResult> DownloadRefundProof(Guid id, Guid refundId, CancellationToken cancellationToken)
    {
      if (!await (await VisibleAsync()).AnyAsync(x => x.Id == id, cancellationToken)) return NotFound();
      var row = await _context.OnlineOrderRefunds.AsNoTracking().FirstOrDefaultAsync(x => x.Id == refundId && x.OnlineOrderId == id, cancellationToken);
      return row?.ProofFilePath == null ? NotFound() : ProofFile(row.ProofFilePath, row.ProofContentType, row.ProofFileName);
    }

    /// <summary>What one receipt can still refund: its amount minus confirmed and waiting refunds (except <paramref name="except"/>).</summary>
    private async Task<decimal> RefundableAsync(OnlineOrderPayment payment, Guid? except, CancellationToken cancellationToken)
    {
      var used = await _context.OnlineOrderRefunds.Where(x => x.OnlineOrderPaymentId == payment.Id && x.Status != Returned && x.Id != except)
        .SumAsync(x => (decimal?)x.Amount, cancellationToken) ?? 0;
      return Math.Max(0, payment.Amount - used);
    }

    internal static OnlineOrderRefundDTO ToRefundDto(OnlineOrderRefund row, OnlineOrder? order) => new()
    {
      Id = row.Id,
      OnlineOrderId = row.OnlineOrderId,
      OrderNumber = order?.OrderNumber,
      StudentName = order?.StudentProfile == null ? null : StudentProfilesController.DisplayName(order.StudentProfile),
      OnlineOrderPaymentId = row.OnlineOrderPaymentId,
      PaymentText = row.OnlineOrderPayment == null ? null : $"{row.OnlineOrderPayment.Stage} {ChangeLog.Money(row.OnlineOrderPayment.Amount, row.OnlineOrderPayment.CurrencyCode)} · {ChangeLog.Date(row.OnlineOrderPayment.PaidAt)}",
      Amount = row.Amount,
      CurrencyCode = row.CurrencyCode,
      Kind = row.Kind,
      PolicyException = row.PolicyException,
      Method = row.Method,
      Reason = row.Reason,
      Status = row.Status,
      RefundedAt = row.RefundedAt,
      CnyAmount = row.CnyAmount,
      HasProof = row.ProofFilePath != null,
      SubmittedByName = row.SubmittedByName,
      SubmittedAt = DateTime.SpecifyKind(row.SubmittedAt, DateTimeKind.Utc),
      ReviewedByName = row.ReviewedByName,
      ReviewedAt = row.ReviewedAt == null ? null : DateTime.SpecifyKind(row.ReviewedAt.Value, DateTimeKind.Utc),
      ReviewNote = row.ReviewNote,
    };

    private static string RefundText(OnlineOrderRefund row) =>
      $"{row.Kind} {ChangeLog.Money(row.Amount, row.CurrencyCode)} · {row.Method} · {row.Reason}";

    // ================= 付合作方款 =================

    /// <summary>The order's 主顾问, 管理 or the owner asks to pay the partner (11 Talk, CPILS) for this course.</summary>
    [HttpPost("{id:guid}/partner-payments")]
    public async Task<ActionResult<OnlinePartnerPaymentDTO>> SubmitPartnerPayment(Guid id, [FromBody] SubmitPartnerPaymentDTO request, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).Include(x => x.StudentProfile).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      if (!await SeesPartnerAsync(order, cancellationToken)) return StatusCode(403, "付合作方款只有订单的主顾问、管理或老板能看和申请。");
      if (order.Partner == "思达启航") return BadRequest(NoPartner);
      var amount = decimal.Round(request.Amount, 2);
      if (amount <= 0) return BadRequest("请填写要付给合作方的金额。");
      var currency = (request.CurrencyCode ?? "CNY").Trim().ToUpperInvariant();
      if (!Currencies.Contains(currency)) return BadRequest("币种无效。");
      var userId = await CurrentUserIdAsync();
      var row = new OnlinePartnerPayment
      {
        Id = Guid.NewGuid(), OnlineOrderId = id, Partner = order.Partner, Amount = amount, CurrencyCode = currency,
        DueDate = request.DueDate?.Date, Note = Limit(Clean(request.Note), 500), Status = OnlinePartnerPayment.Pending,
        SubmittedByUserId = userId, SubmittedByName = await CurrentUserNameAsync(userId), SubmittedAt = DateTime.UtcNow,
      };
      _context.OnlinePartnerPayments.Add(row);
      new ChangeLog(_context, User).Field(LogPartner, row.Id.ToString(), null, "提交付合作方申请", null, PartnerText(row));
      order.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Send(Recipients.MoneyHandlers(MoneyRights.SchoolPayments, order.ConsultantUserId, order.AssistantUserId),
        new Notice(NoticeCategory.Money, "partner-payment-submitted",
          $"付合作方申请待付款：{OnlineLabel(order)} 付 {order.Partner} {NoticeText.Money(row.Amount, row.CurrencyCode)}",
          $"{order.PackageName} · {row.SubmittedByName} 提交{(row.DueDate == null ? "" : $" · {row.DueDate:yyyy-MM-dd} 前付")}",
          AdminLinks.OnlineOrder(id, part: "partner"), Topics.PartnerPayment(row.Id)), User);
      return Ok(ToPartnerDto(row, order, null));
    }

    /// <summary>
    /// Pays one or several 付合作方 requests with one transfer and its bank slip (the owner, or an employee given school payments;
    /// nobody pays their own request). Several requests must be of one partner and in yuan; each gets its own 合作方付款 ledger row
    /// and shares the slip.
    /// </summary>
    [HttpPost("partner-payments/pay")]
    [RequestSizeLimit(MoneyFiles.MaxBytes + 1024 * 1024)]
    public async Task<IActionResult> PayPartner([FromForm] PayPartnerDTO request, IFormFile? proof, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var ids = (request.Ids ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Select(x => Guid.TryParse(x, out var value) ? value : Guid.Empty).Where(x => x != Guid.Empty).Distinct().ToList();
      if (ids.Count == 0) return BadRequest("请选择要付的申请。");
      var visible = (await VisibleAsync()).Select(x => x.Id);
      var rows = await _context.OnlinePartnerPayments.Include(x => x.OnlineOrder).ThenInclude(x => x!.StudentProfile)
        .Where(x => ids.Contains(x.Id) && visible.Contains(x.OnlineOrderId)).ToListAsync(cancellationToken);
      if (rows.Count != ids.Count) return NotFound("有的申请找不到，或者你看不到它的订单。");
      if (rows.Any(x => x.Status != OnlinePartnerPayment.Pending)) return BadRequest("只有待付款的申请可以付款，请刷新后再试。");
      if (rows.Select(x => x.Partner).Distinct().Count() > 1) return BadRequest("一次转账只能付同一个合作方的申请。");
      foreach (var row in rows)
      {
        var selfError = MoneyRights.SelfCheck(User, row.SubmittedByUserId, "付合作方申请");
        if (selfError != null) return StatusCode(403, selfError);
      }
      if (rows.Count > 1 && rows.Any(x => x.CurrencyCode != "CNY")) return BadRequest("外币的申请请一笔一笔付，要填实际扣的人民币。");
      if (rows.Count > 1 && (request.Amount != null || request.CnyAmount != null)) return BadRequest("合并付款按申请的金额付；金额不一样请一笔一笔付。");
      var account = Limit(Clean(request.Account), 150);
      if (account == null) return BadRequest("请填写从哪个账户付的。");
      var paidAt = request.PaidAt is DateTime at && at != default ? MoneyRights.ToMinute(at) : MoneyRights.ToMinute(DateTime.UtcNow.AddHours(8));
      if (paidAt.Date > DateTime.UtcNow.AddHours(8).Date) return BadRequest("付款日期不能是将来的日期。");
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, paidAt, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      var single = rows.Count == 1 ? rows[0] : null;
      if (single != null && request.Amount is decimal typed && typed <= 0) return BadRequest("请填写实际付款金额。");
      var newAmount = single != null && request.Amount is decimal given ? decimal.Round(given, 2) : (decimal?)null;
      if (single != null && single.CurrencyCode != "CNY" && request.CnyAmount is not > 0) return BadRequest("外币付款请填写实际扣的人民币金额。");

      var group = rows.Count > 1 ? Guid.NewGuid() : (Guid?)null;
      var folder = $"online/partner-payments/{group ?? single!.Id:N}";
      var (proofError, file) = await MoneyFiles.SaveAsync(_configuration, _environment, folder, proof, "付款凭证（银行回单或转账截图）", cancellationToken);
      if (proofError != null) return BadRequest(proofError);

      var now = DateTime.UtcNow;
      var userId = await CurrentUserIdAsync();
      var name = await CurrentUserNameAsync(userId);
      var note = Limit(Clean(request.Note), 500);
      var numbers = await _context.LedgerEntries.Select(x => (string?)x.Number).ToListAsync(cancellationToken);
      foreach (var row in rows)
      {
        var before = PartnerText(row);
        if (newAmount != null && newAmount != row.Amount)
        {
          new ChangeLog(_context, User).Field(LogPartner, row.Id.ToString(), null, "付合作方金额", ChangeLog.Money(row.Amount, row.CurrencyCode), ChangeLog.Money(newAmount.Value, row.CurrencyCode));
          row.Amount = newAmount.Value;
        }
        var cny = row.CurrencyCode == "CNY" ? row.Amount : decimal.Round(request.CnyAmount!.Value, 2);
        var number = OrderNumbers.Next(numbers, OrderNumbers.LedgerPrefix, 5);
        numbers.Add(number);
        var ledger = new LedgerEntry
        {
          Id = Guid.NewGuid(), Number = number, Date = paidAt.Date, OnlineOrderId = row.OnlineOrderId, BusinessType = "线上课程",
          EntryType = PartnerEntryType, Stage = "合作方", Amount = row.Amount, CurrencyCode = row.CurrencyCode, CnyAmount = cny,
          Rate = row.CurrencyCode == "CNY" ? 1m : Math.Round(cny / row.Amount, 6), RateDate = row.CurrencyCode == "CNY" ? null : paidAt.Date,
          RateSource = row.CurrencyCode == "CNY" ? null : "实际扣款", Account = account, Counterparty = row.Partner,
          Note = Limit($"{row.OnlineOrder?.PackageName}{(rows.Count > 1 ? $" · 合并转账 {rows.Count} 笔" : "")}{(note == null ? "" : $" · {note}")}", 500),
          CreatedByUserId = userId, CreatedByName = name, CreatedAt = now,
        };
        _context.LedgerEntries.Add(ledger);
        row.Status = OnlinePartnerPayment.Paid;
        row.PaidAt = paidAt;
        row.CnyAmount = cny;
        row.Account = account;
        row.LedgerEntryId = ledger.Id;
        row.TransferGroupId = group;
        row.ProofFileName = file!.OriginalName;
        row.ProofFilePath = file.RelativePath;
        row.ProofContentType = file.ContentType;
        row.ReviewedByName = name;
        row.ReviewedByUserId = userId;
        row.ReviewedAt = now;
        row.ReviewNote = note;
        if (row.OnlineOrder != null) row.OnlineOrder.LastUpdated = now;
        new ChangeLog(_context, User) { Reason = note }.Field(LogPartner, row.Id.ToString(), null, "付合作方状态", $"待付款 · {before}", $"已付 · {ledger.Number} · {account}");
      }
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        MoneyFiles.Delete(_configuration, _environment, file!.RelativePath);
        throw;
      }
      foreach (var row in rows)
      {
        _notifier.Resolve(Topics.PartnerPayment(row.Id), User);
        _notifier.Send(Recipients.Users(row.SubmittedByUserId, row.OnlineOrder?.ConsultantUserId), new Notice(NoticeCategory.Money, "partner-payment-paid",
          $"已付合作方：{OnlineLabel(row.OnlineOrder)} 付 {row.Partner} {NoticeText.Money(row.Amount, row.CurrencyCode)}",
          $"{paidAt:yyyy-MM-dd HH:mm} 从 {account} 付出", AdminLinks.OnlineOrder(row.OnlineOrderId, part: "partner")), User);
      }
      return Ok(rows.Select(x => ToPartnerDto(x, x.OnlineOrder, null)).ToList());
    }

    [HttpPost("{id:guid}/partner-payments/{paymentId:guid}/return")]
    public async Task<ActionResult<OnlinePartnerPaymentDTO>> ReturnPartnerPayment(Guid id, Guid paymentId, [FromBody] ReturnMoneyRequestDTO request, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var order = await (await VisibleAsync()).Include(x => x.StudentProfile).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      var row = await _context.OnlinePartnerPayments.FirstOrDefaultAsync(x => x.Id == paymentId && x.OnlineOrderId == id, cancellationToken);
      if (row == null) return NotFound();
      if (row.Status != OnlinePartnerPayment.Pending) return BadRequest("只有待付款的申请可以退回。");
      var reason = Limit(Clean(request.Reason), 500);
      if (reason == null) return BadRequest("请填写退回原因。");
      row.Status = OnlinePartnerPayment.Returned;
      row.ReviewedByUserId = await CurrentUserIdAsync();
      row.ReviewedByName = await CurrentUserNameAsync(row.ReviewedByUserId);
      row.ReviewedAt = DateTime.UtcNow;
      row.ReviewNote = reason;
      new ChangeLog(_context, User) { Reason = reason }.Field(LogPartner, row.Id.ToString(), null, "付合作方状态", $"待付款 · {PartnerText(row)}", "退回修改");
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.PartnerPayment(row.Id), User);
      _notifier.Send(Recipients.Users(row.SubmittedByUserId), new Notice(NoticeCategory.Money, "partner-payment-returned",
        $"付合作方申请被退回：{OnlineLabel(order)} {NoticeText.Money(row.Amount, row.CurrencyCode)}", NoticeText.Reason(reason),
        AdminLinks.OnlineOrder(id, part: "partner")), User);
      return Ok(ToPartnerDto(row, order, null));
    }

    /// <summary>Withdraws a request that is not paid: its submitter, 管理 or the owner.</summary>
    [HttpDelete("{id:guid}/partner-payments/{paymentId:guid}")]
    public async Task<IActionResult> DeletePartnerPayment(Guid id, Guid paymentId, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      if (!await SeesPartnerAsync(order, cancellationToken)) return Forbid();
      var row = await _context.OnlinePartnerPayments.FirstOrDefaultAsync(x => x.Id == paymentId && x.OnlineOrderId == id, cancellationToken);
      if (row == null) return NotFound();
      if (row.Status == OnlinePartnerPayment.Paid) return BadRequest("已付的款不能撤回；付错了请老板撤销付款。");
      if (!SeesAll() && row.SubmittedByUserId != await CurrentUserIdAsync()) return StatusCode(403, "只有提交人、管理或老板可以撤回。");
      new ChangeLog(_context, User).Field(LogPartner, row.Id.ToString(), null, "撤回付合作方申请", PartnerText(row), null);
      _context.OnlinePartnerPayments.Remove(row);
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.PartnerPayment(paymentId), User);
      return NoContent();
    }

    /// <summary>The owner takes back a payment recorded by mistake: its ledger row goes and the request waits again.</summary>
    [HttpPost("{id:guid}/partner-payments/{paymentId:guid}/undo")]
    public async Task<ActionResult<OnlinePartnerPaymentDTO>> UndoPartnerPayment(Guid id, Guid paymentId, [FromBody] ReturnMoneyRequestDTO request, CancellationToken cancellationToken)
    {
      if (!User.IsInRole("Admin")) return StatusCode(403, "只有老板可以撤销已付的款。");
      var order = await _context.OnlineOrders.Include(x => x.StudentProfile).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      var row = await _context.OnlinePartnerPayments.FirstOrDefaultAsync(x => x.Id == paymentId && x.OnlineOrderId == id, cancellationToken);
      if (row == null) return NotFound();
      if (row.Status != OnlinePartnerPayment.Paid) return BadRequest("这笔还没付。");
      var reason = Limit(Clean(request.Reason), 500);
      if (reason == null) return BadRequest("请写撤销原因。");
      var ledger = row.LedgerEntryId == null ? null : await _context.LedgerEntries.FirstOrDefaultAsync(x => x.Id == row.LedgerEntryId, cancellationToken);
      if (ledger != null) _context.LedgerEntries.Remove(ledger);
      var path = row.ProofFilePath;
      var shared = path != null && await _context.OnlinePartnerPayments.AnyAsync(x => x.Id != row.Id && x.ProofFilePath == path, cancellationToken);
      new ChangeLog(_context, User) { Reason = reason }.Field(LogPartner, row.Id.ToString(), null, "付合作方状态", $"已付 · {ledger?.Number} · {row.Account}", "撤销付款，重新待付");
      row.Status = OnlinePartnerPayment.Pending;
      row.PaidAt = null;
      row.CnyAmount = null;
      row.Account = null;
      row.LedgerEntryId = null;
      row.TransferGroupId = null;
      row.ProofFileName = null;
      row.ProofFilePath = null;
      row.ProofContentType = null;
      row.ReviewNote = reason;
      await _context.SaveChangesAsync(cancellationToken);
      if (path != null && !shared) MoneyFiles.Delete(_configuration, _environment, path);
      return Ok(ToPartnerDto(row, order, null));
    }

    [HttpGet("{id:guid}/partner-payments/{paymentId:guid}/proof")]
    public async Task<IActionResult> DownloadPartnerProof(Guid id, Guid paymentId, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      if (!await SeesPartnerAsync(order, cancellationToken)) return Forbid();
      var row = await _context.OnlinePartnerPayments.AsNoTracking().FirstOrDefaultAsync(x => x.Id == paymentId && x.OnlineOrderId == id, cancellationToken);
      return row?.ProofFilePath == null ? NotFound() : ProofFile(row.ProofFilePath, row.ProofContentType, row.ProofFileName);
    }

    private async Task<bool> SeesPartnerAsync(OnlineOrder order, CancellationToken cancellationToken)
    {
      if (SeesAll()) return true;
      if (await MoneyRights.IsAssistantAsync(_context, User, cancellationToken)) return false;
      var userId = await CurrentUserIdAsync();
      return userId != null && (order.ConsultantUserId == userId || await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken));
    }

    internal static OnlinePartnerPaymentDTO ToPartnerDto(OnlinePartnerPayment row, OnlineOrder? order, decimal? receivedCny) => new()
    {
      Id = row.Id,
      OnlineOrderId = row.OnlineOrderId,
      OrderNumber = order?.OrderNumber,
      StudentName = order?.StudentProfile == null ? null : StudentProfilesController.DisplayName(order.StudentProfile),
      PackageName = order?.PackageName,
      Partner = row.Partner,
      Amount = row.Amount,
      CurrencyCode = row.CurrencyCode,
      DueDate = row.DueDate,
      Note = row.Note,
      Status = row.Status,
      SubmittedByName = row.SubmittedByName,
      SubmittedAt = DateTime.SpecifyKind(row.SubmittedAt, DateTimeKind.Utc),
      PaidAt = row.PaidAt,
      CnyAmount = row.CnyAmount,
      Account = row.Account,
      TransferGroupId = row.TransferGroupId,
      HasProof = row.ProofFilePath != null,
      ReviewedByName = row.ReviewedByName,
      ReviewedAt = row.ReviewedAt == null ? null : DateTime.SpecifyKind(row.ReviewedAt.Value, DateTimeKind.Utc),
      ReviewNote = row.ReviewNote,
      OrderReceivedCny = receivedCny,
    };

    private static string PartnerText(OnlinePartnerPayment row) =>
      $"{row.Partner} {ChangeLog.Money(row.Amount, row.CurrencyCode)}{(row.DueDate == null ? "" : $" · {ChangeLog.Date(row.DueDate)} 前")}{(row.Note == null ? "" : $" · {row.Note}")}";

    private IActionResult ProofFile(string relativePath, string? contentType, string? fileName)
    {
      var path = MoneyFiles.Resolve(_configuration, _environment, relativePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, contentType ?? "application/octet-stream", fileName ?? Path.GetFileName(path), enableRangeProcessing: true);
    }

    private static string? Limit(string? value, int max) => value == null ? null : value.Length > max ? value[..max] : value;
  }
}

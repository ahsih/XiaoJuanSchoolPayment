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
using XiaoJuanSchoolPayment.Server.Services.Online;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Online course orders (线上订单 OL-0001, finance phase 1). Every order belongs to a student record. A 顾问 sees the orders they
  /// are in charge of or share commission in; 管理 sees all. Payments work as for offline orders: the 顾问 submits one with its
  /// screenshot, 管理 confirms it into the ledger (业务类型 线上课程) or returns it with a reason. Changes are written to the change log.
  /// 2026-12-05 (same chain as offline orders): refunds, 付合作方款, 续费, 提醒 marks, quick status and deletion live in the partial
  /// files OnlineOrdersController.Money.cs and OnlineOrdersController.Work.cs.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("online-orders")]
  public partial class OnlineOrdersController : ControllerBase
  {
    private const string LogOrder = "OnlineOrder";
    private const string Pending = "PendingReview";
    private const string Confirmed = "Confirmed";
    private const string Returned = "Returned";
    private const long MaxFileBytes = 15 * 1024 * 1024;
    public static readonly string[] Partners = { "思达启航", "11 Talk", "CPILS" };
    /// <summary>暂停 and 保留 (2026-12-05) are set only by the pause button and left only by 恢复上课, 已结束 or 已取消.</summary>
    private static readonly string[] Statuses = { "进行中", "暂停", "保留", "已结束", "已取消" };
    private static readonly string[] Stages = { "定金", "尾款", "全款", "其他" };
    private static readonly HashSet<string> Currencies = new(StringComparer.OrdinalIgnoreCase) { "CNY", "USD", "PHP" };
    private static readonly Dictionary<string, string> FileTypes = new(StringComparer.OrdinalIgnoreCase)
    {
      [".pdf"] = "application/pdf", [".png"] = "image/png", [".jpg"] = "image/jpeg", [".jpeg"] = "image/jpeg", [".webp"] = "image/webp",
    };
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly IWebHostEnvironment _environment;
    private readonly IConfiguration _configuration;

    private readonly EmployeeNotifier _notifier;

    public OnlineOrdersController(AppDbContext context, UserManager<SchoolUser> userManager, IWebHostEnvironment environment, IConfiguration configuration,
      EmployeeNotifier notifier)
    {
      _notifier = notifier;
      _context = context;
      _userManager = userManager;
      _environment = environment;
      _configuration = configuration;
    }

    [HttpGet]
    public async Task<ActionResult<IList<OnlineOrderDTO>>> GetAll([FromQuery] string? search, CancellationToken cancellationToken)
    {
      var query = await VisibleAsync();
      var term = search?.Trim();
      if (!string.IsNullOrEmpty(term))
      {
        var key = StudentProfilesController.NameKey(term);
        query = query.Where(x => x.OrderNumber.Contains(term) || x.PackageName.Contains(term)
          || (x.StudentProfile!.ChineseName != null && x.StudentProfile.ChineseName.Contains(term))
          || (key.Length > 0 && x.StudentProfile.NameKey.Contains(key))
          || (x.StudentProfile.Phone != null && x.StudentProfile.Phone.Contains(term)));
      }
      var orders = await WithDetails(query).AsNoTracking().AsSplitQuery()
        .OrderByDescending(x => x.EnrollmentDate).ThenByDescending(x => x.OrderNumber).Take(500).ToListAsync(cancellationToken);
      var extras = await ExtrasAsync(orders, cancellationToken);
      return Ok(orders.Select(order => ToDto(order, extras)).ToList());
    }

    /// <summary>
    /// Online payments waiting for confirmation (user decision 2026-12-03): the owner, and employees the owner opened receipts
    /// to (a 顾问 only on the orders they can see).
    /// </summary>
    [HttpGet("payment-reviews")]
    public async Task<ActionResult<IList<OnlineOrderPaymentDTO>>> GetPendingPayments(CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Receipts, cancellationToken)) return Forbid();
      var visible = (await VisibleAsync()).Select(x => x.Id);
      var payments = await _context.OnlineOrderPayments.AsNoTracking().Include(x => x.OnlineOrder).ThenInclude(x => x!.StudentProfile)
        .Where(x => x.ReviewStatus == Pending && visible.Contains(x.OnlineOrderId)).OrderBy(x => x.SubmittedAt).ToListAsync(cancellationToken);
      return Ok(payments.Select(ToPaymentDto).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<OnlineOrderDTO>> Create([FromBody] SaveOnlineOrderDTO request, CancellationToken cancellationToken)
    {
      var now = DateTime.UtcNow;
      var userId = await CurrentUserIdAsync();
      var order = new OnlineOrder
      {
        Id = Guid.NewGuid(),
        OrderNumber = "",
        Partner = "",
        PackageName = "",
        Status = "进行中",
        CreatedByUserId = userId,
        CreatedByName = await CurrentUserNameAsync(userId),
        CreatedAt = now,
        LastUpdated = now,
      };
      // A 顾问 who leaves the person in charge empty takes the order (as for offline orders); a 助理顾问 is linked as the assistant
      // and must choose the 主顾问 (user decision 2026-12-02).
      if (!SeesAll())
      {
        var self = userId == null ? null : await _userManager.FindByIdAsync(userId);
        if (self?.IsAssistantConsultant == true)
        {
          if (string.IsNullOrWhiteSpace(request.AssistantUserId)) request.AssistantUserId = userId;
        }
        else if (string.IsNullOrWhiteSpace(request.ConsultantUserId)) request.ConsultantUserId = userId;
      }
      var error = await ApplyAsync(order, request, cancellationToken);
      if (error != null) return BadRequest(error);

      order.OrderNumber = await OrderNumbers.NextAsync(_context.OnlineOrders.Select(x => (string?)x.OrderNumber), "OL-", 4, cancellationToken);
      _context.OnlineOrders.Add(order);
      new ChangeLog(_context, User).Field(LogOrder, order.Id.ToString(), null, "建立线上订单", null,
        $"{order.OrderNumber} · {order.Partner} · {order.PackageName} · {ChangeLog.Money(order.DealAmount, "CNY")}");
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch (DbUpdateException)
      {
        order.OrderNumber = await OrderNumbers.NextAsync(_context.OnlineOrders.AsNoTracking().Select(x => (string?)x.OrderNumber), "OL-", 4, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
      }
      await NotifyAssignedAsync(order, null, null, cancellationToken);
      if (order.PreviousOrderId is Guid previousId) await NotifyRenewedAsync(order, previousId, cancellationToken);
      return Ok(await LoadDtoAsync(order.Id, cancellationToken));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<OnlineOrderDTO>> Update(Guid id, [FromBody] SaveOnlineOrderDTO request, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      var before = await LoggedAsync(order);
      var consultantBefore = order.ConsultantUserId;
      var assistantBefore = order.AssistantUserId;
      if (!SeesAll() && string.IsNullOrWhiteSpace(request.ConsultantUserId)) request.ConsultantUserId = order.ConsultantUserId;
      var error = await ApplyAsync(order, request, cancellationToken);
      if (error != null) return BadRequest(error);
      order.LastUpdated = DateTime.UtcNow;

      var after = await LoggedAsync(order);
      var reason = Clean(request.ChangeReason);
      if (before["成交金额"] != after["成交金额"] && reason == null) return BadRequest("修改了成交金额，请填写修改原因。");
      var log = new ChangeLog(_context, User) { Reason = reason };
      foreach (var (field, oldValue) in before) log.Field(LogOrder, order.Id.ToString(), null, field, oldValue, after[field]);
      await _context.SaveChangesAsync(cancellationToken);
      await NotifyAssignedAsync(order, consultantBefore, assistantBefore, cancellationToken);
      return Ok(await LoadDtoAsync(order.Id, cancellationToken));
    }

    [HttpGet("{id:guid}/change-log")]
    public async Task<ActionResult<IList<ChangeLogEntryDTO>>> GetChangeLog(Guid id, CancellationToken cancellationToken)
    {
      if (!await (await VisibleAsync()).AnyAsync(x => x.Id == id, cancellationToken)) return NotFound();
      var key = id.ToString();
      var paymentIds = await _context.OnlineOrderPayments.Where(x => x.OnlineOrderId == id).Select(x => x.Id.ToString()).ToListAsync(cancellationToken);
      var entries = await _context.ChangeLogEntries.AsNoTracking()
        .Where(x => (x.EntityType == LogOrder && x.EntityId == key) || (x.EntityType == "OnlineOrderPayment" && paymentIds.Contains(x.EntityId)))
        .OrderByDescending(x => x.ChangedAt).Take(300).ToListAsync(cancellationToken);
      return Ok(entries.Select(x => new ChangeLogEntryDTO
      {
        Field = x.Field,
        OldValue = x.OldValue,
        NewValue = x.NewValue,
        Reason = x.Reason,
        ChangedByName = x.ChangedByName,
        ChangedAt = DateTime.SpecifyKind(x.ChangedAt, DateTimeKind.Utc),
      }).ToList());
    }

    [HttpPost("{id:guid}/payments")]
    [RequestSizeLimit(MaxFileBytes + 1024 * 1024)]
    public async Task<ActionResult<OnlineOrderPaymentDTO>> SubmitPayment(Guid id, [FromForm] OnlineOrderPaymentSubmissionDTO request, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).Include(x => x.StudentProfile).Include(x => x.Payments).Include(x => x.Refunds)
        .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      if (order.Status == "已取消") return BadRequest("订单已取消，不能再登记收款。");
      if (string.IsNullOrWhiteSpace(request.PayerName)) return BadRequest("请填写付款人。");
      if (!Stages.Contains(request.Stage?.Trim())) return BadRequest("款项类型无效。");
      if (request.Amount <= 0) return BadRequest("金额必须大于 0。");
      var currency = (request.CurrencyCode ?? "CNY").Trim().ToUpperInvariant();
      if (!Currencies.Contains(currency)) return BadRequest("币种无效。");
      if (request.PaidAt == default) return BadRequest("请选择收款日期。");
      if (request.File == null) return BadRequest("请上传付款截图。");
      var accountError = await ValidateAccountAsync(request.ReceivingAccount, cancellationToken);
      if (accountError != null) return BadRequest(accountError);
      if (request.File.Length == 0 || request.File.Length > MaxFileBytes) return BadRequest("付款截图不能为空，且不能超过 15MB。");
      var extension = Path.GetExtension(request.File.FileName);
      if (!FileTypes.TryGetValue(extension, out var contentType)) return BadRequest("付款截图仅支持 PDF、PNG、JPG 和 WebP。");
      var sha = await MoneyFiles.HashAsync(request.File, cancellationToken);
      var warnings = await PaymentWarningsAsync(order, sha, request.Amount, currency, request.PaidAt, cancellationToken);
      if (warnings.Count > 0 && !request.ConfirmWarnings) return Conflict(new { code = "warnings", warnings });

      var paymentId = Guid.NewGuid();
      var relativePath = $"online/{id:N}/payments/{paymentId:N}/{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
      var target = ResolvePath(relativePath);
      Directory.CreateDirectory(Path.GetDirectoryName(target)!);
      await using (var stream = new FileStream(target, FileMode.CreateNew, FileAccess.Write, FileShare.None))
      {
        await request.File.CopyToAsync(stream, cancellationToken);
      }

      var now = DateTime.UtcNow;
      var userId = await CurrentUserIdAsync();
      var payment = new OnlineOrderPayment
      {
        Id = paymentId,
        OnlineOrderId = id,
        OnlineOrder = order,
        PayerName = request.PayerName.Trim(),
        Stage = request.Stage.Trim(),
        Amount = decimal.Round(request.Amount, 2),
        CurrencyCode = currency,
        PaidAt = MoneyRights.ToMinute(request.PaidAt),
        ReceivingAccount = Clean(request.ReceivingAccount),
        Note = Clean(request.Note),
        ReviewStatus = Pending,
        SubmittedByUserId = userId,
        SubmittedByName = await CurrentUserNameAsync(userId),
        SubmittedAt = now,
        OriginalFileName = Path.GetFileName(request.File.FileName),
        FilePath = relativePath,
        ContentType = contentType,
        FileSha256 = sha,
        Warning = warnings.Count == 0 ? null : string.Join("；", warnings)[..Math.Min(500, string.Join("；", warnings).Length)],
      };
      try
      {
        _context.OnlineOrderPayments.Add(payment);
        new ChangeLog(_context, User).Field("OnlineOrderPayment", payment.Id.ToString(), null, "提交收款", null, PaymentText(payment));
        order.LastUpdated = now;
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        if (System.IO.File.Exists(target)) System.IO.File.Delete(target);
        throw;
      }
      _notifier.Send(Recipients.MoneyHandlers(MoneyRights.Receipts, order.ConsultantUserId, order.AssistantUserId),
        new Notice(NoticeCategory.Money, "online-payment-submitted",
          $"线上订单新收款待确认：{OnlineLabel(order)} {NoticeText.Money(payment.Amount, payment.CurrencyCode)}",
          $"{payment.Stage} · {payment.SubmittedByName} 提交", AdminLinks.OnlineOrder(order.Id, pendingPayments: true), Topics.OnlinePayment(payment.Id)), User);
      return Ok(ToPaymentDto(payment));
    }

    [HttpGet("{id:guid}/payments/{paymentId:guid}/receipt")]
    public async Task<IActionResult> DownloadReceipt(Guid id, Guid paymentId, CancellationToken cancellationToken)
    {
      if (!await (await VisibleAsync()).AnyAsync(x => x.Id == id, cancellationToken)) return NotFound();
      var payment = await _context.OnlineOrderPayments.AsNoTracking().FirstOrDefaultAsync(x => x.Id == paymentId && x.OnlineOrderId == id, cancellationToken);
      if (payment == null) return NotFound();
      var path = ResolvePath(payment.FilePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, payment.ContentType, payment.OriginalFileName, enableRangeProcessing: true);
    }

    [HttpDelete("{id:guid}/payments/{paymentId:guid}")]
    public async Task<IActionResult> DeletePayment(Guid id, Guid paymentId, CancellationToken cancellationToken)
    {
      if (!await (await VisibleAsync()).AnyAsync(x => x.Id == id, cancellationToken)) return NotFound();
      var payment = await _context.OnlineOrderPayments.FirstOrDefaultAsync(x => x.Id == paymentId && x.OnlineOrderId == id, cancellationToken);
      if (payment == null) return NotFound();
      if (payment.ReviewStatus == Confirmed) return BadRequest("已确认到账的收款不能删除。");
      new ChangeLog(_context, User).Field("OnlineOrderPayment", payment.Id.ToString(), null, "删除收款", PaymentText(payment), null);
      _context.OnlineOrderPayments.Remove(payment);
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.OnlinePayment(payment.Id), User);
      var path = ResolvePath(payment.FilePath);
      if (System.IO.File.Exists(path)) System.IO.File.Delete(path);
      return NoContent();
    }

    [HttpPost("{id:guid}/payments/{paymentId:guid}/confirm")]
    public async Task<ActionResult<OnlineOrderPaymentDTO>> ConfirmPayment(Guid id, Guid paymentId, [FromBody] StudentPaymentReviewDTO? request, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Receipts, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      if (!await (await VisibleAsync()).AnyAsync(x => x.Id == id, cancellationToken)) return NotFound();
      var payment = await _context.OnlineOrderPayments.Include(x => x.OnlineOrder).ThenInclude(x => x!.StudentProfile)
        .FirstOrDefaultAsync(x => x.Id == paymentId && x.OnlineOrderId == id, cancellationToken);
      if (payment == null) return NotFound();
      if (payment.ReviewStatus != Pending) return BadRequest("只有待确认的收款可以确认到账。");
      var selfError = MoneyRights.SelfCheck(User, payment.SubmittedByUserId, "收款");
      if (selfError != null) return StatusCode(403, selfError);
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, payment.PaidAt, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      var cny = payment.CurrencyCode == "CNY" ? payment.Amount : request?.CnyAmount;
      if (cny is not > 0) return BadRequest("外币收款请填写实际到账的人民币金额。");

      var now = DateTime.UtcNow;
      var userId = await CurrentUserIdAsync();
      var userName = await CurrentUserNameAsync(userId);
      _context.LedgerEntries.Add(new LedgerEntry
      {
        Id = Guid.NewGuid(),
        Number = await OrderNumbers.NextAsync(_context.LedgerEntries.Select(x => (string?)x.Number), OrderNumbers.LedgerPrefix, 5, cancellationToken),
        Date = payment.PaidAt.Date,
        OnlineOrderId = id,
        OnlineOrderPaymentId = payment.Id,
        BusinessType = "线上课程",
        EntryType = "学生收款",
        Stage = payment.Stage,
        Amount = payment.Amount,
        CurrencyCode = payment.CurrencyCode,
        CnyAmount = cny.Value,
        Rate = payment.CurrencyCode == "CNY" ? 1m : Math.Round(cny.Value / payment.Amount, 6),
        RateDate = payment.CurrencyCode == "CNY" ? null : (request?.RateDate?.Date ?? now.Date),
        RateSource = payment.CurrencyCode == "CNY" ? null : Clean(request?.RateSource) ?? "实际到账",
        Account = payment.ReceivingAccount,
        Counterparty = payment.PayerName,
        Note = Clean(request?.Note),
        CreatedByUserId = userId,
        CreatedByName = userName,
        CreatedAt = now,
      });
      new ChangeLog(_context, User) { Reason = Clean(request?.Note) }
        .Field("OnlineOrderPayment", payment.Id.ToString(), null, "收款状态", $"待确认 · {PaymentText(payment)}", $"已确认到账 · {PaymentText(payment)}");
      payment.ReviewStatus = Confirmed;
      payment.ReviewNote = Clean(request?.Note);
      payment.ReviewedByName = userName;
      payment.ReviewedAt = now;
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.OnlinePayment(payment.Id), User);
      _notifier.Send(Recipients.Users(payment.SubmittedByUserId, payment.OnlineOrder?.ConsultantUserId), new Notice(NoticeCategory.Money, "online-payment-confirmed",
        $"线上订单收款已确认到账：{OnlineLabel(payment.OnlineOrder)} {NoticeText.Money(payment.Amount, payment.CurrencyCode)}",
        payment.Stage, AdminLinks.OnlineOrder(payment.OnlineOrderId)), User);
      return Ok(ToPaymentDto(payment));
    }

    [HttpPost("{id:guid}/payments/{paymentId:guid}/return")]
    public async Task<ActionResult<OnlineOrderPaymentDTO>> ReturnPayment(Guid id, Guid paymentId, [FromBody] ReturnStudentPaymentReviewDTO request, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Receipts, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      if (!await (await VisibleAsync()).AnyAsync(x => x.Id == id, cancellationToken)) return NotFound();
      var payment = await _context.OnlineOrderPayments.Include(x => x.OnlineOrder).ThenInclude(x => x!.StudentProfile)
        .FirstOrDefaultAsync(x => x.Id == paymentId && x.OnlineOrderId == id, cancellationToken);
      if (payment == null) return NotFound();
      if (payment.ReviewStatus != Pending) return BadRequest("只有待确认的收款可以退回。");
      var reason = Clean(request.Reason);
      if (reason == null) return BadRequest("请填写退回原因。");
      new ChangeLog(_context, User) { Reason = reason }
        .Field("OnlineOrderPayment", payment.Id.ToString(), null, "收款状态", $"待确认 · {PaymentText(payment)}", $"退回修改 · {PaymentText(payment)}");
      payment.ReviewStatus = Returned;
      payment.ReviewNote = reason;
      payment.ReviewedByName = await CurrentUserNameAsync(await CurrentUserIdAsync());
      payment.ReviewedAt = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.OnlinePayment(payment.Id), User);
      _notifier.Send(Recipients.Users(payment.SubmittedByUserId), new Notice(NoticeCategory.Money, "online-payment-returned",
        $"线上订单收款被退回修改：{OnlineLabel(payment.OnlineOrder)} {NoticeText.Money(payment.Amount, payment.CurrencyCode)}",
        NoticeText.Reason(payment.ReviewNote), AdminLinks.OnlineOrder(payment.OnlineOrderId)), User);
      return Ok(ToPaymentDto(payment));
    }

    private async Task<string?> ApplyAsync(OnlineOrder order, SaveOnlineOrderDTO request, CancellationToken cancellationToken)
    {
      if (request.StudentProfileId == Guid.Empty) return "请选择学生档案。";
      if (request.StudentProfileId != order.StudentProfileId)
      {
        var profiles = _context.StudentProfiles.Where(x => x.Id == request.StudentProfileId);
        if (!SeesAll()) profiles = profiles.Where(StudentOwnership.ProfileVisibleTo(_context.StudentApplications, _context.OnlineOrders, await CurrentUserIdAsync() ?? ""));
        if (!await profiles.AnyAsync(cancellationToken)) return "找不到这个学生档案，或者它属于其他顾问的学生，请联系管理关联。";
      }
      var partner = Clean(request.Partner);
      if (partner == null || !Partners.Contains(partner)) return "请选择合作方。";
      var package = Clean(request.PackageName);
      if (package == null) return "请填写套餐名称。";
      var courseType = partner == "11 Talk" ? Clean(request.CourseType) : null;
      if (partner == "11 Talk" && courseType is not ("固定课程" or "自由预约")) return "11 Talk 订单请选择课程类型：固定课程或自由预约。";
      // 25 and 50 minutes are the usual lengths (and have floor prices); 11 Talk also sells 40-minute lessons.
      if (request.LessonMinutes is < 10 or > 120) return "每节时长请填 10 到 120 分钟。";
      if (request.Months < 1) return "购买月数至少 1 个月。";
      if (request.LessonsPurchased < 1) return "请填写购买节数。";
      if (request.DealAmount <= 0) return "请填写成交金额。";
      var enrolled = (request.EnrollmentDate ?? order.EnrollmentDate).Date;
      if (enrolled == default) enrolled = DateTime.UtcNow.AddHours(8).Date;
      if (request.StartDate.HasValue && enrolled > request.StartDate.Value.Date) return "成交日期不能晚于开课日期。";
      if (request.StartDate.HasValue && request.ExpiryDate.HasValue && request.ExpiryDate < request.StartDate) return "有效期不能早于开课日期。";
      var status = Clean(request.Status) ?? "进行中";
      if (!Statuses.Contains(status)) return "订单状态无效。";
      var pauseError = PauseTransition(order, status);
      if (pauseError != null) return pauseError;

      // 助理顾问 (2026-12-05) never decide who is in charge or how the commission is shared: on an existing order the 主顾问,
      // 提成归属 and 代理订单 stay as they are; a new order gets them from its 主顾问 later.
      if (await MoneyRights.IsAssistantAsync(_context, User, cancellationToken))
      {
        if (order.OrderNumber.Length > 0)
        {
          request.ConsultantUserId = order.ConsultantUserId;
          request.IsAgency = order.IsAgency;
          request.CommissionSplits = Splits(order.CommissionSplitsJson);
        }
        else
        {
          request.IsAgency = false;
          request.CommissionSplits = new List<CommissionSplitDTO>();
        }
      }
      Guid? previousId = request.PreviousOrderId is Guid asked && asked != Guid.Empty ? asked : null;
      if (previousId != null && previousId != order.PreviousOrderId)
      {
        if (previousId == order.Id) return "续费不能接自己这张订单。";
        var previous = await (await VisibleAsync()).AsNoTracking().FirstOrDefaultAsync(x => x.Id == previousId, cancellationToken);
        if (previous == null) return "找不到要续费的上一张订单。";
        if (previous.StudentProfileId != request.StudentProfileId) return "续费订单必须是同一个学生档案。";
        if (previous.PreviousOrderId == order.Id && order.OrderNumber.Length > 0) return "这两张订单不能互相续费。";
      }

      var consultantId = Clean(request.ConsultantUserId);
      if (consultantId != null && consultantId != order.ConsultantUserId && !await IsActiveEmployeeAsync(consultantId, assistant: false)) return "负责顾问（主顾问）必须是在职的顾问、管理或老板账号。";
      var assistantId = Clean(request.AssistantUserId);
      if (assistantId != null && assistantId != order.AssistantUserId && !await IsActiveEmployeeAsync(assistantId, assistant: true)) return "助理顾问必须是在职的助理顾问账号。";
      if (assistantId != null && assistantId == consultantId) return "助理顾问不能和负责顾问是同一个人。";
      if (assistantId != null && consultantId == null) return StudentOwnership.AssistantNeedsLead;
      var splits = request.CommissionSplits.Where(x => !string.IsNullOrWhiteSpace(x.UserId)).ToList();
      if (splits.Count > 0)
      {
        if (splits.Select(x => x.UserId).Distinct().Count() != splits.Count) return "同一位员工只能出现一次。";
        if (splits.Any(x => x.Percent <= 0) || splits.Sum(x => x.Percent) != 100m) return "提成比例加起来必须是 100%。";
        var current = Splits(order.CommissionSplitsJson).Select(x => x.UserId).ToHashSet();
        foreach (var split in splits)
        {
          if (!current.Contains(split.UserId) && !await IsActiveEmployeeAsync(split.UserId)) return "提成归属人必须是在职员工账号。";
        }
      }

      if (status == "已取消")
      {
        var reason = Clean(request.CancelReason);
        if (reason == null) return "取消订单请填写取消原因和退款处理（退款金额，或不退）。";
        order.CancelReason = reason.Length > 500 ? reason[..500] : reason;
        order.CancelledAt ??= DateTime.UtcNow;
      }
      else
      {
        order.CancelReason = null;
        order.CancelledAt = null;
      }

      order.StudentProfileId = request.StudentProfileId;
      order.Partner = partner;
      order.PackageName = package.Length > 100 ? package[..100] : package;
      order.CourseType = courseType;
      order.LessonMinutes = request.LessonMinutes;
      order.Months = request.Months;
      order.LessonsPerMonth = request.LessonsPerMonth;
      order.LessonsPurchased = request.LessonsPurchased;
      order.BonusLessons = request.BonusLessons;
      order.EnrollmentDate = enrolled;
      order.StartDate = request.StartDate?.Date;
      order.ExpiryDate = request.ExpiryDate?.Date ?? request.StartDate?.Date.AddMonths(request.Months).AddDays(-1);
      order.DealAmount = decimal.Round(request.DealAmount, 2);
      order.Status = status;
      if (request.AccountOpened && !order.AccountOpened) order.AccountOpenedAt = DateTime.UtcNow;
      if (!request.AccountOpened) order.AccountOpenedAt = null;
      order.AccountOpened = request.AccountOpened;
      order.ConsultantUserId = consultantId;
      order.AssistantUserId = assistantId;
      order.IsAgency = request.IsAgency;
      order.CommissionSplitsJson = splits.Count == 0 ? null
        : JsonSerializer.Serialize(splits.Select(x => new CommissionSplitDTO { UserId = x.UserId, Percent = x.Percent }), Json);
      order.Note = Clean(request.Note);
      order.PreviousOrderId = previousId;
      return null;
    }

    private async Task<Dictionary<string, string?>> LoggedAsync(OnlineOrder order)
    {
      var names = await EmployeeNamesAsync(new[] { order });
      string? Name(string? id) => id == null ? null : names.GetValueOrDefault(id) ?? id;
      return new Dictionary<string, string?>
      {
        ["学生档案"] = await _context.StudentProfiles.AsNoTracking().Where(x => x.Id == order.StudentProfileId)
          .Select(x => (x.ChineseName ?? "") + " " + x.PassportName).FirstOrDefaultAsync(),
        ["合作方与套餐"] = $"{order.Partner} · {order.PackageName}{(order.CourseType == null ? "" : " · " + order.CourseType)}",
        ["课时"] = $"{order.LessonMinutes} 分钟 · {order.Months} 个月 · 每月 {order.LessonsPerMonth} 节 · 购买 {order.LessonsPurchased} 节 · 赠送 {order.BonusLessons} 节",
        ["开课与有效期"] = $"{ChangeLog.Date(order.StartDate) ?? "未定"} 至 {ChangeLog.Date(order.ExpiryDate) ?? "未定"}",
        ["成交金额"] = ChangeLog.Money(order.DealAmount, "CNY"),
        ["订单状态"] = order.Status,
        ["取消原因"] = order.CancelReason,
        ["账号开通"] = order.AccountOpened ? "已开通" : "未开通",
        ["负责顾问"] = Name(order.ConsultantUserId),
        ["助理顾问"] = Name(order.AssistantUserId),
        ["代理订单"] = order.IsAgency ? "是（无内部提成）" : "否",
        ["提成归属"] = string.Join("、", Splits(order.CommissionSplitsJson).Select(x => $"{Name(x.UserId)} {x.Percent:0.##}%")),
        ["续费自"] = order.PreviousOrderId == null ? null
          : await _context.OnlineOrders.AsNoTracking().Where(x => x.Id == order.PreviousOrderId).Select(x => x.OrderNumber).FirstOrDefaultAsync(),
      };
    }

    private static IQueryable<OnlineOrder> WithDetails(IQueryable<OnlineOrder> query) =>
      query.Include(x => x.StudentProfile).Include(x => x.Payments).Include(x => x.Refunds).Include(x => x.PartnerPayments)
        .Include(x => x.Schedules).Include(x => x.Lessons);

    private async Task<OnlineOrderDTO> LoadDtoAsync(Guid id, CancellationToken cancellationToken)
    {
      var order = await WithDetails(_context.OnlineOrders).AsNoTracking().AsSplitQuery().FirstAsync(x => x.Id == id, cancellationToken);
      return ToDto(order, await ExtrasAsync(new[] { order }, cancellationToken));
    }

    /// <summary>What the order list needs beyond the orders themselves, loaded once per request.</summary>
    private sealed record OnlineExtras(
      IReadOnlyDictionary<string, string> Names,
      IReadOnlyDictionary<Guid, decimal> LedgerCny,
      IReadOnlyDictionary<Guid, (Guid Id, string Number)> Next,
      IReadOnlyDictionary<Guid, string> PreviousNumbers,
      IReadOnlySet<Guid> DeleteAsked,
      RuleBook Rules,
      bool SeesAll,
      string? UserId,
      bool IsAssistant,
      bool CanPaySchools,
      IReadOnlyDictionary<Guid, string> Teachers);

    private async Task<OnlineExtras> ExtrasAsync(IList<OnlineOrder> orders, CancellationToken cancellationToken)
    {
      var ids = orders.Select(x => x.Id).ToList();
      var paymentIds = orders.SelectMany(x => x.Payments).Where(x => x.ReviewStatus == Confirmed && x.CurrencyCode != "CNY").Select(x => (Guid?)x.Id).ToList();
      var ledger = paymentIds.Count == 0 ? new Dictionary<Guid, decimal>()
        : await _context.LedgerEntries.AsNoTracking().Where(x => paymentIds.Contains(x.OnlineOrderPaymentId))
          .ToDictionaryAsync(x => x.OnlineOrderPaymentId!.Value, x => x.CnyAmount, cancellationToken);
      var next = (await _context.OnlineOrders.AsNoTracking().Where(x => x.PreviousOrderId != null && ids.Contains(x.PreviousOrderId.Value))
          .Select(x => new { Previous = x.PreviousOrderId!.Value, x.Id, x.OrderNumber, x.CreatedAt }).ToListAsync(cancellationToken))
        .GroupBy(x => x.Previous).ToDictionary(g => g.Key, g => g.OrderBy(x => x.CreatedAt).Select(x => (x.Id, x.OrderNumber)).Last());
      var previousIds = orders.Where(x => x.PreviousOrderId != null).Select(x => x.PreviousOrderId!.Value).Distinct().ToList();
      var previousNumbers = previousIds.Count == 0 ? new Dictionary<Guid, string>()
        : await _context.OnlineOrders.AsNoTracking().Where(x => previousIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, x => x.OrderNumber, cancellationToken);
      var deleteAsked = (await _context.OrderDeletionRequests.AsNoTracking()
        .Where(x => x.Status == OrderDeletionRequest.Pending && x.OnlineOrderId != null && ids.Contains(x.OnlineOrderId.Value))
        .Select(x => x.OnlineOrderId!.Value).ToListAsync(cancellationToken)).ToHashSet();
      var rules = new RuleBook(await _context.FinanceRules.AsNoTracking().Where(x => x.Kind == FinanceRuleKinds.PartnerCostRate).ToListAsync(cancellationToken));
      var userId = await CurrentUserIdAsync();
      var isAssistant = await MoneyRights.IsAssistantAsync(_context, User, cancellationToken);
      var canPay = await MoneyRights.CanAsync(_context, User, MoneyRights.SchoolPayments, cancellationToken);
      var teachers = await _context.OnlineTeachers.AsNoTracking().ToDictionaryAsync(x => x.Id, x => x.Name, cancellationToken);
      return new OnlineExtras(await EmployeeNamesAsync(orders), ledger, next, previousNumbers, deleteAsked, rules, SeesAll(), userId, isAssistant, canPay, teachers);
    }

    /// <summary>Who sees what we pay the partner (as 付学校款): the owner, 管理, the order's 主顾问, and a 顾问 given school payments.</summary>
    private static bool SeesPartner(OnlineOrder order, OnlineExtras extras) =>
      extras.SeesAll || (!extras.IsAssistant && extras.UserId != null && (order.ConsultantUserId == extras.UserId || extras.CanPaySchools));

    /// <summary>Confirmed yuan of a receipt: its amount in yuan, else the ledger row's actual yuan.</summary>
    private static decimal ReceiptCny(OnlineOrderPayment payment, IReadOnlyDictionary<Guid, decimal> ledger) =>
      payment.CurrencyCode == "CNY" ? payment.Amount : ledger.GetValueOrDefault(payment.Id);

    /// <summary>The partner cost rule key (as CommissionEngine): 11 Talk/固定课程, 11 Talk/自由预约 or CPILS; null for 思达启航.</summary>
    public static string? PartnerCostKey(OnlineOrder order) =>
      order.Partner == "思达启航" ? null : order.Partner == "11 Talk" ? $"11 Talk/{order.CourseType}" : order.Partner;

    private static OnlineOrderDTO ToDto(OnlineOrder order, OnlineExtras extras)
    {
      var names = extras.Names;
      var confirmed = order.Payments.Where(x => x.ReviewStatus == Confirmed).OrderBy(x => x.PaidAt).ThenBy(x => x.SubmittedAt).ToList();
      decimal paid = 0;
      DateTime? fullyPaid = null;
      foreach (var payment in confirmed)
      {
        paid += ReceiptCny(payment, extras.LedgerCny);
        if (fullyPaid == null && paid >= order.DealAmount) fullyPaid = payment.PaidAt;
      }
      var refunded = order.Refunds.Where(x => x.Status == Confirmed).Sum(x => x.CnyAmount ?? (x.CurrencyCode == "CNY" ? x.Amount : 0));
      var seesPartner = SeesPartner(order, extras);
      decimal? rate = null;
      var key = PartnerCostKey(order);
      if (seesPartner && key != null) rate = extras.Rules.Get(FinanceRuleKinds.PartnerCostRate, null, key, fullyPaid ?? DateTime.UtcNow.AddHours(8));
      var next = extras.Next.TryGetValue(order.Id, out var found) ? found : ((Guid Id, string Number)?)null;
      return new OnlineOrderDTO
      {
        Id = order.Id,
        OrderNumber = order.OrderNumber,
        StudentProfileId = order.StudentProfileId,
        StudentName = order.StudentProfile == null ? null : StudentProfilesController.DisplayName(order.StudentProfile),
        StudentPhone = order.StudentProfile?.Phone,
        Partner = order.Partner,
        PackageName = order.PackageName,
        CourseType = order.CourseType,
        LessonMinutes = order.LessonMinutes,
        Months = order.Months,
        LessonsPerMonth = order.LessonsPerMonth,
        LessonsPurchased = order.LessonsPurchased,
        BonusLessons = order.BonusLessons,
        EnrollmentDate = order.EnrollmentDate,
        StartDate = order.StartDate,
        ExpiryDate = order.ExpiryDate,
        DealAmount = order.DealAmount,
        Status = order.Status,
        CancelReason = order.CancelReason,
        CancelledAt = order.CancelledAt == null ? null : DateTime.SpecifyKind(order.CancelledAt.Value, DateTimeKind.Utc),
        AccountOpened = order.AccountOpened,
        AccountOpenedAt = order.AccountOpenedAt == null ? null : DateTime.SpecifyKind(order.AccountOpenedAt.Value, DateTimeKind.Utc),
        ConsultantUserId = order.ConsultantUserId,
        ConsultantName = order.ConsultantUserId == null ? null : names.GetValueOrDefault(order.ConsultantUserId),
        AssistantUserId = order.AssistantUserId,
        AssistantName = order.AssistantUserId == null ? null : names.GetValueOrDefault(order.AssistantUserId),
        IsAgency = order.IsAgency,
        CommissionSplits = Splits(order.CommissionSplitsJson)
          .Select(x => new CommissionSplitDTO { UserId = x.UserId, Percent = x.Percent, Name = names.GetValueOrDefault(x.UserId) }).ToList(),
        Note = order.Note,
        PaidCny = paid,
        RemainingCny = Math.Max(0, order.DealAmount - (paid - refunded)),
        FullyPaidDate = fullyPaid,
        CreatedByName = order.CreatedByName,
        CreatedAt = DateTime.SpecifyKind(order.CreatedAt, DateTimeKind.Utc),
        LastUpdated = DateTime.SpecifyKind(order.LastUpdated, DateTimeKind.Utc),
        Payments = order.Payments.OrderByDescending(x => x.PaidAt).ThenByDescending(x => x.SubmittedAt).Select(ToPaymentDto).ToList(),
        PendingCny = order.Payments.Where(x => x.ReviewStatus == Pending && x.CurrencyCode == "CNY").Sum(x => x.Amount),
        RefundedCny = refunded,
        Refunds = order.Refunds.OrderByDescending(x => x.SubmittedAt).Select(x => ToRefundDto(x, order)).ToList(),
        CanSeePartner = seesPartner,
        PartnerCostRate = rate,
        PartnerDueCny = rate == null ? null : Math.Round((paid - refunded) * rate.Value, 2),
        PartnerPaidCny = seesPartner ? order.PartnerPayments.Where(x => x.Status == OnlinePartnerPayment.Paid).Sum(x => x.CnyAmount ?? 0) : 0,
        PartnerPendingCny = seesPartner ? order.PartnerPayments.Where(x => x.Status == OnlinePartnerPayment.Pending && x.CurrencyCode == "CNY").Sum(x => x.Amount) : 0,
        PartnerPayments = seesPartner ? order.PartnerPayments.OrderByDescending(x => x.SubmittedAt).Select(x => ToPartnerDto(x, order, paid - refunded)).ToList() : new List<OnlinePartnerPaymentDTO>(),
        PreviousOrderId = order.PreviousOrderId,
        PreviousOrderNumber = order.PreviousOrderId == null ? null : extras.PreviousNumbers.GetValueOrDefault(order.PreviousOrderId.Value),
        NextOrderId = next?.Id,
        NextOrderNumber = next?.Number,
        ReminderMarks = Marks(order.ReminderMarksJson),
        DeleteRequested = extras.DeleteAsked.Contains(order.Id),
        LessonSummary = Summary(order, OnlineLessonPlan.Build(OnlineLessonPlan.InputOf(order), StudentNotifications.ChinaNow()), extras.Teachers),
        Schedules = order.Schedules.OrderBy(x => x.From).Select(x => ScheduleDto(x, extras.Teachers)).ToList(),
        PausedFrom = order.PausedFrom,
        PausedUntil = order.PausedUntil,
        PauseReason = order.PauseReason,
        PauseCount = order.PauseCount,
        Pauses = OnlineLessonPlan.Pauses(order.PausesJson)
          .Select(x => new OnlinePauseDTO { From = x.From, To = x.To, Days = x.Days, Reason = x.Reason, Kind = x.Kind }).ToList(),
      };
    }

    /// <summary>
    /// Warnings before an online receipt is saved (user decision 2026-12-03): the same screenshot on another receipt, the same amount
    /// at the same minute on this order, or more yuan than the deal price (pending receipts included).
    /// </summary>
    private async Task<List<string>> PaymentWarningsAsync(OnlineOrder order, string sha, decimal amount, string currency, DateTime paidAt, CancellationToken cancellationToken)
    {
      var warnings = new List<string>();
      var online = await _context.OnlineOrderPayments.AsNoTracking().Where(x => x.FileSha256 == sha && x.ReviewStatus != Returned)
        .Select(x => new { x.OnlineOrder!.OrderNumber, x.Amount, x.CurrencyCode }).Take(3).ToListAsync(cancellationToken);
      foreach (var row in online) warnings.Add($"疑似重复：这张截图已经在 {row.OrderNumber} 的收款（{ChangeLog.Money(row.Amount, row.CurrencyCode)}）里提交过");
      var offline = await _context.StudentPayments.AsNoTracking().Where(x => x.FileSha256 == sha && x.ReviewStatus != Returned)
        .Select(x => new { x.StudentApplication!.OrderNumber, x.Amount, x.CurrencyCode }).Take(3).ToListAsync(cancellationToken);
      foreach (var row in offline) warnings.Add($"疑似重复：这张截图已经在线下订单 {row.OrderNumber ?? "未编号"} 的收款（{ChangeLog.Money(row.Amount, row.CurrencyCode)}）里提交过");
      var minute = MoneyRights.ToMinute(paidAt);
      if (minute.TimeOfDay != TimeSpan.Zero && order.Payments.Any(x => x.ReviewStatus != Returned && x.PaidAt == minute
        && x.Amount == decimal.Round(amount, 2) && x.CurrencyCode == currency))
      {
        warnings.Add("疑似重复：这个订单已经有一笔同金额、同一分钟的收款");
      }
      if (currency == "CNY" && order.DealAmount > 0)
      {
        var refunded = order.Refunds.Where(x => x.Status == Confirmed && x.CurrencyCode == "CNY").Sum(x => x.Amount);
        var after = order.Payments.Where(x => x.ReviewStatus != Returned && x.CurrencyCode == "CNY").Sum(x => x.Amount) - refunded + decimal.Round(amount, 2);
        if (after > order.DealAmount + 0.005m)
          warnings.Add($"多收：交完这笔后已收 {ChangeLog.Money(after, "CNY")}（含待确认），成交价 {ChangeLog.Money(order.DealAmount, "CNY")}，多 {ChangeLog.Money(after - order.DealAmount, "CNY")}");
      }
      return warnings;
    }

    private static OnlineOrderPaymentDTO ToPaymentDto(OnlineOrderPayment payment) => new()
    {
      Id = payment.Id,
      OnlineOrderId = payment.OnlineOrderId,
      OrderNumber = payment.OnlineOrder?.OrderNumber,
      StudentName = payment.OnlineOrder?.StudentProfile == null ? null : StudentProfilesController.DisplayName(payment.OnlineOrder.StudentProfile),
      PayerName = payment.PayerName,
      Stage = payment.Stage,
      Amount = payment.Amount,
      CurrencyCode = payment.CurrencyCode,
      PaidAt = payment.PaidAt,
      ReceivingAccount = payment.ReceivingAccount,
      Note = payment.Note,
      ReviewStatus = payment.ReviewStatus,
      ReviewNote = payment.ReviewNote,
      SubmittedByName = payment.SubmittedByName,
      SubmittedAt = DateTime.SpecifyKind(payment.SubmittedAt, DateTimeKind.Utc),
      ReviewedByName = payment.ReviewedByName,
      ReviewedAt = payment.ReviewedAt == null ? null : DateTime.SpecifyKind(payment.ReviewedAt.Value, DateTimeKind.Utc),
      OriginalFileName = payment.OriginalFileName,
      Warning = payment.Warning,
    };

    private static string PaymentText(OnlineOrderPayment payment) =>
      $"{payment.Stage} {ChangeLog.Money(payment.Amount, payment.CurrencyCode)} · {ChangeLog.Date(payment.PaidAt)} · {payment.ReceivingAccount ?? "未填账户"}";

    private static List<CommissionSplitDTO> Splits(string? json)
    {
      if (string.IsNullOrWhiteSpace(json)) return new();
      try { return JsonSerializer.Deserialize<List<CommissionSplitDTO>>(json, Json) ?? new(); }
      catch (JsonException) { return new(); }
    }

    private async Task<IReadOnlyDictionary<string, string>> EmployeeNamesAsync(IEnumerable<OnlineOrder> orders)
    {
      var ids = orders.SelectMany(order => Splits(order.CommissionSplitsJson).Select(x => x.UserId).Append(order.ConsultantUserId).Append(order.AssistantUserId))
        .Where(id => id != null).Select(id => id!).Distinct().ToList();
      return await _context.Users.AsNoTracking().Where(x => ids.Contains(x.Id))
        .ToDictionaryAsync(x => x.Id, x => string.IsNullOrWhiteSpace((x.FirstName + " " + x.LastName).Trim()) ? (x.Email ?? "员工") : (x.FirstName + " " + x.LastName).Trim());
    }

    /// <param name="assistant">null: any employee (commission splits); true: a 助理顾问 account; false: a 主顾问 (顾问, 管理 or the owner).</param>
    private async Task<bool> IsActiveEmployeeAsync(string userId, bool? assistant = null)
    {
      var user = await _userManager.FindByIdAsync(userId);
      if (user == null || user.DeactivatedAt != null) return false;
      if (assistant.HasValue && user.IsAssistantConsultant != assistant.Value) return false;
      var roles = await _userManager.GetRolesAsync(user);
      return roles.Any(role => role is "Admin" or "Manager" or "Staff");
    }

    /// <summary>Same rule as offline payments: once any active receiving account exists, a payment must pick one of them.</summary>
    private async Task<string?> ValidateAccountAsync(string? account, CancellationToken cancellationToken)
    {
      var active = await _context.ReceivingAccounts.Where(x => x.Active).Select(x => x.Name).ToListAsync(cancellationToken);
      if (active.Count == 0) return null;
      var name = Clean(account);
      if (name == null) return "请选择收款账户。";
      return active.Contains(name) ? null : "请从收款账户列表里选择。";
    }

    private async Task<IQueryable<OnlineOrder>> VisibleAsync()
    {
      IQueryable<OnlineOrder> query = _context.OnlineOrders;
      return SeesAll() ? query : query.Where(StudentOwnership.OnlineVisibleTo(await CurrentUserIdAsync() ?? ""));
    }

    private string ResolvePath(string relativePath)
    {
      var configured = _configuration["StudentDocuments:RootPath"];
      var rootPath = string.IsNullOrWhiteSpace(configured)
        ? Path.Combine(_environment.ContentRootPath, "App_Data", "student-documents")
        : Path.IsPathRooted(configured) ? configured : Path.Combine(_environment.ContentRootPath, configured);
      var root = Path.GetFullPath(rootPath).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
      var candidate = Path.GetFullPath(Path.Combine(root, relativePath.Replace('/', Path.DirectorySeparatorChar)));
      if (!candidate.StartsWith($"{root}{Path.DirectorySeparatorChar}", StringComparison.OrdinalIgnoreCase)) throw new InvalidOperationException("Invalid document path.");
      return candidate;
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

    private async Task<string?> CurrentUserNameAsync(string? userId)
    {
      var user = userId == null ? null : await _userManager.FindByIdAsync(userId);
      var name = user == null ? null : $"{user.FirstName} {user.LastName}".Trim();
      return string.IsNullOrWhiteSpace(name) ? User.Identity?.Name : name;
    }

    // ================= employee reminders (user request 2026-12-04) =================

    private static string OnlineLabel(OnlineOrder? order)
    {
      if (order == null) return "线上订单";
      var name = order.StudentProfile == null ? null : StudentProfilesController.DisplayName(order.StudentProfile);
      return string.IsNullOrWhiteSpace(name) ? order.OrderNumber : $"{name}（{order.OrderNumber}）";
    }

    /// <summary>Tells an employee they were made the online order's 顾问 or 助理 by somebody else.</summary>
    private async Task NotifyAssignedAsync(OnlineOrder order, string? consultantBefore, string? assistantBefore, CancellationToken cancellationToken)
    {
      var newConsultant = order.ConsultantUserId != null && order.ConsultantUserId != consultantBefore;
      var newAssistant = order.AssistantUserId != null && order.AssistantUserId != assistantBefore;
      if (!newConsultant && !newAssistant) return;
      if (order.StudentProfile == null)
      {
        order.StudentProfile = await _context.StudentProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.Id == order.StudentProfileId, cancellationToken);
      }
      if (newConsultant)
      {
        _notifier.Send(Recipients.Users(order.ConsultantUserId), new Notice(NoticeCategory.Order, "online-order-assigned",
          $"你成为线上订单 {OnlineLabel(order)} 的负责顾问", order.PackageName, AdminLinks.OnlineOrder(order.Id)), User);
      }
      if (newAssistant)
      {
        _notifier.Send(Recipients.Users(order.AssistantUserId), new Notice(NoticeCategory.Order, "online-order-assigned",
          $"你成为线上订单 {OnlineLabel(order)} 的助理顾问", order.PackageName, AdminLinks.OnlineOrder(order.Id)), User);
      }
    }
  }
}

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
  /// 报销 (owner decision 2026-12-04, docs/agents/finance.md): an employee claims back what they paid for the company. A SIM card is
  /// claimed where its tracking number is filled in (default ¥36.80), the entry-QR fee where the QR code is uploaded (default ¥2), an
  /// office expense on 我的工资; the defaults are finance rules and every claim can change its amount. Each claim needs a proof file or the
  /// shop's order number. The owner approves or returns it; approved claims are paid with that month's payroll as 报销 lines. Duplicate
  /// guards: a shop order number or proof file is used once, and a second SIM or QR claim for the same student needs a reason.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("finance/expense-claims")]
  public class ExpenseClaimsController : ControllerBase
  {
    public const string Pending = "待审核";
    public const string Approved = "已批准";
    public const string Returned = "已退回";
    private const string Paid = "已发";
    private const string NumberPrefix = "BX-";
    private const string LogClaim = "ExpenseClaim";
    public static readonly string[] Kinds = { "手机卡", "入境二维码", "行政", "其他" };
    /// <summary>Kinds bought for one student, where a second claim for the same student needs a reason.</summary>
    private static readonly string[] PerStudentKinds = { "手机卡", "入境二维码" };
    public const decimal DefaultSimCard = 36.80m;
    public const decimal DefaultEntryQr = 2m;
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;
    private readonly EmployeeNotifier _notifier;

    public ExpenseClaimsController(AppDbContext context, UserManager<SchoolUser> userManager, IConfiguration configuration, IWebHostEnvironment environment,
      EmployeeNotifier notifier)
    {
      _context = context;
      _userManager = userManager;
      _configuration = configuration;
      _environment = environment;
      _notifier = notifier;
    }

    [HttpGet("defaults")]
    public async Task<ActionResult<ExpenseClaimDefaultsDTO>> Defaults(CancellationToken cancellationToken)
    {
      var rules = new RuleBook(await _context.FinanceRules.AsNoTracking()
        .Where(x => x.Kind == FinanceRuleKinds.SimCardFee || x.Kind == FinanceRuleKinds.EntryQrFee).ToListAsync(cancellationToken));
      var today = DateTime.UtcNow.AddHours(8).Date;
      return Ok(new ExpenseClaimDefaultsDTO
      {
        SimCard = rules.Get(FinanceRuleKinds.SimCardFee, null, null, today) ?? DefaultSimCard,
        EntryQr = rules.Get(FinanceRuleKinds.EntryQrFee, null, null, today) ?? DefaultEntryQr,
      });
    }

    /// <summary>The owner sees every claim; an employee their own, and with an order every claim on it (so nobody claims a card twice).</summary>
    [HttpGet]
    public async Task<ActionResult<IList<ExpenseClaimDTO>>> List([FromQuery] Guid? applicationId, [FromQuery] string? status, CancellationToken cancellationToken)
    {
      var me = await CurrentUserIdAsync();
      if (me == null) return Forbid();
      IQueryable<ExpenseClaim> query = _context.ExpenseClaims.AsNoTracking();
      if (applicationId is Guid orderId)
      {
        var order = await _context.StudentApplications.AsNoTracking().FirstOrDefaultAsync(x => x.Id == orderId, cancellationToken);
        if (order == null) return NotFound();
        if (!CanSeeOrder(order, me)) return Forbid();
        query = query.Where(x => x.StudentApplicationId == orderId);
      }
      else if (!User.IsInRole("Admin")) query = query.Where(x => x.EmployeeUserId == me);
      if (!string.IsNullOrWhiteSpace(status) && status != Paid) query = query.Where(x => x.Status == status);
      var claims = await query.OrderByDescending(x => x.CreatedAt).Take(500).ToListAsync(cancellationToken);
      var list = await ToDtosAsync(claims, cancellationToken);
      return Ok(status == Paid ? list.Where(x => x.Status == Paid).ToList() : list);
    }

    [HttpPost]
    [RequestSizeLimit(MoneyFiles.MaxBytes + 1024 * 1024)]
    public async Task<ActionResult<ExpenseClaimDTO>> Create([FromForm] SaveExpenseClaimDTO request, IFormFile? proof, CancellationToken cancellationToken)
    {
      var me = await CurrentUserIdAsync();
      if (me == null) return Forbid();
      if (!Kinds.Contains(request.Kind)) return BadRequest("报销类型无效。");
      var amount = decimal.Round(request.Amount, 2);
      if (amount <= 0) return BadRequest("请填写报销金额。");
      if (amount > 20000) return BadRequest("单笔报销不能超过 ¥20,000，大额支出请直接找老板。");
      var today = DateTime.UtcNow.AddHours(8).Date;
      var spentOn = (request.SpentOn ?? today).Date;
      if (spentOn > today) return BadRequest("支出日期不能晚于今天。");
      var platform = NormalizePlatform(request.PlatformOrderNumber);
      if (proof == null && platform == null) return BadRequest("请上传发票或付款截图，或者填写淘宝等平台的订单号。");
      var note = Clean(request.Note);
      if (request.Kind is "行政" or "其他" && note == null) return BadRequest("请写明买了什么、用在哪里。");

      StudentApplication? order = null;
      if (request.StudentApplicationId is Guid orderId)
      {
        order = await _context.StudentApplications.AsNoTracking().FirstOrDefaultAsync(x => x.Id == orderId, cancellationToken);
        if (order == null) return BadRequest("找不到这张订单。");
        if (!CanSeeOrder(order, me)) return Forbid();
      }
      else if (PerStudentKinds.Contains(request.Kind)) return BadRequest("手机卡和入境二维码要在学生的订单里报销。");

      if (platform != null)
      {
        var used = await _context.ExpenseClaims.AsNoTracking().FirstOrDefaultAsync(x => x.PlatformOrderNumber == platform && x.Status != Returned, cancellationToken);
        if (used != null) return BadRequest($"平台订单号 {platform} 已经在 {used.Number} 报销过（{used.EmployeeName}），同一个订单号只能报一次。");
      }
      string? sha = null;
      if (proof != null)
      {
        sha = await MoneyFiles.HashAsync(proof, cancellationToken);
        var used = await _context.ExpenseClaims.AsNoTracking().FirstOrDefaultAsync(x => x.ProofSha256 == sha && x.Status != Returned, cancellationToken);
        if (used != null) return BadRequest($"这张凭证已经用在 {used.Number}（{used.Kind} ¥{used.Amount:#,0.##}），同一张截图只能报一次。");
      }
      var duplicateReason = Clean(request.DuplicateReason);
      if (order != null && PerStudentKinds.Contains(request.Kind) && duplicateReason == null)
      {
        var earlier = await _context.ExpenseClaims.AsNoTracking()
          .FirstOrDefaultAsync(x => x.StudentApplicationId == order.Id && x.Kind == request.Kind && x.Status != Returned, cancellationToken);
        if (earlier != null)
        {
          return Conflict($"这个学生已经报销过{request.Kind}：{earlier.Number} ¥{earlier.Amount:#,0.##}（{earlier.EmployeeName}，{earlier.Status}）。"
            + "确实要再报（例如卡丢了重买），请写明原因再提交。");
        }
      }

      MoneyFile? saved = null;
      if (proof != null)
      {
        var (error, file) = await MoneyFiles.SaveAsync(_configuration, _environment, "expense-claims", proof, "报销凭证", cancellationToken);
        if (error != null) return BadRequest(error);
        saved = file;
      }
      var name = await CurrentUserNameAsync();
      var claim = new ExpenseClaim
      {
        Id = Guid.NewGuid(),
        Number = await OrderNumbers.NextAsync(_context.ExpenseClaims.Select(x => (string?)x.Number), NumberPrefix, 4, cancellationToken),
        EmployeeUserId = me, EmployeeName = Limit(name, 256), Kind = request.Kind, Amount = amount, SpentOn = spentOn,
        StudentApplicationId = order?.Id, PlatformOrderNumber = platform, ProofPath = saved?.RelativePath, ProofFileName = Limit(saved?.OriginalName, 255),
        ProofContentType = saved?.ContentType, ProofSha256 = sha, Note = Limit(note, 500), DuplicateReason = Limit(duplicateReason, 300),
        Status = Pending, CreatedAt = DateTime.UtcNow,
      };
      _context.ExpenseClaims.Add(claim);
      new ChangeLog(_context, User).Field(LogClaim, claim.Id.ToString(), order?.Id, $"提交报销 · {claim.Kind}", null, $"{claim.Number} ¥{amount:#,0.##}");
      await _context.SaveChangesAsync(cancellationToken);
      var student = order == null ? "" : $"（{order.OrderNumber} {order.StudentFirstName} {order.StudentLastName}）".Replace("  ", " ");
      _notifier.Send(Recipients.Owners, new Notice(NoticeCategory.Staff, "expense-claim", $"{name} 提交报销：{claim.Kind} ¥{amount:#,0.##}",
        $"{claim.Number}{student}{(duplicateReason != null ? $"，重复报销原因：{duplicateReason}" : "")}", "/admin/payroll?claims=1"), User);
      return Ok((await ToDtosAsync(new List<ExpenseClaim> { claim }, cancellationToken))[0]);
    }

    /// <summary>The owner approves a claim (paid with the payroll of the month it was spent, or the first open one) or returns it with a reason.</summary>
    [Authorize(Roles = "Admin")]
    [HttpPost("{id:guid}/review")]
    public async Task<ActionResult<ExpenseClaimDTO>> Review(Guid id, [FromBody] ReviewExpenseClaimDTO request, CancellationToken cancellationToken)
    {
      var claim = await _context.ExpenseClaims.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (claim == null) return NotFound();
      if (claim.Status != Pending) return BadRequest("这条报销已经审核过。");
      var note = Clean(request.Note);
      if (!request.Approve && note == null) return BadRequest("退回请写明原因，例如凭证看不清。");
      var rules = new RuleBook(await _context.FinanceRules.AsNoTracking().Where(x => x.Kind == FinanceRuleKinds.PayrollStart).ToListAsync(cancellationToken));
      var start = rules.StartMonth(DateTime.UtcNow.AddHours(8).Date);
      var spent = RuleBook.Month(claim.SpentOn);
      claim.Status = request.Approve ? Approved : Returned;
      claim.ReviewNote = Limit(note, 500);
      claim.ReviewedByName = Limit(await CurrentUserNameAsync(), 256);
      claim.ReviewedAt = DateTime.UtcNow;
      claim.PayrollMonth = request.Approve ? (string.CompareOrdinal(spent, start) < 0 ? start : spent) : null;
      new ChangeLog(_context, User).Field(LogClaim, claim.Id.ToString(), claim.StudentApplicationId, $"审核报销 · {claim.Number}", Pending,
        $"{claim.Status}{(note == null ? "" : "：" + note)}");
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Send(Recipients.Users(claim.EmployeeUserId), new Notice(NoticeCategory.Staff, "expense-claim-reviewed",
        request.Approve ? $"报销已批准：{claim.Kind} ¥{claim.Amount:#,0.##}" : $"报销被退回：{claim.Kind} ¥{claim.Amount:#,0.##}",
        request.Approve ? $"{claim.Number} 随 {claim.PayrollMonth} 工资一起发。{note}" : $"{claim.Number}：{note}", AdminLinks.Payroll), User);
      return Ok((await ToDtosAsync(new List<ExpenseClaim> { claim }, cancellationToken))[0]);
    }

    /// <summary>The employee withdraws their own claim before it is approved (or after it was returned).</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
      var claim = await _context.ExpenseClaims.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (claim == null) return NotFound();
      if (claim.EmployeeUserId != await CurrentUserIdAsync()) return Forbid();
      if (claim.Status == Approved) return BadRequest("已批准的报销不能撤回，请找老板。");
      MoneyFiles.Delete(_configuration, _environment, claim.ProofPath);
      new ChangeLog(_context, User).Field(LogClaim, claim.Id.ToString(), claim.StudentApplicationId, $"撤回报销 · {claim.Number}", $"{claim.Kind} ¥{claim.Amount:#,0.##}", null);
      _context.ExpenseClaims.Remove(claim);
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    [HttpGet("{id:guid}/proof")]
    public async Task<IActionResult> Proof(Guid id, CancellationToken cancellationToken)
    {
      var claim = await _context.ExpenseClaims.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (claim?.ProofPath == null) return NotFound();
      if (!User.IsInRole("Admin") && claim.EmployeeUserId != await CurrentUserIdAsync()) return Forbid();
      var path = MoneyFiles.Resolve(_configuration, _environment, claim.ProofPath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, claim.ProofContentType ?? "application/octet-stream", claim.ProofFileName ?? "proof");
    }

    private async Task<List<ExpenseClaimDTO>> ToDtosAsync(List<ExpenseClaim> claims, CancellationToken cancellationToken)
    {
      var orderIds = claims.Where(x => x.StudentApplicationId != null).Select(x => x.StudentApplicationId!.Value).Distinct().ToList();
      var orders = await _context.StudentApplications.AsNoTracking().Where(x => orderIds.Contains(x.Id))
        .Select(x => new { x.Id, x.OrderNumber, x.StudentFirstName, x.StudentLastName }).ToDictionaryAsync(x => x.Id, cancellationToken);
      var employees = claims.Where(x => x.Status == Approved).Select(x => x.EmployeeUserId).Distinct().ToList();
      var paidKeys = new HashSet<string>();
      foreach (var json in await _context.PayrollRuns.AsNoTracking().Where(x => employees.Contains(x.EmployeeUserId)).Select(x => x.ItemsJson).ToListAsync(cancellationToken))
      {
        foreach (var line in JsonSerializer.Deserialize<List<PayrollLineDTO>>(json, Json) ?? new())
        {
          if (line.Key.StartsWith("claim:", StringComparison.Ordinal)) paidKeys.Add(line.Key);
        }
      }
      var me = await CurrentUserIdAsync();
      var owner = User.IsInRole("Admin");
      return claims.Select(x =>
      {
        var order = x.StudentApplicationId is Guid id ? orders.GetValueOrDefault(id) : null;
        return new ExpenseClaimDTO
        {
          Id = x.Id, Number = x.Number, EmployeeUserId = x.EmployeeUserId, EmployeeName = x.EmployeeName, Kind = x.Kind, Amount = x.Amount,
          SpentOn = x.SpentOn, StudentApplicationId = x.StudentApplicationId, OrderNumber = order?.OrderNumber,
          StudentName = order == null ? null : $"{order.StudentFirstName} {order.StudentLastName}".Trim(), PlatformOrderNumber = x.PlatformOrderNumber,
          ProofFileName = x.ProofFileName,
          ProofUrl = x.ProofPath != null && (owner || x.EmployeeUserId == me) ? $"/finance/expense-claims/{x.Id}/proof" : null,
          Note = x.Note, DuplicateReason = x.DuplicateReason,
          Status = x.Status == Approved && paidKeys.Contains($"claim:{x.Id}") ? Paid : x.Status,
          ReviewNote = x.ReviewNote, ReviewedByName = x.ReviewedByName, PayrollMonth = x.PayrollMonth,
          CreatedAt = DateTime.SpecifyKind(x.CreatedAt, DateTimeKind.Utc),
        };
      }).ToList();
    }

    private bool CanSeeOrder(StudentApplication order, string me) =>
      User.IsInRole("Admin") || User.IsInRole("Manager") || StudentOwnership.CanSee(order.ConsultantUserId, order.AssistantUserId, me);

    /// <summary>Shop order numbers are compared without spaces and case.</summary>
    private static string? NormalizePlatform(string? value)
    {
      var cleaned = string.Concat((value ?? "").Where(c => !char.IsWhiteSpace(c))).ToUpperInvariant();
      return cleaned.Length == 0 ? null : Limit(cleaned, 80);
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string? Limit(string? value, int length) => value == null || value.Length <= length ? value : value[..length];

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

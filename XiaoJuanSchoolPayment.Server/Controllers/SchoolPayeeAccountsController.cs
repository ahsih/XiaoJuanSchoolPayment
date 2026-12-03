using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// The bank accounts schools are paid into (user decision 2026-12-03). Any employee may read them and add one
  /// while submitting a school payment; only Admin/Manager edit, archive or choose the default. Changing an account's
  /// details clears its verification, so the owner checks it with the school again before paying.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("student-applications/school-accounts")]
  public class SchoolPayeeAccountsController : ControllerBase
  {
    private static readonly HashSet<string> AllowedCurrencies = new(StringComparer.OrdinalIgnoreCase)
    {
      "CNY", "USD", "PHP", "EUR", "GBP", "MYR",
    };

    private const string LogAccount = "SchoolPayeeAccount";
    private readonly AppDbContext _context;

    public SchoolPayeeAccountsController(AppDbContext context)
    {
      _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IList<SchoolPayeeAccountDTO>>> GetForSchool(
      [FromQuery] Guid schoolId,
      [FromQuery] bool includeArchived,
      CancellationToken cancellationToken)
    {
      if (!await CanManage(schoolId, cancellationToken)) return Forbid();
      var accounts = await _context.SchoolPayeeAccounts.AsNoTracking()
        .Where(account => account.SchoolId == schoolId && (includeArchived || !account.IsArchived))
        .OrderByDescending(account => account.IsDefault)
        .ThenBy(account => account.IsArchived)
        .ThenByDescending(account => account.CreatedAt)
        .ToListAsync(cancellationToken);
      return Ok(accounts.Select(ToDto).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<SchoolPayeeAccountDTO>> Create(
      [FromBody] SaveSchoolPayeeAccountDTO request,
      CancellationToken cancellationToken)
    {
      if (!await CanManage(request.SchoolId, cancellationToken)) return Forbid();
      if (!await _context.Schools.AnyAsync(school => school.Id == request.SchoolId, cancellationToken)) return BadRequest("学校不存在。");
      var error = Validate(request);
      if (error != null) return BadRequest(error);

      var hasDefault = await _context.SchoolPayeeAccounts
        .AnyAsync(account => account.SchoolId == request.SchoolId && account.IsDefault && !account.IsArchived, cancellationToken);
      // A consultant may add an account, but only Admin/Manager choose which one is the default (the first one is).
      var makeDefault = !hasDefault || (request.IsDefault && IsLead());
      if (makeDefault) await ClearDefaultAsync(request.SchoolId, cancellationToken);

      var now = DateTime.UtcNow;
      var account = new SchoolPayeeAccount
      {
        Id = Guid.NewGuid(),
        SchoolId = request.SchoolId,
        AccountName = request.AccountName.Trim(),
        BankName = request.BankName.Trim(),
        AccountNumber = request.AccountNumber.Trim(),
        SwiftCode = TrimToNull(request.SwiftCode)?.ToUpperInvariant(),
        BankAddress = TrimToNull(request.BankAddress),
        CurrencyCode = TrimToNull(request.CurrencyCode)?.ToUpperInvariant(),
        Note = TrimToNull(request.Note),
        IsDefault = makeDefault,
        CreatedByUserId = User.FindFirstValue(ClaimTypes.NameIdentifier),
        CreatedByName = CurrentUserName(),
        CreatedAt = now,
        LastUpdated = now,
      };
      _context.SchoolPayeeAccounts.Add(account);
      new ChangeLog(_context, User).Field(LogAccount, account.Id.ToString(), null, "新增学校收款账户", null, $"{SchoolNameOf(request.SchoolId)}{ShortLabel(account)}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(account));
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPut("{accountId:guid}")]
    public async Task<ActionResult<SchoolPayeeAccountDTO>> Update(
      Guid accountId,
      [FromBody] SaveSchoolPayeeAccountDTO request,
      CancellationToken cancellationToken)
    {
      var account = await _context.SchoolPayeeAccounts.FirstOrDefaultAsync(item => item.Id == accountId, cancellationToken);
      if (account == null) return NotFound();
      var error = Validate(request);
      if (error != null) return BadRequest(error);

      var before = Format(account);
      account.AccountName = request.AccountName.Trim();
      account.BankName = request.BankName.Trim();
      account.AccountNumber = request.AccountNumber.Trim();
      account.SwiftCode = TrimToNull(request.SwiftCode)?.ToUpperInvariant();
      account.BankAddress = TrimToNull(request.BankAddress);
      account.CurrencyCode = TrimToNull(request.CurrencyCode)?.ToUpperInvariant();
      account.Note = TrimToNull(request.Note);
      if (Format(account) != before)
      {
        account.VerifiedAt = null;
        account.VerifiedByName = null;
      }
      if (request.IsDefault && !account.IsDefault && !account.IsArchived)
      {
        await ClearDefaultAsync(account.SchoolId, cancellationToken);
        account.IsDefault = true;
      }
      if (Format(account) != before)
        new ChangeLog(_context, User).Field(LogAccount, account.Id.ToString(), null, "修改学校收款账户", before, Format(account));
      account.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(account));
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("{accountId:guid}/default")]
    public async Task<ActionResult<SchoolPayeeAccountDTO>> MakeDefault(Guid accountId, CancellationToken cancellationToken)
    {
      var account = await _context.SchoolPayeeAccounts.FirstOrDefaultAsync(item => item.Id == accountId, cancellationToken);
      if (account == null) return NotFound();
      if (account.IsArchived) return BadRequest("已停用的账户不能设为常用。");
      await ClearDefaultAsync(account.SchoolId, cancellationToken);
      account.IsDefault = true;
      account.LastUpdated = DateTime.UtcNow;
      new ChangeLog(_context, User).Field(LogAccount, account.Id.ToString(), null, "常用学校收款账户", null, $"{SchoolNameOf(account.SchoolId)}{ShortLabel(account)}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(account));
    }

    /// <summary>Stops (or restores) an account. Old payments keep their copy of it.</summary>
    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("{accountId:guid}/archive")]
    public async Task<ActionResult<SchoolPayeeAccountDTO>> SetArchived(
      Guid accountId,
      [FromQuery] bool archived,
      CancellationToken cancellationToken)
    {
      var account = await _context.SchoolPayeeAccounts.FirstOrDefaultAsync(item => item.Id == accountId, cancellationToken);
      if (account == null) return NotFound();
      if (account.IsArchived != archived)
        new ChangeLog(_context, User).Field(LogAccount, account.Id.ToString(), null, "学校收款账户状态", account.IsArchived ? "已停用" : "使用中",
          $"{(archived ? "已停用" : "使用中")} · {SchoolNameOf(account.SchoolId)}{ShortLabel(account)}");
      account.IsArchived = archived;
      if (archived) account.IsDefault = false;
      account.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(account));
    }

    /// <summary>The account in full, as copied onto a school payment. A changed copy means the account was edited.</summary>
    internal static string Format(SchoolPayeeAccount account)
    {
      var lines = new List<string>
      {
        $"户名：{account.AccountName}",
        $"银行：{account.BankName}",
        $"账号：{account.AccountNumber}",
      };
      if (!string.IsNullOrWhiteSpace(account.SwiftCode)) lines.Add($"SWIFT：{account.SwiftCode}");
      if (!string.IsNullOrWhiteSpace(account.BankAddress)) lines.Add($"银行地址：{account.BankAddress}");
      if (!string.IsNullOrWhiteSpace(account.CurrencyCode)) lines.Add($"币种：{account.CurrencyCode}");
      return string.Join("\n", lines);
    }

    /// <summary>The short label of an account copy stored on a 付学校申请.</summary>
    internal static string ShortLabelFromSnapshot(string snapshot)
    {
      string Line(string key) => snapshot.Split('\n').FirstOrDefault(line => line.StartsWith(key))?[key.Length..].Trim() ?? string.Empty;
      var digits = Line("账号：").Replace(" ", "").Replace("-", "");
      var tail = digits.Length > 4 ? digits[^4..] : digits;
      return $"{Line("银行：")} · 尾号{tail}";
    }

    /// <summary>A short label for lists: the bank and the last four digits of the account number.</summary>
    internal static string ShortLabel(SchoolPayeeAccount account)
    {
      var digits = account.AccountNumber.Replace(" ", "").Replace("-", "");
      var tail = digits.Length > 4 ? digits[^4..] : digits;
      return $"{account.BankName} · 尾号{tail}";
    }

    private static SchoolPayeeAccountDTO ToDto(SchoolPayeeAccount account) => new()
    {
      Id = account.Id,
      SchoolId = account.SchoolId,
      AccountName = account.AccountName,
      BankName = account.BankName,
      AccountNumber = account.AccountNumber,
      SwiftCode = account.SwiftCode,
      BankAddress = account.BankAddress,
      CurrencyCode = account.CurrencyCode,
      Note = account.Note,
      IsDefault = account.IsDefault,
      IsArchived = account.IsArchived,
      CreatedByName = account.CreatedByName,
      CreatedAt = account.CreatedAt,
      VerifiedByName = account.VerifiedByName,
      VerifiedAt = account.VerifiedAt,
    };

    private static string? Validate(SaveSchoolPayeeAccountDTO request)
    {
      if (string.IsNullOrWhiteSpace(request.AccountName)) return "请填写收款户名。";
      if (string.IsNullOrWhiteSpace(request.BankName)) return "请填写收款银行。";
      if (string.IsNullOrWhiteSpace(request.AccountNumber)) return "请填写收款账号。";
      var currency = TrimToNull(request.CurrencyCode);
      if (currency != null && !AllowedCurrencies.Contains(currency)) return "币种无效。";
      return null;
    }

    private async Task ClearDefaultAsync(Guid schoolId, CancellationToken cancellationToken)
    {
      var defaults = await _context.SchoolPayeeAccounts
        .Where(account => account.SchoolId == schoolId && account.IsDefault)
        .ToListAsync(cancellationToken);
      foreach (var account in defaults) account.IsDefault = false;
    }

    /// <summary>School accounts belong to paying schools: the owner, 管理 and 主顾问 see and add them; 助理顾问 never (user decision 2026-12-03).</summary>
    private async Task<bool> CanManage(Guid schoolId, CancellationToken cancellationToken) =>
      schoolId != Guid.Empty && !await MoneyRights.IsAssistantAsync(_context, User, cancellationToken);

    private bool IsLead() => User.IsInRole("Admin") || User.IsInRole("Manager");

    private string SchoolNameOf(Guid schoolId)
    {
      var name = _context.Schools.AsNoTracking().Where(school => school.Id == schoolId).Select(school => school.Name).FirstOrDefault();
      return string.IsNullOrWhiteSpace(name) ? string.Empty : $"{name} · ";
    }

    private string CurrentUserName() =>
      User.FindFirstValue(ClaimTypes.Name) ?? User.Identity?.Name ?? "员工";

    private static string? TrimToNull(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
  }
}

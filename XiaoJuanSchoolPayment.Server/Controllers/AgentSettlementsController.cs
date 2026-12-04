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
  /// One 代理 on the 代理 page (user decisions 2026-12-04, docs/agents/agents.md): its orders and 返佣 state, settlements, login accounts
  /// and open invitations. Every employee invites the agency's accounts (负责人 or 员工); 顾问 and 助理顾问 see only their own orders of
  /// the agency. 管理 and the owner settle (with the transfer screenshot; each line writes a 推荐费付款 or 推荐费退回 ledger row and marks
  /// the order's 推荐费 paid) and deactivate or change accounts; only the owner undoes a settlement.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("finance/referral-agents")]
  public class AgentSettlementsController : ControllerBase
  {
    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;
    private readonly StudentEmailQueue _emails;

    public AgentSettlementsController(
      AppDbContext context, UserManager<SchoolUser> userManager, IConfiguration configuration, IWebHostEnvironment environment, StudentEmailQueue emails)
    {
      _context = context;
      _userManager = userManager;
      _configuration = configuration;
      _environment = environment;
      _emails = emails;
    }

    [HttpGet("{id:guid}/statement")]
    public async Task<ActionResult<AgentStatementDTO>> Statement(Guid id, CancellationToken cancellationToken)
    {
      var agent = await _context.ReferralAgents.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (agent == null) return NotFound();
      var seesAll = SeesAll();
      var query = _context.StudentApplications.Where(x => x.ReferralAgentId == id);
      if (!seesAll) query = query.Where(StudentOwnership.VisibleTo(UserId() ?? ""));
      var rows = await AgentMoneyData.LoadAsync(_context, query, cancellationToken);
      var accounts = await AccountsAsync(id, cancellationToken);
      var statement = new AgentStatementDTO
      {
        Agent = ReferralAgentsController.ToDto(agent, rows, accounts.Count(x => x.Active)),
        CanSettle = seesAll,
        SeesAllOrders = seesAll,
        Orders = rows
          .OrderBy(row => row.Money.State switch { AgentMoney.ClawBack => 0, AgentMoney.Due => 1, AgentMoney.NotDue => 2, AgentMoney.Settled => 3, _ => 4 })
          .ThenBy(row => row.StartDate ?? DateTime.MaxValue)
          .Select(row => new AgentStatementOrderDTO
          {
            ApplicationId = row.Id, OrderNumber = row.OrderNumber, StudentName = row.StudentName, SchoolName = row.SchoolName,
            ConsultantName = row.ConsultantName, StartDate = row.StartDate, Status = row.Money.Status, Group = AgentMoney.Group(row.Money.Status),
            QuoteCny = row.QuoteCny, Fee = row.Money.Owed, Settled = row.Money.Settled, Outstanding = row.Money.Outstanding, State = row.Money.State,
            DueMonth = row.Money.DueMonth, LastSettledOn = row.Money.LastSettledOn,
          })
          .ToList(),
        Accounts = accounts,
        Invitations = await InvitationsAsync(id, cancellationToken),
      };
      if (seesAll)
      {
        var saved = await _context.AgentSettlements.AsNoTracking().Where(x => x.ReferralAgentId == id)
          .OrderByDescending(x => x.PaidOn).ThenByDescending(x => x.CreatedAt)
          .Select(x => new
          {
            x.Id, x.PaidOn, x.Method, x.Amount, x.Note, HasProof = x.ProofFilePath != null, x.CreatedByName, x.CreatedAt,
            Lines = x.Lines.Where(line => !line.IsOpening).Select(line => new
            {
              line.StudentApplicationId, line.Amount, line.StudentApplication!.OrderNumber, line.StudentApplication.StudentFirstName, line.StudentApplication.StudentLastName,
            }).ToList(),
          })
          .ToListAsync(cancellationToken);
        statement.Settlements = saved.Select(x => new AgentSettlementDTO
        {
          Id = x.Id, PaidOn = x.PaidOn, Method = x.Method, Amount = x.Amount, Note = x.Note, HasProof = x.HasProof, CreatedByName = x.CreatedByName,
          CreatedAt = x.CreatedAt,
          Lines = x.Lines.Select(line => new AgentSettlementLineDTO
          {
            ApplicationId = line.StudentApplicationId, OrderNumber = line.OrderNumber, Amount = line.Amount,
            StudentName = $"{line.StudentFirstName} {line.StudentLastName}".Trim(),
          }).ToList(),
        }).ToList();
      }
      return Ok(statement);
    }

    /// <summary>Settles the chosen 待结算 / 待扣回 orders at their outstanding amounts; the page sends the total it showed.</summary>
    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("{id:guid}/settlements")]
    [RequestSizeLimit(MoneyFiles.MaxBytes + 1024 * 1024)]
    public async Task<ActionResult<AgentSettlementDTO>> Settle(Guid id, [FromForm] CreateAgentSettlementDTO request, IFormFile? proof, CancellationToken cancellationToken)
    {
      var agent = await _context.ReferralAgents.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (agent == null) return NotFound();
      var method = request.Method?.Trim() ?? "";
      if (!AgentMoney.Methods.Contains(method)) return BadRequest("请选择付款方式。");
      var paidOn = request.PaidOn.Date;
      if (paidOn > StudentNotifications.ChinaToday()) return BadRequest("付款日期不能晚于今天。");
      var ids = request.ApplicationIds.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Select(value => Guid.TryParse(value, out var parsed) ? parsed : Guid.Empty).Where(value => value != Guid.Empty).Distinct().ToList();
      if (ids.Count == 0) return BadRequest("请至少选一位学生。");
      var rows = await AgentMoneyData.LoadAsync(_context, _context.StudentApplications.Where(x => x.ReferralAgentId == id && ids.Contains(x.Id)), cancellationToken);
      if (rows.Count != ids.Count) return Conflict("有学生已经不属于这个代理，请刷新后再结算。");
      var stale = rows.FirstOrDefault(row => !AgentMoney.IsPayableNow(row.Money));
      if (stale != null) return Conflict($"{stale.StudentName} 现在是“{stale.Money.State}”，不能结算，请刷新后再试。");
      var total = rows.Sum(row => row.Money.Outstanding);
      if (Math.Abs(total - request.ExpectedTotal) >= 0.01m) return Conflict($"金额有变化，现在是 ¥{total:#,0.##}，请刷新后再结算。");

      var settlementId = Guid.NewGuid();
      MoneyFile? file = null;
      if (total != 0 || proof != null)
      {
        var (proofError, saved) = await MoneyFiles.SaveAsync(_configuration, _environment, $"agent-settlements/{id:N}/{settlementId:N}", proof, "转账截图", cancellationToken);
        if (proofError != null) return BadRequest(proofError);
        file = saved;
      }

      var userId = UserId();
      var name = await CurrentUserNameAsync();
      var note = Clean(request.Note, 500);
      var now = DateTime.UtcNow;
      var settlement = new AgentSettlement
      {
        Id = settlementId, ReferralAgentId = id, PaidOn = paidOn, Method = method, Amount = total, Note = note,
        ProofFileName = file?.OriginalName, ProofFilePath = file?.RelativePath, ProofContentType = file?.ContentType,
        CreatedByUserId = userId, CreatedByName = name, CreatedAt = now,
      };
      var numbers = await _context.LedgerEntries.Select(x => (string?)x.Number).ToListAsync(cancellationToken);
      var orders = await _context.StudentApplications.Where(x => ids.Contains(x.Id)).ToDictionaryAsync(x => x.Id, cancellationToken);
      var log = new ChangeLog(_context, User);
      foreach (var row in rows)
      {
        var order = orders[row.Id];
        // An order marked 已付 before settlements existed keeps that amount as an opening line, so a later 扣回 is right.
        if (!row.Money.HasLines && order.ReferralFeePaid && order.ReferralFee is > 0)
          settlement.Lines.Add(new AgentSettlementLine { Id = Guid.NewGuid(), StudentApplicationId = order.Id, Amount = order.ReferralFee.Value, IsOpening = true });
        var amount = row.Money.Outstanding;
        var number = OrderNumbers.Next(numbers, OrderNumbers.LedgerPrefix, 5);
        numbers.Add(number);
        var ledger = new LedgerEntry
        {
          Id = Guid.NewGuid(), Number = number, Date = paidOn, StudentApplicationId = order.Id, BusinessType = "线下游学",
          EntryType = amount > 0 ? AgentMoney.PaymentEntryType : AgentMoney.ReturnEntryType, Amount = Math.Abs(amount), CurrencyCode = "CNY",
          CnyAmount = Math.Abs(amount), Rate = 1, Account = method, Counterparty = Limit(agent.Name, 150),
          Note = Limit(note == null ? "代理结算" : $"代理结算：{note}", 500), CreatedByUserId = userId, CreatedByName = name, CreatedAt = now,
        };
        _context.LedgerEntries.Add(ledger);
        settlement.Lines.Add(new AgentSettlementLine { Id = Guid.NewGuid(), StudentApplicationId = order.Id, Amount = amount, LedgerEntryId = ledger.Id });
        var paid = row.Money.Owed > 0;
        log.Field("StudentApplication", order.Id.ToString(), order.Id, "推荐费",
          order.ReferralFeePaid ? "已付" : "未付",
          amount > 0 ? $"已付（代理结算 {ChangeLog.Money(amount, "CNY")}，{paidOn:yyyy-MM-dd}）" : $"已扣回 {ChangeLog.Money(-amount, "CNY")}（代理结算，{paidOn:yyyy-MM-dd}）");
        order.ReferralFeePaid = paid;
        order.ReferralFeePaidAt = paid ? now : null;
        order.ReferralFeePaidByName = paid ? Limit(name, 256) : null;
      }
      _context.AgentSettlements.Add(settlement);
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch (DbUpdateException)
      {
        MoneyFiles.Delete(_configuration, _environment, file?.RelativePath);
        return Conflict("刚好有别的流水在保存，请再点一次结算。");
      }
      await EmailAgencyAsync(agent, settlement, rows.Count, cancellationToken);
      return Ok(new AgentSettlementDTO
      {
        Id = settlement.Id, PaidOn = settlement.PaidOn, Method = settlement.Method, Amount = settlement.Amount, Note = settlement.Note,
        HasProof = file != null, CreatedByName = name, CreatedAt = now,
      });
    }

    /// <summary>Undoes a settlement entered by mistake: its ledger rows and lines go, and each order's 推荐费 state is put back.</summary>
    [Authorize(Roles = "Admin")]
    [HttpDelete("settlements/{settlementId:guid}")]
    public async Task<IActionResult> Undo(Guid settlementId, CancellationToken cancellationToken)
    {
      var settlement = await _context.AgentSettlements.Include(x => x.Lines).FirstOrDefaultAsync(x => x.Id == settlementId, cancellationToken);
      if (settlement == null) return NotFound();
      var ledgerIds = settlement.Lines.Where(line => line.LedgerEntryId != null).Select(line => line.LedgerEntryId!.Value).ToList();
      var orderIds = settlement.Lines.Select(line => line.StudentApplicationId).Distinct().ToList();
      var remaining = await _context.AgentSettlementLines.AsNoTracking()
        .Where(line => orderIds.Contains(line.StudentApplicationId) && line.AgentSettlementId != settlementId)
        .ToListAsync(cancellationToken);
      var orders = await _context.StudentApplications.Where(x => orderIds.Contains(x.Id)).ToListAsync(cancellationToken);
      var log = new ChangeLog(_context, User);
      foreach (var order in orders)
      {
        var own = remaining.Where(line => line.StudentApplicationId == order.Id).ToList();
        var cancelled = StudentApplicationsController.CurrentStatus(order.Status) == "已取消";
        var owed = cancelled ? 0 : Math.Max(order.ReferralFee ?? 0, 0);
        var paid = own.Count > 0
          ? owed > 0 && own.Sum(line => line.Amount) >= owed
          : settlement.Lines.Any(line => line.StudentApplicationId == order.Id && line.IsOpening);
        log.Field("StudentApplication", order.Id.ToString(), order.Id, "推荐费", $"代理结算 {settlement.PaidOn:yyyy-MM-dd}", $"撤销结算，改回{(paid ? "已付" : "未付")}");
        if (paid != order.ReferralFeePaid)
        {
          order.ReferralFeePaid = paid;
          order.ReferralFeePaidAt = paid ? order.ReferralFeePaidAt ?? DateTime.UtcNow : null;
          order.ReferralFeePaidByName = paid ? order.ReferralFeePaidByName : null;
        }
      }
      _context.LedgerEntries.RemoveRange(await _context.LedgerEntries.Where(x => ledgerIds.Contains(x.Id)).ToListAsync(cancellationToken));
      _context.AgentSettlements.Remove(settlement);
      await _context.SaveChangesAsync(cancellationToken);
      MoneyFiles.Delete(_configuration, _environment, settlement.ProofFilePath);
      return NoContent();
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpGet("settlements/{settlementId:guid}/proof")]
    public async Task<IActionResult> Proof(Guid settlementId, CancellationToken cancellationToken)
    {
      var settlement = await _context.AgentSettlements.AsNoTracking().FirstOrDefaultAsync(x => x.Id == settlementId, cancellationToken);
      if (settlement?.ProofFilePath == null) return NotFound();
      var path = MoneyFiles.Resolve(_configuration, _environment, settlement.ProofFilePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, settlement.ProofContentType ?? "application/octet-stream", settlement.ProofFileName ?? "proof");
    }

    /// <summary>Every employee may invite an agency's 负责人 (sees the 返佣) or 员工 (sees the students only).</summary>
    [HttpPost("{id:guid}/invitations")]
    public async Task<ActionResult<AgentInvitationDTO>> Invite(Guid id, CreateAgentInvitationDTO request, CancellationToken cancellationToken)
    {
      var agent = await _context.ReferralAgents.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (agent == null) return NotFound();
      if (agent.ArchivedAt != null) return BadRequest("这个代理已停用，不能再邀请账号。");
      var userId = UserId();
      if (string.IsNullOrWhiteSpace(userId)) return Unauthorized();
      var code = InvitationCodesController.CreateReadableCode(AgentRole);
      var now = DateTime.UtcNow;
      var invitation = new InvitationCode
      {
        Id = Guid.NewGuid(), CodeHash = InvitationCodesController.HashCode(code), CodePrefix = code[..Math.Min(12, code.Length)], Role = AgentRole,
        CreatedByUserId = userId, CreatedAt = now, ExpiresAt = now.AddDays(Math.Clamp(request.ExpiresInDays, 1, 30)),
        ReferralAgentId = id, IsAgentStaff = request.AgentStaff,
      };
      _context.InvitationCodes.Add(invitation);
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new AgentInvitationDTO
      {
        Id = invitation.Id, CodePrefix = invitation.CodePrefix, Code = code, IsAgentStaff = invitation.IsAgentStaff,
        CreatedByName = await CurrentUserNameAsync(), ExpiresAt = invitation.ExpiresAt, CanRevoke = true,
      });
    }

    [HttpDelete("{id:guid}/invitations/{invitationId:guid}")]
    public async Task<IActionResult> RevokeInvitation(Guid id, Guid invitationId, CancellationToken cancellationToken)
    {
      var invitation = await _context.InvitationCodes.FirstOrDefaultAsync(x => x.Id == invitationId && x.ReferralAgentId == id, cancellationToken);
      if (invitation == null) return NotFound();
      if (!SeesAll() && invitation.CreatedByUserId != UserId()) return StatusCode(StatusCodes.Status403Forbidden, "只能撤销自己发出的邀请码。");
      if (invitation.UsedAt.HasValue) return BadRequest("已使用的邀请码不能撤销。");
      invitation.RevokedAt ??= DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    /// <summary>管理 and the owner deactivate or restore an agency account, or switch it between 负责人 and 员工.</summary>
    [Authorize(Roles = "Admin,Manager")]
    [HttpPut("{id:guid}/accounts/{userId}")]
    public async Task<ActionResult<AgentAccountDTO>> UpdateAccount(Guid id, string userId, UpdateAgentAccountDTO request, CancellationToken cancellationToken)
    {
      var user = await _userManager.FindByIdAsync(userId);
      if (user == null || user.ReferralAgentId != id || !await _userManager.IsInRoleAsync(user, AgentRole)) return NotFound();
      var log = new ChangeLog(_context, User);
      var rotate = false;
      if (request.AgentStaff is bool staff && staff != user.IsAgentStaff)
      {
        log.Field("AgentAccount", user.Id, null, "代理账号权限", user.IsAgentStaff ? "员工" : "负责人", staff ? "员工" : "负责人");
        user.IsAgentStaff = staff;
      }
      if (request.Active is bool active && active != (user.DeactivatedAt == null))
      {
        log.Field("AgentAccount", user.Id, null, "账号状态", active ? "已停用" : "正常", active ? "正常" : "已停用");
        user.DeactivatedAt = active ? null : DateTime.UtcNow;
        user.DeactivatedBy = active ? null : User.Identity?.Name;
        rotate = !active;
      }
      var result = await _userManager.UpdateAsync(user);
      if (!result.Succeeded) return BadRequest(string.Join("；", result.Errors.Select(error => error.Description)));
      if (rotate) await _userManager.UpdateSecurityStampAsync(user);
      return Ok(ToAccount(user));
    }

    internal const string AgentRole = "Agent";

    private async Task<List<AgentAccountDTO>> AccountsAsync(Guid agentId, CancellationToken cancellationToken)
    {
      var users = await _context.Users.AsNoTracking().Where(x => x.ReferralAgentId == agentId).OrderBy(x => x.FirstName).ToListAsync(cancellationToken);
      return users.Select(ToAccount).ToList();
    }

    private static AgentAccountDTO ToAccount(SchoolUser user) => new()
    {
      UserId = user.Id, Name = $"{user.FirstName} {user.LastName}".Trim(), Email = user.Email, Phone = user.PhoneNumber,
      IsAgentStaff = user.IsAgentStaff, Active = user.DeactivatedAt == null,
    };

    private async Task<List<AgentInvitationDTO>> InvitationsAsync(Guid agentId, CancellationToken cancellationToken)
    {
      var now = DateTime.UtcNow;
      var open = await _context.InvitationCodes.AsNoTracking()
        .Where(x => x.ReferralAgentId == agentId && x.UsedAt == null && x.RevokedAt == null && x.ExpiresAt > now)
        .OrderByDescending(x => x.CreatedAt).ToListAsync(cancellationToken);
      var creatorIds = open.Select(x => x.CreatedByUserId).Distinct().ToList();
      var creators = await _context.Users.AsNoTracking().Where(x => creatorIds.Contains(x.Id))
        .ToDictionaryAsync(x => x.Id, x => $"{x.FirstName} {x.LastName}".Trim(), cancellationToken);
      var me = UserId();
      return open.Select(x => new AgentInvitationDTO
      {
        Id = x.Id, CodePrefix = x.CodePrefix, IsAgentStaff = x.IsAgentStaff, CreatedByName = creators.GetValueOrDefault(x.CreatedByUserId),
        ExpiresAt = x.ExpiresAt, CanRevoke = SeesAll() || x.CreatedByUserId == me,
      }).ToList();
    }

    /// <summary>Tells the agency's active 负责人 accounts that a settlement was made; staff accounts never see the 返佣.</summary>
    private async Task EmailAgencyAsync(ReferralAgent agent, AgentSettlement settlement, int students, CancellationToken cancellationToken)
    {
      var recipients = await _context.Users.AsNoTracking()
        .Where(x => x.ReferralAgentId == agent.Id && !x.IsAgentStaff && x.DeactivatedAt == null && x.Email != null)
        .Select(x => new { x.Email, x.FirstName }).ToListAsync(cancellationToken);
      var configured = _configuration["Authentication:PublicOrigin"]?.Trim().TrimEnd('/');
      var origin = string.IsNullOrWhiteSpace(configured) ? "https://sidaqihang.com" : configured;
      var amount = settlement.Amount >= 0
        ? $"思达启航已于 {settlement.PaidOn:yyyy-MM-dd} 结算返佣 ¥{settlement.Amount:#,0.##}（{students} 位学生，{settlement.Method}）。"
        : $"本次结算（{settlement.PaidOn:yyyy-MM-dd}，{students} 位学生）中，代理退回 ¥{-settlement.Amount:#,0.##}，原因是已结算的学生取消了。";
      foreach (var recipient in recipients)
      {
        var greeting = string.IsNullOrWhiteSpace(recipient.FirstName) ? "你好：" : $"{recipient.FirstName}，你好：";
        _emails.Enqueue(new StudentEmail(recipient.Email!, $"思达启航返佣结算 {settlement.PaidOn:yyyy-MM-dd}",
          $"{greeting}\r\n\r\n{amount}\r\n\r\n每位学生的金额和转账凭证请登录代理中心查看：{origin}/agent\r\n\r\n如有疑问，请联系你的思达启航顾问。\r\n思达启航\r\n"));
      }
    }

    private bool SeesAll() => User.IsInRole("Admin") || User.IsInRole("Manager");

    private string? UserId() => User.FindFirstValue(ClaimTypes.NameIdentifier);

    private async Task<string?> CurrentUserNameAsync()
    {
      var id = UserId();
      var user = id == null ? null : await _userManager.FindByIdAsync(id);
      var name = user == null ? null : $"{user.FirstName} {user.LastName}".Trim();
      return string.IsNullOrWhiteSpace(name) ? User.Identity?.Name : name;
    }

    private static string? Clean(string? value, int max)
    {
      var trimmed = value?.Trim();
      return string.IsNullOrEmpty(trimmed) ? null : trimmed.Length > max ? trimmed[..max] : trimmed;
    }

    private static string? Limit(string? value, int max) => value == null ? null : value.Length > max ? value[..max] : value;
  }
}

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
  /// 代理中心 (user decisions 2026-12-04, docs/agents/agents.md): an Agent account sees only its own agency's students and, unless it is
  /// the agency's staff, the agency's 返佣 (profit, 待结算, 已结算 and each settlement with its proof). The answer is built field by field:
  /// never school costs, commission notices, payments, the student's contacts, internal notes, consultants or other agencies.
  /// The account and its agency are read from the database on every call, so a level change or a deactivation counts at once.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Agent")]
  [Route("agent-portal")]
  public class AgentPortalController : ControllerBase
  {
    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;

    public AgentPortalController(AppDbContext context, IConfiguration configuration, IWebHostEnvironment environment)
    {
      _context = context;
      _configuration = configuration;
      _environment = environment;
    }

    [HttpGet("me")]
    public async Task<ActionResult<AgentPortalDTO>> Me(CancellationToken cancellationToken)
    {
      var (account, agent, error) = await AccountAsync(cancellationToken);
      if (error != null) return error;
      var seesMoney = !account!.IsAgentStaff;
      var rows = await AgentMoneyData.LoadAsync(_context, _context.StudentApplications.Where(x => x.ReferralAgentId == agent!.Id), cancellationToken);
      var percent = agent!.FeeMode == ReferralFees.Percent;
      var orders = rows
        .OrderBy(row => AgentMoney.Group(row.Money.Status) switch { "未入学" => 0, "在读" => 1, "保留" => 2, "已结课" => 3, _ => 4 })
        .ThenBy(row => row.StartDate ?? DateTime.MaxValue)
        .Select(row => new AgentPortalOrderDTO
        {
          Id = row.Id,
          StudentName = string.IsNullOrWhiteSpace(row.StudentName) ? "（未填姓名）" : row.StudentName,
          SchoolName = row.SchoolName,
          StartDate = row.StartDate,
          EndDate = row.EndDate,
          Weeks = AgentMoney.Weeks(row.StartDate, row.EndDate),
          Status = row.Money.Status,
          Group = AgentMoney.Group(row.Money.Status),
          QuoteCny = seesMoney && percent ? row.QuoteCny : null,
          Profit = seesMoney ? row.Money.Owed : null,
          SettledAmount = seesMoney ? row.Money.Settled : null,
          Outstanding = seesMoney ? row.Money.Outstanding : null,
          MoneyState = seesMoney ? row.Money.State : null,
          DueMonth = seesMoney ? row.Money.DueMonth : null,
          LastSettledOn = seesMoney ? row.Money.LastSettledOn : null,
        })
        .ToList();

      var active = rows.Where(row => row.Money.Status != "已取消").ToList();
      var stats = new AgentPortalStatsDTO
      {
        Students = active.Count,
        NotStarted = active.Count(row => AgentMoney.Group(row.Money.Status) == "未入学"),
        Studying = active.Count(row => AgentMoney.Group(row.Money.Status) == "在读"),
        Finished = active.Count(row => AgentMoney.Group(row.Money.Status) == "已结课"),
        OnHold = active.Count(row => AgentMoney.Group(row.Money.Status) == "保留"),
        Cancelled = rows.Count - active.Count,
      };

      var settlements = new List<AgentPortalSettlementDTO>();
      if (seesMoney)
      {
        stats.Profit = rows.Sum(row => row.Money.Owed);
        var payable = rows.Where(row => AgentMoney.IsPayableNow(row.Money)).ToList();
        stats.Due = payable.Sum(row => row.Money.Outstanding);
        stats.DueCount = payable.Count;
        stats.NotDue = rows.Where(row => row.Money.State == AgentMoney.NotDue).Sum(row => row.Money.Outstanding);
        stats.Settled = rows.Sum(row => row.Money.Settled);
        var saved = await _context.AgentSettlements.AsNoTracking().Where(x => x.ReferralAgentId == agent.Id)
          .OrderByDescending(x => x.PaidOn).ThenByDescending(x => x.CreatedAt)
          .Select(x => new
          {
            x.Id, x.PaidOn, x.Method, x.Amount, x.Note, HasProof = x.ProofFilePath != null,
            Lines = x.Lines.Where(line => !line.IsOpening).Select(line => new
            {
              line.Amount, line.StudentApplication!.StudentFirstName, line.StudentApplication.StudentLastName, SchoolName = line.StudentApplication.School!.Name,
            }).ToList(),
          })
          .ToListAsync(cancellationToken);
        settlements = saved.Select(x => new AgentPortalSettlementDTO
        {
          Id = x.Id, PaidOn = x.PaidOn, Method = x.Method, Amount = x.Amount, Note = x.Note, HasProof = x.HasProof,
          Lines = x.Lines.Select(line => new AgentPortalSettlementLineDTO
          {
            StudentName = $"{line.StudentFirstName} {line.StudentLastName}".Trim(), SchoolName = line.SchoolName ?? "", Amount = line.Amount,
          }).ToList(),
        }).ToList();
        stats.LastSettledOn = settlements.Count > 0 ? settlements[0].PaidOn : rows.Max(row => row.Money.LastSettledOn);
      }

      return Ok(new AgentPortalDTO
      {
        AgencyName = agent.Name,
        AccountName = $"{account.FirstName} {account.LastName}".Trim(),
        SeesMoney = seesMoney,
        FeeRule = seesMoney ? AgentMoney.FeeRule(agent.FeeMode, agent.FeeAmount, agent.FeePercent) : null,
        Stats = stats,
        Orders = orders,
        Settlements = settlements,
      });
    }

    /// <summary>The transfer screenshot of one of the agency's settlements; only for its 负责人 accounts.</summary>
    [HttpGet("settlements/{id:guid}/proof")]
    public async Task<IActionResult> Proof(Guid id, CancellationToken cancellationToken)
    {
      var (account, agent, error) = await AccountAsync(cancellationToken);
      if (error != null) return error;
      if (account!.IsAgentStaff) return StatusCode(StatusCodes.Status403Forbidden, "结算凭证只有代理负责人能看。");
      var settlement = await _context.AgentSettlements.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id && x.ReferralAgentId == agent!.Id, cancellationToken);
      if (settlement?.ProofFilePath == null) return NotFound();
      var path = MoneyFiles.Resolve(_configuration, _environment, settlement.ProofFilePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, settlement.ProofContentType ?? "application/octet-stream", settlement.ProofFileName ?? "proof");
    }

    private async Task<(SchoolUser? Account, ReferralAgent? Agent, ActionResult? Error)> AccountAsync(CancellationToken cancellationToken)
    {
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      var account = string.IsNullOrWhiteSpace(userId) ? null : await _context.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == userId, cancellationToken);
      if (account == null || account.DeactivatedAt != null) return (null, null, Unauthorized());
      var agent = account.ReferralAgentId is Guid agentId
        ? await _context.ReferralAgents.AsNoTracking().FirstOrDefaultAsync(x => x.Id == agentId, cancellationToken)
        : null;
      if (agent == null) return (null, null, StatusCode(StatusCodes.Status403Forbidden, "这个账号还没有关联代理，请联系思达启航顾问。"));
      if (agent.ArchivedAt != null) return (null, null, StatusCode(StatusCodes.Status403Forbidden, "这个代理已停用，请联系思达启航顾问。"));
      return (account, agent, null);
    }
  }
}

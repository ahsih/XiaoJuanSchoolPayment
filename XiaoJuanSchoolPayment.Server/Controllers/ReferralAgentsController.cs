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
  /// 代理 referrers (user decision 2026-12-02): agencies that refer students over time for a fixed amount or a percentage. Every employee
  /// may pick one on an order; 主顾问, 管理 and the owner add and change them (a 助理顾问 cannot). Never shown to students.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("finance/referral-agents")]
  public class ReferralAgentsController : ControllerBase
  {
    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;

    public ReferralAgentsController(AppDbContext context, UserManager<SchoolUser> userManager)
    {
      _context = context;
      _userManager = userManager;
    }

    [HttpGet]
    public async Task<ActionResult<IList<ReferralAgentDTO>>> GetAll(CancellationToken cancellationToken)
    {
      var agents = await _context.ReferralAgents.AsNoTracking().OrderBy(x => x.ArchivedAt != null).ThenBy(x => x.Name).ToListAsync(cancellationToken);
      // 代理结算 (2026-12-04): 待结算, 未到结算 and 已结算 per agency from AgentMoney, the same numbers the agency sees on /agent.
      var rows = (await AgentMoneyData.LoadAsync(_context, _context.StudentApplications, cancellationToken)).ToLookup(row => row.AgentId);
      var accounts = await _context.Users.AsNoTracking().Where(x => x.ReferralAgentId != null && x.DeactivatedAt == null)
        .GroupBy(x => x.ReferralAgentId!.Value).Select(g => new { Id = g.Key, Count = g.Count() }).ToDictionaryAsync(x => x.Id, x => x.Count, cancellationToken);
      return Ok(agents.Select(agent => ToDto(agent, rows[agent.Id].ToList(), accounts.GetValueOrDefault(agent.Id))).ToList());
    }

    internal static ReferralAgentDTO ToDto(ReferralAgent agent, IList<AgentMoneyData.Row> rows, int accounts)
    {
      var dto = ToDto(agent, rows.Count(row => row.Money.Status != "已取消"), rows.Where(row => row.Money.Outstanding > 0).Sum(row => row.Money.Outstanding));
      var payable = rows.Where(row => AgentMoney.IsPayableNow(row.Money)).ToList();
      dto.Due = payable.Sum(row => row.Money.Outstanding);
      dto.DueCount = payable.Count;
      dto.NotDue = rows.Where(row => row.Money.State == AgentMoney.NotDue).Sum(row => row.Money.Outstanding);
      dto.Settled = rows.Sum(row => row.Money.Settled);
      dto.Accounts = accounts;
      return dto;
    }

    [HttpPost]
    public async Task<ActionResult<ReferralAgentDTO>> Create([FromBody] ReferralAgentDTO request, CancellationToken cancellationToken)
    {
      if (!await CanEditAsync()) return StatusCode(StatusCodes.Status403Forbidden, "代理只能由主顾问、管理或老板设置。");
      var agent = new ReferralAgent { Id = Guid.NewGuid(), Name = "", CreatedAt = DateTime.UtcNow, CreatedByName = User.FindFirstValue(ClaimTypes.Email) };
      var error = Apply(agent, request);
      if (error != null) return BadRequest(error);
      _context.ReferralAgents.Add(agent);
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(agent, 0, 0));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ReferralAgentDTO>> Update(Guid id, [FromBody] ReferralAgentDTO request, CancellationToken cancellationToken)
    {
      if (!await CanEditAsync()) return StatusCode(StatusCodes.Status403Forbidden, "代理只能由主顾问、管理或老板设置。");
      var agent = await _context.ReferralAgents.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (agent == null) return NotFound();
      var error = Apply(agent, request);
      if (error != null) return BadRequest(error);
      agent.ArchivedAt = request.Archived ? agent.ArchivedAt ?? DateTime.UtcNow : null;
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(agent, 0, 0));
    }

    private static string? Apply(ReferralAgent agent, ReferralAgentDTO request)
    {
      var name = request.Name?.Trim();
      if (string.IsNullOrEmpty(name)) return "请填写代理名称。";
      var mode = request.FeeMode?.Trim() ?? ReferralFees.Amount;
      var error = ReferralFees.Validate(mode, request.FeeAmount, request.FeePercent);
      if (error != null) return error;
      agent.Name = name.Length > 100 ? name[..100] : name;
      agent.Phone = Clean(request.Phone, 40);
      agent.WeChat = Clean(request.WeChat, 60);
      agent.FeeMode = mode;
      agent.FeeAmount = request.FeeAmount is decimal amount ? decimal.Round(amount, 2) : null;
      agent.FeePercent = request.FeePercent is decimal percent ? decimal.Round(percent, 2) : null;
      agent.Note = Clean(request.Note, 500);
      return null;
    }

    private async Task<bool> CanEditAsync()
    {
      if (User.IsInRole("Admin") || User.IsInRole("Manager")) return true;
      var email = User.FindFirstValue(ClaimTypes.Email);
      var user = string.IsNullOrWhiteSpace(email) ? null : await _userManager.FindByEmailAsync(email);
      return user != null && !user.IsAssistantConsultant;
    }

    private static string? Clean(string? value, int max)
    {
      var trimmed = value?.Trim();
      return string.IsNullOrEmpty(trimmed) ? null : trimmed.Length > max ? trimmed[..max] : trimmed;
    }

    private static ReferralAgentDTO ToDto(ReferralAgent agent, int orders, decimal unpaid) => new()
    {
      Id = agent.Id,
      Name = agent.Name,
      Phone = agent.Phone,
      WeChat = agent.WeChat,
      FeeMode = agent.FeeMode,
      FeeAmount = agent.FeeAmount,
      FeePercent = agent.FeePercent,
      Note = agent.Note,
      Archived = agent.ArchivedAt != null,
      Orders = orders,
      UnpaidFees = unpaid,
    };
  }
}

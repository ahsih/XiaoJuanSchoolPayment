using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  // ---- /agent-portal: what an agency's own accounts see (user decisions 2026-12-04, docs/agents/agents.md) ----
  // Built field by field for agents only. Never add school costs, commission notices, payments, notes, contacts or other agencies.
  // Money fields are null for the agency's staff (IsAgentStaff): they see the students but not the 返佣.

  public class AgentPortalDTO
  {
    public required string AgencyName { get; set; }
    public required string AccountName { get; set; }
    public bool SeesMoney { get; set; }
    public string? FeeRule { get; set; }
    public required AgentPortalStatsDTO Stats { get; set; }
    public List<AgentPortalOrderDTO> Orders { get; set; } = new();
    public List<AgentPortalSettlementDTO> Settlements { get; set; } = new();
  }

  public class AgentPortalStatsDTO
  {
    public int Students { get; set; }
    public int NotStarted { get; set; }
    public int Studying { get; set; }
    public int Finished { get; set; }
    public int OnHold { get; set; }
    public int Cancelled { get; set; }
    public decimal? Profit { get; set; }
    public decimal? Due { get; set; }
    public int? DueCount { get; set; }
    public decimal? NotDue { get; set; }
    public decimal? Settled { get; set; }
    public DateTime? LastSettledOn { get; set; }
  }

  public class AgentPortalOrderDTO
  {
    public Guid Id { get; set; }
    public required string StudentName { get; set; }
    public required string SchoolName { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public int? Weeks { get; set; }
    public required string Status { get; set; }
    /// <summary>未入学, 在读, 已结课, 保留 or 已取消.</summary>
    public required string Group { get; set; }
    /// <summary>The quote in yuan, only for a 负责人 of an agency paid by percentage (to check the 返佣).</summary>
    public decimal? QuoteCny { get; set; }
    public decimal? Profit { get; set; }
    public decimal? SettledAmount { get; set; }
    public decimal? Outstanding { get; set; }
    /// <summary>已结算, 待结算, 未到结算, 待扣回 or 无返佣.</summary>
    public string? MoneyState { get; set; }
    /// <summary>yyyy-MM: the month the 返佣 becomes 待结算.</summary>
    public string? DueMonth { get; set; }
    public DateTime? LastSettledOn { get; set; }
  }

  public class AgentPortalSettlementDTO
  {
    public Guid Id { get; set; }
    public DateTime PaidOn { get; set; }
    public required string Method { get; set; }
    public decimal Amount { get; set; }
    public string? Note { get; set; }
    public bool HasProof { get; set; }
    public List<AgentPortalSettlementLineDTO> Lines { get; set; } = new();
  }

  public class AgentPortalSettlementLineDTO
  {
    public required string StudentName { get; set; }
    public required string SchoolName { get; set; }
    public decimal Amount { get; set; }
  }

  // ---- employees: one agency's statement, settlements, accounts and invitations ----

  public class AgentStatementDTO
  {
    public required ReferralAgentDTO Agent { get; set; }
    /// <summary>管理 and the owner settle and manage the agency's accounts; every employee may invite.</summary>
    public bool CanSettle { get; set; }
    /// <summary>False for 顾问 and 助理顾问: they see only their own orders of this agency and no settlements.</summary>
    public bool SeesAllOrders { get; set; }
    public List<AgentStatementOrderDTO> Orders { get; set; } = new();
    public List<AgentSettlementDTO> Settlements { get; set; } = new();
    public List<AgentAccountDTO> Accounts { get; set; } = new();
    public List<AgentInvitationDTO> Invitations { get; set; } = new();
  }

  public class AgentStatementOrderDTO
  {
    public Guid ApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public required string StudentName { get; set; }
    public required string SchoolName { get; set; }
    public string? ConsultantName { get; set; }
    public DateTime? StartDate { get; set; }
    public required string Status { get; set; }
    public required string Group { get; set; }
    public decimal? QuoteCny { get; set; }
    public decimal Fee { get; set; }
    public decimal Settled { get; set; }
    public decimal Outstanding { get; set; }
    public required string State { get; set; }
    public string? DueMonth { get; set; }
    public DateTime? LastSettledOn { get; set; }
  }

  public class AgentSettlementDTO
  {
    public Guid Id { get; set; }
    public DateTime PaidOn { get; set; }
    public required string Method { get; set; }
    public decimal Amount { get; set; }
    public string? Note { get; set; }
    public bool HasProof { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<AgentSettlementLineDTO> Lines { get; set; } = new();
  }

  public class AgentSettlementLineDTO
  {
    public Guid ApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public required string StudentName { get; set; }
    public decimal Amount { get; set; }
  }

  public class AgentAccountDTO
  {
    public required string UserId { get; set; }
    public required string Name { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public bool IsAgentStaff { get; set; }
    public bool Active { get; set; }
  }

  public class AgentInvitationDTO
  {
    public Guid Id { get; set; }
    public required string CodePrefix { get; set; }
    /// <summary>Only in the response that created it.</summary>
    public string? Code { get; set; }
    public bool IsAgentStaff { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime ExpiresAt { get; set; }
    public bool CanRevoke { get; set; }
  }

  public class CreateAgentInvitationDTO
  {
    public bool AgentStaff { get; set; }
    [Range(1, 30)]
    public int ExpiresInDays { get; set; } = 7;
  }

  public class UpdateAgentAccountDTO
  {
    public bool? Active { get; set; }
    public bool? AgentStaff { get; set; }
  }

  /// <summary>Multipart: the orders to settle (their payable amounts are computed by the server), the total the page showed, proof.</summary>
  public class CreateAgentSettlementDTO
  {
    [Required]
    public required string ApplicationIds { get; set; }
    public decimal ExpectedTotal { get; set; }
    [Required]
    public DateTime PaidOn { get; set; }
    [Required, MaxLength(20)]
    public required string Method { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
  }
}

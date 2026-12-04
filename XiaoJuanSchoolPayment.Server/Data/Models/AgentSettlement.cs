using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// 代理结算 (user decisions 2026-12-04, docs/agents/agents.md): one payment of 返佣 (the orders' 推荐费) to a 代理, recorded by
  /// 管理 or the owner with the transfer screenshot. A positive amount is paid to the agency; a negative one is money the agency
  /// returns after a settled student cancelled (扣回). The agency's 负责人 accounts see it, its date and its proof on /agent.
  /// </summary>
  public class AgentSettlement
  {
    public Guid Id { get; set; }
    public Guid ReferralAgentId { get; set; }
    public ReferralAgent? ReferralAgent { get; set; }

    /// <summary>The day the money moved.</summary>
    [WallClockTime]
    public DateTime PaidOn { get; set; }

    /// <summary>银行转账, 微信, 支付宝, 现金 or 其他.</summary>
    [MaxLength(20)]
    public required string Method { get; set; }

    /// <summary>The net yuan of all lines (opening lines excluded).</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }

    [MaxLength(500)]
    public string? Note { get; set; }

    [MaxLength(255)]
    public string? ProofFileName { get; set; }
    [MaxLength(500)]
    public string? ProofFilePath { get; set; }
    [MaxLength(100)]
    public string? ProofContentType { get; set; }

    [MaxLength(450)]
    public string? CreatedByUserId { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }

    public List<AgentSettlementLine> Lines { get; set; } = new();
  }

  /// <summary>
  /// One order's part of a settlement. <see cref="IsOpening"/> marks the amount an order already had as paid before settlements
  /// existed (推荐费 marked 已付 on the 推荐费 page or imported): it is not money of this settlement and has no ledger row, but it
  /// keeps the order's settled total right when such an order is cancelled and its fee is taken back.
  /// </summary>
  public class AgentSettlementLine
  {
    public Guid Id { get; set; }
    public Guid AgentSettlementId { get; set; }
    public AgentSettlement? AgentSettlement { get; set; }
    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }

    public bool IsOpening { get; set; }

    /// <summary>The 推荐费付款 / 推荐费退回 ledger row of this line.</summary>
    public Guid? LedgerEntryId { get; set; }
  }
}

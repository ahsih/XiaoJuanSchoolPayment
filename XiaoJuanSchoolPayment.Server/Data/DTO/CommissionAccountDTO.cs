using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  /// <summary>Every school's commission account (在校佣金账户, 2026-12-04) and what the signed-in employee may do with them.</summary>
  public class CommissionAccountsDTO
  {
    public List<CommissionAccountDTO> Accounts { get; set; } = new();
    /// <summary>School names for the transfer and adjustment pickers.</summary>
    public List<string> Schools { get; set; } = new();
    /// <summary>Records receipts, cash, transfers and adjustments: the owner and employees given school payments.</summary>
    public bool CanMove { get; set; }
    /// <summary>Records a school's statement (对账): also 管理.</summary>
    public bool CanCheck { get; set; }
    public bool IsOwner { get; set; }
    public string? CurrentUserName { get; set; }
  }

  public class CommissionAccountDTO
  {
    public required string Holder { get; set; }
    public required string CurrencyCode { get; set; }
    public decimal Remaining { get; set; }
    public decimal TotalIn { get; set; }
    public decimal TotalOut { get; set; }
    /// <summary>
    /// 在校佣金 still to come from students who paid the school directly: the receipt is not confirmed yet, or its 中介金额 is not
    /// filled in. Not in the balance; Amount is empty while the 中介金额 is unknown.
    /// </summary>
    public decimal PendingAmount { get; set; }
    public List<CommissionPendingDTO> Pending { get; set; } = new();
    public DateTime? LastDate { get; set; }
    public List<CommissionCheckDTO> Checks { get; set; } = new();
    /// <summary>Oldest first, each with the balance after it.</summary>
    public List<CommissionLineDTO> Lines { get; set; } = new();
    /// <summary>Orders whose commission is in this account, to name one on an adjustment.</summary>
    public List<CommissionOrderOptionDTO> Orders { get; set; } = new();
  }

  public class CommissionLineDTO
  {
    public required string Key { get; set; }
    public DateTime Date { get; set; }
    public required string Kind { get; set; }
    public decimal Amount { get; set; }
    public decimal Balance { get; set; }
    public Guid? StudentApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    /// <summary>Empty for a 顾问 when the order is another consultant's.</summary>
    public string? StudentName { get; set; }
    public bool OtherConsultant { get; set; }
    /// <summary>The other school of a transfer, or the school a 代付 paid.</summary>
    public string? OtherSchool { get; set; }
    public string? Detail { get; set; }
    public string? LedgerNumber { get; set; }
    public string? ProofUrl { get; set; }
    public string? ProofFileName { get; set; }
    public string? CreatedByName { get; set; }
    /// <summary>receipt, transfer or adjustment: what the owner may delete from here.</summary>
    public string? DeleteKind { get; set; }
    public Guid? DeleteId { get; set; }
  }

  public class CommissionPendingDTO
  {
    public Guid StudentApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public bool OtherConsultant { get; set; }
    /// <summary>What the student paid the school.</summary>
    public decimal Paid { get; set; }
    /// <summary>Paid less the 中介金额, when the 中介金额 is known.</summary>
    public decimal? Amount { get; set; }
    public DateTime PaidAt { get; set; }
    /// <summary>待确认到账 or 待填中介金额.</summary>
    public required string Status { get; set; }
  }

  public class CommissionCheckDTO
  {
    public Guid Id { get; set; }
    public DateTime Date { get; set; }
    public decimal SchoolAmount { get; set; }
    public decimal OurAmount { get; set; }
    public string? Note { get; set; }
    public string? ProofUrl { get; set; }
    public string? ProofFileName { get; set; }
    public string? CreatedByName { get; set; }
  }

  public class CommissionOrderOptionDTO
  {
    public Guid Id { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
  }

  public class SaveCommissionTransferDTO
  {
    [Required, MaxLength(150)]
    public required string FromHolder { get; set; }
    [Required, MaxLength(10)]
    public required string FromCurrencyCode { get; set; }
    public decimal FromAmount { get; set; }
    [Required, MaxLength(150)]
    public required string ToHolder { get; set; }
    [MaxLength(10)]
    public string? ToCurrencyCode { get; set; }
    /// <summary>What the receiving school confirms; the same as FromAmount when the currency is the same.</summary>
    public decimal? ToAmount { get; set; }
    public DateTime Date { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
  }

  public class SaveCommissionAdjustmentDTO
  {
    [Required, MaxLength(150)]
    public required string Holder { get; set; }
    [Required, MaxLength(10)]
    public required string CurrencyCode { get; set; }
    /// <summary>Positive adds to the account, negative takes off.</summary>
    public decimal Amount { get; set; }
    public DateTime Date { get; set; }
    [Required, MaxLength(30)]
    public required string Reason { get; set; }
    [MaxLength(400)]
    public string? Note { get; set; }
    /// <summary>The order it concerns, for the record only.</summary>
    public Guid? StudentApplicationId { get; set; }
    /// <summary>An addition's yuan value (the day's rate), so a school payment it later pays has a yuan cost.</summary>
    public decimal? CnyAmount { get; set; }
  }

  public class SaveCommissionCheckDTO
  {
    [Required, MaxLength(150)]
    public required string Holder { get; set; }
    [Required, MaxLength(10)]
    public required string CurrencyCode { get; set; }
    public DateTime Date { get; set; }
    public decimal SchoolAmount { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
  }
}

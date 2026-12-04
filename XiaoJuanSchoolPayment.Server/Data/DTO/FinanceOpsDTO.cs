using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  public class FinanceBalanceUseDTO
  {
    public Guid Id { get; set; }
    public DateTime Date { get; set; }
    public decimal Amount { get; set; }
    public Guid? StudentApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public Guid? SchoolPaymentId { get; set; }
    public string? Note { get; set; }
  }

  public class FinanceBalanceDTO
  {
    public Guid Id { get; set; }
    public required string Number { get; set; }
    public required string Kind { get; set; }
    public required string Holder { get; set; }
    public Guid? StudentApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    /// <summary>The student and school of the balance's order (在校佣金 from a direct payment: who paid the school).</summary>
    public string? StudentName { get; set; }
    public Guid? SchoolId { get; set; }
    public required string CurrencyCode { get; set; }
    public decimal OriginalAmount { get; set; }
    /// <summary>Yuan value of OriginalAmount when known; a use is valued pro rata.</summary>
    public decimal? CnyValue { get; set; }
    public decimal Used { get; set; }
    public decimal Remaining { get; set; }
    public DateTime Date { get; set; }
    public bool Closed { get; set; }
    public string? Note { get; set; }
    public string? CreatedByName { get; set; }
    public IList<FinanceBalanceUseDTO> Uses { get; set; } = new List<FinanceBalanceUseDTO>();
  }

  public class SaveFinanceBalanceDTO
  {
    [Required, MaxLength(20)]
    public required string Kind { get; set; }
    [Required, MaxLength(150)]
    public required string Holder { get; set; }
    public Guid? StudentApplicationId { get; set; }
    [MaxLength(10)]
    public string? CurrencyCode { get; set; }
    public decimal OriginalAmount { get; set; }
    public DateTime Date { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
  }

  public class SaveFinanceBalanceUseDTO
  {
    public DateTime Date { get; set; }
    public decimal Amount { get; set; }
    public Guid? StudentApplicationId { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
  }

  public class SaveCompanyExpenseDTO
  {
    public DateTime Date { get; set; }
    [Required, MaxLength(30)]
    public required string Category { get; set; }
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public string? CurrencyCode { get; set; }
    public decimal? CnyAmount { get; set; }
    [MaxLength(150)]
    public string? Account { get; set; }
    [MaxLength(150)]
    public string? Payee { get; set; }
    public bool CountsInProfit { get; set; } = true;
    [MaxLength(7)]
    public string? ProfitMonth { get; set; }
    public bool Paid { get; set; }
    public DateTime? PaidDate { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
  }

  public class PayExpenseDTO
  {
    public DateTime? PaidDate { get; set; }
    [MaxLength(150)]
    public string? Account { get; set; }
  }

  public class SchoolBillDTO
  {
    public decimal? Amount { get; set; }
    [MaxLength(10)]
    public string? CurrencyCode { get; set; }
  }

  public class AnomalyDTO
  {
    public required string Type { get; set; }
    public Guid? OrderId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public bool Online { get; set; }
    public required string Message { get; set; }
    /// <summary>An imported 问题明细 item 管理 can mark handled.</summary>
    public Guid? ImportedIssueId { get; set; }
    /// <summary>A 待顾问确认 item the order's 顾问 confirms with a note.</summary>
    public Guid? OrderCheckId { get; set; }
  }

  public class OverviewAmountDTO
  {
    public required string Label { get; set; }
    public decimal Amount { get; set; }
  }

  public class OverviewOrderDTO
  {
    public Guid OrderId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public bool Online { get; set; }
    public decimal Received { get; set; }
    public decimal Cost { get; set; }
    public decimal Commission { get; set; }
    public decimal Referral { get; set; }
    public decimal Profit { get; set; }
    /// <summary>School paid in full with actual yuan known (已实现利润).</summary>
    public bool Realized { get; set; }
    public string? Note { get; set; }
  }

  public class FinanceOverviewDTO
  {
    public required string Month { get; set; }
    public decimal CashIn { get; set; }
    public decimal CashOut { get; set; }
    public IList<OverviewAmountDTO> CashByType { get; set; } = new List<OverviewAmountDTO>();
    public IList<OverviewOrderDTO> Orders { get; set; } = new List<OverviewOrderDTO>();
    public decimal OrderProfit { get; set; }
    public decimal BaseSalaries { get; set; }
    public decimal Expenses { get; set; }
    public decimal OperatingProfit { get; set; }
  }
}

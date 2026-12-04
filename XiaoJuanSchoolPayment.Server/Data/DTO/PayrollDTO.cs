using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  public class FinanceRuleDTO
  {
    public Guid Id { get; set; }
    public required string Kind { get; set; }
    public string? EmployeeUserId { get; set; }
    public string? EmployeeName { get; set; }
    public string? Key { get; set; }
    public decimal Value { get; set; }
    public DateTime EffectiveFrom { get; set; }
    public string? Note { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  public class SaveFinanceRuleDTO
  {
    [Required, MaxLength(40)]
    public required string Kind { get; set; }
    [MaxLength(255)]
    public string? EmployeeUserId { get; set; }
    [MaxLength(60)]
    public string? Key { get; set; }
    public decimal Value { get; set; }
    public DateTime EffectiveFrom { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
  }

  public class SchoolPaymentDTO
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    public DateTime Date { get; set; }
    public required string Stage { get; set; }
    public decimal Amount { get; set; }
    public required string CurrencyCode { get; set; }
    public decimal CnyEstimate { get; set; }
    public DateTime? RateDate { get; set; }
    public decimal? CnyActual { get; set; }
    public string? Account { get; set; }
    public string? Note { get; set; }
    public string? LedgerNumber { get; set; }
    public Guid? FinanceBalanceId { get; set; }
    public string? BalanceNumber { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    /// <summary>The bank slip or screenshot of the payment (user decision 2026-12-03).</summary>
    public string? ProofFileName { get; set; }
    public string? ProofUrl { get; set; }
  }

  public class SaveSchoolPaymentDTO
  {
    public Guid StudentApplicationId { get; set; }
    /// <summary>The 付学校申请 this payment pays, if any (user decision 2026-12-03).</summary>
    public Guid? SchoolPaymentRequestId { get; set; }
    public DateTime Date { get; set; }
    [Required, MaxLength(20)]
    public required string Stage { get; set; }
    /// <summary>The bank transfer; 0 when the whole payment comes from balances (Offsets).</summary>
    public decimal Amount { get; set; }
    [Required, MaxLength(10)]
    public required string CurrencyCode { get; set; }
    /// <summary>Yuan at the live rate, required for a foreign currency until the actual deduction is known.</summary>
    public decimal? CnyEstimate { get; set; }
    public DateTime? RateDate { get; set; }
    public decimal? CnyActual { get; set; }
    [MaxLength(150)]
    public string? Account { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    /// <summary>Pay from this balance (余额抵扣) instead of cash: no cash ledger row, a balance use instead.</summary>
    public Guid? FinanceBalanceId { get; set; }
    /// <summary>
    /// JSON list of SchoolPaymentOffsetDTO (user decision 2026-12-03): parts paid from money schools hold for us, each in its
    /// balance's currency, on top of the bank transfer (Amount). Each part becomes its own school payment row.
    /// </summary>
    public string? Offsets { get; set; }
  }

  public class SchoolPaymentOffsetDTO
  {
    public Guid FinanceBalanceId { get; set; }
    public decimal Amount { get; set; }
    /// <summary>Yuan at today's rate, needed only when the balance has no yuan value of its own.</summary>
    public decimal? CnyEstimate { get; set; }
  }

  public class PayPayrollDTO
  {
    /// <summary>The account the salary was paid from (for the 顾问工资付款 ledger row).</summary>
    [MaxLength(150)]
    public string? Account { get; set; }
  }

  public class PayrollLineDTO
  {
    public required string Key { get; set; }
    public required string Category { get; set; }
    public required string Label { get; set; }
    public string? Detail { get; set; }
    public required string Month { get; set; }
    public decimal Amount { get; set; }
    public Guid? OrderId { get; set; }
    public string? OrderNumber { get; set; }
    public bool Online { get; set; }
    public Guid? AdjustmentId { get; set; }
  }

  public class PayrollSummaryDTO
  {
    public required string UserId { get; set; }
    public required string Name { get; set; }
    /// <summary>已发 or 待发.</summary>
    public required string Status { get; set; }
    public decimal BaseSalary { get; set; }
    public decimal OfflineMain { get; set; }
    public decimal OfflineAssistant { get; set; }
    public decimal Online { get; set; }
    public decimal Adjustments { get; set; }
    public decimal Total { get; set; }
    public decimal? PaidAmount { get; set; }
    public DateTime? PaidAt { get; set; }
    public string? PaidByName { get; set; }
    public IList<PayrollLineDTO> Lines { get; set; } = new List<PayrollLineDTO>();
  }

  public class CommissionIssueDTO
  {
    public Guid? OrderId { get; set; }
    public string? OrderNumber { get; set; }
    public bool Online { get; set; }
    public required string Message { get; set; }
  }

  public class ReferralFeeDTO
  {
    public Guid OrderId { get; set; }
    public string? OrderNumber { get; set; }
    public required string StudentName { get; set; }
    public string? ReferrerName { get; set; }
    public decimal Fee { get; set; }
    public bool Paid { get; set; }
    public DateTime? StartDate { get; set; }
  }

  public class PayrollMonthDTO
  {
    public required string Month { get; set; }
    public required string StartMonth { get; set; }
    public IList<PayrollSummaryDTO> Employees { get; set; } = new List<PayrollSummaryDTO>();
    public IList<CommissionIssueDTO> Issues { get; set; } = new List<CommissionIssueDTO>();
    public IList<ReferralFeeDTO> ReferralFees { get; set; } = new List<ReferralFeeDTO>();
  }

  public class SavePayrollAdjustmentDTO
  {
    [Required, MaxLength(255)]
    public required string EmployeeUserId { get; set; }
    [Required, MaxLength(7)]
    public required string Month { get; set; }
    [Required, MaxLength(20)]
    public required string Kind { get; set; }
    public decimal Amount { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
  }
}

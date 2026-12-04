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
    public Guid? ExpenseClaimId { get; set; }

    // Checks (owner decision 2026-12-04): commission lines are checked by the employee, an assistant's also by the main consultant.
    public bool NeedsCheck { get; set; }
    /// <summary>The employee's check: 待核对, 已核对 or 有异议.</summary>
    public string? CheckStatus { get; set; }
    public string? CheckNote { get; set; }
    public decimal? ClaimedAmount { get; set; }
    /// <summary>The order's main consultant, who also checks an assistant line.</summary>
    public string? MainUserId { get; set; }
    public string? MainName { get; set; }
    /// <summary>The main consultant's check: 待核对, 已核对 or 有异议.</summary>
    public string? MainStatus { get; set; }
    public string? MainNote { get; set; }
    public decimal? MainClaimedAmount { get; set; }
    /// <summary>The owner's answer to a dispute.</summary>
    public string? Resolution { get; set; }
    public string? ResolvedByName { get; set; }
  }

  /// <summary>An assistant's line on one of the current user's orders, waiting for their check as main consultant.</summary>
  public class PayrollMainCheckDTO
  {
    public required string EmployeeUserId { get; set; }
    public required string EmployeeName { get; set; }
    public required PayrollLineDTO Line { get; set; }
  }

  public class PayrollCheckItemDTO
  {
    public required string Key { get; set; }
    public decimal Amount { get; set; }
    /// <summary>已核对 or 有异议.</summary>
    public required string Status { get; set; }
    public decimal? ClaimedAmount { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
  }

  public class PayrollCheckDTO
  {
    public required string Month { get; set; }
    /// <summary>Whose lines; the current user's own when empty. Another employee's only with AsMain.</summary>
    public string? EmployeeUserId { get; set; }
    /// <summary>Checking an assistant's line as the order's main consultant.</summary>
    public bool AsMain { get; set; }
    public List<PayrollCheckItemDTO> Items { get; set; } = new();
  }

  public class PayrollResolveDTO
  {
    public required string EmployeeUserId { get; set; }
    public required string Month { get; set; }
    public required string Key { get; set; }
    public decimal Amount { get; set; }
    [MaxLength(500)]
    public required string Resolution { get; set; }
    /// <summary>The right amount when the dispute is accepted; the difference becomes an adjustment in the month.</summary>
    public decimal? CorrectAmount { get; set; }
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
    public decimal Reimbursements { get; set; }
    public decimal Total { get; set; }
    /// <summary>无需核对, 待核对, 有异议 or 已核对 (every commission line checked: 待发工资明细，请核对).</summary>
    public string? CheckState { get; set; }
    public int CheckWaiting { get; set; }
    public int CheckDisputed { get; set; }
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
    /// <summary>Assistants' lines on the current user's orders, for their check as main consultant.</summary>
    public IList<PayrollMainCheckDTO> MainChecks { get; set; } = new List<PayrollMainCheckDTO>();
    /// <summary>Employees without any pay rule yet (a new account), for the owner to set up.</summary>
    public IList<string> WithoutRules { get; set; } = new List<string>();
    /// <summary>Expense claims waiting for the owner's approval.</summary>
    public int PendingClaims { get; set; }
  }

  public class ExpenseClaimDTO
  {
    public Guid Id { get; set; }
    public string? Number { get; set; }
    public required string EmployeeUserId { get; set; }
    public string? EmployeeName { get; set; }
    public required string Kind { get; set; }
    public decimal Amount { get; set; }
    public DateTime SpentOn { get; set; }
    public Guid? StudentApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public string? StudentName { get; set; }
    public string? PlatformOrderNumber { get; set; }
    public string? ProofFileName { get; set; }
    public string? ProofUrl { get; set; }
    public string? Note { get; set; }
    public string? DuplicateReason { get; set; }
    /// <summary>待审核, 已批准, 已退回 or 已发 (approved and paid with a payroll).</summary>
    public required string Status { get; set; }
    public string? ReviewNote { get; set; }
    public string? ReviewedByName { get; set; }
    public string? PayrollMonth { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  public class SaveExpenseClaimDTO
  {
    [MaxLength(20)]
    public string Kind { get; set; } = "";
    public decimal Amount { get; set; }
    public DateTime? SpentOn { get; set; }
    public Guid? StudentApplicationId { get; set; }
    [MaxLength(80)]
    public string? PlatformOrderNumber { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    [MaxLength(300)]
    public string? DuplicateReason { get; set; }
  }

  public class ReviewExpenseClaimDTO
  {
    public bool Approve { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
  }

  public class ExpenseClaimDefaultsDTO
  {
    public decimal SimCard { get; set; }
    public decimal EntryQr { get; set; }
  }

  /// <summary>One month already paid from an employee's own pay sheet, before the backend computed payroll (owner request 2026-12-04).</summary>
  public class ImportPayrollHistoryDTO
  {
    [Required, MaxLength(255)]
    public required string EmployeeUserId { get; set; }
    [Required, MaxLength(7)]
    public required string Month { get; set; }
    /// <summary>实发工资 of the sheet.</summary>
    public decimal PaidAmount { get; set; }
    /// <summary>When it was paid, if the sheet says; otherwise the first day of the next month.</summary>
    public DateTime? PaidAt { get; set; }
    public IList<ImportPayrollLineDTO> Lines { get; set; } = new List<ImportPayrollLineDTO>();
  }

  public class ImportPayrollLineDTO
  {
    [Required, MaxLength(20)]
    public required string Category { get; set; }
    [Required, MaxLength(200)]
    public required string Label { get; set; }
    [MaxLength(300)]
    public string? Detail { get; set; }
    public decimal Amount { get; set; }
    /// <summary>Student name as the sheet writes it, matched to the employee's orders for a link.</summary>
    [MaxLength(100)]
    public string? Student { get; set; }
    public DateTime? Start { get; set; }
    /// <summary>True when this line paid the order's whole or final commission (or the assistant amount), so the backend never pays it again.</summary>
    public bool Settles { get; set; }
  }

  public class PayrollOverviewMonthDTO
  {
    public required string Month { get; set; }
    /// <summary>已发, 待发 (a past month not paid yet) or 本月累计 (the current month, growing with registrations).</summary>
    public required string Status { get; set; }
    public decimal Total { get; set; }
    public decimal? PaidAmount { get; set; }
    public DateTime? PaidAt { get; set; }
    /// <summary>Paid before the backend computed payroll; the amounts come from the employee's pay sheet.</summary>
    public bool FromSheet { get; set; }
  }

  public class PayrollOverviewDTO
  {
    public required string UserId { get; set; }
    public required string Name { get; set; }
    public int Year { get; set; }
    public required string StartMonth { get; set; }
    public IList<PayrollOverviewMonthDTO> Months { get; set; } = new List<PayrollOverviewMonthDTO>();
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

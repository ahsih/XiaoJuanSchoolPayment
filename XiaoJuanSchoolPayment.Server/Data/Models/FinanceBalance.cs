using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// A balance (余额与待收佣金, number BAL-0001; finance requirement): money a school or a person holds for us, or an employee loan.
  /// A balance is not cash income, and using it to pay a school is not a cash expense; each use is a <see cref="FinanceBalanceUse"/>.
  /// </summary>
  public class FinanceBalance
  {
    public Guid Id { get; set; }
    [MaxLength(20)]
    public required string Number { get; set; }
    /// <summary>学校可抵扣余额, 在校佣金, 学校代收, 待结算佣金, 个人代付余额 or 员工借款.</summary>
    [MaxLength(20)]
    public required string Kind { get; set; }
    /// <summary>The school or person holding the money.</summary>
    [MaxLength(150)]
    public required string Holder { get; set; }
    public Guid? StudentApplicationId { get; set; }
    /// <summary>
    /// 学校代收 (user decision 2026-12-03): the 学生直付学校 receipt this balance came from. Confirming such a receipt opens the
    /// balance; a 付学校款 for any student of that school can then use it, and what is left is our 在校佣金.
    /// </summary>
    public Guid? StudentPaymentId { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal OriginalAmount { get; set; }
    /// <summary>Yuan value of OriginalAmount when it is known (学校代收: the receipt's yuan at the day's rate); a use is valued pro rata.</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal? CnyValue { get; set; }
    [WallClockTime]
    public DateTime Date { get; set; }
    /// <summary>A balance closed by hand (written off or settled outside the backend).</summary>
    public bool Closed { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    public ICollection<FinanceBalanceUse> Uses { get; set; } = new List<FinanceBalanceUse>();
  }

  public class FinanceBalanceUse
  {
    public Guid Id { get; set; }
    public Guid FinanceBalanceId { get; set; }
    public FinanceBalance? FinanceBalance { get; set; }
    [WallClockTime]
    public DateTime Date { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    /// <summary>The order the use belongs to, and the school payment it paid, when it paid one.</summary>
    public Guid? StudentApplicationId { get; set; }
    public Guid? SchoolPaymentId { get; set; }
    /// <summary>The school's commission transfer (学校转来佣金) this use belongs to, when it is one.</summary>
    public Guid? SchoolCommissionReceiptId { get; set; }
    /// <summary>The 在校佣金转校 (one school pays another school for us, 2026-12-04) this use belongs to, when it is one.</summary>
    public Guid? SchoolCommissionTransferId { get; set; }
    /// <summary>The 在校佣金调整 that took this off (学校扣回佣金, 对账差额, 其他调整; 2026-12-04), when it is one.</summary>
    public Guid? SchoolCommissionAdjustmentId { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  /// <summary>
  /// A company expense (公司支出, finance requirement): category, amount, account, payee, whether it counts in profit and in which
  /// month, and whether it is paid. A paid expense has a ledger row (公司支出).
  /// </summary>
  public class CompanyExpense
  {
    public Guid Id { get; set; }
    [WallClockTime]
    public DateTime Date { get; set; }
    [MaxLength(30)]
    public required string Category { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal CnyAmount { get; set; }
    [MaxLength(150)]
    public string? Account { get; set; }
    [MaxLength(150)]
    public string? Payee { get; set; }
    public bool CountsInProfit { get; set; } = true;
    /// <summary>yyyy-MM the expense belongs to for profit.</summary>
    [MaxLength(7)]
    public required string ProfitMonth { get; set; }
    public bool Paid { get; set; }
    [WallClockTime]
    public DateTime? PaidDate { get; set; }
    public Guid? LedgerEntryId { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }
}

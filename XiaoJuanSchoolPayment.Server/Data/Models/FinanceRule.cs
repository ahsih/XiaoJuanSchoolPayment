using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// One row of the rules table (规则表, finance phase 2): a rate or amount that applies from <see cref="EffectiveFrom"/> until the
  /// next row of the same kind, employee and key. Rows are never edited in place; a change is a new row with a later date, so earlier
  /// months keep the rule they were computed with. Kinds are listed in <see cref="FinanceRuleKinds"/>.
  /// </summary>
  public class FinanceRule
  {
    public Guid Id { get; set; }

    [MaxLength(40)]
    public required string Kind { get; set; }

    /// <summary>The employee the rule is about, for per-person kinds.</summary>
    [MaxLength(255)]
    public string? EmployeeUserId { get; set; }

    /// <summary>A sub-key, e.g. "11 Talk/固定课程" for a partner cost or "25" for a floor price.</summary>
    [MaxLength(60)]
    public string? Key { get; set; }

    [Column(TypeName = "decimal(18,4)")]
    public decimal Value { get; set; }

    [WallClockTime]
    public DateTime EffectiveFrom { get; set; }

    [MaxLength(300)]
    public string? Note { get; set; }

    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  public static class FinanceRuleKinds
  {
    /// <summary>Main consultant's share of the offline distributable profit (0.51 = 51%).</summary>
    public const string OfflineRate = "OfflineRate";
    /// <summary>Main consultant's share on online partner courses (11 Talk, CPILS).</summary>
    public const string OnlinePartnerRate = "OnlinePartnerRate";
    /// <summary>1 = offline commission is paid in stages (deposit prepayment, top-up after the school balance).</summary>
    public const string Staged = "Staged";
    /// <summary>Yuan per 4 weeks for an offline assistant.</summary>
    public const string AssistantPer4Weeks = "AssistantPer4Weeks";
    /// <summary>Assistant's share of what the student paid on online partner courses (0.15).</summary>
    public const string AssistantOnlineRate = "AssistantOnlineRate";
    /// <summary>Assistant's share on 11 Talk fixed courses (0.2; 自由预约 keeps AssistantOnlineRate), from Lisa's and Iris's pay sheets.</summary>
    public const string AssistantFixedCourseRate = "AssistantFixedCourseRate";
    /// <summary>Keyed by the MAIN consultant: factor on the assistant's online share (Zoe 0.5).</summary>
    public const string AssistantOnlineFactor = "AssistantOnlineFactor";
    /// <summary>Monthly base pay in yuan.</summary>
    public const string BaseSalary = "BaseSalary";
    /// <summary>1 = no commission at all (Jenny); excluded from shares.</summary>
    public const string NoCommission = "NoCommission";
    /// <summary>Key "11 Talk/固定课程", "11 Talk/自由预约" or "CPILS": the partner's cost as a share of what the student paid.</summary>
    public const string PartnerCostRate = "PartnerCostRate";
    /// <summary>Key = lesson minutes ("25", "50"): floor price per lesson for self-run online courses.</summary>
    public const string FloorPrice = "FloorPrice";
    /// <summary>Global: the first payroll month the backend computes (earlier months were paid from the spreadsheet).</summary>
    public const string PayrollStart = "PayrollStart";
    /// <summary>Yuan the company deducts from the employee's pay every month, such as their social insurance share (Lemon ¥319); the note names it.</summary>
    public const string MonthlyDeduction = "MonthlyDeduction";
    /// <summary>Global: the default amount of a SIM card claim (¥36.80); the employee can change it per claim.</summary>
    public const string SimCardFee = "SimCardFee";
    /// <summary>Global: the default amount of an entry-QR-code claim (¥2); the employee can change it per claim.</summary>
    public const string EntryQrFee = "EntryQrFee";

    public static readonly string[] PerEmployee =
      { OfflineRate, OnlinePartnerRate, Staged, AssistantPer4Weeks, AssistantOnlineRate, AssistantFixedCourseRate, AssistantOnlineFactor, BaseSalary, NoCommission, MonthlyDeduction };
    public static readonly string[] Keyed = { PartnerCostRate, FloorPrice };
    public static readonly string[] All =
      { OfflineRate, OnlinePartnerRate, Staged, AssistantPer4Weeks, AssistantOnlineRate, AssistantFixedCourseRate, AssistantOnlineFactor, BaseSalary, NoCommission, PartnerCostRate, FloorPrice, PayrollStart,
        MonthlyDeduction, SimCardFee, EntryQrFee };
  }

  /// <summary>
  /// A payment to a school for an offline order (付学校款, moved into phase 2 because the final commission waits for the school
  /// balance). The original amount is required; the yuan actually deducted is filled in when known, until then the ledger row carries
  /// an estimate at the live rate and is marked 暂估.
  /// </summary>
  public class SchoolPayment
  {
    public Guid Id { get; set; }
    public Guid StudentApplicationId { get; set; }
    public StudentApplication? StudentApplication { get; set; }

    [WallClockTime]
    public DateTime Date { get; set; }

    /// <summary>定金, 尾款, 全款, 违约金 or 其他. 尾款 and 全款 mean the school is paid in full (final commission).</summary>
    [MaxLength(20)]
    public required string Stage { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(10)]
    public required string CurrencyCode { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal CnyEstimate { get; set; }
    [WallClockTime]
    public DateTime? RateDate { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal? CnyActual { get; set; }

    /// <summary>Our account the money left from.</summary>
    [MaxLength(150)]
    public string? Account { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }

    /// <summary>The cash ledger row; none when the payment was made from a balance (抵扣 is not a cash expense).</summary>
    public Guid? LedgerEntryId { get; set; }

    /// <summary>The balance (BAL) this payment was made from (余额抵扣), when it was.</summary>
    public Guid? FinanceBalanceId { get; set; }
    /// <summary>Recorded by itself from a 学生直付学校 receipt's 中介金额 (user decision 2026-12-03); changed only through that receipt.</summary>
    public Guid? StudentPaymentId { get; set; }
    /// <summary>
    /// The bank slip (汇款水单) or screenshot of the payment (user decision 2026-12-03: required for cash payments and for 学校退回,
    /// not for balance offsets). Stored privately under the order's folder.
    /// </summary>
    [MaxLength(255)]
    public string? ProofFileName { get; set; }
    [MaxLength(500)]
    public string? ProofFilePath { get; set; }
    [MaxLength(100)]
    public string? ProofContentType { get; set; }

    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  /// <summary>A payroll item finance types in (报销, 补贴, 代扣, 借款扣回, 上月结转, 其他); signed yuan.</summary>
  public class PayrollAdjustment
  {
    public Guid Id { get; set; }
    [MaxLength(255)]
    public required string EmployeeUserId { get; set; }
    /// <summary>yyyy-MM.</summary>
    [MaxLength(7)]
    public required string Month { get; set; }
    [MaxLength(20)]
    public required string Kind { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
    [MaxLength(256)]
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
  }

  /// <summary>
  /// A paid payroll month of one employee (已发): the items paid, frozen as JSON, so later changes to orders show up as differences
  /// in the next open month instead of rewriting a paid month. Only Admin can unlock (delete) it.
  /// </summary>
  public class PayrollRun
  {
    public Guid Id { get; set; }
    [MaxLength(255)]
    public required string EmployeeUserId { get; set; }
    [MaxLength(7)]
    public required string Month { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal Total { get; set; }
    [Column(TypeName = "decimal(18,2)")]
    public decimal PaidAmount { get; set; }
    /// <summary>[{ key, amount, label }] of every item settled by this run.</summary>
    public required string ItemsJson { get; set; }
    [MaxLength(256)]
    public string? PaidByName { get; set; }
    public DateTime PaidAt { get; set; }
    /// <summary>The 顾问工资付款 ledger row of the amount paid out.</summary>
    public Guid? LedgerEntryId { get; set; }
  }
}

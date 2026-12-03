using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// A bank account a school is paid into (user decision 2026-12-03). A school may keep several; one is the default
  /// that new school payments start from. Employees only, never shown to students. An account counts as verified once
  /// the owner has paid into it, and loses that as soon as its details change, because a "new account" email is a
  /// common fraud.
  /// </summary>
  public class SchoolPayeeAccount : AuditableEntity
  {
    public Guid SchoolId { get; set; }
    public School? School { get; set; }

    [MaxLength(150)]
    public required string AccountName { get; set; }

    [MaxLength(150)]
    public required string BankName { get; set; }

    [MaxLength(100)]
    public required string AccountNumber { get; set; }

    [MaxLength(30)]
    public string? SwiftCode { get; set; }

    [MaxLength(300)]
    public string? BankAddress { get; set; }

    [MaxLength(10)]
    public string? CurrencyCode { get; set; }

    [MaxLength(500)]
    public string? Note { get; set; }

    public bool IsDefault { get; set; }
    public bool IsArchived { get; set; }

    [MaxLength(450)]
    public string? CreatedByUserId { get; set; }

    [MaxLength(256)]
    public string? CreatedByName { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime LastUpdated { get; set; }

    [MaxLength(256)]
    public string? VerifiedByName { get; set; }

    public DateTime? VerifiedAt { get; set; }
  }
}

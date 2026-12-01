using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// A company account that receives student money (user decision 2026-11-30, finance requirement: one standard name per account
  /// instead of 支付宝对公 / 对公支付宝 / 公司支付宝). 管理 maintains the list; payments pick from it. An account that is no longer
  /// used is switched off rather than deleted, so old payments keep their name.
  /// </summary>
  public class ReceivingAccount
  {
    public Guid Id { get; set; }
    [MaxLength(100)]
    public required string Name { get; set; }
    [MaxLength(200)]
    public string? Note { get; set; }
    public bool Active { get; set; } = true;
    public int SortOrder { get; set; }
    public DateTime CreatedAt { get; set; }
  }
}

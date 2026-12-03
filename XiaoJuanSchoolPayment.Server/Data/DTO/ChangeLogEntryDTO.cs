
namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  /// <summary>One change-log row for display.</summary>
  public class ChangeLogEntryDTO
  {
    public string Field { get; set; } = string.Empty;
    public string? OldValue { get; set; }
    public string? NewValue { get; set; }
    public string? Reason { get; set; }
    public string? ChangedByName { get; set; }
    public DateTime ChangedAt { get; set; }
  }
}

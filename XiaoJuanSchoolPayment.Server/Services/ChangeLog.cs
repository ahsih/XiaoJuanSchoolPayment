using System.Security.Claims;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// Adds change-log rows to the context; they are saved with the change itself, so a change and its log entry succeed or
  /// fail together. Unchanged fields are skipped.
  /// </summary>
  public sealed class ChangeLog
  {
    private readonly AppDbContext _context;
    private readonly string? _userId;
    private readonly string? _userName;
    private readonly DateTime _now = DateTime.UtcNow;

    public ChangeLog(AppDbContext context, ClaimsPrincipal user)
    {
      _context = context;
      _userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
      _userName = user.Identity?.Name ?? user.FindFirstValue(ClaimTypes.Email);
    }

    public string? Reason { get; set; }

    public void Field(string entityType, string entityId, Guid? applicationId, string field, string? oldValue, string? newValue)
    {
      oldValue = Normalize(oldValue);
      newValue = Normalize(newValue);
      if (string.Equals(oldValue, newValue, StringComparison.Ordinal)) return;
      _context.ChangeLogEntries.Add(new ChangeLogEntry
      {
        Id = Guid.NewGuid(),
        EntityType = entityType,
        EntityId = entityId,
        StudentApplicationId = applicationId,
        Field = field,
        OldValue = Limit(oldValue, 2000),
        NewValue = Limit(newValue, 2000),
        Reason = Limit(Normalize(Reason), 500),
        ChangedByUserId = _userId,
        ChangedByName = Limit(_userName, 256),
        ChangedAt = _now,
      });
    }

    public static string? Date(DateTime? value) => value?.ToString("yyyy-MM-dd");
    public static string Money(decimal amount, string currencyCode) => $"{amount:#,0.##} {CurrencyName(currencyCode)}";

    /// <summary>Chinese currency names for display (AGENTS.md: 美元, 比索, 人民币 …), codes unchanged elsewhere.</summary>
    public static string CurrencyName(string? code) => (code ?? string.Empty).ToUpperInvariant() switch
    {
      "USD" => "美元",
      "PHP" => "比索",
      "CNY" => "人民币",
      "GBP" => "英镑",
      "EUR" => "欧元",
      "SGD" => "新加坡元",
      "" => string.Empty,
      var other => other,
    };

    private static string? Normalize(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    private static string? Limit(string? value, int max) => value == null || value.Length <= max ? value : value[..max];
  }
}

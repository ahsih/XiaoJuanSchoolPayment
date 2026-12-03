using Microsoft.EntityFrameworkCore;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// Sequential numbers such as LX-0001 (orders) and LS-00001 (ledger rows), finance requirement: numbers are generated, never typed.
  /// The next number is one above the highest existing one; a unique index catches the rare race, and the caller retries.
  /// Imported spreadsheet numbers keep their values, so the import must run before staff create new orders (docs/agents/finance.md).
  /// </summary>
  public static class OrderNumbers
  {
    public const string OfflineOrderPrefix = "LX-";
    public const string LedgerPrefix = "LS-";

    public static async Task<string> NextAsync(IQueryable<string?> existing, string prefix, int digits, CancellationToken cancellationToken)
    {
      var numbers = await existing.Where(n => n != null && n.StartsWith(prefix)).ToListAsync(cancellationToken);
      var max = numbers.Select(n => int.TryParse(n![prefix.Length..], out var value) ? value : 0).DefaultIfEmpty(0).Max();
      return prefix + (max + 1).ToString(new string('0', digits));
    }

    /// <summary>The next number above every number given (saved ones and ones handed out earlier in the same request).</summary>
    public static string Next(IEnumerable<string?> existing, string prefix, int digits)
    {
      var max = existing.Where(n => n != null && n.StartsWith(prefix))
        .Select(n => int.TryParse(n![prefix.Length..], out var value) ? value : 0).DefaultIfEmpty(0).Max();
      return prefix + (max + 1).ToString(new string('0', digits));
    }
  }
}

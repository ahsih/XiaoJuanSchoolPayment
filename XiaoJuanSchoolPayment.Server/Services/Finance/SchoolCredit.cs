using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Controllers;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services.Finance
{
  /// <summary>
  /// A school's commission account (在校佣金账户, user request 2026-12-04): every open balance the school holds for us
  /// (MoneyRequestsController.SchoolHeldKinds: 在校佣金, 学校可抵扣余额) in one currency. Money is taken oldest first and never more
  /// than what is left.
  /// </summary>
  public static class SchoolCredit
  {
    public const string HeldKind = "在校佣金";

    public static async Task<List<FinanceBalance>> LoadAsync(AppDbContext context, string holder, string currency, CancellationToken cancellationToken) =>
      await context.FinanceBalances.Include(x => x.Uses)
        .Where(x => MoneyRequestsController.SchoolHeldKinds.Contains(x.Kind) && !x.Closed && x.Holder == holder && x.CurrencyCode == currency)
        .OrderBy(x => x.Date).ThenBy(x => x.Number).ToListAsync(cancellationToken);

    public static decimal Remaining(FinanceBalance balance) => balance.OriginalAmount - balance.Uses.Sum(x => x.Amount);

    public static decimal Available(IEnumerable<FinanceBalance> pool) => Math.Max(0, pool.Sum(Remaining));

    /// <summary>
    /// Takes the amount from the balances, oldest first, adding one use per balance touched (the caller checks it against
    /// <see cref="Available"/> first). Returns each use with the yuan it is worth when its balance's yuan value is known.
    /// </summary>
    public static List<(FinanceBalanceUse Use, decimal? Cny)> Take(AppDbContext context, IEnumerable<FinanceBalance> pool, decimal amount, Func<FinanceBalance, FinanceBalanceUse> make)
    {
      var uses = new List<(FinanceBalanceUse, decimal?)>();
      var left = amount;
      foreach (var balance in pool.ToList())
      {
        if (left <= 0) break;
        var take = Math.Min(left, Remaining(balance));
        if (take <= 0) continue;
        var use = make(balance);
        use.FinanceBalanceId = balance.Id;
        use.Amount = take;
        context.FinanceBalanceUses.Add(use);
        balance.Uses.Add(use);
        decimal? cny = balance.CurrencyCode.Equals("CNY", StringComparison.OrdinalIgnoreCase) ? take
          : balance.CnyValue is decimal value && balance.OriginalAmount > 0 ? decimal.Round(value * take / balance.OriginalAmount, 2) : null;
        uses.Add((use, cny));
        left -= take;
      }
      return uses;
    }
  }
}

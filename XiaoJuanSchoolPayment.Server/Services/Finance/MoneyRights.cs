using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// Who confirms money (user decision 2026-12-03): the owner (Admin) confirms student receipts, pays schools and confirms
  /// refunds. The owner may open each of the three to chosen 管理 or 顾问 (SchoolUser.CanConfirmReceipts / CanPaySchools /
  /// CanConfirmRefunds). 助理顾问 never pay schools, because they never see school payments. Every check reads the database,
  /// so a switch the owner turns off, or a deactivated account, stops at once.
  /// </summary>
  public static class MoneyRights
  {
    public const string Receipts = "Receipts";
    public const string SchoolPayments = "SchoolPayments";
    public const string Refunds = "Refunds";

    public const string Denied = "只有老板或老板开放了确认权限的员工可以操作。";

    public static async Task<bool> CanAsync(AppDbContext context, ClaimsPrincipal principal, string right, CancellationToken cancellationToken)
    {
      if (principal.IsInRole("Admin")) return true;
      if (!principal.IsInRole("Manager") && !principal.IsInRole("Staff")) return false;
      var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
      if (string.IsNullOrWhiteSpace(userId)) return false;
      var user = await context.Users.AsNoTracking()
        .Where(item => item.Id == userId && item.DeactivatedAt == null)
        .Select(item => new { item.IsAssistantConsultant, item.CanConfirmReceipts, item.CanPaySchools, item.CanConfirmRefunds })
        .FirstOrDefaultAsync(cancellationToken);
      if (user == null) return false;
      var isAssistant = !principal.IsInRole("Manager") && user.IsAssistantConsultant;
      return right switch
      {
        Receipts => user.CanConfirmReceipts,
        SchoolPayments => user.CanPaySchools && !isAssistant,
        Refunds => user.CanConfirmRefunds,
        _ => false,
      };
    }

    /// <summary>
    /// Who sees an order's school payments and 付学校申请 (user decision 2026-12-03, as for 中介发票): the owner and 管理 on every
    /// order; the order's 主顾问 (a 顾问 who is not a 助理顾问); and a 顾问 the owner opened school payments to, on the orders
    /// they can see. 助理顾问 never.
    /// </summary>
    public static async Task<bool> CanSeeSchoolMoneyAsync(
      AppDbContext context, ClaimsPrincipal principal, Data.Models.StudentApplication order, CancellationToken cancellationToken)
    {
      if (principal.IsInRole("Admin") || principal.IsInRole("Manager")) return true;
      if (!principal.IsInRole("Staff")) return false;
      var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
      if (string.IsNullOrWhiteSpace(userId)) return false;
      var user = await context.Users.AsNoTracking()
        .Where(item => item.Id == userId && item.DeactivatedAt == null)
        .Select(item => new { item.IsAssistantConsultant, item.CanPaySchools })
        .FirstOrDefaultAsync(cancellationToken);
      if (user == null || user.IsAssistantConsultant) return false;
      if (order.ConsultantUserId == userId) return true;
      return user.CanPaySchools && StudentOwnership.CanSee(order.ConsultantUserId, order.AssistantUserId, userId);
    }

    /// <summary>Whether the signed-in employee is a 助理顾问 (Staff flagged IsAssistantConsultant).</summary>
    public static async Task<bool> IsAssistantAsync(AppDbContext context, ClaimsPrincipal principal, CancellationToken cancellationToken)
    {
      if (!principal.IsInRole("Staff") || principal.IsInRole("Admin") || principal.IsInRole("Manager")) return false;
      var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
      return await context.Users.AsNoTracking().AnyAsync(item => item.Id == userId && item.IsAssistantConsultant, cancellationToken);
    }

    /// <summary>
    /// A payment's own date and time to the minute (user decision 2026-12-03: consultants enter when the student paid). Older
    /// records and forms that send only a date keep 00:00, which the pages show as a date alone.
    /// </summary>
    public static DateTime ToMinute(DateTime value) =>
      DateTime.SpecifyKind(new DateTime(value.Year, value.Month, value.Day, value.Hour, value.Minute, 0), DateTimeKind.Unspecified);

    /// <summary>The three rights of the signed-in employee, for the pages to show or hide the confirm buttons.</summary>
    public static async Task<(bool Receipts, bool SchoolPayments, bool Refunds)> GetAsync(
      AppDbContext context, ClaimsPrincipal principal, CancellationToken cancellationToken) =>
      (await CanAsync(context, principal, Receipts, cancellationToken),
        await CanAsync(context, principal, SchoolPayments, cancellationToken),
        await CanAsync(context, principal, Refunds, cancellationToken));
  }
}

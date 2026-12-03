using System.Linq.Expressions;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// Which student records a 顾问 or 助理顾问 may see (user decision 2026-11-30): the ones linked to them as 主顾问 or 助理顾问, plus
  /// old records linked to nobody, which stay visible to every employee until the data migration links them. 管理 and Admin see all.
  /// </summary>
  public static class StudentOwnership
  {
    /// <summary>
    /// User decision 2026-12-02: every 助理顾问 works under a 主顾问 (a 顾问, 管理 or the owner), so an offline or online order
    /// that has a 助理顾问 must also have its 主顾问 (负责顾问).
    /// </summary>
    public const string AssistantNeedsLead = "有助理顾问的订单必须选择主顾问（顾问、管理或老板）。";

    public static bool CanSee(string? consultantUserId, string? assistantUserId, string? userId)
    {
      if (string.IsNullOrWhiteSpace(userId)) return false;
      if (consultantUserId == null && assistantUserId == null) return true;
      return consultantUserId == userId || assistantUserId == userId;
    }

    public static Expression<Func<StudentApplication, bool>> VisibleTo(string userId) =>
      application => (application.ConsultantUserId == null && application.AssistantUserId == null)
        || application.ConsultantUserId == userId
        || application.AssistantUserId == userId;

    /// <summary>A 顾问 sees an online order they are in charge of or share commission in; one linked to nobody stays visible to all.</summary>
    public static Expression<Func<OnlineOrder, bool>> OnlineVisibleTo(string userId) =>
      order => order.ConsultantUserId == null || order.ConsultantUserId == userId || order.AssistantUserId == userId
        || (order.CommissionSplitsJson != null && order.CommissionSplitsJson.Contains(userId));

    /// <summary>A 顾问 sees a student record they created or one that has an offline or online order they can see.</summary>
    public static Expression<Func<StudentProfile, bool>> ProfileVisibleTo(
      IQueryable<StudentApplication> applications, IQueryable<OnlineOrder> onlineOrders, string userId) =>
      profile => profile.CreatedByUserId == userId
        || applications.Any(application => application.StudentProfileId == profile.Id
          && ((application.ConsultantUserId == null && application.AssistantUserId == null)
            || application.ConsultantUserId == userId
            || application.AssistantUserId == userId))
        || onlineOrders.Any(order => order.StudentProfileId == profile.Id
          && (order.ConsultantUserId == null || order.ConsultantUserId == userId || order.AssistantUserId == userId
            || (order.CommissionSplitsJson != null && order.CommissionSplitsJson.Contains(userId))));
  }
}

using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services.Notifications
{
  /// <summary>The admin pages a reminder opens; the Angular pages read these query parameters on load.</summary>
  public static class AdminLinks
  {
    public const string Reviews = "/admin/reviews";
    public const string Payroll = "/admin/payroll";
    public static string PayrollMonth(string month) => $"/admin/payroll?month={month}";
    public const string Invitations = "/admin/invitations";
    public const string StaffPermissions = "/admin/staff-permissions";
    public const string OrderChecks = "/admin/anomalies?type=待顾问确认";

    /// <summary><paramref name="open"/>: edit, sync, money, service, files, follow-ups or school (the order window's parts).</summary>
    public static string Order(Guid applicationId, string? open = null) =>
      $"/admin/student-applications?applicationId={applicationId}" + (open == null ? "" : $"&open={open}");

    /// <summary>The order window at one refund line (the order page's ?open=money&amp;item=refund-…, as 审核与发布 links it).</summary>
    public static string OrderRefund(Guid applicationId, Guid refundId) =>
      $"/admin/student-applications?applicationId={applicationId}&open=money&item=refund-{refundId}";

    /// <summary>The order window at one 付学校申请 line.</summary>
    public static string OrderSchoolRequest(Guid applicationId, Guid requestId) =>
      $"/admin/student-applications?applicationId={applicationId}&open=money&item=school-request-{requestId}";

    public static string OrderPayment(Guid applicationId, Guid paymentId) =>
      $"/admin/student-applications?applicationId={applicationId}&paymentId={paymentId}";

    public static string OrderSubmission(Guid applicationId, Guid submissionId) =>
      $"/admin/student-applications?applicationId={applicationId}&submissionId={submissionId}";

    /// <summary><paramref name="part"/>: course, consultant, payments, refunds, partner or remind (the drawer's blocks, 2026-12-05).</summary>
    public static string OnlineOrder(Guid orderId, bool pendingPayments = false, string? part = null) =>
      $"/admin/online-orders?orderId={orderId}" + (pendingPayments ? "&filter=pending&part=payments" : "") + (part == null ? "" : $"&part={part}");

    public static string SchoolWorkspace(Guid schoolId, string tab = "courses") => $"/admin/school?schoolId={schoolId}&tab={tab}";

    public static string Library(string status, Guid? schoolId = null) =>
      $"/admin/school-library?status={status}" + (schoolId == null ? "" : $"&schoolId={schoolId}");
  }

  /// <summary>Keys that tie the "please do this" reminders to the work, so they close once anybody has done it.</summary>
  public static class Topics
  {
    public static string SchoolContent(Guid schoolId) => $"school-content:{schoolId}";
    public static string OrderReview(Guid applicationId) => $"order-review:{applicationId}";
    public static string Payment(Guid paymentId) => $"payment:{paymentId}";
    public static string OnlinePayment(Guid paymentId) => $"online-payment:{paymentId}";
    public static string OnlineRefund(Guid refundId) => $"online-refund:{refundId}";
    public static string PartnerPayment(Guid paymentId) => $"partner-payment:{paymentId}";
    /// <summary>One renewal reminder per online order and expiry date (a 续费 or a pause moves the date and allows a new one).</summary>
    public static string OnlineRenew(Guid orderId, DateTime until) => $"online-renew:{orderId}:{until:yyyyMMdd}";
    public static string OnlinePause(Guid orderId, DateTime until) => $"online-pause:{orderId}:{until:yyyyMMdd}";
    public static string OnlineTeacherLeave(Guid lessonId) => $"online-teacher-leave:{lessonId}";
    public static string SchoolRequest(Guid requestId) => $"school-request:{requestId}";
    public static string Refund(Guid refundId) => $"refund:{refundId}";
    public static string LibraryVersion(Guid versionId) => $"library-version:{versionId}";
    public static string Submission(Guid submissionId) => $"submission:{submissionId}";
    public static string Feedback(Guid feedbackId) => $"feedback:{feedbackId}";
    public static string OrderCheck(Guid checkId) => $"order-check:{checkId}";
    public static string OrderDelete(Guid requestId) => $"order-delete:{requestId}";
    public static string PayrollMonth(string month) => $"payroll-month:{month}";
  }

  public static class NoticeText
  {
    /// <summary>"张三" or "张三（LX2026001）": the student first, as every admin list shows it (2026-12-04).</summary>
    public static string Order(StudentApplication application)
    {
      var name = $"{application.StudentFirstName ?? application.StudentUser?.FirstName} {application.StudentLastName ?? application.StudentUser?.LastName}".Trim();
      if (name.Length == 0) name = "未填姓名";
      return string.IsNullOrWhiteSpace(application.OrderNumber) ? name : $"{name}（{application.OrderNumber}）";
    }

    public static string School(StudentApplication application) => application.School?.Name ?? "";

    public static string OrderWithSchool(StudentApplication application)
    {
      var school = School(application);
      return school.Length == 0 ? Order(application) : $"{Order(application)} · {school}";
    }

    public static string Money(decimal amount, string currencyCode) => ChangeLog.Money(amount, currencyCode);

    public static string? Reason(string? reason) => string.IsNullOrWhiteSpace(reason) ? null : $"原因：{reason.Trim()}";
  }
}

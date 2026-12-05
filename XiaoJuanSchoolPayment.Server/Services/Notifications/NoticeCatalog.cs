namespace XiaoJuanSchoolPayment.Server.Services.Notifications
{
  /// <summary>Which employee types can receive a kind of 提醒, to show each employee only the switches that concern them.</summary>
  [Flags]
  public enum NoticeAudience
  {
    None = 0,
    Owner = 1,
    Manager = 2,
    Staff = 4,
    Team = Manager | Staff,
    Everyone = Owner | Manager | Staff,
  }

  /// <summary>
  /// One line of 提醒设置: one or more reminder kinds turned on and off together. <see cref="NeedsAction"/> marks reminders that
  /// ask for work (审核, 确认收款, 付学校款 …): by default nobody can turn them off for themself, or the work would wait unseen;
  /// the other reminders only report a result, and by default each employee may turn them off. The owner can change both.
  /// </summary>
  public sealed record NoticeKind(
    string Key,
    string Category,
    string Label,
    string Hint,
    string[] Kinds,
    bool NeedsAction,
    NoticeAudience Audience,
    string? MoneyRight = null)
  {
    public bool DefaultStaffMayMute => !NeedsAction;
  }

  /// <summary>Every switch of 提醒设置 (user request 2026-12-04). A new reminder kind must be added here, or it cannot be switched off.</summary>
  public static class NoticeCatalog
  {
    public static readonly IReadOnlyList<NoticeKind> All =
    [
      new("school-content-submitted", NoticeCategory.Review, "学校页面修改等你审核", "顾问提交学校页面修改后，老板、管理和主顾问收到",
        ["school-content-submitted"], true, NoticeAudience.Everyone),
      new("order-submitted", NoticeCategory.Review, "学生档案修改等你审核", "顾问提交订单或档案修改后，老板、管理和订单的主顾问收到",
        ["order-submitted"], true, NoticeAudience.Everyone),
      new("library-submitted", NoticeCategory.Review, "学校资料等你审核", "上传学校资料库文件后，老板、管理和主顾问收到（内部文件只给老板）",
        ["library-submitted"], true, NoticeAudience.Everyone),
      new("review-returned", NoticeCategory.Review, "你提交的修改被退回", "学校页面、学生档案或学校资料被退回时，提交人收到，附退回原因",
        ["school-content-returned", "order-returned", "library-returned"], true, NoticeAudience.Everyone),
      new("review-approved", NoticeCategory.Review, "你提交的修改已通过", "学校页面发布、学生档案审核通过、学校资料通过时，提交人收到（档案还有订单顾问）",
        ["school-content-published", "order-published", "library-approved"], false, NoticeAudience.Everyone),

      new("payment-submitted", NoticeCategory.Money, "新收款待确认", "登记学生付款（线下和线上订单）后，有确认收款权限的人收到",
        ["payment-submitted", "online-payment-submitted"], true, NoticeAudience.Owner, MoneyRights.Receipts),
      new("payment-confirmed", NoticeCategory.Money, "收款已确认到账", "收款确认后，登记人和订单顾问收到",
        ["payment-confirmed", "online-payment-confirmed"], false, NoticeAudience.Everyone),
      new("payment-returned", NoticeCategory.Money, "收款被退回", "收款被退回时，登记人收到，附原因",
        ["payment-returned", "online-payment-returned"], true, NoticeAudience.Everyone),
      new("school-request-submitted", NoticeCategory.Money, "付学校申请待付款", "提交付学校申请后，有付学校款权限的人收到",
        ["school-request-submitted"], true, NoticeAudience.Owner, MoneyRights.SchoolPayments),
      new("school-request-due", NoticeCategory.Money, "付学校款快到期", "付学校申请离学校截止日期 3 天内、当天和逾期时各提醒一次，有付学校款权限的人和申请人收到",
        ["school-request-due-soon", "school-request-due-today", "school-request-due-overdue"], true, NoticeAudience.Everyone),
      new("school-request-returned", NoticeCategory.Money, "付学校申请被退回", "付学校申请被退回时，申请人收到，附原因",
        ["school-request-returned"], true, NoticeAudience.Everyone),
      new("school-request-paid", NoticeCategory.Money, "学校款已付", "学校款付出后，申请人和订单顾问收到",
        ["school-request-paid"], false, NoticeAudience.Everyone),
      new("refund-submitted", NoticeCategory.Money, "退款申请待确认", "提交退款申请后，有确认退款权限的人收到（押金例外只给老板）",
        ["refund-submitted", "online-refund-submitted"], true, NoticeAudience.Owner, MoneyRights.Refunds),
      new("refund-confirmed", NoticeCategory.Money, "退款已确认", "退款登记后，申请人、订单主顾问和助理顾问收到，好告诉学生",
        ["refund-confirmed", "online-refund-confirmed"], false, NoticeAudience.Everyone),
      new("refund-returned", NoticeCategory.Money, "退款申请被退回", "退款申请被退回时，申请人收到，附原因",
        ["refund-returned", "online-refund-returned"], true, NoticeAudience.Everyone),
      new("partner-payment-submitted", NoticeCategory.Money, "付合作方申请待付款", "线上订单申请付 11 Talk、CPILS 等合作方后，有付学校款权限的人收到",
        ["partner-payment-submitted"], true, NoticeAudience.Owner, MoneyRights.SchoolPayments),
      new("partner-payment-result", NoticeCategory.Money, "合作方款已付或被退回", "付合作方申请付出或被退回时，申请人收到，退回附原因",
        ["partner-payment-paid", "partner-payment-returned"], true, NoticeAudience.Everyone),

      new("student-upload", NoticeCategory.Student, "学生上传了资料", "学生在学生中心或资料链接上传文件后，订单顾问收到",
        ["student-upload"], true, NoticeAudience.Everyone),
      new("student-feedback", NoticeCategory.Student, "学生反馈了问题", "学生通过链接反馈问题后，订单顾问收到",
        ["student-feedback"], true, NoticeAudience.Everyone),
      new("student-arrived", NoticeCategory.Student, "学生确认已到校", "学生自己确认安全到校时，订单顾问收到",
        ["student-arrived"], false, NoticeAudience.Everyone),
      new("student-due", NoticeCategory.Student, "学生付款截止或开课快到了", "和发给学生的提醒同一天，订单顾问收到",
        ["student-due"], true, NoticeAudience.Everyone),

      new("order-assigned", NoticeCategory.Order, "订单分给你", "新建或修改订单（线下和线上）时，被分配的顾问或助理收到",
        ["order-assigned", "online-order-assigned"], true, NoticeAudience.Everyone),
      new("order-status", NoticeCategory.Order, "订单状态被改", "别人改了订单状态时，订单顾问收到",
        ["order-status"], false, NoticeAudience.Everyone),
      new("order-delete-request", NoticeCategory.Review, "订单删除申请等你审核", "管理或顾问申请删除订单后，老板收到",
        ["order-delete-request"], true, NoticeAudience.Owner),
      new("order-delete-decided", NoticeCategory.Review, "删除申请有结果", "老板同意删除或退回删除申请后，申请人收到，退回附原因",
        ["order-delete-decided"], false, NoticeAudience.Team),
      new("order-check", NoticeCategory.Order, "订单信息待你确认", "老板或管理把订单标为待顾问确认（例如登记表和后台对不上）时，订单的主顾问和助理顾问收到",
        ["order-check"], true, NoticeAudience.Everyone),
      new("order-check-done", NoticeCategory.Order, "顾问已确认订单信息", "顾问确认了待核对的订单信息后，老板和管理收到，附确认说明",
        ["order-check-done"], false, NoticeAudience.Owner | NoticeAudience.Manager),
      new("online-teacher-leave", NoticeCategory.Order, "线上课老师请假", "别人登记了老师请假或代课时，受影响学生的主顾问和助理顾问收到，好通知学生",
        ["online-teacher-leave"], true, NoticeAudience.Everyone),
      new("online-renew-due", NoticeCategory.Order, "线上课程还有一周结束", "线上课程离有效期结束或课时用完还有约一周时，主顾问和助理顾问收到，问学生要不要续课",
        ["online-renew-due"], true, NoticeAudience.Everyone),
      new("online-pause-due", NoticeCategory.Order, "线上课程暂停到期", "暂停或保留到了预计恢复日期还没恢复上课时，主顾问和助理顾问收到",
        ["online-pause-due"], true, NoticeAudience.Everyone),

      new("invitation-used", NoticeCategory.Staff, "邀请码被用来注册", "有人用你发的邀请码注册账号时，发码人收到",
        ["invitation-used"], false, NoticeAudience.Everyone),
      new("owner-registered", NoticeCategory.Staff, "新的老板账号注册", "有人用老板注册码注册时，其他老板收到",
        ["owner-registered"], true, NoticeAudience.Owner),
      new("account-changed", NoticeCategory.Staff, "你的账号权限被改", "老板改了你的员工类型或收付款权限时，你收到",
        ["employee-type", "money-rights"], true, NoticeAudience.Team),
      new("payroll-paid", NoticeCategory.Staff, "工资已发放", "老板发工资后，员工本人收到",
        ["payroll-paid"], false, NoticeAudience.Team),
      new("payroll-check", NoticeCategory.Staff, "工资明细待你核对", "老板请你核对工资明细，或助理顾问的提成等你这个主顾问核对时，你收到",
        ["payroll-check"], true, NoticeAudience.Everyone),
      new("payroll-dispute", NoticeCategory.Staff, "员工对工资明细有异议", "员工或主顾问对一项提成提交异常（附说明和她认为正确的金额）时，老板收到",
        ["payroll-dispute"], true, NoticeAudience.Owner),
      new("payroll-ready", NoticeCategory.Staff, "工资明细已核对", "员工和主顾问都核对完一个月的提成后，老板收到：待发工资明细，请核对",
        ["payroll-ready"], true, NoticeAudience.Owner),
      new("payroll-resolved", NoticeCategory.Staff, "工资异议有答复", "老板答复了你提交的工资异常时，你收到",
        ["payroll-resolved"], false, NoticeAudience.Team),
      new("expense-claim", NoticeCategory.Staff, "员工提交报销", "员工提交手机卡、入境二维码或行政费用报销时，老板收到",
        ["expense-claim"], true, NoticeAudience.Owner),
      new("expense-claim-reviewed", NoticeCategory.Staff, "报销审核结果", "老板批准或退回你的报销时，你收到",
        ["expense-claim-reviewed"], false, NoticeAudience.Team),

      new("contact-form", NoticeCategory.Website, "官网新咨询", "官网咨询表单提交后，老板和管理收到（邮件照常发送）",
        ["contact-form"], false, NoticeAudience.Owner | NoticeAudience.Manager),
    ];

    private static readonly Dictionary<string, NoticeKind> ByKind =
      All.SelectMany(item => item.Kinds.Select(kind => (kind, item))).ToDictionary(pair => pair.kind, pair => pair.item);

    private static readonly Dictionary<string, NoticeKind> ByKey = All.ToDictionary(item => item.Key);

    /// <summary>The switch a sent reminder kind belongs to; null for a kind not in the catalog, which is always sent.</summary>
    public static NoticeKind? ForKind(string kind) => ByKind.GetValueOrDefault(kind);

    public static NoticeKind? Find(string key) => ByKey.GetValueOrDefault(key);
  }
}

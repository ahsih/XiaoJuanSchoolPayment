using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Config;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services.WeChat;

namespace XiaoJuanSchoolPayment.Server.Services.Notifications
{
  /// <summary>
  /// 提醒 on WeChat (user request 2026-12-04: 微信也加一个提醒功能, 先做小程序提醒). Every reminder still goes to the bell; an employee
  /// who turned on 接收微信提醒 on the mini program's staff page also gets the kinds they chose as a WeChat subscribe message.
  /// By default those are the kinds that ask for work (<see cref="NoticeKind.NeedsAction"/>); each employee changes that in 我的提醒.
  /// Off until the staff template (WeChatMiniProgram:Templates:Staff) and the AppSecret are configured.
  /// </summary>
  public sealed class EmployeeWeChatReminders
  {
    /// <summary>A tapped message opens the staff page on that reminder.</summary>
    public const string StaffPage = "pages/staff/staff";

    /// <summary>Upper bound of the 还能收 N 条 count; WeChat keeps its own count, this one is only shown.</summary>
    public const int MaxCredits = 200;

    private readonly WeChatMessageQueue _queue;
    private readonly WeChatApiClient _api;
    private readonly WeChatMiniProgramOptions _options;

    public EmployeeWeChatReminders(WeChatMessageQueue queue, WeChatApiClient api, IOptions<WeChatMiniProgramOptions> options)
    {
      _queue = queue;
      _api = api;
      _options = options.Value;
    }

    public bool Available => _api.Enabled && TemplateId != null;

    public string? TemplateId => _options.Template(WeChatTemplateKinds.Staff)?.TemplateId.Trim();

    /// <summary>Whether this employee gets this kind on WeChat: their own choice, else the kind's default.</summary>
    public static bool IsOn(NoticeKind kind, bool? choice) => choice ?? kind.NeedsAction;

    /// <summary>Queues a WeChat message for each new reminder whose employee has WeChat bound and this kind switched on.</summary>
    internal async Task QueueAsync(AppDbContext context, NoticeKind? kind, IReadOnlyList<EmployeeNotification> rows, CancellationToken ct)
    {
      if (kind == null || rows.Count == 0 || !Available) return;
      var userIds = rows.Select(row => row.RecipientUserId).Distinct().ToList();
      var links = await context.EmployeeWeChatLinks.AsNoTracking()
        .Where(link => userIds.Contains(link.UserId))
        .ToDictionaryAsync(link => link.UserId, link => link.OpenId, ct);
      if (links.Count == 0) return;
      var choices = await context.EmployeeNoticeWeChats.AsNoTracking()
        .Where(item => item.SettingKey == kind.Key && userIds.Contains(item.UserId))
        .ToDictionaryAsync(item => item.UserId, item => item.WeChat, ct);

      foreach (var row in rows)
      {
        if (!links.TryGetValue(row.RecipientUserId, out var openId) || string.IsNullOrWhiteSpace(openId)) continue;
        if (!IsOn(kind, choices.TryGetValue(row.RecipientUserId, out var choice) ? choice : null)) continue;
        _queue.Enqueue(new WeChatMessage(
          openId.Trim(),
          WeChatTemplateKinds.Staff,
          Values(row, kind),
          Page: $"{StaffPage}?notice={row.Id:N}",
          EmployeeUserId: row.RecipientUserId));
      }
    }

    /// <summary>The placeholders of the staff template (see <see cref="WeChatTemplateKinds.Staff"/>).</summary>
    internal static Dictionary<string, WeChatValue> Values(EmployeeNotification row, NoticeKind kind) => new(StringComparer.Ordinal)
    {
      ["title"] = WeChatValue.OfText(row.Title),
      ["detail"] = WeChatValue.OfText(string.IsNullOrWhiteSpace(row.Body) ? kind.Label : row.Body),
      ["category"] = WeChatValue.OfText(CategoryLabel(row.Category)),
      ["actor"] = WeChatValue.OfText(string.IsNullOrWhiteSpace(row.ActorName) ? "系统" : row.ActorName),
      ["state"] = WeChatValue.OfText(kind.NeedsAction ? "待处理" : "通知"),
      ["date"] = WeChatValue.OfDateTime(row.CreatedAt.AddHours(8)),
    };

    /// <summary>The same words as the bell's filter chips.</summary>
    internal static string CategoryLabel(string category) => category switch
    {
      NoticeCategory.Review => "审核",
      NoticeCategory.Money => "收付款",
      NoticeCategory.Student => "学生",
      NoticeCategory.Order => "订单",
      NoticeCategory.Staff => "员工",
      NoticeCategory.Website => "官网咨询",
      _ => "提醒",
    };
  }
}

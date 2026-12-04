using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// An employee's WeChat for 提醒 (user request 2026-12-04: 微信也加一个提醒功能). The employee opens 接收微信提醒 on the mini
  /// program's staff page: WeChat asks them to allow the staff template, and the openid of that mini program user is kept here.
  /// Kept apart from <see cref="SchoolUser.WeChatOpenId"/>, which is the student reminder target and the referral lead check.
  /// </summary>
  public class EmployeeWeChatLink
  {
    [Key]
    [MaxLength(450)]
    public required string UserId { get; set; }

    [MaxLength(64)]
    public required string OpenId { get; set; }

    /// <summary>
    /// About how many more messages WeChat will let us send: every 允许 in the mini program adds one, every sent message takes one,
    /// and WeChat's own "no quota" answer sets it to 0. Only shown to the employee (还能收 N 条); sending never waits for it.
    /// </summary>
    public int Credits { get; set; }

    public DateTime BoundAt { get; set; }
    public DateTime? LastGrantAt { get; set; }
    public DateTime? LastSentAt { get; set; }
  }

  /// <summary>
  /// One employee's choice to get one kind of 提醒 on WeChat or not. Without a row the kind's default applies:
  /// reminders that ask for work (<see cref="Services.Notifications.NoticeKind.NeedsAction"/>) go to WeChat, the rest do not.
  /// </summary>
  public class EmployeeNoticeWeChat
  {
    [MaxLength(450)]
    public required string UserId { get; set; }

    [MaxLength(60)]
    public required string SettingKey { get; set; }

    public bool WeChat { get; set; }
    public DateTime UpdatedAt { get; set; }
  }
}

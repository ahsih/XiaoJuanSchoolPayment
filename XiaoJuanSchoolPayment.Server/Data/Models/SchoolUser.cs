using Microsoft.AspNetCore.Identity;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  public class SchoolUser : IdentityUser
  {
    public required string FirstName { get; set; }
    public required string LastName { get; set; }

    /// <summary>The student's openid in the WeChat mini program, set when they turn on WeChat reminders.</summary>
    [System.ComponentModel.DataAnnotations.MaxLength(64)]
    public string? WeChatOpenId { get; set; }
    /// <summary>
    /// The WeChat (mini program openid) this student signs in with (微信一键登录, user request 2026-12-03). Separate from
    /// WeChatOpenId, which only says where reminders go and is cleared when the student turns reminders off or signs out.
    /// </summary>
    [System.ComponentModel.DataAnnotations.MaxLength(64)]
    public string? WeChatLoginOpenId { get; set; }

    /// <summary>
    /// A Staff employee who is a 助理顾问 (user decision 2026-11-30): same rights as a 顾问, sees only the students they assist,
    /// and is paid by the assistant commission rules. False for 顾问, 管理 and Admin.
    /// </summary>
    public bool IsAssistantConsultant { get; set; }

    /// <summary>
    /// Money confirmation (user decision 2026-12-03): only the owner (Admin) confirms student receipts, pays schools and confirms
    /// refunds, unless the owner opens one of these to a 管理 or 顾问 here. A 助理顾问 can be given receipts and refunds only,
    /// because they never see school payments. Read from the database on every check, so a change counts at once.
    /// </summary>
    public bool CanConfirmReceipts { get; set; }

    /// <inheritdoc cref="CanConfirmReceipts"/>
    public bool CanPaySchools { get; set; }

    /// <inheritdoc cref="CanConfirmReceipts"/>
    public bool CanConfirmRefunds { get; set; }

    /// <summary>
    /// Set when Admin deactivates an employee who has left (user decision 2026-11-30). A deactivated account cannot sign in, its
    /// tokens stop working at once, and everything it created or changed stays on record.
    /// </summary>
    public DateTime? DeactivatedAt { get; set; }

    /// <summary>
    /// 代理 accounts (user decision 2026-12-04): the agency (ReferralAgent) this Agent account belongs to. One agency may have
    /// several accounts; <see cref="IsAgentStaff"/> marks the agency's own staff, who see its students but never its 返佣 amounts.
    /// Both are read from the database on every /agent-portal call, so a change counts at once.
    /// </summary>
    public Guid? ReferralAgentId { get; set; }

    /// <inheritdoc cref="ReferralAgentId"/>
    public bool IsAgentStaff { get; set; }

    /// <summary>The student record whose 推荐链接 this Student account registered through (user decision 2026-12-01).</summary>
    public Guid? ReferredByProfileId { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(256)]
    public string? DeactivatedBy { get; set; }
  }
}

using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  public class OrderCheckDTO
  {
    public required string Key { get; set; }
    /// <summary>red (fix or accept as checked before submitting) or info.</summary>
    public required string Level { get; set; }
    public required string Text { get; set; }
  }

  public class StudentTravelDTO
  {
    [MaxLength(50)]
    public string? SimCarrier { get; set; }
    [MaxLength(60)]
    public string? SimTrackingNumber { get; set; }
    public DateTime? SimShippedAt { get; set; }
    [MaxLength(30)]
    public string? ArrivalFlight { get; set; }
    public DateTime? ArrivalAt { get; set; }
    /// <summary>Take-off time of the outbound flight (China time).</summary>
    public DateTime? DepartureAt { get; set; }
    public bool HasReturnTicket { get; set; }
    [MaxLength(1000)]
    public string? PickupNote { get; set; }
    public bool Arrived { get; set; }
    public DateTime? ArrivedAt { get; set; }
    public string? EntryQrUrl { get; set; }
    public DateTime? EntryQrUploadedAt { get; set; }
  }

  public class StudentFollowUpDTO
  {
    public required string Key { get; set; }
    public required string Label { get; set; }
    public DateTime Due { get; set; }
    public string? DoneText { get; set; }
  }

  public class StudentFeedbackDTO
  {
    public Guid Id { get; set; }
    public required string Category { get; set; }
    public required string Message { get; set; }
    public DateTime CreatedAt { get; set; }
    public string? Resolution { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public string? ResolvedByName { get; set; }
  }

  public class StudentFeedbackRequestDTO
  {
    [MaxLength(20)]
    public string? Category { get; set; }
    [MaxLength(1000)]
    public string? Message { get; set; }
  }

  public class StudentFeedbackResolveDTO
  {
    [MaxLength(1000)]
    public string? Resolution { get; set; }
  }

  public class StudentCheckedDTO
  {
    public List<string>? Flags { get; set; }
  }

  public class StudentEntryQrUploadDTO
  {
    public required IFormFile File { get; set; }
  }

  public class StudentLinkCreatedDTO
  {
    public required string Token { get; set; }
    public DateTime ExpiresAt { get; set; }
    /// <summary>A single-use Student invitation code (30 days) when the student has no account yet; it goes into the link.</summary>
    public string? InvitationCode { get; set; }
  }

  /// <summary>What the link shows before login: the masked order email and whether that account exists.</summary>
  public class StudentLinkHintDTO
  {
    public string? EmailHint { get; set; }
    public bool AccountExists { get; set; }
  }

  public class StudentServiceDTO
  {
    /// <summary>在校续费 (2026-12-04): the student is already in the country, so the panel leaves out 手机卡 and 入境二维码.</summary>
    public bool InSchool { get; set; }
    public string? RenewalNote { get; set; }
    public List<OrderCheckDTO> Checks { get; set; } = [];
    public DateTime? CheckedAt { get; set; }
    public string? CheckedByName { get; set; }
    public List<string> CheckedFlags { get; set; } = [];
    public bool LinkActive { get; set; }
    public DateTime? LinkCreatedAt { get; set; }
    public DateTime? LinkExpiresAt { get; set; }
    public DateTime? LinkLastOpenedAt { get; set; }
    /// <summary>False until 管理 has published the order once: the link then shows only a waiting message.</summary>
    public bool Published { get; set; }
    public required StudentTravelDTO Travel { get; set; }
    public List<StudentFollowUpDTO> FollowUps { get; set; } = [];
    public List<StudentFeedbackDTO> Feedback { get; set; } = [];
    public required string SchoolForm { get; set; }
    public StudentSocialReviewDTO SocialReview { get; set; } = new();
    public StudentWeChatBindDTO WeChat { get; set; } = new();
  }

  public class StudentLinkViewDTO
  {
    /// <summary>The published order (phone and email masked); null while nothing is published.</summary>
    public StudentApplicationDTO? Application { get; set; }
    public required string SchoolName { get; set; }
    public bool SchoolPending { get; set; }
    public List<StudentLibraryFileDTO> Files { get; set; } = [];
    public string? BookingText { get; set; }
    public required StudentTravelDTO Travel { get; set; }
    public List<StudentFeedbackDTO> Feedback { get; set; } = [];
  }

  public class StudentArrivalDTO
  {
    public Guid ApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public required string SchoolName { get; set; }
    public string? Campus { get; set; }
    public required string StudentName { get; set; }
    public string? PassportName { get; set; }
    public string? Gender { get; set; }
    public int People { get; set; }
    public string? CourseName { get; set; }
    public string? AccommodationName { get; set; }
    /// <summary>走读: where the student stays (pickup drop-off).</summary>
    public string? StayAddress { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? ArrivalFlight { get; set; }
    public DateTime? ArrivalAt { get; set; }
    public string? PickupNote { get; set; }
    public string? ConsultantName { get; set; }
    /// <summary>在校续费 to another school or campus: where the student comes from (转校, not a flight arrival).</summary>
    public string? TransferFrom { get; set; }
  }

  public class StudentServiceTodoDTO
  {
    public Guid ApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public required string StudentName { get; set; }
    public required string Kind { get; set; }
    public required string Text { get; set; }
    public DateTime? Due { get; set; }
    /// <summary>
    /// A one-click action 我的待办 offers on the row: arrived (确认已到校), review (open the 小红书 link, then 送课 or 链接没了) or
    /// follow-up (标记已回访 / 标记已祝福, with Key).
    /// </summary>
    public string? Action { get; set; }
    /// <summary>The follow-up's key (day2, week2, renew, home, after, birthday-2027) for 回访 and 生日.</summary>
    public string? Key { get; set; }
    /// <summary>The 小红书 link for the review action.</summary>
    public string? Link { get; set; }
  }

  public class ReferralAgentDTO
  {
    public Guid Id { get; set; }
    [Required, MaxLength(100)]
    public required string Name { get; set; }
    [MaxLength(40)]
    public string? Phone { get; set; }
    [MaxLength(60)]
    public string? WeChat { get; set; }
    [MaxLength(10)]
    public string FeeMode { get; set; } = "金额";
    [Range(0, 1000000)]
    public decimal? FeeAmount { get; set; }
    [Range(0, 100)]
    public decimal? FeePercent { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    public bool Archived { get; set; }
    /// <summary>Read-only: orders referred and the fees not paid yet (yuan).</summary>
    public int Orders { get; set; }
    public decimal UnpaidFees { get; set; }
    /// <summary>Read-only (代理结算, 2026-12-04): 待结算 now (net of 待扣回), how many orders, not due yet, settled so far, accounts.</summary>
    public decimal Due { get; set; }
    public int DueCount { get; set; }
    public decimal NotDue { get; set; }
    public decimal Settled { get; set; }
    public int Accounts { get; set; }
  }

  public class PassportOcrResultDTO
  {
    public string? PassportName { get; set; }
    public string? PassportNumber { get; set; }
    public DateTime? BirthDate { get; set; }
    public DateTime? Expiry { get; set; }
    public string? Gender { get; set; }
    /// <summary>The machine-readable lines' check digits are right.</summary>
    public bool MrzValid { get; set; }
    public string? Warning { get; set; }
    /// <summary>Empty student-record fields filled from the passport.</summary>
    public List<string> Filled { get; set; } = [];
    public List<string> Differences { get; set; } = [];
  }

  /// <summary>小红书 review of the order (user request 2026-12-03).</summary>
  public class StudentSocialReviewDTO
  {
    public string? Link { get; set; }
    public DateTime? PostedAt { get; set; }
    /// <summary>When the link should be checked again: a month after posting.</summary>
    public DateTime? CheckDue { get; set; }
    public DateTime? CheckedAt { get; set; }
    public bool? Rewarded { get; set; }
    public string? CheckedBy { get; set; }
  }

  public class StudentSocialReviewRequestDTO
  {
    [Required, MaxLength(500)]
    public required string Link { get; set; }
  }

  public class StudentSocialReviewCheckDTO
  {
    /// <summary>True: the post is still there and the 3 lessons were given; false: the post was taken down.</summary>
    public bool Rewarded { get; set; }
  }

  /// <summary>The order's WeChat sign-in (微信一键登录) state for the 学生服务 panel.</summary>
  public class StudentWeChatBindDTO
  {
    /// <summary>The order already has a student account.</summary>
    public bool AccountLinked { get; set; }
    /// <summary>That account signs in with WeChat.</summary>
    public bool WeChatLogin { get; set; }
    public bool CodeActive { get; set; }
    public DateTime? CodeExpiresAt { get; set; }
    /// <summary>Only right after creating it: the code to send the student.</summary>
    public string? Code { get; set; }
    /// <summary>Only right after creating it, when WeChat is configured: the 小程序码 as a data: URL.</summary>
    public string? QrImage { get; set; }
  }

  public class WeChatLoginRequestDTO
  {
    [Required, MaxLength(200)]
    public required string Code { get; set; }
    [MaxLength(20)]
    public string? BindCode { get; set; }
  }
}

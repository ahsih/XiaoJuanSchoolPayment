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
    public DateTime? BookingConfirmedAt { get; set; }
    public string? BookingConfirmedBy { get; set; }
    /// <summary>The published booking changed after the student confirmed it: ask the student to confirm again.</summary>
    public bool BookingChanged { get; set; }
    public required StudentTravelDTO Travel { get; set; }
    public List<StudentFollowUpDTO> FollowUps { get; set; } = [];
    public List<StudentFeedbackDTO> Feedback { get; set; } = [];
    public required string SchoolForm { get; set; }
  }

  public class StudentLinkViewDTO
  {
    /// <summary>The published order (phone and email masked); null while nothing is published.</summary>
    public StudentApplicationDTO? Application { get; set; }
    public required string SchoolName { get; set; }
    public bool SchoolPending { get; set; }
    public List<StudentLibraryFileDTO> Files { get; set; } = [];
    public string? BookingText { get; set; }
    public DateTime? BookingConfirmedAt { get; set; }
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
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? ArrivalFlight { get; set; }
    public DateTime? ArrivalAt { get; set; }
    public string? PickupNote { get; set; }
    public string? ConsultantName { get; set; }
  }

  public class StudentServiceTodoDTO
  {
    public Guid ApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public required string StudentName { get; set; }
    public required string Kind { get; set; }
    public required string Text { get; set; }
    public DateTime? Due { get; set; }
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
}

using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Referrals;
using XiaoJuanSchoolPayment.Server.Services.Security;
using XiaoJuanSchoolPayment.Server.Services.WeChat;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Referral sharing (user decision 2026-12-01, see <see cref="ReferralAttribution"/>). The mini program scan page records a
  /// lead, a signed-in student gets their own code and poster data and claims a lead, and employees see and link leads.
  /// Openids never leave the server.
  /// </summary>
  [ApiController]
  [Route("referrals")]
  public class ReferralSharingController : ControllerBase
  {
    private readonly AppDbContext _context;
    private readonly WeChatApiClient _weChat;
    private readonly WeChatCodeClient _codes;

    public ReferralSharingController(AppDbContext context, WeChatApiClient weChat, WeChatCodeClient codes)
    {
      _context = context;
      _weChat = weChat;
      _codes = codes;
    }

    // ----- mini program scan page (anonymous) -----

    /// <summary>
    /// The friend opened the scan page: records the lead (first referrer wins, current students are not leads) and returns who
    /// shared it and which consultant to show. Called again with a name or phone when the friend leaves them.
    /// </summary>
    [AllowAnonymous]
    [HttpPost("scan")]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    public async Task<ActionResult<ReferralScanResultDTO>> Scan([FromBody] ReferralScanRequestDTO request, CancellationToken cancellationToken)
    {
      var code = ReferralAttribution.NormalizeCode(request.ReferralCode);
      var referrer = code.Length == ReferralAttribution.CodeLength
        ? await _context.StudentProfiles.FirstOrDefaultAsync(x => x.ReferralCode == code, cancellationToken)
        : null;
      if (referrer == null) return NotFound("这个推荐码无效。");

      var result = new ReferralScanResultDTO();
      var openId = string.IsNullOrWhiteSpace(request.Code) ? null : await _weChat.GetOpenIdAsync(request.Code.Trim(), cancellationToken);
      var lead = openId == null ? null : await _context.ReferralLeads.FirstOrDefaultAsync(x => x.OpenId == openId, cancellationToken);
      var now = DateTime.UtcNow;
      if (openId != null && lead == null && !await _context.Users.AnyAsync(x => x.WeChatOpenId == openId, cancellationToken))
      {
        lead = new ReferralLead { Id = Guid.NewGuid(), OpenId = openId, ReferrerProfileId = referrer.Id, ReferralCode = code, FirstSeenAt = now, LastSeenAt = now };
        _context.ReferralLeads.Add(lead);
      }
      if (lead != null)
      {
        lead.LastSeenAt = now;
        if (!string.IsNullOrWhiteSpace(request.ContactName)) lead.ContactName = request.ContactName.Trim();
        if (!string.IsNullOrWhiteSpace(request.Phone)) lead.Phone = request.Phone.Trim();
        result.Recorded = true;
        result.ContactLeft = lead.ContactName != null || lead.Phone != null;
      }
      await _context.SaveChangesAsync(cancellationToken);

      // The consultant of the first referrer, so a friend who scans two codes keeps one consultant.
      var shown = lead != null && lead.ReferrerProfileId != referrer.Id
        ? await _context.StudentProfiles.AsNoTracking().FirstAsync(x => x.Id == lead.ReferrerProfileId, cancellationToken)
        : referrer;
      result.ReferrerName = ReferralAttribution.MaskedName(referrer);
      result.ConsultantName = await ConsultantOfAsync(shown.Id, cancellationToken);
      return Ok(result);
    }

    // ----- signed-in student -----

    /// <summary>The student's own code and the data for the 录取喜报 poster.</summary>
    [Authorize(Roles = "Student")]
    [HttpGet("mine")]
    public async Task<ActionResult<MyReferralDTO>> Mine(CancellationToken cancellationToken)
    {
      var order = await LatestOrderAsync(cancellationToken);
      if (order?.StudentProfileId == null) return Ok(new MyReferralDTO());
      var profile = await _context.StudentProfiles.FirstAsync(x => x.Id == order.StudentProfileId, cancellationToken);
      var code = await ReferralAttribution.EnsureCodeAsync(_context, profile, cancellationToken);
      var photo = await _context.SchoolPhotos.AsNoTracking()
        .Where(x => x.SchoolId == order.SchoolId && x.IsActive && x.ContentType.StartsWith("image/"))
        .OrderBy(x => x.DisplayOrder).Select(x => x.Url).FirstOrDefaultAsync(cancellationToken);
      return Ok(new MyReferralDTO
      {
        ReferralCode = code,
        CanShare = IsAdmitted(order),
        SchoolName = order.School?.Name,
        SchoolPhotoUrl = photo,
        StartDate = order.StartDate,
        CodeImageAvailable = _codes.Enabled,
      });
    }

    /// <summary>The student's mini program code as a PNG.</summary>
    [Authorize(Roles = "Student")]
    [HttpGet("mine/code")]
    public async Task<IActionResult> MyCode(CancellationToken cancellationToken)
    {
      var order = await LatestOrderAsync(cancellationToken);
      if (order?.StudentProfileId == null) return NotFound();
      var profile = await _context.StudentProfiles.FirstAsync(x => x.Id == order.StudentProfileId, cancellationToken);
      var image = await _codes.ReferralCodeAsync(await ReferralAttribution.EnsureCodeAsync(_context, profile, cancellationToken), cancellationToken);
      if (image == null) return StatusCode(StatusCodes.Status503ServiceUnavailable, "小程序码暂时生成不了，请稍后再试。");
      Response.Headers.CacheControl = "private, max-age=86400";
      return File(image, "image/png");
    }

    /// <summary>
    /// The mini program sends a wx.login code after the student signs in: a lead recorded for this WeChat is linked to the
    /// student's record, which fills in the referrer when the rules allow.
    /// </summary>
    [Authorize(Roles = "Student")]
    [HttpPost("claim")]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    public async Task<ActionResult<ReferralClaimResultDTO>> Claim([FromBody] ReferralClaimRequestDTO request, CancellationToken cancellationToken)
    {
      var openId = await _weChat.GetOpenIdAsync(request.Code.Trim(), cancellationToken);
      if (openId == null) return Ok(new ReferralClaimResultDTO());
      var lead = await _context.ReferralLeads.FirstOrDefaultAsync(x => x.OpenId == openId, cancellationToken);
      var order = await LatestOrderAsync(cancellationToken);
      if (lead == null || lead.StudentProfileId != null || order?.StudentProfileId == null) return Ok(new ReferralClaimResultDTO());
      var friend = await _context.StudentProfiles.FirstAsync(x => x.Id == order.StudentProfileId, cancellationToken);
      var applied = await ReferralAttribution.LinkAsync(_context, lead, friend, "学生登录小程序", cancellationToken);
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new ReferralClaimResultDTO { Linked = applied });
    }

    // ----- employees -----

    /// <summary>Friends who came through a referral code. Staff see those whose referrer is one of their students.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("leads")]
    public async Task<ActionResult<IList<ReferralLeadDTO>>> Leads(CancellationToken cancellationToken)
    {
      var visible = await VisibleProfilesAsync();
      var rows = await _context.ReferralLeads.AsNoTracking()
        .Where(lead => visible.Any(profile => profile.Id == lead.ReferrerProfileId))
        .OrderByDescending(x => x.FirstSeenAt).Take(500).ToListAsync(cancellationToken);
      var ids = rows.Select(x => x.ReferrerProfileId).Concat(rows.Where(x => x.StudentProfileId != null).Select(x => x.StudentProfileId!.Value)).Distinct().ToList();
      var names = await _context.StudentProfiles.AsNoTracking().Where(x => ids.Contains(x.Id)).ToDictionaryAsync(x => x.Id, cancellationToken);
      return Ok(rows.Select(x => new ReferralLeadDTO
      {
        Id = x.Id,
        ReferrerProfileId = x.ReferrerProfileId,
        ReferrerName = names.TryGetValue(x.ReferrerProfileId, out var referrer) ? StudentProfilesController.DisplayName(referrer) : null,
        ContactName = x.ContactName,
        Phone = x.Phone,
        FirstSeenAt = DateTime.SpecifyKind(x.FirstSeenAt, DateTimeKind.Utc),
        StudentProfileId = x.StudentProfileId,
        StudentName = x.StudentProfileId is Guid id && names.TryGetValue(id, out var friend) ? StudentProfilesController.DisplayName(friend) : null,
      }).ToList());
    }

    /// <summary>Links a lead to a student record by hand, when the friend never signed in through the mini program.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("leads/{id:guid}/link")]
    public async Task<ActionResult<ReferralClaimResultDTO>> Link(Guid id, [FromBody] ReferralLinkRequestDTO request, CancellationToken cancellationToken)
    {
      var visible = await VisibleProfilesAsync();
      var lead = await _context.ReferralLeads.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (lead == null || !await visible.AnyAsync(x => x.Id == lead.ReferrerProfileId, cancellationToken)) return NotFound();
      if (lead.StudentProfileId != null) return BadRequest("这位朋友已经关联了学生档案。");
      var friend = await visible.FirstOrDefaultAsync(x => x.Id == request.StudentProfileId, cancellationToken);
      if (friend == null) return BadRequest("找不到这个学生档案，或者你没有权限查看。");
      var before = friend.ReferrerProfileId;
      var applied = await ReferralAttribution.LinkAsync(_context, lead, friend, User.FindFirstValue(ClaimTypes.Name) ?? "员工", cancellationToken);
      if (applied)
      {
        new ChangeLog(_context, User).Field("StudentProfile", friend.Id.ToString(), null, "推荐人（扫码关联）", before?.ToString(), lead.ReferrerProfileId.ToString());
      }
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new ReferralClaimResultDTO
      {
        Linked = applied,
        Message = applied ? null : "已关联，但推荐人没有改：这位学生已有推荐人、扫码前已是我们的学员，或者是推荐人自己。",
      });
    }

    // ----- helpers -----

    private async Task<StudentApplication?> LatestOrderAsync(CancellationToken cancellationToken)
    {
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      if (string.IsNullOrWhiteSpace(userId)) return null;
      return await _context.StudentApplications.Include(x => x.School)
        .Where(x => x.StudentUserId == userId && x.StudentProfileId != null && x.Status != "已取消")
        .OrderByDescending(x => x.StartDate ?? x.CreatedAt).FirstOrDefaultAsync(cancellationToken);
    }

    /// <summary>The poster says 已被录取, so it is offered once the contract is signed.</summary>
    private static bool IsAdmitted(StudentApplication order) => order.ContractSignedAt != null && order.Status != "已取消";

    /// <summary>The student-facing consultant card name of the referrer's latest order (Jenny, Lemon, Perrin, Iris, Lisa).</summary>
    private async Task<string?> ConsultantOfAsync(Guid profileId, CancellationToken cancellationToken) =>
      await _context.StudentApplications.AsNoTracking()
        .Where(x => x.StudentProfileId == profileId && x.ConsultantName != null && x.ConsultantName != "")
        .OrderByDescending(x => x.CreatedAt).Select(x => x.ConsultantName).FirstOrDefaultAsync(cancellationToken);

    private Task<IQueryable<StudentProfile>> VisibleProfilesAsync()
    {
      IQueryable<StudentProfile> query = _context.StudentProfiles;
      if (User.IsInRole("Admin") || User.IsInRole("Manager")) return Task.FromResult(query);
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
      return Task.FromResult(query.Where(StudentOwnership.ProfileVisibleTo(_context.StudentApplications, _context.OnlineOrders, userId)));
    }
  }

  public class ReferralScanRequestDTO
  {
    /// <summary>wx.login code; without it the page still shows the consultant but records nothing.</summary>
    [MaxLength(128)]
    public string? Code { get; set; }

    [Required, MaxLength(16)]
    public string ReferralCode { get; set; } = "";

    [MaxLength(100)]
    public string? ContactName { get; set; }

    [MaxLength(32), RegularExpression(@"^[0-9+\-\s]{7,32}$", ErrorMessage = "手机号格式不对。")]
    public string? Phone { get; set; }
  }

  public class ReferralScanResultDTO
  {
    public string ReferrerName { get; set; } = "";
    public string? ConsultantName { get; set; }
    public bool Recorded { get; set; }
    public bool ContactLeft { get; set; }
  }

  public class MyReferralDTO
  {
    public string? ReferralCode { get; set; }
    public bool CanShare { get; set; }
    public string? SchoolName { get; set; }
    public string? SchoolPhotoUrl { get; set; }
    public DateTime? StartDate { get; set; }
    public bool CodeImageAvailable { get; set; }
  }

  public class ReferralClaimRequestDTO
  {
    [Required, MaxLength(128)]
    public string Code { get; set; } = "";
  }

  public class ReferralClaimResultDTO
  {
    public bool Linked { get; set; }
    public string? Message { get; set; }
  }

  public class ReferralLinkRequestDTO
  {
    public Guid StudentProfileId { get; set; }
  }

  public class ReferralLeadDTO
  {
    public Guid Id { get; set; }
    public Guid ReferrerProfileId { get; set; }
    public string? ReferrerName { get; set; }
    public string? ContactName { get; set; }
    public string? Phone { get; set; }
    public DateTime FirstSeenAt { get; set; }
    public Guid? StudentProfileId { get; set; }
    public string? StudentName { get; set; }
  }
}

using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Notifications;
using XiaoJuanSchoolPayment.Server.Services.Security;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Registration service (user decisions 2026-12-02, docs/agents/student-portal.md):
  /// - the student's own link (学生专属链接): no account, shows the published order, the school files, travel details, and lets the
  ///   student upload documents, confirm the booking, report a problem and say they arrived;
  /// - the order's 学生服务 panel for employees: red-flag checks (OrderChecks), the link, travel details (SIM card, flight, entry QR
  ///   code, pickup, arrival), follow-up calls, feedback and the school application text;
  /// - the arrival list and the service to-dos for 我的待办.
  /// Travel details and follow-ups are saved directly, outside the draft review, because they are facts, not offers.
  /// </summary>
  public partial class StudentApplicationsController
  {
    private static readonly HashSet<string> FeedbackCategories = new(StringComparer.Ordinal) { "住宿", "课程", "生活", "身体", "其他" };
    private static readonly HashSet<string> IdentityDocumentTypes = new(StringComparer.Ordinal) { "护照首页", "证件照", "签证材料", "签证文件" };
    private static readonly (string Key, string Label, int FromStart, bool FromEnd)[] FollowUpPlan =
    [
      // day2 is due on the first Monday of the course (user request 2026-12-03); the key stays so earlier marks still count.
      ("day2", "开学第一个周一：问候学生，问问第一天上课和住宿", 0, false),
      ("week2", "到校第 2 周回访", 14, false),
      ("renew", "结课前 2 周：问续课，发续课报价", -14, true),
      ("home", "结课前 2 天：确认回程航班和送机，祝一路平安", -2, true),
      ("after", "结课后：请学生评价，邀请发小红书（发布满 1 个月送 3 节一对一线上课），发推荐码", 1, true),
    ];
    /// <summary>
    /// Follow-ups stay on 我的待办 until someone marks them (user decision 2026-12-04, "不点不能消失，确保顾问都跟进了"). Only those due
    /// before the list went live (2026-12-03, which then reached 21 days back) are left out, so older orders do not flood it.
    /// </summary>
    private static readonly DateTime FollowUpsFrom = new(2026, 11, 12);
    private static readonly TimeSpan SocialReviewHold = TimeSpan.FromDays(30);
    private static readonly TimeSpan LinkGracePeriod = TimeSpan.FromDays(92);

    // ================= the student's own link (student account only, user decision 2026-12-02) =================

    /// <summary>
    /// Before login: only the masked order email, so the student knows which email to register or log in with. Everything else
    /// needs a Student account whose email is the order's (or that the order is already linked to), so a forwarded link shows nothing.
    /// </summary>
    [AllowAnonymous]
    [HttpGet("link/{token}/hint")]
    public async Task<ActionResult<StudentLinkHintDTO>> LinkHint(string token, CancellationToken cancellationToken)
    {
      var (link, application) = await FindLinkAsync(token, cancellationToken);
      if (link == null || application == null) return NotFound("链接已失效，请联系你的顾问重新发送。");
      var email = application.StudentUser?.Email ?? application.StudentEmail;
      var accountExists = application.StudentUserId != null ||
        (email != null && await _userManager.FindByEmailAsync(email) != null);
      return Ok(new StudentLinkHintDTO { EmailHint = MaskEmail(email), AccountExists = accountExists });
    }

    [Authorize(Roles = "Student")]
    [HttpGet("link/{token}")]
    public async Task<ActionResult<StudentLinkViewDTO>> LinkView(string token, CancellationToken cancellationToken)
    {
      var (link, application, denied) = await FindMyLinkAsync(token, cancellationToken);
      if (denied != null || link == null || application == null) return (ActionResult?)denied ?? NotFound();
      link.LastOpenedAt = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);

      var view = StudentView(application);
      if (view != null)
      {
        view = ForStudent(view);
        foreach (var document in view.Documents) document.DownloadUrl = $"student-applications/link/{token}/documents/{document.Id}";
        foreach (var payment in view.Payments) payment.DownloadUrl = "";
        foreach (var submission in view.Submissions) submission.DownloadUrl = "";
        view.StudentPhone = MaskPhone(view.StudentPhone);
        view.StudentEmail = MaskEmail(view.StudentEmail);
      }
      var files = await _library.FilesForApplicationsAsync([application], false,
        (_, version) => _library.CreateLink(version.Id, 'm', SchoolLibraryService.ViewLinkLifetime, false), cancellationToken);
      var feedback = await _context.StudentFeedbacks.AsNoTracking()
        .Where(x => x.StudentApplicationId == application.Id).OrderByDescending(x => x.CreatedAt).ToListAsync(cancellationToken);
      return Ok(new StudentLinkViewDTO
      {
        Application = view,
        SchoolName = application.School?.Name ?? "",
        SchoolPending = application.SchoolPending,
        Files = files[application.Id],
        BookingText = view == null ? null : BookingText(view),
        Travel = TravelDto(application, $"student-applications/link/{token}/entry-qr"),
        Feedback = feedback.Select(FeedbackDto).ToList(),
      });
    }

    [Authorize(Roles = "Student")]
    [HttpGet("link/{token}/documents/{documentId:guid}")]
    public async Task<IActionResult> LinkDocument(string token, Guid documentId, CancellationToken cancellationToken)
    {
      var (_, application, denied) = await FindMyLinkAsync(token, cancellationToken);
      if (denied != null) return denied;
      var document = application?.Documents.FirstOrDefault(x => x.Id == documentId);
      if (application == null || document == null || !IsDocumentPublishedToStudent(application, document)) return NotFound();
      var path = ResolvePrivateDocumentPath(document.FilePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, document.ContentType, document.OriginalFileName, enableRangeProcessing: true);
    }

    [Authorize(Roles = "Student")]
    [HttpGet("link/{token}/entry-qr")]
    public async Task<IActionResult> LinkEntryQr(string token, CancellationToken cancellationToken)
    {
      var (_, application, denied) = await FindMyLinkAsync(token, cancellationToken);
      if (denied != null) return denied;
      return application == null ? NotFound() : ServeEntryQr(application);
    }

    [Authorize(Roles = "Student")]
    [HttpPost("link/{token}/submissions")]
    [EnableRateLimiting(AbuseRateLimits.StudentUploadPolicy)]
    [RequestSizeLimit(MaxDocumentSizeBytes + 1024 * 1024)]
    public async Task<ActionResult<StudentSubmissionDTO>> LinkUpload(
      string token, [FromForm] StudentSubmissionUploadDTO request, CancellationToken cancellationToken)
    {
      var (_, application, denied) = await FindMyLinkAsync(token, cancellationToken);
      if (denied != null) return denied;
      if (application == null) return NotFound("链接已失效，请联系你的顾问重新发送。");
      var documentType = request.DocumentType?.Trim() ?? "";
      if (!AllowedSubmissionTypes.Contains(documentType)) return BadRequest("请选择资料类型。");
      if (application.Submissions.Count >= MaxSubmissionsPerApplication) return BadRequest("上传的文件已经很多了，请联系顾问处理。");
      if (application.Submissions.Count(x => x.ReviewStatus == PendingSubmissionStatus) >= MaxPendingSubmissions)
      {
        return BadRequest("还有很多文件等待顾问确认，请稍后再上传。");
      }
      var submissionId = Guid.NewGuid();
      var saved = await SaveSubmissionFileAsync(application.Id, submissionId, request.File, request.FileName, cancellationToken);
      if (saved.Error != null) return BadRequest(saved.Error);
      var submission = new StudentSubmission
      {
        Id = submissionId,
        StudentApplicationId = application.Id,
        DocumentType = documentType,
        StudentNote = Limit(TrimToNull(request.Note), 300),
        OriginalFileName = saved.OriginalFileName!,
        StoredFileName = saved.StoredFileName!,
        FilePath = saved.RelativePath!,
        ContentType = saved.ContentType!,
        SizeBytes = request.File.Length,
        ReviewStatus = PendingSubmissionStatus,
        SubmittedAt = DateTime.UtcNow,
      };
      try
      {
        _context.StudentSubmissions.Add(submission);
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        DeletePrivateFile(saved.RelativePath!);
        throw;
      }
      var dto = ToSubmissionDto(submission);
      dto.DownloadUrl = "";
      var view = StudentView(application) ?? WorkingView(application);
      _notifications.SubmissionReceived(view, dto);
      NotifySubmissionReceived(application, submission);
      return Ok(dto);
    }

    [Authorize(Roles = "Student")]
    [HttpPost("link/{token}/feedback")]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    public async Task<ActionResult<StudentFeedbackDTO>> LinkFeedback(string token, [FromBody] StudentFeedbackRequestDTO request, CancellationToken cancellationToken)
    {
      var (_, application, denied) = await FindMyLinkAsync(token, cancellationToken);
      if (denied != null) return denied;
      if (application == null) return NotFound("链接已失效，请联系你的顾问重新发送。");
      var category = request.Category?.Trim() ?? "";
      var message = TrimToNull(request.Message);
      if (!FeedbackCategories.Contains(category)) return BadRequest("请选择问题类型。");
      if (message == null) return BadRequest("请写一下遇到的问题。");
      if (await _context.StudentFeedbacks.CountAsync(x => x.StudentApplicationId == application.Id && x.ResolvedAt == null, cancellationToken) >= 10)
      {
        return BadRequest("还有很多问题等顾问处理，请直接联系你的顾问。");
      }
      var feedback = new StudentFeedback
      {
        Id = Guid.NewGuid(),
        StudentApplicationId = application.Id,
        Category = category,
        Message = Limit(message, 1000)!,
        CreatedAt = DateTime.UtcNow,
      };
      _context.StudentFeedbacks.Add(feedback);
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Send(Recipients.OrderTeam(application.ConsultantUserId, application.AssistantUserId), new Notice(NoticeCategory.Student,
        "student-feedback", $"{NoticeText.Order(application)} 反馈了问题：{category}", feedback.Message,
        AdminLinks.Order(application.Id, "service"), Topics.Feedback(feedback.Id)));
      return Ok(FeedbackDto(feedback));
    }

    [Authorize(Roles = "Student")]
    [HttpPost("link/{token}/arrived")]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    public async Task<IActionResult> LinkArrived(string token, CancellationToken cancellationToken)
    {
      var (_, application, denied) = await FindMyLinkAsync(token, cancellationToken);
      if (denied != null) return denied;
      if (application == null) return NotFound("链接已失效，请联系你的顾问重新发送。");
      var firstTime = application.ArrivedAt == null;
      application.ArrivedAt ??= DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      if (firstTime)
      {
        _notifier.Send(Recipients.OrderTeam(application.ConsultantUserId, application.AssistantUserId), new Notice(NoticeCategory.Student,
          "student-arrived", $"{NoticeText.Order(application)} 自己确认已安全到校", NoticeText.School(application),
          AdminLinks.Order(application.Id, "service")));
      }
      return NoContent();
    }

    // ================= the order's 学生服务 panel (employees) =================

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("{id:guid}/service")]
    public async Task<ActionResult<StudentServiceDTO>> Service(Guid id, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var link = await _context.StudentAccessLinks.AsNoTracking()
        .Where(x => x.StudentApplicationId == id && x.RevokedAt == null && x.ExpiresAt > DateTime.UtcNow)
        .OrderByDescending(x => x.CreatedAt).FirstOrDefaultAsync(cancellationToken);
      var feedback = await _context.StudentFeedbacks.AsNoTracking()
        .Where(x => x.StudentApplicationId == id).OrderByDescending(x => x.CreatedAt).ToListAsync(cancellationToken);
      var returning = application.StudentProfileId is Guid profileId && await _context.StudentApplications.AnyAsync(x =>
        x.StudentProfileId == profileId && x.Id != id && x.Status != "已取消" &&
        (x.StartDate == null || application.StartDate == null || x.StartDate < application.StartDate), cancellationToken);
      var view = StudentView(application);
      var renewal = (await RenewalContextsAsync([application], cancellationToken)).GetValueOrDefault(application.Id);
      var inSchool = application.OrderKind == InSchoolRenewal;
      return Ok(new StudentServiceDTO
      {
        InSchool = inSchool,
        RenewalNote = !inSchool ? null : renewal?.TransferFrom is string from
          ? $"在校续费，从 {from} 转过来：不用手机卡和入境二维码；请填好学生怎么到新学校（航班或接送说明），到了点“确认学生已到校”。"
          : "在校续费：学生已经在学校，不用手机卡、入境二维码和航班。",
        Checks = OrderChecks.For(application, returning),
        CheckedAt = application.CheckedAt,
        CheckedByName = application.CheckedByName,
        CheckedFlags = (application.CheckedFlags ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries).ToList(),
        LinkActive = link != null,
        LinkCreatedAt = link?.CreatedAt,
        LinkExpiresAt = link?.ExpiresAt,
        LinkLastOpenedAt = link?.LastOpenedAt,
        Published = view != null,
        Travel = TravelDto(application, $"student-applications/{id}/service/entry-qr"),
        FollowUps = FollowUps(application, DateTime.UtcNow.AddHours(8).Date, includeAll: true, renewal),
        Feedback = feedback.Select(FeedbackDto).ToList(),
        SchoolForm = SchoolFormText(application),
        SocialReview = SocialReviewDto(application),
        WeChat = WeChatBindDto(application),
      });
    }

    /// <summary>Creates the student's link (an older one stops working) and returns its token once.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/service/link")]
    public async Task<ActionResult<StudentLinkCreatedDTO>> CreateLink(Guid id, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      if (application.Status == "已取消") return BadRequest("已取消的订单不能发学生链接。");
      if (application.StudentUserId == null && string.IsNullOrWhiteSpace(application.StudentEmail))
      {
        return BadRequest("请先在订单里填学生邮箱：学生要用这个邮箱注册或登录才能打开链接。");
      }
      var now = DateTime.UtcNow;
      foreach (var old in await _context.StudentAccessLinks.Where(x => x.StudentApplicationId == id && x.RevokedAt == null).ToListAsync(cancellationToken))
      {
        old.RevokedAt = now;
      }
      var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(24)).Replace('+', '-').Replace('/', '_').TrimEnd('=');
      // User decision 2026-12-02: the link works until three months after the course ends (one year when no end date is known).
      var expires = application.EndDate is DateTime end && end > now ? end.Date.Add(LinkGracePeriod) : now.AddYears(1);
      _context.StudentAccessLinks.Add(new StudentAccessLink
      {
        Id = Guid.NewGuid(),
        StudentApplicationId = id,
        TokenHash = HashToken(token),
        CreatedAt = now,
        CreatedByName = Limit(CurrentUserName(), 256),
        ExpiresAt = expires,
      });
      // No account yet: a single-use Student invitation code goes into the link, so registering needs no other code.
      string? invitationCode = null;
      var hasAccount = application.StudentUserId != null ||
        (application.StudentEmail != null && await _userManager.FindByEmailAsync(application.StudentEmail.Trim()) != null);
      if (!hasAccount)
      {
        invitationCode = InvitationCodesController.CreateReadableCode("Student");
        _context.InvitationCodes.Add(new InvitationCode
        {
          Id = Guid.NewGuid(),
          CodeHash = InvitationCodesController.HashCode(invitationCode),
          CodePrefix = invitationCode[..Math.Min(12, invitationCode.Length)],
          Role = "Student",
          CreatedByUserId = await GetCurrentUserIdAsync() ?? "",
          CreatedAt = now,
          ExpiresAt = now.AddDays(30),
        });
      }
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new StudentLinkCreatedDTO { Token = token, ExpiresAt = expires, InvitationCode = invitationCode });
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpDelete("{id:guid}/service/link")]
    public async Task<IActionResult> RevokeLink(Guid id, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      foreach (var link in await _context.StudentAccessLinks.Where(x => x.StudentApplicationId == id && x.RevokedAt == null).ToListAsync(cancellationToken))
      {
        link.RevokedAt = DateTime.UtcNow;
      }
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    /// <summary>The consultant accepts the red flags shown (pinyin of a 多音字 surname, for example) as checked and correct.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/service/checked")]
    public async Task<IActionResult> MarkChecked(Guid id, [FromBody] StudentCheckedDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var flags = (request.Flags ?? []).Select(x => x.Trim()).Where(x => x.Length is > 0 and <= 40).Distinct().Take(30).ToList();
      application.CheckedFlags = Limit(string.Join(',', flags), 1000);
      application.CheckedAt = DateTime.UtcNow;
      application.CheckedByName = Limit(CurrentUserName(), 256);
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPut("{id:guid}/service/travel")]
    public async Task<IActionResult> SaveTravel(Guid id, [FromBody] StudentTravelDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      application.SimCarrier = Limit(TrimToNull(request.SimCarrier), 50);
      application.SimTrackingNumber = Limit(TrimToNull(request.SimTrackingNumber), 60);
      application.SimShippedAt = request.SimShippedAt?.Date ?? (application.SimTrackingNumber != null ? application.SimShippedAt ?? DateTime.UtcNow.Date : null);
      application.ArrivalFlight = Limit(TrimToNull(request.ArrivalFlight)?.ToUpperInvariant(), 30);
      application.ArrivalAt = request.ArrivalAt;
      application.DepartureAt = request.DepartureAt;
      application.HasReturnTicket = request.HasReturnTicket;
      application.PickupNote = Limit(TrimToNull(request.PickupNote), 1000);
      application.ArrivedAt = request.Arrived ? application.ArrivedAt ?? DateTime.UtcNow : null;
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/service/entry-qr")]
    [RequestSizeLimit(MaxDocumentSizeBytes + 1024 * 1024)]
    public async Task<IActionResult> UploadEntryQr(Guid id, [FromForm] StudentEntryQrUploadDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var saved = await SaveSubmissionFileAsync(id, Guid.NewGuid(), request.File, "entry-qr" + Path.GetExtension(request.File.FileName), cancellationToken);
      if (saved.Error != null) return BadRequest(saved.Error);
      if (application.EntryQrPath != null) DeletePrivateFile(application.EntryQrPath);
      application.EntryQrPath = saved.RelativePath;
      application.EntryQrUploadedAt = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("{id:guid}/service/entry-qr")]
    public async Task<IActionResult> EntryQr(Guid id, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      return ServeEntryQr(application);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/service/follow-ups/{key}")]
    public async Task<IActionResult> MarkFollowUp(Guid id, string key, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      if (FollowUpPlan.All(x => x.Key != key) && !IsBirthdayKey(key)) return BadRequest("没有这个回访节点。");
      var done = ReadFollowUps(application);
      done[key] = $"{DateTime.UtcNow.AddHours(8):yyyy-MM-dd} {CurrentUserName()}";
      application.FollowUpsJson = JsonSerializer.Serialize(done);
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    /// <summary>撤销 a follow-up mark made by mistake (user request 2026-12-04): the follow-up is open again and back on 我的待办.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpDelete("{id:guid}/service/follow-ups/{key}")]
    public async Task<IActionResult> UnmarkFollowUp(Guid id, string key, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      if (FollowUpPlan.All(x => x.Key != key) && !IsBirthdayKey(key)) return BadRequest("没有这个回访节点。");
      var done = ReadFollowUps(application);
      if (done.Remove(key))
      {
        application.FollowUpsJson = done.Count > 0 ? JsonSerializer.Serialize(done) : null;
        await _context.SaveChangesAsync(cancellationToken);
      }
      return NoContent();
    }

    /// <summary>确认已到校 in one click (from 我的待办 or the panel), without sending the whole travel form.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/service/arrived")]
    public async Task<IActionResult> MarkArrived(Guid id, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      application.ArrivedAt ??= DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    /// <summary>The student posted a 小红书 review: its link is kept and checked again a month later (user request 2026-12-03).</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPut("{id:guid}/service/social-review")]
    public async Task<ActionResult<StudentSocialReviewDTO>> SaveSocialReview(Guid id, [FromBody] StudentSocialReviewRequestDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var link = ReviewLink(request.Link);
      if (link == null) return BadRequest("请粘贴学生发的小红书链接（http 开头），或整段分享文字。");
      if (application.SocialReviewLink != link)
      {
        application.SocialReviewLink = link;
        application.SocialReviewPostedAt ??= DateTime.UtcNow.AddHours(8).Date;
        application.SocialReviewCheckedAt = null;
        application.SocialReviewRewarded = null;
        application.SocialReviewCheckedBy = null;
      }
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(SocialReviewDto(application));
    }

    /// <summary>A month after posting: the post is still there (3 lessons given) or it was taken down (no lessons).</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/service/social-review/check")]
    public async Task<ActionResult<StudentSocialReviewDTO>> CheckSocialReview(Guid id, [FromBody] StudentSocialReviewCheckDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      if (application.SocialReviewPostedAt is not DateTime posted) return BadRequest("还没有登记小红书链接。");
      if (request.Rewarded && posted.Add(SocialReviewHold) > DateTime.UtcNow.AddHours(8).Date) return BadRequest($"发布满 1 个月（{posted.Add(SocialReviewHold):MM-dd}）后再确认送课。");
      application.SocialReviewCheckedAt = DateTime.UtcNow;
      application.SocialReviewRewarded = request.Rewarded;
      application.SocialReviewCheckedBy = CurrentUserName();
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(SocialReviewDto(application));
    }

    /// <summary>
    /// A new one-time code for 微信一键登录 (user request 2026-12-03): the student scans the 小程序码 or types the code in the mini
    /// program, taps once, and the order is bound to their WeChat. The old code stops working. Valid 30 days.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/service/wechat-code")]
    public async Task<ActionResult<StudentWeChatBindDTO>> CreateWeChatCode(Guid id, [FromServices] XiaoJuanSchoolPayment.Server.Services.WeChat.WeChatApiClient weChat, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      if (application.Status == "已取消") return BadRequest("订单已取消。");
      var code = WeChatBindCodes.Create();
      application.WeChatBindCodeHash = WeChatBindCodes.Hash(code);
      application.WeChatBindCodeExpiresAt = DateTime.UtcNow.Add(WeChatBindCodes.Lifetime);
      await _context.SaveChangesAsync(cancellationToken);
      var dto = WeChatBindDto(application);
      dto.Code = code;
      var image = await weChat.GetMiniProgramCodeAsync($"b={code}", WeChatBindCodes.LoginPage, cancellationToken);
      if (image != null) dto.QrImage = "data:image/png;base64," + Convert.ToBase64String(image);
      return Ok(dto);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/service/feedback/{feedbackId:guid}/resolve")]
    public async Task<IActionResult> ResolveFeedback(Guid id, Guid feedbackId, [FromBody] StudentFeedbackResolveDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var feedback = await _context.StudentFeedbacks.FirstOrDefaultAsync(x => x.Id == feedbackId && x.StudentApplicationId == id, cancellationToken);
      if (feedback == null) return NotFound();
      var resolution = TrimToNull(request.Resolution);
      if (resolution == null) return BadRequest("请写一下怎么处理的。");
      feedback.Resolution = Limit(resolution, 1000);
      feedback.ResolvedAt = DateTime.UtcNow;
      feedback.ResolvedByName = Limit(CurrentUserName(), 256);
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.Feedback(feedback.Id), User);
      return NoContent();
    }

    /// <summary>
    /// Deletes the order's identity files (passport page, photo, visa) once the course ended more than 12 months ago (user decision
    /// 2026-12-02). 管理 and the owner press it from 我的待办; the files are gone for good.
    /// </summary>
    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("{id:guid}/service/purge-identity-files")]
    public async Task<ActionResult<int>> PurgeIdentityFiles(Guid id, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().Include(x => x.Submissions).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (application.EndDate is not DateTime end || end.AddMonths(12) > DateTime.UtcNow.Date) return BadRequest("结课满 12 个月以后才能删除证件文件。");
      var count = 0;
      foreach (var submission in application.Submissions.Where(x => IdentityDocumentTypes.Contains(x.DocumentType)).ToList())
      {
        DeletePrivateFile(submission.FilePath);
        _context.StudentSubmissions.Remove(submission);
        count++;
      }
      foreach (var document in application.Documents.Where(x => IdentityDocumentTypes.Contains(x.DocumentType)).ToList())
      {
        DeletePrivateFile(document.FilePath);
        _context.StudentApplicationDocuments.Remove(document);
        count++;
      }
      if (application.EntryQrPath != null)
      {
        DeletePrivateFile(application.EntryQrPath);
        application.EntryQrPath = null;
        count++;
      }
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(count);
    }

    /// <summary>
    /// Reads the order's latest passport-page image with Tencent OCR (batch 5), fills the student record's empty passport fields and
    /// lists every difference from what is already there. Nothing filled is overwritten; the consultant decides.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/service/passport-ocr")]
    [EnableRateLimiting(AbuseRateLimits.AuthPolicy)]
    public async Task<ActionResult<PassportOcrResultDTO>> ReadPassport(Guid id, CancellationToken cancellationToken)
    {
      if (!PassportOcr.IsConfigured(_configuration)) return BadRequest("护照自动识别还没有开通：需要在腾讯云开通文字识别，并把密钥配置到服务器。");
      var application = await BaseQuery().Include(x => x.Submissions).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var path = application.Documents
        .Where(x => x.DocumentType == "护照首页" && !x.IsPendingDeletion && x.ContentType.StartsWith("image/"))
        .Select(x => (x.UploadedAt, x.FilePath))
        .Concat(application.Submissions
          .Where(x => x.DocumentType == "护照首页" && x.ReviewStatus != "Returned" && x.ContentType.StartsWith("image/"))
          .Select(x => (UploadedAt: x.SubmittedAt, x.FilePath)))
        .OrderByDescending(x => x.UploadedAt).Select(x => x.FilePath).FirstOrDefault();
      if (path == null) return BadRequest("这张订单还没有护照首页的照片（PDF 不能识别）。");
      var full = ResolvePrivateDocumentPath(path);
      if (!System.IO.File.Exists(full)) return BadRequest("护照照片文件不见了，请重新上传。");
      var bytes = await System.IO.File.ReadAllBytesAsync(full, cancellationToken);
      if (bytes.Length > 6 * 1024 * 1024) return BadRequest("照片太大（超过 6 MB），请压缩后重新上传。");
      PassportReading reading;
      try { reading = await PassportOcr.ReadAsync(_configuration, bytes, cancellationToken); }
      catch (Exception exception) when (exception is HttpRequestException or TaskCanceledException or System.Text.Json.JsonException)
      {
        return StatusCode(StatusCodes.Status502BadGateway, "护照识别服务暂时连不上，请稍后再试。");
      }
      var result = new PassportOcrResultDTO
      {
        PassportName = $"{reading.Surname} {reading.GivenNames}".Trim(),
        PassportNumber = reading.PassportNumber,
        BirthDate = reading.BirthDate,
        Expiry = reading.Expiry,
        Gender = reading.Gender,
        MrzValid = reading.MrzValid,
        Warning = reading.Error,
      };
      var profile = application.StudentProfile;
      if (profile == null || reading.PassportNumber == null) return Ok(result);
      void Compare(string label, string? current, string? read, Action fill)
      {
        if (string.IsNullOrWhiteSpace(read)) return;
        if (string.IsNullOrWhiteSpace(current)) { fill(); result.Filled.Add(label); }
        else if (!string.Equals(current.Replace(" ", ""), read.Replace(" ", ""), StringComparison.OrdinalIgnoreCase)) result.Differences.Add($"{label}：档案 {current}，护照 {read}");
      }
      // Only a reading whose check digits are right fills empty fields; a doubtful one only reports.
      var canFill = reading.MrzValid;
      Compare("护照姓名", profile.PassportName, result.PassportName, () => { });
      Compare("护照号", profile.PassportNumber, reading.PassportNumber, () => { if (canFill) profile.PassportNumber = reading.PassportNumber; });
      Compare("出生日期", profile.BirthDate?.ToString("yyyy-MM-dd"), reading.BirthDate?.ToString("yyyy-MM-dd"), () => { if (canFill) profile.BirthDate = reading.BirthDate; });
      Compare("护照有效期", profile.PassportExpiry?.ToString("yyyy-MM-dd"), reading.Expiry?.ToString("yyyy-MM-dd"), () => { if (canFill) profile.PassportExpiry = reading.Expiry; });
      Compare("性别", profile.Gender, reading.Gender, () => { if (canFill) profile.Gender = reading.Gender; });
      if (!canFill) result.Filled.Clear();
      else await _context.SaveChangesAsync(cancellationToken);
      return Ok(result);
    }

    // ================= arrivals and service to-dos =================

    /// <summary>Students arriving between two dates, grouped by school on the page, to send each school one pickup list.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("arrivals")]
    public async Task<ActionResult<IList<StudentArrivalDTO>>> Arrivals([FromQuery] DateTime from, [FromQuery] DateTime to, CancellationToken cancellationToken)
    {
      if (to < from || (to - from).TotalDays > 62) return BadRequest("请选择两个月以内的日期。");
      var query = _context.StudentApplications.AsNoTracking().Include(x => x.School).Include(x => x.StudentProfile)
        .Where(x => x.Status != "已取消" && x.StartDate >= from.Date && x.StartDate <= to.Date);
      query = await VisibleToMeAsync(query);
      var list = await query.OrderBy(x => x.StartDate).ToListAsync(cancellationToken);
      // 在校续费 at the same school is no arrival; one moving to another school or campus is, marked 转校 (user decision 2026-12-04).
      var renewals = await RenewalContextsAsync(list, cancellationToken);
      list = list.Where(x => x.OrderKind != InSchoolRenewal || renewals.GetValueOrDefault(x.Id)?.SameSchool != true).ToList();
      return Ok(list.Select(x => new StudentArrivalDTO
      {
        TransferFrom = x.OrderKind == InSchoolRenewal ? renewals.GetValueOrDefault(x.Id)?.TransferFrom : null,
        ApplicationId = x.Id,
        OrderNumber = x.OrderNumber,
        SchoolName = x.School?.Name ?? "",
        Campus = x.Campus,
        StudentName = $"{x.StudentFirstName} {x.StudentLastName}".Trim(),
        PassportName = x.StudentProfile?.PassportName ?? x.StudentLastName,
        Gender = x.StudentProfile?.Gender,
        People = 1 + DeserializeDetails<StudentApplicationMemberDTO>(x.MembersJson).Count,
        CourseName = x.CourseName,
        AccommodationName = x.AccommodationName,
        StayAddress = x.NoAccommodation ? x.StayAddress : null,
        StartDate = x.StartDate,
        EndDate = x.EndDate,
        ArrivalFlight = x.ArrivalFlight,
        ArrivalAt = x.ArrivalAt,
        PickupNote = x.PickupNote,
        ConsultantName = x.ConsultantName,
      }).ToList());
    }

    /// <summary>Service to-dos for 我的待办 (user decisions 2026-12-02), for the orders this employee can see.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("service/todo")]
    public async Task<ActionResult<IList<StudentServiceTodoDTO>>> ServiceTodo(CancellationToken cancellationToken)
    {
      var today = DateTime.UtcNow.AddHours(8).Date;
      var query = _context.StudentApplications.AsNoTracking().Include(x => x.StudentProfile)
        .Where(x => x.Status != "已取消" && (x.Status == "保留" || x.StartDate == null ||
          x.StartDate >= today ||
          (x.StartDate <= today.AddDays(30) && (x.EndDate == null || x.EndDate >= today.AddMonths(-13)))));
      query = await VisibleToMeAsync(query);
      var orders = await query.ToListAsync(cancellationToken);
      var ids = orders.Select(x => x.Id).ToList();
      var openFeedback = await _context.StudentFeedbacks.AsNoTracking()
        .Where(x => ids.Contains(x.StudentApplicationId) && x.ResolvedAt == null).ToListAsync(cancellationToken);
      var identityIds = SeesAllStudents()
        ? await _context.StudentSubmissions.AsNoTracking().Where(x => ids.Contains(x.StudentApplicationId) && IdentityDocumentTypes.Contains(x.DocumentType))
            .Select(x => x.StudentApplicationId)
            .Union(_context.StudentApplicationDocuments.AsNoTracking().Where(x => ids.Contains(x.StudentApplicationId) && IdentityDocumentTypes.Contains(x.DocumentType)).Select(x => x.StudentApplicationId))
            .ToListAsync(cancellationToken)
        : [];
      var renewals = await RenewalContextsAsync(orders, cancellationToken);
      var result = new List<StudentServiceTodoDTO>();
      void Add(StudentApplication a, string kind, string text, DateTime? due, string? action = null, string? link = null, string? key = null) => result.Add(new StudentServiceTodoDTO
      {
        ApplicationId = a.Id,
        OrderNumber = a.OrderNumber,
        StudentName = $"{a.StudentFirstName} {a.StudentLastName}".Trim(),
        Kind = kind,
        Text = text,
        Due = due,
        Action = action,
        Link = link,
        Key = key,
      });
      foreach (var a in orders)
      {
        if (a.SchoolPending && a.LastUpdated.Date <= today.AddDays(-14)) Add(a, "学校待定", "定金已交、学校待定，两周没有更新，请跟进学生", a.HoldUntil);
        if (a.StartDate is not DateTime start) continue;
        var days = (start.Date - today).TotalDays;
        // Once someone confirmed the student is at school, the travel reminders (手机卡, 入境二维码, 航班, 回程机票) are over.
        if (a.ArrivedAt != null) days = -1;
        var renewal = renewals.GetValueOrDefault(a.Id);
        if (a.OrderKind == InSchoolRenewal)
        {
          // 在校续费 (user decision 2026-12-04): the student is already in the country, so no 手机卡, 入境二维码, 航班 or 回程机票;
          // moving to another school or campus needs the transfer arranged and the arrival there confirmed.
          if (renewal?.TransferFrom is string from)
          {
            if (days is >= 0 and <= 7 && a.ArrivalFlight == null && string.IsNullOrWhiteSpace(a.PickupNote))
            {
              Add(a, "转校", $"从 {from} 转过来：确认学生怎么到新学校（学校接送、航班或自己去），填在出行信息里", start);
            }
            if (a.ArrivedAt == null && days is <= -1 and >= -7) Add(a, "到校确认", "转校开学已过，还没有确认学生到新学校", start, "arrived");
          }
        }
        else
        {
          if (days is >= 0 and <= 7 && a.SimTrackingNumber == null) Add(a, "手机卡", "7 天内到校，还没有填手机卡快递单号", start);
          var arrival = (a.ArrivalAt ?? start).Date;
          if (a.ArrivedAt == null && (arrival - today).TotalDays is >= 0 and <= 3 && a.EntryQrPath == null) Add(a, "入境二维码", "到达前 3 天内，请填好 eTravel 并上传入境二维码", arrival);
          if (days is >= 0 and <= 14 && a.ArrivalFlight == null) Add(a, "航班", "14 天内到校，还没有航班信息", start);
          if (days is >= 0 and <= 14 && a.ArrivalFlight != null && !a.HasReturnTicket) Add(a, "回程机票", "还没有确认回程或离境机票（菲律宾入境常被要求出示）", start);
          // From take-off until someone confirms the student is at school (user request 2026-12-03): today's flights, then 到校确认.
          var travelDay = (a.DepartureAt ?? a.ArrivalAt)?.Date;
          if (a.ArrivedAt == null && travelDay == today) Add(a, "今天出发", TravelLine(a), today, "arrived");
          else if (a.ArrivedAt == null && travelDay < today && days >= -7) Add(a, "到校确认", $"{travelDay:M月d日}已出发，还没有确认安全到校", travelDay, "arrived");
          else if (a.ArrivedAt == null && days is <= -1 and >= -7) Add(a, "到校确认", "开学已过，还没有确认学生安全到校", start, "arrived");
        }
        foreach (var followUp in FollowUps(a, today, includeAll: false, renewal))
        {
          if (followUp.Key.StartsWith("birthday-", StringComparison.Ordinal)) Add(a, "生日", followUp.Label, followUp.Due, "follow-up", key: followUp.Key);
          else if (followUp.Key == "review-check") Add(a, "小红书", followUp.Label, followUp.Due, "review", a.SocialReviewLink);
          else Add(a, "回访", followUp.Label, followUp.Due, "follow-up", key: followUp.Key);
        }
        if (days >= 0 && a.StudentProfile?.PassportExpiry is DateTime expiry && expiry.Date < start.Date.AddYears(1))
        {
          Add(a, "护照有效期", expiry.Date < start.Date.AddMonths(6)
            ? $"护照 {expiry:yyyy-MM-dd} 到期，入学时不到 6 个月，请尽快让学生换护照"
            : $"护照 {expiry:yyyy-MM-dd} 到期，入学时不到 1 年，请提醒学生留意", start);
        }
        if (a.EndDate is DateTime end && end.AddMonths(12) <= today && identityIds.Contains(a.Id)) Add(a, "删除证件", "结课满 12 个月，请删除护照等证件文件", end.AddMonths(12));
      }
      foreach (var feedback in openFeedback)
      {
        var a = orders.First(x => x.Id == feedback.StudentApplicationId);
        Add(a, "学生反馈", $"{feedback.Category}：{feedback.Message}", feedback.CreatedAt.Date);
      }
      return Ok(result.OrderBy(x => x.Due ?? DateTime.MaxValue).ToList());
    }

    // ================= helpers =================

    private async Task<IQueryable<StudentApplication>> VisibleToMeAsync(IQueryable<StudentApplication> query)
    {
      if (SeesAllStudents()) return query;
      var userId = await GetCurrentUserIdAsync() ?? "";
      return query.Where(StudentOwnership.VisibleTo(userId));
    }

    private async Task<(StudentAccessLink? Link, StudentApplication? Application)> FindLinkAsync(string token, CancellationToken cancellationToken)
    {
      if (string.IsNullOrWhiteSpace(token) || token.Length > 64) return (null, null);
      var hash = HashToken(token);
      var link = await _context.StudentAccessLinks.FirstOrDefaultAsync(x => x.TokenHash == hash, cancellationToken);
      if (link == null || link.RevokedAt != null || link.ExpiresAt <= DateTime.UtcNow) return (null, null);
      var application = await BaseQuery().Include(x => x.Submissions).FirstOrDefaultAsync(x => x.Id == link.StudentApplicationId, cancellationToken);
      if (application == null || application.Status == "已取消") return (null, null);
      return (link, application);
    }

    /// <summary>
    /// The link for the logged-in student: the order's own account, or a Student account with the order's email (then linked
    /// to the order, as registration does). Anyone else is refused, so a forwarded link shows nothing (user decision 2026-12-02).
    /// </summary>
    private async Task<(StudentAccessLink? Link, StudentApplication? Application, ObjectResult? Denied)> FindMyLinkAsync(
      string token, CancellationToken cancellationToken)
    {
      var (link, application) = await FindLinkAsync(token, cancellationToken);
      if (link == null || application == null) return (null, null, NotFound("链接已失效，请联系你的顾问重新发送。"));
      var userId = await GetCurrentUserIdAsync();
      if (string.IsNullOrWhiteSpace(userId)) return (null, null, StatusCode(401, "请先登录。"));
      if (application.StudentUserId == userId) return (link, application, null);
      if (application.StudentUserId == null && !string.IsNullOrWhiteSpace(application.StudentEmail))
      {
        var user = await _userManager.FindByIdAsync(userId);
        if (user?.Email != null && string.Equals(user.Email.Trim(), application.StudentEmail.Trim(), StringComparison.OrdinalIgnoreCase))
        {
          application.StudentUserId = user.Id;
          application.StudentUser = user;
          await _context.SaveChangesAsync(cancellationToken);
          return (link, application, null);
        }
      }
      var hint = MaskEmail(application.StudentUser?.Email ?? application.StudentEmail);
      return (null, null, StatusCode(403, string.IsNullOrEmpty(hint)
        ? "这个链接属于另一位学生，请联系你的顾问。"
        : $"这个链接属于另一位学生。请用报名时留的邮箱（{hint}）登录，或联系你的顾问。"));
    }

    private static string HashToken(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private IActionResult ServeEntryQr(StudentApplication application)
    {
      if (application.EntryQrPath == null) return NotFound();
      var path = ResolvePrivateDocumentPath(application.EntryQrPath);
      if (!System.IO.File.Exists(path)) return NotFound();
      var type = Path.GetExtension(path).ToLowerInvariant() switch { ".png" => "image/png", ".pdf" => "application/pdf", ".webp" => "image/webp", _ => "image/jpeg" };
      return PhysicalFile(path, type, "入境二维码" + Path.GetExtension(path));
    }

    /// <summary>The booking shown on the link: the published school, course, room, dates and fee items, one line each.</summary>
    private static string BookingText(StudentApplicationDTO view)
    {
      var lines = new List<string> { $"学校：{view.SchoolName}" };
      if (view.CourseName != null) lines.Add($"课程：{view.CourseName}");
      if (view.AccommodationName != null) lines.Add($"住宿：{view.AccommodationName}");
      if (view.StartDate != null) lines.Add($"日期：{view.StartDate:yyyy-MM-dd} 到 {view.EndDate:yyyy-MM-dd}");
      foreach (var fee in view.FeeItems) lines.Add($"{fee.Name}：{fee.Amount.ToString("0.##", CultureInfo.InvariantCulture)} {fee.CurrencyCode}");
      return string.Join('\n', lines);
    }

    private static StudentTravelDTO TravelDto(StudentApplication a, string qrUrl) => new()
    {
      SimCarrier = a.SimCarrier,
      SimTrackingNumber = a.SimTrackingNumber,
      SimShippedAt = a.SimShippedAt,
      ArrivalFlight = a.ArrivalFlight,
      ArrivalAt = a.ArrivalAt,
      DepartureAt = a.DepartureAt,
      HasReturnTicket = a.HasReturnTicket,
      PickupNote = a.PickupNote,
      Arrived = a.ArrivedAt != null,
      ArrivedAt = Utc(a.ArrivedAt),
      EntryQrUrl = a.EntryQrPath == null ? null : qrUrl,
      EntryQrUploadedAt = a.EntryQrUploadedAt,
    };

    private static StudentFeedbackDTO FeedbackDto(StudentFeedback x) => new()
    {
      Id = x.Id,
      Category = x.Category,
      Message = x.Message,
      CreatedAt = x.CreatedAt,
      Resolution = x.Resolution,
      ResolvedAt = x.ResolvedAt,
      ResolvedByName = x.ResolvedByName,
    };

    /// <summary>
    /// Renewal facts for the follow-ups and to-dos of one order (user decision 2026-12-04): the renewal that follows it (its number,
    /// and whether it is 在校续费), and for an 在校续费 itself whether it stays at the same school and campus or moves (TransferFrom).
    /// </summary>
    internal sealed record RenewalContext(string? NextNumber, bool NextInSchool, bool SameSchool, string? TransferFrom);

    private async Task<Dictionary<Guid, RenewalContext>> RenewalContextsAsync(IReadOnlyCollection<StudentApplication> orders, CancellationToken cancellationToken)
    {
      var ids = orders.Select(x => x.Id).ToList();
      var next = await _context.StudentApplications.AsNoTracking()
        .Where(x => x.PreviousApplicationId != null && ids.Contains(x.PreviousApplicationId.Value) && x.Status != "已取消")
        .Select(x => new { Previous = x.PreviousApplicationId!.Value, x.OrderNumber, x.OrderKind, x.StartDate })
        .ToListAsync(cancellationToken);
      var previousIds = orders.Where(x => x.OrderKind == InSchoolRenewal && x.PreviousApplicationId != null).Select(x => x.PreviousApplicationId!.Value).Distinct().ToList();
      var previous = previousIds.Count == 0 ? [] : await _context.StudentApplications.AsNoTracking()
        .Where(x => previousIds.Contains(x.Id))
        .Select(x => new { x.Id, x.SchoolId, x.Campus, SchoolName = x.School != null ? x.School.Name : "" })
        .ToListAsync(cancellationToken);
      var result = new Dictionary<Guid, RenewalContext>();
      foreach (var a in orders)
      {
        var following = next.Where(x => x.Previous == a.Id).OrderBy(x => x.StartDate ?? DateTime.MaxValue).FirstOrDefault();
        var before = a.OrderKind == InSchoolRenewal ? previous.FirstOrDefault(x => x.Id == a.PreviousApplicationId) : null;
        var same = before != null && before.SchoolId == a.SchoolId && string.Equals((before.Campus ?? "").Trim(), (a.Campus ?? "").Trim(), StringComparison.OrdinalIgnoreCase);
        var transfer = before != null && !same ? $"{before.SchoolName}{(string.IsNullOrWhiteSpace(before.Campus) ? "" : " " + before.Campus)}" : null;
        if (following == null && before == null) continue;
        result[a.Id] = new RenewalContext(following?.OrderNumber ?? (following == null ? null : "续费订单"), following?.OrderKind == InSchoolRenewal, same, transfer);
      }
      return result;
    }

    private static Dictionary<string, string> ReadFollowUps(StudentApplication a)
    {
      if (string.IsNullOrWhiteSpace(a.FollowUpsJson)) return new();
      try { return JsonSerializer.Deserialize<Dictionary<string, string>>(a.FollowUpsJson) ?? new(); }
      catch (JsonException) { return new(); }
    }

    /// <summary>
    /// The follow-up calls of an order: all of them for the panel, or only those due and not done for 我的待办, where they stay until
    /// marked (FollowUpsFrom). Besides the fixed plan: the student's birthdays around the stay from 7 days before (user request
    /// 2026-12-03; a missed one stays too) and the 小红书 review check a month after posting.
    /// </summary>
    private static List<StudentFollowUpDTO> FollowUps(StudentApplication a, DateTime today, bool includeAll, RenewalContext? renewal = null)
    {
      var result = new List<StudentFollowUpDTO>();
      if (a.StartDate is not DateTime start || a.Status == "已取消" || a.Status == "保留") return result;
      var done = ReadFollowUps(a);
      foreach (var (key, label, offset, fromEnd) in FollowUpPlan)
      {
        // 在校续费 at the same school (user decision 2026-12-04): the student is not new there, so no first-day or week-2 call.
        if (renewal?.SameSchool == true && key is "day2" or "week2") continue;
        DateTime? anchor = fromEnd ? a.EndDate : start;
        if (anchor is not DateTime baseDate) continue;
        var due = key == "day2" ? FirstMonday(start.Date) : baseDate.Date.AddDays(offset);
        done.TryGetValue(key, out var doneText);
        // A renewal that follows this order answers 问续课; an 在校续费 also moves 回程 and 结课后评价 to the new order.
        if (doneText == null && renewal?.NextNumber is string next && (key == "renew" || (renewal.NextInSchool && key is "home" or "after")))
        {
          doneText = key == "renew" ? $"已续费 {next}" : $"{next} 在校续费，这一项跟着新订单走";
        }
        var isDue = doneText == null && due <= today && due >= FollowUpsFrom;
        if (includeAll || isDue) result.Add(new StudentFollowUpDTO { Key = key, Label = label, Due = due, DoneText = doneText });
      }
      foreach (var (birthday, age) in StayBirthdays(a, today))
      {
        var key = $"birthday-{birthday.Year}";
        var due = birthday.AddDays(-7);
        done.TryGetValue(key, out var doneText);
        var open = doneText == null && due <= today && birthday >= FollowUpsFrom;
        if (open || (includeAll && (doneText != null || birthday >= today)))
        {
          result.Add(new StudentFollowUpDTO { Key = key, Label = $"{birthday:M月d日}生日（满 {age} 岁）：提前准备祝福，看情况送小礼物", Due = due, DoneText = doneText });
        }
      }
      if (a.SocialReviewPostedAt is DateTime posted)
      {
        var due = posted.Date.Add(SocialReviewHold);
        var doneText = a.SocialReviewCheckedAt is DateTime checkedAt
          ? $"{checkedAt.AddHours(8):yyyy-MM-dd} {a.SocialReviewCheckedBy} " + (a.SocialReviewRewarded == true ? "已送 3 节课" : "链接已删除，不送课")
          : null;
        if (includeAll || (doneText == null && due <= today))
        {
          result.Add(new StudentFollowUpDTO { Key = "review-check", Label = "小红书评价发布满 1 个月：打开链接确认还在，就送 3 节一对一线上课", Due = due, DoneText = doneText });
        }
      }
      return result;
    }

    /// <summary>"PR337 20:10 起飞，23:40 到达" from whatever travel details there are.</summary>
    private static string TravelLine(StudentApplication a)
    {
      var parts = new List<string>();
      if (a.ArrivalFlight != null) parts.Add(a.ArrivalFlight);
      if (a.DepartureAt is DateTime departure) parts.Add($"{departure:HH:mm} 起飞");
      if (a.ArrivalAt is DateTime arrival) parts.Add($"{arrival:M月d日 HH:mm} 到达");
      return parts.Count > 0 ? string.Join(" ", parts) : "今天出发";
    }

    /// <summary>The first Monday on or after the start date: the first day of classes.</summary>
    private static DateTime FirstMonday(DateTime day) => day.AddDays(((int)DayOfWeek.Monday - (int)day.DayOfWeek + 7) % 7);

    /// <summary>
    /// The student's birthdays between 60 days before the start and the course end: the past ones of this and last year (a missed
    /// one stays on 我的待办 until marked), then the next one. A 已完成 order gets no new ones.
    /// </summary>
    private static IEnumerable<(DateTime Day, int Age)> StayBirthdays(StudentApplication a, DateTime today)
    {
      if (a.StudentProfile?.BirthDate is not DateTime birth || a.StartDate is not DateTime start) yield break;
      static DateTime In(DateTime birth, int year) =>
        birth.Month == 2 && birth.Day == 29 && !DateTime.IsLeapYear(year) ? new DateTime(year, 2, 28) : new DateTime(year, birth.Month, birth.Day);
      for (var year = today.Year - 1; year <= today.Year + 1; year++)
      {
        var day = In(birth, year);
        if (day < start.Date.AddDays(-60) || (a.EndDate is DateTime end && day > end.Date)) continue;
        if (day >= today && a.Status == "已完成") yield break;
        yield return (day, year - birth.Year);
        if (day >= today) yield break;
      }
    }

    private static bool IsBirthdayKey(string key) =>
      key.Length == 13 && key.StartsWith("birthday-", StringComparison.Ordinal) && int.TryParse(key[9..], out var year) && year is > 2000 and < 2200;

    /// <summary>The link out of whatever the student pasted (小红书 shares a sentence with the link inside).</summary>
    private static string? ReviewLink(string? text)
    {
      var match = System.Text.RegularExpressions.Regex.Match(text ?? "", @"https?://[^\s，。、""'<>]+");
      return match.Success ? Limit(match.Value, 500) : null;
    }

    private static StudentSocialReviewDTO SocialReviewDto(StudentApplication a) => new()
    {
      Link = a.SocialReviewLink,
      PostedAt = a.SocialReviewPostedAt,
      CheckDue = a.SocialReviewPostedAt?.Date.Add(SocialReviewHold),
      CheckedAt = Utc(a.SocialReviewCheckedAt),
      Rewarded = a.SocialReviewRewarded,
      CheckedBy = a.SocialReviewCheckedBy,
    };

    private static StudentWeChatBindDTO WeChatBindDto(StudentApplication a) => new()
    {
      AccountLinked = a.StudentUserId != null,
      WeChatLogin = a.StudentUser?.WeChatLoginOpenId != null,
      CodeActive = a.WeChatBindCodeHash != null && a.WeChatBindCodeExpiresAt > DateTime.UtcNow,
      CodeExpiresAt = a.WeChatBindCodeHash != null ? Utc(a.WeChatBindCodeExpiresAt) : null,
    };

    /// <summary>Times read back from MySQL lose their UTC kind; marked again so browsers in China show them in China time.</summary>
    private static DateTime? Utc(DateTime? value) => value == null ? null : DateTime.SpecifyKind(value.Value, DateTimeKind.Utc);

    /// <summary>The order's details in English, in the order schools usually ask for them, for the consultant to copy to the school.</summary>
    private static string SchoolFormText(StudentApplication a)
    {
      var p = a.StudentProfile;
      var weeks = a.StartDate is DateTime s && a.EndDate is DateTime e ? (int)Math.Round(((e - s).TotalDays + 1) / 7) : (int?)null;
      var lines = new List<string>
      {
        $"Name (passport): {p?.PassportName ?? a.StudentLastName}",
        $"Gender: {(p?.Gender == "男" ? "Male" : p?.Gender == "女" ? "Female" : "")}",
        $"Date of birth: {p?.BirthDate:yyyy-MM-dd}",
        "Nationality: Chinese",
        $"Passport No.: {p?.PassportNumber}   Expiry: {p?.PassportExpiry:yyyy-MM-dd}",
        $"Course: {a.CourseName}" + (weeks != null ? $"   Weeks: {weeks}" : ""),
        a.NoAccommodation
          ? "Accommodation: none, walk-in student" + (a.StayAddress == null ? "" : $" (staying at {a.StayAddress})")
          : $"Accommodation: {a.AccommodationName}",
        $"Arrival: {a.StartDate:yyyy-MM-dd}   Departure: {a.EndDate:yyyy-MM-dd}",
        $"Flight: {a.ArrivalFlight} {a.ArrivalAt:yyyy-MM-dd HH:mm}",
      };
      var members = DeserializeDetails<StudentApplicationMemberDTO>(a.MembersJson);
      if (members.Count > 0) lines.Add("Companions: " + string.Join(", ", members.Select(m => m.Name)));
      lines.Add("Agent: Sida Qihang Education (思达启航)");
      return string.Join('\n', lines);
    }

    private static string? MaskPhone(string? phone)
    {
      if (string.IsNullOrWhiteSpace(phone)) return phone;
      var digits = phone.Trim();
      return digits.Length < 7 ? "****" : digits[..3] + "****" + digits[^4..];
    }

    private static string? MaskEmail(string? email)
    {
      if (string.IsNullOrWhiteSpace(email)) return email;
      var at = email.IndexOf('@');
      return at <= 1 ? "***" + email[Math.Max(at, 0)..] : email[0] + "***" + email[at..];
    }
  }
}

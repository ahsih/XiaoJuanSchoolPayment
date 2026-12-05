using System.Security.Claims;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Interface;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Finance;
using XiaoJuanSchoolPayment.Server.Services.Notifications;
using XiaoJuanSchoolPayment.Server.Services.Security;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  [ApiController]
  [Authorize]
  [Route("student-applications")]
  public partial class StudentApplicationsController : ControllerBase
  {
    private const string DraftReviewStatus = "Draft";
    private const string PendingReviewStatus = "PendingReview";
    private const string PublishedReviewStatus = "Published";
    // 改期／保留／取消 (RecordChange): the change types and the 思达启航 deposit rule's 4 weeks.
    private const string ChangeReschedule = "Reschedule";
    private const string ChangeHold = "Hold";
    private const string ChangeCancel = "Cancel";
    private const int MinDaysBeforeStartForDeposit = 28;
    private const string PendingPaymentStatus = "PendingReview";
    private const string ConfirmedPaymentStatus = "Confirmed";
    private const string ReturnedPaymentStatus = "Returned";
    private const long MaxDocumentSizeBytes = 15 * 1024 * 1024;
    /// <summary>Order statuses (user decision 2026-12-01), in order; 已签合同 is the 合同已签 confirmation (see ApplyContractStatus).</summary>
    private static readonly HashSet<string> AllowedStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
      "已注册", "等待学校审核", "已签合同", "已发入学通知", "签证办理中", "行前准备", "已入学", "已完成", "保留", "已取消",
    };
    /// <summary>Statuses that mean the contract is signed: setting one confirms 合同已签 if it was not confirmed yet.</summary>
    internal static readonly HashSet<string> ContractSignedStatuses = new(StringComparer.Ordinal)
    {
      "已签合同", "已发入学通知", "签证办理中", "行前准备", "已入学", "已完成",
    };
    /// <summary>Names used before 2026-12-01; migration RenameApplicationStatuses renames rows, this maps old published snapshots.</summary>
    /// <summary>
    /// The status as it stands today (user decision 2026-12-03): once the start date has passed the order shows 已入学, once the end
    /// date has passed 已完成, whatever was saved earlier; 保留 and 已取消 stay. Saving the order keeps the status shown.
    /// </summary>
    internal static string EffectiveStatus(string? status, DateTime? start, DateTime? end)
    {
      var current = CurrentStatus(status);
      if (current is "保留" or "已取消" or "已完成") return current;
      var today = DateTime.UtcNow.AddHours(8).Date;
      if (end is DateTime last && last.Date < today) return "已完成";
      if (start is DateTime first && first.Date <= today) return "已入学";
      return current;
    }

    /// <summary>A student who has started (or finished): no more checks, reminders or anomalies (user decision 2026-12-03).</summary>
    internal static bool HasStarted(StudentApplication application) =>
      EffectiveStatus(application.Status, application.StartDate, application.EndDate) is "已入学" or "已完成";

    internal static string CurrentStatus(string? status) => status switch
    {
      "资料准备" => "已注册",
      "已提交学校" => "等待学校审核",
      "已收到录取通知书" => "已发入学通知",
      "保留/延期" => "保留", // 2026-12-01: 改期 is a logged date change, not a status
      null or "" => "已注册",
      _ => status,
    };
    private static readonly HashSet<string> AllowedVisaStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
      "未确认", "无需办理", "未办理", "资料准备", "已递交", "审理中", "待补件", "已获签", "被拒/重新办理",
    };
    private static readonly HashSet<string> AllowedEnrollmentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
      "单人报名", "亲子家庭", "多人同行",
    };
    private static readonly Dictionary<string, string> AllowedDocumentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
      [".pdf"] = "application/pdf",
      [".png"] = "image/png",
      [".jpg"] = "image/jpeg",
      [".jpeg"] = "image/jpeg",
      [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
    private static readonly HashSet<string> AllowedDocumentCategories = new(StringComparer.OrdinalIgnoreCase)
    {
      "学生报价单", "报价单", "学校账单/学生发票", "账单", "付款凭证", "入学通知书",
      "护照首页", "签证材料", "签证结果", "签证文件", "机票行程单", "保险资料", "其他",
    };
    /// <summary>
    /// 入学通知书 and the student invoice are uploaded (and removed) only by the 主顾问, 管理 or the owner (user decision 2026-12-01);
    /// 助理顾问 may open, download and forward them. The agency invoice (中介发票) is a separate file type, see SchoolInvoicesController.
    /// </summary>
    private static readonly HashSet<string> MainConsultantDocumentTypes = new(StringComparer.OrdinalIgnoreCase) { "入学通知书", "学校账单/学生发票", "账单" };
    private const string MainConsultantDocumentMessage = "入学通知书和学生发票只能由主顾问或管理上传和删除，助理顾问可以查看和下载。";
    private static readonly HashSet<string> AllowedPaymentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
      "定金", "学费/住宿费", "尾款", "签证费", "服务费", "其他",
    };
    private static readonly HashSet<string> AllowedPaymentMethods = new(StringComparer.OrdinalIgnoreCase)
    {
      "微信支付", "支付宝", "银行转账", "对公账户", "现金", "其他",
    };
    private static readonly HashSet<string> AllowedPaymentCurrencies = new(StringComparer.OrdinalIgnoreCase)
    {
      "CNY", "USD", "PHP", "EUR", "GBP", "MYR",
    };
    private static readonly Dictionary<string, string> AllowedPaymentFileTypes = new(StringComparer.OrdinalIgnoreCase)
    {
      [".pdf"] = "application/pdf",
      [".png"] = "image/png",
      [".jpg"] = "image/jpeg",
      [".jpeg"] = "image/jpeg",
      [".webp"] = "image/webp",
    };
    private const string PendingSubmissionStatus = "PendingReview";
    private const string AcceptedSubmissionStatus = "Accepted";
    private const string ReturnedSubmissionStatus = "Returned";
    private const int MaxSubmissionsPerApplication = 60;
    private const int MaxPendingSubmissions = 20;
    /// <summary>What a student may upload, and what a consultant may ask for. Keep in step with the website and mini program lists.</summary>
    private static readonly HashSet<string> RegistrationPhase = new(StringComparer.Ordinal)
    {
      "已注册", "等待学校审核", "已签合同", "已发入学通知", "签证办理中", "行前准备",
    };
    private static readonly HashSet<string> AllowedSubmissionTypes = new(StringComparer.Ordinal)
    {
      "护照首页", "证件照", "机票行程单", "签证材料", "付款截图", "保险资料", "其他",
    };
    private static readonly Dictionary<string, string> AllowedSubmissionFileTypes = new(StringComparer.OrdinalIgnoreCase)
    {
      [".pdf"] = "application/pdf",
      [".png"] = "image/png",
      [".jpg"] = "image/jpeg",
      [".jpeg"] = "image/jpeg",
      [".webp"] = "image/webp",
      [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };

    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly IWebHostEnvironment _environment;
    private readonly IConfiguration _configuration;
    private readonly IStaffPermissionService _permissions;
    private readonly IStudentNotifications _notifications;
    private readonly SchoolLibraryService _library;

    private readonly EmployeeNotifier _notifier;

    public StudentApplicationsController(
      AppDbContext context,
      UserManager<SchoolUser> userManager,
      IWebHostEnvironment environment,
      IConfiguration configuration,
      IStaffPermissionService permissions,
      IStudentNotifications notifications,
      SchoolLibraryService library,
      EmployeeNotifier notifier)
    {
      _notifier = notifier;
      _context = context;
      _userManager = userManager;
      _environment = environment;
      _configuration = configuration;
      _permissions = permissions;
      _notifications = notifications;
      _library = library;
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet]
    public async Task<ActionResult<IList<StudentApplicationDTO>>> GetAll([FromQuery] string? search, CancellationToken cancellationToken)
    {
      var query = BaseQuery();
      var allowedSchoolIds = await _permissions.GetSchoolIdsAsync(User, StaffPermissionScopes.Students, cancellationToken);
      query = query.Where(x => allowedSchoolIds.Contains(x.SchoolId));
      if (!SeesAllStudents())
      {
        var userId = await GetCurrentUserIdAsync();
        if (string.IsNullOrWhiteSpace(userId)) return Forbid();
        query = query.Where(StudentOwnership.VisibleTo(userId));
      }
      if (!string.IsNullOrWhiteSpace(search))
      {
        var keyword = search.Trim().ToLower();
        query = query.Where(x =>
          (x.StudentEmail ?? "").ToLower().Contains(keyword) ||
          (x.StudentPhone ?? "").ToLower().Contains(keyword) ||
          ((x.StudentFirstName ?? "") + " " + (x.StudentLastName ?? "")).ToLower().Contains(keyword) ||
          (x.MembersJson ?? "").ToLower().Contains(keyword) ||
          (x.CoursePlansJson ?? "").ToLower().Contains(keyword) ||
          (x.AccommodationPlansJson ?? "").ToLower().Contains(keyword) ||
          (x.StudentUser != null &&
            ((x.StudentUser.Email ?? "").ToLower().Contains(keyword) ||
             (x.StudentUser.FirstName + " " + x.StudentUser.LastName).ToLower().Contains(keyword))) ||
          (x.School != null && x.School.Name.ToLower().Contains(keyword)));
      }

      var applications = await query.OrderByDescending(x => x.LastUpdated).ToListAsync(cancellationToken);
      var result = applications.Select(x => ToDto(x, includeInternalNotes: true)).ToList();
      await FillPaymentGroupsAsync(result.SelectMany(x => x.Payments), cancellationToken);
      var settled = (await _context.AgentSettlementLines.AsNoTracking().Select(x => x.StudentApplicationId).Distinct().ToListAsync(cancellationToken)).ToHashSet();
      var deleteAsked = (await _context.OrderDeletionRequests.AsNoTracking().Where(x => x.Status == OrderDeletionRequest.Pending && x.OnlineOrderId == null)
        .Select(x => x.StudentApplicationId).ToListAsync(cancellationToken)).ToHashSet();
      foreach (var dto in result.Where(x => x.Order != null))
      {
        dto.Order!.AgentSettled = settled.Contains(dto.Id);
        dto.Order.DeleteRequested = deleteAsked.Contains(dto.Id);
      }
      return Ok(result);
    }

    /// <summary>Orders waiting for review: 管理 and the owner see all of them, a 主顾问 those they are 主顾问 of, a 助理顾问 none.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("reviews")]
    public async Task<ActionResult<IList<StudentApplicationDTO>>> GetPendingReviews(CancellationToken cancellationToken)
    {
      var query = BaseQuery().Where(application => application.ReviewStatus == PendingReviewStatus);
      if (!SeesAllStudents())
      {
        if (await IsAssistantAsync()) return Ok(new List<StudentApplicationDTO>());
        var userId = await GetCurrentUserIdAsync();
        query = query.Where(application => application.ConsultantUserId == userId);
      }
      var applications = await query.OrderBy(application => application.SubmittedAt).ToListAsync(cancellationToken);
      var reviewable = new List<StudentApplication>();
      foreach (var application in applications)
      {
        if (await CanReviewApplicationAsync(application, cancellationToken)) reviewable.Add(application);
      }
      return Ok(reviewable.Select(application => ToDto(application, includeInternalNotes: true)).ToList());
    }

    [Authorize(Roles = "Student")]
    [HttpGet("me")]
    public async Task<ActionResult<IList<StudentApplicationDTO>>> GetMine(CancellationToken cancellationToken)
    {
      var userId = await GetCurrentUserIdAsync();
      if (userId == null) return Unauthorized();

      var applications = await BaseQuery()
        .Where(x => x.StudentUserId == userId)
        .OrderByDescending(x => x.LastUpdated)
        .ToListAsync(cancellationToken);

      var visibleApplications = applications
        .Select(StudentView)
        .Where(view => view != null)
        .Select(view => ForStudent(view!))
        .ToList();
      return Ok(visibleApplications);
    }

    /// <summary>
    /// 学生看到的样子 (user request 2026-12-04): exactly what this order's student gets from <c>me</c>, for an employee who can open
    /// the order, so a consultant can show the student where things are. Read only. 404 with notPublished while nothing was synced.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("{id:guid}/student-preview")]
    public async Task<ActionResult<StudentApplicationDTO>> StudentPreview(Guid id, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var view = StudentView(application);
      if (view == null) return NotFound(new { message = "这个订单还没有同步给学生，学生现在什么都看不到。", notPublished = true });
      return Ok(ForStudent(view));
    }

    /// <summary>
    /// What the student sees: the last published version of the application, plus live confirmed payments, the
    /// student's own uploads and the fee totals computed from both. Null while nothing has been published yet.
    /// </summary>
    internal static StudentApplicationDTO? StudentView(StudentApplication application)
    {
      StudentApplicationDTO? view = null;
      if (!string.IsNullOrWhiteSpace(application.PublishedSnapshotJson))
      {
        view = DeserializeSnapshot(application.PublishedSnapshotJson);
      }
      else if (application.ReviewStatus == PublishedReviewStatus)
      {
        view = ToDto(application, includeInternalNotes: false);
      }
      if (view == null) return null;

      view.Status = EffectiveStatus(view.Status, view.StartDate, view.EndDate);
      // Hiding takes effect at once (user report 2026-12-04, "怕不小心给学生看到"): a section or file turned off in the working copy
      // is left out before the next sync; turning one on reaches the student with the sync.
      view.StudentHiddenSections = (view.StudentHiddenSections ?? []).Union(SplitHiddenSections(application.StudentHiddenSections)).ToList();
      var shownNow = application.Documents.Where(x => x.IsVisibleToStudent && !x.IsPendingDeletion).Select(x => x.Id).ToHashSet();
      view.Documents = view.Documents.Where(x => shownNow.Contains(x.Id)).ToList();
      view.StudentGender = TrimToNull(application.StudentProfile?.Gender);
      view.OrderKind = application.OrderKind;
      view.PreviousApplicationId = application.PreviousApplicationId;
      view.StudentPassportNumber = TrimToNull(application.StudentProfile?.PassportNumber);
      view.Payments = ConfirmedPayments(application);
      view.Submissions = StudentSubmissions(application);
      view.FeeSummaries = FeeSummariesOf(application, view.FeeItems);
      ApplyUploadStatuses(view.RequestedDocuments, application.Submissions);
      return view;
    }

    /// <summary>
    /// Student-visibility sections (user decision 2026-12-03) and their names in the change log and the order editor. 签证进度 is no
    /// longer one of them: students never see it (user decision 2026-12-05, see ForStudent).
    /// </summary>
    internal static readonly Dictionary<string, string> HiddenSectionNames = new()
    {
      ["personal"] = "个人信息", ["plans"] = "课程住宿", ["fees"] = "费用与付款", ["notes"] = "顾问留言", ["requested"] = "待上传资料",
    };

    /// <summary>The room name of a 走读 order (user request 2026-12-05), shown wherever a room shows.</summary>
    internal const string WalkInName = "走读（不住学校）";

    private static string? JoinHiddenSections(IEnumerable<string>? keys)
    {
      var list = (keys ?? []).Select(x => x.Trim()).Where(HiddenSectionNames.ContainsKey).Distinct().OrderBy(x => x, StringComparer.Ordinal).ToList();
      return list.Count == 0 ? null : string.Join(',', list);
    }

    private static List<string> SplitHiddenSections(string? value) =>
      (value ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).Where(HiddenSectionNames.ContainsKey).ToList();

    private static string HiddenSectionsText(string? value)
    {
      var hidden = SplitHiddenSections(value);
      return hidden.Count == 0 ? "全部可见" : "不给学生看：" + string.Join("、", hidden.Select(x => HiddenSectionNames[x]));
    }

    /// <summary>
    /// What a student is sent (website, link, mini program): the published view without the sections the order hides from them.
    /// Notifications keep using StudentView.
    /// </summary>
    internal static StudentApplicationDTO ForStudent(StudentApplicationDTO view)
    {
      var hidden = view.StudentHiddenSections ?? [];
      if (hidden.Contains("personal"))
      {
        view.StudentEmail = null;
        view.StudentPhone = null;
        view.StudentGender = null;
        view.StudentPassportNumber = null;
        view.Members = [];
      }
      if (hidden.Contains("plans"))
      {
        view.CourseName = null;
        view.AccommodationName = null;
        view.StudyWeeks = null;
        view.CoursePlans = [];
        view.AccommodationPlans = [];
      }
      if (hidden.Contains("fees"))
      {
        view.FeeItems = [];
        view.FeeSummaries = [];
        view.Payments = [];
      }
      // 签证进度 is never shown to a student (user decision 2026-12-05: 学生自己更清楚); listing "visa" as hidden also hides the line in
      // the student pages and mini program versions that still have it.
      view.VisaStatus = "";
      if (!hidden.Contains("visa")) view.StudentHiddenSections = [.. hidden, "visa"];
      if (hidden.Contains("notes")) view.StudentVisibleNotes = null;
      if (hidden.Contains("requested")) view.RequestedDocuments = [];
      return view;
    }

    /// <summary>
    /// The employees' current version (drafts included) with only confirmed payments, without internal notes.
    /// Follow-up reminders to staff use it for a student who has no account or no published version yet.
    /// </summary>
    internal static StudentApplicationDTO WorkingView(StudentApplication application) =>
      ToDto(application, includeInternalNotes: false);

    /// <summary>
    /// 已签合同 and the later stages mean the contract is signed (user decision 2026-12-01: the status and the 合同已签 button are one
    /// thing). Saving such a status confirms 合同已签 if it was not confirmed yet; returns true when this call confirmed it.
    /// </summary>
    private bool ApplyContractStatus(StudentApplication application)
    {
      if (application.ContractSignedAt != null || !ContractSignedStatuses.Contains(application.Status)) return false;
      application.ContractSignedAt = DateTime.UtcNow;
      application.ContractSignedByUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      application.ContractSignedByName = Limit(CurrentUserName(), 256);
      new ChangeLog(_context, User).Field(LogApplication, application.Id.ToString(), application.Id, "合同已签", null,
        $"已确认（{application.ContractSignedByName}，状态{application.Status}）");
      return true;
    }

    /// <summary>
    /// After 合同已签 is confirmed: the school files the student's account now shows wait in the order's 提醒学生 (user decision
    /// 2026-12-04: nothing reaches the student before an employee presses it).
    /// </summary>
    private async Task NotifyContractFilesAsync(StudentApplication application, CancellationToken cancellationToken)
    {
      var files = (await _library.FilesForApplicationsAsync([application], false, null, cancellationToken))[application.Id]
        .Where(file => file.Source == "auto")
        .Select(file => (file.DocumentId, $"{file.Title}（{file.Category}，适用 {file.AppliesTo}）"))
        .ToList();
      if (files.Count == 0) return;
      StudentNotice.AddFiles(application, "已开放", files);
      await _context.SaveChangesAsync(cancellationToken);
    }

    /// <summary>Sets the status in the published snapshot too (合同已签 is a confirmed fact, not a draft change).</summary>
    internal static string? WithSnapshotStatus(string? json, string status)
    {
      var snapshot = DeserializeSnapshot(json);
      if (snapshot == null) return json;
      snapshot.Status = status;
      return JsonSerializer.Serialize(snapshot);
    }

    internal static StudentApplicationDTO? DeserializeSnapshot(string? json)
    {
      if (string.IsNullOrWhiteSpace(json)) return null;
      try
      {
        var snapshot = JsonSerializer.Deserialize<StudentApplicationDTO>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        if (snapshot == null) return null;
        // Snapshots saved before 2026-12-04 hold UTC times without a zone (see UtcDateTimes); dates stay as they are.
        snapshot.CreatedAt = UtcDateTimes.AsUtc(snapshot.CreatedAt);
        snapshot.LastUpdated = UtcDateTimes.AsUtc(snapshot.LastUpdated);
        snapshot.SubmittedAt = UtcDateTimes.AsUtc(snapshot.SubmittedAt);
        snapshot.PublishedAt = UtcDateTimes.AsUtc(snapshot.PublishedAt);
        foreach (var document in snapshot.Documents) document.UploadedAt = UtcDateTimes.AsUtc(document.UploadedAt);
        return snapshot;
      }
      catch (JsonException)
      {
        return null;
      }
    }

    [Authorize(Roles = "Student")]
    [HttpPost("{id:guid}/submissions")]
    [EnableRateLimiting(AbuseRateLimits.StudentUploadPolicy)]
    [RequestSizeLimit(MaxDocumentSizeBytes + 1024 * 1024)]
    public async Task<ActionResult<StudentSubmissionDTO>> UploadSubmission(
      Guid id,
      [FromForm] StudentSubmissionUploadDTO request,
      CancellationToken cancellationToken)
    {
      var userId = await GetCurrentUserIdAsync();
      if (userId == null) return Unauthorized();
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == id && item.StudentUserId == userId, cancellationToken);
      var view = application == null ? null : StudentView(application);
      if (application == null || view == null) return NotFound("没有找到这份报名。");

      var documentType = request.DocumentType?.Trim() ?? "";
      if (!AllowedSubmissionTypes.Contains(documentType)) return BadRequest("请选择资料类型。");
      if (application.Submissions.Count >= MaxSubmissionsPerApplication) return BadRequest("上传的文件已经很多了，请联系顾问处理。");
      if (application.Submissions.Count(item => item.ReviewStatus == PendingSubmissionStatus) >= MaxPendingSubmissions)
      {
        return BadRequest("还有很多文件等待顾问确认，请稍后再上传。");
      }

      var submissionId = Guid.NewGuid();
      var saved = await SaveSubmissionFileAsync(id, submissionId, request.File, request.FileName, cancellationToken);
      if (saved.Error != null) return BadRequest(saved.Error);

      var submission = new StudentSubmission
      {
        Id = submissionId,
        StudentApplicationId = id,
        DocumentType = documentType,
        StudentNote = Limit(TrimToNull(request.Note), 300),
        OriginalFileName = saved.OriginalFileName!,
        StoredFileName = saved.StoredFileName!,
        FilePath = saved.RelativePath!,
        ContentType = saved.ContentType!,
        SizeBytes = request.File.Length,
        ReviewStatus = PendingSubmissionStatus,
        SubmittedByUserId = userId,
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
      _notifications.SubmissionReceived(view, dto);
      NotifySubmissionReceived(application, submission);
      return Ok(dto);
    }

    [Authorize(Roles = "Student")]
    [HttpDelete("{applicationId:guid}/submissions/{submissionId:guid}")]
    public async Task<IActionResult> DeleteSubmission(Guid applicationId, Guid submissionId, CancellationToken cancellationToken)
    {
      var userId = await GetCurrentUserIdAsync();
      if (userId == null) return Unauthorized();
      var submission = await _context.StudentSubmissions
        .Include(item => item.StudentApplication)
        .FirstOrDefaultAsync(item => item.Id == submissionId && item.StudentApplicationId == applicationId, cancellationToken);
      if (submission?.StudentApplication == null || submission.StudentApplication.StudentUserId != userId) return NotFound();
      if (submission.ReviewStatus == AcceptedSubmissionStatus) return BadRequest("顾问已经确认收到这个文件，不能删除。如需更换，请重新上传或联系顾问。");

      var path = submission.FilePath;
      _context.StudentSubmissions.Remove(submission);
      await _context.SaveChangesAsync(cancellationToken);
      DeletePrivateFile(path);
      return NoContent();
    }

    [HttpGet("{applicationId:guid}/submissions/{submissionId:guid}/file")]
    public async Task<IActionResult> DownloadSubmission(Guid applicationId, Guid submissionId, CancellationToken cancellationToken)
    {
      var submission = await _context.StudentSubmissions.AsNoTracking()
        .Include(item => item.StudentApplication)
        .FirstOrDefaultAsync(item => item.Id == submissionId && item.StudentApplicationId == applicationId, cancellationToken);
      if (submission?.StudentApplication == null) return NotFound();

      if (User.IsInRole("Staff") || User.IsInRole("Manager"))
      {
        if (!await CanAccessApplication(submission.StudentApplication, cancellationToken)) return Forbid();
      }
      else if (!User.IsInRole("Admin"))
      {
        var userId = await GetCurrentUserIdAsync();
        if (!User.IsInRole("Student") || userId != submission.StudentApplication.StudentUserId) return Forbid();
      }

      var path = ResolvePrivateDocumentPath(submission.FilePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, submission.ContentType, submission.OriginalFileName, enableRangeProcessing: true);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{applicationId:guid}/submissions/{submissionId:guid}/accept")]
    public async Task<ActionResult<StudentSubmissionDTO>> AcceptSubmission(Guid applicationId, Guid submissionId, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var submission = application.Submissions.FirstOrDefault(item => item.Id == submissionId);
      if (submission == null) return NotFound();
      if (submission.ReviewStatus == AcceptedSubmissionStatus) return Ok(ToSubmissionDto(submission));

      submission.ReviewStatus = AcceptedSubmissionStatus;
      submission.ReviewedByUserId = await GetCurrentUserIdAsync();
      submission.ReviewedByName = CurrentUserName();
      submission.ReviewedAt = DateTime.UtcNow;
      submission.ReviewNote = null;
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.Submission(submission.Id), User);
      return Ok(ToSubmissionDto(submission));
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{applicationId:guid}/submissions/{submissionId:guid}/return")]
    public async Task<ActionResult<StudentSubmissionDTO>> ReturnSubmission(
      Guid applicationId,
      Guid submissionId,
      [FromBody] ReturnStudentSubmissionDTO request,
      CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var submission = application.Submissions.FirstOrDefault(item => item.Id == submissionId);
      if (submission == null) return NotFound();
      var reason = TrimToNull(request.Reason);
      if (reason == null) return BadRequest("请填写需要学员重新上传的原因。");

      submission.ReviewStatus = ReturnedSubmissionStatus;
      submission.ReviewedByUserId = await GetCurrentUserIdAsync();
      submission.ReviewedByName = CurrentUserName();
      submission.ReviewedAt = DateTime.UtcNow;
      submission.ReviewNote = Limit(reason, 500);
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.Submission(submission.Id), User);

      var dto = ToSubmissionDto(submission);
      var view = StudentView(application);
      if (view != null) _notifications.SubmissionReturned(view, dto, application.StudentUser);
      return Ok(dto);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost]
    public async Task<ActionResult<StudentApplicationDTO>> Create([FromBody] CreateStudentApplicationDTO request, CancellationToken cancellationToken)
    {
      var validationError = ValidateApplication(request.SchoolId, request.StartDate, request.EndDate, request.Status, request.VisaStatus);
      if (validationError != null) return BadRequest(validationError);
      if (!await CanManageStudents(request.SchoolId, cancellationToken)) return Forbid();
      if (!await _context.Schools.AnyAsync(x => x.Id == request.SchoolId, cancellationToken)) return BadRequest("所选学校不存在。");

      var firstName = request.FirstName.Trim();
      if (string.IsNullOrWhiteSpace(firstName)) return BadRequest("请填写学生姓名。");
      // Passport name and phone are required from the start (user decision 2026-12-01).
      if (string.IsNullOrWhiteSpace(request.LastName)) return BadRequest("请填写护照姓名（拼音）。");
      if (string.IsNullOrWhiteSpace(request.PhoneNumber)) return BadRequest("请填写联系电话。");
      var structureError = PrepareStructure(
        request.EnrollmentType, request.Members, request.CoursePlans, request.AccommodationPlans,
        out var enrollmentType, out var members, out var coursePlans, out var accommodationPlans);
      if (structureError != null) return BadRequest(structureError);
      var extrasError = PrepareExtras(request.FeeItems, request.RequestedDocuments, out var feeItems, out var requestedDocuments);
      if (extrasError != null) return BadRequest(extrasError);
      var links = await ResolveEmployeeLinksAsync(request.ConsultantUserId, request.AssistantUserId, linkSelfWhenEmpty: true, cancellationToken);
      if (links.Error != null) return BadRequest(links.Error);
      var email = TrimToNull(request.Email)?.ToLowerInvariant();
      SchoolUser? student = null;
      if (email != null)
      {
        student = await _userManager.FindByEmailAsync(email);
        if (student != null && !await _userManager.IsInRoleAsync(student, "Student"))
        {
          return BadRequest("该邮箱已属于员工账号，不能关联为学生账号。");
        }
      }

      var now = DateTime.UtcNow;
      var application = new StudentApplication
      {
        Id = Guid.NewGuid(),
        StudentUserId = student?.Id,
        StudentFirstName = firstName,
        StudentLastName = TrimToNull(request.LastName),
        StudentEmail = email,
        StudentPhone = TrimToNull(request.PhoneNumber),
        EnrollmentType = enrollmentType,
        EnrollmentDate = request.EnrollmentDate?.Date ?? now.Date,
        VisaStatus = NormalizeVisaStatus(request.VisaStatus),
        MembersJson = SerializeDetails(members),
        CoursePlansJson = SerializeDetails(coursePlans),
        AccommodationPlansJson = SerializeDetails(accommodationPlans),
        SchoolId = request.SchoolId,
        CourseName = Limit(SummarizePlanNames(coursePlans) ?? TrimToNull(request.CourseName), 200),
        AccommodationName = Limit(SummarizePlanNames(accommodationPlans) ?? TrimToNull(request.AccommodationName), 200),
        StartDate = EarliestStart(coursePlans, accommodationPlans) ?? request.StartDate,
        EndDate = LatestEnd(coursePlans, accommodationPlans) ?? request.EndDate,
        Status = NormalizeStatus(request.Status),
        StudentVisibleNotes = TrimToNull(request.StudentVisibleNotes),
        StudentHiddenSections = JoinHiddenSections(request.StudentHiddenSections),
        LastEditedByName = Limit(CurrentUserName(), 256),
        InternalNotes = TrimToNull(request.InternalNotes),
        FeeItemsJson = SerializeDetails(feeItems),
        RequestedDocumentsJson = SerializeDetails(requestedDocuments),
        ConsultantName = Limit(TrimToNull(request.ConsultantName), 50),
        ConsultantUserId = links.ConsultantUserId,
        AssistantUserId = links.AssistantUserId,
        CreatedAt = now,
        LastUpdated = now,
        ReviewStatus = DraftReviewStatus,
      };

      var orderError = await ApplyOrderAsync(application, request.Order, cancellationToken, creating: true);
      if (orderError != null) return BadRequest(orderError);
      application.OrderNumber = await OrderNumbers.NextAsync(
        _context.StudentApplications.Select(x => x.OrderNumber), OrderNumbers.OfflineOrderPrefix, 4, cancellationToken);

      // A student who registered through a 推荐链接 has a referrer: 无推荐人 is refused, except by 管理 or the owner, who may know better
      // (user request 2026-12-05).
      if (application.NoReferrer && student?.ReferredByProfileId is Guid linkReferrer && !SeesAllStudents())
      {
        var linkName = await _context.StudentProfiles.AsNoTracking().Where(x => x.Id == linkReferrer)
          .Select(x => string.IsNullOrWhiteSpace(x.ChineseName) ? x.PassportName : x.ChineseName).FirstOrDefaultAsync(cancellationToken);
        return BadRequest($"这个学生是通过“{linkName ?? "学员"}”的推荐链接注册的，推荐来源请选“学员或朋友推荐”并选这位推荐人。确实不是推荐来的，请管理或老板保存这张订单。");
      }
      // The student registered through a 推荐链接 and the consultant named no referrer: use the link's referrer.
      if (student?.ReferredByProfileId is Guid referredBy && !application.NoReferrer && application.ReferrerProfileId == null && application.ReferrerName == null)
      {
        var referrer = await _context.StudentProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.Id == referredBy, cancellationToken);
        // Also starts the order's fee from the referrer's fixed referral fee.
        if (referrer != null) Services.Referrals.ReferralAttribution.Apply(application, referrer);
      }

      _context.StudentApplications.Add(application);
      var contractConfirmed = ApplyContractStatus(application);
      new ChangeLog(_context, User).Field(LogApplication, application.Id.ToString(), application.Id, "建立订单", null,
        $"{application.OrderNumber} · {application.StudentFirstName} · {FeeItemsText(feeItems) ?? "未登记费用"}");
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch (DbUpdateException)
      {
        // Another order took the same number at the same moment: take the next one.
        application.OrderNumber = await OrderNumbers.NextAsync(
          _context.StudentApplications.AsNoTracking().Select(x => x.OrderNumber), OrderNumbers.OfflineOrderPrefix, 4, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
      }

      application.StudentUser = student;
      application.School = await _context.Schools.AsNoTracking().FirstAsync(x => x.Id == application.SchoolId, cancellationToken);
      application.StudentProfile = application.StudentProfileId == null ? null
        : await _context.StudentProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.Id == application.StudentProfileId, cancellationToken);
      if (contractConfirmed) await NotifyContractFilesAsync(application, cancellationToken);
      NotifyAssigned(application, null, null);
      return CreatedAtAction(nameof(GetAll), ToDto(application, includeInternalNotes: true));
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<StudentApplicationDTO>> Update(Guid id, [FromBody] UpdateStudentApplicationDTO request, CancellationToken cancellationToken)
    {
      var validationError = ValidateApplication(request.SchoolId, request.StartDate, request.EndDate, request.Status, request.VisaStatus);
      if (validationError != null) return BadRequest(validationError);

      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken) ||
          !await CanManageStudents(request.SchoolId, cancellationToken)) return Forbid();
      if (!await _context.Schools.AnyAsync(x => x.Id == request.SchoolId, cancellationToken)) return BadRequest("所选学校不存在。");

      EnsurePublishedSnapshot(application);
      var before = await LoggedFieldsAsync(application);

      var firstName = request.FirstName.Trim();
      if (string.IsNullOrWhiteSpace(firstName)) return BadRequest("请填写学生姓名。");
      // Passport name and phone are required for a new order (user decision 2026-12-01). Orders imported from the finance sheet may
      // have neither, and a consultant must still be able to save other changes (user request 2026-12-03): only an existing value
      // cannot be cleared.
      if (string.IsNullOrWhiteSpace(request.LastName) && !string.IsNullOrWhiteSpace(application.StudentLastName)) return BadRequest("请填写护照姓名（拼音）。");
      if (string.IsNullOrWhiteSpace(request.PhoneNumber) && !string.IsNullOrWhiteSpace(application.StudentPhone)) return BadRequest("请填写联系电话。");
      var structureError = PrepareStructure(
        request.EnrollmentType, request.Members, request.CoursePlans, request.AccommodationPlans,
        out var enrollmentType, out var members, out var coursePlans, out var accommodationPlans);
      if (structureError != null) return BadRequest(structureError);
      var extrasError = PrepareExtras(request.FeeItems, request.RequestedDocuments, out var feeItems, out var requestedDocuments);
      if (extrasError != null) return BadRequest(extrasError);
      var links = await ResolveEmployeeLinksAsync(request.ConsultantUserId, request.AssistantUserId, linkSelfWhenEmpty: false, cancellationToken,
        application.ConsultantUserId, application.AssistantUserId);
      if (links.Error != null) return BadRequest(links.Error);
      if (links.ConsultantUserId == null && links.AssistantUserId == null && !SeesAllStudents())
      {
        // A 顾问 cannot unlink a record (that would show it to every employee); only 管理 can.
        links = (null, application.ConsultantUserId, application.AssistantUserId);
      }
      var email = TrimToNull(request.Email)?.ToLowerInvariant();
      if (application.StudentUserId != null)
      {
        var linkedEmail = application.StudentUser?.Email?.Trim().ToLowerInvariant();
        if (email != linkedEmail)
        {
          return BadRequest("该档案已经关联学生账号，不能在报名资料中更换登录邮箱。请由管理处理账号信息。");
        }
      }
      else if (email != null)
      {
        var matchingUser = await _userManager.FindByEmailAsync(email);
        if (matchingUser != null)
        {
          if (!await _userManager.IsInRoleAsync(matchingUser, "Student"))
          {
            return BadRequest("该邮箱已属于员工账号，不能关联为学生账号。");
          }
          application.StudentUserId = matchingUser.Id;
          application.StudentUser = matchingUser;
        }
      }

      application.StudentFirstName = firstName;
      application.StudentLastName = TrimToNull(request.LastName);
      application.StudentEmail = email;
      application.StudentPhone = TrimToNull(request.PhoneNumber);
      application.EnrollmentType = enrollmentType;
      application.EnrollmentDate = request.EnrollmentDate?.Date;
      application.VisaStatus = NormalizeVisaStatus(request.VisaStatus);
      application.MembersJson = SerializeDetails(members);
      application.CoursePlansJson = SerializeDetails(coursePlans);
      application.AccommodationPlansJson = SerializeDetails(accommodationPlans);
      application.SchoolId = request.SchoolId;
      application.CourseName = Limit(SummarizePlanNames(coursePlans) ?? TrimToNull(request.CourseName), 200);
      application.AccommodationName = Limit(SummarizePlanNames(accommodationPlans) ?? TrimToNull(request.AccommodationName), 200);
      application.StartDate = EarliestStart(coursePlans, accommodationPlans) ?? request.StartDate;
      application.EndDate = LatestEnd(coursePlans, accommodationPlans) ?? request.EndDate;
      application.Status = NormalizeStatus(request.Status);
      application.StudentVisibleNotes = TrimToNull(request.StudentVisibleNotes);
      var hiddenSections = JoinHiddenSections(request.StudentHiddenSections);
      if (hiddenSections != application.StudentHiddenSections)
      {
        new ChangeLog(_context, User).Field(LogApplication, application.Id.ToString(), application.Id, "学生能看到",
          HiddenSectionsText(application.StudentHiddenSections), HiddenSectionsText(hiddenSections));
        application.StudentHiddenSections = hiddenSections;
      }
      application.InternalNotes = TrimToNull(request.InternalNotes);
      application.FeeItemsJson = SerializeDetails(feeItems);
      application.RequestedDocumentsJson = SerializeDetails(requestedDocuments);
      application.ConsultantName = Limit(TrimToNull(request.ConsultantName), 50);
      var consultantBefore = application.ConsultantUserId;
      var assistantBefore = application.AssistantUserId;
      application.ConsultantUserId = links.ConsultantUserId;
      application.AssistantUserId = links.AssistantUserId;
      application.LastUpdated = DateTime.UtcNow;
      MarkDraft(application);
      var orderError = await ApplyOrderAsync(application, request.Order, cancellationToken);
      if (orderError != null) return BadRequest(orderError);

      var after = await LoggedFieldsAsync(application);
      var reason = TrimToNull(request.ChangeReason);
      // Every changed amount needs a reason (finance requirement); setting a quote or referral fee for the first time does not.
      var changedAmount = new[] { "应付费用", "学生报价", "推荐费" }
        .FirstOrDefault(field => before[field] != after[field] && (field == "应付费用" || before[field] != null));
      // 改期 (2026-12-01): moving an existing start date is logged with its reason; the 本月改期 view reads those log rows.
      if (before["入学日期"] != null && before["入学日期"] != after["入学日期"] && reason == null)
      {
        return BadRequest("改了入学日期（改期），请在“修改原因”里写改期原因。");
      }
      if (changedAmount != null && reason == null)
      {
        return BadRequest($"修改了{changedAmount}，请填写修改原因。");
      }
      var log = new ChangeLog(_context, User) { Reason = reason };
      foreach (var (field, oldValue) in before)
      {
        log.Field(LogApplication, application.Id.ToString(), application.Id, field, oldValue, after[field]);
      }
      var contractConfirmed = ApplyContractStatus(application);

      await _context.SaveChangesAsync(cancellationToken);
      application.School = await _context.Schools.AsNoTracking().FirstAsync(x => x.Id == application.SchoolId, cancellationToken);
      application.StudentProfile = application.StudentProfileId == null ? null
        : await _context.StudentProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.Id == application.StudentProfileId, cancellationToken);
      if (contractConfirmed) await NotifyContractFilesAsync(application, cancellationToken);
      NotifyAssigned(application, consultantBefore, assistantBefore);
      var saved = ToDto(application, includeInternalNotes: true);
      if (saved.Order != null) saved.Order.AgentSettled = await HasAgentSettlementAsync(application.Id, cancellationToken);
      return Ok(saved);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/documents")]
    [RequestSizeLimit(MaxDocumentSizeBytes + 1024 * 1024)]
    public async Task<ActionResult<StudentApplicationDocumentDTO>> UploadDocument(Guid id, [FromForm] StudentDocumentUploadDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      if (request.File.Length == 0 || request.File.Length > MaxDocumentSizeBytes) return BadRequest("文件不能为空，且大小不能超过 15MB。");
      if (!AllowedDocumentCategories.Contains(request.DocumentType.Trim())) return BadRequest("文件类型无效。");
      if (MainConsultantDocumentTypes.Contains(request.DocumentType.Trim()) && await IsAssistantAsync()) return StatusCode(StatusCodes.Status403Forbidden, MainConsultantDocumentMessage);

      var extension = Path.GetExtension(request.File.FileName);
      if (!AllowedDocumentTypes.TryGetValue(extension, out var safeContentType)) return BadRequest("仅支持 PDF、PNG、JPG 和 DOCX 文件。");
      if (request.IsVisibleToStudent && LooksLikeAgencyFile(request.File.FileName, request.DisplayName)) return BadRequest(AgencyFileMessage);

      var documentId = Guid.NewGuid();
      var storedFileName = $"{documentId:N}{extension.ToLowerInvariant()}";
      var relativePath = Path.Combine(id.ToString("N"), storedFileName);
      var targetPath = ResolvePrivateDocumentPath(relativePath);
      Directory.CreateDirectory(Path.GetDirectoryName(targetPath)!);

      await using (var stream = new FileStream(targetPath, FileMode.CreateNew, FileAccess.Write, FileShare.None))
      {
        await request.File.CopyToAsync(stream, cancellationToken);
      }

      var originalFileName = Path.GetFileName(request.File.FileName);
      var document = new StudentApplicationDocument
      {
        Id = documentId,
        StudentApplicationId = id,
        DocumentType = request.DocumentType.Trim(),
        DisplayName = TrimToNull(request.DisplayName) ?? originalFileName,
        OriginalFileName = originalFileName,
        StoredFileName = storedFileName,
        FilePath = relativePath.Replace('\\', '/'),
        ContentType = safeContentType,
        SizeBytes = request.File.Length,
        IsVisibleToStudent = request.IsVisibleToStudent,
        UploadedAt = DateTime.UtcNow,
      };

      try
      {
        EnsurePublishedSnapshot(application);
        _context.StudentApplicationDocuments.Add(document);
        application.LastUpdated = DateTime.UtcNow;
        MarkDraft(application);
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        System.IO.File.Delete(targetPath);
        throw;
      }

      return Ok(ToDocumentDto(document));
    }

    /// <summary>Payments waiting for confirmation: the owner, and employees the owner opened receipts to (only their own orders for a 顾问).</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("payment-reviews")]
    public async Task<ActionResult<IList<StudentPaymentDTO>>> GetPendingPaymentReviews(CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Receipts, cancellationToken)) return Forbid();
      var query = _context.StudentPayments.AsNoTracking()
        .Include(payment => payment.StudentApplication)
        .ThenInclude(application => application!.School)
        .Where(payment => payment.ReviewStatus == PendingPaymentStatus);
      if (!SeesAllStudents())
      {
        var userId = await GetCurrentUserIdAsync() ?? string.Empty;
        var visible = _context.StudentApplications.Where(StudentOwnership.VisibleTo(userId)).Select(application => application.Id);
        query = query.Where(payment => visible.Contains(payment.StudentApplicationId));
      }
      var payments = await query.OrderBy(payment => payment.SubmittedAt).ToListAsync(cancellationToken);
      var result = payments.Select(payment => ToPaymentDto(payment)).ToList();
      await FillPaymentGroupsAsync(result, cancellationToken);
      return Ok(result);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/payments")]
    [RequestSizeLimit(MaxDocumentSizeBytes + 1024 * 1024)]
    public async Task<ActionResult<StudentPaymentDTO>> SubmitPayment(
      Guid id,
      [FromForm] StudentPaymentSubmissionDTO request,
      CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var validationError = ValidatePayment(request, requireFile: true);
      if (validationError != null) return BadRequest(validationError);
      if (request.PaidToSchool) request.ReceivingAccount = null;
      if (request.PaidToSchool && request.SchoolNetAmount > request.Amount) return BadRequest("学校的中介金额不能大于学生付给学校的钱。");
      var accountError = request.PaidToSchool ? null : await ValidateReceivingAccountAsync(request.ReceivingAccount, null, cancellationToken);
      if (accountError != null) return BadRequest(accountError);
      var sha = await MoneyFiles.HashAsync(request.File!, cancellationToken);
      var warnings = await PaymentWarningsAsync(application, null, null, sha, request.Amount, request.CurrencyCode, request.PaidAt, cancellationToken);
      if (warnings.Count > 0 && !request.ConfirmWarnings) return Conflict(new { code = "warnings", warnings });

      var paymentId = Guid.NewGuid();
      var savedFile = await SavePaymentFileAsync(id, paymentId, request.File!, cancellationToken);
      if (savedFile.Error != null) return BadRequest(savedFile.Error);

      var now = DateTime.UtcNow;
      var payment = new StudentPayment
      {
        Id = paymentId,
        StudentApplicationId = id,
        StudentApplication = application,
        PayerName = request.PayerName.Trim(),
        PaymentType = request.PaymentType.Trim(),
        Amount = decimal.Round(request.Amount, 2),
        CurrencyCode = request.CurrencyCode.Trim().ToUpperInvariant(),
        PaidAt = MoneyRights.ToMinute(request.PaidAt),
        PaymentMethod = request.PaymentMethod.Trim(),
        ReceivingAccount = Limit(TrimToNull(request.ReceivingAccount), 150),
        ReferenceNumber = Limit(TrimToNull(request.ReferenceNumber), 100),
        Note = Limit(TrimToNull(request.Note), 500),
        PaidToSchool = request.PaidToSchool,
        SchoolNetAmount = request.PaidToSchool && request.SchoolNetAmount != null ? decimal.Round(request.SchoolNetAmount.Value, 2) : null,
        FileSha256 = sha,
        Warning = warnings.Count == 0 ? null : Limit(string.Join("；", warnings), 500),
        ReviewStatus = PendingPaymentStatus,
        SubmittedByUserId = await GetCurrentUserIdAsync(),
        SubmittedByName = CurrentUserName(),
        SubmittedAt = now,
        OriginalFileName = savedFile.OriginalFileName!,
        StoredFileName = savedFile.StoredFileName!,
        FilePath = savedFile.RelativePath!,
        ContentType = savedFile.ContentType!,
        SizeBytes = request.File!.Length,
        CreatedAt = now,
        LastUpdated = now,
      };

      try
      {
        _context.StudentPayments.Add(payment);
        new ChangeLog(_context, User).Field(LogPayment, payment.Id.ToString(), application.Id, "提交收款", null, PaymentText(payment));
        application.LastUpdated = now;
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        DeletePrivateFile(savedFile.RelativePath!);
        throw;
      }

      NotifyPaymentSubmitted(application, payment);
      return Ok(ToPaymentDto(payment));
    }

    /// <summary>
    /// One transfer for several orders (user decision 2026-12-03: a family or group often pays everyone at once): one screenshot,
    /// one part per order, each a normal receipt that carries the same group id. The confirmer sees the whole transfer and can
    /// confirm it at once.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("payments/shared")]
    [RequestSizeLimit(MaxDocumentSizeBytes + 1024 * 1024)]
    public async Task<ActionResult<IList<StudentPaymentDTO>>> SubmitSharedPayment([FromForm] SharedStudentPaymentDTO request, CancellationToken cancellationToken)
    {
      List<SharedStudentPaymentPartDTO>? parts;
      try
      {
        parts = JsonSerializer.Deserialize<List<SharedStudentPaymentPartDTO>>(request.Parts, new JsonSerializerOptions(JsonSerializerDefaults.Web));
      }
      catch (JsonException)
      {
        parts = null;
      }
      if (parts == null || parts.Count < 2) return BadRequest("一笔转账付多个学生时，请至少选两个订单。");
      if (parts.Select(x => x.StudentApplicationId).Distinct().Count() != parts.Count) return BadRequest("同一个订单只能出现一次。");
      var common = new StudentPaymentSubmissionDTO
      {
        File = request.File, PayerName = request.PayerName, PaymentType = "其他", Amount = 1, CurrencyCode = request.CurrencyCode,
        PaidAt = request.PaidAt, PaymentMethod = request.PaymentMethod, ReceivingAccount = request.PaidToSchool ? null : request.ReceivingAccount,
      };
      var validationError = ValidatePayment(common, requireFile: true);
      if (validationError != null) return BadRequest(validationError);
      var accountError = request.PaidToSchool ? null : await ValidateReceivingAccountAsync(request.ReceivingAccount, null, cancellationToken);
      if (accountError != null) return BadRequest(accountError);

      var ids = parts.Select(x => x.StudentApplicationId).ToList();
      var applications = await BaseQuery().Where(x => ids.Contains(x.Id)).ToListAsync(cancellationToken);
      if (applications.Count != parts.Count) return BadRequest("有订单找不到了，请刷新后再选。");
      var sha = await MoneyFiles.HashAsync(request.File!, cancellationToken);
      var groupId = Guid.NewGuid();
      var warnings = new List<string>();
      foreach (var part in parts)
      {
        var application = applications.First(x => x.Id == part.StudentApplicationId);
        if (!await CanAccessApplication(application, cancellationToken)) return StatusCode(403, "只能选你能看到的订单。");
        if (!AllowedPaymentTypes.Contains(part.PaymentType?.Trim() ?? "")) return BadRequest($"{OrderLabel(application)}：付款类型无效。");
        if (part.Amount <= 0) return BadRequest($"{OrderLabel(application)}：金额必须大于 0。");
        foreach (var warning in await PaymentWarningsAsync(application, null, groupId, sha, part.Amount, request.CurrencyCode, request.PaidAt, cancellationToken))
        {
          var labelled = $"{OrderLabel(application)}：{warning}";
          if (!warnings.Contains(labelled)) warnings.Add(labelled);
        }
      }
      if (warnings.Count > 0 && !request.ConfirmWarnings) return Conflict(new { code = "warnings", warnings });

      var now = DateTime.UtcNow;
      var userId = await GetCurrentUserIdAsync();
      var total = parts.Sum(x => decimal.Round(x.Amount, 2));
      var created = new List<StudentPayment>();
      var savedPaths = new List<string>();
      try
      {
        foreach (var part in parts)
        {
          var application = applications.First(x => x.Id == part.StudentApplicationId);
          var paymentId = Guid.NewGuid();
          var savedFile = await SavePaymentFileAsync(application.Id, paymentId, request.File!, cancellationToken);
          if (savedFile.Error != null) return BadRequest(savedFile.Error);
          savedPaths.Add(savedFile.RelativePath!);
          var own = warnings.Where(x => x.StartsWith(OrderLabel(application) + "：")).Select(x => x[(OrderLabel(application).Length + 1)..]).ToList();
          var payment = new StudentPayment
          {
            Id = paymentId,
            StudentApplicationId = application.Id,
            StudentApplication = application,
            PayerName = request.PayerName.Trim(),
            PaymentType = part.PaymentType!.Trim(),
            Amount = decimal.Round(part.Amount, 2),
            CurrencyCode = request.CurrencyCode.Trim().ToUpperInvariant(),
            PaidAt = MoneyRights.ToMinute(request.PaidAt),
            PaymentMethod = request.PaymentMethod.Trim(),
            ReceivingAccount = request.PaidToSchool ? null : Limit(TrimToNull(request.ReceivingAccount), 150),
            ReferenceNumber = Limit(TrimToNull(request.ReferenceNumber), 100),
            Note = Limit(TrimToNull(request.Note), 500),
            PaidToSchool = request.PaidToSchool,
            PaymentGroupId = groupId,
            FileSha256 = sha,
            Warning = own.Count == 0 ? null : Limit(string.Join("；", own), 500),
            ReviewStatus = PendingPaymentStatus,
            SubmittedByUserId = userId,
            SubmittedByName = CurrentUserName(),
            SubmittedAt = now,
            OriginalFileName = savedFile.OriginalFileName!,
            StoredFileName = savedFile.StoredFileName!,
            FilePath = savedFile.RelativePath!,
            ContentType = savedFile.ContentType!,
            SizeBytes = request.File!.Length,
            CreatedAt = now,
            LastUpdated = now,
          };
          _context.StudentPayments.Add(payment);
          new ChangeLog(_context, User).Field(LogPayment, payment.Id.ToString(), application.Id, "提交收款", null,
            $"{PaymentText(payment)} · 同一笔转账 {ChangeLog.Money(total, payment.CurrencyCode)} 付 {parts.Count} 个订单");
          application.LastUpdated = now;
          created.Add(payment);
        }
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        foreach (var path in savedPaths) DeletePrivateFile(path);
        throw;
      }
      foreach (var payment in created)
      {
        var owner = applications.FirstOrDefault(item => item.Id == payment.StudentApplicationId);
        if (owner != null) NotifyPaymentSubmitted(owner, payment);
      }
      var result = created.Select(payment => ToPaymentDto(payment)).ToList();
      await FillPaymentGroupsAsync(result, cancellationToken);
      return Ok(result);
    }

    private static string OrderLabel(StudentApplication application) =>
      $"{application.OrderNumber ?? "未编号"} {$"{application.StudentFirstName} {application.StudentLastName}".Trim()}";

    /// <summary>
    /// Warnings before a receipt is saved (user decision 2026-12-03): the same screenshot already used by another receipt (outside
    /// this transfer), the same amount at the same minute on this order, or more paid than the order's fees in that currency.
    /// Returned receipts are ignored. The submitter may go on; the warnings stay on the receipt for whoever confirms it.
    /// </summary>
    private async Task<List<string>> PaymentWarningsAsync(
      StudentApplication application, Guid? excludePaymentId, Guid? groupId, string? sha, decimal amount, string currencyCode, DateTime paidAt, CancellationToken cancellationToken)
    {
      var warnings = new List<string>();
      var currency = (currencyCode ?? "").Trim().ToUpperInvariant();
      if (!string.IsNullOrEmpty(sha))
      {
        var same = await _context.StudentPayments.AsNoTracking()
          .Where(x => x.FileSha256 == sha && x.ReviewStatus != ReturnedPaymentStatus && x.Id != excludePaymentId
            && (groupId == null || x.PaymentGroupId != groupId))
          .Select(x => new { x.StudentApplication!.OrderNumber, x.StudentApplication.StudentFirstName, x.StudentApplication.StudentLastName, x.Amount, x.CurrencyCode })
          .Take(3).ToListAsync(cancellationToken);
        foreach (var row in same)
        {
          warnings.Add($"疑似重复：这张截图已经在 {row.OrderNumber ?? "未编号"} {$"{row.StudentFirstName} {row.StudentLastName}".Trim()} 的收款（{ChangeLog.Money(row.Amount, row.CurrencyCode)}）里提交过");
        }
        var online = await _context.OnlineOrderPayments.AsNoTracking()
          .Where(x => x.FileSha256 == sha && x.ReviewStatus != ReturnedPaymentStatus)
          .Select(x => new { x.OnlineOrder!.OrderNumber, x.Amount, x.CurrencyCode }).Take(3).ToListAsync(cancellationToken);
        foreach (var row in online)
        {
          warnings.Add($"疑似重复：这张截图已经在线上订单 {row.OrderNumber} 的收款（{ChangeLog.Money(row.Amount, row.CurrencyCode)}）里提交过");
        }
      }
      var minute = MoneyRights.ToMinute(paidAt);
      if (minute.TimeOfDay != TimeSpan.Zero && application.Payments.Any(x => x.Id != excludePaymentId && x.ReviewStatus != ReturnedPaymentStatus
        && (groupId == null || x.PaymentGroupId != groupId) && x.PaidAt == minute && x.Amount == decimal.Round(amount, 2)
        && x.CurrencyCode.Equals(currency, StringComparison.OrdinalIgnoreCase)))
      {
        warnings.Add("疑似重复：这个订单已经有一笔同金额、同一分钟的收款");
      }
      var due = DeserializeDetails<StudentFeeItemDTO>(application.FeeItemsJson)
        .Where(x => x.CurrencyCode.Equals(currency, StringComparison.OrdinalIgnoreCase)).Sum(x => x.Amount);
      if (due > 0)
      {
        var paid = application.Payments.Where(x => x.Id != excludePaymentId && x.ReviewStatus != ReturnedPaymentStatus
            && x.CurrencyCode.Equals(currency, StringComparison.OrdinalIgnoreCase))
          .Sum(x => x.Amount - x.Refunds.Where(r => r.Status == "Confirmed").Sum(r => r.Amount));
        var after = paid + decimal.Round(amount, 2);
        if (after > due + 0.005m)
        {
          warnings.Add($"多收：交完这笔后已收 {ChangeLog.Money(after, currency)}（含待确认），应收 {ChangeLog.Money(due, currency)}，多 {ChangeLog.Money(after - due, currency)}");
        }
      }
      return warnings;
    }

    /// <summary>
    /// Fills in the other parts of each shared transfer. Parts on orders the employee cannot see show only their amount.
    /// </summary>
    private async Task FillPaymentGroupsAsync(IEnumerable<StudentPaymentDTO> payments, CancellationToken cancellationToken)
    {
      var list = payments.Where(x => x.PaymentGroupId != null).ToList();
      if (list.Count == 0) return;
      var groupIds = list.Select(x => x.PaymentGroupId!.Value).Distinct().ToList();
      var parts = await _context.StudentPayments.AsNoTracking()
        .Where(x => x.PaymentGroupId != null && groupIds.Contains(x.PaymentGroupId.Value))
        .Select(x => new
        {
          GroupId = x.PaymentGroupId!.Value, x.Amount, x.CurrencyCode, x.ReviewStatus, x.PaymentType,
          x.StudentApplication!.OrderNumber, x.StudentApplication.StudentFirstName, x.StudentApplication.StudentLastName,
          x.StudentApplication.ConsultantUserId, x.StudentApplication.AssistantUserId,
        }).ToListAsync(cancellationToken);
      var seesAll = SeesAllStudents();
      var userId = seesAll ? "" : await GetCurrentUserIdAsync() ?? "";
      foreach (var payment in list)
      {
        var mine = parts.Where(x => x.GroupId == payment.PaymentGroupId).ToList();
        payment.GroupTotal = mine.Sum(x => x.Amount);
        payment.GroupParts = mine.Select(x =>
        {
          var status = x.ReviewStatus == ConfirmedPaymentStatus ? "已确认" : x.ReviewStatus == ReturnedPaymentStatus ? "已退回" : "待确认";
          var visible = seesAll || StudentOwnership.CanSee(x.ConsultantUserId, x.AssistantUserId, userId);
          var who = visible ? $"{x.OrderNumber ?? "未编号"} {$"{x.StudentFirstName} {x.StudentLastName}".Trim()} {x.PaymentType}" : "其他顾问的订单";
          return $"{who} {ChangeLog.Money(x.Amount, x.CurrencyCode)}（{status}）";
        }).ToList();
      }
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPut("{applicationId:guid}/payments/{paymentId:guid}")]
    [RequestSizeLimit(MaxDocumentSizeBytes + 1024 * 1024)]
    public async Task<ActionResult<StudentPaymentDTO>> ResubmitPayment(
      Guid applicationId,
      Guid paymentId,
      [FromForm] StudentPaymentSubmissionDTO request,
      CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var payment = application.Payments.FirstOrDefault(item => item.Id == paymentId);
      if (payment == null) return NotFound();
      if (payment.ReviewStatus == ConfirmedPaymentStatus) return BadRequest("已确认到账的记录不能修改。");
      var validationError = ValidatePayment(request, requireFile: false);
      if (validationError != null) return BadRequest(validationError);
      if (request.PaidToSchool) request.ReceivingAccount = null;
      if (request.PaidToSchool && request.SchoolNetAmount > request.Amount) return BadRequest("学校的中介金额不能大于学生付给学校的钱。");
      var accountError = request.PaidToSchool ? null : await ValidateReceivingAccountAsync(request.ReceivingAccount, payment.ReceivingAccount, cancellationToken);
      if (accountError != null) return BadRequest(accountError);
      var sha = request.File != null ? await MoneyFiles.HashAsync(request.File, cancellationToken) : payment.FileSha256;
      var warnings = await PaymentWarningsAsync(application, payment.Id, payment.PaymentGroupId, sha, request.Amount, request.CurrencyCode, request.PaidAt, cancellationToken);
      if (warnings.Count > 0 && !request.ConfirmWarnings) return Conflict(new { code = "warnings", warnings });

      PaymentFileResult? savedFile = null;
      if (request.File != null)
      {
        savedFile = await SavePaymentFileAsync(applicationId, paymentId, request.File, cancellationToken);
        if (savedFile.Error != null) return BadRequest(savedFile.Error);
      }

      var previousPath = payment.FilePath;
      var previousText = PaymentText(payment);
      var now = DateTime.UtcNow;
      payment.PayerName = request.PayerName.Trim();
      payment.PaymentType = request.PaymentType.Trim();
      payment.Amount = decimal.Round(request.Amount, 2);
      payment.CurrencyCode = request.CurrencyCode.Trim().ToUpperInvariant();
      payment.PaidAt = MoneyRights.ToMinute(request.PaidAt);
      payment.PaymentMethod = request.PaymentMethod.Trim();
      payment.ReceivingAccount = Limit(TrimToNull(request.ReceivingAccount), 150);
      payment.ReferenceNumber = Limit(TrimToNull(request.ReferenceNumber), 100);
      payment.Note = Limit(TrimToNull(request.Note), 500);
      payment.PaidToSchool = request.PaidToSchool;
      payment.SchoolNetAmount = request.PaidToSchool && request.SchoolNetAmount != null ? decimal.Round(request.SchoolNetAmount.Value, 2) : null;
      payment.FileSha256 = sha;
      payment.Warning = warnings.Count == 0 ? null : Limit(string.Join("；", warnings), 500);
      payment.ReviewStatus = PendingPaymentStatus;
      payment.SubmittedByUserId = await GetCurrentUserIdAsync();
      payment.SubmittedByName = CurrentUserName();
      payment.SubmittedAt = now;
      payment.ReviewedByUserId = null;
      payment.ReviewedByName = null;
      payment.ReviewedAt = null;
      payment.ReviewNote = null;
      payment.LastUpdated = now;
      application.LastUpdated = now;
      new ChangeLog(_context, User).Field(LogPayment, payment.Id.ToString(), application.Id, "修改收款", previousText, PaymentText(payment));
      if (savedFile != null)
      {
        payment.OriginalFileName = savedFile.OriginalFileName!;
        payment.StoredFileName = savedFile.StoredFileName!;
        payment.FilePath = savedFile.RelativePath!;
        payment.ContentType = savedFile.ContentType!;
        payment.SizeBytes = request.File!.Length;
      }

      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        if (savedFile != null) DeletePrivateFile(savedFile.RelativePath!);
        throw;
      }
      if (savedFile != null) DeletePrivateFile(previousPath);
      NotifyPaymentSubmitted(application, payment);
      return Ok(ToPaymentDto(payment));
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{applicationId:guid}/payments/{paymentId:guid}/confirm")]
    public async Task<ActionResult<StudentPaymentDTO>> ConfirmPayment(
      Guid applicationId,
      Guid paymentId,
      [FromBody] StudentPaymentReviewDTO? request,
      CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Receipts, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var payment = application.Payments.FirstOrDefault(item => item.Id == paymentId);
      if (payment == null) return NotFound();
      var error = await ConfirmCoreAsync(application, payment, request, cancellationToken);
      if (error != null) return error;
      await _context.SaveChangesAsync(cancellationToken);

      var paymentDto = ToPaymentDto(payment);
      var view = StudentView(application);
      if (view != null) _notifications.PaymentConfirmed(view, paymentDto, application.StudentUser);
      NotifyPaymentConfirmed(application, payment);
      return Ok(paymentDto);
    }

    /// <summary>
    /// Confirms every part of one transfer for several orders at once (user decision 2026-12-03). Only for yuan transfers; a
    /// foreign-currency transfer is confirmed part by part with the yuan of each.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("payments/group/{groupId:guid}/confirm")]
    public async Task<ActionResult<IList<StudentPaymentDTO>>> ConfirmPaymentGroup(Guid groupId, [FromBody] StudentPaymentReviewDTO? request, CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Receipts, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var applicationIds = await _context.StudentPayments.AsNoTracking()
        .Where(item => item.PaymentGroupId == groupId && item.ReviewStatus == PendingPaymentStatus)
        .Select(item => item.StudentApplicationId).Distinct().ToListAsync(cancellationToken);
      if (applicationIds.Count == 0) return BadRequest("这笔转账没有待确认的部分。");
      var applications = await BaseQuery().Where(item => applicationIds.Contains(item.Id)).ToListAsync(cancellationToken);
      var confirmed = new List<(StudentApplication Application, StudentPayment Payment)>();
      foreach (var application in applications)
      {
        if (!await CanAccessApplication(application, cancellationToken)) return StatusCode(403, "这笔转账里有你看不到的订单，请逐笔确认或请老板确认。");
        foreach (var payment in application.Payments.Where(item => item.PaymentGroupId == groupId && item.ReviewStatus == PendingPaymentStatus))
        {
          if (!payment.CurrencyCode.Equals("CNY", StringComparison.OrdinalIgnoreCase)) return BadRequest("外币转账请逐笔确认，并填写每笔实际到账的人民币。");
          var error = await ConfirmCoreAsync(application, payment, request, cancellationToken);
          if (error != null) return error;
          confirmed.Add((application, payment));
        }
      }
      await _context.SaveChangesAsync(cancellationToken);
      var result = new List<StudentPaymentDTO>();
      foreach (var (application, payment) in confirmed)
      {
        var paymentDto = ToPaymentDto(payment);
        result.Add(paymentDto);
        var view = StudentView(application);
        if (view != null) _notifications.PaymentConfirmed(view, paymentDto, application.StudentUser);
        NotifyPaymentConfirmed(application, payment);
      }
      return Ok(result);
    }

    /// <summary>
    /// Confirms one receipt without saving: checks it, then writes its ledger row, or for 学校直收 keeps the yuan value on the payment
    /// (no money reached the company). Nobody confirms their own submission, and closed months belong to the owner.
    /// </summary>
    private async Task<ActionResult?> ConfirmCoreAsync(StudentApplication application, StudentPayment payment, StudentPaymentReviewDTO? request, CancellationToken cancellationToken)
    {
      if (payment.ReviewStatus != PendingPaymentStatus) return BadRequest("只有待审核付款可以确认到账。");
      var selfError = MoneyRights.SelfCheck(User, payment.SubmittedByUserId, "收款");
      if (selfError != null) return StatusCode(403, selfError);
      var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, payment.PaidAt, cancellationToken);
      if (closedError != null) return StatusCode(403, closedError);
      var currency = payment.CurrencyCode.ToUpperInvariant();
      var cnyAmount = currency == "CNY" ? payment.Amount : request?.CnyAmount;
      if (cnyAmount is not > 0)
      {
        return BadRequest(payment.PaidToSchool ? "外币直付学校请填写折合人民币金额（按当天汇率）。" : "外币收款请填写实际到账的人民币金额。");
      }

      var now = DateTime.UtcNow;
      if (payment.PaidToSchool)
      {
        // 学校直收: the school has the money, so there is no cash ledger row; the yuan value counts as received. With its 中介金额
        // the school's part is recorded as paid and the rest as our 在校佣金 at that school (user decision 2026-12-03).
        payment.CnyAmount = decimal.Round(cnyAmount.Value, 2);
        payment.RateDate = currency == "CNY" ? null : (request?.RateDate?.Date ?? now.Date);
        payment.RateSource = currency == "CNY" ? null : Limit(TrimToNull(request?.RateSource) ?? "当天汇率", 50);
        if (payment.SchoolNetAmount != null) await ApplySchoolNetAsync(application, payment, cancellationToken);
      }
      else
      {
        // Finance requirement: a confirmed payment becomes a ledger row (LS-00001) that keeps the yuan amount and the rate it used.
        _context.LedgerEntries.Add(StudentReceipts.LedgerRow(application, payment, await NextLedgerNumberAsync(cancellationToken), cnyAmount.Value,
          request?.RateDate?.Date ?? now.Date, Limit(TrimToNull(request?.RateSource) ?? "实际到账", 50), Limit(TrimToNull(request?.Note), 500),
          await GetCurrentUserIdAsync(), CurrentUserName(), now));
      }
      new ChangeLog(_context, User) { Reason = TrimToNull(request?.Note) }
        .Field(LogPayment, payment.Id.ToString(), application.Id, "收款状态", $"待确认 · {PaymentText(payment)}",
          $"{(payment.PaidToSchool ? "已确认学生直付学校" : "已确认到账")} · {PaymentText(payment)}");
      payment.ReviewStatus = ConfirmedPaymentStatus;
      payment.ReviewedByUserId = await GetCurrentUserIdAsync();
      payment.ReviewedByName = CurrentUserName();
      payment.ReviewedAt = now;
      payment.ReviewNote = Limit(TrimToNull(request?.Note), 500);
      payment.LastUpdated = now;
      application.LastUpdated = now;
      return null;
    }

    /// <summary>What a school keeps for us from a student's direct payment, above its own price (FinanceBalance.Kind).</summary>
    public const string SchoolCollectedKind = "在校佣金";

    /// <summary>
    /// 学生直付学校 with its 中介金额 (user decision 2026-12-03): the order's school fee is recorded as paid from the student's money
    /// (a 付学校款 without slip or cash row: 定金 for a deposit, 尾款 for a balance, otherwise 全款), and what the student paid above it
    /// is our 在校佣金 at that school, saying which student and why. Yuan values are the receipt's, pro rata.
    /// </summary>
    private async Task ApplySchoolNetAsync(StudentApplication application, StudentPayment payment, CancellationToken cancellationToken,
      IReadOnlyCollection<SchoolPaymentRequest>? reopened = null)
    {
      var net = payment.SchoolNetAmount ?? 0;
      var cny = payment.CnyAmount ?? 0;
      var schoolCny = payment.Amount == 0 ? 0 : decimal.Round(cny * net / payment.Amount, 2);
      var studentName = $"{application.StudentFirstName} {application.StudentLastName}".Trim();
      var now = DateTime.UtcNow;
      var currency = payment.CurrencyCode.ToUpperInvariant();
      if (net > 0)
      {
        var schoolPayment = new SchoolPayment
        {
          Id = Guid.NewGuid(), StudentApplicationId = application.Id, Date = payment.PaidAt.Date,
          Stage = payment.PaymentType is "定金" or "尾款" ? payment.PaymentType : "全款",
          Amount = net, CurrencyCode = currency, CnyEstimate = schoolCny, CnyActual = schoolCny, RateDate = payment.RateDate,
          Account = "学生直付学校", StudentPaymentId = payment.Id,
          Note = Limit($"学生直接付给学校 {ChangeLog.Money(payment.Amount, currency)}，其中学校的中介金额 {ChangeLog.Money(net, currency)}", 500),
          CreatedByName = CurrentUserName(), CreatedAt = now,
        };
        _context.SchoolPayments.Add(schoolPayment);
        // The 付学校申请 for this fee is paid by the student's own money: it leaves the queue, so nobody transfers it again.
        bool Open(SchoolPaymentRequest x) => x.StudentApplicationId == application.Id && x.Stage == schoolPayment.Stage
          && x.CurrencyCode.Equals(currency, StringComparison.OrdinalIgnoreCase);
        var request = reopened?.FirstOrDefault(Open);
        if (request == null)
        {
          var pending = await _context.SchoolPaymentRequests.Where(x => x.StudentApplicationId == application.Id && x.Status == "Pending").ToListAsync(cancellationToken);
          request = pending.FirstOrDefault(Open);
        }
        if (request != null)
        {
          request.Status = "Paid";
          request.SchoolPaymentId = schoolPayment.Id;
          request.ReviewedByName = "学生直付学校";
          request.ReviewedAt = now;
        }
      }
      var commission = payment.Amount - net;
      if (commission > 0)
      {
        _context.FinanceBalances.Add(new FinanceBalance
        {
          Id = Guid.NewGuid(), Number = await NextBalanceNumberAsync(cancellationToken), Kind = SchoolCollectedKind,
          Holder = Limit(application.School?.Name ?? "学校", 150)!, StudentApplicationId = application.Id, StudentPaymentId = payment.Id,
          CurrencyCode = currency, OriginalAmount = commission, CnyValue = cny - schoolCny, Date = payment.PaidAt.Date,
          Note = Limit($"{application.OrderNumber} {studentName}".Trim() + $"：学生直付学校 {ChangeLog.Money(payment.Amount, currency)}（{payment.PaymentType}）"
            + $" − 学校中介金额 {ChangeLog.Money(net, currency)} = 在校佣金 {ChangeLog.Money(commission, currency)}".Trim(), 500),
          CreatedByName = CurrentUserName(), CreatedAt = now,
        });
      }
    }

    /// <summary>
    /// Fills in or corrects the 中介金额 of a 学生直付学校 receipt (user decision 2026-12-03), also after it was confirmed: the
    /// automatic 付学校款 and 在校佣金 are made again from it, unless that 在校佣金 was already used or sent to us.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{applicationId:guid}/payments/{paymentId:guid}/school-net")]
    public async Task<ActionResult<StudentApplicationDTO>> SetSchoolNet(Guid applicationId, Guid paymentId, [FromBody] SchoolNetDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var payment = application.Payments.FirstOrDefault(item => item.Id == paymentId);
      if (payment == null) return NotFound();
      if (!payment.PaidToSchool) return BadRequest("只有学生直接付给学校的付款才填中介金额。");
      var net = decimal.Round(request.SchoolNetAmount, 2);
      if (net > payment.Amount) return BadRequest($"中介金额不能大于学生付给学校的 {ChangeLog.Money(payment.Amount, payment.CurrencyCode)}。");
      if (net == payment.SchoolNetAmount) return Ok(ToDto(application, includeInternalNotes: true));
      var confirmed = payment.ReviewStatus == ConfirmedPaymentStatus;
      List<SchoolPaymentRequest>? reopened = null;
      if (confirmed)
      {
        var closedError = await MoneyRights.ClosedMonthCheckAsync(_context, User, payment.PaidAt, cancellationToken);
        if (closedError != null) return StatusCode(403, closedError);
        var balances = await _context.FinanceBalances.Include(x => x.Uses).Where(x => x.StudentPaymentId == payment.Id).ToListAsync(cancellationToken);
        if (balances.Any(x => x.Uses.Count > 0))
        {
          return BadRequest("这笔在校佣金已经用过（抵扣了学校款或学校已打回），不能再改中介金额；请先删掉那次使用。");
        }
        _context.FinanceBalances.RemoveRange(balances);
        var automatic = await _context.SchoolPayments.Where(x => x.StudentPaymentId == payment.Id).ToListAsync(cancellationToken);
        var automaticIds = automatic.Select(x => x.Id).ToList();
        // Its 付学校申请 goes back to the queue unless the new amount pays it again.
        reopened = await _context.SchoolPaymentRequests.Where(x => x.SchoolPaymentId != null && automaticIds.Contains(x.SchoolPaymentId.Value)).ToListAsync(cancellationToken);
        foreach (var queued in reopened)
        {
          queued.Status = "Pending";
          queued.SchoolPaymentId = null;
          queued.ReviewedByName = null;
          queued.ReviewedAt = null;
        }
        _context.SchoolPayments.RemoveRange(automatic);
      }
      new ChangeLog(_context, User).Field(LogPayment, payment.Id.ToString(), application.Id, "学校中介金额",
        payment.SchoolNetAmount == null ? null : ChangeLog.Money(payment.SchoolNetAmount.Value, payment.CurrencyCode), ChangeLog.Money(net, payment.CurrencyCode));
      payment.SchoolNetAmount = net;
      payment.LastUpdated = DateTime.UtcNow;
      if (confirmed) await ApplySchoolNetAsync(application, payment, cancellationToken, reopened);
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(application, includeInternalNotes: true));
    }

    /// <summary>Balance numbers handed out in this request but not saved yet count too (several parts of one transfer).</summary>
    private async Task<string> NextBalanceNumberAsync(CancellationToken cancellationToken)
    {
      var saved = await OrderNumbers.NextAsync(_context.FinanceBalances.Select(x => (string?)x.Number), "BAL-", 4, cancellationToken);
      var pending = _context.ChangeTracker.Entries<FinanceBalance>().Where(x => x.State == EntityState.Added).Select(x => (string?)x.Entity.Number).ToList();
      return pending.Count == 0 ? saved : OrderNumbers.Next(pending.Append(saved), "BAL-", 4);
    }

    /// <summary>
    /// Ledger numbers handed out in this request but not saved yet count too, so confirming several parts of one transfer at
    /// once gives each its own LS number.
    /// </summary>
    private Task<string> NextLedgerNumberAsync(CancellationToken cancellationToken) => StudentReceipts.NextLedgerNumberAsync(_context, cancellationToken);

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{applicationId:guid}/payments/{paymentId:guid}/return")]
    public async Task<ActionResult<StudentPaymentDTO>> ReturnPayment(
      Guid applicationId,
      Guid paymentId,
      [FromBody] ReturnStudentPaymentReviewDTO request,
      CancellationToken cancellationToken)
    {
      if (!await MoneyRights.CanAsync(_context, User, MoneyRights.Receipts, cancellationToken)) return StatusCode(403, MoneyRights.Denied);
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var payment = application.Payments.FirstOrDefault(item => item.Id == paymentId);
      if (payment == null) return NotFound();
      if (payment.ReviewStatus != PendingPaymentStatus) return BadRequest("只有待审核付款可以退回修改。");
      var reason = TrimToNull(request.Reason);
      if (reason == null) return BadRequest("请填写退回原因。");

      var now = DateTime.UtcNow;
      new ChangeLog(_context, User) { Reason = reason }
        .Field(LogPayment, payment.Id.ToString(), application.Id, "收款状态", $"待确认 · {PaymentText(payment)}", $"退回修改 · {PaymentText(payment)}");
      payment.ReviewStatus = ReturnedPaymentStatus;
      payment.ReviewedByUserId = await GetCurrentUserIdAsync();
      payment.ReviewedByName = CurrentUserName();
      payment.ReviewedAt = now;
      payment.ReviewNote = Limit(reason, 500);
      payment.LastUpdated = now;
      application.LastUpdated = now;
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.Payment(payment.Id), User);
      _notifier.Send(Recipients.Users(payment.SubmittedByUserId), new Notice(NoticeCategory.Money, "payment-returned",
        $"{NoticeText.Order(application)} 的收款被退回修改：{NoticeText.Money(payment.Amount, payment.CurrencyCode)}",
        NoticeText.Reason(reason), AdminLinks.OrderPayment(application.Id, payment.Id)), User);
      return Ok(ToPaymentDto(payment));
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpDelete("{applicationId:guid}/payments/{paymentId:guid}")]
    public async Task<IActionResult> DeletePayment(Guid applicationId, Guid paymentId, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var payment = application.Payments.FirstOrDefault(item => item.Id == paymentId);
      if (payment == null) return NotFound();
      if (payment.ReviewStatus == ConfirmedPaymentStatus) return BadRequest("已确认到账的记录不能删除。");

      var path = payment.FilePath;
      new ChangeLog(_context, User).Field(LogPayment, payment.Id.ToString(), application.Id, "删除收款", PaymentText(payment), null);
      _context.StudentPayments.Remove(payment);
      application.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      DeletePrivateFile(path);
      _notifier.Resolve(Topics.Payment(paymentId), User);
      return NoContent();
    }

    [HttpGet("{applicationId:guid}/payments/{paymentId:guid}/receipt")]
    public async Task<IActionResult> DownloadPaymentReceipt(Guid applicationId, Guid paymentId, CancellationToken cancellationToken)
    {
      var payment = await _context.StudentPayments.AsNoTracking()
        .Include(item => item.StudentApplication)
        .FirstOrDefaultAsync(item => item.Id == paymentId && item.StudentApplicationId == applicationId, cancellationToken);
      if (payment?.StudentApplication == null) return NotFound();

      if (User.IsInRole("Staff") || User.IsInRole("Manager"))
      {
        if (!await CanAccessApplication(payment.StudentApplication, cancellationToken)) return Forbid();
      }
      else if (!User.IsInRole("Admin"))
      {
        var userId = await GetCurrentUserIdAsync();
        if (!User.IsInRole("Student") || userId != payment.StudentApplication.StudentUserId ||
            payment.ReviewStatus != ConfirmedPaymentStatus || !payment.IsVisibleToStudent) return Forbid();
      }

      var path = ResolvePrivateDocumentPath(payment.FilePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, payment.ContentType, payment.OriginalFileName, enableRangeProcessing: true);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/submit-review")]
    public async Task<ActionResult<StudentApplicationDTO>> SubmitForReview(
      Guid id,
      [FromBody] SubmitStudentApplicationReviewDTO request,
      CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      if (application.ReviewStatus != DraftReviewStatus) return BadRequest("只有草稿可以提交审核。");
      // Red flags block the registration phase (user decision 2026-12-02): fix them or accept them as checked in 学生服务.
      if (RegistrationPhase.Contains(application.Status))
      {
        await _context.Entry(application).Collection(x => x.Submissions).LoadAsync(cancellationToken);
        var open = OrderChecks.Open(application, returning: false);
        if (open.Count > 0)
        {
          return BadRequest("提交审核前请先处理标红项（资料与付款 → 学生服务：改好，或确认无误后点“已核对”）：" + string.Join("；", open.Select(x => x.Text)));
        }
      }

      // An empty summary is written from the changes the student will see (user request 2026-12-03: no typing needed).
      var summary = TrimToNull(request.ChangeSummary) ?? StudentChangeList.Summary(ToDto(application, includeInternalNotes: true).PendingChanges.ToList());
      application.ChangeSummary = summary.Length <= 500 ? summary : summary[..500];
      application.ReviewStatus = PendingReviewStatus;
      application.SubmittedByUserId = await GetCurrentUserIdAsync();
      application.SubmittedByName = CurrentUserName();
      application.SubmittedAt = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      NotifyReviewSubmitted(application);
      return Ok(ToDto(application, includeInternalNotes: true));
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/publish")]
    public async Task<ActionResult<StudentApplicationDTO>> Publish(
      Guid id,
      [FromBody] PublishStudentApplicationDTO? request,
      CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanReviewApplicationAsync(application, cancellationToken)) return Forbid();
      if (application.ReviewStatus != DraftReviewStatus && application.ReviewStatus != PendingReviewStatus)
      {
        return BadRequest("只有草稿或待审核档案可以发布。");
      }
      var reviewedSubmitter = application.ReviewStatus == PendingReviewStatus ? application.SubmittedByUserId : null;

      if (application.ReviewStatus == DraftReviewStatus)
      {
        var summary = TrimToNull(request?.ChangeSummary) ?? StudentChangeList.Summary(ToDto(application, includeInternalNotes: true).PendingChanges.ToList());
        application.ChangeSummary = summary.Length <= 500 ? summary : summary[..500];
        application.SubmittedByUserId = await GetCurrentUserIdAsync();
        application.SubmittedByName = CurrentUserName();
        application.SubmittedAt = DateTime.UtcNow;
      }

      var now = DateTime.UtcNow;
      var previousSnapshotJson = application.PublishedSnapshotJson;
      application.PublishedByUserId = await GetCurrentUserIdAsync();
      application.PublishedByName = CurrentUserName();
      application.PublishedAt = now;
      application.PublishedSnapshotJson = CreatePublishedSnapshot(application, now);
      application.ReviewStatus = PublishedReviewStatus;
      application.LastUpdated = now;
      // Syncing never emails or WeChats the student (user decision 2026-12-04): what changed waits in 提醒学生.
      StudentNotice.Published(application, previousSnapshotJson);
      var waiting = StudentNotice.Lines(application).Count > 0 && application.StudentUserId != null;

      var pendingDeletions = application.Documents.Where(document => document.IsPendingDeletion).ToList();
      _context.StudentApplicationDocuments.RemoveRange(pendingDeletions);
      await _context.SaveChangesAsync(cancellationToken);
      foreach (var document in pendingDeletions)
      {
        var path = ResolvePrivateDocumentPath(document.FilePath);
        if (System.IO.File.Exists(path)) System.IO.File.Delete(path);
      }

      _notifier.Resolve(Topics.OrderReview(application.Id), User);
      _notifier.Send(
        Recipients.Combine(Recipients.Users(reviewedSubmitter), Recipients.Users(application.ConsultantUserId, application.AssistantUserId)),
        new Notice(NoticeCategory.Review, "order-published",
          reviewedSubmitter != null
            ? $"{NoticeText.Order(application)} 的档案修改已审核通过，已同步给学生" + (waiting ? "，还没提醒学生" : "")
            : $"{NoticeText.Order(application)} 的档案已同步给学生" + (waiting ? "，还没提醒学生" : ""),
          application.ChangeSummary, AdminLinks.Order(application.Id)), User);

      return Ok(ToDto(application, includeInternalNotes: true));
    }

    /// <summary>
    /// 提醒学生 (user decision 2026-12-04): tells the student what they can already see but were not told, by the channels the employee
    /// picked. Anyone who works on the order may send it; the content was reviewed when it was synced.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/student-notice")]
    public async Task<ActionResult<StudentNoticeResultDTO>> SendStudentNotice(Guid id, [FromBody] SendStudentNoticeDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      if (!request.Email && !request.WeChat) return BadRequest("请选择发邮件或发微信。");
      var lines = StudentNotice.Lines(application);
      if (lines.Count == 0) return BadRequest("没有要提醒学生的变化，可能别人已经提醒过了。");
      if (application.StudentUser == null) return BadRequest("学生还没有账号，系统发不了提醒。请用微信或电话告诉学生，然后点“已自己告诉学生”。");
      var view = StudentView(application) ?? WorkingView(application);
      var result = _notifications.OrderNotice(view, StudentNotice.IsFirst(application), lines, application.StudentUser, new NoticeChannels(request.Email, request.WeChat));
      if (!result.Sent) return BadRequest(result.Note ?? "提醒没有发出去。");
      StudentNotice.Done(application, CurrentUserName(), result.How);
      new ChangeLog(_context, User).Field(LogApplication, application.Id.ToString(), application.Id, "提醒学生", null,
        $"{result.How}：{string.Join("；", lines)}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new StudentNoticeResultDTO { Application = ToDto(application, includeInternalNotes: true), How = result.How, Note = result.Note });
    }

    /// <summary>不用提醒 / 已自己告诉学生: the waiting notice is set aside without a message from the system.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/student-notice/skip")]
    public async Task<ActionResult<StudentApplicationDTO>> SkipStudentNotice(Guid id, [FromBody] SkipStudentNoticeDTO? request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var lines = StudentNotice.Lines(application);
      if (lines.Count == 0) return Ok(ToDto(application, includeInternalNotes: true));
      var how = request?.ToldInPerson == true ? "已自己告诉学生" : "不用提醒";
      StudentNotice.Done(application, CurrentUserName(), how);
      new ChangeLog(_context, User).Field(LogApplication, application.Id.ToString(), application.Id, "提醒学生", null,
        $"{how}：{string.Join("；", lines)}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(application, includeInternalNotes: true));
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/return-to-draft")]
    public async Task<ActionResult<StudentApplicationDTO>> ReturnToDraft(
      Guid id,
      [FromBody] ReturnStudentApplicationReviewDTO request,
      CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanReviewApplicationAsync(application, cancellationToken)) return Forbid();
      if (application.ReviewStatus != PendingReviewStatus) return BadRequest("只有待审核档案可以退回。");

      application.ReviewStatus = DraftReviewStatus;
      var normalizedReason = TrimToNull(request.Reason);
      if (normalizedReason != null)
      {
        application.ChangeSummary = $"{application.ChangeSummary ?? "待审核修改"}｜{(SeesAllStudents() ? "管理" : "主顾问")}退回：{normalizedReason}";
        if (application.ChangeSummary.Length > 500) application.ChangeSummary = application.ChangeSummary[..500];
      }
      application.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.OrderReview(application.Id), User);
      _notifier.Send(Recipients.Users(application.SubmittedByUserId), new Notice(NoticeCategory.Review, "order-returned",
        $"{NoticeText.Order(application)} 的档案修改被退回", NoticeText.Reason(normalizedReason),
        AdminLinks.Order(application.Id, "sync")), User);
      return Ok(ToDto(application, includeInternalNotes: true));
    }

    [HttpGet("{applicationId:guid}/documents/{documentId:guid}")]
    public async Task<IActionResult> DownloadDocument(Guid applicationId, Guid documentId, CancellationToken cancellationToken)
    {
      var document = await _context.StudentApplicationDocuments.AsNoTracking().Include(x => x.StudentApplication)
        .FirstOrDefaultAsync(x => x.Id == documentId && x.StudentApplicationId == applicationId, cancellationToken);
      if (document?.StudentApplication == null) return NotFound();

      if (User.IsInRole("Staff") || User.IsInRole("Manager"))
      {
        if (!await CanAccessApplication(document.StudentApplication, cancellationToken)) return Forbid();
      }
      else if (!User.IsInRole("Admin"))
      {
        var userId = await GetCurrentUserIdAsync();
        if (!User.IsInRole("Student") || userId != document.StudentApplication.StudentUserId ||
            !IsDocumentPublishedToStudent(document.StudentApplication, document)) return Forbid();
      }

      var path = ResolvePrivateDocumentPath(document.FilePath);
      if (!System.IO.File.Exists(path)) return NotFound();
      return PhysicalFile(path, document.ContentType, document.OriginalFileName, enableRangeProcessing: true);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpDelete("{applicationId:guid}/documents/{documentId:guid}")]
    public async Task<IActionResult> DeleteDocument(Guid applicationId, Guid documentId, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      var document = application.Documents.FirstOrDefault(item => item.Id == documentId && !item.IsPendingDeletion);
      if (document == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      if (MainConsultantDocumentTypes.Contains(document.DocumentType) && await IsAssistantAsync()) return StatusCode(StatusCodes.Status403Forbidden, MainConsultantDocumentMessage);

      EnsurePublishedSnapshot(application);
      document.IsPendingDeletion = true;
      application.LastUpdated = DateTime.UtcNow;
      MarkDraft(application);
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    /// <summary>
    /// Shows a file to the student or keeps it for employees (user decision 2026-12-03): any time, not only at upload. Showing puts
    /// the order back in draft and reaches the student with the sync; hiding works at once (StudentView), so it needs no sync.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{applicationId:guid}/documents/{documentId:guid}/visibility")]
    public async Task<ActionResult<StudentApplicationDTO>> SetDocumentVisibility(Guid applicationId, Guid documentId, [FromBody] DocumentVisibilityDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(item => item.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      var document = application.Documents.FirstOrDefault(item => item.Id == documentId && !item.IsPendingDeletion);
      if (document == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      if (document.IsVisibleToStudent == request.IsVisibleToStudent) return Ok(ToDto(application, includeInternalNotes: true));
      if (request.IsVisibleToStudent && LooksLikeAgencyFile(document.OriginalFileName, document.DisplayName)) return BadRequest(AgencyFileMessage);
      EnsurePublishedSnapshot(application);
      new ChangeLog(_context, User).Field(LogApplication, application.Id.ToString(), application.Id, $"文件 {document.DisplayName}",
        document.IsVisibleToStudent ? "学生可见" : "仅员工可见", request.IsVisibleToStudent ? "学生可见" : "仅员工可见");
      document.IsVisibleToStudent = request.IsVisibleToStudent;
      application.LastUpdated = DateTime.UtcNow;
      if (request.IsVisibleToStudent) MarkDraft(application);
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(application, includeInternalNotes: true));
    }

    /// <summary>
    /// The order's 学生能看到 switches from the order window (user request 2026-12-04: "针对每一个学生可以设置权限"). Turning a section
    /// off works at once for everyone who works on the order (StudentView). Turning one on works at once for a reviewer of the order
    /// (管理, the owner, its 主顾问); a 助理顾问's change waits for the review like any edit.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/student-sections")]
    public async Task<ActionResult<StudentApplicationDTO>> SetStudentSections(Guid id, [FromBody] StudentSectionsDTO request, CancellationToken cancellationToken)
    {
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var hidden = JoinHiddenSections(request.HiddenSections);
      if (hidden == application.StudentHiddenSections) return Ok(ToDto(application, includeInternalNotes: true));

      EnsurePublishedSnapshot(application);
      new ChangeLog(_context, User).Field(LogApplication, application.Id.ToString(), application.Id, "学生能看到",
        HiddenSectionsText(application.StudentHiddenSections), HiddenSectionsText(hidden));
      application.StudentHiddenSections = hidden;
      application.LastUpdated = DateTime.UtcNow;

      var published = DeserializeSnapshot(application.PublishedSnapshotJson);
      if (published != null)
      {
        var shownBefore = SplitHiddenSections(JoinHiddenSections(published.StudentHiddenSections));
        var turnsOn = shownBefore.Except(SplitHiddenSections(hidden)).Any();
        if (await CanReviewApplicationAsync(application, cancellationToken))
        {
          var studentBeforeJson = application.PublishedSnapshotJson;
          published.StudentHiddenSections = SplitHiddenSections(hidden);
          application.PublishedSnapshotJson = JsonSerializer.Serialize(published);
          if (turnsOn) StudentNotice.Published(application, studentBeforeJson);
        }
        else if (turnsOn)
        {
          MarkDraft(application);
        }
      }
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(application, includeInternalNotes: true));
    }

    /// <summary>
    /// An order file whose name points to an agency invoice, a commission sheet or a payment to the school is never shown to the
    /// student (user report 2026-12-04: "怕不小心给学生看到中介发票就完蛋了"). Agency invoices belong in 付学校款, which students never
    /// see. Same words as looksLikeAgencyFile in the order page.
    /// </summary>
    // English, Korean and Japanese too (user note 2026-12-04: "很多都是英文"): schools name these files Agent Invoice, Commission
    // Statement, NET Price List, 커미션 or 手数料. "comm" and "net" count only as whole words (not community, internet, network).
    // No lookbehind, so the same pattern runs in older WeChat browsers on the order page.
    private static readonly Regex AgencyFileWords = new(
      @"中介|代理|佣金|返佣|回佣|提成|付学校|结算单|底价|同行价|agen[tc]|commission|rebate|incentive|kickback|payable|(^|[^a-z])comm([^a-z]|$)|(^|[^a-z])nett?[\s_.-]*(price|rate|fee|amount|total|tuition|cost)|(^|[^a-z])nett([^a-z]|$)|에이전|커미션|수수료|정산|エージェント|手数料|コミッション",
      RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    private const string AgencyFileMessage = "这个文件名像中介发票或佣金单，不能给学生看。中介发票请放在“费用付款 → 付学校款”里，那里学生永远看不到；不是的话请改个文件名再传。";

    internal static bool LooksLikeAgencyFile(params string?[] names) =>
      names.Any(name => !string.IsNullOrWhiteSpace(name) && AgencyFileWords.IsMatch(name));

    private IQueryable<StudentApplication> BaseQuery() => _context.StudentApplications
      .Include(x => x.StudentUser).Include(x => x.School).Include(x => x.StudentProfile).Include(x => x.ReferralAgent).Include(x => x.Documents).Include(x => x.Payments).ThenInclude(x => x.Refunds)
      .Include(x => x.Submissions).Include(x => x.Changes).AsSplitQuery();

    private async Task<string?> GetCurrentUserIdAsync()
    {
      var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
      if (!string.IsNullOrWhiteSpace(id)) return id;
      var email = User.FindFirstValue(ClaimTypes.Email);
      return string.IsNullOrWhiteSpace(email) ? null : (await _userManager.FindByEmailAsync(email))?.Id;
    }

    private Task<bool> CanManageStudents(Guid schoolId, CancellationToken cancellationToken) =>
      _permissions.HasAsync(User, schoolId, StaffPermissionScopes.Students, cancellationToken);

    /// <summary>
    /// Once 管理 has set up the standard receiving accounts, every payment must name one of the active ones; a payment that already
    /// has a name may keep it. Before any account is set up the field stays optional free text, as before.
    /// </summary>
    private async Task<string?> ValidateReceivingAccountAsync(string? requested, string? current, CancellationToken cancellationToken)
    {
      var active = await _context.ReceivingAccounts.AsNoTracking().Where(x => x.Active).Select(x => x.Name).ToListAsync(cancellationToken);
      if (active.Count == 0) return null;
      var name = TrimToNull(requested);
      if (name == null) return "请选择收款账户。";
      if (active.Contains(name) || (current != null && name == current)) return null;
      return "收款账户必须从列表中选择。";
    }

    /// <summary>
    /// Fills blank details of existing records from the consultants' WeCom registration table (已报名未入学登记表, owner request
    /// 2026-12-02): phone, email, visa status and the student record's gender, birth date and emergency contact. Only empty
    /// fields are filled, nothing is overwritten, every filled field is logged, and a record whose own fields changed becomes a
    /// draft to publish as usual. Owner only, because it skips the usual form checks (phone and passport name required).
    /// </summary>
    [Authorize(Roles = "Admin")]
    [HttpPost("registration-sync")]
    public async Task<ActionResult<RegistrationSyncResultDTO>> RegistrationSync([FromBody] List<RegistrationSyncItemDTO> items, CancellationToken cancellationToken)
    {
      if (items == null || items.Count == 0 || items.Count > 300) return BadRequest("请提供 1 到 300 条记录。");
      var result = new RegistrationSyncResultDTO();
      var log = new ChangeLog(_context, User) { Reason = "同步顾问登记表（只补空白）" };
      void Count(string field) => result.Filled[field] = result.Filled.GetValueOrDefault(field) + 1;

      foreach (var item in items)
      {
        var application = await _context.StudentApplications.FirstOrDefaultAsync(x => x.Id == item.ApplicationId, cancellationToken);
        if (application == null) { result.Missing.Add(item.ApplicationId); continue; }
        EnsurePublishedSnapshot(application);
        var changed = false;
        var phone = Limit(TrimToNull(item.Phone), 32);
        var email = Limit(TrimToNull(item.Email)?.ToLowerInvariant(), 256);
        var visa = TrimToNull(item.VisaStatus);

        if (phone != null && string.IsNullOrWhiteSpace(application.StudentPhone))
        {
          log.Field(LogApplication, application.Id.ToString(), application.Id, "联系电话", null, phone);
          application.StudentPhone = phone;
          changed = true; Count("联系电话");
        }
        if (email != null && string.IsNullOrWhiteSpace(application.StudentEmail) && application.StudentUserId == null)
        {
          log.Field(LogApplication, application.Id.ToString(), application.Id, "邮箱", null, email);
          application.StudentEmail = email;
          changed = true; Count("邮箱");
        }
        if (visa != null && AllowedVisaStatuses.Contains(visa) && NormalizeVisaStatus(application.VisaStatus) == "未确认" && visa != "未确认")
        {
          log.Field(LogApplication, application.Id.ToString(), application.Id, "签证状态", application.VisaStatus, visa);
          application.VisaStatus = visa;
          changed = true; Count("签证状态");
        }

        if (application.ConsultantUserId == null && (TrimToNull(item.ConsultantUserId) != null || TrimToNull(item.AssistantUserId) != null))
        {
          var links = await ResolveEmployeeLinksAsync(item.ConsultantUserId, application.AssistantUserId ?? item.AssistantUserId, linkSelfWhenEmpty: false,
            cancellationToken, application.ConsultantUserId, application.AssistantUserId);
          if (links.Error == null && links.ConsultantUserId != null)
          {
            log.Field(LogApplication, application.Id.ToString(), application.Id, "负责顾问", null, await EmployeeNameAsync(links.ConsultantUserId));
            application.ConsultantUserId = links.ConsultantUserId;
            if (application.AssistantUserId == null && links.AssistantUserId != null)
            {
              log.Field(LogApplication, application.Id.ToString(), application.Id, "助理顾问", null, await EmployeeNameAsync(links.AssistantUserId));
              application.AssistantUserId = links.AssistantUserId;
            }
            changed = true; Count("负责顾问");
          }
        }

        var profileChanged = false;
        var profile = application.StudentProfileId == null ? null
          : await _context.StudentProfiles.FirstOrDefaultAsync(x => x.Id == application.StudentProfileId, cancellationToken);
        if (profile != null)
        {
          void Fill(string label, string? current, string? value, Action<string> set)
          {
            if (value == null || !string.IsNullOrWhiteSpace(current)) return;
            log.Field("StudentProfile", profile.Id.ToString(), null, label, null, value);
            set(value);
            profileChanged = true; Count("档案" + label);
          }
          Fill("联系电话", profile.Phone, phone, v => profile.Phone = v);
          Fill("邮箱", profile.Email, email, v => profile.Email = v);
          var gender = TrimToNull(item.Gender);
          Fill("性别", profile.Gender, gender is "男" or "女" ? gender : null, v => profile.Gender = v);
          Fill("紧急联系人", profile.EmergencyContactName, Limit(TrimToNull(item.EmergencyContactName), 100), v => profile.EmergencyContactName = v);
          Fill("紧急联系电话", profile.EmergencyContactPhone, Limit(TrimToNull(item.EmergencyContactPhone), 32), v => profile.EmergencyContactPhone = v);
          if (item.BirthDate is { } birth && profile.BirthDate == null && birth.Year is > 1920 and < 2030)
          {
            log.Field("StudentProfile", profile.Id.ToString(), null, "出生日期", null, ChangeLog.Date(birth.Date));
            profile.BirthDate = birth.Date;
            profileChanged = true; Count("档案出生日期");
          }
          if (profileChanged) profile.LastUpdated = DateTime.UtcNow;
        }

        if (changed)
        {
          application.LastUpdated = DateTime.UtcNow;
          MarkDraft(application);
        }
        if (changed || profileChanged) result.Updated++;
      }

      await _context.SaveChangesAsync(cancellationToken);
      return Ok(result);
    }

    /// <summary>The <see cref="ImportedIssue.Sheet"/> of 待顾问确认 items.</summary>
    public const string OrderCheckSheet = "订单核对";

    /// <summary>The employees in an online order's commission split.</summary>
    public static IEnumerable<string> OnlineSplitUserIds(string? json)
    {
      if (string.IsNullOrWhiteSpace(json)) return Array.Empty<string>();
      try
      {
        return (JsonSerializer.Deserialize<List<CommissionSplitDTO>>(json, new JsonSerializerOptions(JsonSerializerDefaults.Web)) ?? new())
          .Select(x => x.UserId).Where(x => !string.IsNullOrWhiteSpace(x)).ToList();
      }
      catch (JsonException) { return Array.Empty<string>(); }
    }

    /// <summary>
    /// Asks an order's 顾问 to confirm something (owner request 2026-12-04), such as a name or a date the registration list gives
    /// differently. Each item is shown in 异常待办 as 待顾问确认 to the order's 主顾问 and 助理顾问 (and any employee named), who get a
    /// reminder; it stays until one of them confirms it with a note. The same open question on the same order is not asked twice.
    /// </summary>
    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("order-checks")]
    public async Task<ActionResult<IList<ConsultantCheckResultDTO>>> CreateOrderChecks([FromBody] List<ConsultantCheckDTO> items, CancellationToken cancellationToken)
    {
      if (items == null || items.Count == 0 || items.Count > 200) return BadRequest("请提供 1 到 200 条待确认。");
      var now = DateTime.UtcNow;
      var results = new List<ConsultantCheckResultDTO>();
      var notices = new List<(RecipientQuery To, string Title, ImportedIssue Check, string Link)>();
      foreach (var item in items)
      {
        var type = Limit(TrimToNull(item.IssueType), 80);
        var message = Limit(TrimToNull(item.Message), 1000);
        var result = new ConsultantCheckResultDTO { ApplicationId = item.ApplicationId, OnlineOrderId = item.OnlineOrderId, UserId = item.UserId };
        results.Add(result);
        if (type == null || message == null) { result.Skipped = "缺类型或说明"; continue; }
        var also = Recipients.Users(item.AlsoNotifyUserIds.Where(x => !string.IsNullOrWhiteSpace(x)).Distinct().ToArray());
        ImportedIssue check;
        if (item.ApplicationId is Guid applicationId)
        {
          var application = await _context.StudentApplications.FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
          if (application == null) { result.Skipped = "订单不存在"; continue; }
          if (await _context.ImportedIssues.AnyAsync(x => x.Sheet == OrderCheckSheet && !x.Resolved && x.StudentApplicationId == application.Id
            && x.IssueType == type && x.Suggestion == message, cancellationToken)) { result.Skipped = "已有同样的待确认"; continue; }
          check = new ImportedIssue
          {
            Id = Guid.NewGuid(), Sheet = OrderCheckSheet, Reference = application.OrderNumber,
            StudentName = Limit($"{application.StudentFirstName} {application.StudentLastName}".Trim(), 120),
            IssueType = type, Suggestion = message, Status = "待顾问确认", StudentApplicationId = application.Id, ImportedAt = now,
          };
          new ChangeLog(_context, User).Field(LogApplication, application.Id.ToString(), application.Id, "待顾问确认", null, $"{type}：{message}");
          notices.Add((Recipients.Combine(Recipients.OrderTeam(application.ConsultantUserId, application.AssistantUserId), also),
            $"{NoticeText.Order(application)} 有信息请你确认", check, AdminLinks.OrderChecks));
        }
        else if (item.OnlineOrderId is Guid onlineId)
        {
          // An online order (owner request 2026-12-04): its 负责顾问, 助理 and everyone in its commission split are asked.
          var online = await _context.OnlineOrders.Include(x => x.StudentProfile).FirstOrDefaultAsync(x => x.Id == onlineId, cancellationToken);
          if (online == null) { result.Skipped = "订单不存在"; continue; }
          if (await _context.ImportedIssues.AnyAsync(x => x.Sheet == OrderCheckSheet && !x.Resolved && x.OnlineOrderId == online.Id
            && x.IssueType == type && x.Suggestion == message, cancellationToken)) { result.Skipped = "已有同样的待确认"; continue; }
          check = new ImportedIssue
          {
            Id = Guid.NewGuid(), Sheet = OrderCheckSheet, Reference = online.OrderNumber,
            StudentName = Limit(online.StudentProfile == null ? null : StudentProfilesController.DisplayName(online.StudentProfile), 120),
            IssueType = type, Suggestion = message, Status = "待顾问确认", OnlineOrderId = online.Id, ImportedAt = now,
          };
          var team = new List<string?> { online.ConsultantUserId, online.AssistantUserId };
          team.AddRange(OnlineSplitUserIds(online.CommissionSplitsJson));
          notices.Add((Recipients.Combine(Recipients.Users(team.ToArray()), also), $"线上订单 {online.OrderNumber} {check.StudentName} 有信息请你确认", check,
            AdminLinks.OrderChecks));
        }
        else
        {
          // No order in the backend yet: the question goes to the named employee (should an order be made?).
          var userId = TrimToNull(item.UserId);
          if (userId == null || await _userManager.FindByIdAsync(userId) == null) { result.Skipped = "没有订单时请指定要问的员工"; continue; }
          var student = Limit(TrimToNull(item.StudentName), 120);
          if (await _context.ImportedIssues.AnyAsync(x => x.Sheet == OrderCheckSheet && !x.Resolved && x.AssignedUserId == userId
            && x.StudentApplicationId == null && x.OnlineOrderId == null && x.IssueType == type && x.Suggestion == message, cancellationToken))
          { result.Skipped = "已有同样的待确认"; continue; }
          check = new ImportedIssue
          {
            Id = Guid.NewGuid(), Sheet = OrderCheckSheet, StudentName = student, IssueType = type, Suggestion = message, Status = "待顾问确认",
            AssignedUserId = userId, ImportedAt = now,
          };
          notices.Add((Recipients.Combine(Recipients.Users(userId), also), $"{student ?? "学生"} 有信息请你确认", check, AdminLinks.OrderChecks));
        }
        _context.ImportedIssues.Add(check);
        result.CheckId = check.Id;
      }
      await _context.SaveChangesAsync(cancellationToken);
      foreach (var (to, title, check, link) in notices)
      {
        _notifier.Send(to, new Notice(NoticeCategory.Order, "order-check", title, $"{check.IssueType}：{check.Suggestion}", link, Topics.OrderCheck(check.Id)), User);
      }
      return Ok(results);
    }

    /// <summary>
    /// Confirms any 待顾问确认 item: on an offline or online order the employee can see, or one addressed to them with no order
    /// (owner request 2026-12-04). 老板 and 管理 are told what they said.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("order-checks/{checkId:guid}/confirm")]
    public async Task<IActionResult> ConfirmAnyOrderCheck(Guid checkId, [FromBody] ConsultantCheckConfirmDTO request, CancellationToken cancellationToken)
    {
      var check = await _context.ImportedIssues.FirstOrDefaultAsync(x => x.Id == checkId && x.Sheet == OrderCheckSheet, cancellationToken);
      if (check == null) return NotFound();
      if (check.StudentApplicationId is Guid applicationId) return await ConfirmOrderCheck(applicationId, checkId, request, cancellationToken);
      var note = Limit(TrimToNull(request?.Note), 500);
      if (note == null) return BadRequest("请写一句确认结果，例如：已新建订单 OL-0135。");
      var me = await GetCurrentUserIdAsync();
      string link;
      if (check.OnlineOrderId is Guid onlineId)
      {
        var online = await _context.OnlineOrders.AsNoTracking().FirstOrDefaultAsync(x => x.Id == onlineId, cancellationToken);
        if (online == null) return NotFound();
        var team = new List<string?> { online.ConsultantUserId, online.AssistantUserId };
        team.AddRange(OnlineSplitUserIds(online.CommissionSplitsJson));
        if (!SeesAllStudents() && (online.ConsultantUserId != null && !team.Contains(me))) return Forbid();
        link = AdminLinks.OnlineOrder(online.Id);
      }
      else
      {
        if (!SeesAllStudents() && check.AssignedUserId != me) return Forbid();
        link = AdminLinks.OrderChecks;
      }
      if (check.Resolved) return NoContent();
      check.Resolved = true;
      check.ResolvedAt = DateTime.UtcNow;
      check.ResolvedByName = Limit(CurrentUserName(), 256);
      check.Status = "顾问已确认";
      check.Note = note;
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.OrderCheck(check.Id), User);
      _notifier.Send(Recipients.Publishers, new Notice(NoticeCategory.Order, "order-check-done",
        $"{(check.Reference != null ? check.Reference + " " : "")}{check.StudentName} 的待确认已处理", $"{check.IssueType}：{note}（{check.ResolvedByName}）", link), User);
      return NoContent();
    }

    /// <summary>
    /// 撤回 (owner request 2026-12-04): 老板 or 管理 takes back a 待顾问确认 item that no longer needs the consultant, for example a
    /// student who has finished; the consultant's reminder is cleared. The note says why.
    /// </summary>
    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("order-checks/{checkId:guid}/withdraw")]
    public async Task<IActionResult> WithdrawOrderCheck(Guid checkId, [FromBody] ConsultantCheckConfirmDTO? request, CancellationToken cancellationToken)
    {
      var check = await _context.ImportedIssues.FirstOrDefaultAsync(x => x.Id == checkId && x.Sheet == OrderCheckSheet, cancellationToken);
      if (check == null) return NotFound();
      if (check.Resolved) return NoContent();
      check.Resolved = true;
      check.ResolvedAt = DateTime.UtcNow;
      check.ResolvedByName = Limit(CurrentUserName(), 256);
      check.Status = request?.History == true ? "历史订单" : "已撤回";
      check.Note = Limit(TrimToNull(request?.Note), 500) ?? (request?.History == true ? "学生已结课，不影响 11 月起的工资和做账" : "老板撤回，不用顾问处理");
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.OrderCheck(check.Id), User);
      return NoContent();
    }

    /// <summary>The order's 顾问 (or 管理) confirms a 待顾问确认 item with a short note; 老板 and 管理 are told what they said.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{applicationId:guid}/order-checks/{checkId:guid}/confirm")]
    public async Task<IActionResult> ConfirmOrderCheck(Guid applicationId, Guid checkId, [FromBody] ConsultantCheckConfirmDTO request, CancellationToken cancellationToken)
    {
      var note = Limit(TrimToNull(request?.Note), 500);
      if (note == null) return BadRequest("请写一句确认结果，例如：以登记表为准，订单已改。");
      var application = await _context.StudentApplications.FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var check = await _context.ImportedIssues.FirstOrDefaultAsync(x => x.Id == checkId && x.Sheet == OrderCheckSheet && x.StudentApplicationId == applicationId, cancellationToken);
      if (check == null) return NotFound();
      if (check.Resolved) return NoContent();
      check.Resolved = true;
      check.ResolvedAt = DateTime.UtcNow;
      check.ResolvedByName = Limit(CurrentUserName(), 256);
      check.Status = "顾问已确认";
      check.Note = note;
      new ChangeLog(_context, User).Field(LogApplication, application.Id.ToString(), application.Id, $"确认：{check.IssueType}", check.Suggestion, note);
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.OrderCheck(check.Id), User);
      _notifier.Send(Recipients.Publishers, new Notice(NoticeCategory.Order, "order-check-done", $"{NoticeText.Order(application)} 的待确认已处理",
        $"{check.IssueType}：{note}（{check.ResolvedByName}）", AdminLinks.Order(application.Id)), User);
      return NoContent();
    }

    /// <summary>
    /// Deletes an order made by mistake, such as a duplicate (owner decision 2026-12-04). Only the owner deletes, with a reason; everybody
    /// else asks with <see cref="RequestDelete"/> and the owner approves in 审核与发布 (owner decision 2026-12-05). An order that holds
    /// money, files, student submissions or a student account is refused: cancel it instead, so money and files keep their order. The
    /// change log keeps a 删除订单 line. A student profile made together with the order that nothing else uses is deleted with it.
    /// </summary>
    [Authorize(Roles = "Admin")]
    [HttpDelete("{applicationId:guid}")]
    public async Task<IActionResult> DeleteOrder(Guid applicationId, [FromQuery] string? reason, CancellationToken cancellationToken)
    {
      reason = Limit(TrimToNull(reason), 200);
      if (reason == null) return BadRequest("请写删除原因。");
      var application = await _context.StudentApplications.FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      var blocked = await DeleteBlockerAsync(application, cancellationToken);
      if (blocked != null) return Conflict(blocked);
      var answered = await DeleteOrderCoreAsync(application, reason, cancellationToken);
      await _context.SaveChangesAsync(cancellationToken);
      NotifyDeleteAnswered(answered, deleted: true);
      return NoContent();
    }

    /// <summary>
    /// Asks the owner to delete an order (owner decision 2026-12-05): 管理, 顾问 and 助理顾问 who can open the order give a reason, the
    /// owner gets a reminder and decides in 审核与发布. Refused at once when the order could not be deleted anyway, or is already asked.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{applicationId:guid}/delete-request")]
    public async Task<ActionResult<OrderDeletionRequestDTO>> RequestDelete(Guid applicationId, [FromBody] OrderDeleteReasonDTO request, CancellationToken cancellationToken)
    {
      var reason = Limit(TrimToNull(request?.Reason), 500);
      if (reason == null) return BadRequest("请写删除原因，例如：和 LX-0110 是同一个学生，重复建单。");
      var application = await _context.StudentApplications.Include(x => x.School).FirstOrDefaultAsync(x => x.Id == applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var blocked = await DeleteBlockerAsync(application, cancellationToken);
      if (blocked != null) return Conflict(blocked);
      if (await _context.OrderDeletionRequests.AnyAsync(x => x.StudentApplicationId == application.Id && x.Status == OrderDeletionRequest.Pending, cancellationToken))
        return Conflict("这张订单已经申请删除，正在等老板审核。");

      var row = new OrderDeletionRequest
      {
        Id = Guid.NewGuid(), StudentApplicationId = application.Id, OrderNumber = application.OrderNumber,
        StudentName = Limit($"{application.StudentFirstName} {application.StudentLastName}".Trim(), 200), Reason = reason,
        RequestedByUserId = await GetCurrentUserIdAsync(), RequestedByName = Limit(CurrentUserName(), 256), RequestedAt = DateTime.UtcNow,
      };
      _context.OrderDeletionRequests.Add(row);
      new ChangeLog(_context, User) { Reason = reason }.Field(LogApplication, application.Id.ToString(), application.Id, "申请删除订单", null, "等老板审核");
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Send(Recipients.Owners, new Notice(NoticeCategory.Review, "order-delete-request", $"{NoticeText.Order(application)} 申请删除，等你审核",
        $"{reason}（{row.RequestedByName}）", AdminLinks.Reviews, Topics.OrderDelete(row.Id)), User);
      return Ok(ToDeleteDto(row, application, null));
    }

    /// <summary>Delete requests waiting for the owner, with what would stop the deletion now.</summary>
    [Authorize(Roles = "Admin")]
    [HttpGet("delete-requests")]
    public async Task<ActionResult<IList<OrderDeletionRequestDTO>>> GetDeleteRequests(CancellationToken cancellationToken)
    {
      var rows = await _context.OrderDeletionRequests.AsNoTracking().Where(x => x.Status == OrderDeletionRequest.Pending)
        .OrderBy(x => x.RequestedAt).ToListAsync(cancellationToken);
      var ids = rows.Where(x => x.OnlineOrderId == null).Select(x => x.StudentApplicationId).Distinct().ToList();
      var orders = await _context.StudentApplications.Include(x => x.School).Where(x => ids.Contains(x.Id)).ToDictionaryAsync(x => x.Id, cancellationToken);
      var onlineIds = rows.Where(x => x.OnlineOrderId != null).Select(x => x.OnlineOrderId!.Value).Distinct().ToList();
      var onlineOrders = await _context.OnlineOrders.Where(x => onlineIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, cancellationToken);
      var result = new List<OrderDeletionRequestDTO>();
      foreach (var row in rows)
      {
        // Online orders (2026-12-05) wait in the same list.
        if (row.OnlineOrderId is Guid onlineId)
        {
          var online = onlineOrders.GetValueOrDefault(onlineId);
          result.Add(OnlineOrdersController.ToDeleteDto(row, online,
            online == null ? "订单已经不在了" : await OnlineOrderDeletion.BlockerAsync(_context, online, cancellationToken)));
          continue;
        }
        var order = orders.GetValueOrDefault(row.StudentApplicationId);
        result.Add(ToDeleteDto(row, order, order == null ? "订单已经不在了" : await DeleteBlockerAsync(order, cancellationToken)));
      }
      return Ok(result);
    }

    /// <summary>The owner approves a delete request: the order is deleted with the requester's reason and the requester is told.</summary>
    [Authorize(Roles = "Admin")]
    [HttpPost("delete-requests/{requestId:guid}/approve")]
    public async Task<IActionResult> ApproveDelete(Guid requestId, CancellationToken cancellationToken)
    {
      var row = await _context.OrderDeletionRequests.FirstOrDefaultAsync(x => x.Id == requestId, cancellationToken);
      if (row == null) return NotFound();
      if (row.Status != OrderDeletionRequest.Pending) return NoContent();
      if (row.OnlineOrderId is Guid onlineId)
      {
        var online = await _context.OnlineOrders.FirstOrDefaultAsync(x => x.Id == onlineId, cancellationToken);
        List<OrderDeletionRequest> done;
        if (online == null)
        {
          Decide(row, OrderDeletionRequest.Deleted, "订单已经不在了");
          done = new List<OrderDeletionRequest> { row };
        }
        else
        {
          var stop = await OnlineOrderDeletion.BlockerAsync(_context, online, cancellationToken);
          if (stop != null) return Conflict(stop);
          done = await OnlineOrderDeletion.DeleteAsync(_context, new ChangeLog(_context, User) { Reason = Limit($"{row.Reason}（{row.RequestedByName ?? "员工"}申请）", 200) },
            online, row.StudentName, waiting => Decide(waiting, OrderDeletionRequest.Deleted, null), cancellationToken);
        }
        await _context.SaveChangesAsync(cancellationToken);
        NotifyDeleteAnswered(done, deleted: true);
        return NoContent();
      }
      var application = await _context.StudentApplications.FirstOrDefaultAsync(x => x.Id == row.StudentApplicationId, cancellationToken);
      List<OrderDeletionRequest> answered;
      if (application == null)
      {
        Decide(row, OrderDeletionRequest.Deleted, "订单已经不在了");
        answered = new List<OrderDeletionRequest> { row };
      }
      else
      {
        var blocked = await DeleteBlockerAsync(application, cancellationToken);
        if (blocked != null) return Conflict(blocked);
        answered = await DeleteOrderCoreAsync(application, Limit($"{row.Reason}（{row.RequestedByName ?? "员工"}申请）", 200)!, cancellationToken);
      }
      await _context.SaveChangesAsync(cancellationToken);
      NotifyDeleteAnswered(answered, deleted: true);
      return NoContent();
    }

    /// <summary>The owner returns a delete request with a reason; the order stays and the requester is told why.</summary>
    [Authorize(Roles = "Admin")]
    [HttpPost("delete-requests/{requestId:guid}/return")]
    public async Task<IActionResult> ReturnDelete(Guid requestId, [FromBody] OrderDeleteReasonDTO request, CancellationToken cancellationToken)
    {
      var note = Limit(TrimToNull(request?.Reason), 500);
      if (note == null) return BadRequest("请写退回原因。");
      var row = await _context.OrderDeletionRequests.FirstOrDefaultAsync(x => x.Id == requestId, cancellationToken);
      if (row == null) return NotFound();
      if (row.Status != OrderDeletionRequest.Pending) return NoContent();
      Decide(row, OrderDeletionRequest.Returned, note);
      if (row.OnlineOrderId is Guid onlineId)
        new ChangeLog(_context, User) { Reason = note }.Field(OnlineOrderDeletion.LogOrder, onlineId.ToString(), null, "删除申请被退回", row.Reason, null);
      else
        new ChangeLog(_context, User) { Reason = note }.Field(LogApplication, row.StudentApplicationId.ToString(), row.StudentApplicationId, "删除申请被退回", row.Reason, null);
      await _context.SaveChangesAsync(cancellationToken);
      NotifyDeleteAnswered(new List<OrderDeletionRequest> { row }, deleted: false);
      return NoContent();
    }

    /// <summary>Why an order cannot be deleted (it holds money, files, submissions or a student account), or null.</summary>
    private async Task<string?> DeleteBlockerAsync(StudentApplication application, CancellationToken cancellationToken)
    {
      var id = application.Id;
      string? blocked =
        application.StudentUserId != null ? "学生账号"
        : await _context.StudentPayments.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "付款"
        : await _context.StudentRefunds.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "退款"
        : await _context.SchoolPayments.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "付学校的款"
        : await _context.SchoolPaymentRequests.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "付学校的申请"
        : await _context.LedgerEntries.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "流水"
        : await _context.FinanceBalances.AnyAsync(x => x.StudentApplicationId == id, cancellationToken)
          || await _context.FinanceBalanceUses.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "余额"
        : await _context.AgentSettlementLines.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "推荐人结算"
        : await _context.SchoolCommissionAdjustments.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "佣金"
        : await _context.SchoolInvoiceFiles.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "学校发票"
        : await _context.StudentApplicationDocuments.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "附件"
        : await _context.StudentSubmissions.AnyAsync(x => x.StudentApplicationId == id, cancellationToken) ? "学生提交的资料"
        : null;
      return blocked == null ? null : $"这张订单有{blocked}记录，不能删除；请改为取消订单。";
    }

    /// <summary>Removes the order (caller saves) and closes its waiting delete requests; returns those requests.</summary>
    private async Task<List<OrderDeletionRequest>> DeleteOrderCoreAsync(StudentApplication application, string reason, CancellationToken cancellationToken)
    {
      var id = application.Id;
      var log = new ChangeLog(_context, User) { Reason = reason };
      log.Field(LogApplication, id.ToString(), id, "删除订单", $"{application.OrderNumber} · {application.StudentFirstName}", null);
      foreach (var issue in await _context.ImportedIssues.Where(x => x.StudentApplicationId == id).ToListAsync(cancellationToken)) issue.StudentApplicationId = null;
      _context.StudentApplications.Remove(application);

      if (application.StudentProfileId is Guid profileId)
      {
        var profile = await _context.StudentProfiles.FirstOrDefaultAsync(x => x.Id == profileId, cancellationToken);
        var usedElsewhere = await _context.StudentApplications.AnyAsync(x => x.StudentProfileId == profileId && x.Id != id, cancellationToken)
          || await _context.OnlineOrders.AnyAsync(x => x.StudentProfileId == profileId, cancellationToken)
          || await _context.ReferralLeads.AnyAsync(x => x.StudentProfileId == profileId || x.ReferrerProfileId == profileId, cancellationToken)
          || await _context.StudentProfiles.AnyAsync(x => x.ReferrerProfileId == profileId, cancellationToken);
        if (profile != null && !usedElsewhere && Math.Abs((profile.CreatedAt - application.CreatedAt).TotalMinutes) < 10)
        {
          log.Field("StudentProfile", profile.Id.ToString(), null, "删除学生档案", profile.ChineseName ?? profile.PassportName, null);
          _context.StudentProfiles.Remove(profile);
        }
      }

      var waiting = await _context.OrderDeletionRequests.Where(x => x.StudentApplicationId == id && x.Status == OrderDeletionRequest.Pending).ToListAsync(cancellationToken);
      foreach (var row in waiting) Decide(row, OrderDeletionRequest.Deleted, null);
      return waiting;
    }

    private void Decide(OrderDeletionRequest row, string status, string? note)
    {
      row.Status = status;
      row.DecisionNote = note;
      row.DecidedAt = DateTime.UtcNow;
      row.DecidedByName = Limit(CurrentUserName(), 256);
    }

    private void NotifyDeleteAnswered(IEnumerable<OrderDeletionRequest> rows, bool deleted)
    {
      foreach (var row in rows)
      {
        _notifier.Resolve(Topics.OrderDelete(row.Id), User);
        var order = $"{row.StudentName} {row.OrderNumber}".Trim();
        var online = row.OnlineOrderId is Guid onlineId ? onlineId : (Guid?)null;
        _notifier.Send(Recipients.Users(row.RequestedByUserId), deleted
          ? new Notice(NoticeCategory.Review, "order-delete-decided", $"{order} 已按你的申请删除", row.Reason, online == null ? "/admin/student-applications" : "/admin/online-orders")
          : new Notice(NoticeCategory.Review, "order-delete-decided", $"{order} 的删除申请被退回", $"原因：{row.DecisionNote}",
            online == null ? AdminLinks.Order(row.StudentApplicationId) : AdminLinks.OnlineOrder(online.Value)), User);
      }
    }

    private static OrderDeletionRequestDTO ToDeleteDto(OrderDeletionRequest row, StudentApplication? order, string? blocked) => new()
    {
      Id = row.Id, StudentApplicationId = row.StudentApplicationId, OrderNumber = row.OrderNumber, StudentName = row.StudentName,
      SchoolName = order?.School?.Name, StartDate = order?.StartDate, Status = order?.Status, Reason = row.Reason,
      RequestedByName = row.RequestedByName, RequestedAt = row.RequestedAt, Blocked = blocked,
    };

    /// <summary>
    /// Creates orders that never had an order number (owner request 2026-12-04): finance rows of 学生利润总表 without a number and
    /// registered students without a phone. Numbers are generated, the phone and passport name may be empty, the order is published
    /// at once like the finance import's, and money the sheet lists without a ledger row becomes a receipt without a file. On an
    /// order that is 已完成 it is confirmed at once with its ledger row (owner decision 2026-12-04, StudentReceipts); on any other
    /// order it waits as 待审核付款 for the owner to check. A row whose student already has an order at the same school and start
    /// date is skipped. Owner only, because it skips the usual form checks.
    /// </summary>
    [Authorize(Roles = "Admin")]
    [HttpPost("bulk-create")]
    public async Task<ActionResult<IList<BulkOrderResultDTO>>> BulkCreate([FromBody] List<BulkOrderDTO> items, CancellationToken cancellationToken)
    {
      if (items == null || items.Count == 0 || items.Count > 200) return BadRequest("请提供 1 到 200 张订单。");
      var now = DateTime.UtcNow;
      var today = now.AddHours(8).Date;
      var results = new List<BulkOrderResultDTO>();
      var numbers = await _context.StudentApplications.Where(x => x.OrderNumber != null && x.OrderNumber.StartsWith(OrderNumbers.OfflineOrderPrefix))
        .Select(x => x.OrderNumber!).ToListAsync(cancellationToken);
      var next = numbers.Select(n => int.TryParse(n[OrderNumbers.OfflineOrderPrefix.Length..], out var value) ? value : 0).DefaultIfEmpty(0).Max() + 1;
      var profiles = (await _context.StudentProfiles.ToListAsync(cancellationToken)).GroupBy(x => x.NameKey).ToDictionary(g => g.Key, g => g.First());
      var newSchools = new Dictionary<string, Guid>();

      for (var index = 0; index < items.Count; index++)
      {
        var item = items[index];
        var result = new BulkOrderResultDTO { Index = index };
        results.Add(result);
        var firstName = Limit(TrimToNull(item.FirstName), 100);
        if (firstName == null) { result.Skipped = "没有学生姓名"; continue; }
        var status = NormalizeStatus(item.Status);
        if (!AllowedStatuses.Contains(status)) { result.Skipped = $"状态“{item.Status}”无效"; continue; }

        Guid schoolId;
        if (item.SchoolId is Guid picked && await _context.Schools.AnyAsync(x => x.Id == picked, cancellationToken)) schoolId = picked;
        else if (TrimToNull(item.NewSchoolName) is string schoolName)
        {
          if (!newSchools.TryGetValue(schoolName, out schoolId))
          {
            var existing = await _context.Schools.FirstOrDefaultAsync(x => x.Name == schoolName, cancellationToken);
            if (existing == null)
            {
              existing = new School { Id = Guid.NewGuid(), Name = schoolName, CreatedDate = now };
              _context.Schools.Add(existing);
            }
            schoolId = existing.Id;
            newSchools[schoolName] = schoolId;
          }
        }
        else { result.Skipped = "没有对应的学校"; continue; }

        var start = item.StartDate?.Date;
        var duplicate = await _context.StudentApplications.AsNoTracking()
          .Where(x => x.StudentFirstName == firstName && x.SchoolId == schoolId && x.StartDate == start)
          .Select(x => x.OrderNumber).FirstOrDefaultAsync(cancellationToken);
        if (duplicate != null) { result.Skipped = $"已有订单 {duplicate}"; continue; }

        var links = await ResolveEmployeeLinksAsync(item.ConsultantUserId, item.AssistantUserId, linkSelfWhenEmpty: false, cancellationToken);
        if (links.Error != null) { result.Skipped = links.Error; continue; }

        var companions = item.Companions.Select(TrimToNull).Where(x => x != null).Select(x => Limit(x, 100)!).Take(19).ToList();
        var members = companions.Select((name, i) => new StudentApplicationMemberDTO { Key = $"m{i + 2}", Name = name, Relationship = "同行人" }).ToList();
        var weeks = item.Weeks is > 0 and <= 104 ? item.Weeks : null;
        DateTime? end = start != null && weeks != null ? start.Value.AddDays(weeks.Value * 7 - 1) : null;
        var course = Limit(TrimToNull(item.CourseName), 200);
        var plans = new[] { "primary" }.Concat(members.Select(m => m.Key)).Select((participant, i) => new StudentApplicationPlanDTO
        {
          Key = $"course-{i + 1}", ParticipantKey = participant, Name = course ?? "课程待定", StartDate = start, Weeks = weeks, EndDate = end,
        }).ToList();
        var room = Limit(TrimToNull(item.AccommodationName), 200);
        var rooms = room == null ? new List<StudentApplicationPlanDTO>()
          : new List<StudentApplicationPlanDTO> { new() { Key = "room-1", ParticipantKey = "primary", Name = room, StartDate = start, Weeks = weeks, EndDate = end } };

        StudentProfile? profile = null;
        if (members.Count == 0)
        {
          var key = StudentProfilesController.NameKey(firstName);
          if (key.Length > 0 && !profiles.TryGetValue(key, out profile))
          {
            profile = new StudentProfile
            {
              Id = Guid.NewGuid(), PassportName = firstName, NameKey = key, ChineseName = firstName.Any(c => c >= 0x4e00 && c <= 0x9fff) ? firstName : null,
              Phone = Limit(TrimToNull(item.Phone), 32), Email = Limit(TrimToNull(item.Email)?.ToLowerInvariant(), 256),
              Note = $"{item.Source}：护照姓名、手机号等待补。", CreatedByName = item.Source, CreatedAt = now, LastUpdated = now,
            };
            _context.StudentProfiles.Add(profile);
            profiles[key] = profile;
          }
        }

        var receivable = item.Receivable is > 0 ? decimal.Round(item.Receivable.Value, 2) : (decimal?)null;
        var visa = TrimToNull(item.VisaStatus);
        var country = TrimToNull(item.Country);
        var order = new StudentApplication
        {
          Id = Guid.NewGuid(), OrderNumber = OrderNumbers.OfflineOrderPrefix + (next++).ToString("0000"), StudentFirstName = firstName,
          StudentPhone = Limit(TrimToNull(item.Phone), 32), StudentEmail = Limit(TrimToNull(item.Email)?.ToLowerInvariant(), 256),
          StudentProfileId = profile?.Id, Country = country != null && AllowedCountries.Contains(country) ? country : null,
          SchoolId = schoolId, Status = status, EnrollmentType = members.Count > 0 ? "多人同行" : "单人报名",
          EnrollmentDate = item.EnrollmentDate?.Date ?? (start != null && start < today ? start : null), StartDate = start, EndDate = end,
          VisaStatus = visa != null && AllowedVisaStatuses.Contains(visa) ? visa : "未确认",
          MembersJson = members.Count == 0 ? null : SerializeDetails(members), CoursePlansJson = SerializeDetails(plans),
          AccommodationPlansJson = rooms.Count == 0 ? null : SerializeDetails(rooms), CourseName = course, AccommodationName = room,
          ConsultantUserId = links.ConsultantUserId, AssistantUserId = links.AssistantUserId,
          FeeItemsJson = receivable == null ? null : SerializeDetails(new List<StudentFeeItemDTO>
            { new() { Key = "import-total", Name = "应收总额（财务总表）", Amount = receivable.Value, CurrencyCode = "CNY" } }),
          QuoteAmount = receivable, QuoteCurrencyCode = receivable == null ? null : "CNY", QuoteCnyAmount = receivable,
          ReferrerName = Limit(TrimToNull(item.ReferrerName), 100), ReferralFee = item.ReferralFee is > 0 ? item.ReferralFee : null,
          CancelReason = status == "已取消" ? Limit(TrimToNull(item.CancelReason) ?? "财务总表标记取消", 500) : null,
          CancelledAt = status == "已取消" ? item.CancelledAt?.Date : null,
          InternalNotes = Limit(TrimToNull(item.InternalNotes), 2000), CreatedAt = now, LastUpdated = now,
          ReviewStatus = PublishedReviewStatus, PublishedByName = Limit(item.Source, 256), PublishedAt = now,
        };
        order.ReferralFeePaid = order.ReferralFee != null && start != null && start < new DateTime(today.Year, today.Month, 1);
        _context.StudentApplications.Add(order);
        new ChangeLog(_context, User) { Reason = item.Source }.Field(LogApplication, order.Id.ToString(), order.Id, "建立订单", null, $"{order.OrderNumber} · {firstName}");

        foreach (var money in item.Payments.Where(x => x.Amount > 0))
        {
          var account = TrimToNull(money.Account);
          _context.StudentPayments.Add(new StudentPayment
          {
            Id = Guid.NewGuid(), StudentApplicationId = order.Id, PayerName = firstName, PaymentType = Limit(TrimToNull(money.PaymentType), 50) ?? "定金",
            Amount = decimal.Round(money.Amount, 2), CurrencyCode = "CNY", PaidAt = (money.PaidAt ?? start ?? today).Date,
            PaymentMethod = account == null ? "其他" : account.Contains("微信") ? "微信支付" : account.Contains("支付宝") ? "支付宝"
              : account.Contains("对公") ? "对公账户" : System.Text.RegularExpressions.Regex.IsMatch(account, "银行|建设|民生") ? "银行转账" : "其他",
            ReceivingAccount = account == null || account.StartsWith("待补") ? null : Limit(account, 150),
            Note = Limit($"{item.Source}：财务总表的流水里没有这笔，请核对后确认到账{(money.PaidAt == null ? "（日期待补）" : "")}", 500),
            ReviewStatus = PendingPaymentStatus, SubmittedByName = Limit(item.Source, 256), SubmittedAt = now,
            OriginalFileName = StudentReceipts.ImportedFileName, StoredFileName = "", FilePath = "", ContentType = "application/octet-stream",
            IsVisibleToStudent = false, CreatedAt = now, LastUpdated = now,
          });
        }
        result.OrderNumber = order.OrderNumber;
        result.ApplicationId = order.Id;
      }

      await _context.SaveChangesAsync(cancellationToken);
      var created = results.Where(x => x.ApplicationId != null).Select(x => x.ApplicationId!.Value).ToList();
      if (created.Count > 0) await StudentReceipts.ConfirmImportedFinishedAsync(_context, User, created, cancellationToken);
      return Ok(results);
    }

    private const string LogApplication = "StudentApplication";
    private const string LogPayment = "StudentPayment";

    /// <summary>
    /// The four 提醒学员 items (user requests 2026-12-03); the order page works out when each is due. 快递手机卡 is a task for the
    /// consultant (ship the SIM card once the balance is paid), so its mark reads 已寄出.
    /// </summary>
    private static readonly IReadOnlyDictionary<string, string> FollowUpKinds = new Dictionary<string, string>
    {
      ["payment"] = "提醒收款",
      ["visa"] = "提醒签证",
      ["entry"] = "提醒入境二维码",
      ["sim"] = "快递手机卡",
    };

    /// <summary>
    /// A consultant marks a 提醒学员 item as sent (or takes the mark back). Internal follow-up only: saved at once, without the draft
    /// review, never shown to the student, and written to the order's 修改记录.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/reminders")]
    public async Task<ActionResult<StudentApplicationDTO>> MarkFollowUp(Guid id, [FromBody] MarkOrderReminderDTO request, CancellationToken cancellationToken)
    {
      if (!FollowUpKinds.TryGetValue(request.Kind, out var label)) return BadRequest("提醒类型无效。");
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();

      var items = DeserializeDetails<OrderReminderMarkDTO>(application.ReminderMarksJson)
        .Where(item => FollowUpKinds.ContainsKey(item.Kind) && item.Kind != request.Kind).ToList();
      if (request.Reminded)
      {
        items.Add(new OrderReminderMarkDTO
        {
          Kind = request.Kind,
          RemindedAt = DateTime.UtcNow,
          RemindedByName = CurrentUserName(),
          ForStartDate = application.StartDate?.Date,
        });
      }
      application.ReminderMarksJson = SerializeDetails(items);
      var log = new ChangeLog(_context, User);
      log.Field(LogApplication, application.Id.ToString(), application.Id, label,
        request.Reminded ? null : request.Kind == "sim" ? "已寄出" : "已提醒",
        request.Kind == "sim" ? (request.Reminded ? "手机卡已寄出" : "撤销（还没寄出）") : (request.Reminded ? "已提醒学员" : "撤销（还没提醒）"));
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(application, includeInternalNotes: true));
    }

    /// <summary>
    /// Quick 学生状态 / 签证状态 change from the 提醒 to-do list (user request 2026-12-03: update each student in place and watch the
    /// count drop). The working record changes at once and both fields are logged. A reviewer of the order (管理, the owner, or its
    /// 主顾问, user decision 2026-12-03) changes the student's published view too and the change waits in 提醒学生 (2026-12-04); a
    /// 助理顾问's change leaves the order 待发布 for the 主顾问, like any edit in the editor.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/quick-status")]
    public async Task<ActionResult<StudentApplicationDTO>> QuickStatus(Guid id, [FromBody] QuickOrderStatusDTO request, CancellationToken cancellationToken)
    {
      var status = TrimToNull(request.Status);
      var visa = TrimToNull(request.VisaStatus);
      if (status == null && visa == null) return BadRequest("没有要修改的状态。");
      if (status != null && !AllowedStatuses.Contains(status)) return BadRequest("报名状态无效。");
      if (visa != null && !AllowedVisaStatuses.Contains(visa)) return BadRequest("签证状态无效。");
      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken) ||
          !await CanManageStudents(application.SchoolId, cancellationToken)) return Forbid();

      EnsurePublishedSnapshot(application);
      var before = await LoggedFieldsAsync(application);
      // The automatic summary of an order already waiting for review, so it can follow the new change list (a typed note stays).
      var autoSummaryBefore = application.ReviewStatus == PendingReviewStatus
        ? StudentChangeList.Summary(ToDto(application, includeInternalNotes: true).PendingChanges.ToList()) : null;
      var statusBefore = application.Status;
      var reviewBefore = application.ReviewStatus;
      if (status != null) application.Status = NormalizeStatus(status);
      if (visa != null) application.VisaStatus = NormalizeVisaStatus(visa);
      // The editor's rules for 已取消 and 保留 hold here too: a cancellation needs its reason (user request 2026-12-03), and 保留
      // keeps the deposit one year from the original start (DefaultHoldUntil) unless a date was already set.
      if (application.Status != statusBefore)
      {
        if (application.Status == "已取消")
        {
          var cancelReason = TrimToNull(request.CancelReason);
          if (cancelReason == null) return BadRequest("取消订单请填写取消原因和退款处理（退款金额，或定金不退）。");
          application.CancelReason = Limit(cancelReason, 500);
          application.CancelledAt = DateTime.UtcNow;
        }
        else if (statusBefore == "已取消")
        {
          application.CancelReason = null;
          application.CancelledAt = null;
        }
        if (application.Status == "保留") application.HoldUntil ??= DefaultHoldUntil(application.StartDate);
        else application.HoldUntil = null;
      }
      var after = await LoggedFieldsAsync(application);
      if (before.All(field => field.Value == after[field.Key])) return Ok(ToDto(application, includeInternalNotes: true));

      await SaveDirectChangeAsync(application, before, after, statusBefore, reviewBefore, autoSummaryBefore, reason: null, published =>
      {
        published.Status = application.Status;
        published.VisaStatus = application.VisaStatus;
      }, cancellationToken);
      return Ok(ToDto(application, includeInternalNotes: true));
    }

    /// <summary>
    /// Saves a change made in place rather than in the editor (快速改状态, 改期／保留／取消). A reviewer of the order changes the student's
    /// published view at once through <paramref name="updatePublished"/>, and the change waits in 提醒学生; a 助理顾问's change goes to
    /// the 主顾问's review. Every changed field is logged with <paramref name="reason"/>, and a new status is told to the consultants.
    /// </summary>
    private async Task SaveDirectChangeAsync(StudentApplication application, Dictionary<string, string?> before, Dictionary<string, string?> after,
      string statusBefore, string reviewBefore, string? autoSummaryBefore, string? reason, Action<StudentApplicationDTO> updatePublished,
      CancellationToken cancellationToken)
    {
      application.LastUpdated = DateTime.UtcNow;
      string? studentBeforeJson = null;
      if (await CanReviewApplicationAsync(application, cancellationToken))
      {
        studentBeforeJson = application.PublishedSnapshotJson;
        var studentAfter = DeserializeSnapshot(application.PublishedSnapshotJson);
        if (studentAfter != null)
        {
          updatePublished(studentAfter);
          application.PublishedSnapshotJson = JsonSerializer.Serialize(studentAfter);
          // The student sees it at once but is told only by 提醒学生 (user decision 2026-12-04).
          StudentNotice.Published(application, studentBeforeJson);
        }
      }
      else
      {
        // A 助理顾问's change goes straight to the 主顾问's review, so nobody has to open the order to submit it. The reviewer sees the
        // server's change list (StudentChangeList), so the summary is the same automatic one 提交审核 writes; an order already waiting
        // keeps its summary, and its change list now includes this change too. An order with unsubmitted edits of its own stays a
        // draft: submitting would send those edits unseen. The 提交审核 gate still holds: with open red flags in the registration
        // phase the order becomes a draft to fix and submit.
        var blocked = false;
        if (application.ReviewStatus == PublishedReviewStatus && RegistrationPhase.Contains(application.Status))
        {
          await _context.Entry(application).Collection(x => x.Submissions).LoadAsync(cancellationToken);
          blocked = OrderChecks.Open(application, returning: false).Count > 0;
        }
        if (blocked)
        {
          MarkDraft(application);
        }
        else if (application.ReviewStatus == PublishedReviewStatus)
        {
          application.ReviewStatus = PendingReviewStatus; // first: the change list is computed only for unpublished orders
          var summary = StudentChangeList.Summary(ToDto(application, includeInternalNotes: true).PendingChanges.ToList());
          application.ChangeSummary = summary.Length <= 500 ? summary : summary[..500];
          application.SubmittedByUserId = await GetCurrentUserIdAsync();
          application.SubmittedByName = CurrentUserName();
          application.SubmittedAt = DateTime.UtcNow;
        }
      }
      if (autoSummaryBefore != null && application.ReviewStatus == PendingReviewStatus && application.ChangeSummary == autoSummaryBefore)
      {
        var summary = StudentChangeList.Summary(ToDto(application, includeInternalNotes: true).PendingChanges.ToList());
        application.ChangeSummary = summary.Length <= 500 ? summary : summary[..500];
      }
      var log = new ChangeLog(_context, User) { Reason = reason };
      foreach (var (field, oldValue) in before)
      {
        log.Field(LogApplication, application.Id.ToString(), application.Id, field, oldValue, after[field]);
      }
      var contractConfirmed = ApplyContractStatus(application);
      await _context.SaveChangesAsync(cancellationToken);
      if (contractConfirmed) await NotifyContractFilesAsync(application, cancellationToken);
      if (reviewBefore != PendingReviewStatus && application.ReviewStatus == PendingReviewStatus) NotifyReviewSubmitted(application);
      if (application.Status != statusBefore)
      {
        _notifier.Send(Recipients.Users(application.ConsultantUserId, application.AssistantUserId), new Notice(NoticeCategory.Order, "order-status",
          $"{NoticeText.Order(application)} 的状态改为「{application.Status}」",
          application.Status == "已取消" ? application.CancelReason : $"原来是「{statusBefore}」", AdminLinks.Order(application.Id)), User);
      }
    }

    /// <summary>
    /// 改期／保留／取消 (user decisions 2026-12-03): a consultant records what an enrolled student asked for, from the admin page or the
    /// mini program staff page. Asked at least 4 weeks before the original start, a 改期 moves every course and room period by the same
    /// number of days and the deposit follows, and a 保留 keeps the deposit until one year after the original start (HoldUntil). Under
    /// 4 weeks the deposit is neither moved nor kept, unless 管理 or the owner approves it with a reason. A 取消 is 已取消 with its reason
    /// and refund handling; the deposit is not refunded (an exception is a 定金例外 refund request). A 改期 of an order on 保留 resumes it
    /// at the status it had before. The order is saved like 快速改状态 (SaveDirectChangeAsync), and the change log gets the moved
    /// 入学日期, so 本月改期 counts it.
    /// </summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{id:guid}/changes")]
    public async Task<ActionResult<StudentApplicationDTO>> RecordChange(Guid id, [FromBody] CreateStudentApplicationChangeDTO request, CancellationToken cancellationToken)
    {
      var changeType = request.ChangeType?.Trim() ?? "";
      if (changeType is not (ChangeReschedule or ChangeHold or ChangeCancel)) return BadRequest("请选择改期、保留或取消。");
      var reason = TrimToNull(request.Reason);
      if (reason == null) return BadRequest(changeType == ChangeCancel ? "请填写取消原因和退款处理。" : "请填写学生提出的原因。");
      var requestedOn = request.RequestedOn.Date;
      var today = DateTime.UtcNow.AddHours(8).Date;
      if (requestedOn == default) return BadRequest("请填写学生提出的日期。");
      if (requestedOn > today) return BadRequest("学生提出的日期不能晚于今天。");

      var application = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken) ||
          !await CanManageStudents(application.SchoolId, cancellationToken)) return Forbid();

      var current = EffectiveStatus(application.Status, application.StartDate, application.EndDate);
      if (current == "已取消") return BadRequest("这份订单已经取消，不能再改期、保留或取消。");
      if (current == "已完成") return BadRequest("这份订单已经结课，不能再改期、保留或取消。");
      if (current == "已入学" && changeType != ChangeCancel) return BadRequest("学生已经入学，不能在这里改期或保留；请按学校的规定处理，再在订单里修改。");
      if (changeType == ChangeHold && current == "保留") return BadRequest("这份订单已经是保留状态。");

      var originalStart = application.StartDate?.Date;
      int? daysBeforeStart = originalStart.HasValue ? (int)(originalStart.Value - requestedOn).TotalDays : null;
      var resumingHold = changeType == ChangeReschedule && current == "保留";
      DateTime? newStart = null;
      if (changeType == ChangeReschedule)
      {
        if (!originalStart.HasValue) return BadRequest("这份订单还没有入学日期，请在编辑订单里填写课程和住宿日期。");
        newStart = request.NewStartDate?.Date;
        if (!newStart.HasValue) return BadRequest("请填写新的入学日期。");
        if (newStart.Value == originalStart.Value) return BadRequest("新的入学日期和原来的一样。");
        if (newStart.Value <= today) return BadRequest("新的入学日期须晚于今天。");
      }
      if (changeType == ChangeHold && !originalStart.HasValue)
      {
        return BadRequest("这份订单还没有入学日期，算不出定金保留到哪天；请先在编辑订单里填写原定入学日期。");
      }

      // The 4-week rule: a reschedule or hold keeps the deposit only when asked at least 28 days before the start.
      var needsSpecialApproval = changeType != ChangeCancel && !resumingHold &&
        daysBeforeStart.HasValue && daysBeforeStart.Value < MinDaysBeforeStartForDeposit;
      string? specialApprovalReason = null;
      if (needsSpecialApproval)
      {
        if (!SeesAllStudents())
        {
          return BadRequest($"学生提出时离原定入学只有 {Math.Max(daysBeforeStart!.Value, 0)} 天，不足4周，按规定报名定金不退也不保留。如需特批，请管理操作并填写特批理由。");
        }
        specialApprovalReason = TrimToNull(request.SpecialApprovalReason);
        if (specialApprovalReason == null) return BadRequest("不足4周，特批时请填写特批理由。");
      }

      EnsurePublishedSnapshot(application);
      var before = await LoggedFieldsAsync(application);
      var autoSummaryBefore = application.ReviewStatus == PendingReviewStatus
        ? StudentChangeList.Summary(ToDto(application, includeInternalNotes: true).PendingChanges.ToList()) : null;
      var statusBefore = application.Status;
      var reviewBefore = application.ReviewStatus;
      var heldUntil = application.HoldUntil?.Date;
      var special = needsSpecialApproval ? "不足4周，管理特批，" : "";
      string depositOutcome;
      DateTime? retainedUntil = null;
      switch (changeType)
      {
        case ChangeReschedule when resumingHold:
          // Back to the status the order had before 保留 (from the change log, which also has holds set in the editor).
          var heldFrom = await _context.ChangeLogEntries.AsNoTracking()
            .Where(x => x.StudentApplicationId == application.Id && x.Field == "学生状态" && (x.NewValue == "保留" || x.NewValue == "保留/延期"))
            .OrderByDescending(x => x.ChangedAt).Select(x => x.OldValue).FirstOrDefaultAsync(cancellationToken);
          var resumed = CurrentStatus(heldFrom);
          application.Status = heldFrom != null && AllowedStatuses.Contains(resumed) && resumed is not ("保留" or "已取消" or "已入学" or "已完成")
            ? resumed : application.ContractSignedAt != null ? "已签合同" : "已注册";
          application.HoldUntil = null;
          depositOutcome = !heldUntil.HasValue
            ? "从保留恢复，定金转入新入学日期"
            : newStart!.Value <= heldUntil.Value
              ? $"使用保留的定金（保留至 {heldUntil.Value:yyyy-MM-dd}）"
              : $"新日期晚于定金保留期（至 {heldUntil.Value:yyyy-MM-dd}），定金不退";
          break;
        case ChangeReschedule:
          depositOutcome = $"{(special == "" ? "满4周，" : special)}定金转入新入学日期";
          break;
        case ChangeHold:
          application.Status = "保留";
          retainedUntil = DefaultHoldUntil(originalStart);
          application.HoldUntil = retainedUntil;
          depositOutcome = $"{special}定金保留至 {retainedUntil.Value:yyyy-MM-dd}";
          break;
        default:
          application.Status = "已取消";
          application.CancelReason = Limit(reason, 500);
          application.CancelledAt = DateTime.UtcNow;
          application.HoldUntil = null;
          depositOutcome = "报名定金不退";
          break;
      }
      if (changeType == ChangeReschedule)
      {
        var shift = newStart!.Value - originalStart!.Value;
        var coursePlans = DeserializeDetails<StudentApplicationPlanDTO>(application.CoursePlansJson);
        var accommodationPlans = DeserializeDetails<StudentApplicationPlanDTO>(application.AccommodationPlansJson);
        ShiftPlans(coursePlans, shift);
        ShiftPlans(accommodationPlans, shift);
        application.CoursePlansJson = SerializeDetails(coursePlans);
        application.AccommodationPlansJson = SerializeDetails(accommodationPlans);
        application.StartDate = EarliestStart(coursePlans, accommodationPlans) ?? application.StartDate?.Add(shift);
        application.EndDate = LatestEnd(coursePlans, accommodationPlans) ?? application.EndDate?.Add(shift);
      }

      var change = new StudentApplicationChange
      {
        Id = Guid.NewGuid(),
        StudentApplicationId = application.Id,
        ChangeType = changeType,
        RequestedOn = requestedOn,
        Reason = Limit(reason, 500)!,
        OriginalStartDate = originalStart,
        NewStartDate = newStart,
        DaysBeforeStart = daysBeforeStart,
        DepositOutcome = Limit(depositOutcome, 100)!,
        DepositRetainedUntil = retainedUntil,
        PreviousStatus = Limit(current, 50)!,
        NewStatus = Limit(application.Status, 50)!,
        SpecialApprovalReason = Limit(specialApprovalReason, 500),
        InternalNote = Limit(TrimToNull(request.InternalNote), 1000),
        CreatedByUserId = await GetCurrentUserIdAsync(),
        CreatedByName = Limit(CurrentUserName(), 256),
        CreatedAt = DateTime.UtcNow,
      };
      _context.StudentApplicationChanges.Add(change);
      // Adding the row to the context already puts it in the loaded Changes list; adding it again showed it twice in the reply.
      if (!application.Changes.Contains(change)) application.Changes.Add(change);

      var label = changeType == ChangeReschedule ? "改期" : changeType == ChangeHold ? "保留" : "取消";
      var after = await LoggedFieldsAsync(application);
      var logReason = $"{label}（学生 {requestedOn:yyyy-MM-dd} 提出）：{reason}；{depositOutcome}" +
        (specialApprovalReason == null ? "" : $"；特批理由：{specialApprovalReason}");
      await SaveDirectChangeAsync(application, before, after, statusBefore, reviewBefore, autoSummaryBefore, logReason, published =>
      {
        published.Status = application.Status;
        if (changeType != ChangeReschedule) return;
        var publishedStart = EarliestStart(published.CoursePlans, published.AccommodationPlans) ?? published.StartDate;
        if (!publishedStart.HasValue) return;
        var publishedShift = newStart!.Value - publishedStart.Value.Date;
        ShiftPlans(published.CoursePlans, publishedShift);
        ShiftPlans(published.AccommodationPlans, publishedShift);
        published.StartDate = EarliestStart(published.CoursePlans, published.AccommodationPlans) ?? published.StartDate?.Add(publishedShift);
        published.EndDate = LatestEnd(published.CoursePlans, published.AccommodationPlans) ?? published.EndDate?.Add(publishedShift);
      }, cancellationToken);
      return Ok(ToDto(application, includeInternalNotes: true));
    }

    /// <summary>保留 keeps the deposit until one year after the original start (user decision 2026-12-03); without a start date, one year from today.</summary>
    internal static DateTime DefaultHoldUntil(DateTime? start) =>
      start is DateTime first ? first.Date.AddYears(1).AddDays(-1) : DateTime.UtcNow.AddHours(8).Date.AddYears(1);

    /// <summary>The latest 保留到期日 the editor accepts: one year from the original start, and never less than one year from today.</summary>
    internal static DateTime MaxHoldUntil(DateTime? start)
    {
      var fromToday = DateTime.UtcNow.AddHours(8).Date.AddYears(1);
      var fromStart = DefaultHoldUntil(start);
      return fromStart > fromToday ? fromStart : fromToday;
    }

    private static void ShiftPlans(IList<StudentApplicationPlanDTO> plans, TimeSpan shift)
    {
      foreach (var plan in plans)
      {
        plan.StartDate = plan.StartDate?.Add(shift);
        plan.EndDate = plan.EndDate?.Add(shift);
      }
    }

    private static StudentApplicationChangeDTO ToChangeDto(StudentApplicationChange change) => new()
    {
      Id = change.Id,
      ChangeType = change.ChangeType,
      RequestedOn = change.RequestedOn,
      Reason = change.Reason,
      OriginalStartDate = change.OriginalStartDate,
      NewStartDate = change.NewStartDate,
      DaysBeforeStart = change.DaysBeforeStart,
      DepositOutcome = change.DepositOutcome,
      DepositRetainedUntil = change.DepositRetainedUntil,
      PreviousStatus = change.PreviousStatus,
      NewStatus = change.NewStatus,
      SpecialApprovalReason = change.SpecialApprovalReason,
      InternalNote = change.InternalNote,
      CreatedByName = change.CreatedByName,
      CreatedAt = DateTime.SpecifyKind(change.CreatedAt, DateTimeKind.Utc),
    };

    /// <summary>The history of one student record and its payments, newest first; anyone who can open the record may read it.</summary>
    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("{id:guid}/change-log")]
    public async Task<ActionResult<IList<ChangeLogEntryDTO>>> GetChangeLog(Guid id, CancellationToken cancellationToken)
    {
      var application = await _context.StudentApplications.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessApplication(application, cancellationToken)) return Forbid();
      var entries = await _context.ChangeLogEntries.AsNoTracking()
        .Where(x => x.StudentApplicationId == id)
        .OrderByDescending(x => x.ChangedAt)
        .Take(500)
        .ToListAsync(cancellationToken);
      return Ok(entries.Select(x => new ChangeLogEntryDTO
      {
        Field = x.Field,
        OldValue = x.OldValue,
        NewValue = x.NewValue,
        Reason = x.Reason,
        ChangedByName = x.ChangedByName,
        ChangedAt = DateTime.SpecifyKind(x.ChangedAt, DateTimeKind.Utc),
      }).ToList());
    }

    /// <summary>The logged fields of a student record, as Chinese labels and display text.</summary>
    private async Task<Dictionary<string, string?>> LoggedFieldsAsync(StudentApplication application)
    {
      var schoolName = await _context.Schools.AsNoTracking().Where(x => x.Id == application.SchoolId).Select(x => x.Name).FirstOrDefaultAsync();
      return new Dictionary<string, string?>
      {
        ["报名学校"] = schoolName,
        ["学生状态"] = application.Status,
        ["签证状态"] = application.VisaStatus,
        ["报名日期"] = ChangeLog.Date(application.EnrollmentDate),
        ["入学日期"] = ChangeLog.Date(application.StartDate),
        ["结束日期"] = ChangeLog.Date(application.EndDate),
        ["负责顾问"] = await EmployeeNameAsync(application.ConsultantUserId),
        ["助理顾问"] = await EmployeeNameAsync(application.AssistantUserId),
        ["应付费用"] = FeeItemsText(DeserializeDetails<StudentFeeItemDTO>(application.FeeItemsJson)),
        ["学生档案"] = application.StudentProfileId == null ? null : await _context.StudentProfiles.AsNoTracking()
          .Where(x => x.Id == application.StudentProfileId).Select(x => x.PassportName + " " + (x.ChineseName ?? "")).FirstOrDefaultAsync(),
        ["报名国家"] = application.Country,
        ["续费上一单"] = application.PreviousApplicationId == null ? null : await _context.StudentApplications.AsNoTracking()
          .Where(x => x.Id == application.PreviousApplicationId).Select(x => x.OrderNumber ?? x.StudentFirstName).FirstOrDefaultAsync(),
        ["续费类型"] = application.OrderKind,
        ["学生报价"] = application.QuoteAmount == null ? null
          : ChangeLog.Money(application.QuoteAmount.Value, application.QuoteCurrencyCode ?? "CNY")
            + (application.QuoteCnyAmount == null || application.QuoteCurrencyCode == "CNY" ? "" : $"（约 {ChangeLog.Money(application.QuoteCnyAmount.Value, "CNY")}）"),
        ["推荐人"] = application.NoReferrer ? "无推荐人" : application.ReferrerName,
        ["走读"] = application.NoAccommodation ? "走读" + (application.StayAddress == null ? "" : $"，住 {application.StayAddress}") : null,
        ["推荐费"] = application.ReferralFee == null ? null
          : $"{ChangeLog.Money(application.ReferralFee.Value, "CNY")} · {(application.ReferralFeePaid ? "已付" : "未付")}",
        ["取消原因"] = application.CancelReason,
        ["保留到期"] = ChangeLog.Date(application.HoldUntil),
      };
    }

    /// <summary>续费类型 (user decision 2026-12-04).</summary>
    internal const string InSchoolRenewal = "在校续费";
    internal const string ReturningOrder = "再次报名";
    private static readonly HashSet<string> OrderKinds = new(StringComparer.Ordinal) { InSchoolRenewal, ReturningOrder };

    private static readonly HashSet<string> AllowedCountries = new(StringComparer.Ordinal)
    {
      "菲律宾", "爱尔兰", "英国", "新加坡", "马来西亚", "加拿大", "美国", "澳大利亚", "新西兰", "马耳他", "其他",
    };

    /// <summary>
    /// Applies and checks the order fields (finance phase 1): enrollment date not after the start date, a cancelled order needs a
    /// reason, and linked students, earlier orders and referrers must exist and be visible to the employee.
    /// </summary>
    internal const string SettledAgentMessage = "这个订单的推荐费已经和代理结算过，不能直接改代理；请先在“代理”页撤销那次结算。";

    private Task<bool> HasAgentSettlementAsync(Guid applicationId, CancellationToken cancellationToken) =>
      _context.AgentSettlementLines.AnyAsync(x => x.StudentApplicationId == applicationId, cancellationToken);

    private async Task<string?> ApplyOrderAsync(StudentApplication application, StudentOrderFieldsDTO? order, CancellationToken cancellationToken, bool creating = false)
    {
      order ??= new StudentOrderFieldsDTO();
      // User decision 2026-12-02: school, course, room, weeks and start date are chosen at registration and later changed, never
      // filled in afterwards; the one exception is 定金已交，学校和日期待定, kept as 保留 with a tentative school.
      application.SchoolPending = order.SchoolPending;
      if (order.SchoolPending) application.Status = "保留";
      // 走读 (user request 2026-12-05): no room plans; the room name says 走读 wherever a room shows (lists, student pages, arrivals).
      if (order.NoAccommodation && DeserializeDetails<StudentApplicationPlanDTO>(application.AccommodationPlansJson).Any(x => !string.IsNullOrWhiteSpace(x.Name)))
      {
        return "走读不用选住宿：要住学校宿舍，请取消“走读”。";
      }
      application.NoAccommodation = order.NoAccommodation;
      application.StayAddress = order.NoAccommodation ? Limit(TrimToNull(order.StayAddress), 200) : null;
      if (order.NoAccommodation)
      {
        application.AccommodationPlansJson = null;
        application.AccommodationName = WalkInName;
      }
      else if (application.AccommodationName == WalkInName) application.AccommodationName = null;
      if (creating && !order.SchoolPending &&
          (application.CourseName == null || application.AccommodationName == null || application.StartDate == null))
      {
        return "报名时请选好课程、住宿（走读的勾“走读”）、周数和开始日期；学校和日期还没定的，请勾选“已交定金，学校和日期待定”。";
      }
      if (application.EnrollmentDate.HasValue && application.StartDate.HasValue && application.EnrollmentDate.Value.Date > application.StartDate.Value.Date)
      {
        return "报名日期不能晚于入学日期。";
      }
      var userId = await GetCurrentUserIdAsync() ?? "";
      if (order.StudentProfileId is Guid profileId && profileId != application.StudentProfileId)
      {
        var profiles = _context.StudentProfiles.Where(x => x.Id == profileId);
        if (!SeesAllStudents()) profiles = profiles.Where(StudentOwnership.ProfileVisibleTo(_context.StudentApplications, _context.OnlineOrders, userId));
        if (!await profiles.AnyAsync(cancellationToken)) return "找不到这个学生档案，或者它属于其他顾问的学生，请联系管理关联。";
      }
      application.StudentProfileId = order.StudentProfileId;

      var country = TrimToNull(order.Country);
      if (country != null && !AllowedCountries.Contains(country)) return "报名国家无效。";
      application.Country = country;

      if (order.PreviousApplicationId is Guid previousId && previousId != application.PreviousApplicationId)
      {
        if (previousId == application.Id) return "续费订单不能关联它自己。";
        var previous = _context.StudentApplications.Where(x => x.Id == previousId);
        if (!SeesAllStudents()) previous = previous.Where(StudentOwnership.VisibleTo(userId));
        var previousProfile = await previous.Select(x => new { x.StudentProfileId }).FirstOrDefaultAsync(cancellationToken);
        if (previousProfile == null) return "找不到要续费的上一张订单。";
        if (previousProfile.StudentProfileId != null && order.StudentProfileId != null && previousProfile.StudentProfileId != order.StudentProfileId)
        {
          return "上一张订单是另一个学生档案的，续费要关联同一个学生的订单。";
        }
      }
      application.PreviousApplicationId = order.PreviousApplicationId;
      // 续费类型 (user decision 2026-12-04): a renewal always names the order it follows.
      var orderKind = TrimToNull(order.OrderKind);
      if (orderKind != null && !OrderKinds.Contains(orderKind)) return "续费类型无效。";
      if (orderKind != null && application.PreviousApplicationId == null) return "续费订单要先选上一张订单。";
      application.OrderKind = orderKind;
      // A new renewal reaches the student's own account even when the order has no email or the account uses another one.
      if (creating && application.StudentUserId == null && application.PreviousApplicationId is Guid followsId)
      {
        application.StudentUserId = await _context.StudentApplications.Where(x => x.Id == followsId)
          .Select(x => x.StudentUserId).FirstOrDefaultAsync(cancellationToken);
      }

      if (order.QuoteAmount.HasValue)
      {
        var currency = TrimToNull(order.QuoteCurrencyCode)?.ToUpperInvariant() ?? "";
        if (!AllowedPaymentCurrencies.Contains(currency)) return "请选择学生报价的币种。";
        application.QuoteAmount = order.QuoteAmount;
        application.QuoteCurrencyCode = currency;
        application.QuoteCnyAmount = currency == "CNY" ? order.QuoteAmount : order.QuoteCnyAmount;
        application.QuoteRateDate = currency == "CNY" ? null : order.QuoteRateDate?.Date;
      }
      else
      {
        application.QuoteAmount = null;
        application.QuoteCurrencyCode = null;
        application.QuoteCnyAmount = null;
        application.QuoteRateDate = null;
      }

      // The system quote follows the order's latest course, room and dates (the order form prices them with the school's
      // calculator, user request 2026-12-02); a different 学生报价 needs a reason (user decision 2026-12-02).
      if (order.SystemQuoteAmount != null) application.SystemQuoteAmount = order.SystemQuoteAmount;
      application.QuoteDifferenceReason = Limit(TrimToNull(order.QuoteDifferenceReason), 300);
      if (application.SystemQuoteAmount is decimal systemQuote && application.QuoteAmount is decimal quoted &&
          Math.Abs(systemQuote - quoted) >= 0.5m && application.QuoteDifferenceReason == null)
      {
        return $"学生报价和系统报价（{systemQuote:0.##}）不一样，请填写差价原因（比如优惠、团报价、改了币种）。";
      }

      // A fee already settled with an agency stays with that agency: its settlement lines, ledger rows and the screenshot the agency
      // sees belong to it, so the agency changes only after the owner undoes that settlement on the 代理 page (user decision 2026-12-04).
      if (!creating && order.ReferralAgentId != application.ReferralAgentId && await HasAgentSettlementAsync(application.Id, cancellationToken))
        return SettledAgentMessage;

      decimal? defaultFee = null;
      if (order.ReferralAgentId is Guid agentId)
      {
        var agent = await _context.ReferralAgents.AsNoTracking().FirstOrDefaultAsync(x => x.Id == agentId, cancellationToken);
        if (agent == null) return "找不到所选代理。";
        application.ReferralAgentId = agentId;
        application.ReferrerProfileId = null;
        application.ReferrerName = Limit(agent.Name, 100);
        defaultFee = ReferralFees.Default(agent.FeeMode, agent.FeeAmount, agent.FeePercent, application.QuoteCnyAmount);
      }
      else if (order.ReferrerProfileId is Guid referrerId)
      {
        var referrer = await _context.StudentProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.Id == referrerId, cancellationToken);
        if (referrer == null) return "找不到所选推荐人。";
        application.ReferralAgentId = null;
        application.ReferrerProfileId = referrerId;
        application.ReferrerName = Limit(string.IsNullOrWhiteSpace(referrer.ChineseName) ? referrer.PassportName : referrer.ChineseName, 100);
        defaultFee = ReferralFees.Default(referrer.ReferralFeeMode, referrer.ReferralFeeAmount, referrer.ReferralFeePercent, application.QuoteCnyAmount);
      }
      else
      {
        application.ReferralAgentId = null;
        application.ReferrerProfileId = null;
        application.ReferrerName = Limit(TrimToNull(order.ReferrerName), 100);
      }
      // 无推荐人 (user request 2026-12-05) is a choice of its own, so an empty referrer is no longer a guess.
      if (order.NoReferrer && application.ReferrerName != null) return "选了“无推荐人”，就不要再填推荐人或代理。";
      application.NoReferrer = order.NoReferrer;
      if (order.ReferralFee.HasValue && application.ReferrerName == null) return "填写推荐费时请同时填写推荐人。";
      // An empty fee takes the referrer's own rule: a fixed amount or a percentage of the quoted school fees in yuan.
      application.ReferralFee = order.ReferralFee ?? defaultFee;
      // An agency's fee is paid only by a settlement on the 代理 page, which writes the ledger row and the screenshot the agency sees
      // (2026-12-04); here its 已付 stays as the settlements set it, and a request to change it is refused.
      if (application.ReferralAgentId != null)
      {
        if (SeesAllStudents() && order.ReferralFeePaid != application.ReferralFeePaid) return ReferralsController.AgencyFeeMessage;
      }
      else
      {
        // Paying a referral fee is a finance step (管理 or the owner, also on the 推荐费 page); a 顾问 cannot tick it here.
        var paid = order.ReferralFee.HasValue && (SeesAllStudents() ? order.ReferralFeePaid : application.ReferralFeePaid);
        if (paid != application.ReferralFeePaid)
        {
          application.ReferralFeePaidAt = paid ? DateTime.UtcNow : null;
          application.ReferralFeePaidByName = paid ? Limit(CurrentUserName(), 256) : null;
        }
        application.ReferralFeePaid = paid;
      }

      if (application.Status == "已取消")
      {
        var cancelReason = TrimToNull(order.CancelReason);
        if (cancelReason == null) return "取消订单请填写取消原因和退款处理（退款金额，或定金不退）。";
        application.CancelReason = Limit(cancelReason, 500);
        application.CancelledAt ??= DateTime.UtcNow;
      }
      else
      {
        application.CancelReason = null;
        application.CancelledAt = null;
      }
      // 保留 keeps the deposit at most one year (user rule 2026-11-24), counted from the original start (user decision 2026-12-03):
      // default DefaultHoldUntil, never later than MaxHoldUntil.
      if (application.Status == "保留")
      {
        var holdUntil = order.HoldUntil?.Date ?? application.HoldUntil ?? DefaultHoldUntil(application.StartDate);
        if (holdUntil > MaxHoldUntil(application.StartDate)) return "定金最长保留一年（从原定入学日算起），保留到期日不能再晚。";
        application.HoldUntil = holdUntil;
      }
      else
      {
        application.HoldUntil = null;
      }
      return null;
    }

    private async Task<string?> EmployeeNameAsync(string? userId)
    {
      if (userId == null) return null;
      var user = await _userManager.FindByIdAsync(userId);
      return user == null ? userId : $"{user.FirstName} {user.LastName}".Trim();
    }

    private static string? FeeItemsText(IEnumerable<StudentFeeItemDTO> items)
    {
      var parts = items.Select(item =>
        $"{item.Name} {ChangeLog.Money(item.Amount, item.CurrencyCode)}{(item.DueDate == null ? "" : " 截止 " + ChangeLog.Date(item.DueDate))}").ToList();
      return parts.Count == 0 ? null : string.Join("；", parts);
    }

    private static string PaymentText(StudentPayment payment) => StudentReceipts.Text(payment);

    /// <summary>管理 and Admin see every student; 顾问 and 助理顾问 only their own (user decision 2026-11-30).</summary>
    private bool SeesAllStudents() => User.IsInRole("Admin") || User.IsInRole("Manager");

    /// <summary>A 助理顾问: a Staff account marked IsAssistantConsultant.</summary>
    private async Task<bool> IsAssistantAsync()
    {
      if (SeesAllStudents()) return false;
      var userId = await GetCurrentUserIdAsync();
      var user = userId == null ? null : await _userManager.FindByIdAsync(userId);
      return user == null || user.IsAssistantConsultant;
    }

    /// <summary>
    /// Who reviews and publishes an order (user decision 2026-12-03): 管理 and the owner every order; a 主顾问 (Staff, not 助理顾问)
    /// the orders whose 主顾问 they are. A 助理顾问's change therefore goes to that 主顾问, and the 主顾问's own change can reach the
    /// student at once. Orders linked to no 主顾问 stay with 管理.
    /// </summary>
    private async Task<bool> CanReviewApplicationAsync(StudentApplication application, CancellationToken cancellationToken)
    {
      if (SeesAllStudents()) return true;
      if (!User.IsInRole("Staff") || application.ConsultantUserId == null) return false;
      var userId = await GetCurrentUserIdAsync();
      if (userId == null || application.ConsultantUserId != userId || await IsAssistantAsync()) return false;
      return await CanManageStudents(application.SchoolId, cancellationToken);
    }

    private async Task<bool> CanAccessApplication(StudentApplication application, CancellationToken cancellationToken)
    {
      if (!await CanManageStudents(application.SchoolId, cancellationToken)) return false;
      if (SeesAllStudents()) return true;
      var userId = await GetCurrentUserIdAsync();
      return StudentOwnership.CanSee(application.ConsultantUserId, application.AssistantUserId, userId);
    }

    /// <summary>
    /// The employee links a create or update may set. Both must be active employee accounts (an assistant link must be a 助理顾问).
    /// On create, a 顾问 or 助理顾问 who leaves both empty is linked themselves, so a new record never becomes visible to everyone;
    /// an update keeps an old unlinked record unlinked until someone picks the accounts.
    /// </summary>
    private async Task<(string? Error, string? ConsultantUserId, string? AssistantUserId)> ResolveEmployeeLinksAsync(
      string? requestedConsultantId, string? requestedAssistantId, bool linkSelfWhenEmpty, CancellationToken cancellationToken,
      string? currentConsultantId = null, string? currentAssistantId = null)
    {
      var consultantId = TrimToNull(requestedConsultantId);
      var assistantId = TrimToNull(requestedAssistantId);
      // A link that is already on the record stays valid even if that employee has since been deactivated.
      if (consultantId != null && consultantId != currentConsultantId)
      {
        var consultant = await _userManager.FindByIdAsync(consultantId);
        if (consultant == null || consultant.IsAssistantConsultant || consultant.DeactivatedAt != null ||
            !(await _userManager.IsInRoleAsync(consultant, "Staff") || await _userManager.IsInRoleAsync(consultant, "Manager") || await _userManager.IsInRoleAsync(consultant, "Admin")))
        {
          return ("负责顾问（主顾问）必须是顾问、管理或老板账号。", null, null);
        }
      }
      if (assistantId != null && assistantId != currentAssistantId)
      {
        var assistant = await _userManager.FindByIdAsync(assistantId);
        if (assistant == null || !assistant.IsAssistantConsultant || assistant.DeactivatedAt != null || !await _userManager.IsInRoleAsync(assistant, "Staff"))
        {
          return ("助理顾问必须是助理顾问账号。", null, null);
        }
      }
      if (linkSelfWhenEmpty && (consultantId == null || assistantId == null) && !SeesAllStudents())
      {
        var me = await GetCurrentUserIdAsync();
        var self = me == null ? null : await _userManager.FindByIdAsync(me);
        if (self == null) return ("没有找到当前员工账号。", null, null);
        // A 顾问 who leaves 负责顾问 empty takes the order; a 助理顾问 is linked as the assistant and must choose the 主顾问.
        if (self.IsAssistantConsultant) assistantId ??= self.Id; else consultantId ??= self.Id;
      }
      // On an edit, a 顾问 or 助理顾问 who leaves 负责顾问 empty (保持不变) keeps the current 主顾问.
      if (!linkSelfWhenEmpty && consultantId == null && assistantId != null && !SeesAllStudents()) consultantId = currentConsultantId;
      // User decision 2026-12-02: every 助理顾问 works under a 主顾问 (a 顾问, 管理 or the owner).
      if (assistantId != null && consultantId == null) return (StudentOwnership.AssistantNeedsLead, null, null);
      return (null, consultantId, assistantId);
    }

    private string ResolvePrivateDocumentPath(string relativePath)
    {
      var configuredRoot = _configuration["StudentDocuments:RootPath"];
      var rootPath = string.IsNullOrWhiteSpace(configuredRoot)
        ? Path.Combine(_environment.ContentRootPath, "App_Data", "student-documents")
        : Path.IsPathRooted(configuredRoot)
          ? configuredRoot
          : Path.Combine(_environment.ContentRootPath, configuredRoot);
      var root = Path.GetFullPath(rootPath)
        .TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
      var candidate = Path.GetFullPath(Path.Combine(root, relativePath.Replace('/', Path.DirectorySeparatorChar)));
      if (!candidate.StartsWith($"{root}{Path.DirectorySeparatorChar}", StringComparison.OrdinalIgnoreCase)) throw new InvalidOperationException("Invalid document path.");
      return candidate;
    }

    private static StudentApplicationDTO ToDto(StudentApplication application, bool includeInternalNotes)
    {
      var coursePlans = DeserializeDetails<StudentApplicationPlanDTO>(application.CoursePlansJson);
      var accommodationPlans = DeserializeDetails<StudentApplicationPlanDTO>(application.AccommodationPlansJson);
      if (coursePlans.Count == 0 && !string.IsNullOrWhiteSpace(application.CourseName))
      {
        coursePlans.Add(new StudentApplicationPlanDTO
        {
          Key = "legacy-course",
          ParticipantKey = "primary",
          Name = application.CourseName,
          StartDate = application.StartDate,
          EndDate = application.EndDate,
          Weeks = CalculateWeeks(application.StartDate, application.EndDate),
        });
      }
      if (accommodationPlans.Count == 0 && !application.NoAccommodation && !string.IsNullOrWhiteSpace(application.AccommodationName))
      {
        accommodationPlans.Add(new StudentApplicationPlanDTO
        {
          Key = "legacy-accommodation",
          ParticipantKey = "primary",
          Name = application.AccommodationName,
          StartDate = application.StartDate,
          EndDate = application.EndDate,
          Weeks = CalculateWeeks(application.StartDate, application.EndDate),
        });
      }

      var feeItems = DeserializeDetails<StudentFeeItemDTO>(application.FeeItemsJson);
      var requestedDocuments = DeserializeDetails<StudentRequestedDocumentDTO>(application.RequestedDocumentsJson);
      ApplyUploadStatuses(requestedDocuments, application.Submissions);

      var dto = new StudentApplicationDTO
      {
        Id = application.Id,
        FeeItems = feeItems,
        FeeSummaries = FeeSummariesOf(application, feeItems),
        RequestedDocuments = requestedDocuments,
        ConsultantName = application.ConsultantName,
        ConsultantUserId = includeInternalNotes ? application.ConsultantUserId : null,
        AssistantUserId = includeInternalNotes ? application.AssistantUserId : null,
        Order = includeInternalNotes ? OrderDto(application) : null,
        OrderKind = application.OrderKind,
        PreviousApplicationId = application.PreviousApplicationId,
        Submissions = StudentSubmissions(application),
        StudentFirstName = application.StudentFirstName ?? application.StudentUser?.FirstName ?? "",
        StudentLastName = application.StudentLastName ?? application.StudentUser?.LastName ?? "",
        StudentName = $"{application.StudentFirstName ?? application.StudentUser?.FirstName} {application.StudentLastName ?? application.StudentUser?.LastName}".Trim(),
        StudentEmail = application.StudentEmail ?? application.StudentUser?.Email,
        StudentPhone = application.StudentPhone ?? application.StudentUser?.PhoneNumber,
        HasStudentAccount = application.StudentUserId != null,
        EnrollmentType = AllowedEnrollmentTypes.Contains(application.EnrollmentType) ? application.EnrollmentType : "单人报名",
        EnrollmentDate = application.EnrollmentDate ?? application.CreatedAt.Date,
        VisaStatus = AllowedVisaStatuses.Contains(application.VisaStatus) ? application.VisaStatus : "未确认",
        Members = DeserializeDetails<StudentApplicationMemberDTO>(application.MembersJson),
        CoursePlans = coursePlans,
        AccommodationPlans = accommodationPlans,
        StudyWeeks = CalculateStudyWeeks(coursePlans, application.StartDate, application.EndDate),
        SchoolId = application.SchoolId,
        SchoolName = application.School?.Name ?? "",
        CourseName = application.CourseName,
        AccommodationName = application.AccommodationName,
        StartDate = application.StartDate,
        EndDate = application.EndDate,
        Status = EffectiveStatus(application.Status, application.StartDate, application.EndDate),
        StudentVisibleNotes = application.StudentVisibleNotes,
        StudentHiddenSections = SplitHiddenSections(application.StudentHiddenSections),
        LastEditedByName = includeInternalNotes ? application.LastEditedByName : null,
        InternalNotes = includeInternalNotes ? application.InternalNotes : null,
        CreatedAt = application.CreatedAt,
        LastUpdated = application.LastUpdated,
        ReviewStatus = application.ReviewStatus,
        ChangeSummary = application.ChangeSummary,
        SubmittedByName = application.SubmittedByName,
        SubmittedAt = application.SubmittedAt,
        PublishedByName = application.PublishedByName,
        PublishedAt = application.PublishedAt,
        Documents = application.Documents.Where(x => !x.IsPendingDeletion && (includeInternalNotes || x.IsVisibleToStudent))
          .OrderByDescending(x => x.UploadedAt).Select(ToDocumentDto).ToList(),
        Payments = application.Payments
          .Where(payment => includeInternalNotes || (payment.ReviewStatus == ConfirmedPaymentStatus && payment.IsVisibleToStudent))
          .OrderByDescending(payment => payment.PaidAt)
          .ThenByDescending(payment => payment.SubmittedAt)
          .Select(payment => ToPaymentDto(payment, includeInternalNotes))
          .ToList(),
      };
      // Employees see what publishing would change for the student (user request 2026-12-03).
      if (includeInternalNotes && application.ReviewStatus != PublishedReviewStatus)
      {
        dto.PendingChanges = StudentChangeList.Describe(DeserializeSnapshot(application.PublishedSnapshotJson), dto);
      }
      if (includeInternalNotes) dto.StudentNotice = NoticeDto(application);
      if (includeInternalNotes) dto.Changes = application.Changes.OrderByDescending(x => x.CreatedAt).Select(ToChangeDto).ToList();
      return dto;
    }

    /// <summary>The order's 提醒学生 state for employees (user decision 2026-12-04).</summary>
    private static StudentNoticeDTO NoticeDto(StudentApplication application)
    {
      var lines = StudentNotice.Lines(application);
      var first = StudentNotice.IsFirst(application);
      return new StudentNoticeDTO
      {
        Pending = lines.Count > 0,
        Since = lines.Count > 0 ? application.StudentNoticeSince : null,
        Lines = lines,
        Preview = lines.Count > 0 ? StudentNotifications.OrderNoticeHeadline(application.School?.Name ?? "", first).TrimEnd() : null,
        HasAccount = application.StudentUserId != null,
        CanEmail = StudentNotifications.CanEmail(application.StudentUser),
        CanWeChat = StudentNotifications.CanWeChat(application.StudentUser),
        SentAt = application.StudentNoticeSentAt,
        SentByName = application.StudentNoticeSentByName,
        SentHow = application.StudentNoticeSentHow,
      };
    }

    private static StudentApplicationDocumentDTO ToDocumentDto(StudentApplicationDocument document) => new()
    {
      Id = document.Id,
      DocumentType = document.DocumentType,
      DisplayName = document.DisplayName,
      OriginalFileName = document.OriginalFileName,
      SizeBytes = document.SizeBytes,
      IsVisibleToStudent = document.IsVisibleToStudent,
      UploadedAt = document.UploadedAt,
      DownloadUrl = $"student-applications/{document.StudentApplicationId}/documents/{document.Id}",
    };

    private static StudentPaymentDTO ToPaymentDto(StudentPayment payment, bool employeeView = true)
    {
      var application = payment.StudentApplication;
      var studentName = $"{application?.StudentFirstName ?? application?.StudentUser?.FirstName} {application?.StudentLastName ?? application?.StudentUser?.LastName}".Trim();
      return new StudentPaymentDTO
      {
        Id = payment.Id,
        StudentApplicationId = payment.StudentApplicationId,
        StudentName = studentName,
        SchoolName = application?.School?.Name ?? "",
        PayerName = payment.PayerName,
        PaymentType = payment.PaymentType,
        Amount = payment.Amount,
        RefundedAmount = payment.Refunds.Where(refund => refund.Status == "Confirmed").Sum(refund => refund.Amount),
        CurrencyCode = payment.CurrencyCode,
        PaidAt = payment.PaidAt,
        PaymentMethod = payment.PaymentMethod,
        // A student's own copy carries only what the student portal and mini program show: never the 顾问备注, the account or the
        // part that goes to the school (user report 2026-12-04: 学生不能看到我们交给学校多少钱).
        ReceivingAccount = employeeView ? payment.ReceivingAccount : null,
        ReferenceNumber = payment.ReferenceNumber,
        Note = employeeView ? payment.Note : null,
        ReviewStatus = payment.ReviewStatus,
        SubmittedByName = payment.SubmittedByName,
        SubmittedAt = payment.SubmittedAt,
        ReviewedByName = payment.ReviewedByName,
        ReviewedAt = payment.ReviewedAt,
        ReviewNote = employeeView ? payment.ReviewNote : null,
        OriginalFileName = payment.OriginalFileName,
        SizeBytes = payment.SizeBytes,
        IsVisibleToStudent = payment.IsVisibleToStudent,
        DownloadUrl = $"student-applications/{payment.StudentApplicationId}/payments/{payment.Id}/receipt",
        OrderNumber = employeeView ? application?.OrderNumber : null,
        PaidToSchool = payment.PaidToSchool,
        SchoolNetAmount = employeeView ? payment.SchoolNetAmount : null,
        CnyAmount = employeeView ? payment.CnyAmount : null,
        PaymentGroupId = employeeView ? payment.PaymentGroupId : null,
        Warning = employeeView ? payment.Warning : null,
      };
    }

    private static StudentOrderFieldsDTO OrderDto(StudentApplication application) => new()
    {
      OrderNumber = application.OrderNumber,
      StudentProfileId = application.StudentProfileId,
      StudentProfileName = application.StudentProfile == null ? null
        : $"{application.StudentProfile.ChineseName} {application.StudentProfile.PassportName}".Trim(),
      Country = application.Country,
      PreviousApplicationId = application.PreviousApplicationId,
      OrderKind = application.OrderKind,
      QuoteAmount = application.QuoteAmount,
      SchoolBillAmount = application.SchoolInvoiceAmount,
      SchoolBillCurrency = application.SchoolInvoiceCurrency,
      QuoteCurrencyCode = application.QuoteCurrencyCode,
      QuoteCnyAmount = application.QuoteCnyAmount,
      QuoteRateDate = application.QuoteRateDate,
      ReferrerProfileId = application.ReferrerProfileId,
      ReferrerName = application.ReferrerName,
      ReferralFee = application.ReferralFee,
      ReferralFeePaid = application.ReferralFeePaid,
      NoReferrer = application.NoReferrer,
      NoAccommodation = application.NoAccommodation,
      StayAddress = application.StayAddress,
      CancelReason = application.CancelReason,
      CancelledAt = application.CancelledAt,
      HoldUntil = application.HoldUntil,
      DealDate = application.Payments.Where(payment => payment.ReviewStatus == ConfirmedPaymentStatus)
        .Select(payment => (DateTime?)payment.PaidAt.Date).Min(),
      ContractSignedAt = application.ContractSignedAt,
      ContractSignedByName = application.ContractSignedByName,
      Campus = application.Campus,
      SchoolPending = application.SchoolPending,
      SystemQuoteAmount = application.SystemQuoteAmount,
      QuoteDifferenceReason = application.QuoteDifferenceReason,
      ReferralAgentId = application.ReferralAgentId,
      ReferralAgentName = application.ReferralAgent?.Name,
      // Every employee who can open the order sees its open red flags and warnings (user decision 2026-12-02).
      OpenChecks = OrderChecks.Open(application, returning: false).Select(x => x.Text).ToList(),
      Warnings = OrderChecks.For(application, returning: false).Where(x => x.Level == OrderChecks.Warn).Select(x => x.Text).ToList(),
      ReminderMarks = DeserializeDetails<OrderReminderMarkDTO>(application.ReminderMarksJson)
        .Select(item => { item.RemindedAt = DateTime.SpecifyKind(item.RemindedAt, DateTimeKind.Utc); return item; }).ToList(),
      SimShipped = !string.IsNullOrWhiteSpace(application.SimTrackingNumber),
      EntryQrUploaded = !string.IsNullOrWhiteSpace(application.EntryQrPath),
      ArrivalAt = application.ArrivalAt,
      Arrived = application.ArrivedAt != null,
    };

    /// <summary>
    /// Every confirmed payment, refunds taken off later, whether or not the student sees its line: 学生能看到 only decides what the
    /// student is shown, never whether money counts as paid (owner report 2026-12-05: imported 定金 without a receipt are hidden from the
    /// student, so 何佳燕 LX-0211 showed 还欠 296 美元 after paying in full, and 121 orders showed money owed that was paid). 已付, 待付
    /// and the payment reminders all use it.
    /// </summary>
    internal static IList<StudentPaymentDTO> PaidPayments(StudentApplication application) =>
      application.Payments
        .Where(payment => payment.ReviewStatus == ConfirmedPaymentStatus)
        .Select(payment => ToPaymentDto(payment, employeeView: false))
        .ToList();

    /// <summary>
    /// The order's fee summary with every confirmed payment counted (<see cref="PaidPayments"/>); a balance that is no longer chased
    /// (<see cref="BalanceClosed"/>) is moved to NotCollected.
    /// </summary>
    internal static IList<StudentFeeSummaryDTO> FeeSummariesOf(StudentApplication application, IList<StudentFeeItemDTO> feeItems)
    {
      var summaries = ComputeFeeSummaries(feeItems, PaidPayments(application), FeeQuote.Of(application));
      if (!BalanceClosed(application)) return summaries;
      var history = application.StartDate is DateTime start && start.Date < BalanceHistoryBefore;
      foreach (var summary in summaries)
      {
        if (summary.Remaining > 0)
        {
          summary.NotCollected = summary.Remaining;
          summary.Remaining = 0;
          summary.NextDueDate = null;
          summary.NextDueAmount = null;
        }
        // A history order that shows more paid than due holds money of a group or renewal order (LX-0106 kept its 续费 money):
        // nothing to refund. A cancelled order from the payroll start on keeps its 多收, which may be a refund still owed.
        if (history && summary.Overpaid > 0)
        {
          summary.ClosedOverpaid = summary.Overpaid;
          summary.Overpaid = 0;
        }
      }
      return summaries;
    }

    /// <summary>The payroll start: the books and pay before it were settled in the spreadsheet (finance.md).</summary>
    internal static readonly DateTime BalanceHistoryBefore = new(2026, 11, 1);

    /// <summary>
    /// Orders whose balance is no longer chased (owner decision 2026-12-05: "不要增加工作人员工作量，反复确认和处理"): a cancelled order,
    /// and a student who started before the payroll start and is at school or finished, whose money was settled in that month's pay
    /// sheet and books. What their fee lines still show as owed is a rate or discount difference, money kept on a group or renewal
    /// order, or a 定金 the spreadsheet never had; no list, filter or reminder should send anyone after it. The records stay as they are.
    /// </summary>
    internal static bool BalanceClosed(StudentApplication application)
    {
      var status = EffectiveStatus(application.Status, application.StartDate, application.EndDate);
      if (status == "已取消") return true;
      return status is "已入学" or "已完成" && application.StartDate is DateTime start && start.Date < BalanceHistoryBefore;
    }

    /// <summary>The confirmed payments the student sees in their own payment list.</summary>
    private static IList<StudentPaymentDTO> ConfirmedPayments(StudentApplication application) =>
      application.Payments
        .Where(payment => payment.ReviewStatus == ConfirmedPaymentStatus && payment.IsVisibleToStudent)
        .OrderByDescending(payment => payment.PaidAt)
        .ThenByDescending(payment => payment.SubmittedAt)
        .Select(payment => ToPaymentDto(payment, employeeView: false))
        .ToList();

    private static IList<StudentSubmissionDTO> StudentSubmissions(StudentApplication application) =>
      application.Submissions
        .OrderByDescending(submission => submission.SubmittedAt)
        .Select(ToSubmissionDto)
        .ToList();

    private static StudentSubmissionDTO ToSubmissionDto(StudentSubmission submission) => new()
    {
      Id = submission.Id,
      StudentApplicationId = submission.StudentApplicationId,
      DocumentType = submission.DocumentType,
      StudentNote = submission.StudentNote,
      OriginalFileName = submission.OriginalFileName,
      SizeBytes = submission.SizeBytes,
      ReviewStatus = submission.ReviewStatus,
      SubmittedAt = submission.SubmittedAt,
      ReviewedByName = submission.ReviewedByName,
      ReviewedAt = submission.ReviewedAt,
      ReviewNote = submission.ReviewNote,
      DownloadUrl = $"student-applications/{submission.StudentApplicationId}/submissions/{submission.Id}/file",
    };

    /// <summary>The order's agreed price, so a yuan payment can count toward fees in the quote's currency.</summary>
    public sealed record FeeQuote(decimal? Amount, string? CurrencyCode, decimal? CnyAmount)
    {
      public static FeeQuote Of(StudentApplication application) => new(application.QuoteAmount, application.QuoteCurrencyCode, application.QuoteCnyAmount);
    }

    /// <summary>
    /// Confirmed payments per fee currency, refunds taken off. A yuan payment on an order with no yuan fees counts toward the quote
    /// currency's fees at the order's agreed rate (报价人民币 ÷ 报价金额): students pay dollar fees in yuan (user report 2026-12-04, an
    /// order quoted 1,745.50 美元 = 11,623 人民币 still showed 还欠 1,745.50 美元 after 11,819 人民币 were confirmed).
    /// </summary>
    internal static Dictionary<string, decimal> PaidByFeeCurrency(IList<StudentFeeItemDTO> feeItems, IList<StudentPaymentDTO> confirmedPayments, FeeQuote? quote)
    {
      var paid = PaidByFeeCurrency(feeItems, confirmedPayments, quote, out var converted);
      // Yuan paid against a dollar quote lands a little above or below it once the rate is redone (何佳燕 LX-0211, 2026-12-05: 29 人民币
      // on 11,623): within RateTolerance of what is due it counts as exactly paid, so nobody is sent to refund or collect a rate difference.
      foreach (var currency in converted)
      {
        var due = feeItems.Where(item => item.CurrencyCode.Equals(currency, StringComparison.OrdinalIgnoreCase)).Sum(item => item.Amount);
        if (due > 0 && Math.Abs(paid.GetValueOrDefault(currency) - due) <= due * RateTolerance) paid[currency] = due;
      }
      return paid;
    }

    /// <summary>How far yuan converted at the quote's rate may be from a dollar (or other) fee total and still count as paid in full.</summary>
    internal const decimal RateTolerance = 0.005m;

    private static Dictionary<string, decimal> PaidByFeeCurrency(IList<StudentFeeItemDTO> feeItems, IList<StudentPaymentDTO> confirmedPayments, FeeQuote? quote, out HashSet<string> converted)
    {
      converted = [];
      var feeCurrencies = feeItems.Select(item => item.CurrencyCode.ToUpperInvariant()).ToHashSet();
      var quoteCurrency = quote?.CurrencyCode?.Trim().ToUpperInvariant();
      decimal? yuanPerUnit = quote is { Amount: > 0, CnyAmount: > 0 } ? quote.CnyAmount!.Value / quote.Amount!.Value : null;
      var paid = new Dictionary<string, decimal>();
      foreach (var payment in confirmedPayments)
      {
        var currency = payment.CurrencyCode.ToUpperInvariant();
        var net = payment.Amount - payment.RefundedAmount;
        if (currency == "CNY" && !feeCurrencies.Contains("CNY") && quoteCurrency is { } target && target != "CNY"
          && feeCurrencies.Contains(target) && yuanPerUnit is > 0)
        {
          currency = target;
          net = Math.Round(net / yuanPerUnit.Value, 2);
          converted.Add(currency);
        }
        paid[currency] = paid.GetValueOrDefault(currency) + net;
      }
      return paid;
    }

    /// <summary>
    /// Per currency: the fees due, the confirmed payments toward them (<see cref="PaidByFeeCurrency"/>) and what is left. Fees are
    /// covered in due-date order, so the next deadline is the due date of the first fee the payments do not cover yet.
    /// </summary>
    private static IList<StudentFeeSummaryDTO> ComputeFeeSummaries(IList<StudentFeeItemDTO> feeItems, IList<StudentPaymentDTO> confirmedPayments, FeeQuote? quote)
    {
      var summaries = new List<StudentFeeSummaryDTO>();
      var paidBy = PaidByFeeCurrency(feeItems, confirmedPayments, quote);
      foreach (var group in feeItems.GroupBy(item => item.CurrencyCode.ToUpperInvariant()))
      {
        var paid = Math.Max(0, paidBy.GetValueOrDefault(group.Key));
        var totalDue = group.Sum(item => item.Amount);
        var remaining = Math.Max(0, totalDue - paid);
        var overpaid = Math.Max(0, paid - totalDue);
        DateTime? nextDueDate = null;
        decimal? nextDueAmount = null;
        if (remaining > 0)
        {
          decimal covered = 0;
          foreach (var item in group.OrderBy(item => item.DueDate ?? DateTime.MaxValue))
          {
            covered += item.Amount;
            if (covered <= paid) continue;
            if (item.DueDate.HasValue)
            {
              nextDueDate = item.DueDate;
              nextDueAmount = covered - paid;
            }
            break;
          }
        }

        summaries.Add(new StudentFeeSummaryDTO
        {
          CurrencyCode = group.Key,
          TotalDue = totalDue,
          Paid = paid,
          Remaining = remaining,
          Overpaid = overpaid,
          NextDueDate = nextDueDate,
          NextDueAmount = nextDueAmount,
        });
      }
      return summaries;
    }

    /// <summary>
    /// The fee items that confirmed payments do not cover yet, with the uncovered part. Payments toward a currency
    /// (<see cref="PaidByFeeCurrency"/>) cover its fees in due-date order, as in <see cref="ComputeFeeSummaries"/>.
    /// </summary>
    internal static IList<UnpaidFeeItem> UnpaidFeeItems(IList<StudentFeeItemDTO> feeItems, IList<StudentPaymentDTO> confirmedPayments, FeeQuote? quote)
    {
      var unpaid = new List<UnpaidFeeItem>();
      var paidBy = PaidByFeeCurrency(feeItems, confirmedPayments, quote);
      foreach (var group in feeItems.GroupBy(item => item.CurrencyCode.ToUpperInvariant()))
      {
        var paidLeft = Math.Max(0, paidBy.GetValueOrDefault(group.Key));
        foreach (var item in group.OrderBy(item => item.DueDate ?? DateTime.MaxValue))
        {
          var covered = Math.Min(paidLeft, item.Amount);
          paidLeft -= covered;
          if (item.Amount - covered > 0) unpaid.Add(new UnpaidFeeItem(item, item.Amount - covered));
        }
      }
      return unpaid;
    }

    private static void ApplyUploadStatuses(IList<StudentRequestedDocumentDTO> requests, IEnumerable<StudentSubmission> submissions)
    {
      foreach (var request in requests)
      {
        var latest = submissions
          .Where(submission => submission.DocumentType == request.DocumentType)
          .OrderByDescending(submission => submission.SubmittedAt)
          .FirstOrDefault();
        request.UploadStatus = latest?.ReviewStatus switch
        {
          null => "未上传",
          AcceptedSubmissionStatus => "已收到",
          ReturnedSubmissionStatus => "需重新上传",
          _ => "待确认",
        };
      }
    }

    private static string? PrepareExtras(
      IList<StudentFeeItemDTO>? requestedFees,
      IList<StudentRequestedDocumentDTO>? requestedUploads,
      out List<StudentFeeItemDTO> feeItems,
      out List<StudentRequestedDocumentDTO> requestedDocuments)
    {
      feeItems = new List<StudentFeeItemDTO>();
      requestedDocuments = new List<StudentRequestedDocumentDTO>();

      foreach (var requested in requestedFees ?? Array.Empty<StudentFeeItemDTO>())
      {
        var name = TrimToNull(requested.Name);
        if (name == null) return "请填写费用名称，或删除空白的费用。";
        if (requested.Amount <= 0 || requested.Amount > 100_000_000) return $"「{name}」的金额必须大于 0。";
        var currency = requested.CurrencyCode?.Trim().ToUpperInvariant() ?? "";
        if (!AllowedPaymentCurrencies.Contains(currency)) return $"「{name}」的币种无效。";
        var key = TrimToNull(requested.Key) ?? Guid.NewGuid().ToString("N");
        feeItems.Add(new StudentFeeItemDTO
        {
          Key = key.Length <= 50 ? key : key[..50],
          Name = name.Length <= 100 ? name : name[..100],
          Amount = decimal.Round(requested.Amount, 2),
          CurrencyCode = currency,
          DueDate = requested.DueDate?.Date,
          Note = Limit(TrimToNull(requested.Note), 200),
        });
      }
      if (feeItems.Count > 20) return "每个档案最多登记 20 项费用。";

      var types = new HashSet<string>(StringComparer.Ordinal);
      foreach (var requested in requestedUploads ?? Array.Empty<StudentRequestedDocumentDTO>())
      {
        var documentType = TrimToNull(requested.DocumentType);
        if (documentType == null || !AllowedSubmissionTypes.Contains(documentType)) return "需要学员上传的资料类型无效。";
        if (!types.Add(documentType)) return $"「{documentType}」重复了，请只保留一条。";
        var key = TrimToNull(requested.Key) ?? Guid.NewGuid().ToString("N");
        requestedDocuments.Add(new StudentRequestedDocumentDTO
        {
          Key = key.Length <= 50 ? key : key[..50],
          DocumentType = documentType,
          Note = Limit(TrimToNull(requested.Note), 200),
        });
      }
      return null;
    }

    private async Task<PaymentFileResult> SaveSubmissionFileAsync(
      Guid applicationId,
      Guid submissionId,
      IFormFile? file,
      string? displayFileName,
      CancellationToken cancellationToken)
    {
      if (file == null || file.Length == 0 || file.Length > MaxDocumentSizeBytes)
      {
        return new PaymentFileResult("请选择文件，大小不能超过 15MB。", null, null, null, null);
      }

      var extension = Path.GetExtension(file.FileName);
      if (!AllowedSubmissionFileTypes.TryGetValue(extension, out var safeContentType))
      {
        return new PaymentFileResult("只能上传 PDF、JPG、PNG、WebP 图片或 Word（DOCX）文件。", null, null, null, null);
      }

      await using (var head = file.OpenReadStream())
      {
        if (!await HasExpectedSignatureAsync(head, extension, cancellationToken))
        {
          return new PaymentFileResult("文件内容和扩展名不一致，请重新导出后再上传。", null, null, null, null);
        }
      }

      var storedFileName = $"{submissionId:N}{extension.ToLowerInvariant()}";
      var relativePath = Path.Combine(applicationId.ToString("N"), "student-uploads", storedFileName).Replace('\\', '/');
      var targetPath = ResolvePrivateDocumentPath(relativePath);
      Directory.CreateDirectory(Path.GetDirectoryName(targetPath)!);
      await using (var stream = new FileStream(targetPath, FileMode.CreateNew, FileAccess.Write, FileShare.None))
      {
        await file.CopyToAsync(stream, cancellationToken);
      }

      // The mini program uploads a temporary copy (tmp_xxx.pdf) and sends the real name separately;
      // use that name only when it has the same extension as the file that was checked.
      var givenName = TrimToNull(Path.GetFileName(displayFileName ?? ""));
      var nameToKeep = givenName != null && string.Equals(Path.GetExtension(givenName), extension, StringComparison.OrdinalIgnoreCase)
        ? givenName
        : Path.GetFileName(file.FileName);
      var originalFileName = Limit(nameToKeep, 255) ?? storedFileName;
      return new PaymentFileResult(null, originalFileName, storedFileName, relativePath, safeContentType);
    }

    /// <summary>Checks the first bytes, so a renamed file of another kind is refused.</summary>
    private static async Task<bool> HasExpectedSignatureAsync(Stream stream, string extension, CancellationToken cancellationToken)
    {
      var head = new byte[12];
      var read = 0;
      while (read < head.Length)
      {
        var count = await stream.ReadAsync(head.AsMemory(read, head.Length - read), cancellationToken);
        if (count == 0) break;
        read += count;
      }

      bool StartsWith(params byte[] bytes) => read >= bytes.Length && bytes.Select((value, index) => head[index] == value).All(match => match);
      return extension.ToLowerInvariant() switch
      {
        ".pdf" => StartsWith(0x25, 0x50, 0x44, 0x46),
        ".png" => StartsWith(0x89, 0x50, 0x4E, 0x47),
        ".jpg" or ".jpeg" => StartsWith(0xFF, 0xD8, 0xFF),
        ".webp" => StartsWith(0x52, 0x49, 0x46, 0x46) && read >= 12 && head[8] == 0x57 && head[9] == 0x45 && head[10] == 0x42 && head[11] == 0x50,
        ".docx" => StartsWith(0x50, 0x4B, 0x03, 0x04),
        _ => false,
      };
    }

    private static string? ValidatePayment(StudentPaymentSubmissionDTO request, bool requireFile)
    {
      if (string.IsNullOrWhiteSpace(request.PayerName)) return "请填写付款人姓名。";
      if (!AllowedPaymentTypes.Contains(request.PaymentType?.Trim() ?? "")) return "付款类型无效。";
      if (request.Amount <= 0) return "付款金额必须大于 0。";
      if (!AllowedPaymentCurrencies.Contains(request.CurrencyCode?.Trim() ?? "")) return "付款币种无效。";
      if (request.PaidAt == default) return "请选择付款日期。";
      if (!AllowedPaymentMethods.Contains(request.PaymentMethod?.Trim() ?? "")) return "付款方式无效。";
      if (requireFile && request.File == null) return "请上传付款截图或银行回单。";
      return null;
    }

    private async Task<PaymentFileResult> SavePaymentFileAsync(
      Guid applicationId,
      Guid paymentId,
      IFormFile file,
      CancellationToken cancellationToken)
    {
      if (file.Length == 0 || file.Length > MaxDocumentSizeBytes)
      {
        return new PaymentFileResult("付款截图不能为空，且大小不能超过 15MB。", null, null, null, null);
      }

      var extension = Path.GetExtension(file.FileName);
      if (!AllowedPaymentFileTypes.TryGetValue(extension, out var safeContentType))
      {
        return new PaymentFileResult("付款凭证仅支持 PDF、PNG、JPG 和 WebP 文件。", null, null, null, null);
      }

      var storedFileName = $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
      var relativePath = Path.Combine(applicationId.ToString("N"), "payments", paymentId.ToString("N"), storedFileName)
        .Replace('\\', '/');
      var targetPath = ResolvePrivateDocumentPath(relativePath);
      Directory.CreateDirectory(Path.GetDirectoryName(targetPath)!);
      await using var stream = new FileStream(targetPath, FileMode.CreateNew, FileAccess.Write, FileShare.None);
      await file.CopyToAsync(stream, cancellationToken);
      return new PaymentFileResult(null, Path.GetFileName(file.FileName), storedFileName, relativePath, safeContentType);
    }

    private void DeletePrivateFile(string relativePath)
    {
      var path = ResolvePrivateDocumentPath(relativePath);
      if (System.IO.File.Exists(path)) System.IO.File.Delete(path);
    }

    private sealed record PaymentFileResult(
      string? Error,
      string? OriginalFileName,
      string? StoredFileName,
      string? RelativePath,
      string? ContentType);

    private static string? PrepareStructure(
      string? requestedEnrollmentType,
      IList<StudentApplicationMemberDTO>? requestedMembers,
      IList<StudentApplicationPlanDTO>? requestedCoursePlans,
      IList<StudentApplicationPlanDTO>? requestedAccommodationPlans,
      out string enrollmentType,
      out List<StudentApplicationMemberDTO> members,
      out List<StudentApplicationPlanDTO> coursePlans,
      out List<StudentApplicationPlanDTO> accommodationPlans)
    {
      enrollmentType = string.IsNullOrWhiteSpace(requestedEnrollmentType) ? "单人报名" : requestedEnrollmentType.Trim();
      members = new List<StudentApplicationMemberDTO>();
      coursePlans = new List<StudentApplicationPlanDTO>();
      accommodationPlans = new List<StudentApplicationPlanDTO>();
      if (!AllowedEnrollmentTypes.Contains(enrollmentType)) return "报名类型无效。";

      var memberKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "primary" };
      foreach (var requested in requestedMembers ?? Array.Empty<StudentApplicationMemberDTO>())
      {
        var name = TrimToNull(requested.Name);
        if (name == null) return "请填写同行人姓名，或删除空白同行人。";
        var key = TrimToNull(requested.Key) ?? Guid.NewGuid().ToString("N");
        if (key.Length > 50) key = key[..50];
        if (!memberKeys.Add(key)) return "同行人编号重复，请重新添加该成员。";
        members.Add(new StudentApplicationMemberDTO
        {
          Key = key,
          Name = name.Length <= 100 ? name : name[..100],
          Relationship = Limit(TrimToNull(requested.Relationship), 50),
          Email = Limit(TrimToNull(requested.Email)?.ToLowerInvariant(), 256),
          PhoneNumber = Limit(TrimToNull(requested.PhoneNumber), 32),
          BirthDate = requested.BirthDate is { } birth && birth.Year >= 1900 && birth <= DateOnly.FromDateTime(DateTime.UtcNow) ? birth : null,
        });
      }
      if (members.Count > 19) return "一个报名档案最多可登记 20 人（含主联系人）。";
      if (members.Count > 0 && enrollmentType == "单人报名") enrollmentType = "多人同行";

      var courseError = NormalizePlans(requestedCoursePlans, memberKeys, "课程", coursePlans);
      if (courseError != null) return courseError;
      var accommodationError = NormalizePlans(requestedAccommodationPlans, memberKeys, "住宿", accommodationPlans);
      if (accommodationError != null) return accommodationError;
      return null;
    }

    private static string? NormalizePlans(
      IList<StudentApplicationPlanDTO>? requestedPlans,
      HashSet<string> memberKeys,
      string label,
      List<StudentApplicationPlanDTO> destination)
    {
      foreach (var requested in requestedPlans ?? Array.Empty<StudentApplicationPlanDTO>())
      {
        var name = TrimToNull(requested.Name);
        if (name == null) return $"请填写{label}名称，或删除空白的{label}记录。";
        var participantKey = TrimToNull(requested.ParticipantKey) ?? "primary";
        if (!memberKeys.Contains(participantKey)) return $"{label}记录对应的报名成员不存在。";
        if (requested.Weeks.HasValue && (requested.Weeks < 1 || requested.Weeks > 104)) return $"{label}周期须为 1–104 周。";

        var startDate = requested.StartDate?.Date;
        var endDate = requested.EndDate?.Date;
        var weeks = requested.Weeks;
        // Arrival is usually a Sunday, the level test on Monday, and departure the Saturday of the last week (user decision
        // 2026-12-01): the end is the Saturday of the last week counted from the course Monday (same rule as BalanceDeadline).
        if (startDate.HasValue && weeks.HasValue) endDate = BalanceDeadline.CourseMonday(startDate.Value).AddDays(weeks.Value * 7 - 2);
        else if (startDate.HasValue && endDate.HasValue)
        {
          if (endDate < startDate) return $"{label}结束日期不能早于开始日期。";
          weeks = CalculateWeeks(startDate, endDate);
        }

        var key = TrimToNull(requested.Key) ?? Guid.NewGuid().ToString("N");
        destination.Add(new StudentApplicationPlanDTO
        {
          Key = key.Length <= 50 ? key : key[..50],
          ParticipantKey = participantKey,
          Name = name.Length <= 200 ? name : name[..200],
          StartDate = startDate,
          Weeks = weeks,
          EndDate = endDate,
        });
      }
      return destination.Count > 30 ? $"每个档案最多登记 30 段{label}。" : null;
    }

    private static string? SerializeDetails<T>(IList<T> items) =>
      items.Count == 0 ? null : JsonSerializer.Serialize(items);

    private static List<T> DeserializeDetails<T>(string? json)
    {
      if (string.IsNullOrWhiteSpace(json)) return new List<T>();
      try
      {
        return JsonSerializer.Deserialize<List<T>>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new List<T>();
      }
      catch (JsonException)
      {
        return new List<T>();
      }
    }

    private static string? SummarizePlanNames(IList<StudentApplicationPlanDTO> plans)
    {
      var names = plans.Select(plan => plan.Name).Where(name => !string.IsNullOrWhiteSpace(name)).Distinct().ToList();
      if (names.Count == 0) return null;
      return names.Count <= 2 ? string.Join(" / ", names) : $"{string.Join(" / ", names.Take(2))} 等 {names.Count} 段";
    }

    private static DateTime? EarliestStart(params IList<StudentApplicationPlanDTO>[] planGroups) =>
      planGroups.SelectMany(group => group).Where(plan => plan.StartDate.HasValue).Select(plan => plan.StartDate!.Value).Cast<DateTime?>().Min();

    private static DateTime? LatestEnd(params IList<StudentApplicationPlanDTO>[] planGroups) =>
      planGroups.SelectMany(group => group).Where(plan => plan.EndDate.HasValue).Select(plan => plan.EndDate!.Value).Cast<DateTime?>().Max();

    private static int? CalculateStudyWeeks(IList<StudentApplicationPlanDTO> plans, DateTime? fallbackStart, DateTime? fallbackEnd)
    {
      var perPerson = plans.Where(plan => plan.Weeks.HasValue)
        .GroupBy(plan => plan.ParticipantKey)
        .Select(group => group.Sum(plan => plan.Weeks ?? 0))
        .ToList();
      return perPerson.Count > 0 ? perPerson.Max() : CalculateWeeks(fallbackStart, fallbackEnd);
    }

    private static int? CalculateWeeks(DateTime? startDate, DateTime? endDate)
    {
      if (!startDate.HasValue || !endDate.HasValue || endDate < startDate) return null;
      return Math.Max(1, (int)Math.Ceiling((endDate.Value.Date - startDate.Value.Date).TotalDays / 7d));
    }

    private static string? Limit(string? value, int maxLength) =>
      value == null || value.Length <= maxLength ? value : value[..maxLength];

    private static string? ValidateApplication(Guid schoolId, DateTime? startDate, DateTime? endDate, string? status, string? visaStatus)
    {
      if (schoolId == Guid.Empty) return "请选择学校。";
      if (startDate.HasValue && endDate.HasValue && endDate < startDate) return "结束日期不能早于开始日期。";
      if (!AllowedStatuses.Contains(NormalizeStatus(status))) return "报名状态无效。";
      if (!AllowedVisaStatuses.Contains(NormalizeVisaStatus(visaStatus))) return "签证状态无效。";
      return null;
    }

    private static string NormalizeStatus(string? status) => string.IsNullOrWhiteSpace(status) ? "已注册" : CurrentStatus(status.Trim());

    private static string NormalizeVisaStatus(string? status) => string.IsNullOrWhiteSpace(status) ? "未确认" : status.Trim();

    private string CurrentUserName() =>
      User.FindFirstValue(ClaimTypes.Name) ?? User.Identity?.Name ?? "员工";

    // ================= employee reminders (user request 2026-12-04) =================

    private void NotifyReviewSubmitted(StudentApplication application) =>
      _notifier.Send(Recipients.OrderReviewers(application.ConsultantUserId), new Notice(NoticeCategory.Review, "order-submitted",
        $"{CurrentUserName()} 提交了 {NoticeText.Order(application)} 的档案修改，等你审核", application.ChangeSummary,
        AdminLinks.Order(application.Id, "sync"), Topics.OrderReview(application.Id)), User);

    private void NotifyPaymentSubmitted(StudentApplication application, StudentPayment payment) =>
      _notifier.Send(Recipients.MoneyHandlers(MoneyRights.Receipts, application.ConsultantUserId, application.AssistantUserId),
        new Notice(NoticeCategory.Money, "payment-submitted",
          $"新收款待确认：{NoticeText.Order(application)} {NoticeText.Money(payment.Amount, payment.CurrencyCode)}",
          $"{payment.PaymentType} · {CurrentUserName()} 提交" + (string.IsNullOrWhiteSpace(payment.PayerName) ? "" : $" · 付款人 {payment.PayerName}"),
          AdminLinks.OrderPayment(application.Id, payment.Id), Topics.Payment(payment.Id)), User);

    private void NotifyPaymentConfirmed(StudentApplication application, StudentPayment payment)
    {
      _notifier.Resolve(Topics.Payment(payment.Id), User);
      _notifier.Send(Recipients.Users(payment.SubmittedByUserId, application.ConsultantUserId), new Notice(NoticeCategory.Money, "payment-confirmed",
        $"{NoticeText.Order(application)} 的收款已确认到账：{NoticeText.Money(payment.Amount, payment.CurrencyCode)}",
        payment.PaymentType, AdminLinks.OrderPayment(application.Id, payment.Id)), User);
    }

    private void NotifySubmissionReceived(StudentApplication application, StudentSubmission submission) =>
      _notifier.Send(Recipients.OrderTeam(application.ConsultantUserId, application.AssistantUserId), new Notice(NoticeCategory.Student,
        "student-upload", $"{NoticeText.Order(application)} 上传了{submission.DocumentType}，等你查看",
        string.IsNullOrWhiteSpace(submission.StudentNote) ? submission.OriginalFileName : $"{submission.OriginalFileName} · 学生说明：{submission.StudentNote}",
        AdminLinks.OrderSubmission(application.Id, submission.Id), Topics.Submission(submission.Id)));

    /// <summary>Tells an employee they were made the order's 主顾问 or 助理顾问 by somebody else.</summary>
    private void NotifyAssigned(StudentApplication application, string? consultantBefore, string? assistantBefore)
    {
      if (application.ConsultantUserId != null && application.ConsultantUserId != consultantBefore)
      {
        _notifier.Send(Recipients.Users(application.ConsultantUserId), new Notice(NoticeCategory.Order, "order-assigned",
          $"你成为 {NoticeText.Order(application)} 的主顾问", NoticeText.School(application), AdminLinks.Order(application.Id)), User);
      }
      if (application.AssistantUserId != null && application.AssistantUserId != assistantBefore)
      {
        _notifier.Send(Recipients.Users(application.AssistantUserId), new Notice(NoticeCategory.Order, "order-assigned",
          $"你成为 {NoticeText.Order(application)} 的助理顾问", NoticeText.School(application), AdminLinks.Order(application.Id)), User);
      }
    }

    /// <summary>Every edit puts the order back in draft and records who made it (the 草稿 lists show whose draft it is).</summary>
    private void MarkDraft(StudentApplication application)
    {
      application.LastEditedByName = Limit(CurrentUserName(), 256);
      application.ReviewStatus = DraftReviewStatus;
      application.ChangeSummary = null;
      application.SubmittedByUserId = null;
      application.SubmittedByName = null;
      application.SubmittedAt = null;
    }

    private static void EnsurePublishedSnapshot(StudentApplication application)
    {
      if (application.ReviewStatus == PublishedReviewStatus && string.IsNullOrWhiteSpace(application.PublishedSnapshotJson))
      {
        application.PublishedSnapshotJson = CreatePublishedSnapshot(application, application.PublishedAt ?? application.LastUpdated);
      }
    }

    private static string CreatePublishedSnapshot(StudentApplication application, DateTime publishedAt)
    {
      var snapshot = ToDto(application, includeInternalNotes: false);
      // Payments, uploads and the fee totals are live data, added again on every read (StudentView).
      snapshot.Payments = new List<StudentPaymentDTO>();
      snapshot.Submissions = new List<StudentSubmissionDTO>();
      snapshot.FeeSummaries = new List<StudentFeeSummaryDTO>();
      foreach (var request in snapshot.RequestedDocuments) request.UploadStatus = null;
      snapshot.ReviewStatus = PublishedReviewStatus;
      snapshot.ChangeSummary = null;
      snapshot.SubmittedByName = null;
      snapshot.SubmittedAt = null;
      snapshot.PublishedByName = application.PublishedByName;
      snapshot.PublishedAt = publishedAt;
      snapshot.LastUpdated = publishedAt;
      return JsonSerializer.Serialize(snapshot);
    }

    private static bool IsDocumentPublishedToStudent(
      StudentApplication application,
      StudentApplicationDocument document)
    {
      if (string.IsNullOrWhiteSpace(application.PublishedSnapshotJson))
      {
        return application.ReviewStatus == PublishedReviewStatus &&
          document.IsVisibleToStudent && !document.IsPendingDeletion;
      }

      var snapshot = JsonSerializer.Deserialize<StudentApplicationDTO>(
        application.PublishedSnapshotJson,
        new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
      // A file turned off since the last sync can no longer be opened either (user report 2026-12-04).
      return document.IsVisibleToStudent && !document.IsPendingDeletion &&
        snapshot?.Documents.Any(item => item.Id == document.Id && item.IsVisibleToStudent) == true;
    }
    private static string? TrimToNull(string? value)
    {
      var trimmed = value?.Trim();
      return string.IsNullOrWhiteSpace(trimmed) ? null : trimmed;
    }
  }
}

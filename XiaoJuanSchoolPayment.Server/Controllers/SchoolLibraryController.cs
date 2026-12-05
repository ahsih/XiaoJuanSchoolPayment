using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Net.Http.Headers;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Interface;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Notifications;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// School file library (user decisions 2026-12-01, docs/agents/school-library.md). Every employee uploads; each upload is
  /// reviewed once by a 主顾问 or 管理; approved 可给学生 (Student) files reach a student when the order ticks them (the defaults are ticked by themselves, user decision 2026-12-05).
  /// </summary>
  [ApiController]
  [Authorize]
  [Route("school-library")]
  public class SchoolLibraryController : ControllerBase
  {
    private const string Employees = "Admin,Manager,Staff";

    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly IStaffPermissionService _permissions;
    private readonly SchoolLibraryService _library;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IStudentNotifications _notifications;

    private readonly EmployeeNotifier _notifier;

    public SchoolLibraryController(
      AppDbContext context,
      UserManager<SchoolUser> userManager,
      IStaffPermissionService permissions,
      SchoolLibraryService library,
      IHttpClientFactory httpClientFactory,
      IStudentNotifications notifications,
      EmployeeNotifier notifier)
    {
      _notifier = notifier;
      _context = context;
      _userManager = userManager;
      _permissions = permissions;
      _library = library;
      _httpClientFactory = httpClientFactory;
      _notifications = notifications;
    }

    // ================= employees: the library =================

    [Authorize(Roles = Employees)]
    [HttpGet]
    public async Task<ActionResult<SchoolLibraryListDTO>> List([FromQuery] Guid? schoolId, CancellationToken cancellationToken)
    {
      var me = await CurrentAsync();
      var query = _context.SchoolLibraryDocuments.AsNoTracking()
        .Include(d => d.School).Include(d => d.Versions)
        .Where(d => d.ArchivedAt == null && (me.CanSeeLeads || d.Visibility != SchoolLibraryService.LeadsOnly));
      if (schoolId.HasValue) query = query.Where(d => d.SchoolId == schoolId.Value);
      var documents = await query.AsSplitQuery().ToListAsync(cancellationToken);

      var counts = await StudentCountsAsync(documents, cancellationToken);
      var pendingCount = await _context.SchoolLibraryFileVersions.AsNoTracking()
        .CountAsync(v => v.ReviewStatus == SchoolLibraryService.Pending && v.Document!.ArchivedAt == null
          && (me.CanSeeLeads || v.Document.Visibility != SchoolLibraryService.LeadsOnly), cancellationToken);

      var list = new SchoolLibraryListDTO
      {
        CanReview = me.CanReview,
        CanDelete = me.IsPublisher,
        CanSeeLeads = me.CanSeeLeads,
        PendingCount = pendingCount,
        Documents = documents
          .OrderBy(d => d.School?.Name, StringComparer.Ordinal)
          .ThenBy(d => SchoolLibraryService.CategoryOrder(d.Category))
          .ThenBy(d => d.Title, StringComparer.Ordinal)
          .Select(d => ToDocumentDto(d, me, counts.GetValueOrDefault(d.Id)))
          .ToList(),
      };
      var waiting = await WaitingCountsAsync(cancellationToken);
      foreach (var dto in list.Documents) dto.NoticeWaiting = waiting.GetValueOrDefault(dto.Id);
      return Ok(list);
    }

    [Authorize(Roles = Employees)]
    [HttpGet("{id:guid}/versions")]
    public async Task<ActionResult<IList<SchoolLibraryVersionDTO>>> Versions(Guid id, CancellationToken cancellationToken)
    {
      var me = await CurrentAsync();
      var document = await _context.SchoolLibraryDocuments.AsNoTracking().Include(d => d.Versions)
        .FirstOrDefaultAsync(d => d.Id == id && d.ArchivedAt == null && (me.CanSeeLeads || d.Visibility != SchoolLibraryService.LeadsOnly), cancellationToken);
      if (document == null) return NotFound();
      return Ok(document.Versions.OrderByDescending(v => v.VersionNumber).Select(v => ToVersionDto(v, me)).ToList());
    }

    [Authorize(Roles = Employees)]
    [HttpPost]
    [RequestSizeLimit(SchoolLibraryService.MaxFileBytes + 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = SchoolLibraryService.MaxFileBytes + 1024 * 1024)]
    public async Task<ActionResult<SchoolLibraryDocumentDTO>> Create([FromForm] SchoolLibraryUploadDTO request, CancellationToken cancellationToken)
    {
      var me = await CurrentAsync();
      var school = await _context.Schools.AsNoTracking().FirstOrDefaultAsync(s => s.Id == request.SchoolId, cancellationToken);
      if (school == null) return BadRequest("请选择学校。");
      var problem = ValidateFields(request.Category, request.Title, request.AppliesTo, request.Visibility);
      if (problem == null && request.Visibility?.Trim() == SchoolLibraryService.LeadsOnly && !me.CanSeeLeads) problem = LeadsOnlyProblem;
      if (problem != null) return BadRequest(problem);

      var document = new SchoolLibraryDocument
      {
        Id = Guid.NewGuid(),
        SchoolId = school.Id,
        Campus = SchoolLibraryService.Limit(request.Campus, 100),
        Category = request.Category!.Trim(),
        Title = SchoolLibraryService.Limit(request.Title, 200)!,
        AppliesTo = SchoolLibraryService.Limit(request.AppliesTo, 100)!,
        Visibility = request.Visibility!.Trim(),
        CreatedByUserId = me.UserId,
        CreatedByName = me.Name,
        CreatedAt = DateTime.UtcNow,
      };
      var versionId = Guid.NewGuid();
      var saved = await _library.SaveAsync(school.Id, versionId, request.File, cancellationToken);
      if (saved.Error != null) return BadRequest(saved.Error);
      var version = NewVersion(versionId, document.Id, 1, saved, request.Note, me);
      document.Versions.Add(version);

      var log = new ChangeLog(_context, User);
      log.Field("SchoolLibrary", document.Id.ToString(), null, "上传资料", null, $"{school.Name} · {document.Title} · 第 1 版（待审核）");
      _context.SchoolLibraryDocuments.Add(document);
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        await _library.DeleteStoredAsync(version, CancellationToken.None);
        throw;
      }
      document.School = school;
      NotifyUploaded(document, version);
      return Ok(ToDocumentDto(document, me, 0));
    }

    [Authorize(Roles = Employees)]
    [HttpPost("{id:guid}/versions")]
    [RequestSizeLimit(SchoolLibraryService.MaxFileBytes + 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = SchoolLibraryService.MaxFileBytes + 1024 * 1024)]
    public async Task<ActionResult<SchoolLibraryDocumentDTO>> UploadVersion(
      Guid id, [FromForm] SchoolLibraryVersionUploadDTO request, CancellationToken cancellationToken)
    {
      var me = await CurrentAsync();
      var document = await _context.SchoolLibraryDocuments.Include(d => d.School).Include(d => d.Versions)
        .FirstOrDefaultAsync(d => d.Id == id && d.ArchivedAt == null && (me.CanSeeLeads || d.Visibility != SchoolLibraryService.LeadsOnly), cancellationToken);
      if (document == null) return NotFound();
      if (document.Versions.Any(v => v.ReviewStatus == SchoolLibraryService.Pending))
      {
        return BadRequest("这份资料已有一个新版本在等待审核，审核完或撤回后再上传。");
      }

      var versionId = Guid.NewGuid();
      var saved = await _library.SaveAsync(document.SchoolId, versionId, request.File, cancellationToken);
      if (saved.Error != null) return BadRequest(saved.Error);
      var number = document.Versions.Select(v => v.VersionNumber).DefaultIfEmpty(0).Max() + 1;
      var version = NewVersion(versionId, document.Id, number, saved, request.Note, me);
      _context.SchoolLibraryFileVersions.Add(version);
      new ChangeLog(_context, User).Field("SchoolLibrary", document.Id.ToString(), null, "上传新版本", null, $"{document.Title} · 第 {number} 版（待审核）");
      try
      {
        await _context.SaveChangesAsync(cancellationToken);
      }
      catch
      {
        await _library.DeleteStoredAsync(version, CancellationToken.None);
        throw;
      }
      NotifyUploaded(document, version);
      var counts = await StudentCountsAsync([document], cancellationToken);
      return Ok(ToDocumentDto(document, me, counts.GetValueOrDefault(document.Id)));
    }

    [Authorize(Roles = Employees)]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<SchoolLibraryDocumentDTO>> Update(Guid id, SchoolLibraryUpdateDTO request, CancellationToken cancellationToken)
    {
      var me = await CurrentAsync();
      var document = await _context.SchoolLibraryDocuments.Include(d => d.School).Include(d => d.Versions)
        .FirstOrDefaultAsync(d => d.Id == id && d.ArchivedAt == null && (me.CanSeeLeads || d.Visibility != SchoolLibraryService.LeadsOnly), cancellationToken);
      if (document == null) return NotFound();
      var problem = ValidateFields(request.Category, request.Title, request.AppliesTo, request.Visibility);
      if (problem == null && request.Visibility?.Trim() == SchoolLibraryService.LeadsOnly && !me.CanSeeLeads) problem = LeadsOnlyProblem;
      if (problem != null) return BadRequest(problem);
      var visibility = request.Visibility!.Trim();
      // Making a file student-visible is a review decision; hiding one (仅内部, or 仅管理 for those who see it) anyone may do.
      if (document.Visibility != visibility && visibility == SchoolLibraryService.StudentVisible && !me.CanReview)
      {
        return BadRequest("改成“可给学生”需要主顾问或管理操作。");
      }

      var log = new ChangeLog(_context, User);
      var entity = document.Id.ToString();
      var campus = SchoolLibraryService.Limit(request.Campus, 100);
      var title = SchoolLibraryService.Limit(request.Title, 200)!;
      var appliesTo = SchoolLibraryService.Limit(request.AppliesTo, 100)!;
      log.Field("SchoolLibrary", entity, null, "资料标题", document.Title, title);
      log.Field("SchoolLibrary", entity, null, "资料分类", document.Category, request.Category!.Trim());
      log.Field("SchoolLibrary", entity, null, "适用时间", document.AppliesTo, appliesTo);
      log.Field("SchoolLibrary", entity, null, "校区", document.Campus, campus);
      log.Field("SchoolLibrary", entity, null, "可见范围", VisibilityText(document.Visibility), VisibilityText(visibility));
      document.Title = title;
      document.AppliesTo = appliesTo;
      var becameVisible = document.Visibility != SchoolLibraryService.StudentVisible && visibility == SchoolLibraryService.StudentVisible;
      var oldCategory = document.Category;
      var oldCampus = document.Campus;
      document.Category = request.Category!.Trim();
      document.Campus = campus;
      document.Visibility = visibility;
      await _context.SaveChangesAsync(cancellationToken);
      // A file new to students, or one an edit moves into more orders' defaults, does not reach orders that are already open by itself.
      await KeepFromOpenOrdersAsync(document, document.FirstGivableAt == null
        ? (_, _) => false
        : (schoolId, orderCampus) => SchoolLibraryService.DefaultCategories.Contains(oldCategory) && SchoolLibraryService.MatchesCampus(oldCampus, orderCampus),
        cancellationToken);
      if (becameVisible) await QueueDocumentAsync(document, "新增", cancellationToken);
      else if (visibility != SchoolLibraryService.StudentVisible) await DropDocumentAsync(document.Id, cancellationToken);
      return Ok(await DocumentDtoAsync(document, me, cancellationToken));
    }

    [Authorize(Roles = Employees)]
    [HttpPost("versions/{versionId:guid}/approve")]
    public async Task<ActionResult<SchoolLibraryDocumentDTO>> Approve(Guid versionId, CancellationToken cancellationToken)
    {
      var me = await CurrentAsync();
      var (document, version) = await LoadVersionAsync(versionId, me, cancellationToken);
      if (document == null || version == null) return NotFound();
      if (!me.CanReview) return StatusCode(StatusCodes.Status403Forbidden, "只有主顾问或管理可以审核资料。");
      if (version.ReviewStatus != SchoolLibraryService.Pending) return BadRequest("这个版本不在等待审核。");
      if (version.UploadedByUserId == me.UserId && !me.IsPublisher)
      {
        return BadRequest("自己上传的文件需要另一位主顾问或管理审核。");
      }
      var hadApprovedVersion = SchoolLibraryService.CurrentVersion(document) != null;
      version.ReviewStatus = SchoolLibraryService.Approved;
      version.ReviewedByUserId = me.UserId;
      version.ReviewedByName = me.Name;
      version.ReviewedAt = DateTime.UtcNow;
      version.ReturnReason = null;
      new ChangeLog(_context, User).Field("SchoolLibrary", document.Id.ToString(), null, "审核资料", null, $"{document.Title} · 第 {version.VersionNumber} 版通过");
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.LibraryVersion(version.Id), User);
      _notifier.Send(Recipients.Users(version.UploadedByUserId), new Notice(NoticeCategory.Review, "library-approved",
        $"资料已审核通过：{LibraryLabel(document)}", $"第 {version.VersionNumber} 版 · {version.OriginalFileName}",
        AdminLinks.Library("all", document.SchoolId)), User);
      // A file new to students reaches no order that is already open (user decision 2026-12-05): consultants tick it where needed.
      if (document.FirstGivableAt == null) await KeepFromOpenOrdersAsync(document, (_, _) => false, cancellationToken);
      // The students who see it are not told yet (user decision 2026-12-04): each order waits in 提醒学生, and the library page's
      // 通知学生 tells them in one go.
      await QueueDocumentAsync(document, hadApprovedVersion ? "有更新" : "新增", cancellationToken);
      return Ok(await DocumentDtoAsync(document, me, cancellationToken));
    }

    /// <summary>
    /// 通知学生 for one file (user decision 2026-12-04): the students this employee can see who were not told about it yet, with what the
    /// system can send them. 顾问 see their own students; OthersWaiting counts the rest, for their own consultants.
    /// </summary>
    [Authorize(Roles = Employees)]
    [HttpGet("{id:guid}/student-notice")]
    public async Task<ActionResult<LibraryNoticeDTO>> NoticeRecipients(Guid id, CancellationToken cancellationToken)
    {
      var document = await _context.SchoolLibraryDocuments.AsNoTracking().FirstOrDefaultAsync(d => d.Id == id && d.ArchivedAt == null, cancellationToken);
      if (document == null) return NotFound();
      var key = StudentNotice.DocumentKey(id);
      var mine = await WaitingOrdersAsync(id, tracking: false, cancellationToken);
      var all = await _context.StudentApplications.AsNoTracking()
        .CountAsync(a => a.StudentNoticeSince != null && a.StudentNoticeExtraJson != null && a.StudentNoticeExtraJson.Contains(key), cancellationToken);
      return Ok(new LibraryNoticeDTO
      {
        DocumentId = id,
        Line = mine.Select(a => StudentNotice.Extras(a).FirstOrDefault(x => x.Key == key)?.Text).FirstOrDefault(x => x != null)
          ?? $"学校资料有更新：{document.Title}（{document.Category}，适用 {document.AppliesTo}）",
        Recipients = mine
          .OrderBy(a => a.ConsultantName ?? "", StringComparer.Ordinal).ThenBy(a => a.StudentFirstName, StringComparer.Ordinal)
          .Select(a => new LibraryNoticeRecipientDTO
          {
            ApplicationId = a.Id,
            OrderNumber = a.OrderNumber,
            StudentName = $"{a.StudentFirstName} {a.StudentLastName}".Trim(),
            ConsultantName = a.ConsultantName,
            StartDate = a.StartDate,
            CanEmail = StudentNotifications.CanEmail(a.StudentUser),
            CanWeChat = StudentNotifications.CanWeChat(a.StudentUser),
          }).ToList(),
        OthersWaiting = Math.Max(0, all - mine.Count),
      });
    }

    /// <summary>Sends the file's line to the chosen students (once per student account), by email, WeChat or both.</summary>
    [Authorize(Roles = Employees)]
    [HttpPost("{id:guid}/student-notice")]
    public async Task<ActionResult<LibraryNoticeResultDTO>> SendNotice(Guid id, LibraryNoticeSendDTO request, CancellationToken cancellationToken)
    {
      if (!request.Email && !request.WeChat) return BadRequest("请选择发邮件或发微信。");
      var key = StudentNotice.DocumentKey(id);
      var chosen = (await WaitingOrdersAsync(id, tracking: true, cancellationToken)).Where(a => request.ApplicationIds.Contains(a.Id)).ToList();
      if (chosen.Count == 0) return BadRequest("选中的学生都已经提醒过了，请刷新页面。");
      var me = await CurrentAsync();
      var sent = 0;
      var notes = new List<string>();
      var failed = new List<string>();
      foreach (var perStudent in chosen.GroupBy(a => a.StudentUserId))
      {
        var first = perStudent.First();
        var line = StudentNotice.Extras(first).First(x => x.Key == key).Text;
        var result = _notifications.SchoolFileNotice(StudentApplicationsController.StudentView(first) ?? StudentApplicationsController.WorkingView(first),
          line, first.StudentUser!, new NoticeChannels(request.Email, request.WeChat));
        var name = $"{first.StudentFirstName} {first.StudentLastName}".Trim();
        if (!result.Sent)
        {
          failed.Add($"{name}（{result.Note}）");
          continue;
        }
        sent++;
        if (result.Note != null) notes.Add($"{name}：{result.Note}");
        foreach (var application in perStudent)
        {
          StudentNotice.DoneFile(application, id);
          if (application.StudentNoticeSince == null)
          {
            application.StudentNoticeSentAt = DateTime.UtcNow;
            application.StudentNoticeSentByName = me.Name;
            application.StudentNoticeSentHow = result.How;
          }
          new ChangeLog(_context, User).Field("StudentApplication", application.Id.ToString(), application.Id, "提醒学生", null, $"{result.How}：{line}");
        }
      }
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new LibraryNoticeResultDTO { Sent = sent, Notes = notes, Failed = failed });
    }

    /// <summary>不用通知: the chosen students' orders stop waiting for this file; nobody is messaged.</summary>
    [Authorize(Roles = Employees)]
    [HttpPost("{id:guid}/student-notice/skip")]
    public async Task<ActionResult<LibraryNoticeResultDTO>> SkipNotice(Guid id, LibraryNoticeSendDTO request, CancellationToken cancellationToken)
    {
      var chosen = (await WaitingOrdersAsync(id, tracking: true, cancellationToken)).Where(a => request.ApplicationIds.Contains(a.Id)).ToList();
      foreach (var application in chosen)
      {
        var line = StudentNotice.Extras(application).FirstOrDefault(x => x.Key == StudentNotice.DocumentKey(id))?.Text;
        StudentNotice.DoneFile(application, id);
        new ChangeLog(_context, User).Field("StudentApplication", application.Id.ToString(), application.Id, "提醒学生", null, $"不用提醒：{line}");
      }
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new LibraryNoticeResultDTO { Sent = 0, Skipped = chosen.Count });
    }

    [Authorize(Roles = Employees)]
    [HttpPost("versions/{versionId:guid}/return")]
    public async Task<ActionResult<SchoolLibraryDocumentDTO>> Return(Guid versionId, SchoolLibraryReasonDTO request, CancellationToken cancellationToken)
    {
      var me = await CurrentAsync();
      var (document, version) = await LoadVersionAsync(versionId, me, cancellationToken);
      if (document == null || version == null) return NotFound();
      if (!me.CanReview) return StatusCode(StatusCodes.Status403Forbidden, "只有主顾问或管理可以审核资料。");
      if (version.ReviewStatus != SchoolLibraryService.Pending) return BadRequest("这个版本不在等待审核。");
      var reason = SchoolLibraryService.Limit(request.Reason, 300);
      if (reason == null) return BadRequest("请写明退回原因。");
      version.ReviewStatus = SchoolLibraryService.Returned;
      version.ReviewedByUserId = me.UserId;
      version.ReviewedByName = me.Name;
      version.ReviewedAt = DateTime.UtcNow;
      version.ReturnReason = reason;
      var log = new ChangeLog(_context, User) { Reason = reason };
      log.Field("SchoolLibrary", document.Id.ToString(), null, "审核资料", null, $"{document.Title} · 第 {version.VersionNumber} 版退回");
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Resolve(Topics.LibraryVersion(version.Id), User);
      _notifier.Send(Recipients.Users(version.UploadedByUserId), new Notice(NoticeCategory.Review, "library-returned",
        $"资料被退回：{LibraryLabel(document)}", NoticeText.Reason(reason), AdminLinks.Library("returned", document.SchoolId)), User);
      var counts = await StudentCountsAsync([document], cancellationToken);
      return Ok(ToDocumentDto(document, me, counts.GetValueOrDefault(document.Id)));
    }

    /// <summary>Withdraws a version that was never approved (the uploader, or 管理); a document left with no version is removed.</summary>
    [Authorize(Roles = Employees)]
    [HttpDelete("versions/{versionId:guid}")]
    public async Task<IActionResult> Withdraw(Guid versionId, CancellationToken cancellationToken)
    {
      var me = await CurrentAsync();
      var (document, version) = await LoadVersionAsync(versionId, me, cancellationToken);
      if (document == null || version == null) return NotFound();
      if (version.ReviewStatus == SchoolLibraryService.Approved) return BadRequest("已审核通过的版本不能撤回，可以上传新版本替换。");
      if (version.UploadedByUserId != me.UserId && !me.IsPublisher) return StatusCode(StatusCodes.Status403Forbidden, "只能撤回自己上传的版本。");

      _context.SchoolLibraryFileVersions.Remove(version);
      var removeDocument = document.Versions.All(v => v.Id == version.Id);
      if (removeDocument) _context.SchoolLibraryDocuments.Remove(document);
      new ChangeLog(_context, User).Field("SchoolLibrary", document.Id.ToString(), null, "撤回资料", $"{document.Title} · 第 {version.VersionNumber} 版", null);
      await _context.SaveChangesAsync(cancellationToken);
      await _library.DeleteStoredAsync(version, cancellationToken);
      _notifier.Resolve(Topics.LibraryVersion(version.Id), User);
      return NoContent();
    }

    /// <summary>Deletes a document from the library (管理 and the owner): it disappears for every student; files and history stay.</summary>
    [Authorize(Roles = "Admin,Manager")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Archive(Guid id, CancellationToken cancellationToken)
    {
      var me = await CurrentAsync();
      var document = await _context.SchoolLibraryDocuments.FirstOrDefaultAsync(d => d.Id == id && d.ArchivedAt == null && (me.CanSeeLeads || d.Visibility != SchoolLibraryService.LeadsOnly), cancellationToken);
      if (document == null) return NotFound();
      document.ArchivedAt = DateTime.UtcNow;
      document.ArchivedByName = me.Name;
      new ChangeLog(_context, User).Field("SchoolLibrary", document.Id.ToString(), null, "删除资料", document.Title, null);
      await _context.SaveChangesAsync(cancellationToken);
      await DropDocumentAsync(document.Id, cancellationToken);
      return NoContent();
    }

    /// <summary>
    /// The library's line on 我的待办: uploads this employee may review (主顾问, 管理, owner; never their own unless 管理), and their
    /// own uploads that were returned and not replaced yet.
    /// </summary>
    [Authorize(Roles = Employees)]
    [HttpGet("todo")]
    public async Task<ActionResult<SchoolLibraryTodoDTO>> Todo(CancellationToken cancellationToken)
    {
      var me = await CurrentAsync();
      var waiting = await _context.SchoolLibraryFileVersions.AsNoTracking()
        .Where(v => v.ReviewStatus == SchoolLibraryService.Pending && v.Document!.ArchivedAt == null
          && (me.CanSeeLeads || v.Document.Visibility != SchoolLibraryService.LeadsOnly))
        .Select(v => v.UploadedByUserId)
        .ToListAsync(cancellationToken);
      var newest = await _context.SchoolLibraryDocuments.AsNoTracking()
        .Where(d => d.ArchivedAt == null && (me.CanSeeLeads || d.Visibility != SchoolLibraryService.LeadsOnly))
        .Select(d => d.Versions.OrderByDescending(v => v.VersionNumber).Select(v => new { v.ReviewStatus, v.UploadedByUserId }).FirstOrDefault())
        .ToListAsync(cancellationToken);
      return Ok(new SchoolLibraryTodoDTO
      {
        CanReview = me.CanReview,
        ToReview = me.CanReview ? waiting.Count(uploader => me.IsPublisher || uploader != me.UserId) : 0,
        MyReturned = newest.Count(v => v != null && v.ReviewStatus == SchoolLibraryService.Returned && v.UploadedByUserId == me.UserId),
        ToNotify = (await WaitingCountsAsync(cancellationToken)).Count,
      });
    }

    // ================= signed file links =================

    [AllowAnonymous]
    [HttpGet("f/{versionId:guid}")]
    [HttpHead("f/{versionId:guid}")]
    public async Task<IActionResult> OpenLink(
      Guid versionId, [FromQuery] long e, [FromQuery] string? p, [FromQuery] string? s, [FromQuery] int? dl,
      CancellationToken cancellationToken)
    {
      var purpose = string.IsNullOrEmpty(p) ? ' ' : p[0];
      if (purpose is not ('v' or 's' or 'm') || !_library.IsValidLink(versionId, e, purpose, s))
      {
        return LinkProblem("链接已过期或无效，请向顾问重新索取，或刷新页面后再打开。");
      }
      var version = await _context.SchoolLibraryFileVersions.AsNoTracking().Include(v => v.Document)
        .FirstOrDefaultAsync(v => v.Id == versionId, cancellationToken);
      if (version?.Document == null || version.Document.ArchivedAt != null) return LinkProblem("这份资料已经删除。");
      if (purpose != 'v' && (version.Document.Visibility != SchoolLibraryService.StudentVisible || version.ReviewStatus != SchoolLibraryService.Approved))
      {
        return LinkProblem("这份资料暂时不能查看，请联系顾问。");
      }
      return await ServeAsync(version, download: dl == 1, cancellationToken);
    }

    /// <summary>
    /// A /file/&lt;token&gt; page (转发 to a student's WeChat): the document's current approved version with hour-long file
    /// links. Checked on every open, so a file deleted, switched to 仅内部 or 仅管理, or left without an approved version stops at
    /// once; files that are not 学生可见 are refused here even if a token for one were ever made.
    /// </summary>
    [AllowAnonymous]
    [HttpGet("share/{token}")]
    public async Task<ActionResult<SharedLibraryFileDTO>> Shared(string token, CancellationToken cancellationToken)
    {
      Response.Headers.CacheControl = "no-store";
      Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
      if (!_library.TryReadForwardToken(token, out var documentId))
      {
        return NotFound("链接不完整或已失效，请向顾问重新索取。");
      }
      var document = await _context.SchoolLibraryDocuments.AsNoTracking()
        .Include(d => d.School).Include(d => d.Versions)
        .AsSplitQuery()
        .FirstOrDefaultAsync(d => d.Id == documentId, cancellationToken);
      var version = document == null ? null : SchoolLibraryService.CurrentVersion(document);
      if (document == null || version == null || !SchoolLibraryService.IsGivable(document))
      {
        return NotFound("这份资料暂时不能查看，请联系顾问。");
      }
      return Ok(new SharedLibraryFileDTO
      {
        Title = SchoolLibraryService.ForwardTitle(document.School?.Name, document.Title),
        SchoolName = document.School?.Name ?? "",
        Campus = document.Campus,
        Category = document.Category,
        AppliesTo = document.AppliesTo,
        FileName = version.OriginalFileName,
        ContentType = version.ContentType,
        SizeBytes = version.SizeBytes,
        UpdatedAt = version.ReviewedAt ?? version.UploadedAt,
        ViewUrl = _library.CreateLink(version.Id, 's', SchoolLibraryService.ViewLinkLifetime, false),
        DownloadUrl = _library.CreateLink(version.Id, 's', SchoolLibraryService.ViewLinkLifetime, true),
      });
    }

    // ================= students =================

    /// <summary>The student's 学校资料: one group per order that shows files (website /student and the mini program 学员中心).</summary>
    [Authorize(Roles = "Student")]
    [HttpGet("me")]
    public async Task<ActionResult<IList<StudentLibraryGroupDTO>>> Mine(CancellationToken cancellationToken)
    {
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      if (string.IsNullOrWhiteSpace(userId)) return Unauthorized();
      var applications = await _context.StudentApplications.AsNoTracking().Include(a => a.School)
        .Where(a => a.StudentUserId == userId)
        .OrderByDescending(a => a.StartDate)
        .ToListAsync(cancellationToken);
      var files = await _library.FilesForApplicationsAsync(applications, false,
        (_, version) => _library.CreateLink(version.Id, 'm', SchoolLibraryService.ViewLinkLifetime, false), cancellationToken);
      return Ok(applications
        .Where(a => files[a.Id].Count > 0)
        .Select(a => new StudentLibraryGroupDTO
        {
          ApplicationId = a.Id,
          SchoolName = a.School?.Name ?? "",
          Campus = a.Campus,
          StartDate = a.StartDate,
          Files = files[a.Id],
        })
        .ToList());
    }

    /// <summary>学生看到的样子 (2026-12-04): this order's 学校资料 group exactly as its student gets it from <c>me</c>.</summary>
    [Authorize(Roles = Employees)]
    [HttpGet("applications/{applicationId:guid}/student-preview")]
    public async Task<ActionResult<IList<StudentLibraryGroupDTO>>> StudentPreview(Guid applicationId, CancellationToken cancellationToken)
    {
      var application = await LoadApplicationAsync(applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessAsync(application, cancellationToken)) return Forbid();
      var files = await _library.FilesForApplicationsAsync([application], false,
        (_, version) => _library.CreateLink(version.Id, 'm', SchoolLibraryService.ViewLinkLifetime, false), cancellationToken);
      if (files[application.Id].Count == 0) return Ok(new List<StudentLibraryGroupDTO>());
      return Ok(new List<StudentLibraryGroupDTO>
      {
        new()
        {
          ApplicationId = application.Id,
          SchoolName = application.School?.Name ?? "",
          Campus = application.Campus,
          StartDate = application.StartDate,
          Files = files[application.Id],
        },
      });
    }

    /// <summary>Authenticated download of a file the student can see (the mini program opens it with wx.downloadFile).</summary>
    [Authorize(Roles = "Student")]
    [HttpGet("me/files/{documentId:guid}")]
    public async Task<IActionResult> DownloadMine(Guid documentId, CancellationToken cancellationToken)
    {
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      if (string.IsNullOrWhiteSpace(userId)) return Unauthorized();
      var applications = await _context.StudentApplications.AsNoTracking()
        .Where(a => a.StudentUserId == userId).ToListAsync(cancellationToken);
      var files = await _library.FilesForApplicationsAsync(applications, false, null, cancellationToken);
      var file = files.Values.SelectMany(list => list).FirstOrDefault(f => f.DocumentId == documentId);
      if (file == null) return NotFound();
      var version = await _context.SchoolLibraryFileVersions.AsNoTracking().FirstOrDefaultAsync(v => v.Id == file.VersionId, cancellationToken);
      if (version == null) return NotFound();
      return await ServeAsync(version, download: true, cancellationToken);
    }

    // ================= an order's 学校资料 panel =================

    [Authorize(Roles = Employees)]
    [HttpGet("applications/{applicationId:guid}")]
    public async Task<ActionResult<ApplicationLibraryDTO>> ForApplication(Guid applicationId, CancellationToken cancellationToken)
    {
      var application = await LoadApplicationAsync(applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessAsync(application, cancellationToken)) return Forbid();
      return Ok(await ApplicationViewAsync(application, cancellationToken));
    }

    [Authorize(Roles = Employees)]
    [HttpPost("applications/{applicationId:guid}/contract-signed")]
    public async Task<ActionResult<ApplicationLibraryDTO>> ConfirmContract(
      Guid applicationId, ContractSignedDTO request, CancellationToken cancellationToken)
    {
      var application = await LoadApplicationAsync(applicationId, cancellationToken, tracking: true);
      if (application == null) return NotFound();
      if (!await CanAccessAsync(application, cancellationToken)) return Forbid();
      if (application.ContractSignedAt != null) return BadRequest("这个订单已经确认过合同已签。");
      if (application.Status == SchoolLibraryService.CancelledStatus) return BadRequest("已取消的订单不能确认合同已签。");

      var me = await CurrentAsync();
      var campus = SchoolLibraryService.Limit(request.Campus, 100);
      var before = (await _library.FilesForApplicationsAsync([application], false, null, cancellationToken))[application.Id];
      var log = new ChangeLog(_context, User);
      var entity = application.Id.ToString();
      log.Field("StudentApplication", entity, application.Id, "合同已签", null, $"已确认（{me.Name}）");
      log.Field("StudentApplication", entity, application.Id, "校区", application.Campus, campus);
      application.ContractSignedAt = DateTime.UtcNow;
      application.ContractSignedByUserId = me.UserId;
      application.ContractSignedByName = me.Name;
      application.Campus = campus;
      // The button and the status 已签合同 are one thing (user decision 2026-12-01): an earlier status moves on to 已签合同, in the
      // student's published view too, since it is a confirmed fact rather than a draft change.
      if (StudentApplicationsController.CurrentStatus(application.Status) is "已注册" or "等待学校审核")
      {
        log.Field("StudentApplication", entity, application.Id, "状态", application.Status, "已签合同");
        application.Status = "已签合同";
        application.PublishedSnapshotJson = StudentApplicationsController.WithSnapshotStatus(application.PublishedSnapshotJson, "已签合同");
      }
      await _context.SaveChangesAsync(cancellationToken);
      var view = await ApplicationViewAsync(application, cancellationToken);
      await QueueFilesAsync(application.Id, "已开放", view.Files.Where(f => before.All(b => b.DocumentId != f.DocumentId)), cancellationToken);
      return Ok(view);
    }

    /// <summary>Takes 合同已签 back (管理 and the owner, with a reason); the automatic files disappear from the student's account.</summary>
    [Authorize(Roles = "Admin,Manager")]
    [HttpPost("applications/{applicationId:guid}/contract-signed/undo")]
    public async Task<ActionResult<ApplicationLibraryDTO>> UndoContract(
      Guid applicationId, SchoolLibraryReasonDTO request, CancellationToken cancellationToken)
    {
      var application = await LoadApplicationAsync(applicationId, cancellationToken, tracking: true);
      if (application == null) return NotFound();
      if (application.ContractSignedAt == null) return BadRequest("这个订单还没有确认合同已签。");
      var reason = SchoolLibraryService.Limit(request.Reason, 300);
      if (reason == null) return BadRequest("请写明撤销原因。");
      var log = new ChangeLog(_context, User) { Reason = reason };
      log.Field("StudentApplication", application.Id.ToString(), application.Id, "合同已签", $"已确认（{application.ContractSignedByName}）", "已撤销");
      application.ContractSignedAt = null;
      application.ContractSignedByUserId = null;
      application.ContractSignedByName = null;
      if (application.Status == "已签合同")
      {
        log.Field("StudentApplication", application.Id.ToString(), application.Id, "状态", application.Status, "等待学校审核");
        application.Status = "等待学校审核";
        application.PublishedSnapshotJson = StudentApplicationsController.WithSnapshotStatus(application.PublishedSnapshotJson, "等待学校审核");
      }
      await _context.SaveChangesAsync(cancellationToken);
      var view = await ApplicationViewAsync(application, cancellationToken);
      await PruneFilesAsync(application.Id, view, cancellationToken);
      return Ok(view);
    }

    [Authorize(Roles = Employees)]
    [HttpPut("applications/{applicationId:guid}/campus")]
    public async Task<ActionResult<ApplicationLibraryDTO>> SetCampus(
      Guid applicationId, ContractSignedDTO request, CancellationToken cancellationToken)
    {
      var application = await LoadApplicationAsync(applicationId, cancellationToken, tracking: true);
      if (application == null) return NotFound();
      if (!await CanAccessAsync(application, cancellationToken)) return Forbid();
      var campus = SchoolLibraryService.Limit(request.Campus, 100);
      var before = (await _library.FilesForApplicationsAsync([application], false, null, cancellationToken))[application.Id];
      new ChangeLog(_context, User).Field("StudentApplication", application.Id.ToString(), application.Id, "校区", application.Campus, campus);
      application.Campus = campus;
      await _context.SaveChangesAsync(cancellationToken);
      var view = await ApplicationViewAsync(application, cancellationToken);
      // A campus picked after 合同已签 can open that campus's files: the new ones wait in 提醒学生; files of the old campus go.
      await QueueFilesAsync(application.Id, "新增", view.Files.Where(f => before.All(b => b.DocumentId != f.DocumentId)), cancellationToken);
      await PruneFilesAsync(application.Id, view, cancellationToken);
      return Ok(view);
    }

    /// <summary>
    /// Ticks or unticks one file for this order (user decision 2026-12-05). Ticking needs an approved 可给学生 file and no review: the
    /// file was reviewed when it entered the library. Unticking a default keeps it from this student.
    /// </summary>
    [Authorize(Roles = Employees)]
    [HttpPut("applications/{applicationId:guid}/files/{documentId:guid}")]
    public async Task<ActionResult<ApplicationLibraryDTO>> SetChoice(
      Guid applicationId, Guid documentId, LibraryChoiceRequestDTO request, CancellationToken cancellationToken)
    {
      var application = await LoadApplicationAsync(applicationId, cancellationToken);
      if (application == null) return NotFound();
      if (!await CanAccessAsync(application, cancellationToken)) return Forbid();
      var document = await _context.SchoolLibraryDocuments.AsNoTracking().Include(d => d.Versions)
        .FirstOrDefaultAsync(d => d.Id == documentId && d.ArchivedAt == null, cancellationToken);
      if (document == null) return NotFound("没有找到这份资料。");
      if (request.Show)
      {
        if (document.Visibility != SchoolLibraryService.StudentVisible) return BadRequest("只有“可给学生”的资料可以给学生。");
        if (SchoolLibraryService.CurrentVersion(document) == null) return BadRequest("这份资料还没有审核通过，暂时不能给学生。");
      }

      var me = await CurrentAsync();
      var choice = await _context.StudentLibraryGrants
        .FirstOrDefaultAsync(g => g.StudentApplicationId == applicationId && g.DocumentId == document.Id, cancellationToken);
      if (choice == null)
      {
        choice = new StudentLibraryGrant { Id = Guid.NewGuid(), StudentApplicationId = applicationId, DocumentId = document.Id };
        _context.StudentLibraryGrants.Add(choice);
      }
      choice.Hidden = !request.Show;
      choice.GrantedByUserId = me.UserId;
      choice.GrantedByName = me.Name;
      choice.GrantedAt = DateTime.UtcNow;
      new ChangeLog(_context, User).Field("StudentApplication", applicationId.ToString(), applicationId, "学校资料", null,
        $"{(request.Show ? "给学生" : "不给学生")}：{document.Title}");
      await _context.SaveChangesAsync(cancellationToken);
      var view = await ApplicationViewAsync(application, cancellationToken);
      if (request.Show) await QueueFilesAsync(application.Id, "新增", view.Files.Where(f => f.DocumentId == document.Id), cancellationToken);
      else await PruneFilesAsync(application.Id, view, cancellationToken);
      return Ok(view);
    }

    /// <summary>The earlier add-by-hand route, kept for open pages until they reload: the same as ticking.</summary>
    [Authorize(Roles = Employees)]
    [HttpPost("applications/{applicationId:guid}/grants")]
    public Task<ActionResult<ApplicationLibraryDTO>> Grant(Guid applicationId, LibraryGrantDTO request, CancellationToken cancellationToken) =>
      SetChoice(applicationId, request.DocumentId, new LibraryChoiceRequestDTO { Show = true }, cancellationToken);

    /// <summary>The earlier remove route, kept for open pages until they reload: the same as unticking.</summary>
    [Authorize(Roles = Employees)]
    [HttpDelete("applications/{applicationId:guid}/grants/{documentId:guid}")]
    public Task<ActionResult<ApplicationLibraryDTO>> RemoveGrant(Guid applicationId, Guid documentId, CancellationToken cancellationToken) =>
      SetChoice(applicationId, documentId, new LibraryChoiceRequestDTO { Show = false }, cancellationToken);

    // ================= helpers =================

    private static string FileLine(StudentLibraryFileDTO file) => $"{file.Title}（{file.Category}，适用 {file.AppliesTo}）";

    /// <summary>Library files the order's student now sees wait in the order's 提醒学生 (user decision 2026-12-04).</summary>
    private async Task QueueFilesAsync(Guid applicationId, string headline, IEnumerable<StudentLibraryFileDTO> files, CancellationToken cancellationToken)
    {
      var list = files.Select(f => (f.DocumentId, FileLine(f))).ToList();
      if (list.Count == 0) return;
      var application = await _context.StudentApplications.FindAsync([applicationId], cancellationToken);
      if (application == null) return;
      StudentNotice.AddFiles(application, headline, list);
      await _context.SaveChangesAsync(cancellationToken);
    }

    /// <summary>File lines of files the student no longer sees are dropped from the waiting notice.</summary>
    private async Task PruneFilesAsync(Guid applicationId, ApplicationLibraryDTO view, CancellationToken cancellationToken)
    {
      var application = await _context.StudentApplications.FindAsync([applicationId], cancellationToken);
      if (application?.StudentNoticeExtraJson == null) return;
      var visible = view.Files.Select(f => StudentNotice.DocumentKey(f.DocumentId)).ToHashSet();
      StudentNotice.RemoveFiles(application, key => key.StartsWith("doc:", StringComparison.Ordinal) && !visible.Contains(key));
      await _context.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// A 可给学生 document was approved (first version or a new one) or made 可给学生 again: every order whose student sees it gets the
    /// file in its waiting 提醒学生. Nobody is messaged here.
    /// </summary>
    private async Task QueueDocumentAsync(SchoolLibraryDocument document, string headline, CancellationToken cancellationToken)
    {
      var version = SchoolLibraryService.CurrentVersion(document);
      if (document.ArchivedAt != null || document.Visibility != SchoolLibraryService.StudentVisible || version == null) return;
      var line = $"{document.Title}（{document.Category}，适用 {document.AppliesTo}）";
      foreach (var application in await RecipientOrdersAsync(document, cancellationToken))
      {
        StudentNotice.AddFiles(application, headline, [(document.Id, line)]);
      }
      await _context.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// The open orders whose student sees the document (tracked): those that ticked it, and the orders of its school and campus that
    /// have it as a default and did not untick it. Same rule as SchoolLibraryService.FilesForApplicationsAsync.
    /// </summary>
    private async Task<List<StudentApplication>> RecipientOrdersAsync(SchoolLibraryDocument document, CancellationToken cancellationToken)
    {
      var choices = await _context.StudentLibraryGrants.AsNoTracking()
        .Where(g => g.DocumentId == document.Id).Select(g => new { g.StudentApplicationId, g.Hidden }).ToListAsync(cancellationToken);
      var ticked = choices.Where(c => !c.Hidden).Select(c => c.StudentApplicationId).ToList();
      var unticked = choices.Where(c => c.Hidden).Select(c => c.StudentApplicationId).ToHashSet();
      var isDefault = SchoolLibraryService.DefaultCategories.Contains(document.Category);
      var applications = await OpenOrders()
        .Where(a => a.StudentUserId != null && (ticked.Contains(a.Id) || (isDefault && a.SchoolId == document.SchoolId)))
        .ToListAsync(cancellationToken);
      return applications.Where(a => ticked.Contains(a.Id) ||
        (!unticked.Contains(a.Id) && SchoolLibraryService.IsDefaultFor(document, a.SchoolId, a.Campus))).ToList();
    }

    /// <summary>Orders whose student sees school files (SchoolLibraryService.OpensSchoolFiles, as a query).</summary>
    private IQueryable<StudentApplication> OpenOrders() => _context.StudentApplications.Where(a =>
      (a.ContractSignedAt != null || a.PublishedAt != null) && !a.SchoolPending && a.Status != SchoolLibraryService.CancelledStatus);

    /// <summary>
    /// User decision 2026-12-05: a file that becomes available to students for the first time (approved and 可给学生), or that an edit
    /// moves into more orders' defaults, does not reach the orders already open by itself. Each such order that would get it as a default
    /// gets an unticked choice instead, so its consultant decides; orders opened later get it as a default. <paramref name="wasDefault"/>
    /// says, by order school and campus, which orders had it as a default before (they keep it).
    /// </summary>
    private async Task KeepFromOpenOrdersAsync(SchoolLibraryDocument document, Func<Guid, string?, bool> wasDefault, CancellationToken cancellationToken)
    {
      if (!SchoolLibraryService.IsGivable(document)) return;
      var firstTime = document.FirstGivableAt == null;
      if (firstTime) document.FirstGivableAt = DateTime.UtcNow;
      if (SchoolLibraryService.DefaultCategories.Contains(document.Category))
      {
        var chosen = await _context.StudentLibraryGrants.AsNoTracking()
          .Where(g => g.DocumentId == document.Id).Select(g => g.StudentApplicationId).ToListAsync(cancellationToken);
        var open = await OpenOrders().AsNoTracking()
          .Where(a => a.SchoolId == document.SchoolId && !chosen.Contains(a.Id))
          .Select(a => new { a.Id, a.SchoolId, a.Campus })
          .ToListAsync(cancellationToken);
        var keep = open.Where(a => SchoolLibraryService.IsDefaultFor(document, a.SchoolId, a.Campus) && !wasDefault(a.SchoolId, a.Campus)).ToList();
        if (keep.Count > 0)
        {
          var now = DateTime.UtcNow;
          foreach (var order in keep)
          {
            _context.StudentLibraryGrants.Add(new StudentLibraryGrant
            {
              Id = Guid.NewGuid(),
              StudentApplicationId = order.Id,
              DocumentId = document.Id,
              Hidden = true,
              GrantedByUserId = null,
              GrantedByName = "系统：报名后新增的资料，需要时勾选",
              GrantedAt = now,
            });
          }
        }
      }
      await _context.SaveChangesAsync(cancellationToken);
    }

    /// <summary>A document hidden or deleted: no order waits to tell its students about it any more.</summary>
    private async Task DropDocumentAsync(Guid documentId, CancellationToken cancellationToken)
    {
      var key = StudentNotice.DocumentKey(documentId);
      var applications = await _context.StudentApplications.Where(a => a.StudentNoticeExtraJson != null && a.StudentNoticeExtraJson.Contains(key))
        .ToListAsync(cancellationToken);
      foreach (var application in applications) StudentNotice.DoneFile(application, documentId);
      if (applications.Count > 0) await _context.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// For each document, how many orders this employee can see still wait to tell their student about it (通知学生 on the library page).
    /// 顾问 count their own students only, as on the order list.
    /// </summary>
    private async Task<Dictionary<Guid, int>> WaitingCountsAsync(CancellationToken cancellationToken)
    {
      var counts = new Dictionary<Guid, int>();
      foreach (var application in await WaitingOrdersAsync(null, tracking: false, cancellationToken))
      {
        foreach (var extra in StudentNotice.Extras(application))
        {
          if (!extra.Key.StartsWith("doc:", StringComparison.Ordinal) || !Guid.TryParseExact(extra.Key[4..], "N", out var documentId)) continue;
          counts[documentId] = counts.GetValueOrDefault(documentId) + 1;
        }
      }
      return counts;
    }

    /// <summary>Orders this employee can see that wait to tell their student about library files (one document, or any).</summary>
    private async Task<List<StudentApplication>> WaitingOrdersAsync(Guid? documentId, bool tracking, CancellationToken cancellationToken)
    {
      var key = documentId.HasValue ? StudentNotice.DocumentKey(documentId.Value) : "doc:";
      var query = _context.StudentApplications.Include(a => a.School).Include(a => a.StudentUser).Include(a => a.Payments)
        .Where(a => a.StudentNoticeSince != null && a.StudentNoticeExtraJson != null && a.StudentNoticeExtraJson.Contains(key));
      if (!tracking) query = query.AsNoTracking();
      var result = new List<StudentApplication>();
      foreach (var application in await query.AsSplitQuery().ToListAsync(cancellationToken))
      {
        if (await CanAccessAsync(application, cancellationToken)) result.Add(application);
      }
      return result;
    }

    private async Task<SchoolLibraryDocumentDTO> DocumentDtoAsync(SchoolLibraryDocument document, Me me, CancellationToken cancellationToken)
    {
      var counts = await StudentCountsAsync([document], cancellationToken);
      var dto = ToDocumentDto(document, me, counts.GetValueOrDefault(document.Id));
      dto.NoticeWaiting = (await WaitingCountsAsync(cancellationToken)).GetValueOrDefault(document.Id);
      return dto;
    }

    /// <summary>
    /// 仅管理 files (commission, agency rules, NET rates) are for 老板, 管理 and 主顾问 only (user decision 2026-12-04, replacing
    /// the owner-only 仅内部 of 2026-12-01): 助理顾问 neither see, upload nor change them, and no student or agency ever does.
    /// </summary>
    private const string LeadsOnlyProblem = "“仅管理”的资料只有老板、管理和主顾问可以上传和修改；佣金、代理规则、NET 价等中介资料请交给他们上传。";

    private static string LibraryLabel(SchoolLibraryDocument document) =>
      document.School == null ? document.Title : $"{document.School.Name} · {document.Title}";

    /// <summary>A new file or version waits for review (user request 2026-12-04). Reviewers (老板, 管理, 主顾问) see every level.</summary>
    private void NotifyUploaded(SchoolLibraryDocument document, SchoolLibraryFileVersion version) =>
      _notifier.Send(Recipients.ContentReviewers,
        new Notice(NoticeCategory.Review, "library-submitted",
          $"{version.UploadedByName} 上传了资料，等你审核：{LibraryLabel(document)}",
          $"第 {version.VersionNumber} 版 · {version.OriginalFileName}" + (string.IsNullOrWhiteSpace(version.Note) ? "" : $" · {version.Note}"),
          AdminLinks.Library("pending", document.SchoolId), Topics.LibraryVersion(version.Id)), User);

    private sealed record Me(string? UserId, string Name, bool IsPublisher, bool CanReview)
    {
      /// <summary>仅管理 files: the reviewers, i.e. 老板, 管理 and 主顾问.</summary>
      public bool CanSeeLeads => CanReview;
    }

    /// <summary>Reviewers: 管理, the owner, and 主顾问 (Staff who are not 助理顾问).</summary>
    private async Task<Me> CurrentAsync()
    {
      var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
      var name = User.Identity?.Name ?? User.FindFirstValue(ClaimTypes.Email) ?? "";
      var isPublisher = User.IsInRole("Admin") || User.IsInRole("Manager");
      var canReview = isPublisher;
      if (!canReview && User.IsInRole("Staff") && userId != null)
      {
        var user = await _userManager.FindByIdAsync(userId);
        canReview = user != null && !user.IsAssistantConsultant && user.DeactivatedAt == null;
      }
      return new Me(userId, name.Length > 256 ? name[..256] : name, isPublisher, canReview);
    }

    private static string? ValidateFields(string? category, string? title, string? appliesTo, string? visibility)
    {
      if (!SchoolLibraryService.Categories.Contains(category?.Trim() ?? "")) return "请选择资料分类。";
      if (string.IsNullOrWhiteSpace(title)) return "请填写资料标题。";
      if (string.IsNullOrWhiteSpace(appliesTo)) return "请填写适用的年份或日期，例如 2026年。";
      var v = visibility?.Trim();
      if (v != SchoolLibraryService.StudentVisible && v != SchoolLibraryService.Internal && v != SchoolLibraryService.LeadsOnly)
      {
        return "请选择“可给学生”、“仅内部”或“仅管理”。";
      }
      return null;
    }

    private static string VisibilityText(string visibility) =>
      visibility switch
      {
        SchoolLibraryService.StudentVisible => "可给学生",
        SchoolLibraryService.LeadsOnly => "仅管理",
        _ => "仅内部",
      };

    private static SchoolLibraryFileVersion NewVersion(
      Guid id, Guid documentId, int number, SchoolLibraryService.SavedFile saved, string? note, Me me) => new()
    {
      Id = id,
      DocumentId = documentId,
      VersionNumber = number,
      OriginalFileName = saved.FileName,
      ContentType = saved.ContentType,
      SizeBytes = saved.SizeBytes,
      StorageKind = saved.StorageKind,
      StoragePath = saved.StoragePath,
      Note = SchoolLibraryService.Limit(note, 300),
      ReviewStatus = SchoolLibraryService.Pending,
      UploadedByUserId = me.UserId,
      UploadedByName = me.Name,
      UploadedAt = DateTime.UtcNow,
    };

    private async Task<(SchoolLibraryDocument? Document, SchoolLibraryFileVersion? Version)> LoadVersionAsync(
      Guid versionId, Me me, CancellationToken cancellationToken)
    {
      var version = await _context.SchoolLibraryFileVersions.FirstOrDefaultAsync(v => v.Id == versionId, cancellationToken);
      if (version == null) return (null, null);
      var document = await _context.SchoolLibraryDocuments.Include(d => d.School).Include(d => d.Versions)
        .FirstOrDefaultAsync(d => d.Id == version.DocumentId && d.ArchivedAt == null && (me.CanSeeLeads || d.Visibility != SchoolLibraryService.LeadsOnly), cancellationToken);
      return (document, document == null ? null : version);
    }

    /// <summary>How many orders show each givable document to their student now (the rule of FilesForApplicationsAsync).</summary>
    private async Task<Dictionary<Guid, int>> StudentCountsAsync(IReadOnlyCollection<SchoolLibraryDocument> documents, CancellationToken cancellationToken)
    {
      var givable = documents.Where(SchoolLibraryService.IsGivable).ToList();
      if (givable.Count == 0) return new Dictionary<Guid, int>();
      var schoolIds = givable.Select(d => d.SchoolId).Distinct().ToList();
      var documentIds = givable.Select(d => d.Id).ToList();
      var choices = await _context.StudentLibraryGrants.AsNoTracking()
        .Where(g => documentIds.Contains(g.DocumentId))
        .Select(g => new { g.DocumentId, g.StudentApplicationId, g.Hidden })
        .ToListAsync(cancellationToken);
      var choiceOrders = choices.Select(c => c.StudentApplicationId).Distinct().ToList();
      var open = await OpenOrders().AsNoTracking()
        .Where(a => schoolIds.Contains(a.SchoolId) || choiceOrders.Contains(a.Id))
        .Select(a => new { a.Id, a.SchoolId, a.Campus })
        .ToListAsync(cancellationToken);
      var chosen = choices.ToDictionary(c => (c.DocumentId, c.StudentApplicationId), c => !c.Hidden);
      return givable.ToDictionary(d => d.Id, d => open.Count(a => chosen.TryGetValue((d.Id, a.Id), out var shown)
        ? shown
        : SchoolLibraryService.IsDefaultFor(d, a.SchoolId, a.Campus)));
    }

    private SchoolLibraryDocumentDTO ToDocumentDto(SchoolLibraryDocument document, Me me, int studentCount)
    {
      var ordered = document.Versions.OrderByDescending(v => v.VersionNumber).ToList();
      var current = SchoolLibraryService.CurrentVersion(document);
      var pending = ordered.FirstOrDefault(v => v.ReviewStatus == SchoolLibraryService.Pending);
      var newest = ordered.FirstOrDefault();
      var returned = pending == null && newest?.ReviewStatus == SchoolLibraryService.Returned ? newest : null;
      // 转发 only for files a student may get: approved and 学生可见 (never 仅内部 or 仅管理, never unapproved).
      var forwardPath = SchoolLibraryService.IsGivable(document) ? $"/file/{_library.CreateForwardToken(document.Id)}" : null;
      return new SchoolLibraryDocumentDTO
      {
        Id = document.Id,
        SchoolId = document.SchoolId,
        SchoolName = document.School?.Name ?? "",
        Campus = document.Campus,
        Category = document.Category,
        Title = document.Title,
        AppliesTo = document.AppliesTo,
        Visibility = document.Visibility,
        CreatedByName = document.CreatedByName,
        CreatedAt = document.CreatedAt,
        Current = current == null ? null : ToVersionDto(current, me),
        Pending = pending == null ? null : ToVersionDto(pending, me),
        Returned = returned == null ? null : ToVersionDto(returned, me),
        VersionCount = ordered.Count,
        StudentCount = studentCount,
        ForwardPath = forwardPath,
        ForwardTitle = forwardPath == null ? null : SchoolLibraryService.ForwardTitle(document.School?.Name, document.Title),
      };
    }

    private SchoolLibraryVersionDTO ToVersionDto(SchoolLibraryFileVersion version, Me me) => new()
    {
      Id = version.Id,
      VersionNumber = version.VersionNumber,
      OriginalFileName = version.OriginalFileName,
      ContentType = version.ContentType,
      SizeBytes = version.SizeBytes,
      Note = version.Note,
      ReviewStatus = version.ReviewStatus,
      UploadedByName = version.UploadedByName,
      UploadedAt = version.UploadedAt,
      ReviewedByName = version.ReviewedByName,
      ReviewedAt = version.ReviewedAt,
      ReturnReason = version.ReturnReason,
      ViewUrl = _library.CreateLink(version.Id, 'v', SchoolLibraryService.ViewLinkLifetime, false),
      DownloadUrl = _library.CreateLink(version.Id, 'v', SchoolLibraryService.ViewLinkLifetime, true),
      CanReview = version.ReviewStatus == SchoolLibraryService.Pending && me.CanReview &&
        (me.IsPublisher || version.UploadedByUserId != me.UserId),
      CanWithdraw = version.ReviewStatus != SchoolLibraryService.Approved && (me.IsPublisher || version.UploadedByUserId == me.UserId),
    };

    private Task<StudentApplication?> LoadApplicationAsync(Guid id, CancellationToken cancellationToken, bool tracking = false)
    {
      var query = _context.StudentApplications.Include(a => a.School).Include(a => a.StudentUser).Include(a => a.Payments).AsQueryable();
      if (!tracking) query = query.AsNoTracking();
      return query.FirstOrDefaultAsync(a => a.Id == id, cancellationToken);
    }

    /// <summary>The same rule as the order workbench: 管理 and the owner see all orders, 顾问 and 助理顾问 their own.</summary>
    private async Task<bool> CanAccessAsync(StudentApplication application, CancellationToken cancellationToken)
    {
      if (!await _permissions.HasAsync(User, application.SchoolId, StaffPermissionScopes.Students, cancellationToken)) return false;
      if (User.IsInRole("Admin") || User.IsInRole("Manager")) return true;
      return StudentOwnership.CanSee(application.ConsultantUserId, application.AssistantUserId, User.FindFirstValue(ClaimTypes.NameIdentifier));
    }

    private async Task<ApplicationLibraryDTO> ApplicationViewAsync(StudentApplication application, CancellationToken cancellationToken)
    {
      Func<SchoolLibraryDocument, SchoolLibraryFileVersion, string> view =
        (_, version) => _library.CreateLink(version.Id, 'v', SchoolLibraryService.ViewLinkLifetime, false);
      var files = (await _library.FilesForApplicationsAsync([application], false, view, cancellationToken))[application.Id];

      // The checklist: every approved 可给学生 file of the school (this campus or school-wide), plus files elsewhere this order ticked.
      var choices = await _context.StudentLibraryGrants.AsNoTracking()
        .Where(g => g.StudentApplicationId == application.Id).ToListAsync(cancellationToken);
      var choiceIds = choices.Select(c => c.DocumentId).ToList();
      var documents = await _context.SchoolLibraryDocuments.AsNoTracking()
        .Include(d => d.School)
        .Include(d => d.Versions)
        .Where(d => d.ArchivedAt == null && d.Visibility == SchoolLibraryService.StudentVisible &&
          (d.SchoolId == application.SchoolId || choiceIds.Contains(d.Id)))
        .AsSplitQuery()
        .ToListAsync(cancellationToken);
      var list = new List<LibraryChoiceDTO>();
      foreach (var document in documents)
      {
        var version = SchoolLibraryService.CurrentVersion(document);
        if (version == null) continue;
        var choice = choices.FirstOrDefault(c => c.DocumentId == document.Id);
        var isDefault = SchoolLibraryService.IsDefaultFor(document, application.SchoolId, application.Campus);
        var fits = SchoolLibraryService.MatchesOrder(document, application.SchoolId, application.Campus);
        if (!fits && choice?.Hidden != false) continue;
        var file = SchoolLibraryService.ToStudentFile(document, version, choice?.Hidden == false ? "manual" : "auto", view);
        list.Add(new LibraryChoiceDTO
        {
          DocumentId = file.DocumentId,
          VersionId = file.VersionId,
          SchoolName = file.SchoolName,
          Campus = file.Campus,
          Category = file.Category,
          Title = file.Title,
          AppliesTo = file.AppliesTo,
          FileName = file.FileName,
          SizeBytes = file.SizeBytes,
          UpdatedAt = file.UpdatedAt,
          Source = file.Source,
          DownloadPath = file.DownloadPath,
          ViewUrl = file.ViewUrl,
          Shown = choice == null ? isDefault : !choice.Hidden,
          IsDefault = isDefault,
          ChosenByName = choice?.GrantedByName,
          ChosenAt = choice?.GrantedAt,
        });
      }
      var schoolName = application.School?.Name ?? "";
      list = list.OrderBy(c => c.SchoolName == schoolName ? 0 : 1)
        .ThenBy(c => SchoolLibraryService.CategoryOrder(c.Category))
        .ThenBy(c => c.Title, StringComparer.Ordinal)
        .ToList();

      var campuses = await _context.SchoolLibraryDocuments.AsNoTracking()
        .Where(d => d.SchoolId == application.SchoolId && d.ArchivedAt == null && d.Campus != null)
        .Select(d => d.Campus!).Distinct().ToListAsync(cancellationToken);
      return new ApplicationLibraryDTO
      {
        ApplicationId = application.Id,
        SchoolId = application.SchoolId,
        SchoolName = application.School?.Name ?? "",
        Campus = application.Campus,
        CampusOptions = campuses.OrderBy(c => c, StringComparer.Ordinal).ToList(),
        ContractSignedAt = application.ContractSignedAt,
        ContractSignedByName = application.ContractSignedByName,
        StudentLinked = application.StudentUserId != null,
        Cancelled = application.Status == SchoolLibraryService.CancelledStatus,
        HasConfirmedPayment = application.Payments.Any(p => p.ReviewStatus == "Confirmed"),
        CanUndoContract = User.IsInRole("Admin") || User.IsInRole("Manager"),
        Opens = SchoolLibraryService.OpensSchoolFiles(application),
        Files = files,
        Choices = list,
      };
    }

    private IActionResult LinkProblem(string message)
    {
      Response.Headers.CacheControl = "no-store";
      return new ContentResult
      {
        StatusCode = StatusCodes.Status404NotFound,
        ContentType = "text/html; charset=utf-8",
        Content = $"<!doctype html><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>思达启航</title><p style=\"font:16px/1.6 sans-serif;padding:24px\">{System.Net.WebUtility.HtmlEncode(message)}</p>",
      };
    }

    /// <summary>Streams a library file: never cached, never indexed; inline unless a download was asked for.</summary>
    private async Task<IActionResult> ServeAsync(SchoolLibraryFileVersion version, bool download, CancellationToken cancellationToken)
    {
      var disposition = new ContentDispositionHeaderValue(download ? "attachment" : "inline");
      disposition.SetHttpFileName(version.OriginalFileName);
      Response.Headers.ContentDisposition = disposition.ToString();
      Response.Headers.CacheControl = "private, no-store";
      Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
      Response.Headers["X-Content-Type-Options"] = "nosniff";

      if (version.StorageKind == "local")
      {
        var path = _library.ResolveLocalPath(version.StoragePath);
        if (!System.IO.File.Exists(path)) return NotFound();
        return PhysicalFile(path, version.ContentType, enableRangeProcessing: true);
      }

      var method = HttpMethods.IsHead(Request.Method) ? HttpMethod.Head : HttpMethod.Get;
      using var cosRequest = new HttpRequestMessage(method, _library.CreateCosReadUrl(version, method.Method));
      if (Request.Headers.TryGetValue("Range", out var range)) cosRequest.Headers.TryAddWithoutValidation("Range", range.ToString());
      var client = _httpClientFactory.CreateClient("TencentCosMedia");
      using var cosResponse = await client.SendAsync(cosRequest, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
      if (!cosResponse.IsSuccessStatusCode && (int)cosResponse.StatusCode != StatusCodes.Status206PartialContent)
      {
        Response.Headers.Remove("Content-Disposition");
        return StatusCode((int)cosResponse.StatusCode == 404 ? 404 : 502);
      }
      Response.StatusCode = (int)cosResponse.StatusCode;
      Response.ContentType = version.ContentType;
      Response.ContentLength = cosResponse.Content.Headers.ContentLength;
      if (cosResponse.Content.Headers.TryGetValues("Content-Range", out var contentRange)) Response.Headers["Content-Range"] = contentRange.ToArray();
      Response.Headers["Accept-Ranges"] = "bytes";
      if (!HttpMethods.IsHead(Request.Method))
      {
        await cosResponse.Content.CopyToAsync(Response.Body, cancellationToken);
      }
      return new EmptyResult();
    }
  }
}

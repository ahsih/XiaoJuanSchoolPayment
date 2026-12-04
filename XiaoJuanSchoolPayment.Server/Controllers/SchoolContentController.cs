using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Interface;
using XiaoJuanSchoolPayment.Server.Services.Notifications;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  [ApiController]
  [Route("school-content")]
  public class SchoolContentController : ControllerBase
  {
    private readonly ISchoolContentService _schoolContentService;
    private readonly IStaffPermissionService _permissions;
    private readonly AppDbContext _context;
    private readonly EmployeeNotifier _notifier;

    public SchoolContentController(
      ISchoolContentService schoolContentService,
      IStaffPermissionService permissions,
      AppDbContext context,
      EmployeeNotifier notifier)
    {
      _schoolContentService = schoolContentService;
      _permissions = permissions;
      _context = context;
      _notifier = notifier;
    }

    [AllowAnonymous]
    [HttpGet("{schoolId:guid}/published")]
    public async Task<IActionResult> GetPublished(Guid schoolId, CancellationToken cancellationToken)
    {
      var content = await _schoolContentService.GetPublished(schoolId, cancellationToken);
      return content == null ? NotFound() : Ok(content);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("{schoolId:guid}/editor")]
    public async Task<IActionResult> GetEditor(Guid schoolId, CancellationToken cancellationToken)
    {
      if (!await CanUseEitherEditor(schoolId, cancellationToken)) return Forbid();
      var content = await _schoolContentService.GetEditor(schoolId, cancellationToken);
      if (content == null) return NotFound();
      content.CanPublish = await _permissions.CanReviewSchoolContentAsync(User, cancellationToken);
      return Ok(content);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPut("{schoolId:guid}/draft")]
    public async Task<IActionResult> SaveDraft(
      Guid schoolId,
      [FromBody] SaveSchoolContentDraftDTO request,
      CancellationToken cancellationToken)
    {
      if (!await _permissions.HasAsync(User, schoolId, StaffPermissionScopes.SchoolContent, cancellationToken)) return Forbid();
      try
      {
        var result = await _schoolContentService.SaveDraft(
          schoolId,
          request.Content,
          request.ChangeSummary,
          CurrentUserId(),
          CurrentUserName(),
          cancellationToken);
        return Ok(result);
      }
      catch (ArgumentException ex)
      {
        return BadRequest(ex.Message);
      }
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPut("{schoolId:guid}/pricing-draft")]
    public async Task<IActionResult> SavePricingDraft(
      Guid schoolId,
      [FromBody] SavePricingSettingsDraftDTO request,
      CancellationToken cancellationToken)
    {
      if (!await _permissions.HasAsync(User, schoolId, StaffPermissionScopes.Pricing, cancellationToken)) return Forbid();
      try
      {
        var result = await _schoolContentService.SavePricingSettingsDraft(
          schoolId,
          request.Content,
          request.ChangeSummary,
          CurrentUserId(),
          CurrentUserName(),
          cancellationToken);
        return Ok(result);
      }
      catch (ArgumentException ex)
      {
        return BadRequest(ex.Message);
      }
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPut("{schoolId:guid}/quote-image-draft")]
    public async Task<IActionResult> SaveQuoteImageDraft(
      Guid schoolId,
      [FromBody] SaveQuoteImageSettingsDraftDTO request,
      CancellationToken cancellationToken)
    {
      if (!await _permissions.HasAsync(User, schoolId, StaffPermissionScopes.QuoteImage, cancellationToken)) return Forbid();
      try
      {
        var result = await _schoolContentService.SaveQuoteImageSettingsDraft(
          schoolId,
          request.QuoteImageSettings,
          request.ChangeSummary,
          CurrentUserId(),
          CurrentUserName(),
          cancellationToken);
        return Ok(result);
      }
      catch (ArgumentException ex)
      {
        return BadRequest(ex.Message);
      }
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPut("{schoolId:guid}/media-draft")]
    public async Task<IActionResult> SaveMediaDraft(
      Guid schoolId,
      [FromBody] SaveMediaSettingsDraftDTO request,
      CancellationToken cancellationToken)
    {
      if (!await _permissions.HasAsync(User, schoolId, StaffPermissionScopes.Media, cancellationToken)) return Forbid();
      try
      {
        var result = await _schoolContentService.SaveMediaSettingsDraft(
          schoolId,
          request.Media,
          request.ChangeSummary,
          CurrentUserId(),
          CurrentUserName(),
          cancellationToken);
        return Ok(result);
      }
      catch (ArgumentException ex)
      {
        return BadRequest(ex.Message);
      }
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{schoolId:guid}/publish")]
    public async Task<IActionResult> Publish(
      Guid schoolId,
      [FromBody] PublishSchoolContentDTO? request,
      CancellationToken cancellationToken)
    {
      if (!await _permissions.CanReviewSchoolContentAsync(User, cancellationToken)) return Forbid();
      var pending = await PendingSubmissionAsync(schoolId, cancellationToken);
      try
      {
        var result = await _schoolContentService.Publish(
          schoolId,
          request?.ChangeSummary,
          CurrentUserId(),
          CurrentUserName(),
          cancellationToken);
        if (result == null) return NotFound("没有可发布的草稿或待审核版本。");
        _notifier.Resolve(Topics.SchoolContent(schoolId), User);
        if (pending != null)
        {
          _notifier.Send(Recipients.Users(pending.UserId), new Notice(NoticeCategory.Review, "school-content-published",
            $"{pending.SchoolName} 的页面修改已发布", pending.Summary, AdminLinks.SchoolWorkspace(schoolId)), User);
        }
        return Ok(result);
      }
      catch (ArgumentException ex)
      {
        return BadRequest(ex.Message);
      }
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{schoolId:guid}/submit-review")]
    public async Task<IActionResult> SubmitForReview(
      Guid schoolId,
      [FromQuery] string scope,
      CancellationToken cancellationToken)
    {
      var requiredScope = string.Equals(scope, StaffPermissionScopes.QuoteImage, StringComparison.OrdinalIgnoreCase)
        ? StaffPermissionScopes.QuoteImage
        : string.Equals(scope, StaffPermissionScopes.Media, StringComparison.OrdinalIgnoreCase)
          ? StaffPermissionScopes.Media
          : string.Equals(scope, StaffPermissionScopes.Pricing, StringComparison.OrdinalIgnoreCase)
            ? StaffPermissionScopes.Pricing
            : StaffPermissionScopes.SchoolContent;
      if (!await _permissions.HasAsync(User, schoolId, requiredScope, cancellationToken)) return Forbid();
      try
      {
        var result = await _schoolContentService.SubmitForReview(
          schoolId,
          CurrentUserId(),
          CurrentUserName(),
          cancellationToken);
        if (result == null) return NotFound("请先保存草稿。");
        var schoolName = await SchoolNameAsync(schoolId, cancellationToken);
        _notifier.Send(Recipients.ContentReviewers, new Notice(NoticeCategory.Review, "school-content-submitted",
          $"{CurrentUserName()} 提交了 {schoolName} 的页面修改，等你审核", result.ChangeSummary, AdminLinks.Reviews,
          Topics.SchoolContent(schoolId)), User);
        return Ok(result);
      }
      catch (ArgumentException ex)
      {
        return BadRequest(ex.Message);
      }
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{schoolId:guid}/return-to-draft")]
    public async Task<IActionResult> ReturnToDraft(
      Guid schoolId,
      [FromBody] string? reason,
      CancellationToken cancellationToken)
    {
      if (!await _permissions.CanReviewSchoolContentAsync(User, cancellationToken)) return Forbid();
      var pending = await PendingSubmissionAsync(schoolId, cancellationToken);
      var result = await _schoolContentService.ReturnToDraft(
        schoolId,
        reason,
        CurrentUserId(),
        CurrentUserName(),
        cancellationToken);
      if (result == null) return NotFound("没有待审核版本。");
      _notifier.Resolve(Topics.SchoolContent(schoolId), User);
      if (pending != null)
      {
        _notifier.Send(Recipients.Users(pending.UserId), new Notice(NoticeCategory.Review, "school-content-returned",
          $"{pending.SchoolName} 的页面修改被退回", NoticeText.Reason(reason) ?? pending.Summary, AdminLinks.SchoolWorkspace(schoolId)), User);
      }
      return Ok(result);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpPost("{schoolId:guid}/restore/{revisionId:guid}")]
    public async Task<IActionResult> Restore(
      Guid schoolId,
      Guid revisionId,
      CancellationToken cancellationToken)
    {
      if (!await _permissions.CanReviewSchoolContentAsync(User, cancellationToken)) return Forbid();
      var result = await _schoolContentService.RestoreToDraft(
        schoolId,
        revisionId,
        CurrentUserId(),
        CurrentUserName(),
        cancellationToken);
      return result == null ? NotFound() : Ok(result);
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("reviews")]
    public async Task<IActionResult> GetPendingReviews(CancellationToken cancellationToken) =>
      await _permissions.CanReviewSchoolContentAsync(User, cancellationToken)
        ? Ok(await _schoolContentService.GetPendingReviews(cancellationToken))
        : Forbid();

    private sealed record PendingSubmission(string UserId, string SchoolName, string? Summary);

    /// <summary>Who submitted the version waiting for review: publishing or returning overwrites the revision's author.</summary>
    private async Task<PendingSubmission?> PendingSubmissionAsync(Guid schoolId, CancellationToken cancellationToken)
    {
      var pending = await _context.SchoolContentRevisions.AsNoTracking()
        .Where(x => x.SchoolId == schoolId && x.Status == "PendingReview")
        .OrderByDescending(x => x.Version)
        .Select(x => new { x.UpdatedByUserId, x.ChangeSummary, SchoolName = x.School != null ? x.School.Name : null })
        .FirstOrDefaultAsync(cancellationToken);
      if (pending == null || string.IsNullOrWhiteSpace(pending.UpdatedByUserId)) return null;
      return new PendingSubmission(pending.UpdatedByUserId, pending.SchoolName ?? await SchoolNameAsync(schoolId, cancellationToken), pending.ChangeSummary);
    }

    private async Task<string> SchoolNameAsync(Guid schoolId, CancellationToken cancellationToken) =>
      await _context.Schools.AsNoTracking().Where(x => x.Id == schoolId).Select(x => x.Name).FirstOrDefaultAsync(cancellationToken) ?? "学校";

    private string CurrentUserId() =>
      User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.Identity?.Name ?? "unknown";

    private string CurrentUserName() =>
      User.FindFirstValue(ClaimTypes.Name) ?? User.Identity?.Name ?? "员工";

    private async Task<bool> CanUseEitherEditor(Guid schoolId, CancellationToken cancellationToken) =>
      await _permissions.HasAsync(User, schoolId, StaffPermissionScopes.SchoolContent, cancellationToken) ||
      await _permissions.HasAsync(User, schoolId, StaffPermissionScopes.Pricing, cancellationToken) ||
      await _permissions.HasAsync(User, schoolId, StaffPermissionScopes.QuoteImage, cancellationToken) ||
      await _permissions.HasAsync(User, schoolId, StaffPermissionScopes.Media, cancellationToken);
  }
}

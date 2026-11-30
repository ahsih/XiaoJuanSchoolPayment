using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Interface;

namespace XiaoJuanSchoolPayment.Server.Services.School
{
  public class SchoolContentService : ISchoolContentService
  {
    private const string DraftStatus = "Draft";
    private const string PublishedStatus = "Published";
    private const string PendingReviewStatus = "PendingReview";
    private const string ArchivedStatus = "Archived";
    private const int MaxContentBytes = 1024 * 1024;

    private readonly AppDbContext _context;
    private readonly ISchoolMediaStorage _mediaStorage;

    public SchoolContentService(AppDbContext context, ISchoolMediaStorage mediaStorage)
    {
      _context = context;
      _mediaStorage = mediaStorage;
    }

    public async Task<SchoolContentRevisionDTO?> GetPublished(
      Guid schoolId,
      CancellationToken cancellationToken)
    {
      var revision = await _context.SchoolContentRevisions
        .AsNoTracking()
        .Where(x => x.SchoolId == schoolId && x.Status == PublishedStatus)
        .OrderByDescending(x => x.Version)
        .FirstOrDefaultAsync(cancellationToken);

      return revision == null ? null : ToRevisionDto(revision, includeMediaPreviewTokens: false);
    }

    public async Task<SchoolContentEditorDTO?> GetEditor(
      Guid schoolId,
      CancellationToken cancellationToken)
    {
      var school = await _context.Schools
        .AsNoTracking()
        .Where(x => x.Id == schoolId)
        .Select(x => new { x.Id, x.Name })
        .FirstOrDefaultAsync(cancellationToken);

      if (school == null)
      {
        return null;
      }

      var revisions = await _context.SchoolContentRevisions
        .AsNoTracking()
        .Where(x => x.SchoolId == schoolId)
        .OrderByDescending(x => x.Version)
        .ToListAsync(cancellationToken);

      return new SchoolContentEditorDTO
      {
        SchoolId = school.Id,
        SchoolName = school.Name,
        Draft = revisions.Where(x => x.Status == DraftStatus)
          .Select(x => ToRevisionDto(x, includeMediaPreviewTokens: true))
          .FirstOrDefault(),
        PendingReview = revisions.Where(x => x.Status == PendingReviewStatus)
          .Select(x => ToRevisionDto(x, includeMediaPreviewTokens: true))
          .FirstOrDefault(),
        Published = revisions.Where(x => x.Status == PublishedStatus)
          .Select(x => ToRevisionDto(x, includeMediaPreviewTokens: true))
          .FirstOrDefault(),
        History = revisions
          .Where(x => x.Status != DraftStatus && x.Status != PendingReviewStatus)
          .Select(ToSummaryDto)
          .ToList(),
      };
    }

    public async Task<IList<SchoolContentReviewDTO>> GetPendingReviews(CancellationToken cancellationToken)
    {
      var pending = await _context.SchoolContentRevisions
        .AsNoTracking()
        .Include(revision => revision.School)
        .Where(revision => revision.Status == PendingReviewStatus)
        .OrderBy(revision => revision.UpdatedAt)
        .ToListAsync(cancellationToken);

      if (pending.Count == 0) return [];

      var schoolIds = pending.Select(revision => revision.SchoolId).Distinct().ToList();
      var published = await _context.SchoolContentRevisions
        .AsNoTracking()
        .Where(revision => schoolIds.Contains(revision.SchoolId) && revision.Status == PublishedStatus)
        .OrderByDescending(revision => revision.Version)
        .ToListAsync(cancellationToken);
      var publishedBySchool = published
        .GroupBy(revision => revision.SchoolId)
        .ToDictionary(group => group.Key, group => group.First());

      return pending.Select(revision => new SchoolContentReviewDTO
      {
        SchoolId = revision.SchoolId,
        SchoolName = revision.School?.Name ?? "未命名学校",
        RevisionId = revision.Id,
        Version = revision.Version,
        ChangeSummary = revision.ChangeSummary,
        UpdatedByName = revision.UpdatedByName,
        UpdatedAt = revision.UpdatedAt,
        ChangedSections = GetChangedSections(
          publishedBySchool.GetValueOrDefault(revision.SchoolId)?.ContentJson,
          revision.ContentJson),
      }).ToList();
    }

    public async Task<SchoolContentRevisionDTO> SaveDraft(
      Guid schoolId,
      JsonElement content,
      string? changeSummary,
      string userId,
      string userName,
      CancellationToken cancellationToken)
    {
      var contentJson = ValidateAndSerializeContent(content);
      var schoolExists = await _context.Schools
        .AnyAsync(x => x.Id == schoolId, cancellationToken);

      if (!schoolExists)
      {
        throw new ArgumentException("The selected school was not found.");
      }

      var now = DateTime.UtcNow;
      var draft = await _context.SchoolContentRevisions
        .Where(x => x.SchoolId == schoolId && x.Status == DraftStatus)
        .OrderByDescending(x => x.Version)
        .FirstOrDefaultAsync(cancellationToken);

      if (draft == null)
      {
        var latestVersion = await _context.SchoolContentRevisions
          .Where(x => x.SchoolId == schoolId)
          .MaxAsync(x => (int?)x.Version, cancellationToken) ?? 0;

        draft = new SchoolContentRevision
        {
          Id = Guid.NewGuid(),
          SchoolId = schoolId,
          Version = latestVersion + 1,
          Status = DraftStatus,
          CreatedAt = now,
        };
        _context.SchoolContentRevisions.Add(draft);
      }

      draft.ContentJson = contentJson;
      draft.ChangeSummary = NormalizeSummary(changeSummary);
      draft.UpdatedByUserId = userId;
      draft.UpdatedByName = userName;
      draft.UpdatedAt = now;

      await _context.SaveChangesAsync(cancellationToken);
      return ToRevisionDto(draft, includeMediaPreviewTokens: true);
    }

    public async Task<SchoolContentRevisionDTO> SaveQuoteImageSettingsDraft(
      Guid schoolId,
      JsonElement quoteImageSettings,
      string? changeSummary,
      string userId,
      string userName,
      CancellationToken cancellationToken)
    {
      if (quoteImageSettings.ValueKind != JsonValueKind.Object)
      {
        throw new ArgumentException("报价图片说明必须是有效的数据对象。");
      }

      var sourceJson = await _context.SchoolContentRevisions
        .AsNoTracking()
        .Where(x => x.SchoolId == schoolId &&
          (x.Status == DraftStatus || x.Status == PendingReviewStatus || x.Status == PublishedStatus))
        .OrderByDescending(x => x.Status == DraftStatus ? 3 : x.Status == PendingReviewStatus ? 2 : 1)
        .ThenByDescending(x => x.Version)
        .Select(x => x.ContentJson)
        .FirstOrDefaultAsync(cancellationToken);

      if (sourceJson == null)
      {
        throw new ArgumentException("请管理员先建立这所学校的内容初始版本，再编辑报价图片说明。");
      }

      var root = JsonNode.Parse(sourceJson) as JsonObject
        ?? throw new ArgumentException("学校内容数据无效，请管理员检查当前版本。");
      root["quoteImageSettings"] = JsonNode.Parse(quoteImageSettings.GetRawText());
      var merged = JsonSerializer.Deserialize<JsonElement>(root.ToJsonString());
      return await SaveDraft(schoolId, merged, changeSummary, userId, userName, cancellationToken);
    }

    public async Task<SchoolContentRevisionDTO> SavePricingSettingsDraft(
      Guid schoolId,
      JsonElement content,
      string? changeSummary,
      string userId,
      string userName,
      CancellationToken cancellationToken)
    {
      if (content.ValueKind != JsonValueKind.Object)
      {
        throw new ArgumentException("价格内容必须是有效的数据对象。");
      }

      var sourceJson = await _context.SchoolContentRevisions
        .AsNoTracking()
        .Where(x => x.SchoolId == schoolId &&
          (x.Status == DraftStatus || x.Status == PendingReviewStatus || x.Status == PublishedStatus))
        .OrderByDescending(x => x.Status == DraftStatus ? 3 : x.Status == PendingReviewStatus ? 2 : 1)
        .ThenByDescending(x => x.Version)
        .Select(x => x.ContentJson)
        .FirstOrDefaultAsync(cancellationToken);

      if (sourceJson == null)
      {
        throw new ArgumentException("请管理员先建立这所学校的内容初始版本，再编辑价格与报价规则。");
      }

      var root = JsonNode.Parse(sourceJson) as JsonObject
        ?? throw new ArgumentException("学校内容数据无效，请管理员检查当前版本。");
      var mergedAny = false;
      foreach (var propertyName in new[] { "courses", "rooms", "localFees", "quoteSettings" })
      {
        if (!content.TryGetProperty(propertyName, out var property)) continue;
        root[propertyName] = JsonNode.Parse(property.GetRawText());
        mergedAny = true;
      }

      if (!mergedAny)
      {
        throw new ArgumentException("没有找到可保存的课程、住宿、杂费或报价规则。");
      }

      var merged = JsonSerializer.Deserialize<JsonElement>(root.ToJsonString());
      return await SaveDraft(schoolId, merged, changeSummary, userId, userName, cancellationToken);
    }

    public async Task<SchoolContentRevisionDTO> SaveMediaSettingsDraft(
      Guid schoolId,
      JsonElement media,
      string? changeSummary,
      string userId,
      string userName,
      CancellationToken cancellationToken)
    {
      if (media.ValueKind != JsonValueKind.Array)
      {
        throw new ArgumentException("学校媒体必须是有效的列表。");
      }

      var sourceJson = await _context.SchoolContentRevisions
        .AsNoTracking()
        .Where(x => x.SchoolId == schoolId &&
          (x.Status == DraftStatus || x.Status == PendingReviewStatus || x.Status == PublishedStatus))
        .OrderByDescending(x => x.Status == DraftStatus ? 3 : x.Status == PendingReviewStatus ? 2 : 1)
        .ThenByDescending(x => x.Version)
        .Select(x => x.ContentJson)
        .FirstOrDefaultAsync(cancellationToken);

      if (sourceJson == null)
      {
        throw new ArgumentException("请管理员先建立这所学校的内容初始版本，再编辑照片和视频。");
      }

      var root = JsonNode.Parse(sourceJson) as JsonObject
        ?? throw new ArgumentException("学校内容数据无效，请管理员检查当前版本。");
      root["media"] = JsonNode.Parse(media.GetRawText());
      var merged = JsonSerializer.Deserialize<JsonElement>(root.ToJsonString());
      return await SaveDraft(schoolId, merged, changeSummary, userId, userName, cancellationToken);
    }

    public async Task<SchoolContentRevisionDTO?> Publish(
      Guid schoolId,
      string? changeSummary,
      string userId,
      string userName,
      CancellationToken cancellationToken)
    {
      await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
      var draft = await _context.SchoolContentRevisions
        .Where(x => x.SchoolId == schoolId &&
          (x.Status == DraftStatus || x.Status == PendingReviewStatus))
        .OrderByDescending(x => x.Status == DraftStatus ? 1 : 0)
        .ThenByDescending(x => x.Version)
        .FirstOrDefaultAsync(cancellationToken);

      if (draft == null)
      {
        return null;
      }

      if (draft.Status == DraftStatus)
      {
        var summary = NormalizeSummary(changeSummary) ?? draft.ChangeSummary;
        if (string.IsNullOrWhiteSpace(summary))
        {
          throw new ArgumentException("管理直接发布前，请填写本次修改说明。");
        }
        draft.ChangeSummary = summary;
      }

      var superseded = await _context.SchoolContentRevisions
        .Where(x => x.SchoolId == schoolId && x.Id != draft.Id &&
          (x.Status == PublishedStatus || x.Status == PendingReviewStatus || x.Status == DraftStatus))
        .ToListAsync(cancellationToken);
      foreach (var previous in superseded)
      {
        previous.Status = ArchivedStatus;
      }

      var now = DateTime.UtcNow;
      draft.Status = PublishedStatus;
      draft.UpdatedByUserId = userId;
      draft.UpdatedByName = userName;
      draft.UpdatedAt = now;
      draft.PublishedAt = now;

      await ApplyPublishedMediaSettingsAsync(schoolId, draft.ContentJson, now, cancellationToken);

      await _context.SaveChangesAsync(cancellationToken);
      await transaction.CommitAsync(cancellationToken);
      return ToRevisionDto(draft, includeMediaPreviewTokens: false);
    }

    public async Task<SchoolContentRevisionDTO?> SubmitForReview(
      Guid schoolId,
      string userId,
      string userName,
      CancellationToken cancellationToken)
    {
      var draft = await _context.SchoolContentRevisions
        .Where(x => x.SchoolId == schoolId && x.Status == DraftStatus)
        .OrderByDescending(x => x.Version)
        .FirstOrDefaultAsync(cancellationToken);

      if (draft == null)
      {
        return null;
      }
      if (string.IsNullOrWhiteSpace(draft.ChangeSummary))
      {
        throw new ArgumentException("请填写本次修改说明后再提交审核。");
      }

      var previousPending = await _context.SchoolContentRevisions
        .Where(x => x.SchoolId == schoolId && x.Status == PendingReviewStatus)
        .ToListAsync(cancellationToken);
      foreach (var revision in previousPending) revision.Status = ArchivedStatus;

      draft.Status = PendingReviewStatus;
      draft.UpdatedByUserId = userId;
      draft.UpdatedByName = userName;
      draft.UpdatedAt = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return ToRevisionDto(draft, includeMediaPreviewTokens: true);
    }

    private async Task ApplyPublishedMediaSettingsAsync(
      Guid schoolId,
      string contentJson,
      DateTime updatedAt,
      CancellationToken cancellationToken)
    {
      using var document = JsonDocument.Parse(contentJson);
      if (!document.RootElement.TryGetProperty("media", out var media) ||
          media.ValueKind != JsonValueKind.Array)
      {
        return;
      }

      var desiredVisibility = new Dictionary<Guid, bool>();
      foreach (var item in media.EnumerateArray())
      {
        if (!item.TryGetProperty("id", out var idElement) ||
            idElement.ValueKind != JsonValueKind.String ||
            !Guid.TryParse(idElement.GetString(), out var id))
        {
          continue;
        }

        var isActive = item.TryGetProperty("isActive", out var activeElement) &&
          (activeElement.ValueKind == JsonValueKind.True ||
           (activeElement.ValueKind == JsonValueKind.String && bool.TryParse(activeElement.GetString(), out var parsed) && parsed));
        desiredVisibility[id] = isActive;
      }

      var schoolMedia = await _context.SchoolPhotos
        .Where(photo => photo.SchoolId == schoolId)
        .ToListAsync(cancellationToken);
      foreach (var photo in schoolMedia)
      {
        photo.IsActive = desiredVisibility.TryGetValue(photo.Id, out var isActive) && isActive;
        photo.LastUpdated = updatedAt;
      }
    }

    public async Task<SchoolContentRevisionDTO?> ReturnToDraft(
      Guid schoolId,
      string? reason,
      string userId,
      string userName,
      CancellationToken cancellationToken)
    {
      var pending = await _context.SchoolContentRevisions
        .Where(x => x.SchoolId == schoolId && x.Status == PendingReviewStatus)
        .OrderByDescending(x => x.Version)
        .FirstOrDefaultAsync(cancellationToken);
      if (pending == null) return null;

      var otherDrafts = await _context.SchoolContentRevisions
        .Where(x => x.SchoolId == schoolId && x.Status == DraftStatus)
        .ToListAsync(cancellationToken);
      foreach (var draft in otherDrafts) draft.Status = ArchivedStatus;

      pending.Status = DraftStatus;
      var normalizedReason = NormalizeSummary(reason);
      if (normalizedReason != null)
      {
        pending.ChangeSummary = NormalizeSummary($"{pending.ChangeSummary ?? "待审核修改"}｜管理员退回：{normalizedReason}");
      }
      pending.UpdatedByUserId = userId;
      pending.UpdatedByName = userName;
      pending.UpdatedAt = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return ToRevisionDto(pending, includeMediaPreviewTokens: true);
    }

    public async Task<SchoolContentRevisionDTO?> RestoreToDraft(
      Guid schoolId,
      Guid revisionId,
      string userId,
      string userName,
      CancellationToken cancellationToken)
    {
      var source = await _context.SchoolContentRevisions
        .AsNoTracking()
        .FirstOrDefaultAsync(
          x => x.Id == revisionId && x.SchoolId == schoolId && x.Status != DraftStatus,
          cancellationToken);

      if (source == null)
      {
        return null;
      }

      var parsed = JsonSerializer.Deserialize<JsonElement>(source.ContentJson);
      return await SaveDraft(
        schoolId,
        parsed,
        $"从版本 {source.Version} 恢复为草稿",
        userId,
        userName,
        cancellationToken);
    }

    private static string ValidateAndSerializeContent(JsonElement content)
    {
      if (content.ValueKind != JsonValueKind.Object)
      {
        throw new ArgumentException("School content must be a JSON object.");
      }

      var root = JsonNode.Parse(content.GetRawText()) as JsonObject
        ?? throw new ArgumentException("School content must be a JSON object.");
      NormalizeStoredMediaUrls(root);
      NormalizeBrandName(root);
      var json = root.ToJsonString();
      if (Encoding.UTF8.GetByteCount(json) > MaxContentBytes)
      {
        throw new ArgumentException("School content must be 1MB or smaller.");
      }

      using var document = JsonDocument.Parse(json);
      if (!document.RootElement.TryGetProperty("schemaVersion", out var schemaVersion) ||
          schemaVersion.ValueKind != JsonValueKind.Number ||
          schemaVersion.GetInt32() < 1)
      {
        throw new ArgumentException("School content schemaVersion is required.");
      }

      return json;
    }

    private static string? NormalizeSummary(string? value)
    {
      var normalized = value?.Trim();
      if (string.IsNullOrEmpty(normalized))
      {
        return null;
      }

      return normalized.Length <= 500 ? normalized : normalized[..500];
    }

    private static IList<string> GetChangedSections(string? publishedJson, string pendingJson)
    {
      if (string.IsNullOrWhiteSpace(publishedJson)) return ["首次建立学校内容"];

      var previous = JsonNode.Parse(publishedJson) as JsonObject;
      var current = JsonNode.Parse(pendingJson) as JsonObject;
      if (previous == null || current == null) return ["学校内容"];

      var sectionLabels = new Dictionary<string, string>(StringComparer.Ordinal)
      {
        ["courses"] = "课程与学费",
        ["rooms"] = "住宿与规则",
        ["localFees"] = "当地杂费",
        ["quoteSettings"] = "报价规则与优惠",
        ["quoteImageSettings"] = "报价图片备注",
        ["media"] = "照片与视频",
      };
      var changed = sectionLabels
        .Where(section => !JsonNode.DeepEquals(previous[section.Key], current[section.Key]))
        .Select(section => section.Value)
        .ToList();

      var knownKeys = sectionLabels.Keys.Append("schemaVersion").ToHashSet(StringComparer.Ordinal);
      var otherKeys = previous.Select(item => item.Key)
        .Concat(current.Select(item => item.Key))
        .Where(key => !knownKeys.Contains(key))
        .Distinct(StringComparer.Ordinal);
      if (otherKeys.Any(key => !JsonNode.DeepEquals(previous[key], current[key])))
      {
        changed.Add("学校页面资料");
      }

      return changed.Count > 0 ? changed : ["内容说明"];
    }

    private SchoolContentRevisionDTO ToRevisionDto(
      SchoolContentRevision revision,
      bool includeMediaPreviewTokens) => new()
    {
      Id = revision.Id,
      Version = revision.Version,
      Status = revision.Status,
      Content = CreateContentForResponse(revision.ContentJson, includeMediaPreviewTokens),
      ChangeSummary = revision.ChangeSummary,
      UpdatedByName = revision.UpdatedByName,
      UpdatedAt = revision.UpdatedAt,
      PublishedAt = revision.PublishedAt,
    };

    private JsonElement CreateContentForResponse(string contentJson, bool includeMediaPreviewTokens)
    {
      var root = JsonNode.Parse(contentJson) as JsonObject;
      if (root == null)
      {
        return JsonSerializer.Deserialize<JsonElement>(contentJson);
      }

      if (includeMediaPreviewTokens && _mediaStorage.Enabled && root["media"] is JsonArray media)
      {
        foreach (var item in media.OfType<JsonObject>())
        {
          if (!TryGetCosMediaId(item, out var id)) continue;
          item["url"] = _mediaStorage.CreatePreviewUrl(id);
        }
      }

      NormalizeBrandName(root);
      return JsonSerializer.Deserialize<JsonElement>(root.ToJsonString());
    }

    /// <summary>
    /// Rewrites the old short brand ("思达…") and suffixed forms ("思达启航教育/游学") in every string
    /// value to "思达启航". Applied to every response and every save, so the website, quote images, the
    /// mini program and the employee editors all show the unified name, and each new save stores it,
    /// without a data migration. Property names are left alone.
    /// </summary>
    private static void NormalizeBrandName(JsonNode? node)
    {
      switch (node)
      {
        case JsonObject obj:
          foreach (var property in obj.ToList())
          {
            if (TryNormalizeBrandText(property.Value, out var text)) obj[property.Key] = text;
            else NormalizeBrandName(property.Value);
          }
          break;
        case JsonArray array:
          for (var i = 0; i < array.Count; i++)
          {
            if (TryNormalizeBrandText(array[i], out var text)) array[i] = text;
            else NormalizeBrandName(array[i]);
          }
          break;
      }
    }

    private static bool TryNormalizeBrandText(JsonNode? node, out string normalized)
    {
      normalized = string.Empty;
      if (node is not JsonValue value || !value.TryGetValue<string>(out var text) || !text.Contains("思达", StringComparison.Ordinal))
      {
        return false;
      }

      normalized = BrandName.Normalize(text);
      return !string.Equals(normalized, text, StringComparison.Ordinal);
    }

    private static void NormalizeStoredMediaUrls(JsonObject root)
    {
      if (root["media"] is not JsonArray media) return;
      foreach (var item in media.OfType<JsonObject>())
      {
        if (!TryGetCosMediaId(item, out var id)) continue;
        item["url"] = $"/school/media-file/{id:N}";
      }
    }

    private static bool TryGetCosMediaId(JsonObject item, out Guid id)
    {
      id = Guid.Empty;
      if (item["id"] is not JsonValue idValue ||
          !idValue.TryGetValue<string>(out var idText) ||
          item["url"] is not JsonValue urlValue ||
          !urlValue.TryGetValue<string>(out var url))
      {
        return false;
      }

      return Guid.TryParse(idText, out id) &&
        !string.IsNullOrWhiteSpace(url) &&
        url.StartsWith("/school/media-file/", StringComparison.OrdinalIgnoreCase);
    }

    private static SchoolContentRevisionSummaryDTO ToSummaryDto(SchoolContentRevision revision) => new()
    {
      Id = revision.Id,
      Version = revision.Version,
      Status = revision.Status,
      ChangeSummary = revision.ChangeSummary,
      UpdatedByName = revision.UpdatedByName,
      UpdatedAt = revision.UpdatedAt,
      PublishedAt = revision.PublishedAt,
    };
  }
}

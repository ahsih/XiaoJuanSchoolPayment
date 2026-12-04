using System.Text.Json;
using XiaoJuanSchoolPayment.Server.Controllers;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// What the student can already see but has not been told (user decision 2026-12-04, "先自己确认了，再手动点击同步给学生，手动点击给
  /// 学生发邮件提醒，或者发微信提醒"). Syncing an order, a quick status change and school files opening or changing never email or WeChat
  /// the student any more; they leave a notice on the order. An employee then presses 提醒学生 (email, WeChat or both) or 不用提醒, in
  /// the order window, on 我的待办 or, for one school file, on the school library page.
  ///
  /// The order part is the difference between the snapshot the student was last told about (StudentNoticeBaseJson) and the published
  /// one, so changing a price twice before telling reads as one change. School files are kept as one line per file.
  /// </summary>
  public static class StudentNotice
  {
    public sealed record ExtraLine(string Key, string Text);

    /// <summary>The key of a school library file's line, so a newer version replaces it and the library page finds it.</summary>
    public static string DocumentKey(Guid documentId) => $"doc:{documentId:N}";

    /// <summary>
    /// Call when the student's published view changed (sync, quick status), before saving, with the snapshot JSON as it was before.
    /// A notice that already waits keeps its older base, so the student is later told everything since the last notice.
    /// </summary>
    public static void Published(StudentApplication application, string? previousSnapshotJson)
    {
      // Only students with an account can be told by the system; the others hear from their consultant, as before.
      if (application.StudentNoticeSince != null || application.StudentUserId == null) return;
      var after = View(application.PublishedSnapshotJson);
      if (after == null) return;
      if (StudentNotifications.DescribeChanges(View(previousSnapshotJson), after).Count == 0) return;
      application.StudentNoticeSince = DateTime.UtcNow;
      application.StudentNoticeBaseJson = previousSnapshotJson;
    }

    /// <summary>School library files the order's student now sees ("已开放", "新增", "有更新"); a file already waiting keeps its first headline.</summary>
    public static void AddFiles(StudentApplication application, string headline, IEnumerable<(Guid DocumentId, string FileLine)> files)
    {
      if (application.StudentUserId == null) return;
      var extras = Extras(application);
      var changed = false;
      foreach (var (documentId, fileLine) in files)
      {
        var key = DocumentKey(documentId);
        var index = extras.FindIndex(x => x.Key == key);
        if (index >= 0)
        {
          var oldHeadline = HeadlineOf(extras[index].Text);
          extras[index] = new ExtraLine(key, $"学校资料{oldHeadline}：{fileLine}");
        }
        else
        {
          extras.Add(new ExtraLine(key, $"学校资料{headline}：{fileLine}"));
        }
        changed = true;
      }
      if (!changed) return;
      if (application.StudentNoticeSince == null)
      {
        application.StudentNoticeSince = DateTime.UtcNow;
        application.StudentNoticeBaseJson = application.PublishedSnapshotJson;
      }
      application.StudentNoticeExtraJson = JsonSerializer.Serialize(extras);
    }

    /// <summary>Drops file lines the student no longer sees (file hidden, archived, grant removed, 合同已签 taken back).</summary>
    public static void RemoveFiles(StudentApplication application, Func<string, bool> removeKey)
    {
      var extras = Extras(application);
      var kept = extras.Where(x => !removeKey(x.Key)).ToList();
      if (kept.Count == extras.Count) return;
      application.StudentNoticeExtraJson = kept.Count == 0 ? null : JsonSerializer.Serialize(kept);
      if (Lines(application).Count == 0) Reset(application);
    }

    /// <summary>Everything waiting to be told, in the student's words; empty when nothing waits.</summary>
    public static List<string> Lines(StudentApplication application)
    {
      var lines = new List<string>();
      if (application.StudentNoticeSince == null) return lines;
      var after = View(application.PublishedSnapshotJson);
      if (after != null) lines.AddRange(StudentNotifications.DescribeChanges(View(application.StudentNoticeBaseJson), after));
      lines.AddRange(Extras(application).Select(x => x.Text));
      return lines.Distinct().ToList();
    }

    /// <summary>The student has never been told about this order (the first sync is still waiting).</summary>
    public static bool IsFirst(StudentApplication application) =>
      application.StudentNoticeSince != null && string.IsNullOrWhiteSpace(application.StudentNoticeBaseJson) &&
      !string.IsNullOrWhiteSpace(application.PublishedSnapshotJson);

    public static List<ExtraLine> Extras(StudentApplication application)
    {
      if (string.IsNullOrWhiteSpace(application.StudentNoticeExtraJson)) return [];
      try
      {
        return JsonSerializer.Deserialize<List<ExtraLine>>(application.StudentNoticeExtraJson) ?? [];
      }
      catch (JsonException)
      {
        return [];
      }
    }

    /// <summary>The notice was sent or set aside: nothing waits any more, and the record says who did what.</summary>
    public static void Done(StudentApplication application, string byName, string how)
    {
      Reset(application);
      application.StudentNoticeSentAt = DateTime.UtcNow;
      application.StudentNoticeSentByName = byName.Length <= 256 ? byName : byName[..256];
      application.StudentNoticeSentHow = how.Length <= 100 ? how : how[..100];
    }

    /// <summary>One file was told (or set aside) from the school library page; the rest of the order's notice keeps waiting.</summary>
    public static void DoneFile(StudentApplication application, Guid documentId)
    {
      var key = DocumentKey(documentId);
      RemoveFiles(application, k => k == key);
    }

    private static void Reset(StudentApplication application)
    {
      application.StudentNoticeSince = null;
      application.StudentNoticeBaseJson = null;
      application.StudentNoticeExtraJson = null;
    }

    private static string HeadlineOf(string text)
    {
      var colon = text.IndexOf('：');
      return colon > 4 && text.StartsWith("学校资料", StringComparison.Ordinal) ? text[4..colon] : "有更新";
    }

    /// <summary>The snapshot as the student sees it: hidden sections (StudentHiddenSections) are never mentioned.</summary>
    private static StudentApplicationDTO? View(string? json)
    {
      var view = StudentApplicationsController.DeserializeSnapshot(json);
      return view == null ? null : StudentApplicationsController.ForStudent(view);
    }
  }
}

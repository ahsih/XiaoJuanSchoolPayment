using System.Globalization;
using XiaoJuanSchoolPayment.Server.Data.DTO;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// What the student will see change when the employees' current version of an order is published (user request 2026-12-03:
  /// consultants should not have to type what they changed, and 管理 should see what they approve). Staff-level detail with old and
  /// new values; the student email keeps its own shorter list (StudentNotifications.DescribeChanges). Internal-only changes
  /// (internal notes, referral, commission, files not shown to the student) are left out on purpose.
  /// </summary>
  public static class StudentChangeList
  {
    public const int MaxLines = 12;

    public static List<string> Describe(StudentApplicationDTO? published, StudentApplicationDTO working)
    {
      var lines = new List<string>();
      if (published == null)
      {
        // What the consultant ticked under 学生能看到 (user request 2026-12-05: each one ticked by hand), so the reviewer sees it too.
        var hidden = working.StudentHiddenSections ?? [];
        var shown = Controllers.StudentApplicationsController.HiddenSectionNames.Where(x => !hidden.Contains(x.Key)).Select(x => x.Value).ToList();
        lines.Add("第一次同步：学生会看到学校、日期、申请进度" + (shown.Count > 0 ? "、" + string.Join("、", shown) : "（其他内容一项都没勾）") + "，以及开放给学生的文件");
        return lines;
      }

      Compare(lines, "学生姓名", published.StudentName, working.StudentName);
      Compare(lines, "电话", published.StudentPhone, working.StudentPhone);
      Compare(lines, "邮箱", published.StudentEmail, working.StudentEmail);
      Compare(lines, "学校", published.SchoolName, working.SchoolName);
      Compare(lines, "进度", published.Status, working.Status);
      Compare(lines, "入学日期", Day(published.StartDate), Day(working.StartDate));
      Compare(lines, "结束日期", Day(published.EndDate), Day(working.EndDate));
      Compare(lines, "课程", Plans(published.CoursePlans, published.Members), Plans(working.CoursePlans, working.Members));
      Compare(lines, "住宿", Rooms(published), Rooms(working));
      AddedRemoved(lines, "同行人", published.Members.Select(member => member.Name), working.Members.Select(member => member.Name));
      Fees(lines, published.FeeItems, working.FeeItems);
      AddedRemoved(
        lines,
        "文件",
        published.Documents.Select(document => document.DisplayName),
        working.Documents.Where(document => document.IsVisibleToStudent).Select(document => document.DisplayName));
      AddedRemoved(
        lines,
        "请学生上传",
        published.RequestedDocuments.Select(item => item.DocumentType),
        working.RequestedDocuments.Select(item => item.DocumentType));
      Compare(lines, "负责顾问", published.ConsultantName, working.ConsultantName);
      if (Clean(published.StudentVisibleNotes) != Clean(working.StudentVisibleNotes))
      {
        lines.Add(string.IsNullOrEmpty(Clean(working.StudentVisibleNotes)) ? "给学生的留言：已删除" : $"给学生的留言：{Shorten(working.StudentVisibleNotes!)}");
      }

      if (lines.Count > MaxLines)
      {
        var more = lines.Count - (MaxLines - 1);
        lines = lines.Take(MaxLines - 1).ToList();
        lines.Add($"还有 {more} 项修改");
      }
      return lines;
    }

    /// <summary>The change summary saved with a submission when the consultant leaves the box empty.</summary>
    public static string Summary(IReadOnlyList<string> lines)
    {
      if (lines.Count == 0) return "只改了内部信息，学生看到的内容没有变化";
      var text = string.Join("；", lines);
      return text.Length <= 500 ? text : text[..497] + "…";
    }

    private static void Compare(List<string> lines, string label, string? before, string? after)
    {
      var oldValue = Clean(before);
      var newValue = Clean(after);
      if (oldValue == newValue) return;
      if (string.IsNullOrEmpty(oldValue)) lines.Add($"{label}：新填 {newValue}");
      else if (string.IsNullOrEmpty(newValue)) lines.Add($"{label}：{oldValue} → 已清空");
      else lines.Add($"{label}：{oldValue} → {newValue}");
    }

    private static void AddedRemoved(List<string> lines, string label, IEnumerable<string?> before, IEnumerable<string?> after)
    {
      var oldItems = before.Select(Clean).Where(value => value.Length > 0).ToList();
      var newItems = after.Select(Clean).Where(value => value.Length > 0).ToList();
      var added = newItems.Where(item => !oldItems.Contains(item)).Distinct().ToList();
      var removed = oldItems.Where(item => !newItems.Contains(item)).Distinct().ToList();
      if (added.Count > 0) lines.Add($"新增{label}：{Names(added)}");
      if (removed.Count > 0) lines.Add($"去掉{label}：{Names(removed)}");
    }

    private static void Fees(List<string> lines, IList<StudentFeeItemDTO> before, IList<StudentFeeItemDTO> after)
    {
      var oldByKey = before.GroupBy(item => item.Key).ToDictionary(group => group.Key, group => group.First());
      var newKeys = new HashSet<string>();
      foreach (var item in after)
      {
        newKeys.Add(item.Key);
        if (!oldByKey.TryGetValue(item.Key, out var old))
        {
          lines.Add($"新增费用：{Fee(item)}");
          continue;
        }
        if (old.Amount != item.Amount || !string.Equals(old.CurrencyCode, item.CurrencyCode, StringComparison.OrdinalIgnoreCase))
        {
          lines.Add($"{item.Name}：{StudentNotifications.Money(old.Amount, old.CurrencyCode)} → {StudentNotifications.Money(item.Amount, item.CurrencyCode)}");
        }
        if (Day(old.DueDate) != Day(item.DueDate))
        {
          Compare(lines, $"{item.Name}截止", Day(old.DueDate), Day(item.DueDate));
        }
        if (Clean(old.Name) != Clean(item.Name)) Compare(lines, "费用名称", old.Name, item.Name);
      }
      foreach (var old in before.Where(item => !newKeys.Contains(item.Key)))
      {
        lines.Add($"删除费用：{Fee(old)}");
      }
    }

    private static string Fee(StudentFeeItemDTO item) =>
      $"{item.Name} {StudentNotifications.Money(item.Amount, item.CurrencyCode)}{(item.DueDate.HasValue ? $"（{Day(item.DueDate)} 截止）" : "")}";

    /// <summary>"ESL 4:4 8周" per plan; a companion's plan carries the companion's name.</summary>
    private static string Plans(IList<StudentApplicationPlanDTO> plans, IList<StudentApplicationMemberDTO> members)
    {
      var names = members.ToDictionary(member => member.Key, member => member.Name);
      return string.Join("、", plans.Select(plan =>
      {
        var who = plan.ParticipantKey != "primary" && names.TryGetValue(plan.ParticipantKey, out var name) ? $"{name} " : "";
        var weeks = plan.Weeks.HasValue ? $" {plan.Weeks}周" : "";
        return $"{who}{Clean(plan.Name)}{weeks}";
      }));
    }

    private static string Day(DateTime? value) => value?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ?? "";

    private static string Clean(string? value) => (value ?? "").Trim();

    /// <summary>The room plans, or the room name when there are none (走读, user request 2026-12-05).</summary>
    private static string? Rooms(StudentApplicationDTO view)
    {
      var text = Plans(view.AccommodationPlans, view.Members);
      return string.IsNullOrEmpty(Clean(text)) ? view.AccommodationName : text;
    }

    private static string Names(IEnumerable<string> names)
    {
      var list = names.ToList();
      var shown = string.Join("、", list.Take(4));
      return list.Count > 4 ? $"{shown} 等 {list.Count} 项" : shown;
    }

    private static string Shorten(string value)
    {
      var text = value.Trim().Replace("\r", " ").Replace("\n", " ");
      return text.Length <= 30 ? text : text[..30] + "…";
    }
  }
}

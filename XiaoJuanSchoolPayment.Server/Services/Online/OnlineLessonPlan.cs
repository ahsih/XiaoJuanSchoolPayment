using System.Globalization;
using System.Text.Json;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services.Online
{
  /// <summary>
  /// Works out an online order's dated lessons (user request 2026-12-05) from its 固定排课 segments and its lesson events, without the
  /// database: the order page, the 每日课表, the lesson counts and the reminders all use it, so they always agree.
  ///
  /// Rules from the 线上课程报名须知: unused lessons expire with the course period, a 请假 or 老师请假 does not use a lesson, 缺席 (late
  /// over 15 minutes or no-show) does, and a 老师请假 is made up by a 补课 or 顺延 (one more lesson after the last one). Lessons stop
  /// once the purchased plus bonus lessons are used, during a pause and after a cancellation. Times are 北京时间 wall-clock values.
  /// </summary>
  public static class OnlineLessonPlan
  {
    public const string Leave = "请假";
    public const string TeacherLeave = "老师请假";
    public const string NoShow = "缺席";
    public const string Move = "调课";
    public const string Cover = "代课";
    public const string MakeUp = "补课";
    public const string Booked = "预约";
    public const string Normal = "正常";
    public const string MovedAway = "已调走";
    public static readonly string[] Kinds = [Booked, Move, Leave, TeacherLeave, Cover, MakeUp, NoShow];
    public const string RemedyMakeUp = "补课";
    public const string RemedyDefer = "顺延";
    public static readonly string[] Remedies = [RemedyMakeUp, RemedyDefer];
    /// <summary>Kinds the student asks for: at most one a week and at least 4 hours ahead (须知 2 and 3).</summary>
    public static bool IsStudentChange(string kind) => kind is Leave or Move;

    public sealed record Segment(Guid Id, Guid TeacherId, IReadOnlyList<int> Weekdays, TimeSpan Time, int Minutes, DateTime From, DateTime? To);
    public sealed record Event(Guid Id, string Kind, DateTime? OriginalAt, DateTime? At, Guid? TeacherId, int Minutes, string? Remedy,
      Guid? MakeUpForId, DateTime CreatedAt);
    public sealed record Span(DateTime From, DateTime To);

    public sealed record Input(
      DateTime? StartDate,
      DateTime? ExpiryDate,
      int Total,
      int DefaultMinutes,
      DateTime? StopAfter,
      IReadOnlyList<Span> Pauses,
      DateTime? OpenPauseFrom,
      IReadOnlyList<Segment> Segments,
      IReadOnlyList<Event> Events);

    public sealed class Lesson
    {
      public DateTime At { get; set; }
      public int Minutes { get; set; }
      public Guid? TeacherId { get; set; }
      /// <summary>The teacher before a 代课 or 调课 changed it.</summary>
      public Guid? OriginalTeacherId { get; set; }
      public string Status { get; set; } = Normal;
      public bool Planned { get; set; }
      public Guid? ScheduleId { get; set; }
      /// <summary>The event that added the lesson or acted on it last.</summary>
      public Guid? EventId { get; set; }
      public DateTime? MovedFrom { get; set; }
      public DateTime? MovedTo { get; set; }
      /// <summary>An extra fixed lesson after the course end, owed for a 老师请假 with remedy 顺延.</summary>
      public bool Deferred { get; set; }
      /// <summary>An added lesson beyond the purchased plus bonus lessons.</summary>
      public bool OverTotal { get; set; }
      public bool Counted => Status is Normal or Move or Cover or MakeUp or Booked or NoShow;
      public bool Active => Status is not (Leave or TeacherLeave or MovedAway);
    }

    public sealed class Result
    {
      public List<Lesson> Lessons { get; } = new();
      public int Total { get; set; }
      /// <summary>Lessons that have started (北京时间), 缺席 included.</summary>
      public int Taken { get; set; }
      /// <summary>Lessons still to come that use a lesson.</summary>
      public int Upcoming { get; set; }
      /// <summary>Lessons not yet scheduled or booked: what a 自由预约 student can still book.</summary>
      public int Unscheduled => Math.Max(0, Total - Taken - Upcoming);
      public int Left => Math.Max(0, Total - Taken);
      /// <summary>Lessons lost because the course period ended (须知 8); 0 while the course runs.</summary>
      public int Expired { get; set; }
      public Lesson? Next { get; set; }
      public Lesson? Last { get; set; }
      public int Deferred { get; set; }
      /// <summary>The last day lessons may run: the expiry date, or the last 顺延 lesson.</summary>
      public DateTime? EndsOn { get; set; }
      /// <summary>When the course is expected to finish: the day of the last lesson once every lesson is scheduled, else EndsOn.</summary>
      public DateTime? FinishOn { get; set; }
      /// <summary>老师请假 rows with remedy 补课 that no 补课 lesson points at yet.</summary>
      public List<Guid> OpenMakeUps { get; } = new();
    }

    public static Result Build(Input input, DateTime now)
    {
      var result = new Result { Total = Math.Max(0, input.Total) };
      var lessons = new List<Lesson>();
      var start = input.StartDate?.Date;
      var end = input.ExpiryDate?.Date;
      if (start != null && end != null)
      {
        foreach (var segment in input.Segments) lessons.AddRange(Expand(segment, input, start.Value, end.Value));
        var deferred = input.Events.Count(x => x.Kind == TeacherLeave && x.Remedy == RemedyDefer);
        if (deferred > 0) lessons.AddRange(DeferredLessons(input, end.Value, deferred));
      }
      lessons.Sort((a, b) => a.At.CompareTo(b.At));

      foreach (var item in input.Events.OrderBy(x => x.CreatedAt)) Apply(lessons, item, input.DefaultMinutes);
      lessons.Sort((a, b) => a.At.CompareTo(b.At));

      // Fixed lessons stop once the purchased lessons are used; booked, moved and make-up lessons stay and are flagged instead.
      var counted = 0;
      foreach (var lesson in lessons.ToList())
      {
        if (!lesson.Counted) continue;
        if (counted >= result.Total)
        {
          if (lesson.Planned && lesson.Status == Normal && lesson.EventId == null) { lessons.Remove(lesson); continue; }
          lesson.OverTotal = true;
        }
        counted++;
      }

      result.Lessons.AddRange(lessons);
      foreach (var lesson in lessons.Where(x => x.Counted && !x.OverTotal))
      {
        if (lesson.At <= now) { result.Taken++; result.Last = lesson; }
        else { result.Upcoming++; result.Next ??= lesson; }
      }
      result.Deferred = lessons.Count(x => x.Deferred);
      var madeUp = input.Events.Where(x => x.Kind == MakeUp && x.MakeUpForId != null).Select(x => x.MakeUpForId!.Value).ToHashSet();
      result.OpenMakeUps.AddRange(input.Events.Where(x => x.Kind == TeacherLeave && x.Remedy == RemedyMakeUp && !madeUp.Contains(x.Id)).Select(x => x.Id));
      var lastDay = lessons.Where(x => x.Deferred).Select(x => (DateTime?)x.At.Date).Max() ?? end;
      result.EndsOn = lastDay;
      if (lastDay != null && lastDay < now.Date && input.OpenPauseFrom == null) result.Expired = Math.Max(0, result.Total - result.Taken - result.Upcoming);
      var lastCounted = lessons.LastOrDefault(x => x.Counted && !x.OverTotal);
      result.FinishOn = result.Unscheduled == 0 && lastCounted != null
        ? (lastDay == null || lastCounted.At.Date < lastDay ? lastCounted.At.Date : lastDay)
        : lastDay;
      return result;
    }

    /// <summary>The weekday of a date, 1 (Monday) to 7 (Sunday).</summary>
    public static int Weekday(DateTime date) => date.DayOfWeek == DayOfWeek.Sunday ? 7 : (int)date.DayOfWeek;

    /// <summary>周一、周三 19:00.</summary>
    public static string Describe(IEnumerable<int> weekdays, TimeSpan time) =>
      string.Join("、", weekdays.OrderBy(x => x).Select(x => "周" + "一二三四五六日"[Math.Clamp(x, 1, 7) - 1])) + " " + time.ToString(@"hh\:mm");

    public static List<int> ParseWeekdays(string? text) =>
      (text ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Select(x => int.TryParse(x, out var day) ? day : 0).Where(x => x is >= 1 and <= 7).Distinct().OrderBy(x => x).ToList();

    public static TimeSpan? ParseTime(string? text) =>
      TimeSpan.TryParseExact((text ?? "").Trim(), [@"hh\:mm", @"h\:mm"], CultureInfo.InvariantCulture, out var time) && time < TimeSpan.FromDays(1)
        ? time : null;

    /// <summary>Finished pauses stored on the order as JSON [{from, to, days, reason, kind}].</summary>
    public sealed class PauseRecord
    {
      public DateTime From { get; set; }
      public DateTime To { get; set; }
      public int Days { get; set; }
      public string? Reason { get; set; }
      public string? Kind { get; set; }
    }

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public static List<PauseRecord> Pauses(string? json)
    {
      if (string.IsNullOrWhiteSpace(json)) return new();
      try { return JsonSerializer.Deserialize<List<PauseRecord>>(json, Json) ?? new(); }
      catch (JsonException) { return new(); }
    }

    public static string? PausesJson(List<PauseRecord> pauses) => pauses.Count == 0 ? null : JsonSerializer.Serialize(pauses, Json);

    /// <summary>The plan input of an order with its Schedules and Lessons loaded.</summary>
    public static Input InputOf(OnlineOrder order) => new(
      order.StartDate,
      order.ExpiryDate,
      order.LessonsPurchased + order.BonusLessons,
      order.LessonMinutes,
      order.Status == "已取消" ? (order.CancelledAt?.AddHours(8).Date ?? DateTime.MinValue) : null,
      Pauses(order.PausesJson).Select(x => new Span(x.From.Date, x.To.Date)).ToList(),
      order.Status is "暂停" or "保留" ? order.PausedFrom?.Date ?? DateTime.MinValue : null,
      order.Schedules.Select(x => new Segment(x.Id, x.TeacherId, ParseWeekdays(x.Weekdays), ParseTime(x.StartTime) ?? TimeSpan.Zero,
        x.Minutes > 0 ? x.Minutes : order.LessonMinutes, x.From.Date, x.To?.Date)).ToList(),
      order.Lessons.Select(x => new Event(x.Id, x.Kind, x.OriginalAt, x.At, x.TeacherId, x.Minutes, x.Remedy, x.MakeUpForId, x.CreatedAt)).ToList());

    private static bool Blocked(Input input, DateTime day) =>
      (input.StopAfter != null && day > input.StopAfter) ||
      (input.OpenPauseFrom != null && day >= input.OpenPauseFrom) ||
      input.Pauses.Any(x => day >= x.From && day <= x.To);

    private static IEnumerable<Lesson> Expand(Segment segment, Input input, DateTime start, DateTime end)
    {
      var from = segment.From > start ? segment.From : start;
      var to = segment.To == null || segment.To > end ? end : segment.To.Value;
      for (var day = from; day <= to; day = day.AddDays(1))
      {
        if (!segment.Weekdays.Contains(Weekday(day)) || Blocked(input, day)) continue;
        yield return new Lesson
        {
          At = day + segment.Time, Minutes = segment.Minutes, TeacherId = segment.TeacherId, Planned = true, ScheduleId = segment.Id,
        };
      }
    }

    /// <summary>顺延: the fixed segments that run past the course end give the owed lessons, at most half a year later.</summary>
    private static IEnumerable<Lesson> DeferredLessons(Input input, DateTime end, int count)
    {
      var open = input.Segments.Where(x => x.To == null || x.To > end).ToList();
      if (open.Count == 0) yield break;
      var found = 0;
      for (var day = end.AddDays(1); day <= end.AddDays(183) && found < count; day = day.AddDays(1))
      {
        if (Blocked(input, day)) continue;
        foreach (var segment in open.Where(x => x.Weekdays.Contains(Weekday(day)) && x.From <= day).OrderBy(x => x.Time))
        {
          if (found >= count) break;
          found++;
          yield return new Lesson
          {
            At = day + segment.Time, Minutes = segment.Minutes, TeacherId = segment.TeacherId, Planned = true, ScheduleId = segment.Id, Deferred = true,
          };
        }
      }
    }

    private static Lesson? Find(List<Lesson> lessons, DateTime? at) =>
      at == null ? null : lessons.FirstOrDefault(x => x.At == at.Value && x.Active) ?? lessons.FirstOrDefault(x => x.At == at.Value);

    private static void Apply(List<Lesson> lessons, Event item, int defaultMinutes)
    {
      var minutes = item.Minutes > 0 ? item.Minutes : defaultMinutes;
      switch (item.Kind)
      {
        case Booked or MakeUp:
          if (item.At == null) return;
          lessons.Add(new Lesson { At = item.At.Value, Minutes = minutes, TeacherId = item.TeacherId, Status = item.Kind, EventId = item.Id });
          return;
        case Move:
        {
          if (item.At == null) return;
          var old = Find(lessons, item.OriginalAt);
          if (old != null && old.Active)
          {
            old.Status = MovedAway;
            old.MovedTo = item.At;
            old.EventId = item.Id;
          }
          lessons.Add(new Lesson
          {
            At = item.At.Value, Minutes = item.Minutes > 0 ? item.Minutes : old?.Minutes ?? defaultMinutes, TeacherId = item.TeacherId ?? old?.TeacherId,
            OriginalTeacherId = item.TeacherId != null && old?.TeacherId != item.TeacherId ? old?.TeacherId : null, Status = Move,
            EventId = item.Id, MovedFrom = item.OriginalAt,
          });
          return;
        }
        case Cover:
        {
          var lesson = Find(lessons, item.OriginalAt);
          if (lesson == null || !lesson.Active) return;
          lesson.OriginalTeacherId ??= lesson.TeacherId;
          lesson.TeacherId = item.TeacherId;
          if (lesson.Status == Normal) lesson.Status = Cover;
          lesson.EventId = item.Id;
          return;
        }
        case Leave or TeacherLeave or NoShow:
        {
          if (item.OriginalAt == null) return;
          var lesson = Find(lessons, item.OriginalAt);
          if (lesson == null)
          {
            // The lesson is no longer in the plan (the fixed time changed later): keep the record visible on its day.
            lessons.Add(new Lesson
            {
              At = item.OriginalAt.Value, Minutes = minutes, TeacherId = item.TeacherId, Status = item.Kind, EventId = item.Id,
            });
            return;
          }
          if (item.Kind == TeacherLeave && item.TeacherId != null && lesson.TeacherId != item.TeacherId) lesson.OriginalTeacherId ??= item.TeacherId;
          lesson.Status = item.Kind;
          lesson.EventId = item.Id;
          return;
        }
      }
    }
  }
}

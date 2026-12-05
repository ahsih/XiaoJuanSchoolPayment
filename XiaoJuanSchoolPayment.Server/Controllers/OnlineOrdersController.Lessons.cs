using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Finance;
using XiaoJuanSchoolPayment.Server.Services.Notifications;
using XiaoJuanSchoolPayment.Server.Services.Online;
using Plan = XiaoJuanSchoolPayment.Server.Services.Online.OnlineLessonPlan;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// 排课与上课 of online orders (user request 2026-12-05). A fixed teacher list (each teacher added once); 固定排课 segments per order
  /// (a change of time or teacher ends the old segment and starts a new one, so the history stays); lesson events (预约, 调课, 请假,
  /// 老师请假, 代课, 补课, 缺席); the 每日课表 searchable by teacher, with 老师请假 for many students at once and an 已通知 mark per student;
  /// and 暂停/保留 (once, at most 6 months; 恢复上课 moves the expiry date on). The 线上课程报名须知 rules (4 hours ahead, once a week,
  /// one pause of at most 6 months, change of fixed time after a week) are warnings the employee confirms, saved on the record.
  /// </summary>
  public partial class OnlineOrdersController
  {
    private const string LogLesson = "OnlineLesson";
    private const string LogTeacher = "OnlineTeacher";
    private const int MaxTimetableDays = 31;

    // ================= 老师列表 =================

    [HttpGet("teachers")]
    public async Task<ActionResult<IList<OnlineTeacherDTO>>> GetTeachers(CancellationToken cancellationToken)
    {
      var today = StudentNotifications.ChinaNow().Date;
      var teachers = await _context.OnlineTeachers.AsNoTracking().OrderBy(x => x.Partner).ThenBy(x => x.Name).ToListAsync(cancellationToken);
      var current = await _context.OnlineSchedules.AsNoTracking()
        .Where(x => x.From <= today && (x.To == null || x.To >= today) && x.OnlineOrder!.Status == "进行中")
        .Select(x => new { x.TeacherId, x.OnlineOrder!.StudentProfileId }).ToListAsync(cancellationToken);
      var used = (await _context.OnlineSchedules.AsNoTracking().Select(x => x.TeacherId).Distinct().ToListAsync(cancellationToken))
        .Concat(await _context.OnlineLessons.AsNoTracking().Where(x => x.TeacherId != null).Select(x => x.TeacherId!.Value).Distinct().ToListAsync(cancellationToken))
        .ToHashSet();
      return Ok(teachers.Select(x => new OnlineTeacherDTO
      {
        Id = x.Id, Name = x.Name, Partner = x.Partner, Note = x.Note, Active = x.Active, Used = used.Contains(x.Id),
        StudentCount = current.Where(c => c.TeacherId == x.Id).Select(c => c.StudentProfileId).Distinct().Count(),
      }).ToList());
    }

    [HttpPost("teachers")]
    public async Task<ActionResult<OnlineTeacherDTO>> AddTeacher([FromBody] SaveOnlineTeacherDTO request, CancellationToken cancellationToken)
    {
      var name = TeacherName(request.Name);
      if (name == null) return BadRequest("请填写老师名字。");
      var partner = Clean(request.Partner);
      if (partner == null || !Partners.Contains(partner)) return BadRequest("请选择老师所在的合作方。");
      var existing = await _context.OnlineTeachers.AsNoTracking().FirstOrDefaultAsync(x => x.Partner == partner && x.Name == name, cancellationToken);
      if (existing != null) return Conflict($"{partner} 的老师 {existing.Name} 已经在老师列表里，直接搜索选择就行。");
      var teacher = new OnlineTeacher
      {
        Id = Guid.NewGuid(), Name = name, Partner = partner, Note = Limit(Clean(request.Note), 300), Active = true,
        CreatedByName = Limit(await CurrentUserNameAsync(await CurrentUserIdAsync()), 256), CreatedAt = DateTime.UtcNow,
      };
      _context.OnlineTeachers.Add(teacher);
      new ChangeLog(_context, User).Field(LogTeacher, teacher.Id.ToString(), null, "新增老师", null, $"{partner} · {name}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new OnlineTeacherDTO { Id = teacher.Id, Name = name, Partner = partner, Note = teacher.Note, Active = true });
    }

    [HttpPut("teachers/{teacherId:guid}")]
    public async Task<ActionResult<OnlineTeacherDTO>> UpdateTeacher(Guid teacherId, [FromBody] SaveOnlineTeacherDTO request, CancellationToken cancellationToken)
    {
      var teacher = await _context.OnlineTeachers.FirstOrDefaultAsync(x => x.Id == teacherId, cancellationToken);
      if (teacher == null) return NotFound();
      var name = TeacherName(request.Name);
      if (name == null) return BadRequest("请填写老师名字。");
      var partner = Clean(request.Partner) ?? teacher.Partner;
      if (!Partners.Contains(partner)) return BadRequest("请选择老师所在的合作方。");
      if (await _context.OnlineTeachers.AnyAsync(x => x.Id != teacherId && x.Partner == partner && x.Name == name, cancellationToken))
        return Conflict($"{partner} 已经有叫 {name} 的老师。");
      var log = new ChangeLog(_context, User);
      var before = $"{teacher.Partner} · {teacher.Name}{(teacher.Active ? "" : "（已停用）")}";
      teacher.Name = name;
      teacher.Partner = partner;
      teacher.Note = Limit(Clean(request.Note), 300);
      teacher.Active = request.Active;
      log.Field(LogTeacher, teacher.Id.ToString(), null, "老师", before, $"{partner} · {name}{(teacher.Active ? "" : "（已停用）")}");
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(new OnlineTeacherDTO { Id = teacher.Id, Name = name, Partner = partner, Note = teacher.Note, Active = teacher.Active, Used = true });
    }

    /// <summary>Deletes a teacher added by mistake; one with lessons is set inactive instead, so the history keeps the name.</summary>
    [HttpDelete("teachers/{teacherId:guid}")]
    public async Task<IActionResult> DeleteTeacher(Guid teacherId, CancellationToken cancellationToken)
    {
      var teacher = await _context.OnlineTeachers.FirstOrDefaultAsync(x => x.Id == teacherId, cancellationToken);
      if (teacher == null) return NotFound();
      if (await _context.OnlineSchedules.AnyAsync(x => x.TeacherId == teacherId, cancellationToken)
        || await _context.OnlineLessons.AnyAsync(x => x.TeacherId == teacherId, cancellationToken))
        return Conflict("这位老师已经排过课，不能删除；老师离职请改为停用。");
      _context.OnlineTeachers.Remove(teacher);
      new ChangeLog(_context, User).Field(LogTeacher, teacher.Id.ToString(), null, "删除老师", $"{teacher.Partner} · {teacher.Name}", null);
      await _context.SaveChangesAsync(cancellationToken);
      return NoContent();
    }

    // ================= 一个订单的排课与上课 =================

    [HttpGet("{id:guid}/lessons")]
    public async Task<ActionResult<OnlineOrderLessonsDTO>> GetLessons(Guid id, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).AsNoTracking().AsSplitQuery().Include(x => x.Schedules).Include(x => x.Lessons)
        .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      return Ok(await LessonsDtoAsync(order, cancellationToken));
    }

    [HttpPost("{id:guid}/schedules")]
    public async Task<ActionResult<OnlineOrderLessonsDTO>> AddSchedule(Guid id, [FromBody] SaveOnlineScheduleDTO request, CancellationToken cancellationToken)
    {
      var order = await OrderForLessonsAsync(id, cancellationToken);
      if (order == null) return NotFound();
      return await SaveScheduleAsync(order, null, request, cancellationToken);
    }

    /// <summary>Corrects a segment entered wrongly (a real change of time or teacher is a new segment from a date).</summary>
    [HttpPut("{id:guid}/schedules/{scheduleId:guid}")]
    public async Task<ActionResult<OnlineOrderLessonsDTO>> UpdateSchedule(Guid id, Guid scheduleId, [FromBody] SaveOnlineScheduleDTO request, CancellationToken cancellationToken)
    {
      var order = await OrderForLessonsAsync(id, cancellationToken);
      var segment = order?.Schedules.FirstOrDefault(x => x.Id == scheduleId);
      if (order == null || segment == null) return NotFound();
      request.ReplacesId = null;
      return await SaveScheduleAsync(order, segment, request, cancellationToken);
    }

    [HttpDelete("{id:guid}/schedules/{scheduleId:guid}")]
    public async Task<ActionResult<OnlineOrderLessonsDTO>> DeleteSchedule(Guid id, Guid scheduleId, CancellationToken cancellationToken)
    {
      var order = await OrderForLessonsAsync(id, cancellationToken);
      var segment = order?.Schedules.FirstOrDefault(x => x.Id == scheduleId);
      if (order == null || segment == null) return NotFound();
      var teachers = await TeacherNamesAsync(cancellationToken);
      _context.OnlineSchedules.Remove(segment);
      order.Schedules.Remove(segment);
      new ChangeLog(_context, User).Field(LogOrder, id.ToString(), null, "固定排课", ScheduleText(segment, teachers), "删除");
      order.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(await LessonsDtoAsync(order, cancellationToken));
    }

    [HttpPost("{id:guid}/lessons")]
    public async Task<ActionResult<OnlineOrderLessonsDTO>> AddLesson(Guid id, [FromBody] SaveOnlineLessonDTO request, CancellationToken cancellationToken)
    {
      var order = await OrderForLessonsAsync(id, cancellationToken);
      if (order == null) return NotFound();
      var kind = Clean(request.Kind) ?? "";
      if (!Plan.Kinds.Contains(kind)) return BadRequest("请选择要登记的类型。");
      if (order.Status == "已取消") return BadRequest("订单已取消，不能再登记上课。");
      var now = StudentNotifications.ChinaNow();
      var plan = Plan.Build(Plan.InputOf(order), now);
      DateTime? original = request.OriginalAt == null ? null : MoneyRights.ToMinute(request.OriginalAt.Value);
      DateTime? at = request.At == null ? null : MoneyRights.ToMinute(request.At.Value);
      var teachers = await _context.OnlineTeachers.AsNoTracking().ToDictionaryAsync(x => x.Id, cancellationToken);
      Plan.Lesson? target = null;
      if (kind is Plan.Leave or Plan.TeacherLeave or Plan.NoShow or Plan.Cover or Plan.Move)
      {
        if (original == null) return BadRequest("请选择是哪一节课。");
        target = plan.Lessons.FirstOrDefault(x => x.At == original && x.Active);
        if (target == null) return BadRequest($"{original:MM-dd HH:mm} 这个时间没有课，请从课表里选择。");
      }
      if (kind is Plan.Booked or Plan.MakeUp or Plan.Move && at == null) return BadRequest("请选择上课时间。");
      var teacherId = request.TeacherId is Guid chosen && chosen != Guid.Empty ? chosen : (Guid?)null;
      if (kind is Plan.Booked or Plan.MakeUp or Plan.Cover && teacherId == null) return BadRequest("请选择老师。");
      if (teacherId != null && !teachers.ContainsKey(teacherId.Value)) return BadRequest("请从老师列表里选择老师。");
      if (kind == Plan.TeacherLeave) teacherId = target!.TeacherId;
      var remedy = kind == Plan.TeacherLeave ? Clean(request.Remedy) : null;
      if (kind == Plan.TeacherLeave && !Plan.Remedies.Contains(remedy)) return BadRequest("老师请假请选择补课还是顺延。");
      Guid? makeUpFor = null;
      if (kind == Plan.MakeUp && request.MakeUpForId is Guid forId && forId != Guid.Empty)
      {
        if (!order.Lessons.Any(x => x.Id == forId && x.Kind is Plan.TeacherLeave or Plan.Leave)) return BadRequest("找不到要补的那节课。");
        makeUpFor = forId;
      }
      var minutes = request.Minutes is int m && m > 0 ? m : target?.Minutes ?? order.LessonMinutes;
      if (minutes is < 10 or > 180) return BadRequest("每节时长请填 10 到 180 分钟。");

      var warnings = new List<string>();
      if (Plan.IsStudentChange(kind) && target != null)
      {
        if (now > target.At.AddHours(-4))
          warnings.Add($"须知：请假或调课要至少提前 4 小时，这节课 {target.At:MM-dd HH:mm} 开始（太晚的一般按缺席扣课）。");
        var weekStart = target.At.Date.AddDays(1 - Plan.Weekday(target.At.Date));
        var sameWeek = order.Lessons.Where(x => Plan.IsStudentChange(x.Kind) && x.OriginalAt >= weekStart && x.OriginalAt < weekStart.AddDays(7)).ToList();
        if (sameWeek.Count > 0)
          warnings.Add($"须知：每周只能请假或调课 1 次，这周已经有 {string.Join("、", sameWeek.Select(x => $"{x.OriginalAt:MM-dd} {x.Kind}"))}。");
      }
      if (at != null)
      {
        if (order.StartDate != null && at.Value.Date < order.StartDate || (plan.EndsOn != null && at.Value.Date > plan.EndsOn))
          warnings.Add($"{at:MM-dd} 不在课程有效期内（{order.StartDate:yyyy-MM-dd} 至 {plan.EndsOn:yyyy-MM-dd}）。");
        if (order.Status is "暂停" or "保留" && order.PausedFrom != null && at.Value.Date >= order.PausedFrom)
          warnings.Add("课程正在暂停，恢复上课后再排更稳妥。");
        if (plan.Lessons.Any(x => x.Active && x != target && Overlaps(x.At, x.Minutes, at.Value, minutes)))
          warnings.Add($"这个学生 {at:MM-dd HH:mm} 已经有课了。");
        if ((kind is Plan.Booked or Plan.MakeUp) && makeUpFor == null && plan.Unscheduled <= 0)
          warnings.Add($"课时已经排满（共 {plan.Total} 节），再加会超出购买的课时。");
      }
      var busyTeacher = kind == Plan.Move ? teacherId ?? target?.TeacherId : kind is Plan.Booked or Plan.MakeUp or Plan.Cover ? teacherId : null;
      var busyAt = kind == Plan.Cover ? original : at;
      if (busyTeacher != null && busyAt != null)
      {
        var busy = await TeacherBusyAsync(busyTeacher.Value, busyAt.Value, minutes, order.Id, cancellationToken);
        if (busy != null) warnings.Add($"{teachers[busyTeacher.Value].Name} {busyAt:MM-dd HH:mm} 已经有 {busy} 的课。");
      }
      if (warnings.Count > 0 && !request.Confirm) return Conflict(new { code = "warnings", warnings });

      var userName = Limit(await CurrentUserNameAsync(await CurrentUserIdAsync()), 256);
      var row = new OnlineLesson
      {
        Id = Guid.NewGuid(), OnlineOrderId = order.Id, Kind = kind, OriginalAt = original, At = kind is Plan.Booked or Plan.MakeUp or Plan.Move ? at : null,
        TeacherId = teacherId, Minutes = kind is Plan.Booked or Plan.MakeUp or Plan.Move ? minutes : 0, Remedy = remedy, MakeUpForId = makeUpFor,
        Note = Limit(Clean(request.Note), 300), Warning = warnings.Count == 0 ? null : Limit(string.Join("；", warnings), 300),
        CreatedByName = userName, CreatedAt = DateTime.UtcNow,
      };
      _context.OnlineLessons.Add(row);
      order.Lessons.Add(row);
      new ChangeLog(_context, User) { Reason = row.Note }.Field(LogOrder, order.Id.ToString(), null, "上课登记", null, EventText(row, teachers.ToDictionary(x => x.Key, x => x.Value.Name)));
      order.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      if (kind is Plan.TeacherLeave or Plan.Cover)
        await NotifyTeacherChangeAsync(new[] { (order, row) }, teachers.ToDictionary(x => x.Key, x => x.Value.Name), cancellationToken);
      return Ok(await LessonsDtoAsync(order, cancellationToken));
    }

    /// <summary>Removes a lesson record entered by mistake.</summary>
    [HttpDelete("{id:guid}/lessons/{lessonId:guid}")]
    public async Task<ActionResult<OnlineOrderLessonsDTO>> DeleteLesson(Guid id, Guid lessonId, CancellationToken cancellationToken)
    {
      var order = await OrderForLessonsAsync(id, cancellationToken);
      var row = order?.Lessons.FirstOrDefault(x => x.Id == lessonId);
      if (order == null || row == null) return NotFound();
      if (order.Lessons.Any(x => x.MakeUpForId == lessonId)) return Conflict("这节已经安排了补课，请先撤销补课。");
      var teachers = await TeacherNamesAsync(cancellationToken);
      _context.OnlineLessons.Remove(row);
      order.Lessons.Remove(row);
      new ChangeLog(_context, User).Field(LogOrder, order.Id.ToString(), null, "上课登记", EventText(row, teachers), "撤销");
      order.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(await LessonsDtoAsync(order, cancellationToken));
    }

    /// <summary>已通知学生 on a 老师请假 or 代课 (from the order or the 每日课表).</summary>
    [HttpPost("lessons/{lessonId:guid}/notified")]
    public async Task<ActionResult<OnlineLessonEventDTO>> MarkNotified(Guid lessonId, [FromBody] LessonNotifiedDTO request, CancellationToken cancellationToken)
    {
      var row = await _context.OnlineLessons.FirstOrDefaultAsync(x => x.Id == lessonId, cancellationToken);
      if (row == null || !await (await VisibleAsync()).AnyAsync(x => x.Id == row.OnlineOrderId, cancellationToken)) return NotFound();
      if (request.Undo)
      {
        row.NotifiedAt = null;
        row.NotifiedByName = null;
      }
      else
      {
        row.NotifiedAt = DateTime.UtcNow;
        row.NotifiedByName = Limit(await CurrentUserNameAsync(await CurrentUserIdAsync()), 256);
      }
      new ChangeLog(_context, User).Field(LogLesson, row.Id.ToString(), null, "已通知学生", request.Undo ? "已通知" : null, request.Undo ? "撤销" : "已通知");
      await _context.SaveChangesAsync(cancellationToken);
      if (!request.Undo) _notifier.Resolve(Topics.OnlineTeacherLeave(row.Id), User);
      var teachers = await TeacherNamesAsync(cancellationToken);
      return Ok(EventDto(row, teachers, false));
    }

    // ================= 每日课表 =================

    /// <summary>
    /// Every lesson between two dates of the orders the employee can open, newest plan first applied. teacher matches teacher names by
    /// keyword (a teacher on leave), q a student, phone or order number, mine the employee's own students.
    /// </summary>
    [HttpGet("timetable")]
    public async Task<ActionResult<IList<OnlineLessonDTO>>> GetTimetable([FromQuery] DateTime? from, [FromQuery] DateTime? to, [FromQuery] Guid? teacherId,
      [FromQuery] string? teacher, [FromQuery] string? q, [FromQuery] bool mine, CancellationToken cancellationToken)
    {
      var now = StudentNotifications.ChinaNow();
      var start = (from ?? now).Date;
      var end = (to ?? start).Date;
      if (end < start) (start, end) = (end, start);
      if ((end - start).TotalDays >= MaxTimetableDays) end = start.AddDays(MaxTimetableDays - 1);
      var teachers = await _context.OnlineTeachers.AsNoTracking().ToDictionaryAsync(x => x.Id, x => x.Name, cancellationToken);
      HashSet<Guid>? teacherIds = null;
      if (teacherId != null) teacherIds = new() { teacherId.Value };
      else if (Clean(teacher) is string keyword)
        teacherIds = teachers.Where(x => x.Value.Contains(keyword, StringComparison.OrdinalIgnoreCase)).Select(x => x.Key).ToHashSet();
      if (teacherIds is { Count: 0 }) return Ok(new List<OnlineLessonDTO>());

      var rows = await TimetableAsync(await VisibleAsync(), start, end, teacherIds, now, cancellationToken);
      var userId = await CurrentUserIdAsync();
      var names = await EmployeeNamesAsync(rows.Select(x => x.Order).DistinctBy(x => x.Id));
      var search = Clean(q);
      var result = rows
        .Where(x => !mine || x.Order.ConsultantUserId == userId || x.Order.AssistantUserId == userId)
        .Where(x => search == null || Matches(x.Order, search))
        .Select(x => TimetableDto(x.Order, x.Lesson, x.Number, x.Left, x.Event, teachers, names))
        .OrderBy(x => x.At).ThenBy(x => x.StudentName).ToList();
      return Ok(result);
    }

    /// <summary>
    /// 老师请假 for many students at once (from the 每日课表): every chosen lesson gets a 老师请假 (补课 or 顺延) or a 代课 by another
    /// teacher; the students' 顾问 and 助理 hear about it, and each row waits for 已通知学生.
    /// </summary>
    [HttpPost("teacher-leave")]
    public async Task<ActionResult<IList<OnlineLessonDTO>>> TeacherLeave([FromBody] TeacherLeaveDTO request, CancellationToken cancellationToken)
    {
      var teachers = await _context.OnlineTeachers.AsNoTracking().ToDictionaryAsync(x => x.Id, cancellationToken);
      if (!teachers.ContainsKey(request.TeacherId)) return BadRequest("请选择请假的老师。");
      var remedy = Clean(request.Remedy);
      var cover = remedy == Plan.Cover;
      if (!cover && !Plan.Remedies.Contains(remedy)) return BadRequest("请选择补课、顺延或代课。");
      if (cover && (request.CoverTeacherId == null || !teachers.ContainsKey(request.CoverTeacherId.Value) || request.CoverTeacherId == request.TeacherId))
        return BadRequest("代课请选择另一位老师。");
      if (request.Lessons.Count == 0) return BadRequest("请勾选要登记的课。");
      if (request.Lessons.Count > 200) return BadRequest("一次最多登记 200 节课。");

      var orderIds = request.Lessons.Select(x => x.OrderId).Distinct().ToList();
      var orders = await (await VisibleAsync()).AsSplitQuery().Include(x => x.StudentProfile).Include(x => x.Schedules).Include(x => x.Lessons)
        .Where(x => orderIds.Contains(x.Id)).ToListAsync(cancellationToken);
      var now = StudentNotifications.ChinaNow();
      var userName = Limit(await CurrentUserNameAsync(await CurrentUserIdAsync()), 256);
      var names = teachers.ToDictionary(x => x.Key, x => x.Value.Name);
      var created = new List<(OnlineOrder Order, OnlineLesson Row)>();
      var skipped = new List<string>();
      foreach (var group in request.Lessons.GroupBy(x => x.OrderId))
      {
        var order = orders.FirstOrDefault(x => x.Id == group.Key);
        if (order == null) { skipped.Add("一张看不到的订单"); continue; }
        var plan = Plan.Build(Plan.InputOf(order), now);
        foreach (var item in group)
        {
          var at = MoneyRights.ToMinute(item.At);
          var lesson = plan.Lessons.FirstOrDefault(x => x.At == at && x.Active && x.TeacherId == request.TeacherId);
          if (lesson == null) { skipped.Add($"{StudentLabel(order)} {at:MM-dd HH:mm}"); continue; }
          var row = new OnlineLesson
          {
            Id = Guid.NewGuid(), OnlineOrderId = order.Id, Kind = cover ? Plan.Cover : Plan.TeacherLeave, OriginalAt = at,
            TeacherId = cover ? request.CoverTeacherId : request.TeacherId, Remedy = cover ? null : remedy,
            Note = Limit(Clean(request.Note), 300), CreatedByName = userName, CreatedAt = DateTime.UtcNow,
          };
          _context.OnlineLessons.Add(row);
          order.Lessons.Add(row);
          new ChangeLog(_context, User) { Reason = row.Note }.Field(LogOrder, order.Id.ToString(), null, "上课登记", null, EventText(row, names));
          created.Add((order, row));
        }
      }
      if (created.Count == 0) return BadRequest("勾选的课都找不到了（可能已经改过），请刷新课表再试。");
      await _context.SaveChangesAsync(cancellationToken);
      await NotifyTeacherChangeAsync(created, names, cancellationToken);
      var employeeNames = await EmployeeNamesAsync(created.Select(x => x.Order).DistinctBy(x => x.Id));
      var result = new List<OnlineLessonDTO>();
      foreach (var (order, row) in created)
      {
        var plan = Plan.Build(Plan.InputOf(order), now);
        var lesson = plan.Lessons.FirstOrDefault(x => x.EventId == row.Id) ?? new Plan.Lesson { At = row.OriginalAt!.Value, Status = row.Kind, EventId = row.Id };
        result.Add(TimetableDto(order, lesson, 0, plan.Left, row, names, employeeNames));
      }
      if (skipped.Count > 0) Response.Headers["X-Skipped"] = Uri.EscapeDataString(string.Join("、", skipped.Take(10)));
      return Ok(result);
    }

    // ================= 暂停 / 保留 =================

    [HttpPost("{id:guid}/pause")]
    public async Task<ActionResult<OnlineOrderDTO>> Pause(Guid id, [FromBody] PauseOnlineOrderDTO request, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).Include(x => x.Lessons).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      if (order.Status != "进行中") return BadRequest($"订单现在是{order.Status}，只有进行中的课程能暂停。");
      if (request.From == default || request.Until == default) return BadRequest("请选择暂停开始日期和预计恢复日期。");
      var from = request.From.Date;
      var until = request.Until.Date;
      if (until <= from) return BadRequest("预计恢复日期要晚于暂停开始日期。");
      var reason = Limit(Clean(request.Reason), 300);
      if (reason == null) return BadRequest("请写暂停原因。");
      var rules = new List<string>();
      if (order.PauseCount >= 1) rules.Add($"须知：每张订单只能暂停 1 次，这张已经暂停过 {order.PauseCount} 次。");
      if (until > from.AddMonths(6)) rules.Add("须知：暂停最长保留 6 个月。");
      if (rules.Count > 0)
      {
        if (!SeesAll()) return BadRequest(string.Join("", rules) + "如需例外，请找管理或老板登记。");
        if (!request.Confirm) return Conflict(new { code = "warnings", warnings = rules });
      }
      var kind = order.StartDate == null || from <= order.StartDate ? "保留" : "暂停";
      var log = new ChangeLog(_context, User) { Reason = reason };
      log.Field(LogOrder, id.ToString(), null, "订单状态", order.Status, kind);
      log.Field(LogOrder, id.ToString(), null, kind, null, $"{from:yyyy-MM-dd} 起，预计 {until:yyyy-MM-dd} 恢复" + (rules.Count > 0 ? "（例外）" : ""));
      order.Status = kind;
      order.PausedFrom = from;
      order.PausedUntil = until;
      order.PauseReason = reason;
      order.PauseCount++;
      order.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(await LoadDtoAsync(id, cancellationToken));
    }

    /// <summary>恢复上课: the expiry date (and a not yet started course's start date) move on by the paused days. Resuming on the
    /// pause's first day undoes a pause entered by mistake.</summary>
    [HttpPost("{id:guid}/resume")]
    public async Task<ActionResult<OnlineOrderDTO>> Resume(Guid id, [FromBody] ResumeOnlineOrderDTO request, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      if (order.Status is not ("暂停" or "保留") || order.PausedFrom == null) return BadRequest("这张订单没有在暂停。");
      var date = (request.Date == default ? StudentNotifications.ChinaNow() : request.Date).Date;
      var from = order.PausedFrom.Value.Date;
      if (date < from) return BadRequest($"恢复日期不能早于暂停开始日期 {from:yyyy-MM-dd}。");
      var log = new ChangeLog(_context, User);
      log.Field(LogOrder, id.ToString(), null, "订单状态", order.Status, "进行中");
      if (date == from)
      {
        log.Field(LogOrder, id.ToString(), null, order.Status, $"{from:yyyy-MM-dd} 起", "撤销");
        order.PauseCount = Math.Max(0, order.PauseCount - 1);
      }
      else
      {
        var days = (date - from).Days;
        var before = $"{ChangeLog.Date(order.StartDate) ?? "未定"} 至 {ChangeLog.Date(order.ExpiryDate) ?? "未定"}";
        var pauses = Plan.Pauses(order.PausesJson);
        pauses.Add(new Plan.PauseRecord { From = from, To = date.AddDays(-1), Days = days, Reason = order.PauseReason, Kind = order.Status });
        order.PausesJson = Plan.PausesJson(pauses);
        if (order.StartDate != null && order.StartDate >= from) order.StartDate = order.StartDate.Value.AddDays(days);
        if (order.ExpiryDate != null) order.ExpiryDate = order.ExpiryDate.Value.AddDays(days);
        log.Field(LogOrder, id.ToString(), null, "恢复上课", null, $"{date:yyyy-MM-dd} 恢复，暂停 {days} 天，有效期顺延 {days} 天");
        log.Field(LogOrder, id.ToString(), null, "开课与有效期", before, $"{ChangeLog.Date(order.StartDate) ?? "未定"} 至 {ChangeLog.Date(order.ExpiryDate) ?? "未定"}");
      }
      order.Status = "进行中";
      order.PausedFrom = null;
      order.PausedUntil = null;
      order.PauseReason = null;
      order.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(await LoadDtoAsync(id, cancellationToken));
    }

    /// <summary>
    /// The editor and quick status never enter 暂停/保留 (the pause button records the dates) and never leave them for 进行中 (恢复上课
    /// moves the expiry date); 已结束 or 已取消 close the pause where it is.
    /// </summary>
    private static string? PauseTransition(OnlineOrder order, string status)
    {
      var paused = order.Status is "暂停" or "保留";
      if (status == order.Status) return null;
      if (status is "暂停" or "保留") return "暂停或保留请用订单里的「暂停 / 保留」按钮，系统会记下日期，恢复时自动顺延有效期。";
      if (!paused) return null;
      if (status == "进行中") return "恢复上课请用「恢复上课」按钮，系统会按暂停天数顺延有效期。";
      if (order.PausedFrom != null)
      {
        var today = StudentNotifications.ChinaNow().Date;
        var pauses = Plan.Pauses(order.PausesJson);
        var to = today < order.PausedFrom.Value ? order.PausedFrom.Value : today;
        pauses.Add(new Plan.PauseRecord { From = order.PausedFrom.Value, To = to, Days = (to - order.PausedFrom.Value).Days + 1, Reason = order.PauseReason, Kind = order.Status });
        order.PausesJson = Plan.PausesJson(pauses);
      }
      order.PausedFrom = null;
      order.PausedUntil = null;
      order.PauseReason = null;
      return null;
    }

    // ================= helpers =================

    private async Task<OnlineOrder?> OrderForLessonsAsync(Guid id, CancellationToken cancellationToken) =>
      await (await VisibleAsync()).AsSplitQuery().Include(x => x.Schedules).Include(x => x.Lessons).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    private async Task<Dictionary<Guid, string>> TeacherNamesAsync(CancellationToken cancellationToken) =>
      await _context.OnlineTeachers.AsNoTracking().ToDictionaryAsync(x => x.Id, x => x.Name, cancellationToken);

    private async Task<ActionResult<OnlineOrderLessonsDTO>> SaveScheduleAsync(OnlineOrder order, OnlineSchedule? editing, SaveOnlineScheduleDTO request,
      CancellationToken cancellationToken)
    {
      if (order.Status == "已取消") return BadRequest("订单已取消，不能再排课。");
      var teacher = await _context.OnlineTeachers.AsNoTracking().FirstOrDefaultAsync(x => x.Id == request.TeacherId, cancellationToken);
      if (teacher == null) return BadRequest("请从老师列表里选择老师（没有就先添加）。");
      if (!teacher.Active && teacher.Id != editing?.TeacherId) return BadRequest($"{teacher.Name} 已停用，请选其他老师。");
      var weekdays = request.Weekdays.Where(x => x is >= 1 and <= 7).Distinct().OrderBy(x => x).ToList();
      if (weekdays.Count == 0) return BadRequest("请选择每周哪几天上课。");
      var time = Plan.ParseTime(request.StartTime);
      if (time == null) return BadRequest("请填写上课时间，例如 19:00。");
      var minutes = request.Minutes is int m && m > 0 ? m : order.LessonMinutes;
      if (minutes is < 10 or > 180) return BadRequest("每节时长请填 10 到 180 分钟。");
      if (request.From == default) return BadRequest("请选择从哪天开始。");
      var from = request.From.Date;
      var to = request.To?.Date;
      if (to != null && to < from) return BadRequest("结束日期不能早于开始日期。");

      OnlineSchedule? replaced = null;
      if (request.ReplacesId is Guid replacesId)
      {
        replaced = order.Schedules.FirstOrDefault(x => x.Id == replacesId);
        if (replaced == null) return BadRequest("找不到要换的那段排课。");
        if (replaced.To != null && replaced.To < from) return BadRequest($"那段排课 {replaced.To:yyyy-MM-dd} 已经结束了。");
        to ??= replaced.To;
      }

      var teachers = await TeacherNamesAsync(cancellationToken);
      var today = StudentNotifications.ChinaNow().Date;
      var warnings = new List<string>();
      if (order.CourseType == "自由预约") warnings.Add("这是自由预约课程，一般按单节「预约」登记；确定要排固定时间吗？");
      if (replaced != null && from > today && from < today.AddDays(8 - Plan.Weekday(today)))
        warnings.Add("温馨提示：换固定时间或老师一般在一周课程结束后，从下周一开始。");
      if (order.StartDate != null && from < order.StartDate) warnings.Add($"开始日期早于开课日期 {order.StartDate:yyyy-MM-dd}，之前的日期不会排课。");
      if (order.ExpiryDate != null && from > order.ExpiryDate) warnings.Add($"开始日期晚于有效期 {order.ExpiryDate:yyyy-MM-dd}。");
      var mine = order.Schedules.Where(x => x != editing && x != replaced && Plan.ParseTime(x.StartTime) == time
        && Plan.ParseWeekdays(x.Weekdays).Intersect(weekdays).Any() && x.From <= (to ?? DateTime.MaxValue) && (x.To == null || x.To >= from)).ToList();
      if (mine.Count > 0) warnings.Add("和这个学生已有的排课时间重复了。");
      var clash = await ScheduleClashAsync(teacher.Id, weekdays, time.Value, minutes, from, to, order.Id, cancellationToken);
      if (clash != null) warnings.Add($"{teacher.Name} {Plan.Describe(clash.Value.Days, clash.Value.Time)} 已经有 {clash.Value.Student} 的固定课。");
      if (warnings.Count > 0 && !request.Confirm) return Conflict(new { code = "warnings", warnings });

      var log = new ChangeLog(_context, User) { Reason = Clean(request.Note) };
      var userName = Limit(await CurrentUserNameAsync(await CurrentUserIdAsync()), 256);
      if (replaced != null)
      {
        var before = ScheduleText(replaced, teachers);
        if (from <= replaced.From)
        {
          _context.OnlineSchedules.Remove(replaced);
          order.Schedules.Remove(replaced);
        }
        else replaced.To = from.AddDays(-1);
        log.Field(LogOrder, order.Id.ToString(), null, "固定排课", before, replaced.To == null || from <= replaced.From ? "换掉" : $"到 {replaced.To:yyyy-MM-dd} 结束");
      }
      var segment = editing ?? new OnlineSchedule
      {
        Id = Guid.NewGuid(), OnlineOrderId = order.Id, TeacherId = teacher.Id, Weekdays = "", StartTime = "", CreatedByName = userName, CreatedAt = DateTime.UtcNow,
      };
      var old = editing == null ? null : ScheduleText(editing, teachers);
      segment.TeacherId = teacher.Id;
      segment.Weekdays = string.Join(",", weekdays);
      segment.StartTime = time.Value.ToString(@"hh\:mm");
      segment.Minutes = minutes;
      segment.From = from;
      segment.To = to;
      segment.Note = Limit(Clean(request.Note), 300);
      if (editing == null)
      {
        _context.OnlineSchedules.Add(segment);
        order.Schedules.Add(segment);
      }
      log.Field(LogOrder, order.Id.ToString(), null, "固定排课", old, ScheduleText(segment, teachers));
      order.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(await LessonsDtoAsync(order, cancellationToken));
    }

    /// <summary>Another student's fixed lesson with the teacher at an overlapping weekday and time in an overlapping date range.</summary>
    private async Task<(string Student, IReadOnlyList<int> Days, TimeSpan Time)?> ScheduleClashAsync(Guid teacherId, List<int> weekdays, TimeSpan time,
      int minutes, DateTime from, DateTime? to, Guid orderId, CancellationToken cancellationToken)
    {
      var others = await _context.OnlineSchedules.AsNoTracking().Include(x => x.OnlineOrder).ThenInclude(x => x!.StudentProfile)
        .Where(x => x.TeacherId == teacherId && x.OnlineOrderId != orderId && (x.To == null || x.To >= from)
          && (to == null || x.From <= to) && x.OnlineOrder!.Status != "已取消" && x.OnlineOrder.Status != "已结束")
        .ToListAsync(cancellationToken);
      foreach (var other in others)
      {
        var days = Plan.ParseWeekdays(other.Weekdays);
        var otherTime = Plan.ParseTime(other.StartTime);
        if (otherTime == null || !days.Intersect(weekdays).Any()) continue;
        var day = DateTime.Today;
        if (!Overlaps(day + otherTime.Value, other.Minutes, day + time, minutes)) continue;
        return (other.OnlineOrder == null ? "其他学生" : await OtherStudentAsync(other.OnlineOrder), days.Intersect(weekdays).ToList(), otherTime.Value);
      }
      return null;
    }

    /// <summary>The student who has a lesson with the teacher overlapping this time, from the plans of the teacher's other orders.</summary>
    private async Task<string?> TeacherBusyAsync(Guid teacherId, DateTime at, int minutes, Guid orderId, CancellationToken cancellationToken)
    {
      var rows = await TimetableAsync(_context.OnlineOrders.Where(x => x.Id != orderId), at.Date, at.Date, new HashSet<Guid> { teacherId },
        StudentNotifications.ChinaNow(), cancellationToken);
      var hit = rows.FirstOrDefault(x => x.Lesson.Active && x.Lesson.TeacherId == teacherId && Overlaps(x.Lesson.At, x.Lesson.Minutes, at, minutes));
      return hit == null ? null : await OtherStudentAsync(hit.Order);
    }

    /// <summary>Another order's student by name when the employee can open that order, else 其他学生.</summary>
    private async Task<string> OtherStudentAsync(OnlineOrder order)
    {
      if (SeesAll()) return StudentLabel(order);
      var userId = await CurrentUserIdAsync();
      var own = order.ConsultantUserId == userId || order.AssistantUserId == userId || (order.CommissionSplitsJson ?? "").Contains(userId ?? "\u0000");
      return own ? StudentLabel(order) : "其他学生";
    }

    private static bool Overlaps(DateTime a, int aMinutes, DateTime b, int bMinutes) =>
      a < b.AddMinutes(Math.Max(1, bMinutes)) && b < a.AddMinutes(Math.Max(1, aMinutes));

    private sealed record TimetableRow(OnlineOrder Order, Plan.Lesson Lesson, int Number, int Left, OnlineLesson? Event);

    private async Task<List<TimetableRow>> TimetableAsync(IQueryable<OnlineOrder> query, DateTime start, DateTime end, HashSet<Guid>? teacherIds,
      DateTime now, CancellationToken cancellationToken)
    {
      var endExclusive = end.AddDays(1);
      var earliest = start.AddDays(-200);
      if (teacherIds != null)
      {
        var ids = teacherIds.ToList();
        query = query.Where(x => x.Schedules.Any(s => ids.Contains(s.TeacherId)) || x.Lessons.Any(l => l.TeacherId != null && ids.Contains(l.TeacherId.Value)));
      }
      var orders = await query.AsNoTracking().AsSplitQuery().Include(x => x.StudentProfile).Include(x => x.Schedules).Include(x => x.Lessons)
        .Where(x => x.Lessons.Any(l => (l.At >= start && l.At < endExclusive) || (l.OriginalAt >= start && l.OriginalAt < endExclusive))
          || (x.Schedules.Any() && x.StartDate != null && x.StartDate <= end && (x.ExpiryDate == null || x.ExpiryDate >= earliest)))
        .ToListAsync(cancellationToken);
      var rows = new List<TimetableRow>();
      foreach (var order in orders)
      {
        var plan = Plan.Build(Plan.InputOf(order), now);
        var number = 0;
        foreach (var lesson in plan.Lessons)
        {
          if (lesson.Counted && !lesson.OverTotal) number++;
          if (lesson.At < start || lesson.At >= endExclusive) continue;
          if (teacherIds != null && !(lesson.TeacherId is Guid t && teacherIds.Contains(t)) && !(lesson.OriginalTeacherId is Guid o && teacherIds.Contains(o))) continue;
          var row = lesson.EventId == null ? null : order.Lessons.FirstOrDefault(x => x.Id == lesson.EventId);
          rows.Add(new TimetableRow(order, lesson, lesson.Counted && !lesson.OverTotal ? number : 0, plan.Left, row));
        }
      }
      return rows;
    }

    private static bool Matches(OnlineOrder order, string search) =>
      order.OrderNumber.Contains(search, StringComparison.OrdinalIgnoreCase)
      || order.PackageName.Contains(search, StringComparison.OrdinalIgnoreCase)
      || (order.StudentProfile != null && (StudentProfilesController.DisplayName(order.StudentProfile).Contains(search, StringComparison.OrdinalIgnoreCase)
        || (order.StudentProfile.Phone ?? "").Contains(search) || (order.StudentProfile.WeChat ?? "").Contains(search, StringComparison.OrdinalIgnoreCase)));

    private static OnlineLessonDTO TimetableDto(OnlineOrder order, Plan.Lesson lesson, int number, int left, OnlineLesson? row,
      IReadOnlyDictionary<Guid, string> teachers, IReadOnlyDictionary<string, string> employees)
    {
      var dto = LessonDto(lesson, number, row, teachers);
      dto.OrderId = order.Id;
      dto.OrderNumber = order.OrderNumber;
      dto.StudentName = order.StudentProfile == null ? null : StudentProfilesController.DisplayName(order.StudentProfile);
      dto.StudentPhone = order.StudentProfile?.Phone;
      dto.StudentWeChat = order.StudentProfile?.WeChat;
      dto.Partner = order.Partner;
      dto.PackageName = order.PackageName;
      dto.ConsultantName = order.ConsultantUserId == null ? null : employees.GetValueOrDefault(order.ConsultantUserId);
      dto.AssistantName = order.AssistantUserId == null ? null : employees.GetValueOrDefault(order.AssistantUserId);
      dto.LessonsLeft = left;
      return dto;
    }

    private static OnlineLessonDTO LessonDto(Plan.Lesson lesson, int number, OnlineLesson? row, IReadOnlyDictionary<Guid, string> teachers) => new()
    {
      At = lesson.At, Minutes = lesson.Minutes, TeacherId = lesson.TeacherId,
      TeacherName = lesson.TeacherId == null ? null : teachers.GetValueOrDefault(lesson.TeacherId.Value),
      OriginalTeacherName = lesson.OriginalTeacherId == null ? null : teachers.GetValueOrDefault(lesson.OriginalTeacherId.Value),
      Status = lesson.Status, Counted = lesson.Counted && !lesson.OverTotal, Planned = lesson.Planned, ScheduleId = lesson.ScheduleId,
      EventId = lesson.EventId, MovedFrom = lesson.MovedFrom, MovedTo = lesson.MovedTo, Deferred = lesson.Deferred, OverTotal = lesson.OverTotal,
      Note = row?.Note, Remedy = row?.Remedy, NotifiedAt = row?.NotifiedAt == null ? null : DateTime.SpecifyKind(row.NotifiedAt.Value, DateTimeKind.Utc),
      NotifiedByName = row?.NotifiedByName, Number = number,
    };

    private async Task<OnlineOrderLessonsDTO> LessonsDtoAsync(OnlineOrder order, CancellationToken cancellationToken)
    {
      var teachers = await TeacherNamesAsync(cancellationToken);
      var plan = Plan.Build(Plan.InputOf(order), StudentNotifications.ChinaNow());
      var madeUp = order.Lessons.Where(x => x.MakeUpForId != null).Select(x => x.MakeUpForId!.Value).ToHashSet();
      var number = 0;
      var lessons = new List<OnlineLessonDTO>();
      foreach (var lesson in plan.Lessons)
      {
        if (lesson.Counted && !lesson.OverTotal) number++;
        lessons.Add(LessonDto(lesson, lesson.Counted && !lesson.OverTotal ? number : 0,
          lesson.EventId == null ? null : order.Lessons.FirstOrDefault(x => x.Id == lesson.EventId), teachers));
      }
      return new OnlineOrderLessonsDTO
      {
        Summary = Summary(order, plan, teachers),
        Schedules = order.Schedules.OrderBy(x => x.From).Select(x => ScheduleDto(x, teachers)).ToList(),
        Lessons = lessons,
        Events = order.Lessons.OrderByDescending(x => x.CreatedAt).Select(x => EventDto(x, teachers, madeUp.Contains(x.Id))).ToList(),
      };
    }

    private static OnlineLessonSummaryDTO Summary(OnlineOrder order, Plan.Result plan, IReadOnlyDictionary<Guid, string> teachers)
    {
      var today = StudentNotifications.ChinaNow().Date;
      var current = order.Schedules.Where(x => x.From <= today && (x.To == null || x.To >= today)).OrderBy(x => x.StartTime).ToList();
      if (current.Count == 0)
      {
        var nextFrom = order.Schedules.Where(x => x.From > today).Select(x => (DateTime?)x.From).Min();
        if (nextFrom != null) current = order.Schedules.Where(x => x.From == nextFrom).OrderBy(x => x.StartTime).ToList();
      }
      var weekStart = today.AddDays(1 - Plan.Weekday(today));
      return new OnlineLessonSummaryDTO
      {
        Total = plan.Total, Taken = plan.Taken, Upcoming = plan.Upcoming, Unscheduled = plan.Unscheduled, Left = plan.Left, Expired = plan.Expired,
        NextAt = plan.Next?.At, NextTeacherName = plan.Next?.TeacherId == null ? null : teachers.GetValueOrDefault(plan.Next.TeacherId.Value),
        LastAt = plan.Last?.At,
        PlanLines = current.Select(x => ScheduleText(x, teachers) + (x.From > today ? $"（{x.From:M月d日}起）" : "")).ToList(),
        TeacherNames = current.Select(x => teachers.GetValueOrDefault(x.TeacherId) ?? "").Where(x => x.Length > 0).Distinct().ToList(),
        Deferred = plan.Deferred, OpenMakeUps = plan.OpenMakeUps.Count,
        Unnotified = order.Lessons.Count(x => x.Kind is Plan.TeacherLeave or Plan.Cover && x.NotifiedAt == null && (x.OriginalAt ?? x.At) >= today),
        StudentChangesThisWeek = order.Lessons.Count(x => Plan.IsStudentChange(x.Kind) && x.OriginalAt >= weekStart && x.OriginalAt < weekStart.AddDays(7)),
        EndsOn = plan.EndsOn,
        FinishOn = plan.FinishOn,
      };
    }

    private static OnlineScheduleDTO ScheduleDto(OnlineSchedule x, IReadOnlyDictionary<Guid, string> teachers)
    {
      var today = StudentNotifications.ChinaNow().Date;
      return new OnlineScheduleDTO
      {
        Id = x.Id, TeacherId = x.TeacherId, TeacherName = teachers.GetValueOrDefault(x.TeacherId), Weekdays = Plan.ParseWeekdays(x.Weekdays),
        StartTime = x.StartTime, Minutes = x.Minutes, From = x.From, To = x.To, Note = x.Note, CreatedByName = x.CreatedByName,
        CreatedAt = DateTime.SpecifyKind(x.CreatedAt, DateTimeKind.Utc),
        State = x.To != null && x.To < today ? "past" : x.From > today ? "future" : "current",
        Text = ScheduleText(x, teachers),
      };
    }

    private static OnlineLessonEventDTO EventDto(OnlineLesson x, IReadOnlyDictionary<Guid, string> teachers, bool madeUp) => new()
    {
      Id = x.Id, Kind = x.Kind, OriginalAt = x.OriginalAt, At = x.At, TeacherId = x.TeacherId,
      TeacherName = x.TeacherId == null ? null : teachers.GetValueOrDefault(x.TeacherId.Value), Minutes = x.Minutes, Note = x.Note,
      Warning = x.Warning, Remedy = x.Remedy, MakeUpForId = x.MakeUpForId, MadeUp = madeUp,
      NotifiedAt = x.NotifiedAt == null ? null : DateTime.SpecifyKind(x.NotifiedAt.Value, DateTimeKind.Utc), NotifiedByName = x.NotifiedByName,
      CreatedByName = x.CreatedByName, CreatedAt = DateTime.SpecifyKind(x.CreatedAt, DateTimeKind.Utc),
    };

    private static string ScheduleText(OnlineSchedule x, IReadOnlyDictionary<Guid, string> teachers) =>
      $"{Plan.Describe(Plan.ParseWeekdays(x.Weekdays), Plan.ParseTime(x.StartTime) ?? TimeSpan.Zero)} · {teachers.GetValueOrDefault(x.TeacherId) ?? "老师"} · {x.Minutes} 分钟"
      + $" · {x.From:yyyy-MM-dd} 起" + (x.To == null ? "" : $" 至 {x.To:yyyy-MM-dd}");

    private static string EventText(OnlineLesson x, IReadOnlyDictionary<Guid, string> teachers)
    {
      var teacher = x.TeacherId == null ? null : teachers.GetValueOrDefault(x.TeacherId.Value);
      return x.Kind switch
      {
        Plan.Booked or Plan.MakeUp => $"{x.Kind} {x.At:yyyy-MM-dd HH:mm}" + (teacher == null ? "" : $" · {teacher}"),
        Plan.Move => $"调课 {x.OriginalAt:MM-dd HH:mm} → {x.At:MM-dd HH:mm}" + (teacher == null ? "" : $" · {teacher}"),
        Plan.Cover => $"代课 {x.OriginalAt:yyyy-MM-dd HH:mm} · {teacher}",
        Plan.TeacherLeave => $"老师请假 {x.OriginalAt:yyyy-MM-dd HH:mm} · {teacher} · {x.Remedy}",
        _ => $"{x.Kind} {x.OriginalAt:yyyy-MM-dd HH:mm}",
      };
    }

    private static string StudentLabel(OnlineOrder order) =>
      order.StudentProfile == null ? order.OrderNumber : StudentProfilesController.DisplayName(order.StudentProfile);

    /// <summary>One name per teacher: trimmed, inner spaces collapsed.</summary>
    private static string? TeacherName(string? value)
    {
      var name = string.Join(" ", (value ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries));
      return name.Length == 0 ? null : Limit(name, 100);
    }

    /// <summary>The 顾问 and 助理 of each affected student hear about a 老师请假 or 代课 entered by somebody else, one message each.</summary>
    private async Task NotifyTeacherChangeAsync(IEnumerable<(OnlineOrder Order, OnlineLesson Row)> changes, IReadOnlyDictionary<Guid, string> teachers,
      CancellationToken cancellationToken)
    {
      var list = changes.ToList();
      var userId = await CurrentUserIdAsync();
      foreach (var order in list.Select(x => x.Order).DistinctBy(x => x.Id).Where(x => x.StudentProfile == null))
        order.StudentProfile = await _context.StudentProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.Id == order.StudentProfileId, cancellationToken);
      var byUser = new Dictionary<string, List<(OnlineOrder Order, OnlineLesson Row)>>();
      foreach (var change in list)
      {
        foreach (var user in new[] { change.Order.ConsultantUserId, change.Order.AssistantUserId })
        {
          if (user == null || user == userId) continue;
          if (!byUser.TryGetValue(user, out var rows)) byUser[user] = rows = new();
          rows.Add(change);
        }
      }
      foreach (var (user, rows) in byUser)
      {
        var first = rows[0].Row;
        var teacher = first.Kind == Plan.Cover ? "老师代课" : $"{(first.TeacherId == null ? "老师" : teachers.GetValueOrDefault(first.TeacherId.Value))} 请假";
        var lines = rows.Take(8).Select(x => $"{StudentLabel(x.Order)} {x.Row.OriginalAt:MM-dd HH:mm}");
        _notifier.Send(Recipients.Users(user), new Notice(NoticeCategory.Order, "online-teacher-leave",
          $"{teacher}：你有 {rows.Select(x => x.Order.Id).Distinct().Count()} 位学生的课要通知",
          string.Join("、", lines) + (rows.Count > 8 ? $" 等 {rows.Count} 节" : "") + (first.Remedy == null ? "" : $" · {first.Remedy}"),
          $"/admin/online-orders?view=timetable&date={first.OriginalAt:yyyy-MM-dd}", Topics.OnlineTeacherLeave(first.Id)), User);
      }
    }
  }
}

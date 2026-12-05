import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Observable } from 'rxjs';
import {
  LESSON_REMEDIES,
  OnlineLessonDTO,
  OnlineLessonEventDTO,
  OnlineOrderLessonsDTO,
  OnlineScheduleDTO,
  WEEKDAY_NAMES,
} from '../../../interfaces/online-course.dto';
import { OnlineOrderDTO } from '../../../interfaces/student-order.dto';
import { OnlineCourseService } from '../../../services/online-course.service';
import { AdminAskService } from '../../components/admin-ask.service';
import { dayString, lessonWhen } from './online-order-follow-ups';
import { OnlineTeacherStore, TeacherPickerComponent } from './teacher-picker.component';

type LessonAction = '请假' | '调课' | '缺席' | '代课' | '老师请假' | '预约' | '补课';

interface ScheduleForm {
  editingId: string | null;
  replacesId: string | null;
  teacherId: string | null;
  weekdays: number[];
  startTime: string;
  minutes: number;
  from: string;
  to: string;
  note: string;
}

/**
 * 排课与上课 of one online order (2026-12-05): its fixed times (换时间或换老师 from a date keeps the old segment as history), the
 * lessons it gives with 已上 / 剩余, one-tap 请假 / 调课 / 缺席 / 代课 / 老师请假 per lesson, 预约 and 补课, the 须知 warnings, and
 * 暂停 / 保留 with 恢复上课.
 */
@Component({
  selector: 'app-online-order-lessons',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, TeacherPickerComponent],
  templateUrl: './online-order-lessons.component.html',
  styleUrls: ['../admin-finance.css', './online-order-lessons.component.css'],
})
export class OnlineOrderLessonsComponent implements OnChanges {
  private readonly api = inject(OnlineCourseService);
  private readonly ask = inject(AdminAskService);
  private readonly host = inject(ElementRef<HTMLElement>);

  /** A panel opens above the lesson list, so a click on a lower row scrolls it into view. */
  private reveal(): void {
    setTimeout(() => (this.host.nativeElement as HTMLElement).querySelector('.panel')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }
  readonly teachers = inject(OnlineTeacherStore);

  @Input({ required: true }) order!: OnlineOrderDTO;
  /** Also lets 管理 and the owner record a pause beyond the 须知 limits. */
  @Input() seesAll = false;
  /** The order changed on the server (counts, status, expiry): the page reloads it. */
  @Output() changed = new EventEmitter<OnlineOrderDTO | null>();

  readonly weekdayNames = WEEKDAY_NAMES;
  readonly remedies = LESSON_REMEDIES;
  readonly when = (at?: string | null) => lessonWhen(at, dayString(new Date()));
  data: OnlineOrderLessonsDTO | null = null;
  loading = false;
  error = '';
  busy = false;
  tab: 'next' | 'past' | 'log' = 'next';
  showPastSchedules = false;

  scheduleForm: ScheduleForm | null = null;
  action: { kind: LessonAction; lesson: OnlineLessonDTO | null; date: string; time: string; teacherId: string | null; minutes: number; note: string; remedy: string; makeUpForId: string } | null = null;
  pauseForm: { from: string; until: string; reason: string } | null = null;
  resumeDate = dayString(new Date());

  ngOnChanges(changes: SimpleChanges): void {
    const previous = changes['order']?.previousValue as OnlineOrderDTO | undefined;
    if (!previous || previous.id !== this.order.id || previous.lastUpdated !== this.order.lastUpdated) this.load();
    if (!previous || previous.id !== this.order.id) {
      this.scheduleForm = null;
      this.action = null;
      this.pauseForm = null;
      this.tab = 'next';
    }
  }

  get summary() {
    return this.data?.summary ?? this.order.lessonSummary ?? null;
  }

  get progressWidth(): number {
    const summary = this.summary;
    return summary && summary.total > 0 ? Math.min(100, Math.round((summary.taken / summary.total) * 100)) : 0;
  }

  get freeBooking(): boolean {
    return this.order.courseType === '自由预约';
  }

  get paused(): boolean {
    return this.order.status === '暂停' || this.order.status === '保留';
  }

  get open(): boolean {
    return this.order.status !== '已取消';
  }

  get liveSchedules(): OnlineScheduleDTO[] {
    return (this.data?.schedules ?? this.order.schedules).filter((item) => item.state !== 'past');
  }

  get pastSchedules(): OnlineScheduleDTO[] {
    return (this.data?.schedules ?? this.order.schedules).filter((item) => item.state === 'past').reverse();
  }

  private get nowText(): string {
    const now = new Date();
    return `${dayString(now)}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  /** The next lessons (cancelled ones included, so a leave shows where it was). */
  get upcoming(): OnlineLessonDTO[] {
    const now = this.nowText;
    return (this.data?.lessons ?? []).filter((lesson) => lesson.at.slice(0, 16) > now && lesson.status !== '已调走').slice(0, 12);
  }

  get past(): OnlineLessonDTO[] {
    const now = this.nowText;
    return (this.data?.lessons ?? []).filter((lesson) => lesson.at.slice(0, 16) <= now && lesson.status !== '已调走').reverse().slice(0, 20);
  }

  get openMakeUps(): OnlineLessonEventDTO[] {
    return (this.data?.events ?? []).filter((event) => (event.kind === '老师请假' && event.remedy === '补课' && !event.madeUp));
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.api.lessons(this.order.id).subscribe({
      next: (data) => {
        this.data = data;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = '排课读取失败，请稍后刷新。';
      },
    });
  }

  event(lesson: OnlineLessonDTO): OnlineLessonEventDTO | undefined {
    return lesson.eventId ? this.data?.events.find((item) => item.id === lesson.eventId) : undefined;
  }

  statusTone(status: string): string {
    switch (status) {
      case '请假': case '老师请假': return 'off';
      case '缺席': return 'bad';
      case '调课': case '代课': case '补课': return 'warn';
      case '预约': return 'info';
      default: return 'ok';
    }
  }

  active(lesson: OnlineLessonDTO): boolean {
    return !['请假', '老师请假', '已调走'].includes(lesson.status);
  }

  // ----- fixed times -----

  addSchedule(): void {
    this.action = null;
    const current = this.liveSchedules[0];
    this.scheduleForm = {
      editingId: null, replacesId: null, teacherId: current?.teacherId ?? null, weekdays: [], startTime: current?.startTime ?? '19:00',
      // The first fixed time starts with the course, so lessons already taken are counted (imported orders, 2026-12-05);
      // a further one starts today or at a later start date.
      minutes: this.order.lessonMinutes, from: this.order.startDate?.slice(0, 10)
        && (!(this.data?.schedules ?? this.order.schedules).length || this.order.startDate.slice(0, 10) > dayString(new Date()))
        ? this.order.startDate.slice(0, 10) : dayString(new Date()), to: '', note: '',
    };
  }

  /** 换时间或换老师: a new segment from a date (next Monday by default, as the 温馨提示 says), the old one ends the day before. */
  changeSchedule(item: OnlineScheduleDTO): void {
    this.action = null;
    const today = new Date();
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + ((8 - (today.getDay() || 7)) % 7 || 7));
    const from = item.from.slice(0, 10) > dayString(monday) ? item.from.slice(0, 10) : dayString(monday);
    this.scheduleForm = {
      editingId: null, replacesId: item.id, teacherId: item.teacherId, weekdays: [...item.weekdays], startTime: item.startTime,
      minutes: item.minutes, from, to: item.to?.slice(0, 10) ?? '', note: '',
    };
  }

  editSchedule(item: OnlineScheduleDTO): void {
    this.action = null;
    this.scheduleForm = {
      editingId: item.id, replacesId: null, teacherId: item.teacherId, weekdays: [...item.weekdays], startTime: item.startTime,
      minutes: item.minutes, from: item.from.slice(0, 10), to: item.to?.slice(0, 10) ?? '', note: item.note ?? '',
    };
  }

  toggleDay(day: number): void {
    if (!this.scheduleForm) return;
    const days = this.scheduleForm.weekdays;
    this.scheduleForm.weekdays = days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort();
  }

  saveSchedule(confirm = false): void {
    const form = this.scheduleForm;
    if (!form || this.busy) return;
    if (!form.teacherId) { this.error = '请选择老师（没有就输入名字添加）。'; return; }
    if (!form.weekdays.length) { this.error = '请选择每周哪几天上课。'; return; }
    const request = {
      teacherId: form.teacherId, weekdays: form.weekdays, startTime: form.startTime, minutes: Number(form.minutes) || undefined,
      from: form.from, to: form.to || undefined, note: form.note.trim() || undefined, replacesId: form.replacesId ?? undefined, confirm,
    };
    this.run(
      form.editingId ? this.api.updateSchedule(this.order.id, form.editingId, request) : this.api.addSchedule(this.order.id, request),
      () => this.saveSchedule(true),
      () => (this.scheduleForm = null),
    );
  }

  async deleteSchedule(item: OnlineScheduleDTO): Promise<void> {
    const ok = await this.ask.confirm({
      title: '删除这段固定时间？', message: item.text, lines: ['只在录错时删除；真正换时间或换老师请用「换时间/老师」，旧的会留作记录。'],
      okText: '删除', danger: true,
    });
    if (ok) this.run(this.api.deleteSchedule(this.order.id, item.id));
  }

  // ----- lessons -----

  startAction(kind: LessonAction, lesson: OnlineLessonDTO | null): void {
    this.scheduleForm = null;
    const base = lesson?.at ?? `${dayString(new Date())}T${this.liveSchedules[0]?.startTime ?? '19:00'}`;
    this.action = {
      kind, lesson, date: base.slice(0, 10), time: base.slice(11, 16), teacherId: kind === '代课' ? null : lesson?.teacherId ?? this.liveSchedules[0]?.teacherId ?? null,
      minutes: lesson?.minutes || this.order.lessonMinutes, note: '', remedy: '顺延', makeUpForId: this.openMakeUps[0]?.id ?? '',
    };
    this.reveal();
  }

  actionHint(kind: LessonAction): string {
    switch (kind) {
      case '请假': return '学生请假：这节不扣课。须知：至少提前 4 小时，每周只能请假或调课 1 次。';
      case '调课': return '学生调课：把这节换到新的时间。须知：至少提前 4 小时，每周只能请假或调课 1 次。';
      case '缺席': return '迟到超过 15 分钟或没来上课：按须知算已上，扣 1 节。';
      case '代课': return '这节换另一位老师上，时间不变。';
      case '老师请假': return '老师或机构取消：这节不扣课。选补课就要再约一节；选顺延，固定课最后会多排一节。';
      case '补课': return '给学生补一节课（老师请假后补上的课）。';
      default: return '自由预约的课，按单节登记。';
    }
  }

  saveAction(confirm = false): void {
    const action = this.action;
    if (!action || this.busy) return;
    const at = `${action.date}T${action.time}`;
    const needsTime = ['调课', '预约', '补课'].includes(action.kind);
    if (needsTime && (!action.date || !action.time)) { this.error = '请选择日期和时间。'; return; }
    if (['代课', '预约', '补课'].includes(action.kind) && !action.teacherId) { this.error = '请选择老师。'; return; }
    this.run(this.api.addLesson(this.order.id, {
      kind: action.kind,
      originalAt: action.lesson?.at.slice(0, 16),
      at: needsTime ? at : undefined,
      teacherId: action.teacherId ?? undefined,
      minutes: needsTime ? Number(action.minutes) || undefined : undefined,
      note: action.note.trim() || undefined,
      remedy: action.kind === '老师请假' ? action.remedy : undefined,
      makeUpForId: action.kind === '补课' && action.makeUpForId ? action.makeUpForId : undefined,
      confirm,
    }), () => this.saveAction(true), () => (this.action = null));
  }

  async undo(event: OnlineLessonEventDTO): Promise<void> {
    const ok = await this.ask.confirm({ title: `撤销这条${event.kind}？`, message: '只在登记错时撤销，修改记录会留下。', okText: '撤销', danger: true });
    if (ok) this.run(this.api.deleteLesson(this.order.id, event.id));
  }

  notified(event: OnlineLessonEventDTO): void {
    this.busy = true;
    this.api.markNotified(event.id, !!event.notifiedAt).subscribe({
      next: () => { this.busy = false; this.load(); this.changed.emit(null); },
      error: () => { this.busy = false; this.error = '操作失败，请稍后重试。'; },
    });
  }

  // ----- 暂停 / 保留 -----

  startPause(): void {
    const today = new Date();
    const until = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
    this.pauseForm = { from: dayString(today), until: dayString(until), reason: '' };
    this.reveal();
  }

  savePause(confirm = false): void {
    const form = this.pauseForm;
    if (!form || this.busy) return;
    if (!form.reason.trim()) { this.error = '请写暂停原因。'; return; }
    this.busy = true;
    this.error = '';
    this.api.pause(this.order.id, { from: form.from, until: form.until, reason: form.reason.trim(), confirm }).subscribe({
      next: (order) => { this.busy = false; this.pauseForm = null; this.changed.emit(order); },
      error: (error) => this.fail(error, () => this.savePause(true)),
    });
  }

  async resume(undo = false): Promise<void> {
    const date = undo ? this.order.pausedFrom!.slice(0, 10) : this.resumeDate;
    const ok = await this.ask.confirm(undo
      ? { title: '撤销这次暂停？', message: '只在暂停登记错时撤销，有效期不变，也不算用掉暂停次数。', okText: '撤销暂停', danger: true }
      : { title: `从 ${date} 恢复上课？`, message: '有效期会按暂停的天数自动顺延，固定时间照旧；要换时间或老师，恢复后点「换时间/老师」。', okText: '恢复上课' });
    if (!ok) return;
    this.busy = true;
    this.api.resume(this.order.id, date).subscribe({
      next: (order) => { this.busy = false; this.changed.emit(order); },
      error: (error) => this.fail(error),
    });
  }

  // ----- helpers -----

  private run(request: Observable<OnlineOrderLessonsDTO>, retryConfirmed?: () => void, done?: () => void): void {
    this.busy = true;
    this.error = '';
    request.subscribe({
      next: (data) => {
        this.busy = false;
        this.data = data;
        done?.();
        this.changed.emit(null);
      },
      error: (error) => this.fail(error, retryConfirmed),
    });
  }

  /** 409 warnings (须知 rules, clashes) are read and confirmed; the confirmed request keeps them on the record. */
  private async fail(error: { status?: number; error?: unknown }, retryConfirmed?: () => void): Promise<void> {
    this.busy = false;
    const body = error?.error as { code?: string; warnings?: string[] } | string | undefined;
    if (error?.status === 409 && typeof body === 'object' && body?.code === 'warnings' && retryConfirmed) {
      const ok = await this.ask.confirm({ title: '请先核对', lines: body.warnings ?? [], message: '确认没问题仍要登记吗？提示会记在这条记录上。', okText: '仍要登记' });
      if (ok) retryConfirmed();
      return;
    }
    this.error = typeof body === 'string' ? body : '操作失败，请稍后重试。';
  }
}

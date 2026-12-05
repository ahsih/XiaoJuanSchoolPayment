import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Subject, debounceTime } from 'rxjs';
import { OnlineLessonDTO } from '../../../interfaces/online-course.dto';
import { OnlineCourseService } from '../../../services/online-course.service';
import { AdminAskService } from '../../components/admin-ask.service';
import { dayString } from './online-order-follow-ups';
import { OnlineTeacherStore, TeacherPickerComponent } from './teacher-picker.component';

interface DayGroup {
  day: string;
  label: string;
  rows: OnlineLessonDTO[];
}

/**
 * 每日课表 (user request 2026-12-05): every lesson of a day or a week, searchable by teacher and student. A teacher on leave is one
 * search away: tick that teacher's lessons, choose 顺延, 补课 or 代课, and the list shows whom to tell (phone, WeChat, 顾问) with an
 * 已通知 mark per student.
 */
@Component({
  selector: 'app-online-timetable',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, TeacherPickerComponent],
  templateUrl: './online-timetable.component.html',
  styleUrls: ['../admin-finance.css', './online-timetable.component.css'],
})
export class OnlineTimetableComponent implements OnInit {
  private readonly api = inject(OnlineCourseService);
  private readonly ask = inject(AdminAskService);
  readonly teachers = inject(OnlineTeacherStore);

  @Input() set date(value: string | null | undefined) {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) this.day = value;
  }
  @Input() set teacher(value: string | null | undefined) {
    if (value) this.teacherId = value;
  }
  @Output() openOrder = new EventEmitter<{ orderId: string; part?: string }>();

  day = dayString(new Date());
  range: 'day' | 'week' = 'day';
  teacherId: string | null = null;
  q = '';
  mine = false;
  rows: OnlineLessonDTO[] = [];
  loading = false;
  error = '';
  busy = false;
  private readonly search$ = new Subject<void>();

  /** 老师请假 for the shown lessons of the chosen teacher. */
  leave: { picked: Set<string>; remedy: string; coverTeacherId: string | null; note: string } | null = null;
  /** The lessons just marked, to work through whom to tell. */
  notifyList: OnlineLessonDTO[] = [];

  ngOnInit(): void {
    this.search$.pipe(debounceTime(250)).subscribe(() => this.load());
    this.load();
  }

  get from(): string {
    if (this.range === 'day') return this.day;
    const date = this.parse(this.day);
    const weekday = date.getDay() || 7;
    return dayString(new Date(date.getFullYear(), date.getMonth(), date.getDate() - weekday + 1));
  }

  get to(): string {
    if (this.range === 'day') return this.day;
    const date = this.parse(this.from);
    return dayString(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 6));
  }

  get groups(): DayGroup[] {
    const groups: DayGroup[] = [];
    for (const row of this.rows) {
      const day = row.at.slice(0, 10);
      let group = groups.find((item) => item.day === day);
      if (!group) groups.push((group = { day, label: this.dayLabel(day), rows: [] }));
      group.rows.push(row);
    }
    return groups;
  }

  get activeRows(): OnlineLessonDTO[] {
    return this.rows.filter((row) => this.active(row));
  }

  get studentCount(): number {
    return new Set(this.activeRows.map((row) => row.orderId)).size;
  }

  get teacherCount(): number {
    return new Set(this.activeRows.map((row) => row.teacherId).filter(Boolean)).size;
  }

  get unnotified(): OnlineLessonDTO[] {
    return this.rows.filter((row) => (row.status === '老师请假' || row.status === '代课') && row.eventId && !row.notifiedAt);
  }

  get teacherName(): string {
    return this.teachers.name(this.teacherId);
  }

  /** The chosen teacher's own lessons that can still be cancelled (not ones another teacher covers). */
  get leaveCandidates(): OnlineLessonDTO[] {
    const now = this.nowText();
    return this.rows.filter((row) => this.active(row) && row.teacherId === this.teacherId && row.at.slice(0, 16) > now);
  }

  key(row: OnlineLessonDTO): string {
    return `${row.orderId}|${row.at}`;
  }

  active(row: OnlineLessonDTO): boolean {
    return !['请假', '老师请假', '已调走'].includes(row.status);
  }

  tone(status: string): string {
    switch (status) {
      case '请假': case '老师请假': return 'off';
      case '缺席': return 'bad';
      case '调课': case '代课': case '补课': return 'warn';
      case '预约': return 'info';
      default: return 'ok';
    }
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.api.timetable({ from: this.from, to: this.to, teacherId: this.teacherId ?? undefined, q: this.q.trim() || undefined, mine: this.mine }).subscribe({
      next: (rows) => {
        this.rows = rows;
        this.loading = false;
        if (this.leave) this.leave.picked = new Set([...this.leave.picked].filter((key) => this.leaveCandidates.some((row) => this.key(row) === key)));
      },
      error: () => {
        this.loading = false;
        this.error = '课表读取失败，请稍后刷新。';
      },
    });
  }

  onSearch(): void {
    this.search$.next();
  }

  shift(days: number): void {
    const date = this.parse(this.day);
    this.day = dayString(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days * (this.range === 'week' ? 7 : 1)));
    this.load();
  }

  today(): void {
    this.day = dayString(new Date());
    this.load();
  }

  pickTeacher(id: string | null): void {
    this.teacherId = id;
    this.leave = null;
    this.load();
  }

  startLeave(): void {
    this.notifyList = [];
    this.leave = { picked: new Set(this.leaveCandidates.map((row) => this.key(row))), remedy: '顺延', coverTeacherId: null, note: '' };
  }

  toggle(row: OnlineLessonDTO): void {
    if (!this.leave) return;
    const key = this.key(row);
    if (this.leave.picked.has(key)) this.leave.picked.delete(key);
    else this.leave.picked.add(key);
  }

  async saveLeave(): Promise<void> {
    const leave = this.leave;
    if (!leave || !this.teacherId || this.busy) return;
    const lessons = this.leaveCandidates.filter((row) => leave.picked.has(this.key(row)));
    if (!lessons.length) { this.error = '请勾选要登记的课。'; return; }
    if (leave.remedy === '代课' && !leave.coverTeacherId) { this.error = '请选择代课老师。'; return; }
    const students = new Set(lessons.map((row) => row.orderId)).size;
    const ok = await this.ask.confirm({
      title: `登记 ${this.teacherName} ${leave.remedy === '代课' ? '找人代课' : '请假'}？`,
      message: `${lessons.length} 节课，${students} 位学生。${leave.remedy === '代课' ? `改由 ${this.teachers.name(leave.coverTeacherId)} 上，时间不变，课时照常扣。` : leave.remedy === '顺延' ? '这些课不扣课时，固定课最后会顺延补上。' : '这些课不扣课时，之后要给学生另约补课。'}`,
      lines: lessons.slice(0, 8).map((row) => `${row.studentName ?? row.orderNumber} ${row.at.slice(5, 16).replace('T', ' ')}`),
      okText: '确认登记',
    });
    if (!ok) return;
    this.busy = true;
    this.error = '';
    this.api.teacherLeave({
      teacherId: this.teacherId, lessons: lessons.map((row) => ({ orderId: row.orderId!, at: row.at.slice(0, 16) })), remedy: leave.remedy,
      coverTeacherId: leave.remedy === '代课' ? leave.coverTeacherId ?? undefined : undefined, note: leave.note.trim() || undefined,
    }).subscribe({
      next: (response) => {
        this.busy = false;
        this.leave = null;
        this.notifyList = response.body ?? [];
        const skipped = response.headers.get('X-Skipped');
        if (skipped) this.error = `有几节没有登记（可能已经改过）：${decodeURIComponent(skipped)}`;
        this.load();
      },
      error: (error) => {
        this.busy = false;
        this.error = typeof error?.error === 'string' ? error.error : '登记失败，请稍后重试。';
      },
    });
  }

  notified(row: OnlineLessonDTO): void {
    if (!row.eventId) return;
    const undo = !!row.notifiedAt;
    this.api.markNotified(row.eventId, undo).subscribe({
      next: (event) => {
        for (const list of [this.rows, this.notifyList]) {
          for (const item of list) if (item.eventId === row.eventId) { item.notifiedAt = event.notifiedAt; item.notifiedByName = event.notifiedByName; }
        }
      },
      error: () => (this.error = '操作失败，请稍后重试。'),
    });
  }

  async copy(text: string | undefined): Promise<void> {
    if (!text) return;
    try { await navigator.clipboard.writeText(text); } catch { /* the pane may block the clipboard */ }
  }

  dayLabel(day: string): string {
    const date = this.parse(day);
    const names = ['日', '一', '二', '三', '四', '五', '六'];
    const today = dayString(new Date());
    const tomorrow = dayString(new Date(Date.now() + 86400000));
    const tag = day === today ? '今天 · ' : day === tomorrow ? '明天 · ' : '';
    return `${tag}${date.getMonth() + 1}月${date.getDate()}日 周${names[date.getDay()]}`;
  }

  private parse(day: string): Date {
    return new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10));
  }

  private nowText(): string {
    const now = new Date();
    return `${dayString(now)}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
}

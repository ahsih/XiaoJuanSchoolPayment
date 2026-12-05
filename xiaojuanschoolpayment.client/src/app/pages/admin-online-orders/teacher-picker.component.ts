import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, Injectable, Input, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Observable, tap } from 'rxjs';
import { OnlineTeacherDTO } from '../../../interfaces/online-course.dto';
import { OnlineCourseService } from '../../../services/online-course.service';

/** The online course teacher list (user request 2026-12-05), loaded once and shared by every picker, the 课表 and 老师列表. */
@Injectable({ providedIn: 'root' })
export class OnlineTeacherStore {
  private readonly api = inject(OnlineCourseService);
  readonly teachers = signal<OnlineTeacherDTO[]>([]);
  private loaded = false;

  ensure(): void {
    if (!this.loaded) this.refresh();
  }

  refresh(): void {
    this.loaded = true;
    this.api.teachers().subscribe({ next: (list) => this.teachers.set(list), error: () => (this.loaded = false) });
  }

  add(name: string, partner: string, note?: string): Observable<OnlineTeacherDTO> {
    return this.api.addTeacher({ name, partner, note, active: true }).pipe(
      tap((teacher) => this.teachers.set([...this.teachers(), { ...teacher, studentCount: 0, used: false }].sort(byName))),
    );
  }

  name(id: string | null | undefined): string {
    return (id && this.teachers().find((teacher) => teacher.id === id)?.name) || '';
  }

  /** Teachers whose name holds the keyword (case and spaces ignored), active ones first. */
  search(keyword: string, partner?: string): OnlineTeacherDTO[] {
    const key = keyword.replace(/\s+/g, '').toLowerCase();
    return this.teachers()
      .filter((teacher) => !key || teacher.name.replace(/\s+/g, '').toLowerCase().includes(key))
      .sort((a, b) => Number(b.active) - Number(a.active) || Number(b.partner === partner) - Number(a.partner === partner) || byName(a, b));
  }
}

function byName(a: OnlineTeacherDTO, b: OnlineTeacherDTO): number {
  return a.name.localeCompare(b.name, 'zh-CN');
}

/**
 * A searchable teacher field: type part of a name, pick from the list, or add a new teacher in place (each teacher is added once).
 */
@Component({
  selector: 'app-teacher-picker',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="picker" [class.open]="open">
      <mat-icon class="lead">person_search</mat-icon>
      <input
        [ngModel]="text"
        (ngModelChange)="onType($event)"
        (focus)="openList()"
        (keydown)="onKey($event)"
        [placeholder]="placeholder"
        [attr.aria-label]="placeholder"
        autocomplete="off"
      />
      <button type="button" class="clear" *ngIf="value && clearable" (click)="pick(null)" aria-label="清除老师"><mat-icon>close</mat-icon></button>
      <ul class="options" *ngIf="open" role="listbox">
        <li *ngFor="let teacher of matches; let i = index" role="option" [class.active]="i === cursor" [class.off]="!teacher.active"
            (mousedown)="$event.preventDefault(); pick(teacher)">
          <strong>{{ teacher.name }}</strong>
          <small>{{ teacher.partner }}{{ teacher.active ? '' : ' · 已停用' }}{{ teacher.studentCount ? ' · ' + teacher.studentCount + ' 位学生' : '' }}</small>
        </li>
        <li *ngIf="canAdd" class="add" [class.active]="cursor === matches.length" (mousedown)="$event.preventDefault(); add()">
          <mat-icon>person_add</mat-icon>
          <span>添加新老师「{{ text.trim() }}」<small>{{ partner || '11 Talk' }}</small></span>
        </li>
        <li *ngIf="!matches.length && !canAdd" class="none">{{ text.trim() ? '没有找到' : '老师列表还是空的，输入名字添加' }}</li>
      </ul>
      <p class="error" *ngIf="error">{{ error }}</p>
    </div>
  `,
  styleUrls: ['../admin-finance.css'],
  styles: [`
    :host { display: block; }
    .picker { position: relative; }
    .picker input { width: 100%; box-sizing: border-box; padding-left: 34px; padding-right: 32px; }
    .lead { position: absolute; left: 9px; top: 50%; transform: translateY(-50%); width: 18px; height: 18px; font-size: 18px; color: #8a9692; pointer-events: none; }
    .clear { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); display: grid; place-items: center; width: 26px; height: 26px; border: 0; border-radius: 6px; background: transparent; color: #697782; cursor: pointer; }
    .clear mat-icon { width: 16px; height: 16px; font-size: 16px; }
    .options { position: absolute; z-index: 30; top: calc(100% + 4px); left: 0; right: 0; max-height: 260px; overflow-y: auto; margin: 0; padding: 4px; list-style: none; border: 1px solid #d8e0e4; border-radius: 10px; background: #fff; box-shadow: 0 12px 30px rgba(16, 35, 61, .16); }
    .options li { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 8px 10px; border-radius: 7px; cursor: pointer; font-weight: 600; color: #22313b; }
    .options li small { color: #73817c; font-size: 12px; font-weight: 500; white-space: nowrap; }
    .options li.active, .options li:hover { background: #edf7f3; }
    .options li.off strong { color: #98a39f; text-decoration: line-through; }
    .options li.add { justify-content: flex-start; align-items: center; color: #006b4f; border-top: 1px dashed #e1e7ea; }
    .options li.add small { margin-left: 6px; }
    .options li.add mat-icon { width: 18px; height: 18px; font-size: 18px; }
    .options li.none { color: #73817c; cursor: default; font-weight: 500; }
    .options li.none:hover { background: transparent; }
    .error { margin: 4px 0 0; color: #b42318; font-size: 12px; font-weight: 600; }
  `],
})
export class TeacherPickerComponent {
  private readonly store = inject(OnlineTeacherStore);
  private readonly host = inject(ElementRef<HTMLElement>);

  @Input() placeholder = '搜索老师名字';
  /** The partner a new teacher belongs to. */
  @Input() partner = '';
  @Input() clearable = true;
  /** Leave out inactive teachers (new fixed times). */
  @Input() activeOnly = false;
  @Input() set value(id: string | null | undefined) {
    this.selected = id || null;
    this.typed = null;
  }
  get value(): string | null {
    return this.selected;
  }
  @Output() valueChange = new EventEmitter<string | null>();

  private selected: string | null = null;
  /** What the employee typed; null shows the chosen teacher's name (also once the list loads). */
  private typed: string | null = null;
  open = false;
  cursor = 0;
  error = '';

  constructor() {
    this.store.ensure();
  }

  get text(): string {
    return this.typed ?? this.store.name(this.selected);
  }

  get matches(): OnlineTeacherDTO[] {
    const keyword = this.typed ?? '';
    return this.store.search(keyword, this.partner).filter((teacher) => !this.activeOnly || teacher.active).slice(0, 30);
  }

  get canAdd(): boolean {
    const name = (this.typed ?? '').trim();
    if (!name) return false;
    const key = name.replace(/\s+/g, '').toLowerCase();
    return !this.store.teachers().some((teacher) => teacher.name.replace(/\s+/g, '').toLowerCase() === key && teacher.partner === (this.partner || '11 Talk'));
  }

  openList(): void {
    this.typed = null;
    this.open = true;
    this.cursor = 0;
  }

  onType(text: string): void {
    this.typed = text;
    this.open = true;
    this.cursor = 0;
    this.error = '';
  }

  onKey(event: KeyboardEvent): void {
    const total = this.matches.length + (this.canAdd ? 1 : 0);
    if (event.key === 'ArrowDown') { this.open = true; this.cursor = Math.min(total - 1, this.cursor + 1); event.preventDefault(); }
    else if (event.key === 'ArrowUp') { this.cursor = Math.max(0, this.cursor - 1); event.preventDefault(); }
    else if (event.key === 'Escape') { this.open = false; }
    else if (event.key === 'Enter') {
      event.preventDefault();
      if (!this.open) return;
      if (this.cursor < this.matches.length) this.pick(this.matches[this.cursor]);
      else if (this.canAdd) this.add();
    }
  }

  pick(teacher: OnlineTeacherDTO | null): void {
    this.selected = teacher?.id ?? null;
    this.typed = null;
    this.open = false;
    this.valueChange.emit(this.selected);
  }

  add(): void {
    const name = this.text.trim();
    if (!name) return;
    this.store.add(name, this.partner || '11 Talk').subscribe({
      next: (teacher) => this.pick(teacher),
      error: (error) => (this.error = typeof error?.error === 'string' ? error.error : '添加老师失败，请稍后再试。'),
    });
  }

  @HostListener('document:mousedown', ['$event'])
  onOutside(event: MouseEvent): void {
    if (this.open && !this.host.nativeElement.contains(event.target as Node)) {
      this.open = false;
      this.typed = null;
    }
  }
}

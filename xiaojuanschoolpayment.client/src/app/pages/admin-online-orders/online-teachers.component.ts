import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnInit, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { OnlineTeacherDTO } from '../../../interfaces/online-course.dto';
import { ONLINE_PARTNERS } from '../../../interfaces/student-order.dto';
import { OnlineCourseService } from '../../../services/online-course.service';
import { AdminAskService } from '../../components/admin-ask.service';
import { OnlineTeacherStore } from './teacher-picker.component';

/** 老师列表 (user request 2026-12-05): each online teacher once, how many students they teach now, rename, stop or delete. */
@Component({
  selector: 'app-online-teachers',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <section class="teachers">
      <div class="bar">
        <input type="search" [(ngModel)]="q" placeholder="搜老师名字" aria-label="搜老师" />
        <label class="check"><input type="checkbox" [(ngModel)]="showOff" />显示已停用</label>
        <span class="count">{{ shown.length }} 位老师</span>
      </div>
      <div class="add">
        <input [(ngModel)]="draft.name" maxlength="100" placeholder="新老师名字，例如 Anna" (keydown.enter)="add()" />
        <select [(ngModel)]="draft.partner" aria-label="合作方"><option *ngFor="let partner of partners" [value]="partner">{{ partner }}</option></select>
        <input [(ngModel)]="draft.note" maxlength="300" placeholder="备注（可不填），例如：擅长少儿" (keydown.enter)="add()" />
        <button type="button" class="primary" [disabled]="busy || !draft.name.trim()" (click)="add()"><mat-icon>person_add</mat-icon>添加老师</button>
      </div>
      <p class="hint">每位老师只加一次，排课和请假时直接搜名字选。老师离职请「停用」，以前的课表还会显示他的名字。</p>
      <p class="save-error" *ngIf="error" role="alert">{{ error }}</p>
      <p class="empty" *ngIf="!shown.length">{{ store.teachers().length ? '没有找到这位老师。' : '还没有老师，先在上面添加。' }}</p>
      <ul class="list">
        <li *ngFor="let teacher of shown" [class.off]="!teacher.active">
          <ng-container *ngIf="editing?.id !== teacher.id; else edit">
            <div class="who">
              <strong>{{ teacher.name }}</strong>
              <small>{{ teacher.partner }}{{ teacher.active ? '' : ' · 已停用' }}{{ teacher.note ? ' · ' + teacher.note : '' }}</small>
            </div>
            <span class="students" [class.zero]="!teacher.studentCount">{{ teacher.studentCount }} 位学生</span>
            <div class="actions">
              <button type="button" class="secondary small" (click)="viewTimetable.emit(teacher.id)"><mat-icon>calendar_month</mat-icon>看课表</button>
              <button type="button" class="icon" title="修改" aria-label="修改" (click)="startEdit(teacher)"><mat-icon>edit</mat-icon></button>
              <button type="button" class="icon" *ngIf="!teacher.used" title="删除" aria-label="删除" (click)="remove(teacher)"><mat-icon>delete</mat-icon></button>
            </div>
          </ng-container>
          <ng-template #edit>
            <div class="edit" *ngIf="editing as e">
              <input [(ngModel)]="e.name" maxlength="100" aria-label="名字" />
              <select [(ngModel)]="e.partner" aria-label="合作方"><option *ngFor="let partner of partners" [value]="partner">{{ partner }}</option></select>
              <input [(ngModel)]="e.note" maxlength="300" placeholder="备注" aria-label="备注" />
              <label class="check"><input type="checkbox" [(ngModel)]="e.active" />在职</label>
              <button type="button" class="secondary small" (click)="editing = null">取消</button>
              <button type="button" class="primary small" [disabled]="busy" (click)="saveEdit()">保存</button>
            </div>
          </ng-template>
        </li>
      </ul>
    </section>
  `,
  styleUrls: ['../admin-finance.css'],
  styles: [`
    .teachers { padding: 14px 16px; border: 1px solid #e1e7ea; border-radius: 12px; background: #fff; }
    .bar, .add, .edit { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .bar { margin-bottom: 10px; }
    .bar input[type="search"] { width: 220px; }
    .count { margin-left: auto; color: #697782; font-size: 13px; font-weight: 700; }
    .add { padding: 10px; border-radius: 10px; background: #f4faf7; }
    .add input:first-child { width: 200px; }
    .add input:nth-of-type(2) { flex: 1 1 200px; }
    label.check { display: inline-flex; align-items: center; gap: 6px; color: #4b5b66; font-size: 13px; font-weight: 700; }
    label.check input { width: auto; }
    .hint { margin: 8px 0; color: #697782; font-size: 13px; }
    .save-error { color: #b42318; font-size: 13px; }
    .list { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 8px; margin: 8px 0 0; padding: 0; list-style: none; }
    .list li { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px 12px; border: 1px solid #e8ecee; border-radius: 10px; }
    .list li.off { background: #fafbfb; }
    .list li.off strong { color: #98a39f; }
    .who { flex: 1 1 140px; min-width: 0; }
    .who strong { display: block; color: #10233d; }
    .who small { display: block; color: #73817c; font-size: 12px; overflow-wrap: anywhere; }
    .students { padding: 3px 9px; border-radius: 99px; background: #edf7f3; color: #006b4f; font-size: 12px; font-weight: 750; white-space: nowrap; }
    .students.zero { background: #eef1f2; color: #73817c; }
    .actions { display: flex; align-items: center; gap: 2px; }
    button.small { padding: 6px 10px; font-size: 13px; }
    button.small mat-icon { width: 16px; height: 16px; font-size: 16px; }
    button.icon { display: inline-grid; place-items: center; width: 32px; height: 32px; border: 0; border-radius: 8px; background: transparent; color: #4b5b66; cursor: pointer; }
    button.icon:hover { background: #eef1f2; }
    .edit { width: 100%; }
    .edit input { flex: 1 1 120px; }
  `],
})
export class OnlineTeachersComponent implements OnInit {
  private readonly api = inject(OnlineCourseService);
  private readonly ask = inject(AdminAskService);
  readonly store = inject(OnlineTeacherStore);
  @Output() viewTimetable = new EventEmitter<string>();

  readonly partners = ONLINE_PARTNERS;
  q = '';
  showOff = false;
  busy = false;
  error = '';
  draft = { name: '', partner: '11 Talk', note: '' };
  editing: (OnlineTeacherDTO & { note: string }) | null = null;

  ngOnInit(): void {
    this.store.refresh();
  }

  get shown(): OnlineTeacherDTO[] {
    return this.store.search(this.q).filter((teacher) => this.showOff || teacher.active);
  }

  add(): void {
    const name = this.draft.name.trim();
    if (!name || this.busy) return;
    this.busy = true;
    this.error = '';
    this.store.add(name, this.draft.partner, this.draft.note.trim() || undefined).subscribe({
      next: () => { this.busy = false; this.draft = { ...this.draft, name: '', note: '' }; },
      error: (error) => { this.busy = false; this.error = typeof error?.error === 'string' ? error.error : '添加失败，请稍后重试。'; },
    });
  }

  startEdit(teacher: OnlineTeacherDTO): void {
    this.editing = { ...teacher, note: teacher.note ?? '' };
  }

  saveEdit(): void {
    const e = this.editing;
    if (!e || this.busy) return;
    this.busy = true;
    this.api.updateTeacher(e.id, { name: e.name.trim(), partner: e.partner, note: e.note.trim() || undefined, active: e.active }).subscribe({
      next: () => { this.busy = false; this.editing = null; this.store.refresh(); },
      error: (error) => { this.busy = false; this.error = typeof error?.error === 'string' ? error.error : '保存失败，请稍后重试。'; },
    });
  }

  async remove(teacher: OnlineTeacherDTO): Promise<void> {
    if (!(await this.ask.confirm({ title: `删除老师 ${teacher.name}？`, message: '只在加错时删除；排过课的老师不能删，请停用。', okText: '删除', danger: true }))) return;
    this.api.deleteTeacher(teacher.id).subscribe({
      next: () => this.store.refresh(),
      error: (error) => (this.error = typeof error?.error === 'string' ? error.error : '删除失败，请稍后重试。'),
    });
  }
}

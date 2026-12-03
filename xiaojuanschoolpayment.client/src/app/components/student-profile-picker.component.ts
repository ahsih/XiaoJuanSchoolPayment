import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Subject, Subscription, debounceTime, distinctUntilChanged, switchMap, catchError, of } from 'rxjs';
import {
  SaveStudentProfileDTO,
  StudentProfileConflict,
  StudentProfileDTO,
  profileDisplayName,
} from '../../interfaces/student-order.dto';
import { FinanceService } from '../../services/finance.service';

/**
 * Picks a student record (one per person, finance phase 1) or creates one. Creating checks duplicates on the server: the same
 * passport name and phone is refused (the existing record is offered instead), the same passport name asks for confirmation.
 */
import { passportPinyin } from '../../services/student-intake';
@Component({
  selector: 'app-student-profile-picker',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="spp" [class.compact]="!allowCreate" (keydown.enter)="$event.preventDefault()">
      <div class="spp-selected" *ngIf="selectedId && !changing; else chooser">
        <mat-icon>{{ allowCreate ? 'badge' : 'person_add' }}</mat-icon>
        <strong>{{ selectedLabel || '已关联' }}</strong>
        <button type="button" class="spp-link" (click)="changing = true">更换</button>
        <button type="button" class="spp-link" (click)="clear()">取消关联</button>
      </div>

      <ng-template #chooser>
        <div class="spp-search">
          <input type="search" [ngModel]="term" (ngModelChange)="onSearch($event)" [placeholder]="placeholder" autocomplete="off"
            [attr.aria-label]="placeholder" />
          <button *ngIf="selectedId" type="button" class="spp-link" (click)="changing = false">不更换</button>
        </div>
        <p class="spp-hint" *ngIf="searching">正在查找…</p>
        <div class="spp-results" *ngIf="!searching && term.trim()" role="listbox" [attr.aria-label]="placeholder">
          <button type="button" role="option" *ngFor="let profile of results" (click)="pick(profile)">
            <strong>{{ name(profile) }}</strong>
            <span>{{ profile.phone || '未填手机' }}<ng-container *ngIf="profile.age != null"> · {{ profile.age }} 岁</ng-container><ng-container *ngIf="profile.orders.length"> · {{ profile.orders.length }} 张订单</ng-container></span>
          </button>
          <p class="spp-hint" *ngIf="!results.length">没有找到{{ allowCreate ? '，可以新建学生档案' : '' }}</p>
        </div>
        <button *ngIf="allowCreate && !creating" type="button" class="spp-create" (click)="startCreate()"><mat-icon>person_add</mat-icon>新建学生档案</button>

        <div *ngIf="creating" class="spp-form" role="group" aria-label="新建学生档案">
          <div class="spp-grid">
            <label>护照姓名（拼音）*<input name="passportName" [(ngModel)]="draft.passportName" required maxlength="100" placeholder="ZHANG SAN" /></label>
            <label>中文姓名<input name="chineseName" [(ngModel)]="draft.chineseName" (blur)="fillPinyin()" maxlength="100" /></label>
            <label>手机号 *<input name="phone" [(ngModel)]="draft.phone" required maxlength="32" inputmode="tel" /></label>
            <label>性别
              <select name="gender" [(ngModel)]="draft.gender"><option [ngValue]="undefined">未填</option><option value="男">男</option><option value="女">女</option></select>
            </label>
            <label>生日<input name="birthDate" type="date" [(ngModel)]="draft.birthDate" /></label>
            <label>邮箱<input name="email" type="email" [(ngModel)]="draft.email" maxlength="256" /></label>
            <label>微信<input name="weChat" [(ngModel)]="draft.weChat" maxlength="64" /></label>
            <label>紧急联系人<input name="emergencyContactName" [(ngModel)]="draft.emergencyContactName" maxlength="100" /></label>
            <label>紧急联系人电话<input name="emergencyContactPhone" [(ngModel)]="draft.emergencyContactPhone" maxlength="32" /></label>
            <ng-container *ngIf="underEighteen">
              <label>监护人姓名 *<input name="guardianName" [(ngModel)]="draft.guardianName" required maxlength="100" /></label>
              <label>监护人电话 *<input name="guardianPhone" [(ngModel)]="draft.guardianPhone" required maxlength="32" /></label>
            </ng-container>
          </div>
          <p class="spp-hint" *ngIf="underEighteen">学生未满 18 岁，监护人必填。</p>
          <div class="spp-conflict" *ngIf="conflict" role="alert">
            <p>{{ conflict.message }}</p>
            <button *ngIf="conflict.code === 'duplicate' && conflict.profileId" type="button" (click)="useExisting(conflict.profileId!)">选用已有档案</button>
            <button *ngIf="conflict.code === 'same-name'" type="button" (click)="save(true)">确认是不同的人，继续保存</button>
          </div>
          <p class="spp-error" *ngIf="error" role="alert">{{ error }}</p>
          <div class="spp-actions">
            <button type="button" class="spp-link" (click)="creating = false" [disabled]="saving">取消</button>
            <button type="button" class="spp-save" (click)="save(false)" [disabled]="saving || !draft.passportName.trim() || !draft.phone?.trim()">{{ saving ? '正在保存…' : '保存并选用' }}</button>
          </div>
        </div>
      </ng-template>
    </div>
  `,
  styles: [`
    .spp { display: grid; gap: 8px; }
    .spp-selected { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px; border: 1px solid #bfe3d4; border-radius: 10px; background: #f3fbf7; }
    .spp-selected mat-icon { color: #007a59; }
    .spp-search { display: flex; gap: 8px; align-items: center; }
    .spp input, .spp select { width: 100%; box-sizing: border-box; min-height: 40px; padding: 8px 10px; border: 1px solid #cfd8dc; border-radius: 8px; font: inherit; background: #fff; }
    .spp-results { display: grid; gap: 6px; max-height: 260px; overflow: auto; }
    .spp-results button { display: grid; gap: 2px; text-align: left; padding: 9px 12px; border: 1px solid #e1e7ea; border-radius: 9px; background: #fff; cursor: pointer; font: inherit; }
    .spp-results button:hover { border-color: #8fcfb6; background: #f7fbf9; }
    .spp-results span, .spp-hint { color: #667085; font-size: 13px; margin: 0; }
    .spp-link { border: 0; background: none; color: #006b4f; font: inherit; font-weight: 700; cursor: pointer; padding: 4px 6px; white-space: nowrap; }
    .spp-create, .spp-save, .spp-conflict button { justify-self: start; display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border: 1px solid #006b4f; border-radius: 9px; background: #fff; color: #006b4f; font: inherit; font-weight: 700; cursor: pointer; }
    .spp-save { background: #006b4f; color: #fff; }
    .spp-save:disabled { opacity: .5; cursor: default; }
    .spp-form { display: grid; gap: 10px; padding: 12px; border: 1px dashed #bfd8ce; border-radius: 12px; background: #fafcfb; }
    .spp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; }
    .spp-grid label { display: grid; gap: 4px; font-size: 13px; color: #344b43; font-weight: 600; }
    .spp-conflict { display: grid; gap: 8px; padding: 10px 12px; border-radius: 10px; background: #fff8e6; color: #7a4a00; }
    .spp-conflict p { margin: 0; }
    .spp-error { margin: 0; color: #b42318; }
    .spp-actions { display: flex; justify-content: flex-end; gap: 8px; }
  `],
})
export class StudentProfilePickerComponent implements OnDestroy {
  private readonly finance = inject(FinanceService);

  @Input() selectedId?: string;
  @Input() selectedLabel?: string;
  /** false: pick only (the referrer picker). */
  @Input() allowCreate = true;
  @Input() placeholder = '搜索学生：护照姓名、中文名或手机号';
  /** Values for a new record, e.g. the name and phone already typed on the order. */
  @Input() prefill: Partial<SaveStudentProfileDTO> = {};
  @Output() readonly picked = new EventEmitter<StudentProfileDTO | null>();

  term = '';
  results: StudentProfileDTO[] = [];
  searching = false;
  changing = false;
  creating = false;
  saving = false;
  error = '';
  conflict: StudentProfileConflict | null = null;
  draft: SaveStudentProfileDTO = { passportName: '' };

  /** Pre-fills the passport pinyin from the Chinese name when it is still empty (user decision 2026-12-02). */
  fillPinyin(): void {
    if (this.draft.passportName.trim()) return;
    passportPinyin(this.draft.chineseName?.trim() ?? '').then((suggested) => {
      if (suggested && !this.draft.passportName.trim()) this.draft.passportName = suggested;
    });
  }

  private readonly search$ = new Subject<string>();
  private readonly subscription: Subscription = this.search$
    .pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap((term) => {
        if (!term.trim()) return of([] as StudentProfileDTO[]);
        this.searching = true;
        return this.finance.searchProfiles(term.trim()).pipe(catchError(() => of([] as StudentProfileDTO[])));
      }),
    )
    .subscribe((results) => {
      this.searching = false;
      this.results = results.slice(0, 20);
    });

  readonly name = profileDisplayName;

  get underEighteen(): boolean {
    if (!this.draft.birthDate) return false;
    const birth = new Date(`${this.draft.birthDate}T00:00:00`);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const hadBirthday = today.getMonth() > birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
    if (!hadBirthday) age--;
    return age < 18;
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  onSearch(term: string): void {
    this.term = term;
    this.search$.next(term);
  }

  pick(profile: StudentProfileDTO): void {
    this.changing = false;
    this.creating = false;
    this.term = '';
    this.results = [];
    this.picked.emit(profile);
  }

  clear(): void {
    this.changing = false;
    this.picked.emit(null);
  }

  startCreate(): void {
    const typed = this.term.trim();
    const typedPhone = /^[\d\s+-]{6,}$/.test(typed) ? typed : '';
    const typedLatin = /^[A-Za-z\s]+$/.test(typed) ? typed.toUpperCase() : '';
    this.draft = {
      passportName: typedLatin || this.prefill.passportName || '',
      chineseName: typedLatin || typedPhone ? this.prefill.chineseName : typed || this.prefill.chineseName,
      phone: typedPhone || this.prefill.phone,
      email: this.prefill.email,
    };
    this.conflict = null;
    this.error = '';
    this.creating = true;
  }

  save(confirmSameName: boolean): void {
    if (this.saving) return;
    this.saving = true;
    this.error = '';
    this.conflict = null;
    const clean = (value?: string) => value?.trim() || undefined;
    const request: SaveStudentProfileDTO = {
      ...this.draft,
      passportName: this.draft.passportName.trim(),
      chineseName: clean(this.draft.chineseName),
      phone: clean(this.draft.phone),
      email: clean(this.draft.email),
      weChat: clean(this.draft.weChat),
      birthDate: clean(this.draft.birthDate),
      confirmSameName,
    };
    this.finance.createProfile(request).subscribe({
      next: (profile) => {
        this.saving = false;
        this.pick(profile);
      },
      error: (error) => {
        this.saving = false;
        if (error?.status === 409 && error.error?.code) {
          this.conflict = error.error as StudentProfileConflict;
          return;
        }
        this.error = typeof error?.error === 'string' ? error.error : '保存失败，请检查填写内容后重试。';
      },
    });
  }

  useExisting(profileId: string): void {
    this.finance.getProfile(profileId).subscribe({
      next: (profile) => this.pick(profile),
      error: () => (this.error = '读取已有档案失败，请稍后重试。'),
    });
  }
}

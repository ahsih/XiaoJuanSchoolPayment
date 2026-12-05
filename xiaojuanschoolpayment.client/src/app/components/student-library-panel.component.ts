import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import {
  ApplicationLibraryDTO,
  LibraryChoiceDTO,
  SchoolLibraryDocumentDTO,
  SchoolLibraryService,
  libraryErrorText,
} from '../../services/school-library.service';
import { AdminAskService } from './admin-ask.service';

/**
 * 学校资料 of one order (user decisions 2026-12-01, docs/agents/school-library.md). The consultant confirms 合同已签 once the deposit
 * is in and the contract is signed. Since 2026-12-02 the student sees school files once the order is published (报名后), not only
 * after 合同已签. Since 2026-12-05 each order ticks which approved 可给学生 files its student sees: the school's 规章制度, 新生手册 and
 * 假期表 for its campus are ticked by default, everything else by hand (any employee, no review); a file added after the order opened
 * is not ticked for it by itself.
 */
@Component({
  selector: 'app-student-library-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <section class="sl">
      <h3><mat-icon>folder_copy</mat-icon>学校资料 <small>学生在官网学生中心和小程序学员中心看到</small></h3>
      <p class="sl-hint" *ngIf="loading">正在读取…</p>
      <ng-container *ngIf="view as v">
        <div class="sl-contract" [class.done]="!!v.contractSignedAt">
          <ng-container *ngIf="v.contractSignedAt; else notSigned">
            <span><mat-icon>verified</mat-icon>合同已签 · {{ v.contractSignedByName }} 确认于 {{ v.contractSignedAt | date: 'yyyy-MM-dd HH:mm' }}</span>
            <label class="sl-campus">校区
              <select [(ngModel)]="campus" (ngModelChange)="saveCampus()" [disabled]="busy" aria-label="订单校区">
                <option value="">全校通用资料</option>
                <option *ngFor="let option of campusChoices(v)" [value]="option">{{ option }}</option>
              </select>
            </label>
            <button type="button" *ngIf="v.canUndoContract" (click)="undo()" [disabled]="busy">撤销</button>
          </ng-container>
          <ng-template #notSigned>
            <div class="sl-confirm">
              <p>订单经管理审核发布后（报名后），学生就能看到下面勾选的资料；学校待定的订单不显示。收到定金、合同签好以后再确认“合同已签”，订单状态改为“已签合同”。</p>
              <p class="sl-warn" *ngIf="v.cancelled">订单已取消，不能确认。</p>
              <p class="sl-warn" *ngIf="!v.cancelled && !v.hasConfirmedPayment">这个订单还没有管理确认过的收款，请先确认定金已经收到。</p>
              <div class="sl-row" *ngIf="!v.cancelled">
                <label class="sl-campus" *ngIf="v.campusOptions.length">校区
                  <select [(ngModel)]="campus" aria-label="订单校区">
                    <option value="">只给全校通用资料</option>
                    <option *ngFor="let option of v.campusOptions" [value]="option">{{ option }}</option>
                  </select>
                </label>
                <button type="button" class="sl-primary" (click)="confirm()" [disabled]="busy"><mat-icon>task_alt</mat-icon>确认合同已签</button>
              </div>
            </div>
          </ng-template>
        </div>
        <p class="sl-warn" *ngIf="!v.studentLinked">学生还没有注册账号；用订单邮箱注册以后就能看到这些资料。</p>

        <h4>给这个学生看的资料 <small>{{ v.opens ? '勾上的资料学生现在就能看到' : '勾上的资料在订单报名（审核发布）后学生才看得到' }}；规章制度、新生手册、假期表默认勾上</small></h4>
        <ul class="sl-list" *ngIf="v.choices.length; else none">
          <li *ngFor="let file of v.choices; trackBy: byDocument" [class.off]="!file.shown">
            <input type="checkbox" class="sl-tick" [checked]="file.shown" [disabled]="busy" (change)="toggle(file, $event)"
              [attr.aria-label]="(file.shown ? '不给学生看：' : '给学生看：') + file.title" />
            <span class="sl-cat">{{ file.category }}</span>
            <span class="sl-title">{{ file.title }}<small>{{ file.schoolName === v.schoolName ? '' : file.schoolName + ' · ' }}{{ file.campus ? file.campus + ' · ' : '' }}适用 {{ file.appliesTo }} · {{ choiceNote(file) }}</small></span>
            <a [href]="file.viewUrl" target="_blank" rel="noopener">打开</a>
          </li>
        </ul>
        <ng-template #none><p class="sl-hint">这所学校还没有审核通过的“可给学生”资料。</p></ng-template>
        <p class="sl-count" *ngIf="v.choices.length">学生{{ v.opens ? '现在能看到' : '报名后能看到' }} {{ shownCount(v) }} 份。</p>

        <div class="sl-add">
          <select [(ngModel)]="pick" aria-label="选择其他校区或其他学校的资料">
            <option value="">添加其他校区或其他学校的资料…</option>
            <option *ngFor="let doc of addable(v)" [value]="doc.id">{{ doc.schoolName === v.schoolName ? '' : doc.schoolName + ' · ' }}{{ doc.category }} · {{ doc.title }}{{ doc.campus ? '（' + doc.campus + '）' : '' }}</option>
          </select>
          <label class="sl-other"><input type="checkbox" [(ngModel)]="otherSchools" />显示其他学校</label>
          <button type="button" (click)="add()" [disabled]="busy || !pick">勾选给学生</button>
        </div>
      </ng-container>
      <p class="sl-error" *ngIf="error" role="alert">{{ error }}</p>
    </section>
  `,
  styles: [`
    .sl { margin-top: 18px; padding: 14px 16px; border: 1px solid #dfe7e3; border-radius: 12px; background: #fbfcfc; }
    .sl h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 10px; font-size: 16px; }
    .sl h3 mat-icon { color: #007a59; }
    .sl h3 small { color: #697782; font-size: 12px; font-weight: 600; }
    .sl h4 { margin: 14px 0 6px; font-size: 14px; }
    .sl mat-icon { width: 18px; height: 18px; font-size: 18px; vertical-align: -4px; }
    .sl button, .sl a { display: inline-flex; align-items: center; gap: 4px; padding: 6px 10px; border: 1px solid #d8e0e4; border-radius: 8px; background: #fff; color: #344b43; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; text-decoration: none; white-space: nowrap; }
    .sl button:disabled { opacity: .5; cursor: default; }
    .sl .sl-primary { border-color: #006b4f; background: #006b4f; color: #fff; }
    .sl select { min-width: 0; max-width: 100%; padding: 6px 9px; border: 1px solid #d8e0e4; border-radius: 8px; font: inherit; font-size: 13px; background: #fff; }
    .sl-contract { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #f3d9a4; border-radius: 10px; background: #fffaf0; }
    .sl-contract.done { border-color: #bfe0d3; background: #f1f9f5; color: #006b4f; font-weight: 700; }
    .sl-contract.done > span { flex: 1 1 260px; }
    .sl-confirm p { margin: 0 0 8px; color: #4b5b66; font-size: 13px; }
    .sl-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .sl-campus { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: #4b5b66; font-weight: 700; }
    .sl-warn { margin: 8px 0 0; color: #9a5b00; font-size: 13px; }
    .sl-hint { color: #697782; font-size: 13px; }
    .sl-error { color: #b42318; font-size: 13px; }
    .sl-list { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; }
    .sl h4 small { display: block; margin-top: 2px; color: #697782; font-size: 12px; font-weight: 600; }
    .sl-list li { display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto; gap: 8px; align-items: center; padding: 8px 10px; border: 1px solid #e8ecee; border-radius: 9px; background: #fff; }
    .sl-list li.off { background: #f7f9fa; }
    .sl-list li.off .sl-title { color: #697782; font-weight: 500; }
    .sl-tick { width: 18px; height: 18px; margin: 0; accent-color: #006b4f; cursor: pointer; }
    .sl-count { margin: 8px 0 0; color: #4b5b66; font-size: 13px; font-weight: 700; }
    .sl-cat { padding: 2px 7px; border-radius: 6px; background: #eef3ff; color: #2c4fa3; font-size: 12px; font-weight: 800; }
    .sl-title { display: grid; min-width: 0; font-weight: 650; overflow-wrap: anywhere; }
    .sl-title small { color: #697782; font-weight: 500; }
    .sl-add { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 12px; }
    .sl-add select { flex: 1 1 260px; }
    .sl-other { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: #4b5b66; }
    @media (max-width: 640px) {
      .sl-list li { grid-template-columns: auto auto minmax(0, 1fr); }
      .sl-list li .sl-title { grid-column: 2 / -1; grid-row: 2; }
      .sl-list li a { grid-column: 3; grid-row: 1; justify-self: end; }
    }
  `],
})
export class StudentLibraryPanelComponent implements OnChanges {
  private readonly library = inject(SchoolLibraryService);
  private readonly ask = inject(AdminAskService);

  @Input({ required: true }) applicationId!: string;
  /** Emits after 合同已签 or the campus changes, so the order list can show it. */
  @Output() changed = new EventEmitter<ApplicationLibraryDTO>();

  view: ApplicationLibraryDTO | null = null;
  documents: SchoolLibraryDocumentDTO[] = [];
  loading = false;
  busy = false;
  error = '';
  campus = '';
  pick = '';
  otherSchools = false;

  ngOnChanges(): void {
    this.view = null;
    this.error = '';
    this.pick = '';
    this.loading = true;
    this.library.forApplication(this.applicationId).subscribe({
      next: view => this.apply(view),
      error: error => {
        this.loading = false;
        this.error = libraryErrorText(error, '学校资料读取失败。');
      },
    });
    this.library.list().subscribe({
      next: result => this.documents = result.documents.filter(doc => doc.current && doc.visibility === 'Student'),
      error: () => this.documents = [],
    });
  }

  campusChoices(view: ApplicationLibraryDTO): string[] {
    return view.campus && !view.campusOptions.includes(view.campus) ? [view.campus, ...view.campusOptions] : view.campusOptions;
  }

  byDocument(_: number, file: LibraryChoiceDTO): string {
    return file.documentId;
  }

  shownCount(view: ApplicationLibraryDTO): number {
    return view.choices.filter(file => file.shown).length;
  }

  /** Why the box is ticked or not: the default, the system (new after the order opened), or who changed it. */
  choiceNote(file: LibraryChoiceDTO): string {
    if (!file.chosenByName) return file.isDefault ? '默认勾选' : '没有勾选';
    if (file.chosenByName.startsWith('系统：')) return file.chosenByName.slice(3);
    return `${file.shown ? '勾选' : '取消勾选'}：${file.chosenByName}`;
  }

  /** Files not in the checklist yet: other campuses of this school, and (when asked) other schools. */
  addable(view: ApplicationLibraryDTO): SchoolLibraryDocumentDTO[] {
    const shown = new Set(view.choices.map(file => file.documentId));
    return this.documents
      .filter(doc => !shown.has(doc.id) && (this.otherSchools || doc.schoolId === view.schoolId))
      .sort((a, b) => (a.schoolId === view.schoolId ? 0 : 1) - (b.schoolId === view.schoolId ? 0 : 1)
        || a.schoolName.localeCompare(b.schoolName) || a.title.localeCompare(b.title));
  }

  async confirm(): Promise<void> {
    const view = this.view;
    if (!view) return;
    const payment = view.hasConfirmedPayment ? '' : '这个订单还没有确认的收款。';
    if (!(await this.ask.confirm({ title: '确认已收到定金并且合同已签？', message: `${payment}确认后学生账号会显示下面勾选的学校资料。`, okText: '确认合同已签' }))) return;
    this.run(this.library.confirmContract(view.applicationId, this.campus), true);
  }

  async undo(): Promise<void> {
    const view = this.view;
    if (!view) return;
    const reason = await this.ask.prompt({ title: '撤销“合同已签”', message: '订单还没发布的话，学生账号里的学校资料会一起消失。', input: { label: '撤销原因' }, okText: '撤销', danger: true });
    if (!reason) return;
    this.run(this.library.undoContract(view.applicationId, reason), true);
  }

  saveCampus(): void {
    if (this.view) this.run(this.library.setCampus(this.view.applicationId, this.campus), true);
  }

  add(): void {
    if (this.view && this.pick) this.run(this.library.setChoice(this.view.applicationId, this.pick, true), false);
  }

  toggle(file: LibraryChoiceDTO, event: Event): void {
    const box = event.target as HTMLInputElement;
    if (!this.view || this.busy) {
      box.checked = file.shown;
      return;
    }
    this.run(this.library.setChoice(this.view.applicationId, file.documentId, box.checked), false, () => (box.checked = file.shown));
  }

  private run(call: ReturnType<SchoolLibraryService['forApplication']>, notify: boolean, undo?: () => void): void {
    this.busy = true;
    this.error = '';
    call.subscribe({
      next: view => {
        this.busy = false;
        this.pick = '';
        this.apply(view);
        if (notify) this.changed.emit(view);
      },
      error: error => {
        this.busy = false;
        if (this.view) this.campus = this.view.campus ?? '';
        undo?.();
        this.error = libraryErrorText(error, '操作失败，请稍后再试。');
      },
    });
  }

  private apply(view: ApplicationLibraryDTO): void {
    this.view = view;
    this.campus = view.campus ?? '';
    this.loading = false;
  }
}

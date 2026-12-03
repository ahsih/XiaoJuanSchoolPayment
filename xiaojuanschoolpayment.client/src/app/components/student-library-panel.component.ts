import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import {
  ApplicationLibraryDTO,
  SchoolLibraryDocumentDTO,
  SchoolLibraryService,
  libraryErrorText,
} from '../../services/school-library.service';
import { AdminAskService } from './admin-ask.service';

/**
 * 学校资料 of one order (user decisions 2026-12-01, docs/agents/school-library.md). The consultant confirms 合同已签 once the deposit
 * is in and the contract is signed. Since 2026-12-02 the student sees the approved 学生可见 library files of the order's school and
 * campus once the order is published (报名后), not only after 合同已签. Any employee may also add an approved file by hand, without review.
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
              <p>订单经管理审核发布后（报名后），学生就能看到这所学校审核通过的学生可见资料；学校待定的订单不显示。收到定金、合同签好以后再确认“合同已签”，订单状态改为“已签合同”。</p>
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

        <h4>学生现在能看到（{{ v.files.length }}）</h4>
        <ul class="sl-list" *ngIf="v.files.length; else none">
          <li *ngFor="let file of v.files">
            <span class="sl-cat">{{ file.category }}</span>
            <span class="sl-title">{{ file.title }}<small>{{ file.schoolName }}{{ file.campus ? ' · ' + file.campus : '' }} · 适用 {{ file.appliesTo }} · {{ file.source === 'auto' ? '报名后自动显示' : '手动添加' }}</small></span>
            <a [href]="file.viewUrl" target="_blank" rel="noopener">打开</a>
            <button type="button" *ngIf="file.source === 'manual'" (click)="remove(file.documentId)" [disabled]="busy" aria-label="移除这份资料">移除</button>
          </li>
        </ul>
        <ng-template #none><p class="sl-hint">学生现在还看不到学校资料。</p></ng-template>

        <ng-container *ngIf="v.afterContract.length">
          <h4>确认合同已签后会自动显示（{{ v.afterContract.length }}）</h4>
          <ul class="sl-list preview">
            <li *ngFor="let file of v.afterContract">
              <span class="sl-cat">{{ file.category }}</span>
              <span class="sl-title">{{ file.title }}<small>{{ file.campus ? file.campus + ' · ' : '' }}适用 {{ file.appliesTo }}</small></span>
              <a [href]="file.viewUrl" target="_blank" rel="noopener">打开</a>
            </li>
          </ul>
        </ng-container>

        <div class="sl-add">
          <select [(ngModel)]="pick" aria-label="选择要手动添加的资料">
            <option value="">手动添加一份审核通过的资料…</option>
            <option *ngFor="let doc of addable(v)" [value]="doc.id">{{ doc.schoolName === v.schoolName ? '' : doc.schoolName + ' · ' }}{{ doc.category }} · {{ doc.title }}{{ doc.campus ? '（' + doc.campus + '）' : '' }}</option>
          </select>
          <label class="sl-other"><input type="checkbox" [(ngModel)]="otherSchools" />显示其他学校</label>
          <button type="button" (click)="add()" [disabled]="busy || !pick">添加给学生</button>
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
    .sl-list li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; gap: 8px; align-items: center; padding: 8px 10px; border: 1px solid #e8ecee; border-radius: 9px; background: #fff; }
    .sl-list.preview li { background: #f7f9fa; }
    .sl-cat { padding: 2px 7px; border-radius: 6px; background: #eef3ff; color: #2c4fa3; font-size: 12px; font-weight: 800; }
    .sl-title { display: grid; min-width: 0; font-weight: 650; overflow-wrap: anywhere; }
    .sl-title small { color: #697782; font-weight: 500; }
    .sl-add { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 12px; }
    .sl-add select { flex: 1 1 260px; }
    .sl-other { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: #4b5b66; }
    @media (max-width: 640px) {
      .sl-list li { grid-template-columns: auto minmax(0, 1fr); }
      .sl-list li a, .sl-list li button { justify-self: start; }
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

  addable(view: ApplicationLibraryDTO): SchoolLibraryDocumentDTO[] {
    const shown = new Set(view.files.map(file => file.documentId));
    return this.documents
      .filter(doc => !shown.has(doc.id) && (this.otherSchools || doc.schoolId === view.schoolId))
      .sort((a, b) => (a.schoolId === view.schoolId ? 0 : 1) - (b.schoolId === view.schoolId ? 0 : 1)
        || a.schoolName.localeCompare(b.schoolName) || a.title.localeCompare(b.title));
  }

  async confirm(): Promise<void> {
    const view = this.view;
    if (!view) return;
    const payment = view.hasConfirmedPayment ? '' : '这个订单还没有确认的收款。';
    if (!(await this.ask.confirm({ title: '确认已收到定金并且合同已签？', message: `${payment}确认后学生账号会显示这所学校的学生资料。`, okText: '确认合同已签' }))) return;
    this.run(this.library.confirmContract(view.applicationId, this.campus), true);
  }

  async undo(): Promise<void> {
    const view = this.view;
    if (!view) return;
    const reason = await this.ask.prompt({ title: '撤销“合同已签”', message: '自动显示的资料会从学生账号消失。', input: { label: '撤销原因' }, okText: '撤销', danger: true });
    if (!reason) return;
    this.run(this.library.undoContract(view.applicationId, reason), true);
  }

  saveCampus(): void {
    if (this.view) this.run(this.library.setCampus(this.view.applicationId, this.campus), true);
  }

  add(): void {
    if (this.view && this.pick) this.run(this.library.grant(this.view.applicationId, this.pick), false);
  }

  async remove(documentId: string): Promise<void> {
    if (this.view && (await this.ask.confirm({ title: '从这位学生的账号移除这份资料？', okText: '移除', danger: true }))) {
      this.run(this.library.removeGrant(this.view.applicationId, documentId), false);
    }
  }

  private run(call: ReturnType<SchoolLibraryService['forApplication']>, notify: boolean): void {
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

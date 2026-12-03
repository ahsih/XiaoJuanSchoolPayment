import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, Input, OnChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { LIBRARY_ACCEPT, libraryErrorText, libraryFileSize } from '../../services/school-library.service';
import { FileDropDirective } from './file-drop.directive';
import { AdminAskService } from './admin-ask.service';

interface SchoolInvoiceFileDTO {
  id: string;
  originalFileName: string;
  sizeBytes: number;
  note?: string;
  uploadedByName?: string;
  uploadedAt: string;
  canDelete: boolean;
}

/**
 * 中介发票 of one order (user decision 2026-12-01, docs/agents/finance.md). The server lets only the order's 主顾问, 管理 and the
 * owner read it; everyone else gets 403 and this panel stays hidden. 助理顾问 and students never see it.
 */
@Component({
  selector: 'app-school-invoice-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, FileDropDirective],
  template: `
    <section class="si" *ngIf="allowed" appFileDrop="self" [fileDropAccept]="accept" [fileDropMaxBytes]="maxBytes" [fileDropDisabled]="busy" (filesSelected)="upload($event)" (fileDropError)="error = $event">
      <h3><mat-icon>receipt</mat-icon>中介发票 <small>学校开给我们的发票；只有本单主顾问和管理能看，助理顾问和学生看不到</small></h3>
      <ul class="si-list" *ngIf="files.length; else none">
        <li *ngFor="let file of files">
          <span class="si-name">{{ file.originalFileName }}<small>{{ size(file.sizeBytes) }} · {{ file.uploadedByName }} 上传 {{ file.uploadedAt | date: 'yyyy-MM-dd HH:mm' }}{{ file.note ? ' · ' + file.note : '' }}</small></span>
          <button type="button" (click)="download(file)" [disabled]="busy"><mat-icon>download</mat-icon>下载</button>
          <button type="button" class="si-delete" *ngIf="file.canDelete" (click)="remove(file)" [disabled]="busy" aria-label="删除这张发票"><mat-icon>delete</mat-icon></button>
        </li>
      </ul>
      <ng-template #none><p class="si-hint">还没有上传中介发票。</p></ng-template>
      <div class="si-upload">
        <input [(ngModel)]="note" maxlength="300" placeholder="说明（可选），例如：学校 12 月账单" aria-label="发票说明" />
        <label class="si-file"><mat-icon>upload_file</mat-icon>上传发票（PDF、图片、Word、Excel，最多 15MB）
          <input type="file" [accept]="accept" [disabled]="busy" />
        </label>
        <small class="file-drop-hint">也可以把发票拖到本栏，或点本栏后按 Ctrl/⌘+V 粘贴</small>
      </div>
      <p class="si-error" *ngIf="error" role="alert">{{ error }}</p>
    </section>
  `,
  styles: [`
    .si { margin-top: 18px; padding: 14px 16px; border: 1px solid #ead9c4; border-radius: 12px; background: #fffcf7; }
    .si h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 10px; font-size: 16px; }
    .si h3 mat-icon { color: #9a5b00; }
    .si h3 small { color: #697782; font-size: 12px; font-weight: 600; }
    .si mat-icon { width: 18px; height: 18px; font-size: 18px; }
    .si button, .si-file { position: relative; display: inline-flex; align-items: center; gap: 4px; padding: 6px 10px; border: 1px solid #d8e0e4; border-radius: 8px; background: #fff; color: #344b43; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .si button:disabled { opacity: .5; cursor: default; }
    .si-file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .si-list { display: grid; gap: 6px; margin: 0 0 10px; padding: 0; list-style: none; }
    .si-list li { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 8px; align-items: center; padding: 8px 10px; border: 1px solid #efe4d4; border-radius: 9px; background: #fff; }
    .si-name { display: grid; min-width: 0; font-weight: 650; overflow-wrap: anywhere; }
    .si-name small { color: #697782; font-weight: 500; }
    .si-delete { color: #b42318; }
    .si-upload { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .si-upload input:not([type=file]) { flex: 1 1 220px; min-width: 0; padding: 7px 10px; border: 1px solid #d8e0e4; border-radius: 8px; font: inherit; font-size: 13px; }
    .si-hint { margin: 0 0 10px; color: #697782; font-size: 13px; }
    .si-upload .file-drop-hint { flex-basis: 100%; }
    .si-error { color: #b42318; font-size: 13px; }
    @media (max-width: 640px) { .si-list li { grid-template-columns: minmax(0, 1fr) auto; } .si-file { white-space: normal; } }
  `],
})
export class SchoolInvoicePanelComponent implements OnChanges {
  private readonly http = inject(HttpClient);
  private readonly ask = inject(AdminAskService);

  @Input({ required: true }) applicationId!: string;

  readonly accept = LIBRARY_ACCEPT;
  readonly maxBytes = 15 * 1024 * 1024;
  readonly size = libraryFileSize;
  allowed = false;
  files: SchoolInvoiceFileDTO[] = [];
  note = '';
  busy = false;
  error = '';

  private get url(): string {
    return `/student-applications/${this.applicationId}/school-invoices`;
  }

  ngOnChanges(): void {
    this.allowed = false;
    this.files = [];
    this.error = '';
    this.http.get<SchoolInvoiceFileDTO[]>(this.url, { headers: this.headers() }).subscribe({
      next: files => {
        this.files = files;
        this.allowed = true;
      },
      error: () => this.allowed = false,
    });
  }

  /** The file button, drag-and-drop and paste arrive here after the type and 15MB checks (FileDropDirective). */
  upload(files: File[]): void {
    const file = files[0];
    if (!file || this.busy) return;
    const form = new FormData();
    form.append('note', this.note.trim());
    form.append('file', file, file.name);
    this.busy = true;
    this.error = '';
    this.http.post<SchoolInvoiceFileDTO>(this.url, form, { headers: this.headers() }).subscribe({
      next: created => {
        this.busy = false;
        this.note = '';
        this.files = [created, ...this.files];
      },
      error: error => {
        this.busy = false;
        this.error = libraryErrorText(error, '上传失败，请稍后再试。');
      },
    });
  }

  download(file: SchoolInvoiceFileDTO): void {
    this.busy = true;
    this.http.get(`${this.url}/${file.id}/file`, { headers: this.headers(), responseType: 'blob' }).subscribe({
      next: blob => {
        this.busy = false;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = file.originalFileName;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      },
      error: () => {
        this.busy = false;
        this.error = '下载失败，请稍后再试。';
      },
    });
  }

  async remove(file: SchoolInvoiceFileDTO): Promise<void> {
    if (!(await this.ask.confirm({ title: `删除发票“${file.originalFileName}”？`, okText: '删除', danger: true }))) return;
    this.busy = true;
    this.http.delete(`${this.url}/${file.id}`, { headers: this.headers() }).subscribe({
      next: () => {
        this.busy = false;
        this.files = this.files.filter(item => item.id !== file.id);
      },
      error: error => {
        this.busy = false;
        this.error = libraryErrorText(error, '删除失败，请稍后再试。');
      },
    });
  }

  private headers(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

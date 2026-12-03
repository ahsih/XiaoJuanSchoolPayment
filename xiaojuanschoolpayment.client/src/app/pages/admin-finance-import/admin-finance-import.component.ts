import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { SchoolDTO } from '../../../interfaces/school.dto';
import { EmployeeDirectoryEntryDTO } from '../../../interfaces/staff-permission.dto';
import { ReceivingAccountService } from '../../../services/receiving-account.service';
import { SchoolService } from '../../../services/school.service';
import { StaffPermissionService } from '../../../services/staff-permission.service';
import { FileDropDirective } from '../../components/file-drop.directive';

interface ImportChoice {
  text: string;
  count: number;
  suggested?: string;
  suggestedLabel?: string;
  choice: string;
}

interface ImportPreview {
  counts: Record<string, number>;
  conflicts: string[];
  warnings: string[];
  schools: ImportChoice[];
  employees: ImportChoice[];
  accounts: ImportChoice[];
  ledgerTotals: Record<string, number>;
}

/**
 * 导入财务总表 (Admin): upload the spreadsheet, check the preview, map every school, person and account spelling, then import in
 * one go with the original LX / OL / LS / BAL numbers. Refused when any number already exists.
 */
@Component({
  selector: 'app-admin-finance-import',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterLink, FileDropDirective],
  templateUrl: './admin-finance-import.component.html',
  styleUrls: ['../admin-finance.css', './admin-finance-import.component.css'],
})
export class AdminFinanceImportComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly schoolService = inject(SchoolService);
  file: File | null = null;
  preview: ImportPreview | null = null;
  result: Record<string, number> | null = null;
  schools: SchoolDTO[] = [];
  employees: EmployeeDirectoryEntryDTO[] = [];
  accounts: string[] = [];
  busy = false;
  error = '';
  readonly keys = Object.keys;
  readonly money = (amount: number) => `¥${amount.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;

  constructor() {
    inject(StaffPermissionService).getDirectory().subscribe({ next: (employees) => (this.employees = employees) });
    inject(ReceivingAccountService).list().subscribe({ next: (accounts) => (this.accounts = accounts.filter((a) => a.active).map((a) => a.name)) });
  }

  ngOnInit(): void {
    this.schoolService.getSchools().subscribe({ next: (schools) => (this.schools = [...schools].sort((a, b) => a.name.localeCompare(b.name))) });
  }

  get unmappedSchools(): number {
    return this.preview?.schools.filter((school) => !school.choice).length ?? 0;
  }

  /** The file button, drag-and-drop and paste arrive here after the .xlsx check (FileDropDirective). */
  onFiles(files: File[]): void {
    if (!files[0]) return;
    this.file = files[0];
    this.confirming = false;
    this.preview = null;
    this.result = null;
    this.error = '';
  }

  runPreview(): void {
    if (!this.file || this.busy) return;
    this.busy = true;
    this.error = '';
    const body = new FormData();
    body.append('file', this.file);
    this.http.post<ImportPreview>('/finance/import/preview', body, { headers: this.headers() }).subscribe({
      next: (preview) => {
        this.busy = false;
        preview.schools.forEach((school) => (school.choice = school.suggested ?? `new:${school.text}`));
        preview.employees.forEach((employee) => (employee.choice = employee.suggested ?? ''));
        preview.accounts.forEach((account) => (account.choice = account.suggested ?? ''));
        this.preview = preview;
      },
      error: (error) => {
        this.busy = false;
        this.error = typeof error?.error === 'string' ? error.error : '预览失败。';
      },
    });
  }

  /** The second step of 确认导入, shown on the page instead of window.confirm (browsers that block dialogs answered it with Cancel). */
  confirming = false;

  commit(confirmed = false): void {
    if (!this.file || !this.preview || this.busy) return;
    if (!confirmed) {
      this.confirming = true;
      return;
    }
    this.confirming = false;
    const mapping = {
      schools: Object.fromEntries(this.preview.schools.map((s) => [s.text, s.choice])),
      employees: Object.fromEntries(this.preview.employees.map((e) => [e.text.trim().toUpperCase(), e.choice || null])),
      accounts: Object.fromEntries(this.preview.accounts.map((a) => [a.text, a.choice || null])),
    };
    const body = new FormData();
    body.append('file', this.file);
    body.append('mapping', JSON.stringify(mapping));
    this.busy = true;
    this.error = '';
    this.http.post<Record<string, number>>('/finance/import/commit', body, { headers: this.headers() }).subscribe({
      next: (result) => {
        this.busy = false;
        this.result = result;
      },
      error: (error) => {
        this.busy = false;
        this.error = typeof error?.error === 'string' ? error.error : '导入失败，没有写入任何数据。';
      },
    });
  }

  private headers(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

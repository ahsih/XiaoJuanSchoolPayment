import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { QUOTE_PAGES, QuotePageEntry } from '../../config/quote-pages';
import { SCHOOL_WORKSPACES } from '../../config/school-workspaces';
import { AuthService } from '../../../services/auth.service';
import { SchoolQuoteAccessEntry, SchoolQuoteAccessService } from '../../../services/school-quote-access.service';

interface QuotePageRow extends QuotePageEntry {
  employeeOnly: boolean;
  updatedBy?: string | null;
  updatedAt?: string | null;
  saving: boolean;
}

/**
 * Employee quote entry (user decision 2026-11-30): every employee opens any school's quote from here; Admin and
 * Manager also switch each page's quote between public and employees only. All pages start public.
 */
@Component({
  selector: 'app-admin-school-quotes',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterModule],
  templateUrl: './admin-school-quotes.component.html',
  styleUrl: './admin-school-quotes.component.css',
})
export class AdminSchoolQuotesComponent implements OnInit {
  private readonly access = inject(SchoolQuoteAccessService);
  readonly canSwitch: boolean;
  rows: QuotePageRow[] = QUOTE_PAGES.map(page => ({ ...page, employeeOnly: false, saving: false }));
  filter = '';
  isLoading = false;
  /** The switches could not be read: their states are unknown, so they cannot be changed until a refresh works. */
  loadFailed = false;
  errorMessage = '';

  constructor(auth: AuthService) {
    const roles = auth.getRoles().map(role => role.toLowerCase());
    this.canSwitch = roles.includes('admin') || roles.includes('manager');
  }

  get visibleRows(): QuotePageRow[] {
    const text = this.filter.trim().toLowerCase();
    return text ? this.rows.filter(row => `${row.name} ${row.region} ${row.path}`.toLowerCase().includes(text)) : this.rows;
  }

  get employeeOnlyCount(): number {
    return this.rows.filter(row => row.employeeOnly).length;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.access.loadForAdmin().subscribe({
      next: entries => {
        this.applyEntries(entries);
        this.loadFailed = false;
        this.isLoading = false;
      },
      error: () => {
        this.loadFailed = true;
        this.isLoading = false;
        this.errorMessage = '读取报价开关失败，下面的状态可能不准确，请稍后点“刷新”重试。';
      },
    });
  }

  /** Schools moved to the school workspace quote inside the back office instead of on the public page. */
  workspaceKey(row: QuotePageRow): string | undefined {
    return SCHOOL_WORKSPACES.find(entry => entry.publicPath === row.path)?.key;
  }

  quoteUrl(row: QuotePageRow): string {
    return `${row.path}#quote`;
  }

  setEmployeeOnly(row: QuotePageRow, employeeOnly: boolean): void {
    if (!this.canSwitch || this.loadFailed || this.isLoading || row.locked || row.saving || row.employeeOnly === employeeOnly) return;
    row.saving = true;
    this.errorMessage = '';
    this.access.set(row.path, employeeOnly).subscribe({
      next: entry => {
        row.employeeOnly = entry.employeeOnly;
        row.updatedBy = entry.updatedBy;
        row.updatedAt = entry.updatedAt;
        row.saving = false;
      },
      error: err => {
        row.saving = false;
        this.errorMessage = err?.error?.message || `${row.name} 的报价开关保存失败，请稍后再试。`;
      },
    });
  }

  private applyEntries(entries: SchoolQuoteAccessEntry[]): void {
    const byPath = new Map(entries.map(entry => [entry.pagePath.toLowerCase(), entry]));
    for (const row of this.rows) {
      const entry = byPath.get(row.path.toLowerCase());
      row.employeeOnly = !row.locked && !!entry?.employeeOnly;
      row.updatedBy = entry?.updatedBy;
      row.updatedAt = entry?.updatedAt;
    }
  }
}

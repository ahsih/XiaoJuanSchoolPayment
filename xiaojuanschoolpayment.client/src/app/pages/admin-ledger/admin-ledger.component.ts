import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { LedgerEntryDTO } from '../../../interfaces/student-order.dto';
import { studentMoney } from '../../../interfaces/student-application.dto';
import { FinanceService } from '../../../services/finance.service';
import { AuthService } from '../../../services/auth.service';

/** 收付款流水 (finance phase 1): one row per confirmed student payment, by month. 顾问 see their own orders' rows. */
@Component({
  selector: 'app-admin-ledger',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterLink],
  templateUrl: './admin-ledger.component.html',
  styleUrl: '../admin-finance.css',
})
export class AdminLedgerComponent implements OnInit {
  private readonly finance = inject(FinanceService);
  readonly seesAll = inject(AuthService).getRoles().some((role) => ['admin', 'manager'].includes(role.toLowerCase()));
  month = currentMonth();
  rows: LedgerEntryDTO[] = [];
  loading = true;
  error = '';
  readonly money = studentMoney;

  get cnyTotal(): number {
    return this.rows.reduce((sum, row) => sum + (this.isOut(row) ? -row.cnyAmount : row.cnyAmount), 0);
  }

  /** Money leaving the company (school payments, refunds, salaries, expenses). */
  isOut(row: LedgerEntryDTO): boolean {
    return ['学校付款', '学生退款', '顾问工资付款', '公司支出'].includes(row.entryType);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (!/^\d{4}-\d{2}$/.test(this.month)) return;
    this.loading = true;
    this.error = '';
    this.finance.ledger(this.month).subscribe({
      next: (rows) => {
        this.rows = rows;
        this.loading = false;
      },
      error: () => {
        this.rows = [];
        this.loading = false;
        this.error = '流水读取失败，请稍后刷新。';
      },
    });
  }
}

export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

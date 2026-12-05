import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { LedgerEntryDTO } from '../../../interfaces/student-order.dto';
import { studentMoney } from '../../../interfaces/student-application.dto';
import { FinanceService } from '../../../services/finance.service';
import { AuthService } from '../../../services/auth.service';
import { downloadCsv } from '../admin-export';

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

  /** Money leaving the company (school and online-partner payments, refunds, salaries, expenses, 代理推荐费; 推荐费退回 comes in). */
  isOut(row: LedgerEntryDTO): boolean {
    return ['学校付款', '合作方付款', '学生退款', '顾问工资付款', '公司支出', '推荐费付款'].includes(row.entryType);
  }

  ngOnInit(): void {
    this.load();
  }

  export(): void {
    downloadCsv(`收付款流水-${this.month}`, ['编号', '日期', '订单', '学生', '学校/项目', '业务', '流水类型', '款项', '金额', '币种', '人民币', '暂估', '汇率', '账户', '对方', '确认人'],
      this.rows.map((r) => [r.number, r.date.slice(0, 10), r.orderNumber, r.studentName, r.schoolName, r.businessType, r.entryType, r.stage, r.amount, r.currencyCode,
        this.isOut(r) ? -r.cnyAmount : r.cnyAmount, r.isEstimate ? '暂估' : '', r.rate, r.account, r.counterparty, r.createdByName]));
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

import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { studentMoney } from '../../../interfaces/student-application.dto';
import { ReferralFeeListDTO, ReferralFeeRowDTO, ReferralService } from '../../../services/referral.service';
import { downloadCsv } from '../admin-export';

/**
 * 推荐费 (user decision 2026-12-01): a referral fee counts in the student's start month and is settled the month after (student starts
 * in November, the fee is paid in December). Each month lists its fees as 待付 or 已付 and earlier unpaid ones as 逾期; 顾问 see their
 * own orders, 管理 all, and only 管理 marks a fee paid.
 */
@Component({
  selector: 'app-admin-referrals',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterLink],
  templateUrl: './admin-referrals.component.html',
  styleUrls: ['../admin-finance.css'],
})
export class AdminReferralsComponent implements OnInit {
  private readonly referrals = inject(ReferralService);
  readonly money = studentMoney;
  month = thisMonth();
  status: 'all' | 'unpaid' | 'paid' = 'all';
  list: ReferralFeeListDTO | null = null;
  loading = true;
  error = '';
  busyId = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (!/^\d{4}-\d{2}$/.test(this.month)) return;
    this.loading = true;
    this.error = '';
    this.referrals.list(this.month, this.status).subscribe({
      next: (list) => {
        this.list = list;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = '推荐费读取失败，请稍后刷新。';
      },
    });
  }

  stateText(row: ReferralFeeRowDTO): string {
    if (row.paid) return '已付';
    if (!row.dueMonth) return '入学日期未定';
    return row.overdue ? `逾期（${row.dueMonth} 应付）` : '待付';
  }

  togglePaid(row: ReferralFeeRowDTO): void {
    const paid = !row.paid;
    const text = paid
      ? `确认已付给 ${row.referrerName} 推荐费 ${this.money(row.referralFee, 'CNY')}（${row.studentName}）？`
      : `把 ${row.studentName} 的推荐费改回未付？`;
    if (!window.confirm(text)) return;
    this.busyId = row.applicationId;
    this.referrals.setPaid(row.applicationId, paid).subscribe({
      next: () => {
        this.busyId = '';
        this.load();
      },
      error: () => {
        this.busyId = '';
        this.error = '保存失败，请稍后再试。';
      },
    });
  }

  export(): void {
    const rows = this.list?.rows ?? [];
    downloadCsv(`推荐费-${this.month}`, ['订单', '学生', '学校', '入学日期', '应付月份', '推荐人', '推荐人电话', '推荐费（人民币）', '状态', '付款日期', '确认人'],
      rows.map((row) => [row.orderNumber, row.studentName, row.schoolName, row.startDate?.slice(0, 10), row.dueMonth, row.referrerName,
        row.referrerPhone, row.referralFee, this.stateText(row), row.paidAt?.slice(0, 10), row.paidByName]));
  }
}

function thisMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

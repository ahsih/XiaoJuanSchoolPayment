import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { PAYROLL_SHEET_IMPORTER, PayrollLineDTO, PayrollMonthDTO, PayrollOverviewDTO, PayrollSummaryDTO } from '../../../interfaces/student-order.dto';
import { AuthService } from '../../../services/auth.service';
import { FinanceService } from '../../../services/finance.service';
import { currentMonth } from '../admin-ledger/admin-ledger.component';
import { downloadCsv } from '../admin-export';
import { ReceivingAccountService } from '../../../services/receiving-account.service';

/**
 * 工资单 (finance phase 2): each employee's unpaid items up to the chosen month (base pay, offline commission, assistant
 * commission, online commission, manual items), every item opening to its order. The owner pays a month (which freezes it) and adds
 * reimbursements or deductions; only Admin (the owner) pays, adjusts or unlocks, and 管理, 顾问 and 助理顾问 see only their own.
 */
@Component({
  selector: 'app-admin-payroll',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterLink],
  templateUrl: './admin-payroll.component.html',
  styleUrls: ['../admin-finance.css', './admin-payroll.component.css'],
})
export class AdminPayrollComponent implements OnInit {
  private readonly finance = inject(FinanceService);
  private readonly roles = inject(AuthService).getRoles().map((role) => role.toLowerCase());
  readonly isAdmin = this.roles.includes('admin');
  /** Salaries are private (user decision 2026-12-02): only the owner sees, pays and adjusts everyone's; 管理 sees only their own. */
  readonly canManage = this.isAdmin;
  /** Payroll is all in yuan, so a compact ¥ keeps the table readable. */
  readonly money = (amount: number) => `${amount < 0 ? '−' : ''}¥${Math.abs(amount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  /** The commission engine writes "学生名：问题"; show the name first and bold, the problem after it (2026-12-04). */
  issueParts(message: string): { name: string; text: string } {
    const cut = message.indexOf('：');
    return cut > 0 && cut <= 20 ? { name: message.slice(0, cut), text: message.slice(cut + 1) } : { name: '', text: message };
  }
  readonly adjustmentKinds = ['报销', '补贴', '代扣', '借款扣回', '其他'];
  month = currentMonth();
  data: PayrollMonthDTO | null = null;
  loading = true;
  error = '';
  busy = false;
  openId: string | null = null;
  adjustment = { kind: '报销', amount: null as number | null, note: '' };
  accounts: string[] = [];
  payAccount = '';
  /** The year at a glance for the open employee (the employee themself when not the owner). */
  overview: PayrollOverviewDTO | null = null;
  readonly sheetImporter = PAYROLL_SHEET_IMPORTER;

  constructor() {
    if (this.canManage) {
      inject(ReceivingAccountService).list().subscribe({ next: (accounts) => (this.accounts = accounts.filter((a) => a.active).map((a) => a.name)) });
    }
  }

  export(): void {
    if (!this.data) return;
    downloadCsv(`工资单-${this.data.month}`, ['员工', '状态', '类别', '项目', '归属月', '金额', '说明'],
      this.data.employees.flatMap((row) => row.lines.map((line) => [row.name, row.status, line.category, line.label, line.month, line.amount, line.detail])));
  }

  get totals() {
    const rows = this.data?.employees ?? [];
    return rows.reduce((sum, row) => sum + row.total, 0);
  }

  ngOnInit(): void {
    this.load();
    if (!this.canManage) this.loadOverview();
  }

  /** Each month's pay for one employee; the owner sees it for the row they open. */
  loadOverview(userId?: string): void {
    this.finance.payrollOverview(userId, Number(this.month.slice(0, 4)) || undefined).subscribe({
      next: (overview) => (this.overview = overview),
      error: () => (this.overview = null),
    });
  }

  pickMonth(month: string): void {
    if (this.month === month) return;
    const year = this.month.slice(0, 4);
    this.month = month;
    this.load();
    if (month.slice(0, 4) !== year) this.loadOverview(this.canManage ? this.overview?.userId : undefined);
  }

  overviewNote(item: PayrollOverviewDTO['months'][number]): string {
    if (item.status === '本月累计') return '本月累计，随报名增加';
    if (item.status === '待发') return '待发';
    return item.fromSheet ? '已发 · 工资表' : `已发 ${(item.paidAt ?? '').slice(5, 10).replace('-', '/')}`;
  }

  load(): void {
    if (!/^\d{4}-\d{2}$/.test(this.month)) return;
    this.loading = true;
    this.error = '';
    this.finance.payroll(this.month).subscribe({
      next: (data) => {
        this.data = data;
        this.loading = false;
        if (!this.canManage && data.employees.length) this.openId = data.employees[0].userId;
      },
      error: () => {
        this.data = null;
        this.loading = false;
        this.error = '工资单读取失败，请稍后刷新。';
      },
    });
  }

  toggle(row: PayrollSummaryDTO): void {
    this.openId = this.openId === row.userId ? null : row.userId;
    if (this.canManage) {
      if (this.openId) this.loadOverview(this.openId);
      else this.overview = null;
    }
    this.adjustment = { kind: '报销', amount: null, note: '' };
  }

  categories(row: PayrollSummaryDTO): { name: string; lines: PayrollLineDTO[]; total: number }[] {
    const names = ['底薪', '线下主顾问提成', '线下助理提成', '线上课程提成', '调整'];
    return names
      .map((name) => {
        const lines = row.lines.filter((line) => line.category === name);
        return { name, lines, total: lines.reduce((sum, line) => sum + line.amount, 0) };
      })
      .filter((group) => group.lines.length);
  }

  pay(row: PayrollSummaryDTO): void {
    const note = row.total < 0 ? `\n合计是负数，这个月实发 0，${this.money(-row.total)} 结转到下个月扣。` : '';
    if (!window.confirm(`确认 ${row.name} ${this.month} 的工资已发 ${this.money(Math.max(0, row.total))}？发出后这个月锁定，只有 Admin 能解锁。${note}`)) return;
    this.run(this.finance.payPayroll(row.userId, this.month, this.payAccount || undefined));
  }

  unlock(row: PayrollSummaryDTO): void {
    if (!window.confirm(`解锁 ${row.name} ${this.month} 的工资？解锁会记录在修改记录里，这个月的项目会重新变成待发。`)) return;
    this.run(this.finance.unlockPayroll(row.userId, this.month));
  }

  addAdjustment(row: PayrollSummaryDTO): void {
    const amount = Number(this.adjustment.amount);
    if (!amount) return;
    this.run(this.finance.addPayrollAdjustment({
      employeeUserId: row.userId,
      month: this.month,
      kind: this.adjustment.kind,
      amount,
      note: this.adjustment.note.trim() || undefined,
    }), () => (this.adjustment = { kind: '报销', amount: null, note: '' }));
  }

  removeAdjustment(line: PayrollLineDTO): void {
    if (!line.adjustmentId || !window.confirm(`删除“${line.label}”？`)) return;
    this.run(this.finance.deletePayrollAdjustment(line.adjustmentId));
  }

  private run(request: Observable<unknown>, after?: () => void): void {
    this.busy = true;
    request.subscribe({
      next: () => {
        this.busy = false;
        after?.();
        this.load();
        if (this.overview) this.loadOverview(this.canManage ? this.overview.userId : undefined);
      },
      error: (error) => {
        this.busy = false;
        window.alert(typeof error?.error === 'string' ? error.error : '操作失败，请稍后重试。');
      },
    });
  }
}

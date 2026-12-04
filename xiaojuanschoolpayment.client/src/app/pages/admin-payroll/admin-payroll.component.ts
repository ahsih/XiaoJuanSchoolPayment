import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import {
  ExpenseClaimDTO, PAYROLL_SHEET_IMPORTER, PayrollLineDTO, PayrollMonthDTO, PayrollOverviewDTO, PayrollSummaryDTO,
} from '../../../interfaces/student-order.dto';
import { FilePreviewService } from '../../components/file-preview.component';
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
  private readonly preview = inject(FilePreviewService);
  notice = '';

  /** A line being disputed (提交异常): by the employee, or by the main consultant for an assistant's line. */
  disputing: PayrollLineDTO | null = null;
  private disputeEmployee: string | undefined;
  disputeForm = { amount: null as number | null, note: '' };
  /** The owner's answer to a dispute. */
  resolving: PayrollLineDTO | null = null;
  private resolveRow: PayrollSummaryDTO | null = null;
  resolveForm = { amount: null as number | null, note: '' };

  /** 报销 (2026-12-04): the owner reviews everyone's, an employee sees and adds their own. */
  claims: ExpenseClaimDTO[] = [];
  showReviewed = false;
  claimForm = this.emptyClaim();

  constructor() {
    if (this.canManage) {
      inject(ReceivingAccountService).list().subscribe({ next: (accounts) => (this.accounts = accounts.filter((a) => a.active).map((a) => a.name)) });
    }
    const query = inject(ActivatedRoute).snapshot.queryParamMap;
    const month = query.get('month');
    if (month && /^\d{4}-\d{2}$/.test(month)) this.month = month;
    if (query.get('claims')) this.showReviewed = false;
  }

  get pendingClaims(): ExpenseClaimDTO[] {
    return this.claims.filter((claim) => claim.status === '待审核');
  }

  get visibleClaims(): ExpenseClaimDTO[] {
    return this.canManage && !this.showReviewed ? this.pendingClaims : this.claims;
  }

  /** Assistant lines on my orders that I have not checked yet. */
  get mainWaiting() {
    return (this.data?.mainChecks ?? []).filter((item) => item.line.mainStatus === '待核对' && !item.line.resolution);
  }

  ownWaiting(row: PayrollSummaryDTO): PayrollLineDTO[] {
    return row.lines.filter((line) => line.needsCheck && line.checkStatus === '待核对' && !line.resolution);
  }

  disputed(line: PayrollLineDTO): boolean {
    return line.checkStatus === '有异议' || line.mainStatus === '有异议';
  }

  checkLabel(row: PayrollSummaryDTO): string {
    switch (row.checkState) {
      case '已核对': return '已核对 · 请核对后发';
      case '有异议': return `有异议 ${row.checkDisputed}`;
      case '待核对': return `待核对 ${row.checkWaiting}`;
      default: return '无需核对';
    }
  }

  /** 已核对 one line: my own, or (with employeeUserId) an assistant's as the order's main consultant. */
  check(line: PayrollLineDTO, status: '已核对', employeeUserId?: string): void {
    this.run(this.finance.checkPayroll(this.month, [{ key: line.key, amount: line.amount, status }], employeeUserId, !!employeeUserId));
  }

  checkAll(row: PayrollSummaryDTO): void {
    const items = this.ownWaiting(row).map((line) => ({ key: line.key, amount: line.amount, status: '已核对' as const }));
    if (!items.length || !window.confirm(`确认这 ${items.length} 项提成的计算都对？`)) return;
    this.run(this.finance.checkPayroll(this.month, items));
  }

  checkAllMain(): void {
    const groups = new Map<string, PayrollLineDTO[]>();
    for (const item of this.mainWaiting) groups.set(item.employeeUserId, [...(groups.get(item.employeeUserId) ?? []), item.line]);
    if (!groups.size || !window.confirm(`确认这 ${this.mainWaiting.length} 项助理提成都对？`)) return;
    for (const [employee, lines] of groups) {
      this.run(this.finance.checkPayroll(this.month, lines.map((line) => ({ key: line.key, amount: line.amount, status: '已核对' as const })), employee, true));
    }
  }

  startDispute(line: PayrollLineDTO, employeeUserId?: string): void {
    this.disputing = line;
    this.disputeEmployee = employeeUserId;
    this.disputeForm = { amount: null, note: '' };
  }

  submitDispute(): void {
    const line = this.disputing;
    const note = this.disputeForm.note.trim();
    if (!line || !note) return;
    const amount = this.disputeForm.amount === null || this.disputeForm.amount === undefined || `${this.disputeForm.amount}` === '' ? null : Number(this.disputeForm.amount);
    this.run(this.finance.checkPayroll(this.month, [{ key: line.key, amount: line.amount, status: '有异议', claimedAmount: amount, note }],
      this.disputeEmployee, !!this.disputeEmployee), () => {
      this.disputing = null;
      this.notice = '异常已提交给老板，答复后会通知你。';
    });
  }

  startResolve(row: PayrollSummaryDTO, line: PayrollLineDTO): void {
    this.resolving = line;
    this.resolveRow = row;
    this.resolveForm = { amount: line.claimedAmount ?? line.mainClaimedAmount ?? null, note: '' };
  }

  submitResolve(): void {
    const line = this.resolving;
    const row = this.resolveRow;
    const note = this.resolveForm.note.trim();
    if (!line || !row || !note) return;
    const correct = this.resolveForm.amount === null || `${this.resolveForm.amount}` === '' ? null : Number(this.resolveForm.amount);
    this.run(this.finance.resolvePayrollCheck({ employeeUserId: row.userId, month: this.month, key: line.key, amount: line.amount, resolution: note, correctAmount: correct }),
      () => (this.resolving = null));
  }

  askCheck(): void {
    this.busy = true;
    this.finance.askPayrollCheck(this.month).subscribe({
      next: (result) => { this.busy = false; this.notice = result.asked ? `已提醒 ${result.asked} 人核对 ${this.month} 工资明细。` : '没有待核对的提成。'; },
      error: () => { this.busy = false; window.alert('发送提醒失败，请稍后重试。'); },
    });
  }

  loadClaims(): void {
    this.finance.expenseClaims().subscribe({ next: (claims) => (this.claims = claims), error: () => (this.claims = []) });
  }

  fileOf(event: Event): File | null {
    return (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  addClaim(): void {
    const form = this.claimForm;
    const amount = Number(form.amount);
    if (!amount || !form.note.trim()) return;
    if (!form.proof && !form.platformOrderNumber.trim()) {
      window.alert('请上传发票或付款截图，或者填写平台订单号。');
      return;
    }
    this.run(this.finance.addExpenseClaim({ ...form, amount }), () => {
      this.claimForm = this.emptyClaim();
      this.notice = '报销已提交，老板批准后随当月工资一起发。';
    });
  }

  reviewClaim(claim: ExpenseClaimDTO, approve: boolean): void {
    const note = approve ? '' : (window.prompt(`退回 ${claim.number} 的原因（员工能看到）：`) ?? '').trim();
    if (!approve && !note) return;
    if (approve && !window.confirm(`批准 ${claim.employeeName} 的${claim.kind}报销 ${this.money(claim.amount)}？批准后随工资一起发。`)) return;
    this.run(this.finance.reviewExpenseClaim(claim.id, approve, note || undefined));
  }

  withdrawClaim(claim: ExpenseClaimDTO): void {
    if (!window.confirm(`撤回 ${claim.number}？`)) return;
    this.run(this.finance.deleteExpenseClaim(claim.id));
  }

  openProof(claim: ExpenseClaimDTO): void {
    this.preview.open(this.finance.expenseClaimProof(claim.id), claim.proofFileName || `${claim.number}-凭证`);
  }

  private emptyClaim() {
    return { kind: '行政', amount: null as number | null, spentOn: new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10), note: '', platformOrderNumber: '', proof: null as File | null };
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
    this.loadClaims();
    if (!this.canManage) this.loadOverview();
  }

  /** Each month's pay for one employee; the owner sees it for the row they open. */
  loadOverview(userId?: string): void {
    this.finance.payrollOverview(userId, Number(this.month.slice(0, 4)) || undefined).subscribe({
      next: (overview) => (this.overview = overview),
      error: () => (this.overview = null),
    });
  }

  /** The year the overview shows, so typing a month of another year reloads it too. */
  shownYear = this.month.slice(0, 4);

  monthChanged(): void {
    const yearChanged = this.month.slice(0, 4) !== this.shownYear;
    if (!this.canManage) this.openId = null;
    this.load();
    if (yearChanged && this.overview) this.loadOverview(this.canManage ? this.overview.userId : undefined);
    this.shownYear = this.month.slice(0, 4);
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
    this.disputing = this.resolving = null;
    this.openId = this.openId === row.userId ? null : row.userId;
    if (this.canManage) {
      if (this.openId) this.loadOverview(this.openId);
      else this.overview = null;
    }
    this.adjustment = { kind: '报销', amount: null, note: '' };
  }

  // ---------- 工资条 (user decision 2026-12-04) ----------
  /** The payslip shown: the employee's own month (the owner can open anyone's to send it). */
  slip: PayrollSummaryDTO | null = null;

  openSlip(row: PayrollSummaryDTO): void {
    this.slip = row;
  }

  /** 打印 / 存为 PDF: the slip alone in a hidden frame, so the page around it is not printed; its title names the PDF. */
  printSlip(): void {
    const slip = this.slip;
    const month = this.data?.month ?? '';
    if (!slip) return;
    const esc = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
    const yuan = this.money;
    const totals = this.slipTotals(slip).map((item) => `<tr${item.strong ? ' class="total"' : ''}><td>${esc(item.label)}</td><td>${yuan(item.value)}</td></tr>`).join('');
    const groups = this.categories(slip).map((group) => `<h3>${esc(group.name)}<span>${yuan(group.total)}</span></h3><ul>${group.lines
      .map((line) => `<li><span>${esc(line.label)}<small>${esc(line.month)}${line.detail ? ' · ' + esc(line.detail) : ''}</small></span><b>${yuan(line.amount)}</b></li>`).join('')}</ul>`).join('');
    const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>工资条 ${esc(month)} ${esc(slip.name)}</title><style>
      body{font-family:"PingFang SC","Microsoft YaHei",sans-serif;color:#1f2a33;margin:24px;font-size:13px}
      header{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #0d6b62;padding-bottom:8px}
      header strong{font-size:18px} p{margin:8px 0;color:#4b5b66}
      table{width:100%;border-collapse:collapse;margin:10px 0 14px} td{padding:5px 8px;border-bottom:1px solid #e4ecec} td:last-child{text-align:right}
      tr.total td{font-weight:700;font-size:15px;border-top:2px solid #1f2a33}
      h3{display:flex;justify-content:space-between;margin:14px 0 4px;font-size:14px;border-bottom:1px solid #cfdcdc;padding-bottom:3px}
      ul{list-style:none;margin:0;padding:0} li{display:flex;justify-content:space-between;gap:12px;padding:4px 0;border-bottom:1px dashed #e4ecec}
      li small{display:block;color:#697782;font-size:11px} li b{white-space:nowrap}
      footer{margin-top:18px;color:#697782;font-size:11px}</style></head><body>
      <header><strong>思达启航 · 工资条</strong><span>${esc(month)}</span></header>
      <p>${esc(slip.name)} · ${esc(this.slipStatus(slip))}</p><table>${totals}</table>${groups}
      <footer>每一项都写了计算方式。本工资条仅供本人核对，请勿外传。生成于 ${new Date().toLocaleString('zh-CN')}</footer></body></html>`;
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    if (!doc || !frame.contentWindow) {
      frame.remove();
      window.print();
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      setTimeout(() => frame.remove(), 2000);
    }, 150);
  }

  slipStatus(slip: PayrollSummaryDTO): string {
    if (slip.status !== '已发') return '待发（以实际发放为准）';
    const day = slip.paidAt ? new Date(slip.paidAt).toLocaleDateString('zh-CN') : '';
    return slip.paidByName === PAYROLL_SHEET_IMPORTER ? '已发（按工资表）' : `已发 ${day}`;
  }

  slipTotals(slip: PayrollSummaryDTO): { label: string; value: number; strong?: boolean }[] {
    const rows = [
      { label: '底薪', value: slip.baseSalary }, { label: '线下提成', value: slip.offlineMain }, { label: '助理提成', value: slip.offlineAssistant },
      { label: '线上提成', value: slip.online }, { label: '调整 / 代扣', value: slip.adjustments }, { label: '报销', value: slip.reimbursements },
    ].filter((row) => Math.abs(row.value) > 0.004);
    rows.push({ label: '应发合计', value: slip.total, strong: true } as { label: string; value: number; strong?: boolean });
    if (slip.status === '已发' && slip.paidAmount != null) rows.push({ label: '实发', value: slip.paidAmount, strong: true } as { label: string; value: number; strong?: boolean });
    return rows;
  }

  categories(row: PayrollSummaryDTO): { name: string; lines: PayrollLineDTO[]; total: number }[] {
    const names = ['底薪', '线下主顾问提成', '线下助理提成', '线上课程提成', '报销', '代扣', '调整'];
    return names
      .map((name) => {
        const lines = row.lines.filter((line) => line.category === name);
        return { name, lines, total: lines.reduce((sum, line) => sum + line.amount, 0) };
      })
      .filter((group) => group.lines.length);
  }

  pay(row: PayrollSummaryDTO): void {
    const unchecked = row.checkState === '有异议' ? `\n还有 ${row.checkDisputed} 项异议没答复。`
      : row.checkState === '待核对' ? `\n还有 ${row.checkWaiting} 项提成员工或主顾问没核对。` : '';
    const note = (row.total < 0 ? `\n合计是负数，这个月实发 0，${this.money(-row.total)} 结转到下个月扣。` : '') + unchecked;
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
        this.loadClaims();
        if (this.overview) this.loadOverview(this.canManage ? this.overview.userId : undefined);
      },
      error: (error) => {
        this.busy = false;
        window.alert(typeof error?.error === 'string' ? error.error : '操作失败，请稍后重试。');
      },
    });
  }
}

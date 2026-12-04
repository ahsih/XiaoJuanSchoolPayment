import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Observable } from 'rxjs';
import { studentCurrencyName, studentMoney } from '../../../interfaces/student-application.dto';
import {
  COMMISSION_ADD_REASONS,
  COMMISSION_TAKE_REASONS,
  CommissionAccountDTO,
  CommissionAccountsDTO,
  CommissionCheckDTO,
  CommissionLineDTO,
  nowParts,
} from '../../../interfaces/money.dto';
import { MoneyService } from '../../../services/money.service';
import { CnyRates, FinanceService } from '../../../services/finance.service';
import { ReceivingAccountService } from '../../../services/receiving-account.service';
import { AdminAskService } from '../../components/admin-ask.service';
import { FileDropDirective } from '../../components/file-drop.directive';
import { downloadCsv } from '../admin-export';

type Panel = 'receipt' | 'transfer' | 'adjust' | 'check' | null;

/**
 * 在校佣金 (user request 2026-12-04): what every school holds for us, per currency, and a statement for each school: which order
 * each amount came from (学生直付学校 minus the school's 中介金额, recorded by itself on confirmation), which order's school fee it
 * paid (or another school's, 代付), what the school sent us or we collected in cash, transfers between schools, adjustments and the
 * school's own statements (对账). The owner, 管理 and 顾问 see it (a 顾问 sees student names only on orders they can see); 助理顾问
 * never. Money moves only for the owner and employees given school payments. Paying a school fee from commission is done in the
 * order's 付学校申请 / 付学校款, which offer this account.
 */
@Component({
  selector: 'app-admin-commission-accounts',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterModule, FileDropDirective],
  templateUrl: './admin-commission-accounts.component.html',
  styleUrls: ['../admin-finance.css', './admin-commission-accounts.component.css'],
})
export class AdminCommissionAccountsComponent implements OnInit {
  private readonly moneyApi = inject(MoneyService);
  private readonly finance = inject(FinanceService);
  private readonly ask = inject(AdminAskService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly money = studentMoney;
  readonly currencyName = studentCurrencyName;
  readonly currencies = ['USD', 'PHP', 'CNY', 'EUR', 'GBP', 'SGD', 'MYR'];
  readonly addReasons = COMMISSION_ADD_REASONS;
  readonly takeReasons = COMMISSION_TAKE_REASONS;
  readonly accept = '.pdf,.png,.jpg,.jpeg,.webp';
  readonly maxBytes = 15 * 1024 * 1024;

  data: CommissionAccountsDTO | null = null;
  loading = true;
  forbidden = false;
  error = '';
  busy = false;
  search = '';
  showEmpty = false;
  selectedKey = '';
  panel: Panel = null;
  rates: CnyRates | null = null;
  bankAccounts: string[] = [];
  proof: File | null = null;

  receipt = this.emptyReceipt();
  transfer = this.emptyTransfer();
  adjust = this.emptyAdjust();
  check = this.emptyCheck();

  constructor() {
    inject(ReceivingAccountService).list().subscribe({ next: (accounts) => (this.bankAccounts = accounts.filter((a) => a.active).map((a) => a.name)), error: () => {} });
    this.finance.cnyRates().subscribe({ next: (rates) => (this.rates = rates), error: () => {} });
  }

  ngOnInit(): void {
    const school = this.route.snapshot.queryParamMap.get('school');
    const currency = this.route.snapshot.queryParamMap.get('currency');
    if (school) this.selectedKey = `${school}|${currency ?? ''}`;
    this.load();
  }

  load(): void {
    this.loading = true;
    this.moneyApi.commissionAccounts().subscribe({
      next: (data) => {
        this.data = data;
        this.loading = false;
        // A link with the school alone opens its first currency.
        if (this.selectedKey && !this.selected) {
          const school = this.selectedKey.split('|')[0];
          const match = data.accounts.find((account) => account.holder === school);
          this.selectedKey = match ? this.key(match) : '';
        }
      },
      error: (error) => {
        this.loading = false;
        this.forbidden = error?.status === 403;
        this.error = this.forbidden ? '' : '在校佣金读取失败，请刷新重试。';
      },
    });
  }

  key(account: CommissionAccountDTO): string {
    return `${account.holder}|${account.currencyCode}`;
  }

  get accounts(): CommissionAccountDTO[] {
    const words = this.search.trim().toLowerCase();
    return (this.data?.accounts ?? []).filter((account) =>
      (this.showEmpty || account.remaining !== 0 || account.pending.length > 0 || this.key(account) === this.selectedKey)
      && (!words || account.holder.toLowerCase().includes(words)));
  }

  get hiddenEmpty(): number {
    return (this.data?.accounts ?? []).filter((account) => account.remaining === 0 && !account.pending.length).length;
  }

  get selected(): CommissionAccountDTO | null {
    return this.data?.accounts.find((account) => this.key(account) === this.selectedKey) ?? null;
  }

  /** What every school holds, per currency, and its yuan value at today's rate. */
  get totals(): { currencyCode: string; amount: number; pending: number }[] {
    const map = new Map<string, { currencyCode: string; amount: number; pending: number }>();
    for (const account of this.data?.accounts ?? []) {
      const row = map.get(account.currencyCode) ?? { currencyCode: account.currencyCode, amount: 0, pending: 0 };
      row.amount += account.remaining;
      row.pending += account.pendingAmount;
      map.set(account.currencyCode, row);
    }
    return [...map.values()].filter((row) => row.amount !== 0 || row.pending > 0);
  }

  get totalCny(): number | null {
    if (!this.rates) return null;
    let sum = 0;
    for (const row of this.totals) {
      const rate = this.rates.cnyPer[row.currencyCode];
      if (!rate) return null;
      sum += row.amount * rate;
    }
    return Math.round(sum);
  }

  cny(amount: number, currency: string): number | null {
    const rate = this.rates?.cnyPer[currency];
    return rate ? Math.round(amount * rate * 100) / 100 : null;
  }

  lastCheck(account: CommissionAccountDTO): CommissionCheckDTO | null {
    return account.checks[0] ?? null;
  }

  select(account: CommissionAccountDTO): void {
    const key = this.key(account);
    this.selectedKey = this.selectedKey === key ? '' : key;
    this.panel = null;
    this.error = '';
    this.router.navigate([], { relativeTo: this.route, queryParams: this.selectedKey ? { school: account.holder, currency: account.currencyCode } : {}, replaceUrl: true });
    if (this.selectedKey) setTimeout(() => document.getElementById('statement')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  /** Newest first on screen; the server keeps them oldest first with the running balance. */
  lines(account: CommissionAccountDTO): CommissionLineDTO[] {
    return [...account.lines].reverse();
  }

  trackAccount = (_: number, account: CommissionAccountDTO) => this.key(account);
  trackLine = (_: number, line: CommissionLineDTO) => line.key;

  open(panel: Panel): void {
    this.panel = this.panel === panel ? null : panel;
    this.proof = null;
    this.error = '';
    const account = this.selected;
    if (!account) return;
    if (panel === 'receipt') {
      this.receipt = this.emptyReceipt();
      this.receipt.amount = account.remaining > 0 ? account.remaining : null;
      this.receipt.collectedBy = this.data?.currentUserName ?? '';
      this.estimateReceipt();
    }
    if (panel === 'transfer') this.transfer = { ...this.emptyTransfer(), toCurrencyCode: account.currencyCode };
    if (panel === 'adjust') this.adjust = this.emptyAdjust();
    if (panel === 'check') this.check = this.emptyCheck();
  }

  // ----- 到账 / 现金领取 -----

  estimateReceipt(): void {
    const r = this.receipt;
    const account = this.selected;
    if (!account) return;
    const currency = r.otherCurrency ? r.receivedCurrencyCode : account.currencyCode;
    const amount = Number(r.otherCurrency ? r.receivedAmount : r.amount);
    r.cnyAmount = amount > 0 ? this.cny(amount, currency) : null;
  }

  saveReceipt(): void {
    const account = this.selected;
    const r = this.receipt;
    if (!account) return;
    if (!(Number(r.amount) > 0) || !(Number(r.cnyAmount) > 0) || !r.date) {
      this.error = r.method === '现金' ? '请填写抵扣的在校佣金金额、折合人民币和领取日期。' : '请填写金额、到账人民币和日期。';
      return;
    }
    if (r.method === '现金' && !r.collectedBy.trim()) {
      this.error = '请填写是谁去学校领的现金。';
      return;
    }
    if (r.otherCurrency && !(Number(r.receivedAmount) > 0)) {
      this.error = '请填写实际收到的金额。';
      return;
    }
    if (!this.proof) {
      this.error = r.method === '现金' ? '请上传现金签收单或照片。' : '请上传到账凭证（银行回单或截图）。';
      return;
    }
    this.run(this.moneyApi.addCommissionReceipt({
      holder: account.holder,
      currencyCode: account.currencyCode,
      amount: Number(r.amount),
      cnyAmount: Number(r.cnyAmount),
      receivedAt: `${r.date}T${r.time || '00:00'}`,
      account: r.method === '现金' ? null : r.account || null,
      note: r.note.trim() || null,
      method: r.method,
      collectedBy: r.method === '现金' ? r.collectedBy.trim() : null,
      receivedCurrencyCode: r.otherCurrency ? r.receivedCurrencyCode : null,
      receivedAmount: r.otherCurrency ? Number(r.receivedAmount) : null,
    }, this.proof));
  }

  // ----- 转到其他学校 -----

  get transferTargets(): string[] {
    const from = this.selected?.holder;
    return (this.data?.schools ?? []).filter((name) => name !== from || this.transfer.toCurrencyCode !== this.selected?.currencyCode);
  }

  saveTransfer(): void {
    const account = this.selected;
    const t = this.transfer;
    if (!account) return;
    const sameCurrency = t.toCurrencyCode === account.currencyCode;
    if (!t.toHolder || !(Number(t.fromAmount) > 0) || !t.date || (!sameCurrency && !(Number(t.toAmount) > 0))) {
      this.error = sameCurrency ? '请选择收款学校，填写金额和日期。' : '请选择收款学校，填写转出金额、对方收到的金额和日期。';
      return;
    }
    this.run(this.moneyApi.addCommissionTransfer({
      fromHolder: account.holder,
      fromCurrencyCode: account.currencyCode,
      fromAmount: Number(t.fromAmount),
      toHolder: t.toHolder,
      toCurrencyCode: t.toCurrencyCode,
      toAmount: sameCurrency ? null : Number(t.toAmount),
      date: t.date,
      note: t.note.trim() || null,
    }, this.proof));
  }

  // ----- 调整 -----

  get adjustReasons(): readonly string[] {
    return this.adjust.direction === 'add' ? this.addReasons : this.takeReasons;
  }

  pickDirection(): void {
    this.adjust.reason = this.adjustReasons[0];
    this.estimateAdjust();
  }

  /** An addition keeps its yuan value (today's rate), so a school fee it pays later has a yuan cost. */
  estimateAdjust(): void {
    const account = this.selected;
    const amount = Number(this.adjust.amount);
    this.adjust.cnyAmount = account && amount > 0 && this.adjust.direction === 'add' ? this.cny(amount, account.currencyCode) : null;
  }

  saveAdjust(): void {
    const account = this.selected;
    const a = this.adjust;
    if (!account) return;
    if (!(Number(a.amount) > 0) || !a.date || !a.note.trim()) {
      this.error = '请填写金额、日期和原因。';
      return;
    }
    const sign = a.direction === 'add' ? 1 : -1;
    this.run(this.moneyApi.addCommissionAdjustment({
      holder: account.holder,
      currencyCode: account.currencyCode,
      amount: sign * Number(a.amount),
      date: a.date,
      reason: a.reason,
      note: a.note.trim(),
      studentApplicationId: a.orderId || null,
      cnyAmount: a.direction === 'add' && account.currencyCode !== 'CNY' && Number(a.cnyAmount) > 0 ? Number(a.cnyAmount) : null,
    }));
  }

  // ----- 对账 -----

  saveCheck(): void {
    const account = this.selected;
    const c = this.check;
    if (!account) return;
    if (c.schoolAmount == null || `${c.schoolAmount}` === '' || !c.date) {
      this.error = '请填写学校对账单的日期和学校说的余额。';
      return;
    }
    this.run(this.moneyApi.addCommissionCheck({
      holder: account.holder, currencyCode: account.currencyCode, date: c.date, schoolAmount: Number(c.schoolAmount), note: c.note.trim() || null,
    }, this.proof));
  }

  async deleteCheck(check: CommissionCheckDTO): Promise<void> {
    if (!(await this.ask.confirm({ title: `删除 ${check.date.slice(0, 10)} 的对账记录？`, message: '只删这条对账记录，余额不变。', okText: '删除', danger: true }))) return;
    this.run(this.moneyApi.deleteCommissionCheck(check.id));
  }

  // ----- lines -----

  async remove(line: CommissionLineDTO): Promise<void> {
    if (!line.deleteKind || !line.deleteId) return;
    const what = { receipt: '这笔到账（对应的收付款流水会一起删除）', transfer: '这笔转校（两所学校的记录一起撤销）', adjustment: '这笔调整' }[line.deleteKind];
    if (!(await this.ask.confirm({ title: `删除${what}？`, message: `${line.kind} ${studentMoney(Math.abs(line.amount), this.selected?.currencyCode ?? 'USD')}，修改记录会保留。`, okText: '删除', danger: true }))) return;
    const request = line.deleteKind === 'receipt' ? this.moneyApi.deleteCommissionReceipt(line.deleteId)
      : line.deleteKind === 'transfer' ? this.moneyApi.deleteCommissionTransfer(line.deleteId)
        : this.moneyApi.deleteCommissionAdjustment(line.deleteId);
    this.run(request);
  }

  openProof(url: string, fileName?: string | null): void {
    this.moneyApi.openProof(url, fileName);
  }

  isIn(line: CommissionLineDTO): boolean {
    return line.amount > 0;
  }

  exportStatement(): void {
    const account = this.selected;
    if (!account) return;
    downloadCsv(`在校佣金-${account.holder}-${account.currencyCode}.csv`,
      ['日期', '类型', '订单', '学生', '相关学校', '说明', `金额（${this.currencyName(account.currencyCode)}）`, '余额', '流水号', '登记人'],
      account.lines.map((line) => [line.date.slice(0, 10), line.kind, line.orderNumber, line.otherConsultant ? '其他顾问的学生' : line.studentName,
        line.otherSchool, line.detail, line.amount, line.balance, line.ledgerNumber, line.createdByName]));
  }

  exportSummary(): void {
    downloadCsv('在校佣金-各学校.csv', ['学校', '币种', '还在学校', '累计进', '累计出', '待记入', '最近变动', '最近对账', '学校对账金额'],
      (this.data?.accounts ?? []).map((account) => {
        const check = this.lastCheck(account);
        return [account.holder, this.currencyName(account.currencyCode), account.remaining, account.totalIn, account.totalOut, account.pendingAmount,
          account.lastDate?.slice(0, 10), check?.date.slice(0, 10), check?.schoolAmount];
      }));
  }

  private run(request: Observable<unknown>): void {
    this.busy = true;
    this.error = '';
    request.subscribe({
      next: () => {
        this.busy = false;
        this.panel = null;
        this.proof = null;
        this.load();
      },
      error: (error) => {
        this.busy = false;
        this.error = typeof error?.error === 'string' ? error.error : '保存失败，请稍后重试。';
      },
    });
  }

  private emptyReceipt() {
    const now = nowParts();
    return {
      method: '银行转账' as '银行转账' | '现金', amount: null as number | null, otherCurrency: false, receivedCurrencyCode: 'PHP',
      receivedAmount: null as number | null, cnyAmount: null as number | null, date: now.date, time: now.time, account: '', collectedBy: '', note: '',
    };
  }

  private emptyTransfer() {
    return { toHolder: '', fromAmount: null as number | null, toCurrencyCode: 'USD', toAmount: null as number | null, date: nowParts().date, note: '' };
  }

  private emptyAdjust() {
    return {
      direction: 'take' as 'add' | 'take', reason: COMMISSION_TAKE_REASONS[0] as string, amount: null as number | null, orderId: '',
      cnyAmount: null as number | null, date: nowParts().date, note: '',
    };
  }

  private emptyCheck() {
    return { date: nowParts().date, schoolAmount: null as number | null, note: '' };
  }
}

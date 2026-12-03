import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { studentCurrencyName, studentMoney } from '../../interfaces/student-application.dto';
import { FinanceBalanceDTO, SchoolPaymentDTO } from '../../interfaces/student-order.dto';
import { CnyRates, FinanceService } from '../../services/finance.service';
import { ReceivingAccountService } from '../../services/receiving-account.service';
import { SchoolPaymentRequestDTO } from '../../interfaces/money.dto';
import { SchoolPaymentRequestsComponent } from './school-payment-requests.component';

/**
 * 付学校款 for one offline order (finance phase 2). Since 2026-12-03 (user decision) the owner, 管理 and the order's 主顾问 see it; the
 * 主顾问 asks for payments with 付学校申请, and only the owner, or an employee the owner opened 付学校款 to, pays (canPay). The original amount is required; a foreign-currency payment carries a
 * yuan estimate at today's live rate (暂估) until the actual deduction is filled in. A 尾款 or 全款 payment means the school is paid
 * in full, which lets the order's final commission be computed.
 */
@Component({
  selector: 'app-school-payments-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, SchoolPaymentRequestsComponent],
  template: `
    <section class="sp" *ngIf="allowed">
      <h3><mat-icon>account_balance</mat-icon>付学校款 <small>老板、管理和主顾问能看到；由老板付款，登记尾款或全款后才算最终提成</small></h3>
      <app-school-payment-requests #requests [applicationId]="applicationId" [schoolId]="schoolId" [canPay]="canPay"
        [canManageAccounts]="canManage" (pay)="startPay($event)"></app-school-payment-requests>
      <p class="sp-hint" *ngIf="loading">正在读取…</p>
      <ul class="sp-list" *ngIf="!loading && payments.length">
        <li *ngFor="let payment of payments">
          <div>
            <strong>{{ payment.stage }} {{ money(payment.amount, payment.currencyCode) }}</strong>
            <small>{{ payment.date | date: 'yyyy-MM-dd' }} · {{ payment.balanceNumber ? '余额抵扣 ' + payment.balanceNumber : (payment.account || '未填账户') + ' · 流水 ' + payment.ledgerNumber }}{{ payment.note ? ' · ' + payment.note : '' }}</small>
          </div>
          <div class="sp-cny" *ngIf="canPay && payment.currencyCode !== 'CNY'">
            <span *ngIf="payment.cnyActual != null">实扣 {{ money(payment.cnyActual, 'CNY') }}</span>
            <span *ngIf="payment.cnyActual == null" class="estimate">暂估 {{ money(payment.cnyEstimate, 'CNY') }}</span>
            <input type="number" min="0" [(ngModel)]="actualDrafts[payment.id]" placeholder="实际扣款（元）" [attr.aria-label]="'实际扣款人民币'" />
            <button type="button" (click)="saveActual(payment)" [disabled]="busy || !actualDrafts[payment.id]">保存实扣</button>
          </div>
          <button type="button" class="sp-delete" *ngIf="canPay" (click)="remove(payment)" [disabled]="busy" aria-label="删除这笔付学校款"><mat-icon>delete</mat-icon></button>
        </li>
      </ul>
      <p class="sp-hint" *ngIf="!loading && !payments.length">还没有登记付学校款。</p>
      <div class="sp-bill" *ngIf="canManage" (keydown.enter)="$event.preventDefault()">
        <span>学校账单应付</span>
        <input type="number" min="0" [(ngModel)]="bill.amount" placeholder="按学校账单" aria-label="学校账单应付金额" />
        <select [(ngModel)]="bill.currencyCode" aria-label="学校账单币种"><option *ngFor="let code of currencies" [value]="code">{{ currencyName(code) }}</option></select>
        <button type="button" (click)="saveBill()" [disabled]="busy">保存账单</button>
        <small>和已付的学校款差超过约 1 美元时，会进异常待办。</small>
      </div>
      <p class="sp-paying" *ngIf="canPay && paying">
        <mat-icon>info</mat-icon>
        <span>正在按申请付款：{{ paying.stage }} {{ money(paying.amount, paying.currencyCode) }} · {{ paying.payeeAccountSnapshot.split('\n').slice(0, 3).join(' · ') }}</span>
        <button type="button" (click)="cancelPay()">不按申请</button>
      </p>
      <div class="sp-form" *ngIf="canPay" (keydown.enter)="$event.preventDefault()">
        <label>日期<input type="date" [(ngModel)]="draft.date" /></label>
        <label>款项
          <select [(ngModel)]="draft.stage"><option *ngFor="let stage of stages" [value]="stage">{{ stage }}</option></select>
        </label>
        <label>金额<input type="number" min="0" [(ngModel)]="draft.amount" (ngModelChange)="estimate()" /></label>
        <label>币种
          <select [(ngModel)]="draft.currencyCode" (ngModelChange)="estimate()"><option *ngFor="let code of currencies" [value]="code">{{ currencyName(code) }}</option></select>
        </label>
        <label *ngIf="draft.currencyCode !== 'CNY'">暂估人民币<input type="number" min="0" [(ngModel)]="draft.cnyEstimate" /></label>
        <label *ngIf="draft.currencyCode !== 'CNY'">实际扣款（已知时填）<input type="number" min="0" [(ngModel)]="draft.cnyActual" /></label>
        <label>付款来源
          <select [(ngModel)]="draft.balanceId" aria-label="付款来源">
            <option value="">现金付款</option>
            <option *ngFor="let balance of usableBalances" [value]="balance.id">余额抵扣 {{ balance.number }} · {{ balance.holder }}（剩 {{ money(balance.remaining, balance.currencyCode) }}）</option>
          </select>
        </label>
        <label *ngIf="!draft.balanceId">付款账户
          <select *ngIf="accounts.length; else freeAccount" [(ngModel)]="draft.account"><option value="">请选择</option><option *ngFor="let name of accounts" [value]="name">{{ name }}</option></select>
          <ng-template #freeAccount><input [(ngModel)]="draft.account" maxlength="150" /></ng-template>
        </label>
        <label class="wide">备注<input [(ngModel)]="draft.note" maxlength="500" /></label>
        <button type="button" class="sp-add" (click)="add()" [disabled]="busy">登记付学校款</button>
      </div>
      <p class="sp-hint" *ngIf="rates && draft.currencyCode !== 'CNY'">暂估按 {{ rates.date }} 的实时汇率，实际扣款知道后再补。</p>
      <p class="sp-error" *ngIf="error" role="alert">{{ error }}</p>
    </section>
  `,
  styles: [`
    .sp { margin-top: 18px; padding: 14px 16px; border: 1px solid #dfe7e3; border-radius: 12px; background: #fbfcfc; }
    .sp h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 10px; font-size: 16px; }
    .sp h3 mat-icon { color: #007a59; }
    .sp h3 small { color: #697782; font-size: 12px; font-weight: 600; }
    .sp-list { display: grid; gap: 8px; margin: 0 0 12px; padding: 0; list-style: none; }
    .sp-list li { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 10px; align-items: center; padding: 10px 12px; border: 1px solid #e8ecee; border-radius: 10px; background: #fff; }
    .sp-list small { display: block; color: #697782; font-size: 12px; }
    .sp-cny { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; }
    .sp-cny input { width: 120px; }
    .estimate { color: #9a4a12; font-weight: 700; }
    .sp-bill { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 12px; padding-bottom: 12px; border-bottom: 1px dashed #d8e0e4; font-size: 13px; font-weight: 700; color: #4b5b66; }
    .sp-bill input, .sp-bill select { width: 130px; }
    .sp-bill small { flex-basis: 100%; color: #697782; font-weight: 500; }
    .sp-form { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; align-items: end; }
    .sp-form label { display: grid; gap: 4px; color: #4b5b66; font-size: 13px; font-weight: 700; }
    .sp-form .wide { grid-column: span 2; }
    .sp input, .sp select { width: 100%; min-height: 36px; box-sizing: border-box; padding: 6px 9px; border: 1px solid #d8e0e4; border-radius: 8px; font: inherit; background: #fff; }
    .sp button { padding: 7px 12px; border: 1px solid #006b4f; border-radius: 8px; background: #fff; color: #006b4f; font: inherit; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .sp button.sp-add { background: #006b4f; color: #fff; }
    .sp button:disabled { opacity: .5; cursor: default; }
    .sp button.sp-delete { display: inline-grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 0; color: #697782; background: transparent; }
    .sp-hint { margin: 8px 0 0; color: #697782; font-size: 12px; }
    .sp-paying { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 10px; padding: 8px 10px; border-radius: 8px; background: #e8eefc; color: #2d3f86; font-size: 13px; font-weight: 600; }
    .sp-paying mat-icon { width: 18px; height: 18px; font-size: 18px; }
    .sp-paying span { flex: 1 1 240px; overflow-wrap: anywhere; }
    .sp-error { margin: 8px 0 0; color: #b42318; }
    @media (max-width: 640px) { .sp-list li { grid-template-columns: 1fr auto; } .sp-cny { grid-column: 1 / -1; } .sp-form .wide { grid-column: auto; } }
  `],
})
export class SchoolPaymentsPanelComponent implements OnChanges {
  private readonly finance = inject(FinanceService);
  private readonly receivingAccounts = inject(ReceivingAccountService);
  @Input({ required: true }) applicationId!: string;
  @Input({ required: true }) schoolId!: string;
  /** The owner, or an employee given 付学校款 (MoneyRights): pays, corrects and deletes school payments. */
  @Input() canPay = false;
  /** 管理 and the owner: the school bill and the default school account. */
  @Input() canManage = false;
  @ViewChild('requests') requestsPanel?: SchoolPaymentRequestsComponent;
  /** Hidden until the server lets this employee read the order's school payments. */
  allowed = false;
  /** The 付学校申请 being paid with the form, if any. */
  paying: SchoolPaymentRequestDTO | null = null;

  readonly stages = ['定金', '尾款', '全款', '违约金', '其他'];
  readonly currencies = ['USD', 'PHP', 'CNY', 'EUR', 'GBP', 'SGD', 'MYR'];
  readonly money = studentMoney;
  payments: SchoolPaymentDTO[] = [];
  balances: FinanceBalanceDTO[] = [];
  bill = { amount: null as number | null, currencyCode: 'USD' };
  accounts: string[] = [];
  rates: CnyRates | null = null;
  actualDrafts: Record<string, number | null> = {};
  loading = true;
  busy = false;
  error = '';
  draft = this.empty();

  private payerDataLoaded = false;

  ngOnChanges(): void {
    this.paying = null;
    this.load();
    if (this.canPay && !this.payerDataLoaded) {
      this.payerDataLoaded = true;
      this.receivingAccounts.list().subscribe({ next: (accounts) => (this.accounts = accounts.filter((a) => a.active).map((a) => a.name)) });
      this.finance.cnyRates().subscribe({ next: (rates) => (this.rates = rates) });
      this.finance.balances().subscribe({ next: (balances) => (this.balances = balances), error: () => (this.balances = []) });
    }
    if (this.canManage) {
      this.finance.schoolBill(this.applicationId).subscribe({
        next: (bill) => (this.bill = { amount: bill.amount ?? null, currencyCode: bill.currencyCode ?? 'USD' }),
      });
    }
  }

  /** Fills the form from a 付学校申请; saving it marks the request paid. */
  startPay(request: SchoolPaymentRequestDTO): void {
    this.paying = request;
    this.draft = { ...this.empty(), stage: request.stage, amount: request.amount, currencyCode: request.currencyCode };
    this.estimate();
  }

  cancelPay(): void {
    this.paying = null;
    this.draft = this.empty();
  }

  /** Open balances in the payment's currency with money left (余额抵扣). */
  get usableBalances(): FinanceBalanceDTO[] {
    return this.balances.filter((b) => !b.closed && b.remaining > 0 && b.currencyCode === this.draft.currencyCode);
  }

  saveBill(): void {
    const amount = this.bill.amount == null || `${this.bill.amount}` === '' ? null : Number(this.bill.amount);
    this.run(this.finance.setSchoolBill(this.applicationId, amount, this.bill.currencyCode));
  }

  readonly currencyName = studentCurrencyName;

  load(): void {
    this.loading = true;
    this.finance.schoolPayments(this.applicationId).subscribe({
      next: (payments) => {
        this.allowed = true;
        this.payments = payments;
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        // 403: 助理顾问, or a 顾问 who is not this order's 主顾问.
        this.allowed = error?.status !== 403;
        this.error = this.allowed ? '付学校款读取失败。' : '';
      },
    });
  }

  estimate(): void {
    const rate = this.rates?.cnyPer[this.draft.currencyCode];
    const amount = Number(this.draft.amount);
    this.draft.cnyEstimate = rate && amount > 0 ? Math.round(amount * rate * 100) / 100 : null;
  }

  add(): void {
    const amount = Number(this.draft.amount);
    if (!(amount > 0) || !this.draft.date) {
      this.error = '请填写日期和金额。';
      return;
    }
    this.run(this.finance.addSchoolPayment({
      studentApplicationId: this.applicationId,
      date: this.draft.date,
      stage: this.draft.stage,
      amount,
      currencyCode: this.draft.currencyCode,
      cnyEstimate: this.draft.cnyEstimate ?? undefined,
      rateDate: this.draft.currencyCode === 'CNY' ? undefined : this.rates?.date,
      cnyActual: this.draft.cnyActual ?? undefined,
      account: this.draft.balanceId ? undefined : this.draft.account || undefined,
      note: this.draft.note.trim() || undefined,
      financeBalanceId: this.draft.balanceId || undefined,
      schoolPaymentRequestId: this.paying?.id,
    }), () => {
      this.draft = this.empty();
      this.paying = null;
      this.requestsPanel?.load();
      this.finance.balances().subscribe({ next: (balances) => (this.balances = balances) });
    });
  }

  saveActual(payment: SchoolPaymentDTO): void {
    const actual = Number(this.actualDrafts[payment.id]);
    if (!(actual > 0)) return;
    this.run(this.finance.updateSchoolPayment({ ...payment, cnyActual: actual }), () => delete this.actualDrafts[payment.id]);
  }

  remove(payment: SchoolPaymentDTO): void {
    if (!window.confirm(`删除这笔付学校款（${payment.stage} ${studentMoney(payment.amount, payment.currencyCode)}）？对应的流水 ${payment.ledgerNumber} 也会删除，修改记录会保留。`)) return;
    this.run(this.finance.deleteSchoolPayment(payment.id));
  }

  private run(request: import('rxjs').Observable<unknown>, after?: () => void): void {
    this.busy = true;
    this.error = '';
    request.subscribe({
      next: () => {
        this.busy = false;
        after?.();
        this.load();
      },
      error: (error) => {
        this.busy = false;
        this.error = typeof error?.error === 'string' ? error.error : '保存失败，请稍后重试。';
      },
    });
  }

  private empty() {
    const today = new Date();
    const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    return { date: day, stage: '尾款', amount: null as number | null, currencyCode: 'USD', cnyEstimate: null as number | null, cnyActual: null as number | null, account: '', note: '', balanceId: '' };
  }
}

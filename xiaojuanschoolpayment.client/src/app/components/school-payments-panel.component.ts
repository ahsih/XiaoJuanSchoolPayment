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
import { FileDropDirective } from './file-drop.directive';
import { MoneyService } from '../../services/money.service';
import { AdminAskService } from './admin-ask.service';

/**
 * 付学校款 for one offline order (finance phase 2). Since 2026-12-03 (user decision) the owner, 管理 and the order's 主顾问 see it; the
 * 主顾问 asks for payments with 付学校申请, and only the owner, or an employee the owner opened 付学校款 to, pays (canPay). The original amount is required; a foreign-currency payment carries a
 * yuan estimate at today's live rate (暂估) until the actual deduction is filled in. A 尾款 or 全款 payment means the school is paid
 * in full, which lets the order's final commission be computed.
 */
@Component({
  selector: 'app-school-payments-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, SchoolPaymentRequestsComponent, FileDropDirective],
  template: `
    <section class="sp" *ngIf="allowed">
      <h3><mat-icon>account_balance</mat-icon>付学校款 <small>老板、管理和主顾问能看到；由老板付款，登记尾款或全款后才算最终提成</small></h3>
      <app-school-payment-requests #requests [applicationId]="applicationId" [schoolId]="schoolId" [canPay]="canPay"
        [canManageAccounts]="canManage" (pay)="startPay($event)" (changed)="loadBill()"></app-school-payment-requests>
      <p class="sp-hint" *ngIf="loading">正在读取…</p>
      <ul class="sp-list" *ngIf="!loading && payments.length">
        <li *ngFor="let payment of payments">
          <div>
            <strong>{{ payment.stage }} {{ money(abs(payment.amount), payment.currencyCode) }}<em *ngIf="payment.amount < 0" class="sp-in">退回我们</em></strong>
            <small>{{ payment.date | date: 'yyyy-MM-dd' }} · {{ payment.balanceNumber ? '余额抵扣 ' + payment.balanceNumber : (payment.account || '未填账户') + ' · 流水 ' + payment.ledgerNumber }}{{ payment.note ? ' · ' + payment.note : '' }}</small>
          </div>
          <div class="sp-cny" *ngIf="canPay && payment.currencyCode !== 'CNY'">
            <span *ngIf="payment.cnyActual != null">{{ payment.amount < 0 ? '实收' : '实扣' }} {{ money(abs(payment.cnyActual), 'CNY') }}</span>
            <span *ngIf="payment.cnyActual == null" class="estimate">暂估 {{ money(abs(payment.cnyEstimate), 'CNY') }}</span>
            <input type="number" min="0" [(ngModel)]="actualDrafts[payment.id]" [placeholder]="payment.amount < 0 ? '实际到账（元）' : '实际扣款（元）'" [attr.aria-label]="'实际人民币'" />
            <button type="button" (click)="saveActual(payment)" [disabled]="busy || !actualDrafts[payment.id]">保存实扣</button>
          </div>
          <div class="sp-proof-row">
            <button type="button" *ngIf="payment.proofUrl" (click)="openProof(payment)"><mat-icon>receipt_long</mat-icon>凭证</button>
            <label class="sp-file" *ngIf="canPay && !payment.balanceNumber" appFileDrop="self" [fileDropAccept]="accept" [fileDropMaxBytes]="maxBytes" [fileDropDisabled]="busy" (filesSelected)="replaceProof(payment, $event)" (fileDropError)="error = $event">
              <mat-icon>upload_file</mat-icon>{{ payment.proofUrl ? '换凭证' : '补凭证' }}<input type="file" [accept]="accept" [disabled]="busy" />
            </label>
            <span class="sp-missing" *ngIf="!payment.proofUrl && !payment.balanceNumber">缺凭证</span>
          </div>
          <button type="button" class="sp-delete" *ngIf="canPay" (click)="remove(payment)" [disabled]="busy" aria-label="删除这笔付学校款"><mat-icon>delete</mat-icon></button>
        </li>
      </ul>
      <p class="sp-hint" *ngIf="!loading && !payments.length">还没有登记付学校款。</p>
      <div class="sp-bill" *ngIf="canManage" (keydown.enter)="$event.preventDefault()">
        <ng-container *ngIf="!billEditing; else billForm">
          <span>学校账单应付 <b>{{ bill.amount != null ? money(bill.amount, bill.currencyCode) : '还没有' }}</b></span>
          <span *ngIf="bill.amount != null">已付 <b>{{ money(paidInBillCurrency, bill.currencyCode) }}</b> · 还要付
            <b [class.sp-owe]="bill.amount - paidInBillCurrency > 1">{{ money(max0(bill.amount - paidInBillCurrency), bill.currencyCode) }}</b></span>
          <button type="button" class="sp-link" (click)="billEditing = true">手动改</button>
          <small>提交付款申请时按发票金额自动合计，不用另外填；和已付的学校款差超过约 1 美元时，会进异常待办。</small>
        </ng-container>
        <ng-template #billForm>
          <span>学校账单应付</span>
          <input type="number" min="0" [(ngModel)]="bill.amount" placeholder="按学校账单" aria-label="学校账单应付金额" />
          <select [(ngModel)]="bill.currencyCode" aria-label="学校账单币种"><option *ngFor="let code of currencies" [value]="code">{{ currencyName(code) }}</option></select>
          <button type="button" (click)="saveBill()" [disabled]="busy">保存账单</button>
          <button type="button" class="sp-link" (click)="billEditing = false; loadBill()">取消</button>
          <small>只在没有付款申请（例如直接付给学校）时才需要手动填。</small>
        </ng-template>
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
        <label *ngIf="!draft.balanceId">{{ draft.stage === refundStage ? '收款账户' : '付款账户' }}
          <select *ngIf="accounts.length; else freeAccount" [(ngModel)]="draft.account"><option value="">请选择</option><option *ngFor="let name of accounts" [value]="name">{{ name }}</option></select>
          <ng-template #freeAccount><input [(ngModel)]="draft.account" maxlength="150" /></ng-template>
        </label>
        <label class="wide">备注<input [(ngModel)]="draft.note" maxlength="500" /></label>
        <div class="sp-upload wide" *ngIf="!draft.balanceId" appFileDrop="form" [fileDropAccept]="accept" [fileDropMaxBytes]="maxBytes" [fileDropDisabled]="busy" (filesSelected)="proof = $event[0] ?? null" (fileDropError)="error = $event">
          <label class="sp-file"><mat-icon>upload_file</mat-icon>{{ draft.stage === refundStage ? '学校退款到账凭证' : '银行付款凭证' }}（必传）
            <input type="file" [accept]="accept" [disabled]="busy" />
          </label>
          <span class="sp-chosen" *ngIf="proof">{{ proof.name }}</span>
          <small class="file-drop-hint">PDF 或图片，最多 15MB；也可以拖进来或 Ctrl/⌘+V 粘贴</small>
        </div>
        <button type="button" class="sp-add" (click)="add()" [disabled]="busy">{{ draft.stage === refundStage ? '登记学校退款' : '登记付学校款' }}</button>
      </div>
      <p class="sp-hint" *ngIf="canPay && draft.stage === refundStage">学校退回：学校把钱退给公司（例如学生取消），金额填正数，记作收入并抵减这单的学校成本。</p>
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
    .sp-bill b { color: #17324a; }
    .sp-bill b.sp-owe { color: #b42318; }
    .sp button.sp-link { padding: 2px 6px; border: 0; background: none; color: #1d4ed8; font-weight: 650; }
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
    .sp-in { margin-left: 6px; padding: 1px 6px; border-radius: 6px; background: #e3f4ec; color: #006b4f; font-size: 12px; font-style: normal; }
    .sp-proof-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .sp-proof-row button, .sp-file { position: relative; display: inline-flex; align-items: center; gap: 4px; padding: 5px 9px; border: 1px solid #d8e0e4; border-radius: 8px; background: #fff; color: #344b43; font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .sp mat-icon { width: 18px; height: 18px; font-size: 18px; }
    .sp-file input { position: absolute; inset: 0; width: 100%; min-height: 0; opacity: 0; cursor: pointer; }
    .sp-missing { color: #b42318; font-size: 12px; font-weight: 700; }
    .sp-upload { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px; border: 1px dashed #c9d4da; border-radius: 8px; }
    .sp-chosen { font-size: 13px; font-weight: 700; overflow-wrap: anywhere; }
    .sp-upload small { flex-basis: 100%; color: #697782; font-size: 12px; }
    @media (max-width: 640px) { .sp-list li { grid-template-columns: 1fr auto; } .sp-cny, .sp-proof-row { grid-column: 1 / -1; } .sp-form .wide { grid-column: auto; } }
  `],
})
export class SchoolPaymentsPanelComponent implements OnChanges {
  private readonly finance = inject(FinanceService);
  private readonly ask = inject(AdminAskService);
  private readonly receivingAccounts = inject(ReceivingAccountService);
  private readonly moneyService = inject(MoneyService);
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

  /** 学校退回 (2026-12-03): money a school sends back; the server stores it negative. */
  readonly refundStage = '学校退回';
  readonly stages = ['定金', '尾款', '全款', '违约金', '其他', '学校退回'];
  readonly accept = '.pdf,.png,.jpg,.jpeg,.webp';
  readonly maxBytes = 15 * 1024 * 1024;
  /** The bank slip for the payment being added; required unless it is paid from a balance. */
  proof: File | null = null;
  readonly abs = (value: number | null | undefined) => Math.abs(Number(value) || 0);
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
    this.billEditing = false;
    this.load();
    if (this.canPay && !this.payerDataLoaded) {
      this.payerDataLoaded = true;
      this.receivingAccounts.list().subscribe({ next: (accounts) => (this.accounts = accounts.filter((a) => a.active).map((a) => a.name)) });
      this.finance.cnyRates().subscribe({ next: (rates) => (this.rates = rates) });
      this.finance.balances().subscribe({ next: (balances) => (this.balances = balances), error: () => (this.balances = []) });
    }
    this.loadBill();
  }

  billEditing = false;

  loadBill(): void {
    if (!this.canManage) return;
    this.finance.schoolBill(this.applicationId).subscribe({
      next: (bill) => (this.bill = { amount: bill.amount ?? null, currencyCode: bill.currencyCode ?? 'USD' }),
    });
  }

  /** What was paid to the school in the bill's currency (a school refund counts back). */
  get paidInBillCurrency(): number {
    return this.payments.filter((payment) => payment.currencyCode === this.bill.currencyCode).reduce((sum, payment) => sum + payment.amount, 0);
  }

  max0(value: number): number {
    return Math.max(0, Math.round(value * 100) / 100);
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
    this.proof = null;
  }

  /** Open balances in the payment's currency with money left (余额抵扣). */
  get usableBalances(): FinanceBalanceDTO[] {
    return this.balances.filter((b) => !b.closed && b.remaining > 0 && b.currencyCode === this.draft.currencyCode);
  }

  saveBill(): void {
    const amount = this.bill.amount == null || `${this.bill.amount}` === '' ? null : Number(this.bill.amount);
    this.run(this.finance.setSchoolBill(this.applicationId, amount, this.bill.currencyCode));
    this.billEditing = false;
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
    if (!this.draft.balanceId && !this.proof) {
      this.error = this.draft.stage === this.refundStage ? '请上传学校退款的到账凭证。' : '请上传银行付款凭证（转账回单或截图）。';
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
    }, this.draft.balanceId ? null : this.proof), () => {
      this.draft = this.empty();
      this.proof = null;
      this.paying = null;
      this.requestsPanel?.load();
      this.finance.balances().subscribe({ next: (balances) => (this.balances = balances) });
    });
  }

  openProof(payment: SchoolPaymentDTO): void {
    if (payment.proofUrl) this.moneyService.openProof(payment.proofUrl, payment.proofFileName);
  }

  replaceProof(payment: SchoolPaymentDTO, files: File[]): void {
    if (files[0]) this.run(this.finance.uploadSchoolPaymentProof(payment.id, files[0]));
  }

  saveActual(payment: SchoolPaymentDTO): void {
    const actual = Number(this.actualDrafts[payment.id]);
    if (!(actual > 0)) return;
    this.run(this.finance.updateSchoolPayment({ ...payment, cnyActual: actual }), () => delete this.actualDrafts[payment.id]);
  }

  async remove(payment: SchoolPaymentDTO): Promise<void> {
    if (!(await this.ask.confirm({ title: `删除这笔付学校款（${payment.stage} ${studentMoney(payment.amount, payment.currencyCode)}）？`, message: `对应的流水 ${payment.ledgerNumber} 也会删除，修改记录会保留。`, okText: '删除', danger: true }))) return;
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

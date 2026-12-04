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

/** Money a school holds for us that a 付学校款 may use (user decision 2026-12-03). */
const SCHOOL_HELD_KINDS = ['在校佣金', '学校可抵扣余额'];

/**
 * 付学校款 for one offline order (finance phase 2). Since 2026-12-03 (user decision) the owner, 管理 and the order's 主顾问 see it; the
 * 主顾问 asks for payments with 付学校申请, and only the owner, or an employee the owner opened 付学校款 to, pays (canPay). The original amount is required; a foreign-currency payment carries a
 * yuan estimate at today's live rate (暂估) until the actual deduction is filled in. A 尾款 or 全款 payment means the school is paid
 * in full, which lets the order's final commission be computed. Schools are paid once in full; a payment may first use money schools
 * hold for us (在校佣金, also from students' direct payments, and 学校可抵扣余额, any student's), and the rest is a bank transfer with its proof.
 */
@Component({
  selector: 'app-school-payments-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, SchoolPaymentRequestsComponent, FileDropDirective],
  template: `
    <section class="sp" *ngIf="allowed">
      <h3><mat-icon>account_balance</mat-icon>付学校款 <small>老板、管理和主顾问能看到；由老板付款，登记尾款或全款后才算最终提成</small></h3>
      <app-school-payment-requests #requests [applicationId]="applicationId" [schoolId]="schoolId" [schoolName]="schoolName" [canPay]="canPay"
        [canManageAccounts]="canManage" (pay)="startPay($event)" (changed)="loadBill()"></app-school-payment-requests>
      <p class="sp-hint" *ngIf="loading">正在读取…</p>
      <ul class="sp-list" *ngIf="!loading && payments.length">
        <li *ngFor="let payment of payments">
          <div>
            <strong>{{ payment.stage }} {{ money(abs(payment.amount), payment.currencyCode) }}<em *ngIf="payment.amount < 0" class="sp-in">退回我们</em></strong>
            <small>{{ payment.date | date: 'yyyy-MM-dd' }} · {{ payment.balanceNumber ? '在校佣金抵扣 ' + payment.balanceNumber : (payment.account || '未填账户') + ' · 流水 ' + payment.ledgerNumber }}{{ payment.note ? ' · ' + payment.note : '' }}</small>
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
          <select [(ngModel)]="draft.stage"><option *ngFor="let stage of stageOptions" [value]="stage">{{ stage }}</option></select>
        </label>
        <div class="sp-offsets" *ngIf="draft.stage !== refundStage">
          <strong>用在校佣金抵扣 <small>学校手里我们的钱，可以用任何学生的，可多笔</small></strong>
          <div class="sp-offset" *ngFor="let offset of offsets; let i = index; trackBy: trackIndex">
            <select [(ngModel)]="offset.balanceId" (ngModelChange)="pickBalance(offset)" aria-label="抵扣哪笔余额">
              <option value="">请选择余额</option>
              <optgroup label="本校" *ngIf="ownBalances.length">
                <option *ngFor="let balance of ownBalances; trackBy: trackById" [value]="balance.id">{{ balanceLabel(balance) }}</option>
              </optgroup>
              <optgroup label="其他" *ngIf="otherBalances.length">
                <option *ngFor="let balance of otherBalances; trackBy: trackById" [value]="balance.id">{{ balanceLabel(balance) }}</option>
              </optgroup>
            </select>
            <input type="number" min="0" [(ngModel)]="offset.amount" [placeholder]="offsetCurrency(offset) ? '抵扣（' + currencyName(offsetCurrency(offset)) + '）' : '抵扣金额'" aria-label="抵扣金额" />
            <button type="button" class="sp-delete" (click)="offsets.splice(i, 1)" aria-label="去掉这笔抵扣"><mat-icon>close</mat-icon></button>
          </div>
          <button type="button" class="sp-link sp-quick" *ngIf="ownSameCurrency.length && transfer > 0" (click)="useOwnBalances()">
            <mat-icon>bolt</mat-icon>一键用本校在校佣金抵扣（可用 {{ money(ownSameTotal, draft.currencyCode) }}）
          </button>
          <button type="button" class="sp-link" (click)="offsets.push({ balanceId: '', amount: null })" [disabled]="!ownBalances.length && !otherBalances.length">
            <mat-icon>add</mat-icon>{{ ownBalances.length || otherBalances.length ? '添加一笔抵扣' : '学校手里没有我们的钱' }}
          </button>
        </div>
        <label>{{ draft.stage === refundStage ? '退回金额' : '银行转账金额' }}<input type="number" min="0" [(ngModel)]="draft.amount" (ngModelChange)="estimate()" [placeholder]="offsets.length ? '全部抵扣就留空' : ''" /></label>
        <label>币种
          <select [(ngModel)]="draft.currencyCode" (ngModelChange)="estimate()"><option *ngFor="let code of currencies" [value]="code">{{ currencyName(code) }}</option></select>
        </label>
        <label *ngIf="draft.currencyCode !== 'CNY' && transfer > 0">暂估人民币<input type="number" min="0" [(ngModel)]="draft.cnyEstimate" /></label>
        <label *ngIf="draft.currencyCode !== 'CNY' && transfer > 0">实际扣款（已知时填）<input type="number" min="0" [(ngModel)]="draft.cnyActual" /></label>
        <label *ngIf="transfer > 0">{{ draft.stage === refundStage ? '收款账户' : '付款账户' }}
          <select *ngIf="accounts.length; else freeAccount" [(ngModel)]="draft.account"><option value="">请选择</option><option *ngFor="let name of accounts" [value]="name">{{ name }}</option></select>
          <ng-template #freeAccount><input [(ngModel)]="draft.account" maxlength="150" /></ng-template>
        </label>
        <label class="wide">备注<input [(ngModel)]="draft.note" maxlength="500" /></label>
        <div class="sp-upload wide" *ngIf="transfer > 0" appFileDrop="form" [fileDropAccept]="accept" [fileDropMaxBytes]="maxBytes" [fileDropDisabled]="busy" (filesSelected)="proof = $event[0] ?? null" (fileDropError)="error = $event">
          <label class="sp-file"><mat-icon>upload_file</mat-icon>{{ draft.stage === refundStage ? '学校退款到账凭证' : '银行付款凭证' }}（必传）
            <input type="file" [accept]="accept" [disabled]="busy" />
          </label>
          <span class="sp-chosen" *ngIf="proof">{{ proof.name }}</span>
          <small class="file-drop-hint">PDF 或图片，最多 15MB；也可以拖进来或 Ctrl/⌘+V 粘贴</small>
        </div>
        <p class="sp-total" *ngIf="totalText">{{ totalText }}</p>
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
    .sp-offsets { grid-column: 1 / -1; display: grid; gap: 6px; padding: 8px 10px; border: 1px dashed #c9d4da; border-radius: 8px; background: #fff; }
    .sp-offsets strong { color: #4b5b66; font-size: 13px; }
    .sp-offsets strong small { margin-left: 6px; color: #697782; font-weight: 500; }
    .sp-offset { display: grid; grid-template-columns: minmax(0, 1fr) 140px 32px; gap: 6px; align-items: center; }
    .sp button.sp-link { justify-self: start; display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border: 0; background: transparent; }
    .sp-total { grid-column: 1 / -1; margin: 0; color: #1f3a32; font-size: 13px; font-weight: 700; }
    .sp-upload { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px; border: 1px dashed #c9d4da; border-radius: 8px; }
    .sp-chosen { font-size: 13px; font-weight: 700; overflow-wrap: anywhere; }
    .sp-upload small { flex-basis: 100%; color: #697782; font-size: 12px; }
    @media (max-width: 640px) { .sp-list li { grid-template-columns: 1fr auto; } .sp-cny, .sp-proof-row { grid-column: 1 / -1; } .sp-form .wide { grid-column: auto; } .sp-offset { grid-template-columns: 1fr 110px 32px; } }
  `],
})
export class SchoolPaymentsPanelComponent implements OnChanges {
  private readonly finance = inject(FinanceService);
  private readonly ask = inject(AdminAskService);
  private readonly receivingAccounts = inject(ReceivingAccountService);
  private readonly moneyService = inject(MoneyService);
  @Input({ required: true }) applicationId!: string;
  @Input({ required: true }) schoolId!: string;
  /** The order's school (FinanceBalance.Holder of its 在校佣金). */
  @Input() schoolName = '';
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
  /** Schools are paid once in full (user decision 2026-12-03); older 定金/尾款 rows keep their names. */
  readonly stageOptions = ['全款', '违约金', '其他', '学校退回'];
  readonly accept = '.pdf,.png,.jpg,.jpeg,.webp';
  readonly maxBytes = 15 * 1024 * 1024;
  /** The bank slip for the payment being added; required unless it is paid from a balance. */
  proof: File | null = null;
  readonly abs = (value: number | null | undefined) => Math.abs(Number(value) || 0);
  readonly currencies = ['USD', 'PHP', 'CNY', 'EUR', 'GBP', 'SGD', 'MYR'];
  readonly money = studentMoney;
  payments: SchoolPaymentDTO[] = [];
  balances: FinanceBalanceDTO[] = [];
  /** Open balances with money left: this school's first (在校佣金, 学校可抵扣余额), then every other. */
  ownBalances: FinanceBalanceDTO[] = [];
  otherBalances: FinanceBalanceDTO[] = [];
  /** Parts of this payment taken from those balances, each in its balance's currency. */
  offsets: { balanceId: string; amount: number | null }[] = [];
  /** The school's default receiving account currency, the form's default (user decision 2026-12-03). */
  private schoolCurrency = 'USD';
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
      this.loadBalances();
      this.moneyService.schoolAccounts(this.schoolId).subscribe({
        next: (accounts) => {
          const currency = (accounts.find((a) => a.isDefault) ?? accounts[0])?.currencyCode?.toUpperCase();
          if (currency && this.currencies.includes(currency)) {
            this.schoolCurrency = currency;
            if (!this.paying && this.draft.amount == null) {
              this.draft.currencyCode = currency;
              this.estimate();
            }
          }
        },
      });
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
    this.offsets = [];
    this.draft = { ...this.empty(), stage: request.stage, amount: request.amount, currencyCode: request.currencyCode };
    // The 主顾问 asked to take part from a school's 在校佣金 (2026-12-04): that school's balances in the request's currency, oldest
    // first, and the transfer is what is left.
    if (request.offsetAmount && request.offsetHolder) {
      const currency = request.currencyCode.toUpperCase();
      let due = Math.min(request.offsetAmount, request.amount);
      const pool = [...this.ownBalances, ...this.otherBalances]
        .filter((b) => b.holder === request.offsetHolder && b.currencyCode.toUpperCase() === currency)
        .sort((a, b) => a.date.localeCompare(b.date));
      for (const balance of pool) {
        if (due <= 0) break;
        const amount = this.max0(Math.min(balance.remaining, due));
        this.offsets.push({ balanceId: balance.id, amount });
        due = this.max0(due - amount);
      }
      const covered = this.offsets.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
      this.draft.amount = this.max0(request.amount - covered) || null;
    }
    this.estimate();
  }

  cancelPay(): void {
    this.paying = null;
    this.draft = this.empty();
    this.offsets = [];
    this.proof = null;
  }

  private loadBalances(): void {
    this.finance.balances().subscribe({
      next: (balances) => {
        this.balances = balances;
        const open = balances.filter((b) => !b.closed && b.remaining > 0 && SCHOOL_HELD_KINDS.includes(b.kind));
        this.ownBalances = open.filter((b) => b.schoolId === this.schoolId);
        this.otherBalances = open.filter((b) => b.schoolId !== this.schoolId);
      },
      error: () => (this.balances = this.ownBalances = this.otherBalances = []),
    });
  }

  balanceLabel(balance: FinanceBalanceDTO): string {
    const who = [balance.orderNumber, balance.studentName].filter(Boolean).join(' ');
    return `${balance.number} · ${balance.holder}${who ? ' · ' + who : ''} · ${balance.kind} · 剩 ${studentMoney(balance.remaining, balance.currencyCode)}`;
  }

  private balance(id: string): FinanceBalanceDTO | undefined {
    return this.balances.find((b) => b.id === id);
  }

  offsetCurrency(offset: { balanceId: string }): string {
    return this.balance(offset.balanceId)?.currencyCode ?? '';
  }

  /** A picked balance covers what it can of the transfer in its currency, and the transfer shrinks by that (no sums by hand). */
  pickBalance(offset: { balanceId: string; amount: number | null }): void {
    const balance = this.balance(offset.balanceId);
    if (!balance || offset.amount != null) return;
    const due = this.transfer;
    if (due > 0 && balance.currencyCode.toUpperCase() === this.draft.currencyCode.toUpperCase()) {
      offset.amount = Math.min(balance.remaining, due);
      this.draft.amount = this.max0(due - offset.amount) || null;
      this.estimate();
    } else {
      offset.amount = balance.remaining;
    }
  }

  /** This school's 在校佣金 in the payment's currency that is not used in this form yet, oldest first. */
  get ownSameCurrency(): FinanceBalanceDTO[] {
    const currency = this.draft.currencyCode.toUpperCase();
    return this.ownBalances
      .filter((b) => b.currencyCode.toUpperCase() === currency && !this.offsets.some((o) => o.balanceId === b.id))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  get ownSameTotal(): number {
    return this.ownSameCurrency.reduce((sum, b) => sum + b.remaining, 0);
  }

  /** 一键抵扣 (user request 2026-12-03: 不重复操作): this school's own 在校佣金 pays as much of the fee as it can, oldest first. */
  useOwnBalances(): void {
    let due = this.transfer;
    for (const balance of this.ownSameCurrency) {
      if (due <= 0) break;
      const amount = Math.min(balance.remaining, due);
      this.offsets.push({ balanceId: balance.id, amount });
      due = this.max0(due - amount);
    }
    this.draft.amount = due > 0 ? due : null;
    this.estimate();
  }

  get transfer(): number {
    return Number(this.draft.amount) || 0;
  }

  /** "本次付学校：抵扣 300 美元 + 转账 400 美元". */
  get totalText(): string {
    if (this.draft.stage === this.refundStage) return '';
    const parts = this.offsets.filter((o) => o.balanceId && Number(o.amount) > 0)
      .map((o) => `抵扣 ${studentMoney(Number(o.amount), this.offsetCurrency(o))}`);
    if (this.transfer > 0) parts.push(`转账 ${studentMoney(this.transfer, this.draft.currencyCode)}`);
    return parts.length > 1 ? `本次付学校：${parts.join(' + ')}` : '';
  }

  trackIndex(index: number): number {
    return index;
  }

  trackById(_: number, item: { id: string }): string {
    return item.id;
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
    const amount = this.transfer;
    const refund = this.draft.stage === this.refundStage;
    const offsets = refund ? [] : this.offsets.filter((o) => o.balanceId || o.amount != null);
    if (offsets.some((o) => !o.balanceId || !(Number(o.amount) > 0))) {
      this.error = '每笔抵扣都要选余额并填金额。';
      return;
    }
    if (!this.draft.date || (!(amount > 0) && !offsets.length)) {
      this.error = '请填写日期和转账金额，或选择要抵扣的余额。';
      return;
    }
    if (amount > 0 && !this.proof) {
      this.error = refund ? '请上传学校退款的到账凭证。' : '请上传银行付款凭证（转账回单或截图）。';
      return;
    }
    const parts = offsets.map((o) => {
      const balance = this.balance(o.balanceId)!;
      const rate = this.rates?.cnyPer[balance.currencyCode];
      // Balances without a yuan value of their own (entered by hand) are valued at today's rate.
      const cnyEstimate = balance.cnyValue == null && balance.currencyCode !== 'CNY' && rate ? Math.round(Number(o.amount) * rate * 100) / 100 : undefined;
      return { financeBalanceId: o.balanceId, amount: Number(o.amount), cnyEstimate };
    });
    this.run(this.finance.addSchoolPayment({
      studentApplicationId: this.applicationId,
      date: this.draft.date,
      stage: this.draft.stage,
      amount,
      currencyCode: this.draft.currencyCode,
      cnyEstimate: amount > 0 ? this.draft.cnyEstimate ?? undefined : undefined,
      rateDate: this.rates?.date,
      cnyActual: amount > 0 ? this.draft.cnyActual ?? undefined : undefined,
      account: amount > 0 ? this.draft.account || undefined : undefined,
      note: this.draft.note.trim() || undefined,
      offsets: parts.length ? JSON.stringify(parts) : undefined,
      schoolPaymentRequestId: this.paying?.id,
    }, amount > 0 ? this.proof : null), () => {
      this.draft = this.empty();
      this.offsets = [];
      this.proof = null;
      this.paying = null;
      this.requestsPanel?.load();
      this.loadBalances();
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
    return { date: day, stage: '全款', amount: null as number | null, currencyCode: this.schoolCurrency ?? 'USD', cnyEstimate: null as number | null, cnyActual: null as number | null, account: '', note: '' };
  }
}

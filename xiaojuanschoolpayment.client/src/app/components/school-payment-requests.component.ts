import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { accountSnapshot, copyText, payeeCopyText } from './copy-text';
import { studentCurrencyName, studentMoney } from '../../interfaces/student-application.dto';
import { CommissionAccountsDTO, SchoolPayeeAccountDTO, SchoolPaymentRequestDTO, moneyTime, nowParts } from '../../interfaces/money.dto';
import { CommissionOffsetOption, commissionOffsetOptions, round2 } from './commission-offset';
import { MoneyService } from '../../services/money.service';
import { AdminAskService } from './admin-ask.service';
import { SchoolInvoicePanelComponent } from './school-invoice-panel.component';

/**
 * 付学校申请 (user decision 2026-12-03). The order's 主顾问 (or 管理/the owner) submits a payment to the school from its agency invoice,
 * choosing one of the school's receiving accounts; the owner, or an employee given 付学校款, pays it in the 付学校款 form below
 * (the `pay` event fills that form) or sends it back. A new or edited account is flagged in red so nobody pays a changed account
 * without checking it with the school.
 */
@Component({
  selector: 'app-school-payment-requests',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterModule, SchoolInvoicePanelComponent],
  template: `
    <div class="rq" *ngIf="allowed">
      <app-school-invoice-panel [applicationId]="applicationId" [embedded]="true" (uploaded)="onInvoiceUploaded()"></app-school-invoice-panel>
      <div class="rq-head">
        <strong><mat-icon>request_quote</mat-icon>付学校申请</strong>
        <button type="button" class="rq-primary" *ngIf="!formOpen" (click)="openForm()"><mat-icon>add</mat-icon>提交付款申请</button>
      </div>
      <ul class="rq-list" *ngIf="requests.length">
        <li *ngFor="let request of requests; trackBy: trackById" [id]="'school-request-' + request.id" [class.paid]="request.status === 'Paid'" [class.returned]="request.status === 'Returned'">
          <div class="rq-main">
            <div class="rq-title">
              <strong>{{ request.stage }} {{ money(request.amount, request.currencyCode) }}</strong>
              <span class="rq-status">{{ statusLabel(request) }}</span>
            </div>
            <small>{{ request.submittedByName }} 提交于 {{ time(request.submittedAt) }}{{ request.dueDate ? ' · 学校截止 ' + request.dueDate.slice(0, 10) : '' }}{{ request.note ? ' · ' + request.note : '' }}</small>
            <small class="rq-offset" *ngIf="request.offsetAmount">用 {{ request.offsetHolder }} 在校佣金抵扣 {{ money(request.offsetAmount, request.currencyCode) }}{{ request.offsetHolder !== schoolName ? '（代付）' : '' }} · 银行付 {{ money(cashPart(request.amount, request.offsetAmount), request.currencyCode) }}</small>
            <div class="rq-account" [class.warn]="request.status === 'Pending' && request.payeeAccountStatus !== 'Verified' && request.payeeAccountStatus !== 'Offset'">
              <span *ngFor="let line of lines(request.payeeAccountSnapshot)">{{ line }}</span>
              <em *ngIf="request.status === 'Pending'" [class]="'flag ' + request.payeeAccountStatus">{{ accountFlag(request) }}</em>
            </div>
            <small class="rq-review" *ngIf="request.reviewNote">{{ request.status === 'Returned' ? '退回原因' : '备注' }}：{{ request.reviewNote }}</small>
            <small *ngIf="request.status === 'Paid'">{{ request.reviewedByName }} 已付 {{ time(request.reviewedAt) }}</small>
          </div>
          <div class="rq-actions">
            <button type="button" (click)="copyRequest(request)"><mat-icon>content_copy</mat-icon>{{ copied === request.id ? '已复制' : '复制账户' }}</button>
            <button type="button" class="rq-primary" *ngIf="canPay && request.status === 'Pending'" (click)="pay.emit(request)">按申请付款</button>
            <button type="button" *ngIf="canPay && request.status === 'Pending'" (click)="sendBack(request)" [disabled]="busy">退回</button>
            <button type="button" *ngIf="request.status !== 'Paid'" (click)="withdraw(request)" [disabled]="busy">撤回</button>
          </div>
        </li>
      </ul>
      <p class="rq-hint" *ngIf="!requests.length && !formOpen">还没有付学校申请。上传学校发票后会直接打开申请，金额只在这里填一次，学校账单应付会自动合计。</p>

      <div class="rq-form" *ngIf="formOpen" (keydown.enter)="$event.preventDefault()">
        <label>款项
          <select [(ngModel)]="draft.stage"><option *ngFor="let stage of stages" [value]="stage">{{ stage }}</option></select>
        </label>
        <label>发票金额<input type="number" min="0" [(ngModel)]="draft.amount" id="rq-amount" /></label>
        <label>币种
          <select [(ngModel)]="draft.currencyCode"><option *ngFor="let code of currencies" [value]="code">{{ currencyName(code) }}</option></select>
        </label>
        <label class="rq-check"><input type="checkbox" [(ngModel)]="draft.hasDue" (ngModelChange)="draft.dueDate = draft.dueDate || today()" />发票上有付款截止日期</label>
        <label *ngIf="draft.hasDue">学校截止日期<input type="date" [(ngModel)]="draft.dueDate" /></label>

        <div class="rq-offset-box" *ngIf="offsetOptions.length">
          <label class="rq-check"><input type="checkbox" [(ngModel)]="draft.useOffset" (ngModelChange)="pickOffset()" />用在校佣金抵扣
            <small>{{ offsetOptions[0].own ? '这所学校' : offsetOptions[0].holder }}还有 {{ money(offsetOptions[0].remaining, draft.currencyCode) }}</small></label>
          <ng-container *ngIf="draft.useOffset">
            <label>用哪所学校的佣金
              <select [(ngModel)]="draft.offsetHolder" (ngModelChange)="pickOffset()">
                <option *ngFor="let option of offsetOptions; trackBy: trackHolder" [value]="option.holder">{{ option.holder }}{{ option.own ? '' : '（代付）' }} · 还有 {{ money(option.remaining, draft.currencyCode) }}</option>
              </select>
            </label>
            <label>抵扣金额<input type="number" min="0" [(ngModel)]="draft.offsetAmount" /></label>
            <p class="rq-offset-sum">抵扣 <b>{{ money(offsetValue, draft.currencyCode) }}</b>，还要银行付 <b>{{ money(cashPart(draft.amount, offsetValue), draft.currencyCode) }}</b>
              <a *ngIf="offsetOption" routerLink="/admin/commission-accounts" [queryParams]="{ school: offsetOption.holder, currency: draft.currencyCode }" target="_blank">看这所学校的佣金明细</a>
              <small *ngIf="offsetOption && !offsetOption.own">请先和 {{ offsetOption.holder }} 确认同意替我们付给这所学校。</small></p>
          </ng-container>
        </div>

        <p class="rq-hint" *ngIf="fullyOffset">在校佣金抵扣全部金额，不用选收款账户。</p>
        <div class="rq-accounts" *ngIf="!fullyOffset">
          <div class="rq-accounts-head">
            <strong>学校收款账户</strong>
            <button type="button" *ngIf="!accountFormOpen" (click)="openAccountForm()"><mat-icon>add</mat-icon>新增账户</button>
          </div>
          <p class="rq-hint" *ngIf="!accounts.length && !accountFormOpen">这所学校还没有存收款账户，请按发票新增。</p>
          <label class="rq-option" *ngFor="let account of accounts; trackBy: trackById" [class.selected]="draft.accountId === account.id">
            <input type="radio" name="rq-account" [value]="account.id" [(ngModel)]="draft.accountId" (ngModelChange)="followAccountCurrency()" />
            <span class="rq-option-text">
              <strong>{{ account.bankName }} · {{ account.accountNumber }}</strong>
              <small>{{ account.accountName }}{{ account.swiftCode ? ' · SWIFT ' + account.swiftCode : '' }}{{ account.currencyCode ? ' · ' + currencyName(account.currencyCode) : '' }}{{ account.note ? ' · ' + account.note : '' }}</small>
            </span>
            <span class="rq-badges">
              <i class="badge default" *ngIf="account.isDefault">常用</i>
              <i class="badge ok" *ngIf="account.verifiedAt">已付过款</i>
              <i class="badge new" *ngIf="!account.verifiedAt">未付过款</i>
            </span>
            <button type="button" class="rq-copy" (click)="copyAccount(account, $event)"><mat-icon>content_copy</mat-icon>{{ copied === account.id ? '已复制' : '复制' }}</button>
            <span class="rq-admin" *ngIf="canManageAccounts">
              <button type="button" *ngIf="!account.isDefault" (click)="makeDefault(account, $event)" [disabled]="busy">设为常用</button>
              <button type="button" (click)="archive(account, $event)" [disabled]="busy">停用</button>
            </span>
          </label>
          <div class="rq-account-form" *ngIf="accountFormOpen">
            <label>户名<input [(ngModel)]="account.accountName" maxlength="150" /></label>
            <label>银行<input [(ngModel)]="account.bankName" maxlength="150" /></label>
            <label>账号<input [(ngModel)]="account.accountNumber" maxlength="100" /></label>
            <label>SWIFT（可不填）<input [(ngModel)]="account.swiftCode" maxlength="30" /></label>
            <label class="wide">银行地址（可不填）<input [(ngModel)]="account.bankAddress" maxlength="300" /></label>
            <label>币种（可不填）
              <select [(ngModel)]="account.currencyCode"><option value="">不限</option><option *ngFor="let code of currencies" [value]="code">{{ currencyName(code) }}</option></select>
            </label>
            <label class="wide">备注（可不填）<input [(ngModel)]="account.note" maxlength="500" /></label>
            <label class="rq-check" *ngIf="canManageAccounts"><input type="checkbox" [(ngModel)]="account.isDefault" />设为这所学校的常用账户</label>
            <div class="rq-buttons">
              <button type="button" (click)="accountFormOpen = false">取消</button>
              <button type="button" class="rq-primary" (click)="saveAccount()" [disabled]="busy">保存账户</button>
            </div>
          </div>
        </div>

        <label class="wide">备注（可不填）<input [(ngModel)]="draft.note" maxlength="500" placeholder="例如发票号" /></label>
        <div class="rq-buttons">
          <button type="button" (click)="formOpen = false">取消</button>
          <button type="button" class="rq-primary" (click)="submit()" [disabled]="busy">提交给老板付款</button>
        </div>
      </div>
      <p class="rq-error" *ngIf="error" role="alert">{{ error }}</p>
    </div>
  `,
  styles: [`
    .rq { display: grid; gap: 8px; margin: 0 0 12px; padding-bottom: 12px; border-bottom: 1px dashed #d8e0e4; }
    .rq-head, .rq-accounts-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
    .rq-head strong { display: inline-flex; align-items: center; gap: 5px; font-size: 14px; }
    .rq-head mat-icon { width: 19px; height: 19px; font-size: 19px; color: #007a59; }
    .rq button { display: inline-flex; align-items: center; gap: 4px; padding: 6px 11px; border: 1px solid #006b4f; border-radius: 8px; background: #fff; color: #006b4f; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .rq button mat-icon { width: 17px; height: 17px; font-size: 17px; }
    .rq button.rq-primary { background: #006b4f; color: #fff; }
    .rq button:disabled { opacity: .5; cursor: default; }
    .rq-list { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .rq-list li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: start; padding: 10px 12px; border: 1px solid #e8ecee; border-left: 4px solid #d69b25; border-radius: 10px; background: #fff; }
    .rq-list li.paid { border-left-color: #188260; }
    .rq-list li.returned { border-left-color: #d05245; }
    .rq-main { display: grid; gap: 4px; min-width: 0; }
    .rq-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .rq-status { padding: 2px 8px; border-radius: 999px; background: #fff2cf; color: #8d6200; font-size: 12px; font-weight: 700; }
    li.paid .rq-status { background: #e6f5ed; color: #16704f; }
    li.returned .rq-status { background: #fff0ee; color: #a63f34; }
    .rq small { color: #697782; font-size: 12px; }
    .rq-review { color: #a63f34 !important; font-weight: 700; }
    .rq-account { display: grid; gap: 1px; padding: 7px 9px; border: 1px solid #d7e5df; border-radius: 8px; background: #f6faf8; font-size: 12px; color: #34464d; overflow-wrap: anywhere; }
    .rq-account.warn { border-color: #f0c0b8; background: #fff7f5; }
    .flag { margin-top: 3px; font-style: normal; font-weight: 700; color: #16704f; }
    .flag.Unverified, .flag.Changed, .flag.Missing { color: #a63f34; }
    .rq-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 5px; max-width: 230px; }
    .rq-hint { margin: 0; color: #697782; font-size: 12px; }
    .rq-error { margin: 0; color: #b42318; }
    .rq-form, .rq-account-form { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; align-items: end; padding: 12px; border: 1px solid #a9ccc1; border-radius: 10px; background: #eef8f4; }
    .rq-account-form { background: #fff; border-style: dashed; }
    .rq-offset { color: #006b4f !important; font-weight: 700; }
    .rq-offset-box { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 10px; align-items: end; padding: 10px; border: 1px dashed #7fbfa8; border-radius: 10px; background: #fff; }
    .rq-offset-box .rq-check small { margin-left: 6px; color: #697782; font-weight: 600; }
    .rq-offset-sum { grid-column: 1 / -1; margin: 0; color: #344b43; font-size: 13px; font-weight: 600; }
    .rq-offset-sum b { color: #006b4f; }
    .rq-offset-sum a { margin-left: 8px; color: #006b4f; font-size: 12px; }
    .rq-offset-sum small { display: block; color: #9a4a12; }
    .rq-form label, .rq-account-form label { display: grid; gap: 4px; color: #4b5b66; font-size: 13px; font-weight: 700; }
    .rq-form .wide, .rq-account-form .wide, .rq-accounts, .rq-buttons, .rq-account-form { grid-column: 1 / -1; }
    .rq-check { display: flex !important; align-items: center; gap: 6px; }
    .rq-check input { width: auto !important; min-height: 0 !important; }
    .rq input, .rq select { width: 100%; min-height: 36px; box-sizing: border-box; padding: 6px 9px; border: 1px solid #d8e0e4; border-radius: 8px; font: inherit; background: #fff; }
    .rq-accounts { display: grid; gap: 6px; padding: 10px; border: 1px solid #d0e0da; border-radius: 10px; background: #fff; }
    .rq-option { display: grid !important; grid-template-columns: auto minmax(0, 1fr) auto auto auto; align-items: center; gap: 10px !important; padding: 8px 10px; border: 1px solid #e1ebe7; border-radius: 9px; font-weight: 500 !important; cursor: pointer; }
    .rq-option.selected { border-color: #0a7357; background: #f1faf6; }
    .rq-option input { width: auto; min-height: 0; }
    .rq-option-text { display: grid; gap: 2px; min-width: 0; }
    .rq-option-text strong { color: #24343b; font-size: 14px; overflow-wrap: anywhere; }
    .rq-badges, .rq-admin { display: flex; flex-wrap: wrap; gap: 4px; }
    .badge { padding: 2px 7px; border-radius: 999px; font-size: 12px; font-style: normal; font-weight: 700; white-space: nowrap; }
    .badge.default { background: #e8eefc; color: #3d55b3; }
    .badge.ok { background: #e6f5ed; color: #16704f; }
    .badge.new { background: #fff0ee; color: #a63f34; }
    .rq-buttons { display: flex; justify-content: flex-end; gap: 8px; }
    @media (max-width: 640px) {
      .rq-list li { grid-template-columns: 1fr; }
      .rq-actions { justify-content: flex-start; max-width: none; }
      .rq-option { grid-template-columns: auto minmax(0, 1fr) !important; }
      .rq-badges, .rq-admin, .rq-copy { grid-column: 2; justify-self: start; }
    }
  `],
})
export class SchoolPaymentRequestsComponent implements OnChanges {
  private readonly money$ = inject(MoneyService);
  private readonly ask = inject(AdminAskService);
  @Input({ required: true }) applicationId!: string;
  @Input({ required: true }) schoolId!: string;
  /** The owner, or an employee given 付学校款: pays or sends back requests. */
  @Input() canPay = false;
  /** 管理 and the owner choose the default account and stop old ones. */
  @Input() canManageAccounts = false;
  /** The order's school, so its own 在校佣金 is offered first (2026-12-04). */
  @Input() schoolName = '';
  /** Asks the 付学校款 form below to pay this request. */
  @Output() readonly pay = new EventEmitter<SchoolPaymentRequestDTO>();
  /** A request was submitted, returned or withdrawn: the school bill follows the requests (user request 2026-12-03). */
  @Output() readonly changed = new EventEmitter<void>();

  /** Schools are paid once in full (user decision 2026-12-03). */
  readonly stages = ['全款', '违约金', '其他'];
  /** The request or account just copied, to show 已复制 for a moment. */
  copied = '';
  readonly currencies = ['USD', 'PHP', 'CNY', 'EUR', 'GBP', 'SGD', 'MYR'];
  readonly money = studentMoney;
  readonly currencyName = studentCurrencyName;
  readonly time = moneyTime;
  allowed = false;
  requests: SchoolPaymentRequestDTO[] = [];
  accounts: SchoolPayeeAccountDTO[] = [];
  formOpen = false;
  accountFormOpen = false;
  busy = false;
  error = '';
  draft = this.emptyDraft();
  account = this.emptyAccount();
  /** Every school's 在校佣金 (2026-12-04), for 用在校佣金抵扣; empty when this employee cannot read it. */
  commission: CommissionAccountsDTO | null = null;

  ngOnChanges(): void {
    this.formOpen = false;
    this.error = '';
    this.load();
  }

  load(): void {
    this.money$.schoolPaymentRequests(this.applicationId).subscribe({
      next: (requests) => {
        this.allowed = true;
        this.requests = requests;
      },
      // 403: this employee does not see school payments on this order (助理顾问, or not its 主顾问).
      error: () => (this.allowed = false),
    });
  }

  openForm(): void {
    this.formOpen = true;
    this.draft = this.emptyDraft();
    // The currency of this order's earlier requests, so a second invoice needs only its amount.
    const last = this.requests.find((request) => request.status !== 'Returned');
    if (last) this.draft.currencyCode = last.currencyCode;
    this.loadAccounts();
    this.money$.commissionAccounts().subscribe({ next: (data) => (this.commission = data), error: () => (this.commission = null) });
  }

  get offsetOptions(): CommissionOffsetOption[] {
    return commissionOffsetOptions(this.commission, this.draft.currencyCode, this.schoolName);
  }

  get offsetOption(): CommissionOffsetOption | null {
    return this.offsetOptions.find((option) => option.holder === this.draft.offsetHolder) ?? null;
  }

  get offsetValue(): number {
    return this.draft.useOffset && this.offsetOption ? Math.max(0, Number(this.draft.offsetAmount) || 0) : 0;
  }

  get fullyOffset(): boolean {
    const amount = Number(this.draft.amount);
    return amount > 0 && this.offsetValue >= amount;
  }

  cashPart(amount: number | null | undefined, offset: number | null | undefined): number {
    return Math.max(0, round2((Number(amount) || 0) - (Number(offset) || 0)));
  }

  /** Picks the order's own school first and offers as much as it holds, up to the invoice. */
  pickOffset(): void {
    if (!this.draft.useOffset) return;
    if (!this.offsetOption) this.draft.offsetHolder = this.offsetOptions[0]?.holder ?? '';
    const option = this.offsetOption;
    const amount = Number(this.draft.amount) || 0;
    this.draft.offsetAmount = option ? round2(amount > 0 ? Math.min(option.remaining, amount) : option.remaining) : null;
  }

  /** An invoice was just uploaded above: open the request with the cursor in the amount (user request 2026-12-03). */
  onInvoiceUploaded(): void {
    if (!this.formOpen) this.openForm();
    setTimeout(() => (document.getElementById('rq-amount') as HTMLInputElement | null)?.focus(), 50);
  }

  openAccountForm(): void {
    this.account = this.emptyAccount();
    this.accountFormOpen = true;
  }

  submit(): void {
    const amount = Number(this.draft.amount);
    if (!(amount > 0)) {
      this.error = '请填写发票上的金额。';
      return;
    }
    const offset = this.offsetValue;
    if (this.draft.useOffset && this.offsetOption && offset > this.offsetOption.remaining) {
      this.error = `${this.offsetOption.holder} 的在校佣金只有 ${studentMoney(this.offsetOption.remaining, this.draft.currencyCode)}。`;
      return;
    }
    if (offset > amount) {
      this.error = '抵扣金额不能超过发票金额。';
      return;
    }
    if (!this.fullyOffset && !this.draft.accountId) {
      this.error = '请选择学校收款账户。';
      return;
    }
    this.run(this.money$.submitSchoolPaymentRequest(this.applicationId, {
      stage: this.draft.stage,
      amount,
      currencyCode: this.draft.currencyCode,
      dueDate: this.draft.hasDue && this.draft.dueDate ? this.draft.dueDate : null,
      schoolPayeeAccountId: this.fullyOffset ? null : this.draft.accountId,
      note: this.draft.note.trim() || null,
      offsetAmount: offset > 0 ? offset : null,
      offsetHolder: offset > 0 ? this.draft.offsetHolder : null,
    }), () => (this.formOpen = false));
  }

  async sendBack(request: SchoolPaymentRequestDTO): Promise<void> {
    const reason = await this.ask.prompt({ title: '退回这条付学校申请', input: { label: '退回原因（会显示给提交的顾问）' }, okText: '退回' });
    if (!reason) return;
    this.run(this.money$.returnSchoolPaymentRequest(this.applicationId, request.id, reason));
  }

  async withdraw(request: SchoolPaymentRequestDTO): Promise<void> {
    if (!(await this.ask.confirm({ title: `撤回这条付学校申请（${request.stage} ${studentMoney(request.amount, request.currencyCode)}）？`, okText: '撤回', danger: true }))) return;
    this.run(this.money$.deleteSchoolPaymentRequest(this.applicationId, request.id));
  }

  saveAccount(): void {
    const value = this.account;
    if (!value.accountName.trim() || !value.bankName.trim() || !value.accountNumber.trim()) {
      this.error = '请填写户名、银行和账号。';
      return;
    }
    this.busy = true;
    this.error = '';
    this.money$.createSchoolAccount({
      schoolId: this.schoolId,
      accountName: value.accountName.trim(),
      bankName: value.bankName.trim(),
      accountNumber: value.accountNumber.trim(),
      swiftCode: value.swiftCode.trim() || null,
      bankAddress: value.bankAddress.trim() || null,
      currencyCode: value.currencyCode || null,
      note: value.note.trim() || null,
      isDefault: value.isDefault,
    }).subscribe({
      next: (saved) => {
        this.busy = false;
        this.accountFormOpen = false;
        this.draft.accountId = saved.id;
        this.loadAccounts();
      },
      error: (error) => this.fail(error),
    });
  }

  makeDefault(account: SchoolPayeeAccountDTO, event: Event): void {
    event.preventDefault();
    this.runAccounts(this.money$.makeSchoolAccountDefault(account.id));
  }

  async archive(account: SchoolPayeeAccountDTO, event: Event): Promise<void> {
    event.preventDefault();
    if (!(await this.ask.confirm({ title: `停用这个收款账户（${account.bankName} ${account.accountNumber}）？`, message: '已提交的申请会保留原来的账户信息。', okText: '停用', danger: true }))) return;
    this.runAccounts(this.money$.setSchoolAccountArchived(account.id, true));
  }

  statusLabel(request: SchoolPaymentRequestDTO): string {
    return request.status === 'Paid' ? '已付款' : request.status === 'Returned' ? '已退回' : '等老板付款';
  }

  accountFlag(request: SchoolPaymentRequestDTO): string {
    switch (request.payeeAccountStatus) {
      case 'Verified': return `已付过款的账户${request.payeeAccountIsDefault ? '（常用）' : ''}`;
      case 'Changed': return '账户在提交后被修改过，付款前请和学校核对';
      case 'Missing': return '这个账户已被删除，请核对';
      case 'Offset': return '全部用在校佣金抵扣，不用转账';
      default: return '新账户，还没付过款：付款前请和学校核实账户';
    }
  }

  lines(snapshot: string): string[] {
    return snapshot.split('\n');
  }

  today(): string {
    return nowParts().date;
  }

  /** The options are rebuilt on every check, so the open list needs trackBy (AGENTS: selects close on desktop otherwise). */
  trackHolder(_: number, option: CommissionOffsetOption): string {
    return option.holder;
  }

  trackById(_: number, item: { id: string }): string {
    return item.id;
  }

  /** The request's currency follows the chosen account's (schools are paid in their own currency, 美元, 比索 or other). */
  followAccountCurrency(): void {
    const currency = this.accounts.find((account) => account.id === this.draft.accountId)?.currencyCode?.toUpperCase();
    if (currency && this.currencies.includes(currency)) this.draft.currencyCode = currency;
  }

  /** The account, amount and transfer note, ready to send to whoever goes to the bank (user decision 2026-12-03). */
  copyRequest(request: SchoolPaymentRequestDTO): void {
    this.copy(request.id, payeeCopyText(request.payeeAccountSnapshot, request.amount, request.currencyCode, request.studentName, request.orderNumber));
  }

  copyAccount(account: SchoolPayeeAccountDTO, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.copy(account.id, payeeCopyText(accountSnapshot(account)));
  }

  private copy(id: string, text: string): void {
    copyText(text).then((ok) => {
      if (!ok) return;
      this.copied = id;
      setTimeout(() => { if (this.copied === id) this.copied = ''; }, 2000);
    });
  }

  private loadAccounts(): void {
    this.money$.schoolAccounts(this.schoolId).subscribe({
      next: (accounts) => {
        this.accounts = accounts;
        if (!this.draft.accountId || !accounts.some((account) => account.id === this.draft.accountId)) {
          this.draft.accountId = accounts.find((account) => account.isDefault)?.id ?? accounts[0]?.id ?? '';
          this.followAccountCurrency();
        }
      },
      error: () => (this.accounts = []),
    });
  }

  private runAccounts(request: import('rxjs').Observable<unknown>): void {
    this.busy = true;
    this.error = '';
    request.subscribe({
      next: () => {
        this.busy = false;
        this.loadAccounts();
      },
      error: (error) => this.fail(error),
    });
  }

  private run(request: import('rxjs').Observable<unknown>, after?: () => void): void {
    this.busy = true;
    this.error = '';
    request.subscribe({
      next: () => {
        this.busy = false;
        after?.();
        this.load();
        this.changed.emit();
      },
      error: (error) => this.fail(error),
    });
  }

  private fail(error: { error?: unknown }): void {
    this.busy = false;
    this.error = typeof error?.error === 'string' ? error.error : '保存失败，请稍后重试。';
  }

  private emptyDraft() {
    return {
      stage: '全款', amount: null as number | null, currencyCode: 'USD', hasDue: false, dueDate: '', accountId: '', note: '',
      useOffset: false, offsetHolder: '', offsetAmount: null as number | null,
    };
  }

  private emptyAccount() {
    return { accountName: '', bankName: '', accountNumber: '', swiftCode: '', bankAddress: '', currencyCode: '', note: '', isDefault: false };
  }
}

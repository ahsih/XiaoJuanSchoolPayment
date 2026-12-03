import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { StudentApplicationDTO, StudentPaymentDTO, studentMoney } from '../../interfaces/student-application.dto';
import { StudentRefundDTO, moneyTime, nowParts } from '../../interfaces/money.dto';
import { MoneyService } from '../../services/money.service';

/**
 * 退款 for one offline order (user decision 2026-12-03), for example a WeChat deposit returned after the student paid everything to the
 * company account for an invoice. The order's 主顾问 or 助理顾问 asks to refund part or all of one confirmed payment; the owner, or an
 * employee the owner opened refunds to (canConfirm), sends the money back and confirms, which writes the 学生退款 ledger row and takes
 * the amount off what the student has paid.
 */
@Component({
  selector: 'app-student-refunds-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <section class="rf" *ngIf="allowed">
      <div class="rf-head">
        <h3><mat-icon>currency_exchange</mat-icon>退款 <small>顾问申请，老板退款并确认</small></h3>
        <button type="button" class="rf-primary" *ngIf="!formOpen && refundablePayments.length" (click)="openForm()"><mat-icon>add</mat-icon>申请退款</button>
      </div>
      <ul class="rf-list" *ngIf="refunds.length">
        <li *ngFor="let refund of refunds; trackBy: trackById" [class.done]="refund.status === 'Confirmed'" [class.returned]="refund.status === 'Returned'">
          <div class="rf-main">
            <div class="rf-title">
              <strong>退 {{ money(refund.amount, refund.currencyCode) }}</strong>
              <span class="rf-status">{{ statusLabel(refund) }}</span>
            </div>
            <small>{{ refund.method }} · {{ refund.reason }}</small>
            <small>原收款：{{ refund.paymentSummary }}</small>
            <small>{{ refund.submittedByName }} 申请于 {{ time(refund.submittedAt) }}</small>
            <small *ngIf="refund.status === 'Confirmed'">{{ refund.reviewedByName }} 已退款 {{ time(refund.refundedAt) }}{{ refund.currencyCode !== 'CNY' && refund.cnyAmount ? ' · 实退 ' + money(refund.cnyAmount, 'CNY') : '' }}</small>
            <small class="rf-review" *ngIf="refund.reviewNote">{{ refund.status === 'Returned' ? '退回原因' : '备注' }}：{{ refund.reviewNote }}</small>
            <div class="rf-confirm" *ngIf="confirming?.id === refund.id" (keydown.enter)="$event.preventDefault()">
              <label>退款日期<input type="date" [(ngModel)]="confirmDraft.date" /></label>
              <label>时间<input type="time" [(ngModel)]="confirmDraft.time" /></label>
              <label *ngIf="refund.currencyCode !== 'CNY'">实际退出人民币<input type="number" min="0" [(ngModel)]="confirmDraft.cny" /></label>
              <label class="wide">备注（可不填）<input [(ngModel)]="confirmDraft.note" maxlength="500" /></label>
              <div class="rf-buttons">
                <button type="button" (click)="confirming = null">取消</button>
                <button type="button" class="rf-primary" (click)="confirm(refund)" [disabled]="busy">确认已退款</button>
              </div>
            </div>
          </div>
          <div class="rf-actions" *ngIf="refund.status !== 'Confirmed' && confirming?.id !== refund.id">
            <button type="button" class="rf-primary" *ngIf="canConfirm && refund.status === 'Pending'" (click)="startConfirm(refund)">已退款，确认</button>
            <button type="button" *ngIf="canConfirm && refund.status === 'Pending'" (click)="sendBack(refund)" [disabled]="busy">退回</button>
            <button type="button" (click)="withdraw(refund)" [disabled]="busy">撤回</button>
          </div>
        </li>
      </ul>

      <div class="rf-form" *ngIf="formOpen" (keydown.enter)="$event.preventDefault()">
        <label class="wide">退哪一笔收款
          <select [(ngModel)]="draft.paymentId" (ngModelChange)="fillAmount()">
            <option *ngFor="let payment of refundablePayments; trackBy: trackById" [value]="payment.id">{{ paymentLabel(payment) }}</option>
          </select>
        </label>
        <label>退款金额<input type="number" min="0" [(ngModel)]="draft.amount" /></label>
        <label>退款方式
          <select [(ngModel)]="draft.method"><option *ngFor="let method of methods" [value]="method">{{ method }}</option></select>
        </label>
        <label class="wide">退款原因<input [(ngModel)]="draft.reason" maxlength="500" placeholder="例如：学生已全额转对公开发票，退回微信定金" /></label>
        <div class="rf-buttons">
          <button type="button" (click)="formOpen = false">取消</button>
          <button type="button" class="rf-primary" (click)="submit()" [disabled]="busy">提交给老板退款</button>
        </div>
      </div>
      <p class="rf-hint" *ngIf="!refunds.length && !formOpen">{{ refundablePayments.length ? '还没有退款申请。' : '有已确认到账的收款后，才能申请退款。' }}</p>
      <p class="rf-error" *ngIf="error" role="alert">{{ error }}</p>
    </section>
  `,
  styles: [`
    .rf { margin-top: 14px; padding: 12px 14px; border: 1px solid #dfe7e3; border-radius: 12px; background: #fbfcfc; }
    .rf-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
    .rf h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0; font-size: 16px; }
    .rf h3 mat-icon { color: #007a59; }
    .rf h3 small { color: #697782; font-size: 12px; font-weight: 600; }
    .rf button { display: inline-flex; align-items: center; gap: 4px; padding: 6px 11px; border: 1px solid #006b4f; border-radius: 8px; background: #fff; color: #006b4f; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .rf button mat-icon { width: 17px; height: 17px; font-size: 17px; }
    .rf button.rf-primary { background: #006b4f; color: #fff; }
    .rf button:disabled { opacity: .5; cursor: default; }
    .rf-list { display: grid; gap: 8px; margin: 10px 0 0; padding: 0; list-style: none; }
    .rf-list li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: start; padding: 10px 12px; border: 1px solid #e8ecee; border-left: 4px solid #d69b25; border-radius: 10px; background: #fff; }
    .rf-list li.done { border-left-color: #188260; }
    .rf-list li.returned { border-left-color: #d05245; }
    .rf-main { display: grid; gap: 3px; min-width: 0; }
    .rf-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .rf-status { padding: 2px 8px; border-radius: 999px; background: #fff2cf; color: #8d6200; font-size: 12px; font-weight: 700; }
    li.done .rf-status { background: #e6f5ed; color: #16704f; }
    li.returned .rf-status { background: #fff0ee; color: #a63f34; }
    .rf small { color: #697782; font-size: 12px; overflow-wrap: anywhere; }
    .rf-review { color: #a63f34 !important; font-weight: 700; }
    .rf-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 5px; max-width: 240px; }
    .rf-form, .rf-confirm { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; align-items: end; margin-top: 10px; padding: 12px; border: 1px solid #a9ccc1; border-radius: 10px; background: #eef8f4; }
    .rf-form label, .rf-confirm label { display: grid; gap: 4px; color: #4b5b66; font-size: 13px; font-weight: 700; }
    .rf .wide, .rf-buttons { grid-column: 1 / -1; }
    .rf input, .rf select { width: 100%; min-height: 36px; box-sizing: border-box; padding: 6px 9px; border: 1px solid #d8e0e4; border-radius: 8px; font: inherit; background: #fff; }
    .rf-buttons { display: flex; justify-content: flex-end; gap: 8px; }
    .rf-hint { margin: 8px 0 0; color: #697782; font-size: 12px; }
    .rf-error { margin: 8px 0 0; color: #b42318; }
    @media (max-width: 640px) {
      .rf-list li { grid-template-columns: 1fr; }
      .rf-actions { justify-content: flex-start; max-width: none; }
    }
  `],
})
export class StudentRefundsPanelComponent implements OnChanges {
  private readonly money$ = inject(MoneyService);
  @Input({ required: true }) application!: StudentApplicationDTO;
  /** The owner, or an employee given 确认退款. */
  @Input() canConfirm = false;
  /** A refund was confirmed: the page reloads the order's paid totals. */
  @Output() readonly changed = new EventEmitter<void>();

  readonly methods = ['原路退回', '微信', '支付宝', '银行转账', '其他'];
  readonly money = studentMoney;
  readonly time = moneyTime;
  allowed = false;
  refunds: StudentRefundDTO[] = [];
  formOpen = false;
  confirming: StudentRefundDTO | null = null;
  busy = false;
  error = '';
  draft = { paymentId: '', amount: null as number | null, method: '原路退回', reason: '' };
  confirmDraft = { date: '', time: '', cny: null as number | null, note: '' };
  private loadedFor = '';

  ngOnChanges(): void {
    if (this.application.id !== this.loadedFor) {
      this.loadedFor = this.application.id;
      this.formOpen = false;
      this.confirming = null;
      this.error = '';
      this.refunds = [];
      this.allowed = false;
    }
    this.load();
  }

  /** Confirmed payments with something left to refund (pending and done refunds count). */
  get refundablePayments(): StudentPaymentDTO[] {
    return this.application.payments.filter((payment) => payment.reviewStatus === 'Confirmed' && this.left(payment) > 0);
  }

  load(): void {
    const id = this.application.id;
    this.money$.refunds(id).subscribe({
      next: (refunds) => {
        if (id !== this.application.id) return;
        this.allowed = true;
        this.refunds = refunds;
      },
      error: () => (this.allowed = false),
    });
  }

  openForm(): void {
    const first = this.refundablePayments[0];
    this.draft = { paymentId: first?.id ?? '', amount: null, method: '原路退回', reason: '' };
    this.fillAmount();
    this.formOpen = true;
  }

  fillAmount(): void {
    const payment = this.application.payments.find((item) => item.id === this.draft.paymentId);
    this.draft.amount = payment ? this.left(payment) : null;
  }

  submit(): void {
    const amount = Number(this.draft.amount);
    if (!this.draft.paymentId || !(amount > 0)) {
      this.error = '请选择要退的收款并填写金额。';
      return;
    }
    if (!this.draft.reason.trim()) {
      this.error = '请填写退款原因。';
      return;
    }
    this.run(this.money$.submitRefund(this.application.id, {
      studentPaymentId: this.draft.paymentId,
      amount,
      method: this.draft.method,
      reason: this.draft.reason.trim(),
    }), () => (this.formOpen = false));
  }

  startConfirm(refund: StudentRefundDTO): void {
    const now = nowParts();
    this.confirmDraft = { date: now.date, time: now.time, cny: null, note: '' };
    this.confirming = refund;
  }

  confirm(refund: StudentRefundDTO): void {
    if (!this.confirmDraft.date || !this.confirmDraft.time) {
      this.error = '请填写退款日期和时间。';
      return;
    }
    if (refund.currencyCode !== 'CNY' && !(Number(this.confirmDraft.cny) > 0)) {
      this.error = '外币退款请填写实际退出的人民币金额。';
      return;
    }
    this.run(this.money$.confirmRefund(this.application.id, refund.id, {
      refundedAt: `${this.confirmDraft.date}T${this.confirmDraft.time}`,
      cnyAmount: refund.currencyCode === 'CNY' ? null : Number(this.confirmDraft.cny),
      note: this.confirmDraft.note.trim() || null,
    }), () => {
      this.confirming = null;
      this.changed.emit();
    });
  }

  sendBack(refund: StudentRefundDTO): void {
    const reason = window.prompt('退回原因（会显示给申请的顾问）')?.trim();
    if (!reason) return;
    this.run(this.money$.returnRefund(this.application.id, refund.id, reason));
  }

  withdraw(refund: StudentRefundDTO): void {
    if (!window.confirm(`撤回这条退款申请（${studentMoney(refund.amount, refund.currencyCode)}）？`)) return;
    this.run(this.money$.deleteRefund(this.application.id, refund.id));
  }

  statusLabel(refund: StudentRefundDTO): string {
    return refund.status === 'Confirmed' ? '已退款' : refund.status === 'Returned' ? '已退回' : '等老板退款';
  }

  paymentLabel(payment: StudentPaymentDTO): string {
    return `${payment.paymentType} · ${payment.paymentMethod}${payment.receivingAccount ? ' · ' + payment.receivingAccount : ''} · ${moneyTime(payment.paidAt)} · ${studentMoney(payment.amount, payment.currencyCode)}（可退 ${studentMoney(this.left(payment), payment.currencyCode)}）`;
  }

  trackById(_: number, item: { id: string }): string {
    return item.id;
  }

  /** What is left to refund on a payment: its amount less every refund of it that is pending or done. */
  private left(payment: StudentPaymentDTO): number {
    const used = this.refunds
      .filter((refund) => refund.studentPaymentId === payment.id && refund.status !== 'Returned')
      .reduce((sum, refund) => sum + refund.amount, 0);
    return Math.max(0, Math.round((payment.amount - used) * 100) / 100);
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
}

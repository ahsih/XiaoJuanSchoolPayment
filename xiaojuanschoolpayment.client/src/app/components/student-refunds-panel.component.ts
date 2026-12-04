import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { StudentApplicationDTO, StudentPaymentDTO, studentMoney } from '../../interfaces/student-application.dto';
import { DEPOSIT_RULE, REFUND_KINDS, StudentRefundDTO, moneyTime, nowParts } from '../../interfaces/money.dto';
import { FileDropDirective } from './file-drop.directive';
import { MoneyService } from '../../services/money.service';
import { AdminAskService } from './admin-ask.service';

/**
 * 退款 for one offline order (user decision 2026-12-03), for example a WeChat deposit returned after the student paid everything to the
 * company account for an invoice. The order's 主顾问 or 助理顾问 asks to refund part or all of one confirmed payment; the owner, or an
 * employee the owner opened refunds to (canConfirm), sends the money back and confirms, which writes the 学生退款 ledger row and takes
 * the amount off what the student has paid.
 */
@Component({
  selector: 'app-student-refunds-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, FileDropDirective],
  template: `
    <section class="rf" *ngIf="allowed">
      <div class="rf-head">
        <h3><mat-icon>currency_exchange</mat-icon>退款 <small>顾问申请，老板退款并确认</small></h3>
        <button type="button" class="rf-primary" *ngIf="!formOpen && refundablePayments.length" (click)="openForm()"><mat-icon>add</mat-icon>申请退款</button>
      </div>
      <ul class="rf-list" *ngIf="refunds.length">
        <li *ngFor="let refund of refunds; trackBy: trackById" [id]="'refund-' + refund.id" [class.done]="refund.status === 'Confirmed'" [class.returned]="refund.status === 'Returned'">
          <div class="rf-main">
            <div class="rf-title">
              <strong>退 {{ money(refund.amount, refund.currencyCode) }}</strong>
              <span class="rf-status">{{ statusLabel(refund) }}</span>
              <span class="rf-kind">{{ refund.kind }}</span>
              <span class="rf-exception" *ngIf="refund.depositException">定金例外 · 只有老板能确认</span>
            </div>
            <small>{{ refund.method }} · {{ refund.reason }}</small>
            <small>原收款：{{ refund.paymentSummary }}</small>
            <small>{{ refund.submittedByName }} 申请于 {{ time(refund.submittedAt) }}</small>
            <small *ngIf="refund.status === 'Confirmed'">{{ refund.reviewedByName }} 已退款 {{ time(refund.refundedAt) }}{{ refund.currencyCode !== 'CNY' && refund.cnyAmount ? ' · 实退 ' + money(refund.cnyAmount, 'CNY') : '' }}
              <button type="button" class="rf-link" *ngIf="refund.proofUrl" (click)="openProof(refund)">退款凭证</button></small>
            <small class="rf-review" *ngIf="refund.reviewNote">{{ refund.status === 'Returned' ? '退回原因' : '备注' }}：{{ refund.reviewNote }}</small>
            <div class="rf-confirm" *ngIf="confirming?.id === refund.id" (keydown.enter)="$event.preventDefault()">
              <label>退款日期<input type="date" [(ngModel)]="confirmDraft.date" /></label>
              <label>时间<input type="time" [(ngModel)]="confirmDraft.time" /></label>
              <label *ngIf="refund.currencyCode !== 'CNY'">实际退出人民币<input type="number" min="0" [(ngModel)]="confirmDraft.cny" /></label>
              <label class="wide">备注（可不填）<input [(ngModel)]="confirmDraft.note" maxlength="500" /></label>
              <div class="rf-upload wide" appFileDrop="self" [fileDropAccept]="accept" [fileDropMaxBytes]="maxBytes" [fileDropDisabled]="busy" (filesSelected)="proof = $event[0] ?? null" (fileDropError)="error = $event">
                <label class="rf-file"><mat-icon>upload_file</mat-icon>退款凭证（必传：转账截图或回单）<input type="file" [accept]="accept" [disabled]="busy" /></label>
                <span class="rf-chosen" *ngIf="proof">{{ proof.name }}</span>
                <small>PDF 或图片，最多 15MB；也可以拖进来，或点本框后按 Ctrl/⌘+V 粘贴</small>
              </div>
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
        <label>退款类型
          <select [(ngModel)]="draft.kind"><option value="">请选择</option><option *ngFor="let kind of kinds" [value]="kind">{{ kind }}</option></select>
        </label>
        <label>退款金额<input type="number" min="0" [(ngModel)]="draft.amount" /></label>
        <label>退款方式
          <select [(ngModel)]="draft.method"><option *ngFor="let method of methods" [value]="method">{{ method }}</option></select>
        </label>
        <label class="wide">退款原因<input [(ngModel)]="draft.reason" maxlength="500" placeholder="例如：学生已全额转对公开发票，退回微信定金" /></label>
        <div class="rf-deposit wide" *ngIf="depositCancel">
          <p><mat-icon>warning</mat-icon>{{ depositRule }}</p>
          <label class="rf-check"><input type="checkbox" [(ngModel)]="draft.depositException" />这是例外，仍要退定金（只有老板能确认）</label>
        </div>
        <div class="rf-buttons">
          <button type="button" (click)="formOpen = false">取消</button>
          <button type="button" class="rf-primary" (click)="submit()" [disabled]="busy">提交给老板退款</button>
        </div>
      </div>
      <p class="rf-hint" *ngIf="!refunds.length && !formOpen">{{ refundablePayments.length ? '还没有退款申请。' : '有已确认到账的收款后，才能申请退款。' }}</p>
      <p class="rf-hint" *ngIf="hasDirectPayments">学生直接付给学校的钱由学校退，不在这里申请。</p>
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
    .rf-kind { padding: 2px 8px; border-radius: 999px; background: #eef1f3; color: #4b5b66; font-size: 12px; font-weight: 700; }
    .rf-exception { padding: 2px 8px; border-radius: 999px; background: #fff0ee; color: #a63f34; font-size: 12px; font-weight: 700; }
    .rf button.rf-link { margin-left: 6px; padding: 0 6px; border: 0; background: transparent; color: #006b4f; text-decoration: underline; font-size: 12px; }
    .rf-upload { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px; border: 1px dashed #a9ccc1; border-radius: 8px; background: #fff; }
    .rf-upload .rf-file { position: relative; display: inline-flex; align-items: center; gap: 4px; padding: 6px 10px; border: 1px solid #006b4f; border-radius: 8px; color: #006b4f; cursor: pointer; }
    .rf-upload .rf-file input { position: absolute; inset: 0; min-height: 0; opacity: 0; cursor: pointer; }
    .rf-upload mat-icon, .rf-deposit mat-icon { width: 18px; height: 18px; font-size: 18px; }
    .rf-chosen { font-size: 13px; font-weight: 700; overflow-wrap: anywhere; }
    .rf-upload small { flex-basis: 100%; }
    .rf-deposit { display: grid; gap: 6px; padding: 8px 10px; border-radius: 8px; background: #fff4e5; color: #8a4b00; font-size: 13px; font-weight: 700; }
    .rf-deposit p { display: flex; align-items: center; gap: 6px; margin: 0; }
    .rf label.rf-check { display: flex; align-items: center; gap: 6px; }
    .rf-check input { width: auto; min-height: 0; }
    @media (max-width: 640px) {
      .rf-list li { grid-template-columns: 1fr; }
      .rf-actions { justify-content: flex-start; max-width: none; }
    }
  `],
})
export class StudentRefundsPanelComponent implements OnChanges {
  private readonly money$ = inject(MoneyService);
  private readonly ask = inject(AdminAskService);
  @Input({ required: true }) application!: StudentApplicationDTO;
  /** The owner, or an employee given 确认退款. */
  @Input() canConfirm = false;
  /** A refund was confirmed: the page reloads the order's paid totals. */
  @Output() readonly changed = new EventEmitter<void>();

  readonly methods = ['原路退回', '微信', '支付宝', '银行转账', '其他'];
  readonly kinds = REFUND_KINDS;
  readonly depositRule = DEPOSIT_RULE;
  readonly accept = '.pdf,.png,.jpg,.jpeg,.webp';
  readonly maxBytes = 15 * 1024 * 1024;
  /** The refund's transfer screenshot or slip, required to confirm (2026-12-03). */
  proof: File | null = null;
  readonly money = studentMoney;
  readonly time = moneyTime;
  allowed = false;
  refunds: StudentRefundDTO[] = [];
  formOpen = false;
  confirming: StudentRefundDTO | null = null;
  busy = false;
  error = '';
  draft = { paymentId: '', kind: '', amount: null as number | null, method: '原路退回', reason: '', depositException: false };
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

  /** Confirmed payments to the company with something left to refund; money paid straight to the school is refunded by the school. */
  get refundablePayments(): StudentPaymentDTO[] {
    return this.application.payments.filter((payment) => payment.reviewStatus === 'Confirmed' && !payment.paidToSchool && this.left(payment) > 0);
  }

  get hasDirectPayments(): boolean {
    return this.application.payments.some((payment) => payment.reviewStatus === 'Confirmed' && payment.paidToSchool);
  }

  /** A 定金 refunded because the student cancels: against the company rule, so it must be marked an exception. */
  get depositCancel(): boolean {
    const payment = this.application.payments.find((item) => item.id === this.draft.paymentId);
    return this.draft.kind === '取消报名退款' && !!payment?.paymentType.includes('定金');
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
    this.draft = { paymentId: first?.id ?? '', kind: '', amount: null, method: '原路退回', reason: '', depositException: false };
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
    if (!this.draft.kind) {
      this.error = '请选择退款类型。';
      return;
    }
    if (!this.draft.reason.trim()) {
      this.error = '请填写退款原因。';
      return;
    }
    if (this.depositCancel && !this.draft.depositException) {
      this.error = DEPOSIT_RULE + '确实要退的，请勾选例外，由老板确认。';
      return;
    }
    this.run(this.money$.submitRefund(this.application.id, {
      studentPaymentId: this.draft.paymentId,
      amount,
      method: this.draft.method,
      reason: this.draft.reason.trim(),
      kind: this.draft.kind,
      depositException: this.depositCancel && this.draft.depositException,
    }), () => (this.formOpen = false));
  }

  startConfirm(refund: StudentRefundDTO): void {
    const now = nowParts();
    this.confirmDraft = { date: now.date, time: now.time, cny: null, note: '' };
    this.proof = null;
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
    if (!this.proof) {
      this.error = '请上传退款凭证（转账截图或回单）。';
      return;
    }
    this.run(this.money$.confirmRefund(this.application.id, refund.id, {
      refundedAt: `${this.confirmDraft.date}T${this.confirmDraft.time}`,
      cnyAmount: refund.currencyCode === 'CNY' ? null : Number(this.confirmDraft.cny),
      note: this.confirmDraft.note.trim() || null,
    }, this.proof), () => {
      this.confirming = null;
      this.proof = null;
      this.changed.emit();
    });
  }

  openProof(refund: StudentRefundDTO): void {
    if (refund.proofUrl) this.money$.openProof(refund.proofUrl, refund.proofFileName);
  }

  async sendBack(refund: StudentRefundDTO): Promise<void> {
    const reason = await this.ask.prompt({ title: '退回这条退款申请', input: { label: '退回原因（会显示给申请的顾问）' }, okText: '退回' });
    if (!reason) return;
    this.run(this.money$.returnRefund(this.application.id, refund.id, reason));
  }

  async withdraw(refund: StudentRefundDTO): Promise<void> {
    if (!(await this.ask.confirm({ title: `撤回这条退款申请（${studentMoney(refund.amount, refund.currencyCode)}）？`, okText: '撤回', danger: true }))) return;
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

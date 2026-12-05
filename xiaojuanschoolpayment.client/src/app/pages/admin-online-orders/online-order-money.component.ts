import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Observable } from 'rxjs';
import { studentMoney } from '../../../interfaces/student-application.dto';
import {
  ONLINE_REFUND_KINDS,
  ONLINE_REFUND_METHODS,
  OnlineOrderRefundDTO,
  OnlinePartnerPaymentDTO,
} from '../../../interfaces/online-course.dto';
import { moneyTime, nowParts } from '../../../interfaces/money.dto';
import { OnlineOrderDTO } from '../../../interfaces/student-order.dto';
import { OnlineCourseService } from '../../../services/online-course.service';
import { AdminAskService } from '../../components/admin-ask.service';
import { FileDropDirective } from '../../components/file-drop.directive';
import { FilePreviewService } from '../../components/file-preview.component';

/**
 * 退款 and 付合作方 of an online order (2026-12-05, as on offline orders): a refund is asked for against one confirmed receipt and
 * confirmed with the screenshot by whoever may confirm refunds (a 取消退款 after the course account opened only by the owner); what we
 * owe 11 Talk or CPILS is asked for here and paid with the bank slip by whoever may pay schools. Never shown to a 助理顾问.
 */
@Component({
  selector: 'app-online-order-money',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, FileDropDirective],
  templateUrl: './online-order-money.component.html',
  styleUrls: ['../admin-finance.css', './online-order-lessons.component.css', './online-order-money.component.css'],
})
export class OnlineOrderMoneyComponent {
  private readonly api = inject(OnlineCourseService);
  private readonly ask = inject(AdminAskService);
  private readonly preview = inject(FilePreviewService);

  @Input({ required: true }) order!: OnlineOrderDTO;
  @Input() canRefund = false;
  @Input() canPaySchools = false;
  @Input() isOwner = false;
  @Output() changed = new EventEmitter<void>();

  readonly money = studentMoney;
  readonly time = moneyTime;
  readonly kinds = ONLINE_REFUND_KINDS;
  readonly methods = ONLINE_REFUND_METHODS;
  readonly maxBytes = 15 * 1024 * 1024;
  busy = false;
  error = '';

  refundForm: { paymentId: string; amount: number | null; kind: string; method: string; reason: string } | null = null;
  confirmForm: { refund: OnlineOrderRefundDTO; amount: number | null; date: string; time: string; cny: number | null; note: string; file: File | null } | null = null;
  partnerForm: { amount: number | null; dueDate: string; note: string } | null = null;
  payForm: { row: OnlinePartnerPaymentDTO; date: string; time: string; account: string; amount: number | null; cny: number | null; note: string; file: File | null } | null = null;

  get confirmedPayments() {
    return this.order.payments.filter((payment) => payment.reviewStatus === 'Confirmed');
  }

  get showPartner(): boolean {
    return this.order.canSeePartner && this.order.partner !== '思达启航';
  }

  /** What is still to ask for: the cost rule's amount minus what is paid or asked. */
  get partnerToAsk(): number {
    const due = this.order.partnerDueCny ?? 0;
    return Math.max(0, Math.round((due - this.order.partnerPaidCny - this.order.partnerPendingCny) * 100) / 100);
  }

  statusLabel(status: string): string {
    return { PendingReview: '待确认', Pending: '待付款', Confirmed: '已退款', Paid: '已付款', Returned: '已退回' }[status] ?? status;
  }

  // ----- 退款 -----

  startRefund(): void {
    const first = this.confirmedPayments[0];
    this.refundForm = { paymentId: first?.id ?? '', amount: null, kind: '多付退回', method: '原路退回', reason: '' };
  }

  saveRefund(): void {
    const form = this.refundForm;
    if (!form || this.busy) return;
    if (!form.paymentId || !(Number(form.amount) > 0) || !form.reason.trim()) { this.error = '请选择收款、填写退款金额和原因。'; return; }
    this.run(this.api.submitRefund(this.order.id, {
      onlineOrderPaymentId: form.paymentId, amount: Number(form.amount), kind: form.kind, method: form.method, reason: form.reason.trim(),
    }), () => (this.refundForm = null));
  }

  startConfirm(refund: OnlineOrderRefundDTO): void {
    const now = nowParts();
    this.confirmForm = { refund, amount: refund.amount, date: now.date, time: now.time, cny: refund.currencyCode === 'CNY' ? null : null, note: '', file: null };
  }

  saveConfirm(): void {
    const form = this.confirmForm;
    if (!form || this.busy) return;
    if (!form.file) { this.error = '请上传退款截图。'; return; }
    if (form.refund.currencyCode !== 'CNY' && !(Number(form.cny) > 0)) { this.error = '外币退款请填写实际退出的人民币金额。'; return; }
    this.run(this.api.confirmRefund(this.order.id, form.refund.id, {
      amount: Number(form.amount) || undefined, refundedAt: `${form.date}T${form.time || '00:00'}`,
      cnyAmount: form.refund.currencyCode === 'CNY' ? undefined : Number(form.cny), note: form.note.trim() || undefined,
    }, form.file), () => (this.confirmForm = null));
  }

  async returnRefund(refund: OnlineOrderRefundDTO): Promise<void> {
    const reason = await this.ask.prompt({ title: '退回退款申请', input: { label: '退回原因', placeholder: '例如：金额和学生沟通的不一致', required: true }, okText: '退回' });
    if (reason) this.run(this.api.returnRefund(this.order.id, refund.id, reason));
  }

  async deleteRefund(refund: OnlineOrderRefundDTO): Promise<void> {
    if (await this.ask.confirm({ title: '撤回这条退款申请？', okText: '撤回', danger: true })) this.run(this.api.deleteRefund(this.order.id, refund.id));
  }

  viewRefund(refund: OnlineOrderRefundDTO): void {
    this.preview.open(this.api.refundProof(this.order.id, refund.id), `${this.order.orderNumber}-退款截图`);
  }

  // ----- 付合作方 -----

  startPartner(): void {
    this.partnerForm = { amount: this.partnerToAsk || null, dueDate: '', note: '' };
  }

  savePartner(): void {
    const form = this.partnerForm;
    if (!form || this.busy) return;
    if (!(Number(form.amount) > 0)) { this.error = '请填写要付给合作方的金额。'; return; }
    this.run(this.api.submitPartner(this.order.id, { amount: Number(form.amount), currencyCode: 'CNY', dueDate: form.dueDate || undefined, note: form.note.trim() || undefined }),
      () => (this.partnerForm = null));
  }

  startPay(row: OnlinePartnerPaymentDTO): void {
    const now = nowParts();
    this.payForm = { row, date: now.date, time: now.time, account: '', amount: row.amount, cny: null, note: '', file: null };
  }

  savePay(): void {
    const form = this.payForm;
    if (!form || this.busy) return;
    if (!form.file) { this.error = '请上传付款回单。'; return; }
    if (form.row.currencyCode !== 'CNY' && !(Number(form.cny) > 0)) { this.error = '外币付款请填写实际付出的人民币金额。'; return; }
    this.run(this.api.payPartner({
      ids: form.row.id, paidAt: `${form.date}T${form.time || '00:00'}`, account: form.account.trim() || undefined,
      amount: Number(form.amount) !== form.row.amount ? Number(form.amount) : undefined,
      cnyAmount: form.row.currencyCode === 'CNY' ? undefined : Number(form.cny), note: form.note.trim() || undefined,
    }, form.file), () => (this.payForm = null));
  }

  async returnPartner(row: OnlinePartnerPaymentDTO): Promise<void> {
    const reason = await this.ask.prompt({ title: '退回付合作方申请', input: { label: '退回原因', required: true }, okText: '退回' });
    if (reason) this.run(this.api.returnPartner(this.order.id, row.id, reason));
  }

  async deletePartner(row: OnlinePartnerPaymentDTO): Promise<void> {
    if (await this.ask.confirm({ title: '撤回这条付合作方申请？', okText: '撤回', danger: true })) this.run(this.api.deletePartner(this.order.id, row.id));
  }

  async undoPartner(row: OnlinePartnerPaymentDTO): Promise<void> {
    const reason = await this.ask.prompt({
      title: '撤销这笔付款？', message: '会删除对应的付款流水，申请回到待付款。', input: { label: '撤销原因', required: true }, okText: '撤销付款',
    });
    if (reason) this.run(this.api.undoPartner(this.order.id, row.id, reason));
  }

  viewPartner(row: OnlinePartnerPaymentDTO): void {
    this.preview.open(this.api.partnerProof(this.order.id, row.id), `${this.order.orderNumber}-付合作方回单`);
  }

  private run(request: Observable<unknown>, done?: () => void): void {
    this.busy = true;
    this.error = '';
    request.subscribe({
      next: () => {
        this.busy = false;
        done?.();
        this.changed.emit();
      },
      error: (error) => {
        this.busy = false;
        this.error = typeof error?.error === 'string' ? error.error : '操作失败，请稍后重试。';
      },
    });
  }
}

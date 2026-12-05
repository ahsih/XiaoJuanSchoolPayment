import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { SchoolContentReviewDTO } from '../../../interfaces/school-content.dto';
import { StudentApplicationDTO, StudentPaymentDTO } from '../../../interfaces/student-application.dto';
import { AdminReviewQueueService } from '../../../services/admin-review-queue.service';
import { OnlineOrderPaymentDTO, OrderDeletionRequestDTO } from '../../../interfaces/student-order.dto';
import { StudentApplicationService } from '../../../services/student-application.service';
import { AdminAskService } from '../../components/admin-ask.service';
import { SchoolPaymentRequestDTO, StudentRefundDTO, moneyTime, schoolDueLabel } from '../../../interfaces/money.dto';
import { copyText, payeeCopyText } from '../../components/copy-text';
import { studentMoney } from '../../../interfaces/student-application.dto';

@Component({
  selector: 'app-admin-content-reviews',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterLink],
  templateUrl: './admin-content-reviews.component.html',
  styleUrl: './admin-content-reviews.component.css',
})
export class AdminContentReviewsComponent implements OnInit {
  reviews: SchoolContentReviewDTO[] = [];
  studentReviews: StudentApplicationDTO[] = [];
  paymentReviews: StudentPaymentDTO[] = [];
  /** 付学校申请 and 退款申请 waiting for the signed-in employee (only the kinds the owner lets them handle). */
  schoolPaymentRequests: SchoolPaymentRequestDTO[] = [];
  refunds: StudentRefundDTO[] = [];
  /** 线上收款 waiting for confirmation; confirmed on 线上订单 (2026-12-03: every approval is listed here). */
  onlinePaymentReviews: OnlineOrderPaymentDTO[] = [];
  /** 学校资料 uploads waiting for this employee; each is approved in the library's 待审核 list (2026-12-04). */
  libraryReviews = 0;
  /** Requests to delete an order made by mistake, decided here by the owner (2026-12-05). */
  deleteRequests: OrderDeletionRequestDTO[] = [];
  deciding = '';
  private readonly students = inject(StudentApplicationService);
  private readonly ask = inject(AdminAskService);
  /** Lists that did not load; the rest still show. */
  failedParts: string[] = [];
  readonly money = studentMoney;
  readonly time = moneyTime;
  readonly due = schoolDueLabel;
  /** The request whose account was just copied (shows 已复制 for a moment). */
  copied = '';

  /** The school's account, amount and transfer note, ready to send to whoever goes to the bank (user decision 2026-12-03). */
  copyAccount(request: SchoolPaymentRequestDTO): void {
    copyText(payeeCopyText(request.payeeAccountSnapshot, request.amount, request.currencyCode, request.studentName, request.orderNumber)).then((ok) => {
      if (!ok) return;
      this.copied = request.id;
      setTimeout(() => { if (this.copied === request.id) this.copied = ''; }, 2000);
    });
  }
  isLoading = true;
  errorMessage = '';

  /** 管理 and the owner review every student record; a 主顾问 gets their own students' records from the server (user decision 2026-12-03). */
  readonly isPublisher: boolean;

  constructor(
    private readonly queue: AdminReviewQueueService,
    auth: AuthService,
  ) {
    this.isPublisher = auth.getRoles().some(role => ['admin', 'manager'].includes(role.toLowerCase()));
  }

  ngOnInit(): void {
    this.load();
  }

  /** Every school's changes are checked in its one-window workspace. */
  reviewLink(_review: SchoolContentReviewDTO): string {
    return '/admin/school';
  }

  reviewParams(review: SchoolContentReviewDTO): Record<string, string> {
    return { schoolId: review.schoolId, tab: 'courses' };
  }

  load(): void {
    this.isLoading = true;
    this.errorMessage = '';
    // The same lists as the number on the 审核与发布 menu item, which this load also refreshes.
    this.queue.load().pipe(finalize(() => this.isLoading = false)).subscribe({
      next: (queue) => {
        this.reviews = queue.schoolReviews;
        this.studentReviews = queue.studentReviews;
        this.paymentReviews = queue.paymentReviews;
        this.onlinePaymentReviews = queue.onlinePaymentReviews;
        // Nearest school deadline first; requests without one last.
        this.schoolPaymentRequests = [...queue.moneyQueue.schoolPaymentRequests].sort((a, b) =>
          (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || a.submittedAt.localeCompare(b.submittedAt));
        this.refunds = queue.moneyQueue.refunds;
        this.libraryReviews = queue.libraryReviews;
        this.deleteRequests = queue.deleteRequests;
        this.failedParts = queue.failed;
        if (queue.failed.length) this.errorMessage = `${queue.failed.join('、')}没有读到，下面可能不全，请稍后点“刷新列表”。`;
      },
      error: () => this.errorMessage = '审核列表加载失败，请稍后重试。',
    });
  }

  get isEmpty(): boolean {
    return !this.reviews.length && !this.studentReviews.length && !this.paymentReviews.length && !this.onlinePaymentReviews.length
      && !this.schoolPaymentRequests.length && !this.refunds.length && !this.libraryReviews && !this.deleteRequests.length;
  }

  async approveDelete(request: OrderDeletionRequestDTO): Promise<void> {
    if (this.deciding) return;
    const name = `${request.studentName ?? ''}${request.orderNumber ? '（' + request.orderNumber + '）' : ''}`;
    if (!(await this.ask.confirm({ title: `删除 ${name}？`, message: `${request.requestedByName || '员工'}的申请：${request.reason}。删除后不能恢复。`, okText: '同意删除', danger: true }))) return;
    this.decide(request, this.students.approveDelete(request.id), `已删除 ${name}`);
  }

  async returnDelete(request: OrderDeletionRequestDTO): Promise<void> {
    if (this.deciding) return;
    const reason = await this.ask.prompt({ title: '退回删除申请', message: '订单保留，申请人会收到退回原因。', okText: '退回', input: { label: '退回原因', placeholder: '例如：不是重复单，两段课程分开收费' } });
    const text = reason?.trim();
    if (!text) return;
    this.decide(request, this.students.returnDelete(request.id, text), '已退回，申请人会收到通知');
  }

  deleteNotice = '';

  private decide(request: OrderDeletionRequestDTO, call: ReturnType<StudentApplicationService['approveDelete']>, done: string): void {
    this.deciding = request.id;
    call.pipe(finalize(() => this.deciding = '')).subscribe({
      next: () => {
        this.deleteRequests = this.deleteRequests.filter((item) => item.id !== request.id);
        this.deleteNotice = done;
        this.queue.refresh(true);
      },
      error: (error) => this.deleteNotice = typeof error?.error === 'string' ? error.error : '操作失败，请稍后重试。',
    });
  }

  /** The submitter's own words; hidden when the summary is just the automatic change list shown below it. */
  ownNote(review: StudentApplicationDTO): string | null {
    const summary = (review.changeSummary ?? '').trim();
    const auto = (review.pendingChanges ?? []).join('；');
    return summary && summary !== auto && summary !== '只改了内部信息，学生看到的内容没有变化' ? summary : null;
  }
}

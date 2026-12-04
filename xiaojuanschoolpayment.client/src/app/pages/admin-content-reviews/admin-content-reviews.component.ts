import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, switchMap } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { SchoolContentReviewDTO } from '../../../interfaces/school-content.dto';
import { StudentApplicationDTO, StudentPaymentDTO } from '../../../interfaces/student-application.dto';
import { SchoolContentService } from '../../../services/school-content.service';
import { StudentApplicationService } from '../../../services/student-application.service';
import { MoneyService } from '../../../services/money.service';
import { MoneyQueueDTO, SchoolPaymentRequestDTO, StudentRefundDTO, moneyTime, schoolDueLabel } from '../../../interfaces/money.dto';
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
    private readonly schoolContent: SchoolContentService,
    private readonly studentApplications: StudentApplicationService,
    private readonly moneyApi: MoneyService,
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
    // Money waits for the owner, or for an employee the owner opened that kind to (user decision 2026-12-03).
    this.moneyApi.rights().pipe(
      switchMap((rights) => forkJoin({
        schoolReviews: this.schoolContent.getPendingReviews(),
        studentReviews: this.studentApplications.getPendingReviews().pipe(catchError(() => of([] as StudentApplicationDTO[]))),
        paymentReviews: rights.receipts ? this.studentApplications.getPendingPaymentReviews() : of([] as StudentPaymentDTO[]),
        moneyQueue: rights.schoolPayments || rights.refunds
          ? this.moneyApi.queue()
          : of<MoneyQueueDTO>({ schoolPaymentRequests: [], refunds: [] }),
      })),
      finalize(() => this.isLoading = false),
    )
      .subscribe({
        next: ({ schoolReviews, studentReviews, paymentReviews, moneyQueue }) => {
          this.reviews = schoolReviews;
          this.studentReviews = studentReviews;
          this.paymentReviews = paymentReviews;
          // Nearest school deadline first; requests without one last.
          this.schoolPaymentRequests = [...moneyQueue.schoolPaymentRequests].sort((a, b) =>
            (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || a.submittedAt.localeCompare(b.submittedAt));
          this.refunds = moneyQueue.refunds;
        },
        error: () => this.errorMessage = '审核列表加载失败，请稍后重试。',
      });
  }

  /** The submitter's own words; hidden when the summary is just the automatic change list shown below it. */
  ownNote(review: StudentApplicationDTO): string | null {
    const summary = (review.changeSummary ?? '').trim();
    const auto = (review.pendingChanges ?? []).join('；');
    return summary && summary !== auto && summary !== '只改了内部信息，学生看到的内容没有变化' ? summary : null;
  }
}

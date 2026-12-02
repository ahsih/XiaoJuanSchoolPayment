import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin, of } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { SchoolContentReviewDTO } from '../../../interfaces/school-content.dto';
import { StudentApplicationDTO, StudentPaymentDTO } from '../../../interfaces/student-application.dto';
import { SchoolContentService } from '../../../services/school-content.service';
import { StudentApplicationService } from '../../../services/student-application.service';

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
  isLoading = true;
  errorMessage = '';

  /** 管理 and the owner also confirm student records and payments; 主顾问 see only school page changes. */
  readonly isPublisher: boolean;

  constructor(
    private readonly schoolContent: SchoolContentService,
    private readonly studentApplications: StudentApplicationService,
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
    forkJoin({
      schoolReviews: this.schoolContent.getPendingReviews(),
      studentReviews: this.isPublisher ? this.studentApplications.getPendingReviews() : of([] as StudentApplicationDTO[]),
      paymentReviews: this.isPublisher ? this.studentApplications.getPendingPaymentReviews() : of([] as StudentPaymentDTO[]),
    })
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: ({ schoolReviews, studentReviews, paymentReviews }) => {
          this.reviews = schoolReviews;
          this.studentReviews = studentReviews;
          this.paymentReviews = paymentReviews;
        },
        error: () => this.errorMessage = '审核列表加载失败，请稍后重试。',
      });
  }
}

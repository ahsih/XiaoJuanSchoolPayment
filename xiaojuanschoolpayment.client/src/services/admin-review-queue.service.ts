import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, Subscription, catchError, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { MoneyQueueDTO } from '../interfaces/money.dto';
import { SchoolContentReviewDTO } from '../interfaces/school-content.dto';
import { StudentApplicationDTO, StudentPaymentDTO } from '../interfaces/student-application.dto';
import { OnlineOrderPaymentDTO, OrderDeletionRequestDTO } from '../interfaces/student-order.dto';
import { AuthService } from './auth.service';
import { FinanceService } from './finance.service';
import { MoneyService } from './money.service';
import { SchoolContentService } from './school-content.service';
import { SchoolLibraryService } from './school-library.service';
import { StudentApplicationService } from './student-application.service';

/** Everything waiting on the 审核与发布 page for the signed-in employee. */
export interface AdminReviewQueue {
  schoolReviews: SchoolContentReviewDTO[];
  studentReviews: StudentApplicationDTO[];
  paymentReviews: StudentPaymentDTO[];
  onlinePaymentReviews: OnlineOrderPaymentDTO[];
  moneyQueue: MoneyQueueDTO;
  /** 学校资料 uploads this employee may approve (2026-12-04: they were only on 我的待办, so the owner never saw them here). */
  libraryReviews: number;
  /** Requests to delete an order made by mistake; only the owner decides them (2026-12-05). */
  deleteRequests: OrderDeletionRequestDTO[];
  /** The parts that did not load, so the page can say which list may be missing (the others still show). */
  failed: string[];
}

export function reviewQueueCount(queue: AdminReviewQueue): number {
  return queue.schoolReviews.length + queue.studentReviews.length + queue.paymentReviews.length + queue.onlinePaymentReviews.length
    + queue.moneyQueue.schoolPaymentRequests.length + queue.moneyQueue.refunds.length + (queue.moneyQueue.onlineRefunds?.length ?? 0)
    + (queue.moneyQueue.partnerPayments?.length ?? 0) + queue.libraryReviews + queue.deleteRequests.length;
}

/**
 * The 审核与发布 queue and the number on its menu item (user request 2026-12-03: "菜单栏那里就有一个小数字"). The page and the
 * badge read the same lists, so the number always matches what the page shows. Each list loads on its own: one that fails no
 * longer blanks the whole page.
 */
@Injectable({ providedIn: 'root' })
export class AdminReviewQueueService {
  private readonly schoolContent = inject(SchoolContentService);
  private readonly students = inject(StudentApplicationService);
  private readonly moneyApi = inject(MoneyService);
  private readonly finance = inject(FinanceService);
  private readonly library = inject(SchoolLibraryService);
  private readonly auth = inject(AuthService);
  private readonly countSubject = new BehaviorSubject<number>(0);
  /** The badge number; 0 hides it. */
  readonly count$ = this.countSubject.asObservable();
  private lastLoad = 0;
  private running?: Subscription;

  load(): Observable<AdminReviewQueue> {
    const failed: string[] = [];
    const part = <T>(label: string, request: Observable<T>, fallback: T): Observable<T> =>
      request.pipe(catchError(() => { failed.push(label); return of(fallback); }));
    const noMoney: MoneyQueueDTO = { schoolPaymentRequests: [], refunds: [], onlineRefunds: [], partnerPayments: [] };
    return this.moneyApi.rights().pipe(
      catchError(() => { failed.push('付款权限'); return of({ receipts: false, schoolPayments: false, refunds: false }); }),
      // Money waits for the owner, or for an employee the owner opened that kind to (user decision 2026-12-03). 助理顾问 get 403 on
      // school reviews, which reads as nothing to review rather than a failure.
      switchMap((rights) => forkJoin({
        schoolReviews: this.schoolContent.getPendingReviews().pipe(catchError(() => of([] as SchoolContentReviewDTO[]))),
        studentReviews: part('学生档案', this.students.getPendingReviews(), [] as StudentApplicationDTO[]),
        paymentReviews: rights.receipts ? part('学生付款', this.students.getPendingPaymentReviews(), [] as StudentPaymentDTO[]) : of([] as StudentPaymentDTO[]),
        onlinePaymentReviews: rights.receipts ? part('线上收款', this.finance.pendingOnlinePayments(), [] as OnlineOrderPaymentDTO[]) : of([] as OnlineOrderPaymentDTO[]),
        moneyQueue: rights.schoolPayments || rights.refunds ? part('付款和退款', this.moneyApi.queue(), noMoney) : of(noMoney),
        libraryReviews: part('学校资料', this.library.todo().pipe(map((todo) => todo.toReview)), 0),
        deleteRequests: this.auth.getRoles().some((role) => role.toLowerCase() === 'admin')
          ? part('删除申请', this.students.getDeleteRequests(), [] as OrderDeletionRequestDTO[]) : of([] as OrderDeletionRequestDTO[]),
      })),
      map((lists) => ({ ...lists, failed })),
      tap((queue) => { this.lastLoad = Date.now(); this.countSubject.next(reviewQueueCount(queue)); }),
    );
  }

  /** Refreshes the badge; at most once a minute unless forced (the menu calls it on every page change). */
  refresh(force = false): void {
    if (this.running && !this.running.closed) return;
    if (!force && Date.now() - this.lastLoad < 60_000) return;
    this.lastLoad = Date.now();
    this.running = this.load().subscribe({ error: () => undefined });
  }
}

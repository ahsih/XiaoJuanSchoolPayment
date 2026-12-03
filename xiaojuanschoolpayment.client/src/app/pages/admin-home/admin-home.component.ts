import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of, switchMap } from 'rxjs';
import { StudentApplicationDTO, StudentPaymentDTO } from '../../../interfaces/student-application.dto';
import { SchoolContentReviewDTO } from '../../../interfaces/school-content.dto';
import { AuthService } from '../../../services/auth.service';
import { SchoolContentService } from '../../../services/school-content.service';
import { StudentApplicationService } from '../../../services/student-application.service';
import { FinanceService } from '../../../services/finance.service';
import { MoneyService } from '../../../services/money.service';
import { MoneyQueueDTO, schoolDueLabel } from '../../../interfaces/money.dto';
import { SchoolLibraryService, SchoolLibraryTodoDTO } from '../../../services/school-library.service';
import { ReferralService } from '../../../services/referral.service';
import { OnlineOrderPaymentDTO } from '../../../interfaces/student-order.dto';
import {
  BalanceTodo,
  DepartureTodo,
  HoldTodo,
  balanceTodos,
  departureTodos,
  holdTodos,
  returnedPayments,
  unsubmittedDrafts,
} from './admin-todo';
import { StudentTodoRow, studentTodoRows } from './student-todo-rows';
import { FollowUpTodo, OrderAlertKey, OrderAlertTile, followUpTodos, localMonth, orderAlertTiles } from '../admin-student-applications/order-follow-ups';
import { OrderAlertBoardComponent } from '../admin-student-applications/order-alert-board.component';
import { OrderMonthSummaryDTO } from '../../../interfaces/student-order.dto';

/**
 * The employee backend's home page (user decision 2026-11-30): what this employee has to do today. 顾问 and 助理顾问 see their own
 * students only (the server filters them); 管理 and Admin also see everything waiting for their review or payment confirmation.
 */
import { StudentServiceService, StudentServiceTodoDTO } from '../../../services/student-service.service';
/** Service to-dos the reminder board covers (快递手机卡, 本周入境二维码). */
const BOARD_SERVICE_KINDS = ['手机卡', '入境二维码'];

@Component({
  selector: 'app-admin-home',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterLink, OrderAlertBoardComponent],
  templateUrl: './admin-home.component.html',
  styleUrl: './admin-home.component.css',
})
export class AdminHomeComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly students = inject(StudentApplicationService);
  private readonly schoolContent = inject(SchoolContentService);
  private readonly finance = inject(FinanceService);
  private readonly moneyApi = inject(MoneyService);
  /** 付学校申请 and 退款申请 waiting for the signed-in employee (user decision 2026-12-03). */
  moneyQueue: MoneyQueueDTO = { schoolPaymentRequests: [], refunds: [] };
  private readonly schoolLibrary = inject(SchoolLibraryService);
  private readonly referrals = inject(ReferralService);
  private readonly service = inject(StudentServiceService);
  /** Registration-service to-dos (user decisions 2026-12-02): SIM card, flight, entry QR, arrival, follow-ups, feedback, pending schools. */
  serviceTodo: StudentServiceTodoDTO[] = [];
  /** 今天要跟进的学生: every task above, one row per student (user request 2026-12-03). */
  studentRows: StudentTodoRow[] = [];
  /** Tasks shown before 展开全部 on a long list. */
  readonly rowLimit = 12;
  showAllRows = false;
  private readonly router = inject(Router);

  readonly isPublisher: boolean;
  readonly today = new Date();
  isLoading = true;
  loadError = false;

  balance: BalanceTodo[] = [];
  departures: DepartureTodo[] = [];
  holds: HoldTodo[] = [];
  /** 提醒签证、入境二维码、手机卡 due today; 提醒收款 of students outside the 尾款提醒 list too (deposits, students already at school). */
  followUps: FollowUpTodo[] = [];
  /** The same six tiles as on 线下订单 (提醒收款, 提醒签证, 本周入境二维码, 快递手机卡, 本月入学, 本月报名). */
  alertTiles: OrderAlertTile[] = [];
  private applications: StudentApplicationDTO[] = [];
  private thisMonth: OrderMonthSummaryDTO | null | undefined = undefined;
  returned: { application: StudentApplicationDTO; payment: StudentPaymentDTO }[] = [];
  drafts: StudentApplicationDTO[] = [];
  schoolReviews: SchoolContentReviewDTO[] = [];
  studentReviews: StudentApplicationDTO[] = [];
  paymentReviews: StudentPaymentDTO[] = [];
  onlinePaymentReviews: OnlineOrderPaymentDTO[] = [];
  anomalyCount = 0;
  libraryTodo: SchoolLibraryTodoDTO = { canReview: false, toReview: 0, myReturned: 0 };
  referralDue = { dueUnpaid: 0, dueUnpaidTotal: 0 };

  constructor() {
    const roles = this.auth.getRoles().map(role => role.toLowerCase());
    this.isPublisher = roles.includes('admin') || roles.includes('manager');
  }

  get overdueCount(): number {
    return this.balance.filter(item => item.overdue).length;
  }

  get reviewCount(): number {
    return this.schoolReviews.length + this.studentReviews.length + this.paymentReviews.length + this.onlinePaymentReviews.length
      + this.moneyQueue.schoolPaymentRequests.length + this.moneyQueue.refunds.length + (this.moneyQueue.heldCommissions?.length ?? 0);
  }

  /** 付学校申请 whose school deadline has passed or is within 3 days (2026-12-03). */
  get schoolPaymentsDueSoon(): number {
    return this.moneyQueue.schoolPaymentRequests.filter((request) => schoolDueLabel(request.dueDate)).length;
  }

  get nothingToDo(): boolean {
    return !this.balance.length && !this.followUps.length && !this.departures.length && !this.holds.length && !this.returned.length && !this.drafts.length && !this.reviewCount
      && !this.libraryTodo.toReview && !this.libraryTodo.myReturned && !this.referralDue.dueUnpaid && !this.serviceTodo.length;
  }

  ngOnInit(): void {
    this.schoolLibrary.todo().subscribe({ next: (todo) => (this.libraryTodo = todo) });
    this.referrals.todo().subscribe({ next: (due) => (this.referralDue = due) });
    // 手机卡 and 入境二维码 are on the reminder board above (user rules 2026-12-03), so the 学生服务 list leaves them out.
    this.service.todo().subscribe({
      next: (items) => { this.serviceTodo = items.filter((item) => !BOARD_SERVICE_KINDS.includes(item.kind)); this.buildRows(); },
      error: () => { this.serviceTodo = []; this.buildRows(); },
    });
    this.finance.anomalies().subscribe({ next: (items) => (this.anomalyCount = items.filter((item) => item.type !== '待确认收款').length) });
    this.students.getMonthlySummary(localMonth(this.today)).subscribe({
      next: (summary) => { this.thisMonth = summary; this.buildTiles(); },
      error: () => { this.thisMonth = null; this.buildTiles(); },
    });
    const empty = <T>() => of([] as T[]);
    // Money waits for the owner, or for an employee the owner opened that kind to (user decision 2026-12-03).
    this.moneyApi.rights().pipe(switchMap((rights) => forkJoin({
      applications: this.students.getAll().pipe(catchError(() => { this.loadError = true; return empty<StudentApplicationDTO>(); })),
      // 主顾问 review school page changes too; 助理顾问 get 403 here, which reads as nothing to review.
      schoolReviews: this.schoolContent.getPendingReviews().pipe(catchError(() => empty<SchoolContentReviewDTO>())),
      studentReviews: this.isPublisher ? this.students.getPendingReviews().pipe(catchError(() => empty<StudentApplicationDTO>())) : empty<StudentApplicationDTO>(),
      paymentReviews: rights.receipts ? this.students.getPendingPaymentReviews().pipe(catchError(() => empty<StudentPaymentDTO>())) : empty<StudentPaymentDTO>(),
      onlinePaymentReviews: rights.receipts ? this.finance.pendingOnlinePayments().pipe(catchError(() => empty<OnlineOrderPaymentDTO>())) : empty<OnlineOrderPaymentDTO>(),
      moneyQueue: rights.schoolPayments || rights.refunds
        ? this.moneyApi.queue().pipe(catchError(() => of<MoneyQueueDTO>({ schoolPaymentRequests: [], refunds: [] })))
        : of<MoneyQueueDTO>({ schoolPaymentRequests: [], refunds: [] }),
    }))).subscribe(result => {
      this.moneyQueue = result.moneyQueue;
      this.applications = result.applications;
      this.buildTiles();
      this.balance = balanceTodos(result.applications, this.today);
      this.departures = departureTodos(result.applications, this.today);
      this.holds = holdTodos(result.applications, this.today);
      const inBalance = new Set(this.balance.map((item) => item.application.id));
      this.followUps = followUpTodos(result.applications, this.today).filter((todo) => todo.item.kind !== 'payment' || !inBalance.has(todo.application.id));
      this.returned = returnedPayments(result.applications);
      this.drafts = this.isPublisher ? [] : unsubmittedDrafts(result.applications);
      this.buildRows();
      this.schoolReviews = result.schoolReviews;
      this.studentReviews = result.studentReviews;
      this.paymentReviews = result.paymentReviews;
      this.onlinePaymentReviews = result.onlinePaymentReviews;
      this.isLoading = false;
    });
  }

  private buildRows(): void {
    this.studentRows = studentTodoRows({
      today: this.today,
      applications: this.applications,
      balance: this.balance,
      followUps: this.followUps,
      departures: this.departures,
      service: this.serviceTodo,
    });
  }

  get visibleRows(): StudentTodoRow[] {
    return this.showAllRows ? this.studentRows : this.studentRows.slice(0, this.rowLimit);
  }

  private buildTiles(): void {
    this.alertTiles = orderAlertTiles(this.applications, this.today, this.thisMonth);
  }

  /** A tile opens 线下订单 filtered to its students. */
  openAlert(key: OrderAlertKey): void {
    void this.router.navigate(['/admin/student-applications'], { queryParams: { focus: key } });
  }

  money(amount: number, currencyCode: string): string {
    const names: Record<string, string> = { USD: '美元', PHP: '比索', CNY: '人民币', GBP: '英镑', EUR: '欧元', SGD: '新加坡元' };
    return `${amount.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} ${names[currencyCode.toUpperCase()] ?? currencyCode}`;
  }

  dueText(item: BalanceTodo): string {
    if (item.overdue) return `已逾期 ${-item.daysLeft} 天`;
    if (item.daysLeft === 0) return '今天截止';
    return `${item.daysLeft} 天后截止`;
  }
}

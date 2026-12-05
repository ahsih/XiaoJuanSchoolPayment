import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { StudentApplicationDTO, StudentNoticeResultDTO, StudentPaymentDTO } from '../../../interfaces/student-application.dto';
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
import { StudentTodoRow, StudentTodoTask, rowsForConsultant, studentTodoRows, studyPeriodText } from './student-todo-rows';
import { STUDENT_APPLICATION_STATUSES, STUDENT_VISA_STATUSES } from '../../../interfaces/student-application.dto';
import { StaffPermissionService } from '../../../services/staff-permission.service';
import { EmployeeDirectoryEntryDTO } from '../../../interfaces/staff-permission.dto';
import { cancelPrompt } from '../admin-student-applications/quick-status';
import { FollowUpTodo, OrderAlertKey, OrderAlertTile, followUpTodos, localMonth, orderAlertTiles } from '../admin-student-applications/order-follow-ups';
import { OrderAlertBoardComponent } from '../admin-student-applications/order-alert-board.component';
import { OrderMonthSummaryDTO } from '../../../interfaces/student-order.dto';

/**
 * The employee backend's home page (user decision 2026-11-30): what this employee has to do today. 顾问 and 助理顾问 see their own
 * students only (the server filters them); 管理 and Admin also see everything waiting for their review or payment confirmation.
 */
import { StudentServiceService, StudentServiceTodoDTO, serviceErrorText } from '../../../services/student-service.service';
import { AdminAskService } from '../../components/admin-ask.service';
const CONSULTANT_FILTER_KEY = 'sida-admin-home-consultant';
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
  private readonly ask = inject(AdminAskService);
  /** The order whose 确认已到校, 小红书 or 标记已回访 button is running. */
  actionBusy: string | null = null;
  actionError = '';
  /** The last 标记已回访 / 标记已祝福 on this page, for its 撤销 button in the notice. */
  lastMark: { row: StudentTodoRow; key: string; label: string } | null = null;
  /** Registration-service to-dos (user decisions 2026-12-02): SIM card, flight, entry QR, arrival, follow-ups, feedback, pending schools. */
  serviceTodo: StudentServiceTodoDTO[] = [];
  /** 今天要跟进的学生: every task above, one row per student (user request 2026-12-03). */
  studentRows: StudentTodoRow[] = [];
  /** Tasks shown before 展开全部 on a long list. */
  readonly rowLimit = 12;
  showAllRows = false;
  readonly statuses = STUDENT_APPLICATION_STATUSES;
  readonly visaStatuses = STUDENT_VISA_STATUSES;
  readonly studyPeriod = studyPeriodText;
  private readonly staffPermissions = inject(StaffPermissionService);
  /** Employee names for the 顾问 line (管理 and the owner only). */
  private directory: EmployeeDirectoryEntryDTO[] = [];
  /** 按顾问筛选 (user request 2026-12-03): '' everyone, 'none' no 主顾问, or a user id. Kept for the tab, so returning from an order keeps it. */
  consultantFilter = '';
  /** The note after an in-row 学生状态 or 签证 change. */
  actionNotice = '';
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
    if (this.isPublisher) this.consultantFilter = sessionStorage.getItem(CONSULTANT_FILTER_KEY) ?? '';
  }

  get overdueCount(): number {
    return this.balance.filter(item => item.overdue).length;
  }

  get reviewCount(): number {
    return this.schoolReviews.length + this.studentReviews.length + this.paymentReviews.length + this.onlinePaymentReviews.length
      + this.moneyQueue.schoolPaymentRequests.length + this.moneyQueue.refunds.length + (this.moneyQueue.onlineRefunds?.length ?? 0)
      + (this.moneyQueue.partnerPayments?.length ?? 0) + this.libraryTodo.toReview;
  }

  /** 付学校申请 whose school deadline has passed or is within 3 days (2026-12-03). */
  get schoolPaymentsDueSoon(): number {
    return this.moneyQueue.schoolPaymentRequests.filter((request) => schoolDueLabel(request.dueDate)).length;
  }

  get nothingToDo(): boolean {
    return !this.balance.length && !this.followUps.length && !this.departures.length && !this.holds.length && !this.returned.length && !this.drafts.length && !this.reviewCount
      && !this.libraryTodo.toReview && !this.libraryTodo.myReturned && !this.libraryTodo.toNotify && !this.referralDue.dueUnpaid && !this.serviceTodo.length;
  }

  ngOnInit(): void {
    if (this.isPublisher) this.staffPermissions.getDirectory().subscribe({ next: (entries) => (this.directory = entries) });
    this.schoolLibrary.todo().subscribe({ next: (todo) => (this.libraryTodo = todo) });
    this.referrals.todo().subscribe({ next: (due) => (this.referralDue = due) });
    // 手机卡 and 入境二维码 are on the reminder board above (user rules 2026-12-03), so the 学生服务 list leaves them out.
    this.loadServiceTodo();
    this.finance.anomalies().subscribe({ next: (items) => (this.anomalyCount = items.filter((item) => item.type !== '待确认收款' && !item.history).length) });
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
      // A 主顾问 reviews their own students' orders (user decision 2026-12-03); the server sends a 助理顾问 none.
      studentReviews: this.students.getPendingReviews().pipe(catchError(() => empty<StudentApplicationDTO>())),
      paymentReviews: rights.receipts ? this.students.getPendingPaymentReviews().pipe(catchError(() => empty<StudentPaymentDTO>())) : empty<StudentPaymentDTO>(),
      onlinePaymentReviews: rights.receipts ? this.finance.pendingOnlinePayments().pipe(catchError(() => empty<OnlineOrderPaymentDTO>())) : empty<OnlineOrderPaymentDTO>(),
      moneyQueue: rights.schoolPayments || rights.refunds
        ? this.moneyApi.queue().pipe(catchError(() => of<MoneyQueueDTO>({ schoolPaymentRequests: [], refunds: [] })))
        : of<MoneyQueueDTO>({ schoolPaymentRequests: [], refunds: [] }),
    }))).subscribe(result => {
      this.moneyQueue = result.moneyQueue;
      this.applications = result.applications;
      this.buildFromApplications();
      this.schoolReviews = result.schoolReviews;
      this.studentReviews = result.studentReviews;
      this.paymentReviews = result.paymentReviews;
      this.onlinePaymentReviews = result.onlinePaymentReviews;
      this.isLoading = false;
    });
  }

  /** Everything worked out from the orders: tiles, 尾款, 出发, 保留, follow-ups, drafts and the student rows. */
  private buildFromApplications(): void {
    const applications = this.applications;
    this.buildTiles();
    this.balance = balanceTodos(applications, this.today);
    this.departures = departureTodos(applications, this.today);
    this.holds = holdTodos(applications, this.today);
    const inBalance = new Set(this.balance.map((item) => item.application.id));
    this.followUps = followUpTodos(applications, this.today).filter((todo) => todo.item.kind !== 'payment' || !inBalance.has(todo.application.id));
    this.returned = returnedPayments(applications);
    this.drafts = this.isPublisher ? [] : unsubmittedDrafts(applications);
    this.buildRows();
  }

  private loadServiceTodo(): void {
    this.service.todo().subscribe({
      next: (items) => { this.serviceTodo = items.filter((item) => !BOARD_SERVICE_KINDS.includes(item.kind)); this.buildRows(); },
      error: () => { this.serviceTodo = []; this.buildRows(); },
    });
  }

  /** 今天出发 / 到校确认 → one click when the student says they are at school; the chip then goes away. */
  markArrived(row: StudentTodoRow): void {
    this.runAction(row, this.service.markArrived(row.applicationId));
  }

  /** 小红书 one month after posting: still there → 3 online lessons; taken down → none. */
  async checkReview(row: StudentTodoRow, rewarded: boolean): Promise<void> {
    const ok = await this.ask.confirm(rewarded
      ? { title: `${row.name}的小红书还在，送 3 节一对一线上课？`, message: '先打开链接看一眼还在再点。记下后提醒消失，记得安排课程。', okText: '已送课' }
      : { title: `${row.name}的小红书链接没了，不送课？`, okText: '不送课', danger: true });
    if (ok) this.runAction(row, this.service.checkSocialReview(row.applicationId, rewarded));
  }

  /**
   * 标记已回访 / 标记已祝福 right on the row (user request 2026-12-04): the chip goes away, and the row once nothing is left. Follow-ups
   * never leave the list by themselves, so this mark (here or in the order's 学生服务) is the only way they close.
   */
  markFollowUp(row: StudentTodoRow, task: StudentTodoTask): void {
    const key = task.followUpKey;
    if (!key) return;
    const label = task.text.split('：')[0];
    this.runAction(row, this.service.markFollowUp(row.applicationId, key), () => {
      this.lastMark = { row, key, label };
      this.actionNotice = `${row.name}：「${label}」标记${task.markText ?? '已回访'}`;
    });
  }

  /** 提醒学生 on a row: the channels the student can receive (邮件和微信, 邮件, 微信), empty when the system cannot reach them. */
  noticeChannels(row: StudentTodoRow): string {
    const notice = row.application?.studentNotice;
    return [notice?.canEmail ? '邮件' : '', notice?.canWeChat ? '微信' : ''].filter(Boolean).join('和');
  }

  /**
   * 提醒学生 right on the row (user decision 2026-12-04): shows what the student will read, then sends it by every channel they can
   * receive. To send only one of them, the chip opens the order's 提醒学生 card.
   */
  async sendNotice(row: StudentTodoRow): Promise<void> {
    const notice = row.application?.studentNotice;
    const channels = this.noticeChannels(row);
    if (!notice?.pending || !channels || this.actionBusy) return;
    const ok = await this.ask.confirm({
      title: `给${row.name}发${channels}提醒？`,
      message: `${notice.preview ?? ''}（只发邮件或只发微信：点左边的“提醒学生”到订单里选）`,
      lines: notice.lines,
      okText: '发送',
    });
    if (!ok) return;
    this.noticeRequest(row, this.students.sendStudentNotice(row.applicationId, notice.canEmail, notice.canWeChat),
      (result) => `${row.name}：已提醒学生（${result.how}）${result.note ? '，' + result.note : ''}`);
  }

  /** 不用提醒, or 已自己告诉学生 when the system cannot reach the student. */
  async skipNotice(row: StudentTodoRow, toldInPerson: boolean): Promise<void> {
    if (this.actionBusy) return;
    const ok = await this.ask.confirm(toldInPerson
      ? { title: `已经自己告诉${row.name}了？`, message: '学生账号收不到系统提醒（没有邮箱，也没开微信提醒）。', okText: '已告诉学生' }
      : { title: `这次不提醒${row.name}？`, message: '学生仍然能看到新内容，只是系统不发邮件和微信。', okText: '不用提醒' });
    if (!ok) return;
    this.noticeRequest(row, this.students.skipStudentNotice(row.applicationId, toldInPerson).pipe(map((application) => ({ application, how: '' }))),
      () => `${row.name}：${toldInPerson ? '已记下已自己告诉学生' : '这次不提醒学生'}`);
  }

  private noticeRequest(row: StudentTodoRow, request: Observable<StudentNoticeResultDTO>, done: (result: StudentNoticeResultDTO) => string): void {
    this.actionBusy = row.applicationId;
    this.actionError = '';
    this.actionNotice = '';
    this.lastMark = null;
    request.subscribe({
      next: (result) => {
        this.actionBusy = null;
        this.applications = this.applications.map((item) => (item.id === result.application.id ? result.application : item));
        this.buildFromApplications();
        this.actionNotice = done(result);
      },
      error: (error) => {
        this.actionBusy = null;
        this.actionError = `${row.name}：${serviceErrorText(error, '没有发出去，请稍后再试。')}`;
      },
    });
  }

  /** 撤销 the last mark: the follow-up comes back on the row. */
  undoMark(): void {
    const mark = this.lastMark;
    if (!mark) return;
    this.runAction(mark.row, this.service.unmarkFollowUp(mark.row.applicationId, mark.key), () => {
      this.lastMark = null;
      this.actionNotice = `${mark.row.name}：已撤销「${mark.label}」的标记`;
    });
  }

  private runAction(row: StudentTodoRow, request: Observable<unknown>, saved?: () => void): void {
    this.actionBusy = row.applicationId;
    this.actionError = '';
    this.actionNotice = '';
    this.lastMark = null;
    request.subscribe({
      next: () => { this.actionBusy = null; saved?.(); this.loadServiceTodo(); },
      error: (error) => {
        this.actionBusy = null;
        this.actionError = `${row.name}：${serviceErrorText(error, '没有保存成功，请稍后再试。')}`;
      },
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

  /** The rows after 按顾问筛选 (管理 and the owner); a 顾问 always sees their own rows. */
  get filteredRows(): StudentTodoRow[] {
    return this.isPublisher ? rowsForConsultant(this.studentRows, this.consultantFilter) : this.studentRows;
  }

  trackRow(_: number, row: StudentTodoRow): string {
    return row.applicationId;
  }

  get visibleRows(): StudentTodoRow[] {
    const rows = this.filteredRows;
    return this.showAllRows ? rows : rows.slice(0, this.rowLimit);
  }

  /** The dropdown: every employee who has a row today, with how many students, then 未分配顾问 when some rows have none. */
  get consultantOptions(): { value: string; label: string }[] {
    const counts = new Map<string, number>();
    let unassigned = 0;
    for (const row of this.studentRows) {
      if (!row.consultantUserId) unassigned++;
      for (const id of new Set([row.consultantUserId, row.assistantUserId])) if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const options = [...counts.entries()]
      .map(([id, count]) => ({ value: id, label: `${this.employeeName(id) || '已停用的员工'}（${count}）` }))
      .sort((a, b) => a.label.localeCompare(b.label, 'zh-CN'));
    if (unassigned) options.push({ value: 'none', label: `未分配顾问（${unassigned}）` });
    return options;
  }

  setConsultantFilter(value: string): void {
    this.consultantFilter = value;
    this.showAllRows = false;
    if (value) sessionStorage.setItem(CONSULTANT_FILTER_KEY, value);
    else sessionStorage.removeItem(CONSULTANT_FILTER_KEY);
  }

  employeeName(userId: string | undefined): string {
    return userId ? this.directory.find((entry) => entry.userId === userId)?.name ?? '' : '';
  }

  /** 顾问：XX · 助理：YY on a row 管理 and the owner see. */
  consultantLine(row: StudentTodoRow): string {
    const main = row.consultantUserId ? this.employeeName(row.consultantUserId) || '已停用的员工' : '未分配';
    const assistant = row.assistantUserId ? this.employeeName(row.assistantUserId) || '已停用的员工' : '';
    return `顾问：${main}${assistant ? ' · 助理：' + assistant : ''}`;
  }

  /**
   * 学生状态 or 签证 changed in a row (user request 2026-12-03: update the student right here after following up). Saved at once, the
   * same way as on the order list: a reviewer's change reaches the student, a 助理顾问's goes to review. 已取消 needs its reason.
   */
  async quickChange(row: StudentTodoRow, field: 'status' | 'visaStatus', event: Event): Promise<void> {
    const select = event.target as HTMLSelectElement;
    const application = row.application;
    if (!application) return;
    const current = field === 'status' ? application.status : application.visaStatus || '未确认';
    const value = select.value;
    select.value = current;
    if (value === current || this.actionBusy) return;
    let cancelReason: string | undefined;
    if (field === 'status' && value === '已取消') {
      const reason = await this.ask.prompt(cancelPrompt(row.name));
      if (!reason?.trim()) return;
      cancelReason = reason.trim();
    }
    this.actionBusy = row.applicationId;
    this.actionError = '';
    this.actionNotice = '';
    this.lastMark = null;
    this.students.quickStatus(application.id, { [field]: value, cancelReason }).subscribe({
      next: (saved) => {
        this.actionBusy = null;
        this.applications = this.applications.map((item) => (item.id === saved.id ? saved : item));
        this.buildFromApplications();
        const label = field === 'status' ? '学生状态' : '签证';
        const review = saved.reviewStatus === 'PendingReview' ? '，已提交审核，审核通过后学生那边更新'
          : saved.reviewStatus === 'Draft' ? '，还没提交审核：打开订单处理标红项后再提交' : '';
        this.actionNotice = `${row.name}：${label}改为 ${value}${review}`;
      },
      error: (error) => {
        this.actionBusy = null;
        this.actionError = `${row.name}：${serviceErrorText(error, '没有保存成功，请稍后再试。')}`;
      },
    });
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

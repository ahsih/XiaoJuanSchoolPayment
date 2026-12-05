import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, Subject, debounceTime } from 'rxjs';
import { ChangeLogEntryDTO, studentMoney } from '../../../interfaces/student-application.dto';
import {
  ONLINE_PARTNERS,
  ONLINE_PAYMENT_STAGES,
  ONLINE_STATUSES,
  TALK11_COURSE_TYPES,
  OnlineOrderDTO,
  OnlineOrderPaymentDTO,
  SaveOnlineOrderDTO,
  StudentProfileDTO,
  profileDisplayName,
} from '../../../interfaces/student-order.dto';
import { EmployeeDirectoryEntryDTO } from '../../../interfaces/staff-permission.dto';
import { AuthService } from '../../../services/auth.service';
import { CnyRates, FinanceService } from '../../../services/finance.service';
import { ReceivingAccountService } from '../../../services/receiving-account.service';
import { StaffPermissionService } from '../../../services/staff-permission.service';
import { StudentProfilePickerComponent } from '../../components/student-profile-picker.component';
import { AnomalyFixBannerComponent } from '../../components/anomaly-fix-banner.component';
import { HasUnsavedChanges } from '../../../guard/unsaved-changes.guard';
import { FileDropDirective } from '../../components/file-drop.directive';
import { FilePreviewService } from '../../components/file-preview.component';
import { MoneyService } from '../../../services/money.service';
import { moneyTime, nowParts } from '../../../interfaces/money.dto';
import { OnlineCourseService } from '../../../services/online-course.service';
import { AdminAskService } from '../../components/admin-ask.service';
import { FOLLOW_UP_GROUPS, FollowUp, FollowUpKey, dayString, followUps, hasLessonRecords, isPaused, lessonWhen, progress, urgency } from './online-order-follow-ups';
import { OnlineOrderLessonsComponent } from './online-order-lessons.component';
import { OnlineOrderMoneyComponent } from './online-order-money.component';
import { OnlineTimetableComponent } from './online-timetable.component';
import { OnlineTeachersComponent } from './online-teachers.component';

type OnlineFilter = 'study' | 'active' | 'paused' | 'ended' | 'cancelled' | 'all';
type OnlineView = 'overview' | 'timetable' | 'teachers';

/**
 * 线上课程 (finance phase 1, reworked 2026-12-05 for sales): 学生总览 shows every student's progress, next lesson, end date and what to
 * do next (问续课, 待通知, 待补课, 未收齐 …); 每日课表 lists the lessons by day and teacher, with 老师请假 for many students at once;
 * 老师列表 holds each teacher once. The order drawer holds 排课与上课, 续费与提醒, the order itself, receipts, refunds, 付合作方 and
 * the change log. The course account itself is never stored, only whether it is open.
 */
@Component({
  selector: 'app-admin-online-orders',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatIconModule, RouterLink, StudentProfilePickerComponent, FileDropDirective, AnomalyFixBannerComponent,
    OnlineOrderLessonsComponent, OnlineOrderMoneyComponent, OnlineTimetableComponent, OnlineTeachersComponent,
  ],
  templateUrl: './admin-online-orders.component.html',
  styleUrls: ['../admin-finance.css', './admin-online-orders.component.css'],
})
export class AdminOnlineOrdersComponent implements OnInit, HasUnsavedChanges {
  private readonly finance = inject(FinanceService);
  private readonly accountsService = inject(ReceivingAccountService);
  private readonly staff = inject(StaffPermissionService);
  private readonly route = inject(ActivatedRoute);
  private readonly courses = inject(OnlineCourseService);
  private readonly ask = inject(AdminAskService);
  private readonly roles = inject(AuthService).getRoles().map((role) => role.toLowerCase());
  readonly canPublish = this.roles.some((role) => ['admin', 'manager'].includes(role));
  readonly isOwner = this.roles.includes('admin');
  /** Who confirms receipts (user decision 2026-12-03): the owner, or an employee the owner opened it to. */
  canConfirmReceipts = false;
  canRefund = false;
  canPaySchools = false;
  myUserId = '';
  readonly paidTime = moneyTime;
  private readonly moneyApi = inject(MoneyService);
  private readonly preview = inject(FilePreviewService);
  readonly partners = ONLINE_PARTNERS;
  readonly statuses = ONLINE_STATUSES;
  readonly courseTypes = TALK11_COURSE_TYPES;
  readonly stages = ONLINE_PAYMENT_STAGES;
  readonly money = studentMoney;
  readonly filters: { key: OnlineFilter; label: string }[] = [
    { key: 'study', label: '在读' },
    { key: 'active', label: '上课中' },
    { key: 'paused', label: '暂停 · 保留' },
    { key: 'ended', label: '已结束' },
    { key: 'cancelled', label: '已取消' },
    { key: 'all', label: '全部' },
  ];
  readonly followGroups = FOLLOW_UP_GROUPS;
  readonly markLabels: { kind: string; label: string; hint: string }[] = [
    { kind: 'start', label: '已开课回访', hint: '开课后问过学生上课感受' },
    { kind: 'pay', label: '已提醒收款', hint: '提醒过学生付尾款' },
    { kind: 'renew', label: '已问续费', hint: '问过学生要不要续课' },
    { kind: 'no-renew', label: '学生不续费', hint: '学生说不续了，不再提醒' },
  ];
  readonly progress = progress;

  view: OnlineView = 'overview';
  timetableDate: string | null = null;
  timetableTeacher: string | null = null;
  today = dayString(new Date());
  todayLessons: number | null = null;

  orders: OnlineOrderDTO[] = [];
  loading = true;
  error = '';
  search = '';
  filter: OnlineFilter = 'study';
  followFilter: FollowUpKey | null = null;
  consultantFilter = '';
  mineOnly = false;
  private follow = new Map<string, FollowUp[]>();
  private readonly search$ = new Subject<void>();

  employees: EmployeeDirectoryEntryDTO[] = [];
  accountNames: string[] = [];
  private rates: CnyRates | null = null;

  /** The drawer: a new order (editingId null) or an existing one. */
  drawerOpen = false;
  editingId: string | null = null;
  current: OnlineOrderDTO | null = null;
  draft: SaveOnlineOrderDTO = this.emptyDraft();
  profileLabel = '';
  dirty = false;
  saving = false;
  saveError = '';
  lessonsEdited = false;
  expiryEdited = false;

  paymentDraft = this.emptyPayment();
  paymentFile: File | null = null;
  /** Same limit as OnlineOrdersController.MaxFileBytes. */
  readonly maxPaymentBytes = 15 * 1024 * 1024;
  paymentBusy = false;
  paymentError = '';
  changeLog: ChangeLogEntryDTO[] | null = null;

  /** Whether the signed-in employee is a 助理顾问: a new order then links them as the assistant and needs a 主顾问. */
  isAssistant = false;

  get activeEmployees(): EmployeeDirectoryEntryDTO[] {
    return this.employees.filter((employee) => employee.active);
  }

  /** 主顾问: a 顾问, 管理 or the owner (user decision 2026-12-02). */
  get leadEmployees(): EmployeeDirectoryEntryDTO[] {
    return this.employees.filter((employee) => employee.active && employee.employeeType !== 'Assistant');
  }

  get assistantEmployees(): EmployeeDirectoryEntryDTO[] {
    return this.employees.filter((employee) => employee.active && employee.employeeType === 'Assistant');
  }

  /** The orders of the chosen 顾问 (or the employee's own), before the status and follow-up filters. */
  private get scoped(): OnlineOrderDTO[] {
    const who = this.mineOnly ? this.myUserId : this.consultantFilter;
    if (!who) return this.orders;
    return this.orders.filter((order) => order.consultantUserId === who || order.assistantUserId === who
      || order.commissionSplits.some((split) => split.userId === who));
  }

  private matchesStatus(order: OnlineOrderDTO, filter: OnlineFilter): boolean {
    switch (filter) {
      case 'study': return order.status === '进行中' || isPaused(order);
      case 'active': return order.status === '进行中';
      case 'paused': return isPaused(order);
      case 'ended': return order.status === '已结束';
      case 'cancelled': return order.status === '已取消';
      default: return true;
    }
  }

  get filtered(): OnlineOrderDTO[] {
    const list = this.scoped.filter((order) => this.followFilter
      ? this.followsOf(order).some((item) => item.key === this.followFilter)
      : this.matchesStatus(order, this.filter));
    return list.sort((a, b) => urgency(this.followsOf(b)) - urgency(this.followsOf(a))
      || (a.lessonSummary?.nextAt ?? '9999').localeCompare(b.lessonSummary?.nextAt ?? '9999')
      || b.createdAt.localeCompare(a.createdAt));
  }

  count(filter: OnlineFilter): number {
    return this.scoped.filter((order) => this.matchesStatus(order, filter)).length;
  }

  followsOf(order: OnlineOrderDTO): FollowUp[] {
    let items = this.follow.get(order.id);
    if (!items) this.follow.set(order.id, (items = followUps(order, this.today)));
    return items;
  }

  followCount(key: FollowUpKey): number {
    return this.scoped.filter((order) => this.followsOf(order).some((item) => item.key === key)).length;
  }

  get followTiles() {
    return this.followGroups.map((group) => ({ ...group, count: this.followCount(group.key) })).filter((group) => group.count > 0);
  }

  setFilter(filter: OnlineFilter): void {
    this.filter = filter;
    this.followFilter = null;
  }

  followLabel(key: FollowUpKey): string {
    return this.followGroups.find((group) => group.key === key)?.label ?? '';
  }

  setFollow(key: FollowUpKey): void {
    this.followFilter = this.followFilter === key ? null : key;
  }

  when(at?: string | null): string {
    return lessonWhen(at, this.today);
  }

  /** The card's end column: 课已上完, 已到期, 今天结课 or 还有 N 天, with the date under it. */
  cardEnd(order: OnlineOrderDTO): { big: string; small: string; soon: boolean } | null {
    const summary = order.lessonSummary;
    if (!summary) return null;
    if (summary.total > 0 && summary.left === 0) {
      return { big: '课已上完', small: summary.lastAt ? `最后一节 ${summary.lastAt.slice(0, 10)}` : '', soon: true };
    }
    const days = this.daysLeft(order);
    if (days == null) return null;
    if (days < 0) return { big: '已到期', small: order.expiryDate ? `有效期到 ${order.expiryDate.slice(0, 10)}` : '', soon: true };
    return { big: days === 0 ? '今天结课' : `还有 ${days} 天`, small: `预计 ${summary.finishOn!.slice(0, 10)} 结课`, soon: days <= 7 };
  }

  recorded(order: OnlineOrderDTO): boolean {
    return hasLessonRecords(order);
  }

  started(order: OnlineOrderDTO): boolean {
    return !!order.startDate && order.startDate.slice(0, 10) <= this.today;
  }

  /** What the card says when no lesson is coming. */
  noNextText(order: OnlineOrderDTO): string {
    const summary = order.lessonSummary;
    if (order.status !== '进行中') return order.status;
    if (summary && summary.total > 0 && summary.left === 0) return '课已上完';
    if ((this.daysLeft(order) ?? 0) < 0) return '已过有效期';
    return !order.schedules.length && (order.courseType === '自由预约' || summary?.lastAt) ? '还没有约下节课' : '还没排课';
  }

  daysLeft(order: OnlineOrderDTO): number | null {
    const finish = order.lessonSummary?.finishOn;
    if (!finish) return null;
    return Math.round((Date.parse(finish.slice(0, 10)) - Date.parse(this.today)) / 86400000);
  }

  setView(view: OnlineView): void {
    this.view = view;
    if (view === 'overview') this.loadTodayCount();
  }

  showTeacherTimetable(teacherId: string): void {
    this.timetableTeacher = teacherId;
    this.view = 'timetable';
  }

  openFromTimetable(event: { orderId: string; part?: string }): void {
    const order = this.orders.find((item) => item.id === event.orderId);
    if (!order) return;
    this.open(order);
    if (event.part) this.focusPart(event.part);
  }

  openAt(order: OnlineOrderDTO, part: string, event?: Event): void {
    event?.stopPropagation();
    this.open(order);
    this.focusPart(part);
  }

  private loadTodayCount(): void {
    this.courses.timetable({ from: this.today, mine: !this.canPublish }).subscribe({
      next: (rows) => (this.todayLessons = rows.filter((row) => !['请假', '老师请假', '已调走'].includes(row.status)).length),
      error: () => (this.todayLessons = null),
    });
  }

  get splitTotal(): number {
    return this.draft.commissionSplits.reduce((sum, split) => sum + (Number(split.percent) || 0), 0);
  }

  ngOnInit(): void {
    this.moneyApi.rights().subscribe({
      next: (rights) => {
        this.canConfirmReceipts = rights.receipts;
        this.canRefund = rights.refunds;
        this.canPaySchools = rights.schoolPayments;
      },
    });
    this.search$.pipe(debounceTime(250)).subscribe(() => this.load());
    this.staff.getDirectory().subscribe({ next: (employees) => (this.employees = employees), error: () => (this.employees = []) });
    this.staff.loadMine().subscribe({
      next: (me) => {
        this.isAssistant = me.employeeType === 'Assistant';
        this.myUserId = me.userId;
      },
      error: () => (this.isAssistant = false),
    });
    this.accountsService.list().subscribe({
      next: (accounts) => (this.accountNames = accounts.filter((account) => account.active).map((account) => account.name)),
      error: () => (this.accountNames = []),
    });
    this.finance.cnyRates().subscribe({ next: (rates) => (this.rates = rates), error: () => (this.rates = null) });
    const query = this.route.snapshot.queryParamMap;
    if (query.get('filter') === 'pending') this.followFilter = 'pending';
    // 提醒 links (2026-12-05): ?view=timetable&date=…&teacherId=… opens the 每日课表 of a teacher's leave.
    if (query.get('view') === 'timetable') {
      this.view = 'timetable';
      this.timetableDate = query.get('date');
      this.timetableTeacher = query.get('teacherId');
    } else if (query.get('view') === 'teachers') this.view = 'teachers';
    this.load(query.get('orderId'));
    this.loadTodayCount();
  }

  onSearch(value: string): void {
    this.search = value;
    this.search$.next();
  }

  load(openId?: string | null): void {
    this.loading = true;
    this.error = '';
    this.finance.onlineOrders(this.search.trim()).subscribe({
      next: (orders) => {
        this.orders = orders;
        this.follow.clear();
        this.today = dayString(new Date());
        this.loading = false;
        if (this.current && this.drawerOpen) {
          const fresh = orders.find((order) => order.id === this.current!.id);
          // Keep what the employee is typing; otherwise show the fresh order (status, expiry and counts after a lesson change).
          if (fresh && !this.dirty) this.reopen(fresh);
          else if (fresh) this.current = fresh;
        }
        const target = openId ? orders.find((order) => order.id === openId) : undefined;
        if (target) {
          this.open(target);
          // 异常待办's links (2026-12-05): ?part=course|consultant|payments opens the drawer at that block, lit up.
          const part = this.route.snapshot.queryParamMap.get('part');
          if (part && /^[a-z]+$/.test(part)) this.focusPart(part);
        }
      },
      error: () => {
        this.loading = false;
        this.error = '线上订单读取失败，请稍后刷新。';
      },
    });
  }

  focusPart(part: string): void {
    let tries = 0;
    const go = (): void => {
      const drawer = document.querySelector('aside.drawer') as HTMLElement | null;
      const target = drawer?.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
      if (!drawer || !target) {
        if (++tries < 40) window.setTimeout(go, 150);
        return;
      }
      const header = drawer.querySelector(':scope > header') as HTMLElement | null;
      const top = target.getBoundingClientRect().top - drawer.getBoundingClientRect().top + drawer.scrollTop - (header?.offsetHeight ?? 0) - 12;
      drawer.scrollTo({ top: Math.max(0, top) });
      target.animate?.([
        { boxShadow: '0 0 0 3px #f59e0b', backgroundColor: '#fff8e8' },
        { boxShadow: '0 0 0 3px #f59e0b', backgroundColor: '#fff8e8', offset: 0.7 },
        { boxShadow: '0 0 0 3px transparent', backgroundColor: 'transparent' },
      ], { duration: 4000, easing: 'ease-out' });
    };
    window.setTimeout(go, 200);
  }

  // ----- editor -----

  get hasUnsavedChanges(): boolean {
    return this.drawerOpen && this.dirty && !this.saving;
  }

  @HostListener('window:beforeunload', ['$event'])
  warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges) event.preventDefault();
  }

  openCreate(): void {
    this.editingId = null;
    this.current = null;
    this.draft = this.emptyDraft();
    this.profileLabel = '';
    this.lessonsEdited = false;
    this.expiryEdited = false;
    this.changeLog = null;
    this.renewFrom = null;
    this.resetDrawerState();
  }

  open(order: OnlineOrderDTO): void {
    this.editingId = order.id;
    this.current = order;
    this.profileLabel = order.studentName ?? '';
    this.draft = {
      studentProfileId: order.studentProfileId,
      partner: order.partner,
      packageName: order.packageName,
      courseType: order.courseType ?? '',
      lessonMinutes: order.lessonMinutes,
      months: order.months,
      lessonsPerMonth: order.lessonsPerMonth,
      lessonsPurchased: order.lessonsPurchased,
      bonusLessons: order.bonusLessons,
      enrollmentDate: order.enrollmentDate?.slice(0, 10),
      startDate: order.startDate?.slice(0, 10),
      expiryDate: order.expiryDate?.slice(0, 10),
      dealAmount: order.dealAmount,
      status: order.status,
      cancelReason: order.cancelReason,
      accountOpened: order.accountOpened,
      consultantUserId: order.consultantUserId ?? '',
      assistantUserId: order.assistantUserId ?? '',
      isAgency: order.isAgency,
      commissionSplits: order.commissionSplits.map((split) => ({ userId: split.userId, percent: split.percent })),
      note: order.note,
      changeReason: '',
      previousOrderId: order.previousOrderId,
    };
    this.renewFrom = null;
    this.lessonsEdited = true;
    this.expiryEdited = true;
    this.changeLog = null;
    this.resetDrawerState();
  }

  private resetDrawerState(): void {
    this.dirty = false;
    this.saving = false;
    this.saveError = '';
    this.paymentDraft = this.emptyPayment();
    this.paymentFile = null;
    this.paymentError = '';
    this.drawerOpen = true;
  }

  async close(): Promise<void> {
    if (this.hasUnsavedChanges && !(await this.ask.confirm({ title: '关闭这张订单？', message: '修改还没有保存，关闭后会丢失。', okText: '不保存，关闭', danger: true }))) return;
    this.drawerOpen = false;
  }

  /** The drawer shows a fresh copy of the open order without losing the payment form. */
  private reopen(order: OnlineOrderDTO): void {
    const payment = this.paymentDraft;
    const file = this.paymentFile;
    this.open(order);
    this.paymentDraft = payment;
    this.paymentFile = file;
  }

  /** A lesson, pause or money change: the order's counts, status and expiry come back from the server. */
  onOrderChanged(order: OnlineOrderDTO | null): void {
    if (order) {
      this.orders = this.orders.map((item) => (item.id === order.id ? order : item));
      this.follow.delete(order.id);
      if (this.current?.id === order.id && !this.dirty) this.reopen(order);
    }
    this.load();
    this.loadTodayCount();
  }

  // ----- 续费, 提醒, 删除 -----

  /** 续费: a new order for the same student, starting after this one, linked to it. */
  renew(): void {
    const order = this.current;
    if (!order) return;
    const next = order.lessonSummary?.finishOn ?? order.expiryDate;
    let start: string | undefined;
    if (next) {
      const day = new Date(`${next.slice(0, 10)}T00:00:00`);
      start = dayString(new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1));
    }
    this.openCreate();
    this.profileLabel = order.studentName ?? '';
    this.draft = {
      ...this.draft,
      studentProfileId: order.studentProfileId,
      partner: order.partner,
      packageName: order.packageName,
      courseType: order.courseType ?? '',
      lessonMinutes: order.lessonMinutes,
      months: order.months,
      lessonsPerMonth: order.lessonsPerMonth,
      lessonsPurchased: order.lessonsPurchased,
      consultantUserId: order.consultantUserId ?? '',
      assistantUserId: order.assistantUserId ?? '',
      isAgency: order.isAgency,
      commissionSplits: order.commissionSplits.map((split) => ({ userId: split.userId, percent: split.percent })),
      startDate: start,
      previousOrderId: order.id,
    };
    this.renewFrom = order;
    this.lessonsEdited = false;
    this.expiryEdited = false;
    this.recalculate();
  }

  renewFrom: OnlineOrderDTO | null = null;

  mark(kind: string): void {
    const order = this.current;
    if (!order || this.markBusy) return;
    this.markBusy = true;
    this.courses.mark(order.id, kind, !!order.reminderMarks?.[kind]).subscribe({
      next: (fresh) => { this.markBusy = false; this.onOrderChanged(fresh); },
      error: (error) => { this.markBusy = false; this.saveError = typeof error?.error === 'string' ? error.error : '操作失败，请稍后重试。'; },
    });
  }

  markBusy = false;

  /** 已问续费 straight from a list row. */
  quickMark(order: OnlineOrderDTO, kind: string, event: Event): void {
    event.stopPropagation();
    this.courses.mark(order.id, kind).subscribe({ next: (fresh) => this.onOrderChanged(fresh) });
  }

  async deleteOrder(): Promise<void> {
    const order = this.current;
    if (!order) return;
    const reason = await this.ask.prompt({
      title: this.isOwner ? `删除订单 ${order.orderNumber}？` : `申请删除订单 ${order.orderNumber}`,
      message: this.isOwner ? '只删除建错的订单；有收款、退款或续费的订单不能删，请改为取消。' : '老板在「审核与发布」里同意后才会删除。',
      input: { label: '删除原因', placeholder: '例如：和 OL-0120 是同一个学生，重复建单', required: true },
      okText: this.isOwner ? '删除' : '提交申请',
      danger: true,
    });
    if (!reason) return;
    const request: Observable<unknown> = this.isOwner ? this.courses.deleteOrder(order.id, reason) : this.courses.requestDelete(order.id, reason);
    request.subscribe({
      next: () => {
        if (this.isOwner) {
          this.drawerOpen = false;
          this.orders = this.orders.filter((item) => item.id !== order.id);
        }
        this.load();
      },
      error: (error: { error?: unknown }) => (this.saveError = typeof error?.error === 'string' ? error.error : '操作失败，请稍后重试。'),
    });
  }

  changed(): void {
    this.dirty = true;
  }

  onProfilePicked(profile: StudentProfileDTO | null): void {
    this.draft.studentProfileId = profile?.id ?? '';
    this.profileLabel = profile ? profileDisplayName(profile) : '';
    if (profile && !this.paymentDraft.payerName) this.paymentDraft.payerName = profile.chineseName || profile.passportName;
    this.changed();
  }

  /** Purchased lessons follow months × lessons per month, and the expiry date follows the start date, until edited by hand. */
  recalculate(): void {
    if (!this.lessonsEdited && this.draft.months > 0 && this.draft.lessonsPerMonth > 0) {
      this.draft.lessonsPurchased = this.draft.months * this.draft.lessonsPerMonth;
    }
    if (!this.expiryEdited && this.draft.startDate && this.draft.months > 0) {
      const start = new Date(`${this.draft.startDate}T00:00:00`);
      const expiry = new Date(start.getFullYear(), start.getMonth() + Number(this.draft.months), start.getDate() - 1);
      this.draft.expiryDate = `${expiry.getFullYear()}-${String(expiry.getMonth() + 1).padStart(2, '0')}-${String(expiry.getDate()).padStart(2, '0')}`;
    }
    this.changed();
  }

  addSplit(): void {
    const remaining = Math.max(0, 100 - this.splitTotal);
    this.draft.commissionSplits = [...this.draft.commissionSplits, { userId: '', percent: remaining || 50 }];
    this.changed();
  }

  removeSplit(index: number): void {
    this.draft.commissionSplits = this.draft.commissionSplits.filter((_, i) => i !== index);
    this.changed();
  }

  save(): void {
    if (this.saving) return;
    if (!this.draft.studentProfileId) {
      this.saveError = '请先选择或新建学生档案。';
      return;
    }
    this.saving = true;
    this.saveError = '';
    const splits = this.draft.commissionSplits.filter((split) => split.userId);
    const request: SaveOnlineOrderDTO = {
      ...this.draft,
      courseType: this.draft.partner === '11 Talk' ? this.draft.courseType || undefined : undefined,
      lessonMinutes: Number(this.draft.lessonMinutes),
      months: Number(this.draft.months),
      lessonsPerMonth: Number(this.draft.lessonsPerMonth) || 0,
      lessonsPurchased: Number(this.draft.lessonsPurchased) || 0,
      bonusLessons: Number(this.draft.bonusLessons) || 0,
      dealAmount: Number(this.draft.dealAmount) || 0,
      startDate: this.draft.startDate || undefined,
      expiryDate: this.draft.expiryDate || undefined,
      enrollmentDate: this.draft.enrollmentDate || undefined,
      consultantUserId: this.draft.consultantUserId || undefined,
      assistantUserId: this.draft.assistantUserId || undefined,
      commissionSplits: splits.map((split) => ({ userId: split.userId, percent: Number(split.percent) })),
      cancelReason: this.draft.status === '已取消' ? this.draft.cancelReason?.trim() : undefined,
      changeReason: this.draft.changeReason?.trim() || undefined,
      previousOrderId: this.draft.previousOrderId || undefined,
    };
    this.finance.saveOnlineOrder(this.editingId, request).subscribe({
      next: (order) => {
        this.saving = false;
        this.dirty = false;
        const exists = this.orders.some((item) => item.id === order.id);
        this.orders = exists ? this.orders.map((item) => (item.id === order.id ? order : item)) : [order, ...this.orders];
        this.follow.delete(order.id);
        this.open(order);
        // A new order goes straight to 排课 (most courses have a fixed time and teacher).
        if (!exists) this.focusPart('schedule');
        if (this.draft.previousOrderId) this.load();
      },
      error: (error) => {
        this.saving = false;
        this.saveError = typeof error?.error === 'string' ? error.error : '保存失败，请检查填写内容后重试。';
      },
    });
  }

  toggleLog(event: Event): void {
    if (!(event.target as HTMLDetailsElement).open || !this.current) return;
    this.finance.onlineOrderChangeLog(this.current.id).subscribe({
      next: (entries) => (this.changeLog = entries),
      error: () => (this.changeLog = []),
    });
  }

  // ----- payments -----

  /** The file button, drag-and-drop and paste arrive here after the type and 15MB checks (FileDropDirective). */
  onFiles(files: File[]): void {
    if (files[0]) {
      this.paymentFile = files[0];
      this.paymentError = '';
    }
  }

  submitPayment(confirmWarnings = false): void {
    if (!this.current || this.paymentBusy) return;
    const draft = this.paymentDraft;
    if (!draft.payerName.trim() || !(Number(draft.amount) > 0) || !draft.paidAt || !this.paymentFile) {
      this.paymentError = '请填写付款人、金额、日期，并上传付款截图。';
      return;
    }
    if (this.accountNames.length && !draft.receivingAccount) {
      this.paymentError = '请选择收款账户。';
      return;
    }
    this.paymentBusy = true;
    this.paymentError = '';
    this.finance.submitOnlinePayment(this.current.id, {
      payerName: draft.payerName.trim(),
      stage: draft.stage,
      amount: String(draft.amount),
      currencyCode: draft.currencyCode,
      paidAt: `${draft.paidAt}T${draft.paidTime || '00:00'}`,
      receivingAccount: draft.receivingAccount,
      note: draft.note.trim(),
      confirmWarnings: String(confirmWarnings),
    }, this.paymentFile).subscribe({
      next: () => {
        this.paymentBusy = false;
        this.paymentDraft = { ...this.emptyPayment(), payerName: draft.payerName };
        this.paymentFile = null;
        this.load();
      },
      error: (error) => {
        this.paymentBusy = false;
        // 409 warnings (2026-12-03): 疑似重复收款 or 多收; the submitter reads them and may still submit.
        if (error?.status === 409 && error?.error?.code === 'warnings') {
          const warnings: string[] = error.error.warnings ?? [];
          this.ask.confirm({ title: '请先核对', lines: warnings, message: '确认没有问题，仍要提交吗？提示会一起给老板看。', okText: '仍要提交' })
            .then((ok) => { if (ok) this.submitPayment(true); });
          return;
        }
        this.paymentError = typeof error?.error === 'string' ? error.error : '提交失败，请稍后重试。';
      },
    });
  }

  async confirm(payment: OnlineOrderPaymentDTO): Promise<void> {
    if (!this.current || this.paymentBusy || !this.canConfirmReceipts) return;
    let cny: { cnyAmount: number; rateDate?: string; rateSource?: string } | undefined;
    if (payment.currencyCode === 'CNY') {
      if (!(await this.ask.confirm({ title: `确认已收到 ${this.money(payment.amount, 'CNY')}？`, message: '确认后会生成一条收款流水。', okText: '确认到账' }))) return;
    } else {
      const rate = this.rates?.cnyPer[payment.currencyCode];
      const suggested = rate ? Math.round(payment.amount * rate * 100) / 100 : '';
      const typed = await this.ask.prompt({
        title: `确认已收到 ${this.money(payment.amount, payment.currencyCode)}`,
        input: { label: '实际到账的人民币金额', value: `${suggested}`, type: 'number', required: true },
        okText: '确认到账',
      });
      if (typed == null) return;
      const cnyAmount = Number(typed.replace(/[,，\s元]/g, ''));
      if (!(cnyAmount > 0)) return;
      cny = rate && Math.abs(cnyAmount - Number(suggested)) < 0.01
        ? { cnyAmount, rateDate: this.rates!.date, rateSource: this.rates!.source }
        : { cnyAmount, rateSource: '实际到账' };
    }
    this.runPayment(this.finance.confirmOnlinePayment(this.current.id, payment.id, cny));
  }

  async returnPayment(payment: OnlineOrderPaymentDTO): Promise<void> {
    if (!this.current || !this.canConfirmReceipts) return;
    const reason = await this.ask.prompt({ title: '退回这笔收款', input: { label: '退回原因', placeholder: '例如：金额与截图不一致', required: true }, okText: '退回' });
    if (!reason) return;
    this.runPayment(this.finance.returnOnlinePayment(this.current.id, payment.id, reason));
  }

  async deletePayment(payment: OnlineOrderPaymentDTO): Promise<void> {
    if (!this.current || !(await this.ask.confirm({ title: '删除这条收款登记？', okText: '删除', danger: true }))) return;
    this.runPayment(this.finance.deleteOnlinePayment(this.current.id, payment.id));
  }

  viewReceipt(payment: OnlineOrderPaymentDTO): void {
    if (!this.current) return;
    // On the page, enlarged, with a separate 下载 (user request 2026-12-04).
    this.preview.open(this.finance.onlineReceipt(this.current.id, payment.id), payment.originalFileName || `${this.current.orderNumber || '线上订单'}-付款截图`);
  }

  hasPending(order: OnlineOrderDTO): boolean {
    return order.payments.some((payment) => payment.reviewStatus === 'PendingReview');
  }

  reviewLabel(payment: OnlineOrderPaymentDTO): string {
    return payment.reviewStatus === 'Confirmed' ? '已确认到账' : payment.reviewStatus === 'Returned' ? '已退回' : '待确认';
  }

  private runPayment(request: import('rxjs').Observable<unknown>): void {
    this.paymentBusy = true;
    this.paymentError = '';
    request.subscribe({
      next: () => {
        this.paymentBusy = false;
        this.load();
      },
      error: (error) => {
        this.paymentBusy = false;
        this.paymentError = typeof error?.error === 'string' ? error.error : '操作失败，请稍后重试。';
      },
    });
  }

  private emptyDraft(): SaveOnlineOrderDTO {
    const today = new Date();
    const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    return {
      studentProfileId: '',
      partner: '思达启航',
      packageName: '',
      courseType: '',
      lessonMinutes: 25,
      months: 1,
      lessonsPerMonth: 20,
      lessonsPurchased: 20,
      bonusLessons: 0,
      enrollmentDate: day,
      dealAmount: 0,
      status: '进行中',
      accountOpened: false,
      consultantUserId: '',
      assistantUserId: '',
      isAgency: false,
      commissionSplits: [],
      note: '',
      changeReason: '',
    };
  }

  private emptyPayment() {
    const now = nowParts();
    return {
      payerName: '',
      stage: '全款',
      amount: null as number | null,
      currencyCode: 'CNY',
      paidAt: now.date,
      /** When the student paid (user decision 2026-12-03); opens at the current minute. */
      paidTime: now.time,
      receivingAccount: '',
      note: '',
    };
  }
}

import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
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

type OnlineFilter = 'all' | 'active' | 'pending' | 'unpaid' | 'closed-account' | 'cancelled';

/**
 * 线上订单 (finance phase 1): online course orders OL-0001 with their payments. 顾问 enter orders and submit payments with a
 * screenshot; 管理 confirms them into the ledger. The course account itself is never stored, only whether it is open.
 */
@Component({
  selector: 'app-admin-online-orders',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterLink, StudentProfilePickerComponent, FileDropDirective, AnomalyFixBannerComponent],
  templateUrl: './admin-online-orders.component.html',
  styleUrls: ['../admin-finance.css', './admin-online-orders.component.css'],
})
export class AdminOnlineOrdersComponent implements OnInit, HasUnsavedChanges {
  private readonly finance = inject(FinanceService);
  private readonly accountsService = inject(ReceivingAccountService);
  private readonly staff = inject(StaffPermissionService);
  private readonly route = inject(ActivatedRoute);
  readonly canPublish = inject(AuthService).getRoles().some((role) => ['admin', 'manager'].includes(role.toLowerCase()));
  /** Who confirms receipts (user decision 2026-12-03): the owner, or an employee the owner opened it to. */
  canConfirmReceipts = false;
  readonly paidTime = moneyTime;
  private readonly moneyApi = inject(MoneyService);
  private readonly preview = inject(FilePreviewService);
  readonly partners = ONLINE_PARTNERS;
  readonly statuses = ONLINE_STATUSES;
  readonly courseTypes = TALK11_COURSE_TYPES;
  readonly stages = ONLINE_PAYMENT_STAGES;
  readonly money = studentMoney;
  readonly filters: { key: OnlineFilter; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'active', label: '进行中' },
    { key: 'pending', label: '待确认收款' },
    { key: 'unpaid', label: '未收齐' },
    { key: 'closed-account', label: '账号未开通' },
    { key: 'cancelled', label: '已取消' },
  ];

  orders: OnlineOrderDTO[] = [];
  loading = true;
  error = '';
  search = '';
  filter: OnlineFilter = 'all';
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

  get filtered(): OnlineOrderDTO[] {
    return this.orders.filter((order) => {
      switch (this.filter) {
        case 'active': return order.status === '进行中';
        case 'pending': return order.payments.some((payment) => payment.reviewStatus === 'PendingReview');
        case 'unpaid': return order.status !== '已取消' && order.remainingCny > 0;
        case 'closed-account': return order.status !== '已取消' && !order.accountOpened;
        case 'cancelled': return order.status === '已取消';
        default: return true;
      }
    });
  }

  count(filter: OnlineFilter): number {
    const saved = this.filter;
    this.filter = filter;
    const total = this.filtered.length;
    this.filter = saved;
    return total;
  }

  get splitTotal(): number {
    return this.draft.commissionSplits.reduce((sum, split) => sum + (Number(split.percent) || 0), 0);
  }

  ngOnInit(): void {
    this.moneyApi.rights().subscribe({ next: (rights) => (this.canConfirmReceipts = rights.receipts) });
    this.search$.pipe(debounceTime(250)).subscribe(() => this.load());
    this.staff.getDirectory().subscribe({ next: (employees) => (this.employees = employees), error: () => (this.employees = []) });
    this.staff.loadMine().subscribe({ next: (me) => (this.isAssistant = me.employeeType === 'Assistant'), error: () => (this.isAssistant = false) });
    this.accountsService.list().subscribe({
      next: (accounts) => (this.accountNames = accounts.filter((account) => account.active).map((account) => account.name)),
      error: () => (this.accountNames = []),
    });
    this.finance.cnyRates().subscribe({ next: (rates) => (this.rates = rates), error: () => (this.rates = null) });
    if (this.route.snapshot.queryParamMap.get('filter') === 'pending') this.filter = 'pending';
    this.load(this.route.snapshot.queryParamMap.get('orderId'));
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
        this.loading = false;
        if (this.current) this.current = orders.find((order) => order.id === this.current!.id) ?? this.current;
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

  private focusPart(part: string): void {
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
    };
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

  close(): void {
    if (this.hasUnsavedChanges && !window.confirm('这张订单有修改还没有保存，关闭后会丢失。确定关闭吗？')) return;
    this.drawerOpen = false;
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
    };
    this.finance.saveOnlineOrder(this.editingId, request).subscribe({
      next: (order) => {
        this.saving = false;
        this.dirty = false;
        const exists = this.orders.some((item) => item.id === order.id);
        this.orders = exists ? this.orders.map((item) => (item.id === order.id ? order : item)) : [order, ...this.orders];
        this.open(order);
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
          if (window.confirm(`请先核对：\n\n${warnings.map((w) => '• ' + w).join('\n')}\n\n确认没有问题，仍要提交吗？（提示会一起给老板看）`)) this.submitPayment(true);
          return;
        }
        this.paymentError = typeof error?.error === 'string' ? error.error : '提交失败，请稍后重试。';
      },
    });
  }

  confirm(payment: OnlineOrderPaymentDTO): void {
    if (!this.current || this.paymentBusy || !this.canConfirmReceipts) return;
    let cny: { cnyAmount: number; rateDate?: string; rateSource?: string } | undefined;
    if (payment.currencyCode === 'CNY') {
      if (!window.confirm(`确认已收到 ${this.money(payment.amount, 'CNY')}？确认后会生成一条收款流水。`)) return;
    } else {
      const rate = this.rates?.cnyPer[payment.currencyCode];
      const suggested = rate ? Math.round(payment.amount * rate * 100) / 100 : '';
      const typed = window.prompt(`确认已收到 ${this.money(payment.amount, payment.currencyCode)}。请填写实际到账的人民币金额：`, `${suggested}`);
      if (typed == null) return;
      const cnyAmount = Number(typed.replace(/[,，\s元]/g, ''));
      if (!(cnyAmount > 0)) return;
      cny = rate && Math.abs(cnyAmount - Number(suggested)) < 0.01
        ? { cnyAmount, rateDate: this.rates!.date, rateSource: this.rates!.source }
        : { cnyAmount, rateSource: '实际到账' };
    }
    this.runPayment(this.finance.confirmOnlinePayment(this.current.id, payment.id, cny));
  }

  returnPayment(payment: OnlineOrderPaymentDTO): void {
    if (!this.current || !this.canConfirmReceipts) return;
    const reason = window.prompt('请填写退回原因，例如：金额与截图不一致：')?.trim();
    if (!reason) return;
    this.runPayment(this.finance.returnOnlinePayment(this.current.id, payment.id, reason));
  }

  deletePayment(payment: OnlineOrderPaymentDTO): void {
    if (!this.current || !window.confirm('删除这条收款登记？')) return;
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

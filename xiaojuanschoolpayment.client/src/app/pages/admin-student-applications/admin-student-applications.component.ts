import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, HostListener } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SchoolDTO } from '../../../interfaces/school.dto';
import {
  ChangeLogEntryDTO,
  CreateStudentApplicationDTO,
  STUDENT_APPLICATION_STATUSES,
  STUDENT_VISA_STATUSES,
  StudentApplicationDTO,
  StudentApplicationDocumentDTO,
  StudentApplicationMemberDTO,
  StudentApplicationPlanDTO,
  StudentEnrollmentType,
  StudentPaymentDTO,
  StudentPaymentSubmissionDTO,
  STUDENT_FEE_CURRENCIES,
  STUDENT_SUBMISSION_TYPES,
  StudentFeeItemDTO,
  StudentFeeSummaryDTO,
  StudentRequestedDocumentDTO,
  StudentSubmissionDTO,
  UpdateStudentApplicationDTO,
  studentCurrencyName,
  studentMoney, STUDENT_SECTIONS,
  STUDENT_CHANGE_LABELS,
  StudentApplicationChangeDTO,
  StudentApplicationChangeType } from '../../../interfaces/student-application.dto';
import { StudentChangePreview, depositRetainedUntil, previewStudentChange } from './student-change-rules';
import { SchoolService } from '../../../services/school.service';
import { StudentApplicationService } from '../../../services/student-application.service';
import { AuthService } from '../../../services/auth.service';
import { SIDA_PHILIPPINES_CONSULTANTS } from '../../components/sida-consultants';
import { StaffPermissionService } from '../../../services/staff-permission.service';
import { ReceivingAccountService } from '../../../services/receiving-account.service';
import { EMPLOYEE_TYPE_LABELS, EmployeeDirectoryEntryDTO } from '../../../interfaces/staff-permission.dto';
import { ORDER_COUNTRIES, OrderMonthCategoryDTO, OrderMonthSummaryDTO, SaveStudentProfileDTO, OrderReminderKind, StudentOrderFieldsDTO, StudentProfileDTO, profileDisplayName, WALK_IN_NAME } from '../../../interfaces/student-order.dto';
import { CnyRates, FinanceService } from '../../../services/finance.service';
import { MoneyService } from '../../../services/money.service';
import { MoneyRightsDTO, moneyTime, nowParts } from '../../../interfaces/money.dto';
import { StudentRefundsPanelComponent } from '../../components/student-refunds-panel.component';
import { SchoolContentService } from '../../../services/school-content.service';
import { takeQuoteOrderDraft } from '../../../services/quote-order-draft';
import { ReferralAgentDTO, StudentServiceService } from '../../../services/student-service.service';
import { StudentProfilePickerComponent } from '../../components/student-profile-picker.component';
import { SchoolPaymentsPanelComponent } from '../../components/school-payments-panel.component';
import { AnomalyFixBannerComponent } from '../../components/anomaly-fix-banner.component';
import { StudentLibraryPanelComponent } from '../../components/student-library-panel.component';
import { StudentServicePanelComponent } from '../../components/student-service-panel.component';
import { SearchSelectComponent, SearchSelectOption } from '../../components/search-select.component';
import { ApplicationLibraryDTO } from '../../../services/school-library.service';
import { catchError, forkJoin, map, of } from 'rxjs';
import { campusCourseName, matchQuoteSources, OrderQuote, orderQuoteCampuses, OrderQuotePerson, OrderQuotePlan, OrderQuoteSource, quoteNameKey, WAIT_FOR_GROUP } from './order-quote';
import { DAY_STRING_DATE_PROVIDERS } from '../../components/day-string-date-adapter';
import { FOLLOW_UP_KINDS, FollowUpItem, OrderAlertKey, OrderAlertTile, followUpsFor, localMonth, orderAlertTiles } from './order-follow-ups';
import { OrderAlertBoardComponent } from './order-alert-board.component';
import { AdminAskService } from '../../components/admin-ask.service';
import type { QuickStatusChange } from './quick-status';

/** One currency of an order's money: 应收, 已收, 还差, 多收 and how far it is paid (0–100). */
export interface OrderMoneyLine { currency: string; due: number; paid: number; left: number; overpaid: number; percent: number; notCollected?: number; closedOverpaid?: number }
export interface OrderMoneyStatus { lines: OrderMoneyLine[]; settled: boolean; waiting: number }

/** Parts of the 资料、付款与提醒 window that links can open directly (?open=…). */
export type OrderWindowSection = 'sync' | 'notice' | 'follow-ups' | 'money' | 'service' | 'files' | 'school';

/** 续费 (2026-12-04): 在校续费 continues at school (same or another school); 再次报名 is a returning student's new trip. */
export type RenewalKind = '在校续费' | '再次报名';
export type RenewStepKey = 'school' | 'people' | 'course' | 'room' | 'fees' | 'visa' | 'referral' | 'visible';
/** 推荐来源 (user request 2026-12-05): '' = not chosen yet (older orders). */
export type ReferralSource = '' | 'none' | 'person' | 'agent';
export interface RenewStep {
  key: RenewStepKey; label: string; summary: string; hint: string;
  /** What must be fixed before the step can be ticked. */
  problem: string;
  /** The step's values when ticked; a later change makes it unticked again. */
  signature: string;
  done?: boolean;
}
import { OrderTodoListComponent, OrderTodoRow, OrderTodoSection } from './order-todo-list.component';
import { formatDay, parseDay, reminderWeek } from '../admin-home/admin-todo';
import {
  LibraryCourse,
  LibraryGroup,
  LibraryRoom,
  chineseDate,
  groupItems,
  isSunday,
  libraryCourses,
  libraryRooms,
  planEndDate,
  roomsForCampus,
  shortChineseDate,
  weekRuleText,
  weeksForCourse,
  weeksWarning,
} from './order-plan-library';
import { FileDropDirective } from '../../components/file-drop.directive';

/** File-name hints for the 新增资料 type (2026-12-04): the first match wins; the employee can still change it. */
const DOCUMENT_TYPE_GUESSES: [RegExp, string][] = [
  [/护照|passport/i, '护照首页'],
  [/签证结果|获签|出签|visa.?(grant|approv|result)/i, '签证结果'],
  [/签证|visa/i, '签证材料'],
  [/机票|行程单|航班|itinerary|e-?ticket|flight|boarding/i, '机票行程单'],
  [/入学通知|录取|offer|admission|acceptance|(^|[^a-z])(loa|coe)([^a-z]|$)/i, '入学通知书'],
  [/发票|账单|invoice|bill/i, '学校账单/学生发票'],
  [/报价/i, '学生报价单'],
  [/保险|insurance/i, '保险资料'],
];

export function guessDocumentType(fileName: string): string | null {
  return DOCUMENT_TYPE_GUESSES.find(([pattern]) => pattern.test(fileName))?.[1] ?? null;
}

/**
 * A file name that points to an agency invoice, a commission sheet or a payment to the school. Such a file is never shown to a
 * student (user report 2026-12-04: "怕不小心给学生看到中介发票就完蛋了"); the server refuses it too (LooksLikeAgencyFile).
 */
// English, Korean and Japanese too (user note 2026-12-04: "很多都是英文"): Agent Invoice, Commission Statement, NET Price List,
// 커미션, 手数料. "comm" and "net" count only as whole words (not community, internet, network). No lookbehind: older WeChat browsers.
const AGENCY_FILE_WORDS =
  /中介|代理|佣金|返佣|回佣|提成|付学校|结算单|底价|同行价|agen[tc]|commission|rebate|incentive|kickback|payable|(^|[^a-z])comm([^a-z]|$)|(^|[^a-z])nett?[\s_.-]*(price|rate|fee|amount|total|tuition|cost)|(^|[^a-z])nett([^a-z]|$)|에이전|커미션|수수료|정산|エージェント|手数料|コミッション/i;
export function looksLikeAgencyFile(...names: (string | null | undefined)[]): boolean {
  return names.some((name) => !!name && AGENCY_FILE_WORDS.test(name));
}

@Component({
  selector: 'app-admin-student-applications',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatSelectModule,
    MatDatepickerModule,
    MatSnackBarModule,
    RouterLink,
    OrderAlertBoardComponent,
    OrderTodoListComponent,
    AnomalyFixBannerComponent,
    StudentProfilePickerComponent,
    SchoolPaymentsPanelComponent,
    StudentLibraryPanelComponent,
    StudentServicePanelComponent,
    SearchSelectComponent,
    FileDropDirective,
    StudentRefundsPanelComponent,
  ],
  templateUrl: './admin-student-applications.component.html',
  styleUrls: ['./admin-student-applications.component.css', './admin-student-extras.css', './admin-student-orders.css', './admin-student-changes.css'],
  // Dates are 'yyyy-MM-dd' strings shown by the Material datepicker: Safari shows an empty native date input as today's date.
  providers: [...DAY_STRING_DATE_PROVIDERS],
})
export class AdminStudentApplicationsComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  readonly statuses = STUDENT_APPLICATION_STATUSES;
  readonly visaStatuses = STUDENT_VISA_STATUSES;
  readonly enrollmentTypes: StudentEnrollmentType[] = ['单人报名', '亲子家庭', '多人同行'];
  /** 报价单、付款凭证和学生文件都限 15MB（按钮、拖入、粘贴同一检查）。 */
  readonly maxUploadBytes = 15 * 1024 * 1024;
  readonly paymentTypes = ['定金', '学费/住宿费', '尾款', '签证费', '服务费', '其他'];
  readonly paymentMethods = ['微信支付', '支付宝', '银行转账', '对公账户', '现金', '其他'];
  readonly paymentCurrencies = ['CNY', 'USD', 'PHP', 'EUR', 'GBP', 'MYR'];
  readonly documentTypes = [
    '学生报价单', '学校账单/学生发票', '入学通知书', '护照首页',
    '签证材料', '签证结果', '机票行程单', '保险资料', '其他',
  ];
  /** 入学通知书 and the student invoice: only the 主顾问, 管理 or the owner upload or remove them (user decision 2026-12-01). */
  readonly mainConsultantDocumentTypes = ['入学通知书', '学校账单/学生发票', '账单'];
  /** A 助理顾问 (Staff marked as assistant): sees and downloads every file but cannot add or remove those types. */
  isAssistant = false;
  /** The signed-in employee, to know which orders they are 主顾问 of. */
  myUserId = '';
  get uploadableDocumentTypes(): string[] {
    return this.isAssistant ? this.assistantDocumentTypes : this.documentTypes;
  }
  private readonly assistantDocumentTypes = this.documentTypes.filter((type) => !this.mainConsultantDocumentTypes.includes(type));
  readonly documentChecklist = [
    { label: '学生报价单', types: ['学生报价单', '报价单'] },
    { label: '账单/发票', types: ['学校账单/学生发票', '账单'] },
    { label: '付款凭证', types: ['付款凭证'] },
    { label: '入学通知书', types: ['入学通知书'] },
    { label: '护照首页', types: ['护照首页'] },
    { label: '签证资料', types: ['签证材料', '签证结果', '签证文件'] },
    { label: '机票', types: ['机票行程单'] },
  ];
  readonly submissionTypes = STUDENT_SUBMISSION_TYPES;
  readonly feeCurrencies = STUDENT_FEE_CURRENCIES;
  readonly consultantNames = SIDA_PHILIPPINES_CONSULTANTS.map((consultant) => consultant.name);
  readonly currencyName = studentCurrencyName;
  readonly money = studentMoney;
  submissionBusyId: string | null = null;

  schools: SchoolDTO[] = [];
  applications: StudentApplicationDTO[] = [];
  editingId: string | null = null;
  selectedApplication: StudentApplicationDTO | null = null;
  selectedFile: File | null = null;
  selectedPaymentFile: File | null = null;
  paymentFormOpen = false;
  editingPaymentId: string | null = null;
  paymentBusyId: string | null = null;
  loading = false;
  saving = false;
  search = '';
  canPublish = false;
  /** 老板 deletes orders made by mistake at once; everybody else asks the owner (owner decision 2026-12-05). */
  isOwner = false;
  // 改期／保留／取消 window (RecordChange); students never see it.
  readonly changeTypes: StudentApplicationChangeType[] = ['Reschedule', 'Hold', 'Cancel'];
  readonly changeLabels = STUDENT_CHANGE_LABELS;
  changeApplication: StudentApplicationDTO | null = null;
  changeForm = this.emptyChangeForm();
  changeBusy = false;
  /** Who confirms money (user decision 2026-12-03): the owner, or an employee the owner opened it to. */
  moneyRights: MoneyRightsDTO = { receipts: false, schoolPayments: false, refunds: false };
  readonly paidTime = moneyTime;
  private readonly moneyApi = inject(MoneyService);
  reviewBusyId: string | null = null;
  reviewNotes: Record<string, string> = {};
  /** The sync card's 通知学生 switch per order, until it is synced; starts from what the consultant chose at submit. */
  /** 提醒学生: the channels picked per order; by default every channel the student can receive (user decision 2026-12-04). */
  noticeChannels: Record<string, { email: boolean; weChat: boolean }> = {};
  noticeBusyId: string | null = null;
  targetApplicationId: string | null = null;
  targetPaymentId: string | null = null;
  targetSubmissionId: string | null = null;
  targetHandled = false;
  editorOpen = false;
  editingHasStudentAccount = false;
  activeFilter: StudentWorkbenchFilter = 'all';
  recordStateFilter: StudentRecordStateFilter = 'all';
  /** 订单按月查看: the month shown (yyyy-MM), its summary, and the monthly category picked as a filter. */
  summaryMonth = new Date().toISOString().slice(0, 7);
  monthSummary: OrderMonthSummaryDTO | null = null;
  monthCategory: OrderMonthCategoryDTO['key'] | '' = '';
  private rescheduledIds = new Set<string>();
  schoolFilter = '';
  visaFilter: StudentVisaFilter = 'all';
  /** 顾问: '' all, '__none' orders without a linked 主顾问, or an employee's user id (as 主顾问 or 助理). */
  consultantFilter = '';
  /**
   * 入学时间 (user decision 2026-12-03): '' all, 'upcoming' 待入学 (starts after today), 'this-month', 'next-month',
   * a month 'yyyy-MM', or 'none' (no start date yet).
   */
  startFilter = '';
  /** 付款情况: '' all, 'owing' 还有未付, 'overdue' 已过付款日, 'paid' 已付清, 'overpaid' 多收. */
  paymentFilter: '' | 'owing' | 'overdue' | 'paid' | 'overpaid' = '';
  /** 明细表 (one row per order, grouped by 主顾问) for going through students together; 卡片 is the detailed card list. */
  viewMode: 'table' | 'cards' = 'table';

  readonly applicationForm = this.fb.group({
    enrollmentType: ['单人报名' as StudentEnrollmentType, Validators.required],
    email: ['', Validators.email],
    phoneNumber: ['', Validators.required],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    enrollmentDate: [this.todayInput(), Validators.required],
    members: new FormArray<StudentMemberFormGroup>([]),
    schoolId: ['', Validators.required],
    coursePlans: new FormArray<StudentPlanFormGroup>([]),
    accommodationPlans: new FormArray<StudentPlanFormGroup>([]),
    status: ['已注册', Validators.required],
    visaStatus: ['未确认', Validators.required],
    studentVisibleNotes: [''],
    /** Sections hidden from the student (user decision 2026-12-03). */
    studentHiddenSections: [[] as string[]],
    internalNotes: [''],
    consultantName: [''],
    consultantUserId: [''],
    assistantUserId: [''],
    changeReason: [''],
    feeItems: new FormArray<StudentFeeFormGroup>([]),
    /**
     * 应付费用 from the quote (user decision 2026-12-01): the quote total split into 定金 and 尾款 with due dates. Saved as the fee items
     * 定金 and 尾款 (or one 全款), keeping their keys so reminder history still matches; other fees stay in feeItems.
     */
    feePlan: this.fb.nonNullable.group({
      depositKey: [''],
      deposit: [null as number | null, Validators.min(0)],
      /** '' = the quote's currency; 'CNY' for the usual 2,000 元 deposit on a foreign-currency quote (2026-12-03). */
      depositCurrency: [''],
      depositDue: [''],
      balanceKey: [''],
      balanceDue: [''],
    }),
    requestedDocuments: new FormArray<StudentRequestFormGroup>([]),
    /** Order fields (finance phase 1). */
    order: this.fb.group({
      studentProfileId: [''],
      country: [''],
      previousApplicationId: [''],
      orderKind: [''],
      quoteAmount: [null as number | null, Validators.min(0)],
      quoteCurrencyCode: ['USD'],
      quoteCnyAmount: [null as number | null, Validators.min(0)],
      quoteRateDate: [''],
      referrerProfileId: [''],
      referrerName: [''],
      referralFee: [null as number | null, Validators.min(0)],
      referralFeePaid: [false],
      cancelReason: [''],
      holdUntil: [''],
      schoolPending: [false],
      systemQuoteAmount: [null as number | null],
      quoteDifferenceReason: [''],
      referralAgentId: [''],
      /** 无推荐人 (user request 2026-12-05); set from referralSource. */
      noReferrer: [false],
      /** 走读 (user request 2026-12-05): no room plans; stayAddress is where the student stays. */
      noAccommodation: [false],
      stayAddress: [''],
    }),
  });

  private readonly finance = inject(FinanceService);
  private readonly schoolContent = inject(SchoolContentService);
  readonly countries = ORDER_COUNTRIES;
  readonly countryOptions: SearchSelectOption[] = ORDER_COUNTRIES.map((country) => ({ value: country, label: country }));
  schoolOptions: SearchSelectOption[] = [];
  readonly quoteCurrencies = ['USD', 'PHP', 'CNY', 'EUR', 'GBP', 'MYR'];
  /** Read-only order facts of the record being edited. */
  editingOrderNumber = '';
  profileLabel = '';
  referrerLabel = '';
  /** The saved 推荐费已付 of the record being edited. An agency's fee is paid only by a settlement on the 代理 page (2026-12-04),
   *  so for an agency order the editor shows this value locked and sends it back unchanged. */
  savedReferralFeePaid = false;
  /** The record being edited was already settled with its agency: the agency picker is locked until that settlement is undone. */
  savedAgentSettled = false;
  private savedReferrerName = '';
  /** Courses and rooms of the chosen school (published page content, else the price tables), grouped as on the school page. */
  libraryCourses: LibraryCourse[] = [];
  libraryRooms: LibraryRoom[] = [];
  courseGroups: LibraryGroup<LibraryCourse>[] = [];
  libraryLoading = false;
  readonly customChoice = '__custom__';
  readonly chineseDate = chineseDate;
  private readonly roomGroupsByCampus = new Map<string, LibraryGroup<LibraryRoom>[]>();
  /** Plans switched to 其他（手动填写）, so a typed name never snaps back to the list. */
  private readonly customPlanKeys = new Set<string>();
  /** The last start date and weeks of each course plan, so rooms that followed it keep following. */
  private readonly courseDates = new Map<string, { start: string; weeks: number }>();
  private librarySchoolId = '';
  private rates: CnyRates | null = null;
  /**
   * 系统报价 (user request 2026-12-02): the order's course, room, arrival date and weeks priced with the school's own calculator
   * (the compare page's registry, loaded on demand). It fills 学生报价 only after the consultant changes one of those inputs, so
   * opening an existing order never changes its quote.
   */
  systemQuote: OrderQuote | null = null;
  /** People priced as 未成年 only from a 关系 (no birth date), so the consultant can correct a wrong guess. */
  quoteAgeGuess = '';
  quoteState: '' | 'loading' | 'ready' | 'none' = '';
  /** The calculators of the school's campuses (one for most schools); a student's course picks the campus. */
  private quoteSources: OrderQuoteSource[] = [];
  private quoteRequestSchoolId = '';
  /** The database school whose prices each calculator was loaded with. */
  private readonly quotePricesLoaded = new Map<OrderQuoteSource, string>();
  /** The school's own list (published, else database names), shown when no calculator prices the order. */
  private baseLibrary: { courses: LibraryCourse[]; rooms: LibraryRoom[] } = { courses: [], rooms: [] };
  private compareSources: Promise<OrderQuoteSource[]> | null = null;
  private quoteKey = '';
  /** null while a form is being loaded: no automatic fill until markQuoteBaseline(). */
  private quoteBaselineKey: string | null = null;
  /** The main student's birth date from the student profile: 未成年 and a CIEC child's age. */
  private profileBirthDate = '';
  /** The published course and room lists (with their notes and week rules), before the calculator's lists replace them. */
  private contentLibrary: { courses: LibraryCourse[]; rooms: LibraryRoom[] } = { courses: [], rooms: [] };
  /** The order as it was opened, to tell before saving whether the server will ask for a 修改原因. */
  private editingOriginal: { start: string; fees: string; quote: number | null; referral: number | null } | null = null;
  /** The save was stopped for a missing 修改原因: the field is highlighted. */
  changeReasonAsked = false;

  get orderGroup() {
    return this.applicationForm.controls.order;
  }

  get isCancelling(): boolean {
    return this.applicationForm.controls.status.value === '已取消';
  }

  get isHolding(): boolean {
    return this.applicationForm.controls.status.value === '保留';
  }

  /** 保留 keeps the deposit at most one year, counted from the original start (user decision 2026-12-03); never less than a year from today. */
  get holdUntilMax(): string {
    const date = new Date();
    date.setFullYear(date.getFullYear() + 1);
    const fromToday = this.localDate(date);
    const start = [...this.coursePlansArray.controls, ...this.accommodationPlansArray.controls]
      .map((plan) => `${plan.controls.startDate.value ?? ''}`.slice(0, 10)).filter(Boolean).sort()[0];
    const fromStart = start ? depositRetainedUntil(start) : '';
    return fromStart > fromToday ? fromStart : fromToday;
  }

  get profilePrefill(): Partial<SaveStudentProfileDTO> {
    const value = this.applicationForm.getRawValue();
    const name = `${value.firstName ?? ''}`.trim();
    return {
      chineseName: /[\u4e00-\u9fff]/.test(name) ? name : undefined,
      passportName: /^[A-Za-z\s]+$/.test(name) ? name.toUpperCase() : '',
      phone: value.phoneNumber || undefined,
      email: value.email || undefined,
    };
  }

  /** Earlier orders of the same student, for 续费关联上一单. */
  get previousOrderOptions(): StudentApplicationDTO[] {
    const profileId = this.orderGroup.controls.studentProfileId.value;
    if (!profileId) return [];
    return this.applications.filter((application) => application.order?.studentProfileId === profileId && application.id !== this.editingId);
  }

  onProfilePicked(profile: StudentProfileDTO | null): void {
    this.setProfileBirthDate(profile?.birthDate?.slice(0, 10) ?? '');
    this.orderGroup.controls.studentProfileId.setValue(profile?.id ?? '');
    this.profileLabel = profile ? profileDisplayName(profile) : '';
    if (profile) {
      const form = this.applicationForm.controls;
      if (!form.firstName.value?.trim()) form.firstName.setValue(profile.chineseName || profile.passportName);
      if (!form.lastName.value?.trim() && profile.passportName && profile.chineseName) form.lastName.setValue(profile.passportName);
      if (!form.phoneNumber.value?.trim() && profile.phone) form.phoneNumber.setValue(profile.phone);
      if (!form.email.value?.trim() && profile.email && !this.editingHasStudentAccount) form.email.setValue(profile.email);
      if (!this.previousOrderOptions.some((option) => option.id === this.orderGroup.controls.previousApplicationId.value)) {
        this.orderGroup.controls.previousApplicationId.setValue('');
      }
    }
    this.applicationForm.markAsDirty();
  }

  onReferrerPicked(profile: StudentProfileDTO | null): void {
    this.orderGroup.controls.referrerProfileId.setValue(profile?.id ?? '');
    this.referrerLabel = profile ? profileDisplayName(profile) : '';
    if (profile) this.orderGroup.controls.referrerName.setValue('');
    this.applicationForm.markAsDirty();
  }

  /**
   * 推荐来源 (user request 2026-12-05: 推荐人有时候是无推荐人): 无推荐人, a student or friend, or an agency, chosen by the consultant;
   * a new order cannot be saved without it. An order opened for editing shows what it was saved with.
   */
  referralSource: ReferralSource = '';
  /** The consultant confirmed saving a new order with nothing ticked under 学生能看到. */
  private hiddenAllConfirmed = false;

  private savedReferralSource(order: StudentOrderFieldsDTO): ReferralSource {
    if (order.referralAgentId) return 'agent';
    if (order.referrerProfileId || order.referrerName?.trim()) return 'person';
    return order.noReferrer ? 'none' : '';
  }

  /** A paid referral fee or an agency settlement keeps the source as it is (undo the payment or settlement first). */
  get referralSourceLocked(): boolean {
    return this.savedAgentSettled || (this.savedReferralFeePaid && this.referralSource !== 'none');
  }

  setReferralSource(source: Exclude<ReferralSource, ''>, input?: HTMLInputElement): void {
    if (this.referralSourceLocked) {
      if (input) input.checked = false;
      return;
    }
    if (source === this.referralSource) return;
    const order = this.orderGroup.controls;
    this.referralSource = source;
    order.noReferrer.setValue(source === 'none');
    if (source !== 'agent') order.referralAgentId.setValue('');
    if (source !== 'person') {
      order.referrerProfileId.setValue('');
      order.referrerName.setValue('');
      this.referrerLabel = '';
    }
    // The fee belongs to the referrer it was typed for; an empty fee takes the new referrer's own rule.
    order.referralFee.setValue(null);
    order.referralFeePaid.setValue(false);
    this.renewVersion++;
    this.applicationForm.markAsDirty();
  }

  /** What is still missing in 推荐来源; a new order must choose one. */
  referralProblem(): string {
    const order = this.orderGroup.controls;
    if (this.referralSource === 'person' && !order.referrerProfileId.value && !order.referrerName.value?.trim()) {
      return '推荐来源选了“学员或朋友推荐”：请选推荐人，或填推荐人姓名。';
    }
    if (this.referralSource === 'agent' && !order.referralAgentId.value) return '推荐来源选了“代理推荐”：请选代理。';
    if (!this.referralSource && !this.editingId) return '请选推荐来源：无推荐人、学员或朋友推荐，或代理推荐。';
    return '';
  }

  // ---------- 走读 (user request 2026-12-05) ----------

  /** The student lives outside the school: the order has no room. */
  get walkIn(): boolean {
    return !!this.orderGroup.controls.noAccommodation.value;
  }

  async setWalkIn(input: HTMLInputElement): Promise<void> {
    const on = input.checked;
    if (on === this.walkIn) return;
    const order = this.orderGroup.controls;
    if (on) {
      const chosen = this.accommodationPlansArray.controls.map((plan) => plan.controls.name.value?.trim()).filter(Boolean);
      if (chosen.length && !(await this.ask.confirm({
        title: '改成走读？',
        message: `已选的住宿会删掉：${chosen.join('、')}。`,
        okText: '改成走读',
      }))) {
        input.checked = false;
        return;
      }
      this.accommodationPlansArray.clear();
      order.noAccommodation.setValue(true);
    } else {
      order.noAccommodation.setValue(false);
      order.stayAddress.setValue('');
      this.addPlan('accommodation');
    }
    this.renewVersion++;
    this.applicationForm.markAsDirty();
    this.recomputeQuote();
  }

  /**
   * A 走读 order is priced with the school calculator's own walk-in option (IMS and IU/ICL list one), on each student's course dates;
   * empty when the calculator has none.
   */
  private walkInRooms(sources: OrderQuoteSource[]): OrderQuotePlan[] {
    const room = sources.flatMap((source) => source.school.rooms ?? []).find((item) => /走读|walk-?in/i.test(item.name));
    if (!room) return [];
    return this.coursePlansArray.controls.map((plan) => ({
      participantKey: plan.controls.participantKey.value || 'primary',
      name: room.name,
      startDate: plan.controls.startDate.value ?? '',
      weeks: Number(plan.controls.weeks.value) || 0,
    }));
  }

  orderLabel(application: StudentApplicationDTO): string {
    const start = application.startDate ? application.startDate.slice(0, 10) : '日期待定';
    return `${application.order?.orderNumber ?? '未编号'} · ${application.schoolName} · ${start}`;
  }

  /** Loads the chosen school's courses and rooms once per school. */
  private loadLibrary(schoolId: string): void {
    if (schoolId === this.librarySchoolId) return;
    this.librarySchoolId = schoolId;
    this.libraryCourses = [];
    this.libraryRooms = [];
    this.courseGroups = [];
    this.contentLibrary = { courses: [], rooms: [] };
    this.baseLibrary = { courses: [], rooms: [] };
    this.roomGroupsByCampus.clear();
    if (!schoolId) return;
    this.libraryLoading = true;
    forkJoin({
      published: this.schoolContent.getPublished<{ courses?: unknown; rooms?: unknown }>(schoolId).pipe(catchError(() => of(null))),
      lessons: this.schoolService.getSchoolLessons({ schoolId }).pipe(catchError(() => of([]))),
      rooms: this.schoolService.getSchoolRooms({ schoolId }).pipe(catchError(() => of([]))),
    }).subscribe(({ published, lessons, rooms }) => {
      if (schoolId !== this.librarySchoolId) return;
      const content = published?.content;
      this.libraryCourses = libraryCourses(content?.courses, lessons ?? []);
      this.libraryRooms = libraryRooms(content?.rooms, rooms ?? []);
      this.contentLibrary = { courses: libraryCourses(content?.courses, []), rooms: libraryRooms(content?.rooms, []) };
      this.baseLibrary = { courses: this.libraryCourses, rooms: this.libraryRooms };
      this.courseGroups = groupItems(this.libraryCourses);
      this.libraryLoading = false;
      this.applyCalculatorLibrary();
    });
    const country = this.orderGroup.controls.country;
    if (!country.value) country.setValue(this.guessCountry(this.schools.find((school) => school.id === schoolId)?.name ?? ''));
  }

  private guessCountry(schoolName: string): string {
    const name = schoolName.toLowerCase();
    if (/爱尔兰|dublin|emerald|atc/.test(name)) return '爱尔兰';
    if (/英国|london|burlington|st giles/.test(name)) return '英国';
    if (/新加坡|singapore|canadian education/.test(name)) return '新加坡';
    return schoolName ? '菲律宾' : '';
  }

  /** The 学生报价 the system price replaced after the consultant's last change, shown as 已自动更新（原来 …）. */
  systemQuoteReplaced: string | null = null;

  /** The system price differs from the 学生报价 (typed by hand or kept from before). */
  get systemQuoteDiffers(): boolean {
    const quote = this.systemQuote;
    const order = this.orderGroup.controls;
    return quote?.total != null && (quote.total !== Number(order.quoteAmount.value ?? NaN) || order.quoteCurrencyCode.value !== quote.currency);
  }

  /** Why the system cannot price the order, one line per student (the group's waiting lines only when nothing else is wrong). */
  get systemQuoteProblems(): string[] {
    const lines = this.systemQuote?.lines.filter((line) => line.error) ?? [];
    const real = lines.filter((line) => line.error !== WAIT_FOR_GROUP);
    const shown = real.length ? real : lines;
    return shown.map((line) => (this.systemQuote!.lines.length > 1 ? `${line.person}：${line.error}` : line.error!));
  }

  /** The school's calculators (compare registry plus order-only template schools), with their prices loaded as on the page. */
  private loadQuoteSource(schoolId: string): void {
    if (schoolId && schoolId === this.quoteRequestSchoolId) return;
    this.quoteRequestSchoolId = schoolId;
    this.quoteSources = [];
    this.systemQuote = null;
    this.quoteKey = '';
    const school = this.schools.find((item) => item.id === schoolId);
    if (!school) {
      this.quoteState = '';
      this.applyCalculatorLibrary();
      return;
    }
    this.quoteState = 'loading';
    this.applyCalculatorLibrary();
    this.compareSources ??= import('./order-quote-schools').then((module) => module.createOrderQuoteSchools());
    this.compareSources.then((sources) => {
      if (this.quoteRequestSchoolId !== schoolId) return;
      const campus = this.applications.find((item) => item.id === this.editingId)?.order?.campus ?? '';
      const matched = matchQuoteSources(sources, school.name, campus);
      if (!matched.length) {
        this.quoteState = 'none';
        return;
      }
      // Each calculator reads the database school it names (database 4-week prices first, then the published revision).
      forkJoin(matched.map((source) => this.loadQuotePrices(source, schoolId))).subscribe(() => {
        if (this.quoteRequestSchoolId !== schoolId) return;
        this.quoteSources = matched;
        this.quoteState = 'ready';
        this.applyCalculatorLibrary();
        this.recomputeQuote(true);
      });
    }).catch(() => {
      if (this.quoteRequestSchoolId === schoolId) this.quoteState = 'none';
    });
  }

  private loadQuotePrices(source: OrderQuoteSource, orderSchoolId: string) {
    const priceSchool = this.schools.find((item) => item.name === source.pricingSchoolName)
      ?? this.schools.find((item) => item.id === orderSchoolId);
    if (!priceSchool || this.quotePricesLoaded.has(source)) return of(true);
    const database = source.applyDatabasePrices
      ? forkJoin({
          lessons: this.schoolService.getSchoolLessons({ schoolId: priceSchool.id, week: 4 }),
          rooms: this.schoolService.getSchoolRooms({ schoolId: priceSchool.id, week: 4 }),
          fees: this.schoolService.getSchoolFees({ schoolId: priceSchool.id }),
        }).pipe(catchError(() => of(null)))
      : of(null);
    return forkJoin({
      revision: this.schoolContent.getPublished<unknown>(priceSchool.id).pipe(catchError(() => of(null))),
      database,
    }).pipe(map(({ revision, database: prices }) => {
      if (!this.quotePricesLoaded.has(source)) {
        if (prices) source.applyDatabasePrices?.(prices.lessons, prices.rooms, prices.fees);
        if (revision?.content) source.applyPublished(revision.content);
        this.quotePricesLoaded.set(source, priceSchool.id);
      }
      return true;
    }));
  }

  /** Campus label of a calculator when the school has several (its tag, e.g. “BECI Sparta”). */
  private campusLabel(source: OrderQuoteSource): string {
    return this.quoteSources.length > 1 ? source.school.tag : '';
  }

  /**
   * A school with a calculator lists exactly the calculator's courses and rooms (the names and prices its website quote uses,
   * user decision 2026-12-02: prices are the same everywhere, no hand-typed names); the published list adds its notes and week
   * rules. A school with several campuses lists each campus's courses as “课程（校区）” in its own group, so the course picks the
   * campus, and each student's rooms are those of that campus. A published course or room no calculator has is listed last.
   */
  private applyCalculatorLibrary(): void {
    if (this.libraryLoading) return;
    const sources = this.quoteRequestSchoolId === this.librarySchoolId && this.quoteState === 'ready' ? this.quoteSources : [];
    if (!sources.length) {
      this.libraryCourses = this.baseLibrary.courses;
      this.libraryRooms = this.baseLibrary.rooms;
      this.courseGroups = groupItems(this.libraryCourses);
      this.roomGroupsByCampus.clear();
      return;
    }
    const courseDetails = new Map(this.contentLibrary.courses.map((course) => [quoteNameKey(course.name), course]));
    const roomDetails = new Map(this.contentLibrary.rooms.map((room) => [quoteNameKey(room.name), room]));
    const usedCourses = new Set<string>();
    const usedRooms = new Set<string>();
    const courses: LibraryCourse[] = [];
    const rooms: LibraryRoom[] = [];
    for (const source of sources) {
      const calculator = source.school;
      const campus = this.campusLabel(source);
      for (const course of calculator.courses) {
        const detail = courseDetails.get(quoteNameKey(course.name));
        usedCourses.add(quoteNameKey(course.name));
        const name = campus ? campusCourseName(course.name, campus) : course.name;
        // A campus heads its group (“BECI Sparta · 课程”), as for published campus lists.
        courses.push(detail
          ? { ...detail, name, ...(campus ? { campus } : {}) }
          : {
              name,
              group: /（([^（）]+)）$/.exec(course.name)?.[1] ?? '课程',
              ...(campus ? { campus } : {}),
              schedule: course.schedule || undefined,
              minimumWeeks: calculator.minimumWeeks(course.id) || undefined,
            });
      }
      for (const room of calculator.rooms) {
        const detail = roomDetails.get(quoteNameKey(room.name));
        usedRooms.add(quoteNameKey(room.name));
        const base = detail ? { ...detail, name: room.name } : { name: room.name, group: room.offCampus ? '校外住宿' : '校内宿舍' };
        rooms.push(campus ? { ...base, campus } : base);
      }
    }
    const extraGroup = '报价器不含（价格请在学校网页算）';
    this.libraryCourses = [...courses, ...this.contentLibrary.courses.filter((course) => !usedCourses.has(quoteNameKey(course.name)))
      .map((course) => ({ ...course, group: extraGroup, campus: undefined }))];
    this.libraryRooms = [...rooms, ...this.contentLibrary.rooms.filter((room) => !usedRooms.has(quoteNameKey(room.name)))
      .map((room) => ({ ...room, group: extraGroup, campus: undefined }))];
    this.courseGroups = groupItems(this.libraryCourses);
    this.roomGroupsByCampus.clear();
  }

  /** A school with a calculator takes only listed courses and rooms (no hand-typed names). */
  get quoteLocked(): boolean {
    return this.quoteState === 'ready';
  }

  /** An existing order's course or room that is no longer listed: shown so the consultant sees it and picks again. */
  legacyPlanName(plan: StudentPlanFormGroup, kind: 'course' | 'accommodation'): string {
    if (!this.quoteLocked) return '';
    const name = plan.controls.name.value?.trim() ?? '';
    const listed = kind === 'course' ? this.libraryCourses.some((course) => course.name === name) : this.libraryRooms.some((room) => room.name === name);
    return name && !listed ? name : '';
  }

  /** The main student's birth date from the profile; on an opened order it does not count as a change. */
  private setProfileBirthDate(birthDate: string): void {
    const atBaseline = this.quoteBaselineKey !== null && this.quoteBaselineKey === this.quoteInputsKey();
    this.profileBirthDate = birthDate;
    if (atBaseline) this.quoteBaselineKey = this.quoteInputsKey();
    this.recomputeQuote(true);
  }

  /** The current form becomes the starting point: later changes to school, students, course, room, dates or weeks fill 学生报价. */
  private markQuoteBaseline(): void {
    this.systemQuoteReplaced = null;
    this.quoteBaselineKey = this.quoteInputsKey();
    this.recomputeQuote(true);
  }

  /**
   * Who is priced, from the order itself (user decision 2026-12-02: nothing extra to fill in): 未成年 from the birth date at
   * arrival (student profile or 同行人), otherwise from the 同行人's 关系 (孩子, or a 家长 of the main student).
   */
  private quotePeople(): OrderQuotePerson[] {
    const startOf = (key: string) => this.coursePlansArray.controls.find((plan) => (plan.controls.participantKey.value || 'primary') === key)
      ?.controls.startDate.value ?? '';
    const members = this.membersArray.controls.map((member) => member.controls);
    const parentWords = /家长|父|母|爸|妈|监护|爷|奶|姥|外公|外婆/;
    const childWords = /孩子|子女|儿子|女儿|小孩|宝宝|女孩|男孩|儿童/;
    // A 同行人 with no course or room row in this order (for example a parent listed only as a contact) is not priced.
    const hasPlan = (key: string) => [...this.coursePlansArray.controls, ...this.accommodationPlansArray.controls]
      .some((plan) => (plan.controls.participantKey.value || 'primary') === key && !!plan.controls.name.value?.trim());
    return this.participantOptions.filter((person) => person.key === 'primary' || hasPlan(person.key)).map((person) => {
      const member = members.find((item) => item.key.value === person.key);
      const birthDate = (member ? member.birthDate.value : this.profileBirthDate) || '';
      const relationship = member?.relationship.value ?? '';
      const minor = birthDate
        ? isMinorAt(birthDate, startOf(person.key))
        : member ? childWords.test(relationship) && !parentWords.test(relationship) : members.some((item) => parentWords.test(item.relationship.value));
      return { key: person.key, name: person.name, minor, birthDate: birthDate || undefined };
    });
  }

  private ageGuessNote(people: OrderQuotePerson[]): string {
    const guessed = people.filter((person) => person.minor && !person.birthDate);
    if (!guessed.length) return '';
    const names = guessed.map((person) => person.name).join('、');
    const where = guessed.some((person) => person.key === 'primary') ? '学生档案' : '同行人一栏';
    return `${names}没填出生日期，系统按家庭成员关系当作未成年算；不对的话请在${where}填出生日期。`;
  }

  private quoteInputsKey(): string {
    const value = this.applicationForm.getRawValue();
    const plans = (list: StudentPlanFormValue[] | undefined) =>
      (list ?? []).map((plan) => [plan.participantKey, plan.name, plan.startDate, plan.weeks]);
    return JSON.stringify([
      value.schoolId, value.enrollmentDate, !!value.order?.previousApplicationId, this.profileBirthDate,
      (value.members ?? []).map((member) => [member.key, member.relationship, member.birthDate]),
      this.participantOptions.map((person) => person.key),
      plans(value.coursePlans as StudentPlanFormValue[]), plans(value.accommodationPlans as StudentPlanFormValue[]),
      !!value.order?.noAccommodation,
    ]);
  }

  private recomputeQuote(force = false): void {
    const key = this.quoteInputsKey();
    if (!force && key === this.quoteKey) return;
    this.quoteKey = key;
    const sources = this.quoteState === 'ready' ? this.quoteSources : [];
    if (!sources.length) {
      this.systemQuote = null;
      return;
    }
    const usd = this.rates?.cnyPer['USD'];
    const php = this.rates?.cnyPer['PHP'];
    if (usd && php) sources.forEach((source) => source.school.useRates?.({ usdToCny: usd, phpPerCny: 1 / php, date: this.rates!.date, live: true }));
    const plans = (list: StudentPlanFormGroup[]) => list.map((plan) => ({
      participantKey: plan.controls.participantKey.value || 'primary',
      name: plan.controls.name.value ?? '',
      startDate: plan.controls.startDate.value ?? '',
      weeks: Number(plan.controls.weeks.value) || 0,
    }));
    const people = this.quotePeople();
    this.quoteAgeGuess = this.ageGuessNote(people);
    const rooms = this.walkIn ? this.walkInRooms(sources) : plans(this.accommodationPlansArray.controls);
    this.systemQuote = orderQuoteCampuses(
      sources.map((source) => ({ label: this.campusLabel(source), school: source.school })),
      people, plans(this.coursePlansArray.controls), rooms, {
        registrationDate: this.applicationForm.controls.enrollmentDate.value || this.todayInput(),
        // 续费关联上一单: a returning student (no registration fee unless the school's own rule says otherwise).
        returning: !!this.orderGroup.controls.previousApplicationId.value,
      });
    if (this.walkIn && !rooms.length) {
      const noWalkIn = '走读：这所学校的报价器没有走读价，请按学校的走读价手填学生报价。';
      this.systemQuote = { ...this.systemQuote, lines: this.systemQuote.lines.map((line) => line.error?.startsWith('还没选住宿') ? { ...line, error: noWalkIn } : line) };
    }
    // 学生报价 follows the system price after every change the consultant makes to school, students, course, room, dates or
    // weeks, a price typed by hand included (user request 2026-12-03: no button to press again and again). Opening an order is
    // not a change, so a saved price stays until the plan changes; the card then says 已自动更新（原来 …）.
    if (this.quoteBaselineKey === null || key === this.quoteBaselineKey) return;
    if (this.systemQuote.total == null) return;
    this.quoteBaselineKey = key;
    const order = this.orderGroup.controls;
    const current = order.quoteAmount.value;
    const empty = current == null || `${current}` === '';
    const same = !empty && Number(current) === this.systemQuote.total && order.quoteCurrencyCode.value === this.systemQuote.currency;
    order.systemQuoteAmount.setValue(this.systemQuote.total);
    if (same) return;
    this.systemQuoteReplaced = empty ? null
      : `${Number(current).toLocaleString('zh-CN', { maximumFractionDigits: 2 })} ${this.currencyName(order.quoteCurrencyCode.value || 'USD')}`;
    order.quoteCurrencyCode.setValue(this.systemQuote.currency);
    order.quoteAmount.setValue(this.systemQuote.total);
  }

  /** Fills the quote's yuan amount at today's live rate (user decision 2026-11-30: accounting also uses live rates). */
  /** The quote amount and currency an opened order had; its 折合人民币 is left as saved until one of them changes (2026-12-03). */
  private loadedQuoteKey: string | null = null;

  private fillQuoteCny(): void {
    const order = this.orderGroup.controls;
    const amount = Number(order.quoteAmount.value);
    const currency = order.quoteCurrencyCode.value || 'USD';
    if (order.quoteAmount.value == null || !Number.isFinite(amount)) return;
    // Opening an order never fills or changes its yuan by itself: finance leaves a 美元 quote's yuan empty until the balance day,
    // and a silent fill made the server ask for a 修改原因 when only a note was edited.
    if (this.editingId && this.loadedQuoteKey === `${amount}|${currency}`) return;
    if (currency === 'CNY') {
      order.quoteCnyAmount.setValue(amount);
      order.quoteRateDate.setValue('');
      return;
    }
    const rate = this.rates?.cnyPer[currency];
    if (!rate) return;
    order.quoteCnyAmount.setValue(Math.round(amount * rate));
    order.quoteRateDate.setValue(this.rates!.date);
  }

  private orderPayload(): StudentOrderFieldsDTO {
    const order = this.orderGroup.getRawValue();
    const hasQuote = order.quoteAmount != null && `${order.quoteAmount}` !== '';
    const hasFee = order.referralFee != null && `${order.referralFee}` !== '';
    return {
      studentProfileId: order.studentProfileId || undefined,
      country: order.country || undefined,
      previousApplicationId: order.previousApplicationId || undefined,
      orderKind: order.previousApplicationId ? order.orderKind || undefined : undefined,
      quoteAmount: hasQuote ? Number(order.quoteAmount) : undefined,
      quoteCurrencyCode: hasQuote ? order.quoteCurrencyCode || 'USD' : undefined,
      quoteCnyAmount: hasQuote && order.quoteCnyAmount != null && `${order.quoteCnyAmount}` !== '' ? Number(order.quoteCnyAmount) : undefined,
      quoteRateDate: hasQuote ? order.quoteRateDate || undefined : undefined,
      referrerProfileId: order.referrerProfileId || undefined,
      referrerName: order.referrerProfileId ? undefined : order.referrerName?.trim() || undefined,
      referralFee: hasFee ? Number(order.referralFee) : undefined,
      referralFeePaid: order.referralAgentId ? this.savedReferralFeePaid : hasFee && !!order.referralFeePaid,
      cancelReason: this.isCancelling ? order.cancelReason?.trim() || undefined : undefined,
      holdUntil: this.isHolding ? order.holdUntil || undefined : undefined,
      schoolPending: !!order.schoolPending,
      systemQuoteAmount: order.systemQuoteAmount ?? undefined,
      quoteDifferenceReason: this.quoteDiffers ? order.quoteDifferenceReason?.trim() || undefined : undefined,
      referralAgentId: order.referralAgentId || undefined,
      noReferrer: this.referralSource === 'none',
      noAccommodation: !!order.noAccommodation,
      stayAddress: order.noAccommodation ? order.stayAddress?.trim() || undefined : undefined,
    };
  }

  /** The locked agency's name: from the agency list, else the order's saved 推荐人. */
  settledAgentName(agentId: string): string {
    return this.referralAgents.find((agent) => agent.id === agentId)?.name ?? this.savedReferrerName;
  }

  /** 代理 referrers for the 推荐人 block (user decision 2026-12-02). */
  referralAgents: ReferralAgentDTO[] = [];

  /** The 学生报价 differs from the system quote this order was created from: a reason is required (user decision 2026-12-02). */
  get quoteDiffers(): boolean {
    const order = this.orderGroup.getRawValue();
    return order.systemQuoteAmount != null && order.quoteAmount != null && `${order.quoteAmount}` !== '' &&
      Math.abs(Number(order.quoteAmount) - Number(order.systemQuoteAmount)) >= 0.5;
  }

  /** 定金已交，学校和日期待定: the order is kept as 保留 and course, room and dates may stay empty. */
  onSchoolPendingChange(pending: boolean): void {
    if (pending) this.applicationForm.controls.status.setValue('保留');
  }

  /** A quote opened from a school page (quote to order): a new order prefilled with it. */
  private openFromQuote(): void {
    const draft = takeQuoteOrderDraft();
    if (!draft) return;
    const school = this.schools.find((item) => item.name === draft.schoolName);
    this.openCreate();
    this.quoteBaselineKey = null;
    const form = this.applicationForm.controls;
    if (school) form.schoolId.setValue(school.id);
    const course = this.coursePlansArray.at(0);
    course.patchValue({ name: draft.course, startDate: draft.startDate, weeks: draft.weeks });
    this.syncPlanEnd(course);
    const room = this.accommodationPlansArray.at(0);
    room.patchValue({ name: draft.room, startDate: draft.startDate, weeks: draft.weeks });
    this.syncPlanEnd(room);
    if (draft.people > 1) form.enrollmentType.setValue('多人同行');
    this.orderGroup.patchValue({
      quoteAmount: draft.quoteAmount,
      quoteCurrencyCode: draft.quoteCurrencyCode,
      quoteCnyAmount: draft.quoteCnyAmount ?? null,
      quoteRateDate: draft.quoteRateDate ?? '',
      systemQuoteAmount: draft.quoteAmount,
    });
    form.internalNotes.setValue(`来自${draft.source}：${draft.course}；${draft.room}；${draft.weeks} 周；${draft.startDate} 入学。`);
    this.applicationForm.markAsDirty();
    this.markQuoteBaseline();
    this.notify(school ? '已带入网页报价，请选择学生档案后保存' : `已带入网页报价，但没有找到学校“${draft.schoolName}”，请手动选择`);
  }

  readonly documentForm = this.fb.group({
    documentType: ['学生报价单', Validators.required],
    displayName: [''],
    isVisibleToStudent: [false],
  });

  readonly paymentForm = this.fb.group({
    payerName: ['', Validators.required],
    paymentType: ['定金', Validators.required],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    currencyCode: ['CNY', Validators.required],
    paidAt: [this.todayInput(), Validators.required],
    /** The time the student paid (user decision 2026-12-03); opens at the current minute, so it is never empty. */
    paidTime: [nowParts().time, Validators.required],
    paymentMethod: ['微信支付', Validators.required],
    receivingAccount: [''],
    referenceNumber: [''],
    note: [''],
    /** 学生直付学校 (user decision 2026-12-03): the student paid the school itself, so no company account received it. */
    paidToSchool: [false],
    /** Of that, the school's own price (中介金额); the rest is our 在校佣金, recorded at the school by itself. */
    schoolNetAmount: [null as number | null, Validators.min(0)],
  });

  /** 学生直付学校 ticked: the 中介金额 starts from the school's bill when it fits this payment (user request 2026-12-03: 不重复填). */
  fillSchoolNet(): void {
    const form = this.paymentForm.controls;
    if (!form.paidToSchool.value || (form.schoolNetAmount.value != null && `${form.schoolNetAmount.value}` !== '')) return;
    const bill = this.schoolBillFor(form.currencyCode.value, Number(form.amount.value));
    if (bill != null) form.schoolNetAmount.setValue(bill);
  }

  /** The order's school bill, when it is in this currency and not more than the student paid the school. */
  private schoolBillFor(currency: string | null | undefined, amount: number): number | null {
    const order = this.selectedApplication?.order;
    if (order?.schoolBillAmount == null || !currency || order.schoolBillCurrency?.toUpperCase() !== currency.toUpperCase()) return null;
    return order.schoolBillAmount <= amount ? order.schoolBillAmount : null;
  }

  /** The form's live line: student paid − school's price = our 在校佣金, and where it goes. */
  get schoolNetPreview(): string | null {
    const form = this.paymentForm.controls;
    const raw = form.schoolNetAmount.value;
    const amount = Number(form.amount.value);
    if (!form.paidToSchool.value || raw == null || `${raw}` === '' || !(amount > 0)) return null;
    const net = Number(raw);
    const currency = form.currencyCode.value || 'CNY';
    if (net > amount) return '应付学校的金额不能大于学生付给学校的钱';
    return `在校佣金 = ${studentMoney(amount, currency)} − ${studentMoney(net, currency)} = ${studentMoney(amount - net, currency)}。`
      + `老板确认后自动记到「${this.selectedApplication?.schoolName || '学校'}」的在校佣金，并记一笔付学校款 ${studentMoney(net, currency)}，不用再另外登记。`;
  }

  /** A direct payment's split, on its row and in the confirm dialog. */
  directSplit(payment: StudentPaymentDTO): string {
    const school = this.selectedApplication?.schoolName || '学校';
    if (payment.schoolNetAmount == null) return '还没填应付学校的中介金额';
    const currency = payment.currencyCode;
    return `应付学校 ${studentMoney(payment.schoolNetAmount, currency)} · 在校佣金 ${studentMoney(payment.amount - payment.schoolNetAmount, currency)}`
      + (payment.reviewStatus === 'Confirmed' ? `（已记到「${school}」）` : '（确认后自动记到学校名下）');
  }

  /** 填中介金额 / 改中介金额 on a 学生直付学校 row, also after it was confirmed. */
  async editSchoolNet(payment: StudentPaymentDTO): Promise<void> {
    if (!this.selectedApplication || this.paymentBusyId) return;
    const currency = payment.currencyCode.toUpperCase();
    const school = this.selectedApplication.schoolName || '学校';
    const start = payment.schoolNetAmount ?? this.schoolBillFor(currency, payment.amount);
    const typed = await this.ask.prompt({
      title: `学生直付学校 ${studentMoney(payment.amount, currency)}，其中应付学校多少？`,
      message: `填学校给我们的价格（中介金额）。差价就是在校佣金，${payment.reviewStatus === 'Confirmed' ? '保存后' : '老板确认到账后'}自动记到「${school}」名下，付学校款也自动记好。`,
      input: { label: `应付学校（${this.currencyName(currency)}）`, value: start == null ? '' : `${start}`, multiline: false },
      okText: '保存',
    });
    if (typed == null || !this.selectedApplication) return;
    const net = Number(typed.replace(/[,，\s]/g, ''));
    if (typed.trim() === '' || !Number.isFinite(net) || net < 0 || net > payment.amount) {
      this.notify(`请填 0 到 ${studentMoney(payment.amount, currency)} 之间的金额`);
      return;
    }
    this.paymentBusyId = payment.id;
    this.applicationService.setSchoolNet(this.selectedApplication.id, payment.id, net).subscribe({
      next: (saved) => {
        this.paymentBusyId = null;
        this.replaceApplication(saved);
        this.notify(`在校佣金 ${studentMoney(payment.amount - net, currency)}${payment.reviewStatus === 'Confirmed' ? `，已记到「${school}」` : '，确认后自动记到学校名下'}`);
      },
      error: (error) => {
        this.paymentBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  /** One transfer that also paid other students' fees (2026-12-03): the other orders and their parts; this order's part is the form. */
  sharedOpen = false;
  sharedParts: { studentApplicationId: string; paymentType: string; amount: number | null }[] = [];

  /** Orders the shared transfer may also pay: every other order this employee can see. */
  get sharedOrderOptions(): StudentApplicationDTO[] {
    return this.applications.filter((application) => application.id !== this.selectedApplication?.id);
  }

  get sharedTotal(): number {
    const own = Number(this.paymentForm.controls.amount.value) || 0;
    return Math.round((own + this.sharedParts.reduce((sum, part) => sum + (Number(part.amount) || 0), 0)) * 100) / 100;
  }

  addSharedPart(): void {
    this.sharedOpen = true;
    this.sharedParts.push({ studentApplicationId: '', paymentType: this.paymentForm.controls.paymentType.value || '定金', amount: null });
  }

  removeSharedPart(index: number): void {
    this.sharedParts.splice(index, 1);
    if (!this.sharedParts.length) this.sharedOpen = false;
  }

  hasDirectPayments(application: StudentApplicationDTO): boolean {
    return application.payments.some((payment) => payment.paidToSchool && payment.reviewStatus !== 'Returned');
  }

  trackApplicationById(_: number, application: StudentApplicationDTO): string {
    return application.id;
  }

  constructor(
    private schoolService: SchoolService,
    private applicationService: StudentApplicationService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar,
    private staffPermissions: StaffPermissionService,
    private receivingAccounts: ReceivingAccountService,
    private studentServiceApi: StudentServiceService,
  ) {}

  private readonly ask = inject(AdminAskService);
  /** Opened from 我的待办 (?from=home): closing the editor or the window goes back there (user request 2026-12-03). */
  returnHome = false;

  /** Standard receiving accounts in use; once 管理 sets any up, payments must pick one (user decision 2026-11-30). */
  receivingAccountNames: string[] = [];
  /** The active accounts, plus the old name an edited payment already has, so it is not silently cleared. */
  get receivingAccountOptions(): string[] {
    const current = this.paymentForm.controls.receivingAccount.value?.trim();
    return current && !this.receivingAccountNames.includes(current) ? [current, ...this.receivingAccountNames] : this.receivingAccountNames;
  }

  /** Employee accounts for the 负责顾问 / 助理顾问 pickers (user decision 2026-11-30). */
  employees: EmployeeDirectoryEntryDTO[] = [];
  get leadEmployees(): EmployeeDirectoryEntryDTO[] {
    return this.employees.filter((employee) => employee.active && employee.employeeType !== 'Assistant');
  }
  get assistantEmployees(): EmployeeDirectoryEntryDTO[] {
    return this.employees.filter((employee) => employee.active && employee.employeeType === 'Assistant');
  }
  /** Loaded history per record id (user decision 2026-11-30). */
  changeLogs: Record<string, ChangeLogEntryDTO[] | 'loading' | 'error'> = {};
  changeLogOf(id: string): ChangeLogEntryDTO[] {
    const value = this.changeLogs[id];
    return Array.isArray(value) ? value : [];
  }
  toggleChangeLog(application: StudentApplicationDTO, event: Event): void {
    if (!(event.target as HTMLDetailsElement).open) return;
    this.changeLogs[application.id] = 'loading';
    this.applicationService.getChangeLog(application.id).subscribe({
      next: (entries) => (this.changeLogs[application.id] = entries),
      error: () => (this.changeLogs[application.id] = 'error'),
    });
  }

  employeeLabel(employee: EmployeeDirectoryEntryDTO): string {
    return `${employee.name || '未填写姓名'}（${EMPLOYEE_TYPE_LABELS[employee.employeeType]}）`;
  }
  employeeName(userId?: string): string {
    if (!userId) return '';
    const employee = this.employees.find((item) => item.userId === userId);
    if (!employee) return '未知员工';
    return employee.active ? employee.name : `${employee.name}（已停用）`;
  }

  get membersArray() {
    return this.applicationForm.controls.members;
  }

  get coursePlansArray() {
    return this.applicationForm.controls.coursePlans;
  }

  get accommodationPlansArray() {
    return this.applicationForm.controls.accommodationPlans;
  }

  get feeItemsArray() {
    return this.applicationForm.controls.feeItems;
  }

  get requestedDocumentsArray() {
    return this.applicationForm.controls.requestedDocuments;
  }

  addFee(fee?: StudentFeeItemDTO): void {
    this.feeItemsArray.push(this.fb.nonNullable.group({
      key: [fee?.key ?? this.newKey('fee'), Validators.required],
      name: fee?.name ?? '',
      amount: [fee?.amount ?? (null as number | null), Validators.min(0.01)],
      currencyCode: fee?.currencyCode ?? 'CNY',
      dueDate: this.dateInput(fee?.dueDate),
      note: fee?.note ?? '',
    }));
  }

  removeFee(index: number): void {
    this.feeItemsArray.removeAt(index);
  }

  // ---------- 应付费用 from the quote: 定金 + 尾款 (user decision 2026-12-01) ----------

  /** A quote file picked in the editor; uploaded as 学生报价单 once the order is saved. */
  pendingQuoteFile: File | null = null;
  /** The 学生报价单 files already on the order being edited. */
  editingQuoteFiles: string[] = [];

  get quoteTotal(): number | null {
    const value = this.orderGroup.controls.quoteAmount.value;
    const amount = Number(value);
    return value == null || `${value}` === '' || !Number.isFinite(amount) || amount <= 0 ? null : amount;
  }

  get balanceAmount(): number | null {
    const total = this.quoteTotal;
    if (total == null) return null;
    return this.unchangedBalance ?? Math.round((total - this.depositInQuoteCurrency) * 100) / 100;
  }

  /** The 尾款 as loaded, kept while the quote, deposit and rate are unchanged (opening and saving never changes fees, 2026-12-03). */
  private loadedFeePlan: { signature: string; yuan: number; balance: number; name: string } | null = null;

  /** Quote, deposit and currencies; the 折合人民币 is compared apart because the editor fills an empty one by itself. */
  private feePlanSignature(): string {
    const plan = this.applicationForm.controls.feePlan.controls;
    return JSON.stringify([this.quoteTotal, Number(plan.deposit.value) || 0, plan.depositCurrency.value, this.orderGroup.controls.quoteCurrencyCode.value || 'USD']);
  }

  /** The loaded 尾款 when nothing that decides it has changed. */
  private get unchangedBalance(): number | null {
    const loaded = this.loadedFeePlan;
    if (!loaded || loaded.signature !== this.feePlanSignature()) return null;
    const yuan = Number(this.orderGroup.controls.quoteCnyAmount.value) || 0;
    return loaded.yuan === 0 || loaded.yuan === yuan || !this.depositInYuan ? loaded.balance : null;
  }

  /** A 人民币 deposit on a foreign-currency quote (2026-12-03: the standard 2,000 元 定金 on a 美元 quote). */
  get depositInYuan(): boolean {
    const quoteCurrency = this.orderGroup.controls.quoteCurrencyCode.value || 'USD';
    return quoteCurrency !== 'CNY' && this.applicationForm.controls.feePlan.controls.depositCurrency.value === 'CNY';
  }

  /** Yuan per unit of the quote's currency: the order's own 折合人民币, else today's rate. */
  get quoteYuanRate(): number | null {
    const amount = this.quoteTotal;
    const yuan = Number(this.orderGroup.controls.quoteCnyAmount.value);
    if (amount && yuan > 0) return yuan / amount;
    const quoteCurrency = this.orderGroup.controls.quoteCurrencyCode.value || 'USD';
    return this.rates?.cnyPer[quoteCurrency] ?? null;
  }

  /** The deposit expressed in the quote's currency, for 尾款 = 报价 − 定金. */
  get depositInQuoteCurrency(): number {
    const deposit = Number(this.applicationForm.controls.feePlan.controls.deposit.value) || 0;
    if (!this.depositInYuan) return deposit;
    const rate = this.quoteYuanRate;
    return rate ? Math.round((deposit / rate) * 100) / 100 : 0;
  }

  /** The Friday of the balance-reminder week (CIA and overseas 4 weeks, other Philippine schools 3 weeks before the course Monday). */
  get defaultBalanceDue(): string {
    const start = this.coursePlansArray.controls.map((plan) => plan.controls.startDate.value).filter(Boolean).sort()[0];
    if (!start) return '';
    const schoolName = this.schools.find((school) => school.id === this.applicationForm.controls.schoolId.value)?.name;
    return formatDay(reminderWeek(parseDay(start), schoolName).friday);
  }

  /** Itemised fees in the quote's currency would be counted twice next to the 定金/尾款 split. */
  get itemisedFeesInQuoteCurrency(): boolean {
    const currency = this.orderGroup.controls.quoteCurrencyCode.value || 'USD';
    return this.feeItemsArray.controls.some((fee) => fee.controls.currencyCode.value === currency && (fee.controls.amount.value ?? 0) > 0);
  }

  get depositTooLarge(): boolean {
    const total = this.quoteTotal;
    return total != null && this.depositInQuoteCurrency > total;
  }

  onQuoteFilesPicked(files: File[]): void {
    const file = files[0];
    if (!file) return;
    this.pendingQuoteFile = file;
    this.applicationForm.markAsDirty();
  }

  /** Type or size errors from the file button, drag-and-drop or paste (FileDropDirective). */
  onUploadRejected(message: string): void {
    this.notify(message);
  }

  /** Loading an order: 定金 / 尾款 / 全款 in the quote's currency fill the split, every other fee item stays in the list. */
  private loadFeePlan(application: StudentApplicationDTO): void {
    const currency = application.order?.quoteCurrencyCode || 'USD';
    const fees = application.feeItems ?? [];
    const planned = (name: string) => application.order?.quoteAmount != null
      ? fees.find((fee) => fee.name === name && fee.currencyCode === currency)
      : undefined;
    // A 人民币 定金 next to a foreign-currency quote is the deposit too; without this, saving rewrote 尾款 as a full 全款 (2026-12-03).
    const yuanDeposit = currency !== 'CNY' && application.order?.quoteAmount != null
      ? fees.find((fee) => fee.name === '定金' && fee.currencyCode === 'CNY')
      : undefined;
    const deposit = planned('定金') ?? yuanDeposit;
    const balance = planned('尾款') ?? planned('全款');
    this.applicationForm.controls.feePlan.reset({
      depositKey: deposit?.key ?? '',
      deposit: deposit?.amount ?? null,
      depositCurrency: deposit && deposit === yuanDeposit ? 'CNY' : '',
      depositDue: this.dateInput(deposit?.dueDate),
      balanceKey: balance?.key ?? '',
      balanceDue: this.dateInput(balance?.dueDate),
    });
    fees.filter((fee) => fee !== deposit && fee !== balance).forEach((fee) => this.addFee(fee));
    this.loadedFeePlan = balance
      ? { signature: this.feePlanSignature(), yuan: Number(this.orderGroup.controls.quoteCnyAmount.value) || 0, balance: balance.amount, name: balance.name }
      : null;
    this.editingQuoteFiles = application.documents
      .filter((document) => ['学生报价单', '报价单'].includes(document.documentType))
      .map((document) => document.displayName || document.originalFileName);
  }

  /** Saving: the quote total becomes 定金 + 尾款 (or one 全款) in the quote's currency, unless itemised fees already cover it. */
  private feePlanItems(): StudentFeeItemDTO[] {
    const total = this.quoteTotal;
    if (total == null || this.itemisedFeesInQuoteCurrency) return [];
    const plan = this.applicationForm.controls.feePlan.getRawValue();
    const currencyCode = this.orderGroup.controls.quoteCurrencyCode.value || 'USD';
    const deposit = Number(plan.deposit) || 0;
    const depositCurrency = this.depositInYuan ? 'CNY' : currencyCode;
    const depositInQuote = this.depositInQuoteCurrency;
    // An existing 尾款 keeps its own (possibly empty) due date, so opening and saving an order never changes its fees by itself.
    const balanceDue = plan.balanceDue || (plan.balanceKey ? '' : this.defaultBalanceDue) || undefined;
    if (deposit <= 0) {
      return [{ key: plan.balanceKey || this.newKey('fee'), name: '全款', amount: total, currencyCode, dueDate: balanceDue }];
    }
    const items: StudentFeeItemDTO[] = [
      { key: plan.depositKey || this.newKey('fee'), name: '定金', amount: depositCurrency === currencyCode ? Math.min(deposit, total) : deposit, currencyCode: depositCurrency, dueDate: plan.depositDue || undefined },
    ];
    const rest = this.unchangedBalance ?? Math.round((total - depositInQuote) * 100) / 100;
    if (rest > 0) items.push({ key: plan.balanceKey || this.newKey('fee'), name: '尾款', amount: rest, currencyCode, dueDate: balanceDue });
    return items;
  }

  /** After saving: upload the picked quote file to the order as 学生报价单 (it reaches the student when the order is published). */
  private uploadPendingQuote(applicationId: string): void {
    const file = this.pendingQuoteFile;
    this.pendingQuoteFile = null;
    if (!file) return;
    this.applicationService.uploadDocument(applicationId, file, '学生报价单', file.name, true).subscribe({
      next: () => {
        this.notify('报价单已上传到这张订单（学生报价单）。');
        this.loadApplications();
      },
      error: (error) => this.notify(`订单已保存，但报价单没有上传成功：${this.errorMessage(error)}`),
    });
  }

  addRequest(request?: StudentRequestedDocumentDTO): void {
    const used = new Set(this.requestedDocumentsArray.controls.map((control) => control.controls.documentType.value));
    const nextType = this.submissionTypes.find((type) => !used.has(type)) ?? '其他';
    this.requestedDocumentsArray.push(this.fb.nonNullable.group({
      key: [request?.key ?? this.newKey('request'), Validators.required],
      documentType: request?.documentType ?? nextType,
      note: request?.note ?? '',
    }));
  }

  removeRequest(index: number): void {
    this.requestedDocumentsArray.removeAt(index);
  }

  get participantOptions(): Array<{ key: string; name: string }> {
    const primaryName = this.applicationForm.controls.firstName.value?.trim() || '学生本人';
    return [
      { key: 'primary', name: primaryName },
      ...this.membersArray.controls.map((control, index) => ({
        key: control.controls.key.value || `member-${index + 1}`,
        name: control.controls.name.value?.trim() || `同行人 ${index + 2}`,
      })),
    ];
  }

  // The getter returns new objects on every check; tracking by key stops mat-select from rebuilding its options in a loop.
  readonly trackParticipant = (_: number, person: { key: string }) => person.key;

  addMember(member?: StudentApplicationMemberDTO): void {
    this.membersArray.push(this.fb.nonNullable.group({
      key: [member?.key ?? this.newKey('member'), Validators.required],
      name: [member?.name ?? '', Validators.required],
      relationship: member?.relationship ?? '',
      phoneNumber: member?.phoneNumber ?? '',
      email: [member?.email ?? '', Validators.email],
      birthDate: member?.birthDate?.slice(0, 10) ?? '',
    }));
    if (this.applicationForm.controls.enrollmentType.value === '单人报名') {
      this.applicationForm.controls.enrollmentType.setValue('亲子家庭');
    }
  }

  removeMember(index: number): void {
    const removedKey = this.membersArray.at(index).controls.key.value;
    this.membersArray.removeAt(index);
    [...this.coursePlansArray.controls, ...this.accommodationPlansArray.controls].forEach((plan) => {
      if (plan.controls.participantKey.value === removedKey) plan.controls.participantKey.setValue('primary');
    });
    if (this.membersArray.length === 0) this.applicationForm.controls.enrollmentType.setValue('单人报名');
  }

  addPlan(kind: 'course' | 'accommodation', plan?: StudentApplicationPlanDTO): void {
    const group = this.fb.nonNullable.group({
      key: [plan?.key ?? this.newKey(kind), Validators.required],
      participantKey: [plan?.participantKey ?? 'primary', Validators.required],
      name: plan?.name ?? '',
      startDate: this.dateInput(plan?.startDate),
      weeks: [plan?.weeks ?? 4, [Validators.min(1), Validators.max(104)]],
      endDate: this.dateInput(plan?.endDate),
    });
    if (kind === 'accommodation' && !plan) {
      // A new room starts with the dates of that person's first course: arrive on the course's Sunday, leave the last Saturday.
      const course = this.firstCourseOf(group.controls.participantKey.value);
      if (course?.controls.startDate.value) {
        group.patchValue({ startDate: course.controls.startDate.value, weeks: Number(course.controls.weeks.value) || 4 });
      }
    }
    (kind === 'course' ? this.coursePlansArray : this.accommodationPlansArray).push(group);
    this.syncPlanEnd(group);
    if (kind === 'course') {
      this.courseDates.set(group.controls.key.value, { start: group.controls.startDate.value, weeks: Number(group.controls.weeks.value) });
    }
  }

  // ---------- course and room choices (order-plan-library.ts) ----------

  /** The value the course or room select shows: the listed name, 其他 for a typed name, or nothing yet. */
  planChoice(plan: StudentPlanFormGroup, kind: 'course' | 'accommodation'): string {
    const name = plan.controls.name.value?.trim() ?? '';
    if (this.quoteLocked) return name;
    if (this.customPlanKeys.has(plan.controls.key.value)) return this.customChoice;
    const listed = kind === 'course' ? this.libraryCourses.some((course) => course.name === name) : this.libraryRooms.some((room) => room.name === name);
    return listed ? name : name ? this.customChoice : '';
  }

  pickPlan(plan: StudentPlanFormGroup, kind: 'course' | 'accommodation', value: string): void {
    const key = plan.controls.key.value;
    if (value === this.customChoice) {
      this.customPlanKeys.add(key);
      const listed = kind === 'course' ? this.courseOf(plan) : this.libraryRooms.find((room) => room.name === plan.controls.name.value);
      if (listed) plan.controls.name.setValue('');
    } else {
      this.customPlanKeys.delete(key);
      plan.controls.name.setValue(value);
      const course = kind === 'course' ? this.courseOf(plan) : undefined;
      if (course) {
        const weeks = weeksForCourse(course, Number(plan.controls.weeks.value) || 4);
        if (weeks !== Number(plan.controls.weeks.value)) plan.controls.weeks.setValue(weeks);
      }
    }
    plan.markAsDirty();
    if (kind === 'course') this.onCourseDates(plan); else this.syncPlanEnd(plan);
  }

  courseOf(plan: StudentPlanFormGroup): LibraryCourse | undefined {
    const name = plan.controls.name.value?.trim();
    return name ? this.libraryCourses.find((course) => course.name === name) : undefined;
  }

  /** Rooms of the campus of that person's first course, grouped by 校内 / 校外; cached per campus for the select. */
  roomGroupsFor(plan: StudentPlanFormGroup): LibraryGroup<LibraryRoom>[] {
    const course = this.firstCourseOf(plan.controls.participantKey.value);
    const campus = (course && this.courseOf(course)?.campus) ?? '';
    let groups = this.roomGroupsByCampus.get(campus);
    if (!groups) {
      groups = groupItems(roomsForCampus(this.libraryRooms, campus || undefined));
      this.roomGroupsByCampus.set(campus, groups);
    }
    return groups;
  }

  roomNote(plan: StudentPlanFormGroup): string {
    return this.libraryRooms.find((room) => room.name === plan.controls.name.value)?.note ?? '';
  }

  weeksHint(plan: StudentPlanFormGroup): string {
    const course = this.courseOf(plan);
    return weeksWarning(course, Number(plan.controls.weeks.value)) || weekRuleText(course);
  }

  weeksInvalid(plan: StudentPlanFormGroup): boolean {
    return !!weeksWarning(this.courseOf(plan), Number(plan.controls.weeks.value));
  }

  startHint(plan: StudentPlanFormGroup, kind: 'course' | 'accommodation'): string {
    const start = plan.controls.startDate.value;
    if (!start) return kind === 'course' ? '一般周日到校' : '一般和课程同一天入住';
    return isSunday(start) ? shortChineseDate(start) : `${shortChineseDate(start)} · 一般周日到校`;
  }

  startNotSunday(plan: StudentPlanFormGroup): boolean {
    const start = plan.controls.startDate.value;
    return !!start && !isSunday(start);
  }

  /** A course's start or weeks changed: update its end, and rooms of the same person that still follow this course. */
  onCourseDates(plan: StudentPlanFormGroup): void {
    const key = plan.controls.key.value;
    const before = this.courseDates.get(key) ?? { start: '', weeks: 4 };
    this.syncPlanEnd(plan);
    const now = { start: plan.controls.startDate.value, weeks: Number(plan.controls.weeks.value) };
    const person = plan.controls.participantKey.value;
    if (this.firstCourseOf(person) === plan) {
      for (const room of this.accommodationPlansArray.controls.filter((item) => item.controls.participantKey.value === person)) {
        const controls = room.controls;
        let changed = false;
        if (!controls.startDate.value || controls.startDate.value === before.start) {
          controls.startDate.setValue(now.start);
          changed = true;
        }
        if (Number(controls.weeks.value) === before.weeks && Number.isFinite(now.weeks) && now.weeks >= 1) {
          controls.weeks.setValue(now.weeks);
          changed = true;
        }
        if (changed) this.syncPlanEnd(room);
      }
    }
    this.courseDates.set(key, now);
  }

  private firstCourseOf(participantKey: string): StudentPlanFormGroup | undefined {
    return this.coursePlansArray.controls.find((item) => item.controls.participantKey.value === participantKey);
  }

  removePlan(kind: 'course' | 'accommodation', index: number): void {
    const plans = kind === 'course' ? this.coursePlansArray : this.accommodationPlansArray;
    plans.removeAt(index);
    if (plans.length === 0) this.addPlan(kind);
  }

  syncPlanEnd(plan: StudentPlanFormGroup): void {
    const startValue = plan.controls.startDate.value;
    const weeks = Number(plan.controls.weeks.value);
    if (!startValue || !Number.isFinite(weeks) || weeks < 1) {
      plan.controls.endDate.setValue('');
      return;
    }
    // Leave on the Saturday of the last week, counted from the course Monday (the server applies the same rule).
    plan.controls.endDate.setValue(planEndDate(startValue, weeks));
  }

  ngOnInit(): void {
    // 我的待办 links an order by its number or the student's name (user decision 2026-12-02).
    this.search = this.route.snapshot.queryParamMap.get('q') ?? '';
    // A link to one student or order opens the whole list; otherwise the filters of the last visit come back.
    const query = this.route.snapshot.queryParamMap;
    if (!this.search && !query.get('applicationId') && !query.get('paymentId') && !query.get('submissionId')) this.restoreFilters();
    this.studentServiceApi.agents().subscribe({ next: (agents) => (this.referralAgents = agents.filter((agent) => !agent.archived)), error: () => (this.referralAgents = []) });
    const roles = this.authService.getRoles().map((role) => role.toLowerCase());
    this.canPublish = roles.includes('admin') || roles.includes('manager');
    this.isOwner = roles.includes('admin');
    this.moneyApi.rights().subscribe({
      next: (rights) => {
        this.moneyRights = rights;
        this.loadMoneyWaiting();
      },
    });
    if (!this.canPublish) {
      this.staffPermissions.loadMine().subscribe({
        next: (me) => {
          this.isAssistant = me.employeeType === 'Assistant';
          this.myUserId = me.userId;
        },
        error: () => (this.isAssistant = false),
      });
    }
    this.targetApplicationId = this.route.snapshot.queryParamMap.get('applicationId');
    this.targetPaymentId = this.route.snapshot.queryParamMap.get('paymentId');
    this.targetSubmissionId = this.route.snapshot.queryParamMap.get('submissionId');
    const fromQuote = this.route.snapshot.queryParamMap.get('fromQuote') === '1';
    this.schoolService.getSchools().subscribe({
      next: (schools) => {
        this.schools = [...(schools ?? [])].sort((a, b) => a.name.localeCompare(b.name));
        this.schoolOptions = this.schools.map((school) => ({ value: school.id, label: school.name }));
        if (fromQuote) this.openFromQuote();
      },
      error: () => this.notify('学校列表加载失败'),
    });
    this.finance.cnyRates().subscribe({ next: (rates) => (this.rates = rates), error: () => (this.rates = null) });
    this.applicationForm.controls.schoolId.valueChanges.subscribe((schoolId) => {
      this.loadLibrary(schoolId ?? '');
      this.loadQuoteSource(schoolId ?? '');
    });
    this.applicationForm.valueChanges.subscribe(() => this.recomputeQuote());
    this.orderGroup.controls.quoteAmount.valueChanges.subscribe(() => this.fillQuoteCny());
    this.orderGroup.controls.quoteCurrencyCode.valueChanges.subscribe(() => setTimeout(() => this.fillQuoteCny()));
    this.receivingAccounts.list().subscribe({
      next: (accounts) => (this.receivingAccountNames = accounts.filter((account) => account.active).map((account) => account.name)),
      error: () => (this.receivingAccountNames = []),
    });
    this.staffPermissions.getDirectory().subscribe({
      next: (employees) => (this.employees = employees),
      error: () => this.notify('员工列表加载失败'),
    });
    this.loadApplications();
  }

  /** `quiet` keeps the list on screen while it reloads (after a save in the 提醒 to-do flow, so the scroll position stays). */
  loadApplications(quiet = false): void {
    if (!quiet) this.loading = true;
    this.applicationService.getAll(this.search.trim()).subscribe({
      next: (applications) => {
        this.applications = applications ?? [];
        this.alertTilesCache = null;
        this.loadMoneyWaiting();
        this.loadMonthSummary();
        this.loadThisMonth();
        if (this.selectedApplication) {
          this.selectedApplication = this.applications.find((x) => x.id === this.selectedApplication?.id) ?? null;
        }
        this.loading = false;
        const focus = this.route.snapshot.queryParamMap.get('focus') as OrderAlertKey | null;
        const filter = this.route.snapshot.queryParamMap.get('filter') as StudentWorkbenchFilter | null;
        if ((focus || filter) && !this.focusHandled) {
          this.focusHandled = true;
          if (focus && this.alertTiles.some((tile) => tile.key === focus)) this.pickAlert(focus);
          // ?filter= (from 我的待办's tiles, 2026-12-03): 14 天内出发, 待提交 / 待审核 and the other progress pills.
          else if (filter && ['incomplete', 'draft', 'review', 'payment-review', 'uploads', 'departing'].includes(filter)) this.setFilter(filter);
        }
        if (this.targetApplicationId && !this.targetHandled) {
          this.targetHandled = true;
          const target = this.applications.find((application) => application.id === this.targetApplicationId);
          // ?open=<part> (from 我的待办, 异常待办 and 审核与发布) opens the order where the work is: the editor (edit), or the
          // 资料、付款与提醒 window at that part (sync, follow-ups, money, service, files, school). User request 2026-12-03.
          const open = this.route.snapshot.queryParamMap.get('open');
          const item = this.route.snapshot.queryParamMap.get('item') ?? '';
          this.returnHome = !!target && !!open && this.route.snapshot.queryParamMap.get('from') === 'home';
          if (!target) this.notify('没找到这张订单：可能已删除，或不在你能看到的订单里');
          else if (open === 'edit') {
            this.edit(target);
            // 异常待办's 去订单补… (2026-12-05): the editor opens at the step where the gap is, lit up.
            if (/^[a-z]+$/.test(item)) this.focusEditorPart(item);
          }
          else if (open && ['sync', 'notice', 'follow-ups', 'money', 'service', 'files', 'school'].includes(open)) this.openAt(target, open as OrderWindowSection, item);
          else if (this.targetPaymentId) {
            this.selectApplication(target);
            this.jumpTo('money', `payment-${this.targetPaymentId}`);
          } else if (this.targetSubmissionId) {
            this.selectApplication(target);
            this.jumpTo('files', `submission-${this.targetSubmissionId}`);
          } else {
            // Every other link to one order (账本、工资、学生档案 and the like, "打开这张订单") opens its window rather than leaving the
            // reader to find the row in a list of hundreds (user report 2026-12-04: 去退款并确认 opened only the list).
            this.selectApplication(target);
          }
        }
      },
      error: () => {
        this.loading = false;
        this.notify('学生报名加载失败');
      },
    });
  }

  get filteredApplications(): StudentApplicationDTO[] {
    this.rememberFilters();
    const query = this.search.trim().toLocaleLowerCase();
    return this.applications.filter((application) => {
      if (!this.matchesProgressFilter(application)) return false;
      if (!this.matchesRecordState(application, this.recordStateFilter)) return false;
      if (this.monthCategory && !this.monthCategoryIds.has(application.id)) return false;
      if (this.schoolFilter && application.schoolId !== this.schoolFilter) return false;
      if (!this.matchesVisaFilter(application, this.visaFilter)) return false;
      if (!this.matchesConsultant(application)) return false;
      if (!this.matchesStart(application, this.startFilter)) return false;
      if (!this.matchesPayment(application, this.paymentFilter)) return false;
      if (!query) return true;
      return [
        application.order?.orderNumber,
        application.studentName,
        application.studentEmail,
        application.studentPhone,
        application.schoolName,
        application.courseName,
        application.accommodationName,
        this.employeeName(application.consultantUserId) || application.consultantName,
        this.employeeName(application.assistantUserId),
        ...(application.members ?? []).flatMap((member) => [member.name, member.relationship, member.email, member.phoneNumber]),
        ...(application.coursePlans ?? []).map((plan) => plan.name),
        ...(application.accommodationPlans ?? []).map((plan) => plan.name),
      ]
        .some((value) => value?.toLocaleLowerCase().includes(query));
    });
  }

  loadMonthSummary(): void {
    if (!/^\d{4}-\d{2}$/.test(this.summaryMonth)) return;
    this.applicationService.getMonthlySummary(this.summaryMonth).subscribe({
      next: (summary) => {
        this.monthSummary = summary;
        this.rescheduledIds = new Set(summary.rescheduledOrderIds);
        this.monthCategoryIdsCache = null;
      },
      error: () => (this.monthSummary = null),
    });
  }

  // ---------- 提醒看板: six big tiles at the top (order-alert-board.component.ts) ----------

  /** This calendar month's 入学 and 报名 for the board: undefined while loading, null when it failed. */
  thisMonthSummary: OrderMonthSummaryDTO | null | undefined = undefined;
  private alertTilesCache: OrderAlertTile[] | null = null;
  private focusHandled = false;

  private loadThisMonth(): void {
    const month = localMonth(new Date());
    this.applicationService.getMonthlySummary(month).subscribe({
      next: (summary) => {
        this.thisMonthSummary = summary;
        this.alertTilesCache = null;
        if (this.summaryMonth === month && this.monthCategory) this.useMonthSummary(month, summary);
      },
      error: () => {
        this.thisMonthSummary = null;
        this.alertTilesCache = null;
      },
    });
  }

  get alertTiles(): OrderAlertTile[] {
    if (!this.alertTilesCache) this.alertTilesCache = orderAlertTiles(this.applications, new Date(), this.thisMonthSummary);
    return this.alertTilesCache;
  }

  /** The tile showing as picked: the reminder being filtered, or this month's 入学 / 报名. */
  get activeAlert(): OrderAlertKey | '' {
    if (this.activeFilter === 'follow-up' && this.followUpKind) return this.followUpKind;
    if ((this.monthCategory === 'entered' || this.monthCategory === 'registered') && this.summaryMonth === localMonth(new Date())) return this.monthCategory;
    return '';
  }

  /** A tile click filters the list to its students; clicking the picked tile again shows everyone. */
  pickAlert(key: OrderAlertKey): void {
    // The list must hold exactly the tile's students, so a search or another filter left over from before is cleared.
    this.search = '';
    this.recordStateFilter = 'all';
    this.schoolFilter = '';
    this.visaFilter = 'all';
    this.consultantFilter = '';
    if (key !== 'entered' && key !== 'registered') {
      if (this.monthCategory) {
        this.monthCategory = '';
        this.monthCategoryIdsCache = null;
      }
      this.showFollowUps(key);
      this.scrollToResults();
      return;
    }
    const same = this.activeAlert === key;
    this.activeFilter = 'all';
    this.followUpKind = '';
    const month = localMonth(new Date());
    if (this.thisMonthSummary) this.useMonthSummary(month, this.thisMonthSummary);
    else this.summaryMonth = month;
    this.monthCategory = same ? '' : key;
    this.monthCategoryIdsCache = null;
    this.scrollToResults();
  }

  /** On a phone the list sits below the board and the filters: after a tile click, bring the picked list into view. */
  private scrollToResults(): void {
    if (window.innerWidth >= 900 || !this.activeAlert) return;
    window.setTimeout(() => document.querySelector('.result-bar')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  private useMonthSummary(month: string, summary: OrderMonthSummaryDTO): void {
    this.summaryMonth = month;
    this.monthSummary = summary;
    this.rescheduledIds = new Set(summary.rescheduledOrderIds);
    this.monthCategoryIdsCache = null;
  }

  setMonthCategory(key: OrderMonthCategoryDTO['key']): void {
    this.monthCategory = this.monthCategory === key ? '' : key;
    this.monthCategoryIdsCache = null;
  }

  trackMonthCategory(_: number, category: OrderMonthCategoryDTO): string {
    return category.key;
  }

  wasRescheduled(application: StudentApplicationDTO): boolean {
    return this.rescheduledIds.has(application.id);
  }

  monthCategoryAmount(category: OrderMonthCategoryDTO): string {
    const amount = `¥${(category.cnyAmount ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
    return category.missingCnyItems ? `${amount}（另有 ${category.missingCnyItems} 笔外币未折算）` : amount;
  }

  private monthCategoryIdsCache: Set<string> | null = null;
  private get monthCategoryIds(): Set<string> {
    if (!this.monthCategoryIdsCache) {
      const category = this.monthSummary?.categories.find((item) => item.key === this.monthCategory);
      this.monthCategoryIdsCache = new Set(category?.orderIds ?? []);
    }
    return this.monthCategoryIdsCache;
  }

  // Built once per loaded list: new option objects on every check make mat-select rebuild its options forever and freeze the page.
  get schoolFilterOptions(): Array<{ id: string; name: string }> {
    if (this.schoolOptionsSource !== this.applications) {
      const schools = new Map<string, string>();
      this.applications.forEach((application) => schools.set(application.schoolId, application.schoolName));
      this.schoolOptionsCache = [...schools.entries()]
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name));
      this.schoolOptionsSource = this.applications;
    }
    return this.schoolOptionsCache;
  }

  private schoolOptionsSource: StudentApplicationDTO[] | null = null;
  private schoolOptionsCache: Array<{ id: string; name: string }> = [];

  private matchesConsultant(application: StudentApplicationDTO): boolean {
    if (!this.consultantFilter) return true;
    if (this.consultantFilter === '__none') return !application.consultantUserId;
    return application.consultantUserId === this.consultantFilter || application.assistantUserId === this.consultantFilter;
  }

  /** Every employee linked to a loaded order (主顾问 or 助理), built once per list like the school options. */
  get consultantFilterOptions(): Array<{ id: string; name: string; count: number }> {
    if (this.consultantOptionsSource !== this.applications || this.consultantOptionsEmployees !== this.employees) {
      const counts = new Map<string, number>();
      this.applications.forEach((application) => {
        [application.consultantUserId, application.assistantUserId].forEach((id) => {
          if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
        });
      });
      this.consultantOptionsCache = [...counts.entries()]
        .map(([id, count]) => ({ id, name: this.employeeName(id), count }))
        .sort((a, b) => b.count - a.count);
      this.consultantOptionsSource = this.applications;
      this.consultantOptionsEmployees = this.employees;
    }
    return this.consultantOptionsCache;
  }

  private consultantOptionsSource: StudentApplicationDTO[] | null = null;
  private consultantOptionsEmployees: EmployeeDirectoryEntryDTO[] | null = null;
  private consultantOptionsCache: Array<{ id: string; name: string; count: number }> = [];

  /** 明细表: the filtered orders grouped by 主顾问, biggest group first, each sorted by start date (undated last). */
  get applicationGroups(): Array<{ key: string; label: string; rows: StudentApplicationDTO[] }> {
    const list = this.filteredApplications;
    const signature = list.map((application) => application.id + application.lastUpdated).join('|') + '#' + this.employees.length;
    if (signature !== this.groupSignature) {
      const groups = new Map<string, { key: string; label: string; rows: StudentApplicationDTO[] }>();
      list.forEach((application) => {
        const key = application.consultantUserId || 'none:' + (application.consultantName || '');
        const label = this.employeeName(application.consultantUserId) || application.consultantName || '未关联顾问';
        if (!groups.has(key)) groups.set(key, { key, label, rows: [] });
        groups.get(key)!.rows.push(application);
      });
      const time = (value?: string) => (value ? new Date(value).getTime() : Number.MAX_SAFE_INTEGER);
      // Current students first, then finished, then cancelled; each by start date.
      const rank = (status: string) => (status === '已取消' ? 2 : status === '已完成' ? 1 : 0);
      this.groupCache = [...groups.values()]
        .map((group) => ({
          ...group,
          rows: [...group.rows].sort((a, b) => rank(a.status) - rank(b.status) || time(a.startDate) - time(b.startDate)),
        }))
        .sort((a, b) => b.rows.length - a.rows.length);
      this.groupSignature = signature;
    }
    return this.groupCache;
  }

  private groupSignature = '';
  private groupCache: Array<{ key: string; label: string; rows: StudentApplicationDTO[] }> = [];

  /** Short school name for the 明细表 (「CPILS」 rather than 「菲律宾宿务CPILS语言学校」); the full name stays in the tooltip. */
  schoolShort(name: string | undefined): string {
    if (!name) return '';
    let short = this.schoolShortCache.get(name);
    if (short === undefined) {
      short = name.replace(/^菲律宾\s*(宿务|碧瑶|克拉克|马尼拉|薄荷岛|怡朗|伊洛伊洛|长滩岛|巴科洛德)?\s*/, '').replace(/语言学校$/, '').trim() || name;
      this.schoolShortCache.set(name, short);
    }
    return short;
  }

  private readonly schoolShortCache = new Map<string, string>();

  trackGroup(_: number, group: { key: string }): string {
    return group.key;
  }

  trackApplication(_: number, application: StudentApplicationDTO): string {
    return application.id;
  }

  /** Which of the usual files the order already has (明细表 badges). */
  hasDocument(application: StudentApplicationDTO, kind: 'passport' | 'quote' | 'letter' | 'payment'): boolean {
    const types: Record<typeof kind, string[]> = {
      passport: ['护照首页'],
      quote: ['学生报价单', '报价单'],
      letter: ['入学通知书'],
      payment: ['付款凭证'],
    };
    return (application.documents ?? []).some((document) => types[kind].includes(document.documentType));
  }

  /** 应收 (the order's quote) and 已收 (confirmed payments in the quote's currency) for the 明细表. */
  /**
   * 未收 / 应收 for the table. Fee lines decide what is owed per currency (a 人民币 deposit and a 美元 balance are both counted, user
   * report 2026-12-03: fully paid students showed 281.69 美元 owing). Orders without fee lines (imported ones) compare the quote with
   * confirmed payments, converting other currencies through the yuan the ledger recorded.
   */
  moneyLine(application: StudentApplicationDTO): { due?: number; currency: string; owing: { amount: number; currency: string }[]; settled: boolean } {
    const currency = application.order?.quoteCurrencyCode || 'CNY';
    const due = application.order?.quoteAmount ?? undefined;
    const summaries = application.feeSummaries ?? [];
    if (summaries.length) {
      const owing = summaries
        .filter((summary) => summary.remaining > 0.005)
        .sort((a, b) => (a.currencyCode === currency ? -1 : b.currencyCode === currency ? 1 : 0))
        .map((summary) => ({ amount: Math.round(summary.remaining * 100) / 100, currency: summary.currencyCode }));
      return { due: due ?? (summaries.length === 1 ? summaries[0].totalDue : undefined), currency: due != null ? currency : summaries[0].currencyCode, owing, settled: owing.length === 0 };
    }
    if (due == null) return { currency, owing: [], settled: false };
    const rest = Math.round((due - this.paidInQuoteCurrency(application, currency)) * 100) / 100;
    return { due, currency, owing: rest > 0.005 ? [{ amount: rest, currency }] : [], settled: rest <= 0.005 };
  }

  /** Confirmed payments, refunds taken off, in the quote's currency (for orders without fee lines). */
  private paidInQuoteCurrency(application: StudentApplicationDTO, currency: string): number {
    const quoteRate = application.order?.quoteCnyAmount && application.order?.quoteAmount
      ? application.order.quoteCnyAmount / application.order.quoteAmount
      : currency === 'CNY' ? 1 : this.rates?.cnyPer[currency];
    return (application.payments ?? [])
      .filter((payment) => payment.reviewStatus === 'Confirmed')
      .reduce((sum, payment) => {
        const net = payment.amount - (payment.refundedAmount ?? 0);
        if (payment.currencyCode === currency) return sum + net;
        const yuan = payment.currencyCode === 'CNY' ? net : payment.cnyAmount ? payment.cnyAmount * (net / payment.amount) : undefined;
        return yuan != null && quoteRate ? sum + yuan / quoteRate : sum;
      }, 0);
  }

  /**
   * What the student owes on one order, per currency, in the words staff use: 应收, 已收 (confirmed payments, refunds taken off),
   * 还差 or 已付清, 多收, and how many payments still wait for confirmation (user request 2026-12-04: "我都看不到已经收了多少钱，学生还剩
   * 多少要付，还是已经付全款了"). The list cell, the strip on top of the order window and the one on top of the editor all read it.
   */
  moneyStatus(application: StudentApplicationDTO): OrderMoneyStatus {
    const cached = this.moneyStatusCache.get(application);
    if (cached && cached.rates === this.rates) return cached.status;
    const status = this.computeMoneyStatus(application);
    this.moneyStatusCache.set(application, { rates: this.rates, status });
    return status;
  }

  private readonly moneyStatusCache = new WeakMap<StudentApplicationDTO, { rates: unknown; status: OrderMoneyStatus }>();

  private computeMoneyStatus(application: StudentApplicationDTO): OrderMoneyStatus {
    const round = (value: number) => Math.round(value * 100) / 100;
    const line = (currency: string, due: number, paid: number, left: number, overpaid: number): OrderMoneyLine => ({
      currency, due: round(due), paid: round(paid), left: round(Math.max(0, left)), overpaid: round(Math.max(0, overpaid)),
      percent: due > 0 ? Math.max(0, Math.min(100, Math.round((paid / due) * 100))) : 100,
    });
    const quoteCurrency = application.order?.quoteCurrencyCode || 'CNY';
    const summaries = application.feeSummaries ?? [];
    let lines: OrderMoneyLine[] = [];
    if (summaries.length) {
      lines = summaries
        .filter((summary) => summary.totalDue > 0.005 || summary.paid > 0.005)
        .sort((a, b) => (a.currencyCode === quoteCurrency ? -1 : b.currencyCode === quoteCurrency ? 1 : 0))
        .map((summary) => ({ ...line(summary.currencyCode, summary.totalDue, summary.paid, summary.remaining, summary.overpaid ?? 0), notCollected: round(summary.notCollected ?? 0), closedOverpaid: round(summary.closedOverpaid ?? 0) }));
    } else if (application.order?.quoteAmount != null) {
      const due = application.order.quoteAmount;
      const paid = this.paidInQuoteCurrency(application, quoteCurrency);
      lines = [line(quoteCurrency, due, paid, due - paid, paid - due)];
    }
    return {
      lines,
      settled: lines.length > 0 && lines.every((item) => item.left <= 0.005),
      waiting: (application.payments ?? []).filter((payment) => payment.reviewStatus === 'PendingReview').length,
    };
  }

  /** The order open in the editor, for the 收款 strip on top of it (saved figures, not the unsaved form). */
  get editingApplication(): StudentApplicationDTO | null {
    return this.editingId ? this.applications.find((item) => item.id === this.editingId) ?? null : null;
  }

  /** 2026-12-06 周日: a table date with its weekday (arrivals are Sundays, so the weekday shows a wrong date at once). */
  shortDate(value?: string | null): string {
    const day = (value ?? '').slice(0, 10);
    const [y, m, d] = day.split('-').map(Number);
    if (!y || !m || !d) return '';
    return `${day} ${['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(y, m - 1, d).getDay()]}`;
  }

  /** ¥ for yuan; other currencies by their Chinese name (美元、欧元…), as on every money line of the site. */
  currencyPrefix(code: string): string {
    const names: Record<string, string> = { USD: '美元 ', EUR: '欧元 ', GBP: '英镑 ', PHP: '比索 ', SGD: '新加坡元 ', MYR: '马来西亚林吉特 ' };
    return code === 'CNY' ? '¥' : names[code] ?? code + ' ';
  }

  get hasRecordFilters(): boolean {
    return this.activeFilter !== 'all' || this.recordStateFilter !== 'all' || !!this.monthCategory || !!this.schoolFilter || this.visaFilter !== 'all'
      || !!this.consultantFilter || !!this.startFilter || !!this.paymentFilter || !!this.search;
  }

  get draftCount(): number {
    return this.applications.filter((application) => application.reviewStatus === 'Draft').length;
  }

  get reviewCount(): number {
    return this.applications.filter((application) => application.reviewStatus === 'PendingReview').length;
  }

  get publishedCount(): number {
    return this.applications.filter((application) => application.reviewStatus === 'Published').length;
  }

  get pendingPaymentCount(): number {
    return this.applications.reduce(
      (total, application) => total + application.payments.filter((payment) => payment.reviewStatus === 'PendingReview').length,
      0,
    );
  }

  get pendingUploadCount(): number {
    return this.applications.reduce((total, application) => total + this.pendingUploads(application), 0);
  }

  pendingUploads(application: StudentApplicationDTO): number {
    return (application.submissions ?? []).filter((submission) => submission.reviewStatus === 'PendingReview').length;
  }

  feeSummaries(application: StudentApplicationDTO): StudentFeeSummaryDTO[] {
    return application.feeSummaries ?? [];
  }

  get dueSoonCount(): number {
    return this.applications.filter((application) => this.isDueSoon(application)).length;
  }

  get departingCount(): number {
    return this.applications.filter((application) => this.isDepartingUnready(application)).length;
  }

  /**
   * An unpaid fee is due within 7 days, or its due date has already passed. Cancelled and on-hold records are
   * left out, as in the server's automatic reminders (StudentReminderService).
   */
  isDueSoon(application: StudentApplicationDTO): boolean {
    return this.feesDueSoon(application).length > 0;
  }

  private feesDueSoon(application: StudentApplicationDTO): StudentFeeSummaryDTO[] {
    if (['已取消', '保留'].includes(application.status)) return [];
    const limit = this.daysFromToday(7);
    return this.feeSummaries(application)
      .filter((summary) => summary.remaining > 0 && !!summary.nextDueDate && summary.nextDueDate.slice(0, 10) <= limit);
  }

  /** The course starts within 14 days and requested documents are missing or fees are unpaid. */
  isDepartingUnready(application: StudentApplicationDTO): boolean {
    if (['已取消', '已入学', '已完成', '保留'].includes(application.status)) return false;
    const start = application.startDate?.slice(0, 10);
    if (!start || start < this.todayInput() || start > this.daysFromToday(14)) return false;
    return this.missingRequests(application).length > 0 || this.feeSummaries(application).some((summary) => summary.remaining > 0);
  }

  /** Requested documents the student has not uploaded yet or must upload again. */
  missingRequests(application: StudentApplicationDTO): string[] {
    return (application.requestedDocuments ?? [])
      .filter((request) => request.uploadStatus === '未上传' || request.uploadStatus === '需重新上传')
      .map((request) => request.documentType);
  }

  /** Why the card needs follow-up (fee due soon, departure soon); empty when it does not. */
  followUpNote(application: StudentApplicationDTO): string {
    const parts: string[] = [];
    const today = this.todayInput();
    this.feesDueSoon(application).forEach((summary) => {
      const due = summary.nextDueDate!.slice(0, 10);
      const amount = this.money(summary.nextDueAmount ?? summary.remaining, summary.currencyCode);
      parts.push(due < today ? `${due} 已过付款截止日期，还差 ${amount}` : `${due} 前要付 ${amount}`);
    });
    if (this.isDepartingUnready(application)) {
      const missing = this.missingRequests(application);
      parts.push(`${application.startDate!.slice(0, 10)} 开课` + (missing.length ? `，还差${missing.join('、')}` : '，还有费用未付'));
    }
    if (!parts.length) return '';
    // The system reminds only students who have an account; the rest need a call or a message from the consultant.
    return parts.join('；') + (application.hasStudentAccount ? '' : '。学员没有账号，系统不会提醒，请直接联系');
  }

  private daysFromToday(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return this.localDate(date);
  }

  submissionStatusLabel(submission: StudentSubmissionDTO): string {
    if (submission.reviewStatus === 'Accepted') return '已确认收到';
    if (submission.reviewStatus === 'Returned') return '已退回重传';
    return '待确认';
  }

  downloadSubmission(submission: StudentSubmissionDTO): void {
    if (!this.selectedApplication) return;
    this.applicationService.downloadSubmission(this.selectedApplication.id, submission);
  }

  acceptSubmission(submission: StudentSubmissionDTO): void {
    if (!this.selectedApplication || this.submissionBusyId) return;
    this.submissionBusyId = submission.id;
    this.applicationService.acceptSubmission(this.selectedApplication.id, submission.id).subscribe({
      next: () => {
        this.submissionBusyId = null;
        this.notify('已确认收到，学员中心会显示“已收到”');
        this.loadApplications();
      },
      error: (error) => {
        this.submissionBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  async returnSubmission(submission: StudentSubmissionDTO): Promise<void> {
    if (!this.selectedApplication || this.submissionBusyId) return;
    const reason = await this.ask.prompt({
      title: '退回学员上传的资料',
      message: '学员会收到邮件，按原因重新上传。',
      input: { placeholder: '例如：照片太模糊，请拍清楚护照首页' },
      okText: '退回',
    });
    if (!reason || !this.selectedApplication) return;
    this.submissionBusyId = submission.id;
    this.applicationService.returnSubmission(this.selectedApplication.id, submission.id, reason).subscribe({
      next: () => {
        this.submissionBusyId = null;
        this.notify('已退回，学员需要重新上传');
        this.loadApplications();
      },
      error: (error) => {
        this.submissionBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  get incompleteCount(): number {
    return this.applications.filter((application) => this.needsInfo(application)).length;
  }

  /** The 进度 chip alone (资料待补, 付款待确认, 今天要提醒 …), without the tabs, selects and search. */
  private matchesProgressFilter(application: StudentApplicationDTO): boolean {
    if (this.activeFilter === 'incomplete' && !this.needsInfo(application)) return false;
    if (this.activeFilter === 'draft' && application.reviewStatus !== 'Draft') return false;
    if (this.activeFilter === 'review' && application.reviewStatus !== 'PendingReview') return false;
    if (this.activeFilter === 'published' && application.reviewStatus !== 'Published') return false;
    if (this.activeFilter === 'payment-review' && !application.payments.some((payment) => payment.reviewStatus === 'PendingReview')) return false;
    if (this.activeFilter === 'uploads' && this.pendingUploads(application) === 0) return false;
    if (this.activeFilter === 'due-soon' && !this.isDueSoon(application)) return false;
    if (this.activeFilter === 'departing' && !this.isDepartingUnready(application)) return false;
    if (this.activeFilter === 'follow-up' && !this.followUps(application).some((item) => item.actionable && (!this.followUpKind || item.kind === this.followUpKind))) return false;
    return true;
  }

  /**
   * An empty list whose chosen 进度 chip (or 状态 tab) does have orders: names the other filters that hide them, so the empty state
   * can say so and clear only those (user request 2026-12-04: 付款待确认 showed 34 but the list was empty, because 30天内入学 was
   * still selected from an earlier visit).
   */
  get hiddenByFilters(): { label: string; count: number; blockers: string[] } | null {
    if (this.loading || this.todoMode || this.applications.length === 0 || this.filteredApplications.length > 0) return null;
    const chip = this.activeFilter !== 'all';
    if (!chip && this.recordStateFilter === 'all') return null;
    const count = this.applications.filter((application) =>
      chip ? this.matchesProgressFilter(application) : this.matchesRecordState(application, this.recordStateFilter)).length;
    if (count === 0) return null;
    const stateLabels: Record<StudentRecordStateFilter, string> = {
      all: '全部', 'not-enrolled': '未入学', studying: '在读', finished: '已结课', 'on-hold': '保留', cancelled: '已取消',
    };
    const startLabels: Record<string, string> = {
      upcoming: '待入学', 'next-30': '30天内入学', 'this-month': '本月入学', 'next-month': '下月入学', none: '还没填入学日期',
    };
    const paymentLabels: Record<string, string> = { owing: '还有未付', overdue: '已过付款日未付', paid: '已付清', overpaid: '多收了' };
    const visaLabels: Record<StudentVisaFilter, string> = {
      all: '', 'not-started': '签证未办理／未确认', 'in-progress': '签证办理中', approved: '已获签', 'not-required': '无需办理签证', rework: '签证被拒／重新办理',
    };
    const consultant = this.consultantFilter === '__none' ? '未关联顾问'
      : this.consultantFilterOptions.find((option) => option.id === this.consultantFilter)?.name ?? '所选顾问';
    const blockers = [
      chip && this.recordStateFilter !== 'all' ? `「${stateLabels[this.recordStateFilter]}」` : '',
      this.monthCategory ? `「${this.monthSummary?.categories.find((item) => item.key === this.monthCategory)?.label ?? '按月统计'}」` : '',
      this.consultantFilter ? `「${consultant}」` : '',
      this.schoolFilter ? `「${this.schoolFilterOptions.find((option) => option.id === this.schoolFilter)?.name ?? '所选学校'}」` : '',
      this.startFilter ? `「${startLabels[this.startFilter] ?? this.startMonthOptions.find((option) => option.month === this.startFilter)?.label ?? '所选入学时间'}」` : '',
      this.paymentFilter ? `「${paymentLabels[this.paymentFilter]}」` : '',
      this.visaFilter !== 'all' ? `「${visaLabels[this.visaFilter]}」` : '',
      this.search.trim() ? `搜索“${this.search.trim()}”` : '',
    ].filter(Boolean);
    if (!blockers.length) return null;
    const chipLabels: Partial<Record<StudentWorkbenchFilter, string>> = {
      incomplete: '资料待补', draft: this.canPublish ? '全部草稿' : '我的草稿', review: '待审核', 'payment-review': '付款待确认',
      uploads: '学员上传待确认', departing: '14天内出发、未齐',
    };
    const label = chip ? chipLabels[this.activeFilter] ?? this.filterTitle : stateLabels[this.recordStateFilter];
    return { label, count, blockers };
  }

  /** Keeps the 进度 chip (or the 状态 tab when no chip is chosen) and clears every other filter. */
  showHiddenOrders(): void {
    if (this.activeFilter !== 'all') this.recordStateFilter = 'all';
    this.monthCategory = '';
    this.monthCategoryIdsCache = null;
    this.schoolFilter = '';
    this.visaFilter = 'all';
    this.consultantFilter = '';
    this.startFilter = '';
    this.paymentFilter = '';
    this.search = '';
  }

  get filterTitle(): string {
    const titles: Record<StudentWorkbenchFilter, string> = {
      all: '全部学生',
      incomplete: '待补充资料',
      draft: this.isAssistant ? '待我提交' : this.canPublish ? '待直接发布' : '待发布',
      review: '待审核',
      published: '已同步学生',
      'payment-review': this.canPublish ? '待审核付款' : '付款审核中',
      uploads: '学员上传待确认',
      'due-soon': '7天内要付款',
      departing: '14天内出发，资料或费用未齐',
      'follow-up': this.followUpKind ? `今天要做：${FOLLOW_UP_KINDS.find((item) => item.kind === this.followUpKind)?.label ?? ''}` : '今天要提醒的学员',
    };
    const category = this.activeFilter === 'all' && this.monthCategory ? this.monthSummary?.categories.find((item) => item.key === this.monthCategory) : undefined;
    if (category) {
      const thisMonth = this.summaryMonth === localMonth(new Date());
      return thisMonth ? category.label : `${this.summaryMonth.replace('-', '年')}月 · ${category.label.replace(/^本月/, '')}`;
    }
    return titles[this.activeFilter];
  }

  setFilter(filter: StudentWorkbenchFilter): void {
    this.activeFilter = this.activeFilter === filter && filter !== 'all' ? 'all' : filter;
    this.followUpKind = '';
  }

  // ---------- 提醒学员: 收款, 签证, 入境二维码, 手机卡 (order-follow-ups.ts) ----------

  followUpKind: OrderReminderKind | '' = '';
  followUpBusy = '';
  private followUpCache = new WeakMap<StudentApplicationDTO, FollowUpItem[]>();

  followUps(application: StudentApplicationDTO): FollowUpItem[] {
    let items = this.followUpCache.get(application);
    if (!items) {
      items = followUpsFor(application, new Date());
      this.followUpCache.set(application, items);
    }
    return items;
  }

  actionableFollowUps(application: StudentApplicationDTO): FollowUpItem[] {
    return this.followUps(application).filter((item) => item.actionable);
  }

  showFollowUps(kind: OrderReminderKind): void {
    const same = this.activeFilter === 'follow-up' && this.followUpKind === kind;
    this.activeFilter = same ? 'all' : 'follow-up';
    this.followUpKind = same ? '' : kind;
  }

  /** The small status tag of a reminder item; an item marked 已提醒 also says by whom and when. */
  followUpStateLabel(item: FollowUpItem): string {
    if (item.reminded && (item.status === 'reminded' || !item.actionable)) {
      const at = new Date(item.reminded.remindedAt);
      const when = Number.isNaN(at.getTime()) ? '' : ` ${at.getMonth() + 1}月${at.getDate()}日`;
      return `${item.done}${item.reminded.remindedByName ? ' · ' + item.reminded.remindedByName : ''}${when}`;
    }
    const labels: Record<string, string> = { due: item.kind === 'sim' ? '该寄了' : '该提醒了', overdue: '已逾期', upcoming: '还没到时间', done: '已完成', waiting: '办理中', none: '不需要' };
    return labels[item.status] ?? '';
  }

  markFollowUp(application: StudentApplicationDTO, item: FollowUpItem, reminded: boolean): void {
    if (this.followUpBusy) return;
    this.followUpBusy = `${application.id}:${item.kind}`;
    this.applicationService.markReminder(application.id, item.kind, reminded).subscribe({
      next: (saved) => {
        this.followUpBusy = '';
        this.replaceApplication(saved);
        if (reminded) {
          this.notifyWithUndo(`${application.studentName}：${item.label} · ${item.done}`, () => this.markFollowUp(saved, item, false));
        } else {
          this.notify(`已撤销“${item.label}”的记录`);
        }
      },
      error: (error) => {
        this.followUpBusy = '';
        this.notify(this.errorMessage(error));
      },
    });
  }

  // ---------- 提醒 to-do list (order-todo-list.component.ts): a reminder tile lists its students, each fixed in its own row ----------

  /** A reminder tile is picked: the list becomes its to-do rows. */
  get todoMode(): boolean {
    return this.activeFilter === 'follow-up' && !!this.followUpKind;
  }

  /** Where the order's 学生服务 panel opens: travel (填快递单号 / 上传二维码), follow-<key> (one 回访), review or feedback. */
  serviceScrollTo = '';
  private todoRowsCache: { key: string; applications: StudentApplicationDTO[]; rows: OrderTodoRow[] } | null = null;

  /** The picked reminder's students, most urgent first (the same rows the tile counts). Cached so the bindings stay stable. */
  get todoRows(): OrderTodoRow[] {
    const kind = this.activeFilter === 'follow-up' ? this.followUpKind : '';
    if (!kind) return [];
    const apps = this.filteredApplications;
    const key = `${kind}|${apps.map((application) => application.id).join(',')}`;
    if (this.todoRowsCache?.key === key && this.todoRowsCache.applications === this.applications) return this.todoRowsCache.rows;
    const rows: OrderTodoRow[] = [];
    for (const application of apps) {
      const item = this.followUps(application).find((candidate) => candidate.kind === kind && candidate.actionable);
      if (!item) continue;
      rows.push({
        application, item,
        school: this.schoolShort(application.schoolName),
        start: application.startDate ? `${this.shortDate(application.startDate)} 入学` : '日期待定',
        consultant: this.employeeName(application.consultantUserId),
      });
    }
    rows.sort((a, b) => Number(b.item.status === 'overdue') - Number(a.item.status === 'overdue')
      || (a.application.startDate ?? '9999').localeCompare(b.application.startDate ?? '9999'));
    this.todoRowsCache = { key, applications: this.applications, rows };
    return rows;
  }

  /** 登记收款 opens the order's window at a new payment; 填快递单号 / 上传二维码 at 学生服务 → 出行. */
  openTodo(event: { application: StudentApplicationDTO; section: OrderTodoSection }): void {
    this.selectApplication(event.application);
    if (event.section === 'payment') {
      this.openPaymentForm();
      // After a confirmed payment (the deposit) the money a reminder brings in is the balance. The amount stays empty: the student
      // usually pays in 人民币 at that day's rate, not the quote's 美元 figure the row shows.
      if ((event.application.payments ?? []).some((payment) => payment.reviewStatus === 'Confirmed')) this.paymentForm.patchValue({ paymentType: '尾款' });
      window.setTimeout(() => document.querySelector('.payment-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
    } else {
      this.serviceScrollTo = 'travel';
    }
  }

  /** 签证 or 学生状态 changed in a to-do row: saved at once; the row leaves the list when nothing is left to do. */
  quickChange(event: QuickStatusChange, undoing = false): void {
    if (this.followUpBusy) return;
    const { application, field, value } = event;
    const previous = field === 'status' ? application.status : application.visaStatus || '未确认';
    // Undoing a change away from 已取消 restores the reason it had.
    const previousReason = application.order?.cancelReason ?? undefined;
    this.followUpBusy = application.id;
    this.applicationService.quickStatus(application.id, { [field]: value, cancelReason: event.cancelReason }).subscribe({
      next: (saved) => {
        this.followUpBusy = '';
        this.replaceApplication(saved);
        const label = field === 'status' ? '学生状态' : '签证';
        // A 助理顾问's change goes to the 主顾问's review by itself; an order with red flags or other unsubmitted edits stays a draft.
        const draft = this.canReview(saved) ? ''
          : saved.reviewStatus === 'PendingReview' ? `（已交给${this.reviewerLabel(saved)}审核，通过后学生那边更新）`
          : saved.reviewStatus === 'Draft' ? `（还没交给${this.reviewerLabel(saved)}：打开订单，处理标红项或其他修改后提交审核）` : '';
        if (undoing) this.notify(`${application.studentName}：${label}已改回 ${value}`);
        else this.notifyWithUndo(`${application.studentName}：${label}改为 ${value}${draft}`, () => this.quickChange({ application: saved, field, value: previous, cancelReason: previousReason }, true));
      },
      error: (error) => {
        this.followUpBusy = '';
        this.notify(this.errorMessage(error));
      },
    });
  }

  markTodo(row: OrderTodoRow): void {
    this.markFollowUp(row.application, row.item, true);
  }

  /** A 学生服务 save (tracking number, entry QR, arrival) may close a reminder: reload without hiding the list. */
  onServiceChanged(): void {
    this.loadApplications(true);
  }

  private notifyWithUndo(message: string, undo: () => void): void {
    this.snackBar.open(message, '撤销', { duration: 6000 }).onAction().subscribe(undo);
  }

  // ---------- 改期／保留／取消 (RecordChange: the 4-week deposit rule; the mini program staff page has the same) ----------

  canRecordChange(application: StudentApplicationDTO): boolean {
    return !['已取消', '已完成'].includes(application.status);
  }

  openChange(application: StudentApplicationDTO): void {
    this.changeApplication = application;
    this.changeForm = this.emptyChangeForm();
  }

  /**
   * Deletes an order made by mistake, such as a duplicate: the owner at once, everybody else as a request the owner approves in
   * 审核与发布 (owner decision 2026-12-05). The server refuses an order that holds money, files or a student account.
   */
  async deleteOrRequest(application: StudentApplicationDTO): Promise<void> {
    const name = application.order?.orderNumber ? `${application.studentName}（${application.order.orderNumber}）` : application.studentName;
    const reason = await this.ask.prompt({
      title: this.isOwner ? `删除 ${name}？` : `申请删除 ${name}`,
      message: this.isOwner
        ? '只用于建错或重复的订单，删除后不能恢复。有付款、附件或学生账号的订单不能删，请改为取消。'
        : '只用于建错或重复的订单。提交后由老板审核，同意后订单才删除。有付款、附件或学生账号的订单不能删，请改为取消。',
      okText: this.isOwner ? '删除订单' : '提交给老板审核',
      danger: true,
      input: { label: '删除原因', placeholder: '例如：和 LX-0110 是同一个学生，重复建单', multiline: true },
    });
    const text = reason?.trim();
    if (!text) return;
    if (this.isOwner) {
      this.applicationService.deleteOrder(application.id, text).subscribe({
        next: () => {
          if (this.selectedApplication?.id === application.id) this.closeWindow();
          this.applications = this.applications.filter((item) => item.id !== application.id);
          this.alertTilesCache = null;
          this.notify(`已删除 ${name}`);
        },
        error: (error) => this.notify(this.errorMessage(error)),
      });
      return;
    }
    this.applicationService.requestDelete(application.id, text).subscribe({
      next: () => {
        const mark = (item: StudentApplicationDTO) => item.order ? { ...item, order: { ...item.order, deleteRequested: true } } : item;
        this.applications = this.applications.map((item) => (item.id === application.id ? mark(item) : item));
        if (this.selectedApplication?.id === application.id) this.selectedApplication = mark(this.selectedApplication);
        this.notify('已提交给老板审核，同意后订单会删除');
      },
      error: (error) => this.notify(this.errorMessage(error)),
    });
  }

  closeChange(): void {
    if (!this.changeBusy) this.changeApplication = null;
  }

  get changeToday(): string {
    return this.todayInput();
  }

  get changePreview(): StudentChangePreview {
    const application = this.changeApplication;
    if (!application) return { needsSpecialApproval: false, lines: [], blocked: '' };
    return previewStudentChange({
      changeType: this.changeForm.changeType,
      status: application.status,
      originalStart: application.startDate?.slice(0, 10),
      requestedOn: this.changeForm.requestedOn,
      newStart: this.changeForm.newStartDate || undefined,
      retainedUntil: application.order?.holdUntil?.slice(0, 10),
      today: this.todayInput(),
      canApproveSpecial: this.canPublish,
    });
  }

  latestChange(application: StudentApplicationDTO): StudentApplicationChangeDTO | undefined {
    return application.changes?.[0];
  }

  async submitChange(): Promise<void> {
    const application = this.changeApplication;
    if (!application || this.changeBusy) return;
    const preview = this.changePreview;
    const form = this.changeForm;
    const problem = preview.blocked ||
      (!form.reason.trim() ? (form.changeType === 'Cancel' ? '请填写取消原因和退款处理。' : '请填写学生提出的原因。') : '') ||
      (preview.needsSpecialApproval && !form.specialApprovalReason.trim() ? '不足4周，特批时请填写特批理由。' : '');
    if (problem) {
      this.notify(problem);
      return;
    }
    const label = this.changeLabels[form.changeType];
    if (form.changeType === 'Cancel' && !(await this.ask.confirm({
      title: `取消 ${application.studentName} 的订单？`,
      message: '订单改成“已取消”，报名定金不退。之后还能在编辑订单里改回来。',
      okText: '确认取消',
      danger: true,
    }))) return;

    this.changeBusy = true;
    this.applicationService.recordChange(application.id, {
      changeType: form.changeType,
      requestedOn: form.requestedOn,
      reason: form.reason.trim(),
      newStartDate: form.changeType === 'Reschedule' ? form.newStartDate : undefined,
      internalNote: form.internalNote.trim() || undefined,
      specialApprovalReason: preview.needsSpecialApproval ? form.specialApprovalReason.trim() : undefined,
    }).subscribe({
      next: (saved) => {
        this.changeBusy = false;
        this.replaceApplication(saved);
        this.changeApplication = null;
        this.notify(saved.reviewStatus === 'PendingReview' ? `已${label}，等主顾问审核后学生能看到` : `已${label}`);
      },
      error: (error) => {
        this.changeBusy = false;
        this.notify(this.errorMessage(error));
      },
    });
  }

  private emptyChangeForm() {
    return {
      changeType: 'Reschedule' as StudentApplicationChangeType,
      requestedOn: this.localDate(new Date()),
      newStartDate: '',
      reason: '',
      internalNote: '',
      specialApprovalReason: '',
    };
  }

  /** Puts a record the server returned in place of the old one (the list, the open window and the reminder caches follow). */
  private replaceApplication(saved: StudentApplicationDTO): void {
    // Only the list and the order save say whether an order was settled with its agency; other replies keep the known state.
    const before = this.applications.find((application) => application.id === saved.id)?.order;
    const known = before?.agentSettled;
    if (saved.order && saved.order.agentSettled == null && known != null) saved = { ...saved, order: { ...saved.order, agentSettled: known } };
    if (saved.order && saved.order.deleteRequested == null && before?.deleteRequested != null) saved = { ...saved, order: { ...saved.order, deleteRequested: before.deleteRequested } };
    this.applications = this.applications.map((application) => (application.id === saved.id ? saved : application));
    if (this.selectedApplication?.id === saved.id) this.selectedApplication = saved;
    this.alertTilesCache = null;
  }

  setRecordStateFilter(filter: StudentRecordStateFilter): void {
    this.recordStateFilter = filter;
  }

  recordStateCount(filter: StudentRecordStateFilter): number {
    return this.applications.filter((application) => this.matchesRecordState(application, filter)).length;
  }

  resetFilters(): void {
    this.activeFilter = 'all';
    this.recordStateFilter = 'all';
    this.monthCategory = '';
    this.monthCategoryIdsCache = null;
    this.schoolFilter = '';
    this.visaFilter = 'all';
    this.consultantFilter = '';
    this.startFilter = '';
    this.paymentFilter = '';
    this.search = '';
  }

  /**
   * A student who has not started yet and whose order still misses information. Students at school or finished, and
   * cancelled orders, are done (user decision 2026-12-03): no 资料待补 for them.
   */
  needsInfo(application: StudentApplicationDTO): boolean {
    return !this.isSettled(application) && this.completion(application) < 100;
  }

  /** 已入学, 已完成 or 已取消: shown as done, with no reminders or checks. */
  isSettled(application: StudentApplicationDTO): boolean {
    return ['已入学', '已完成', '已取消'].includes(application.status);
  }

  private matchesStart(application: StudentApplicationDTO, filter: string): boolean {
    if (!filter) return true;
    const start = application.startDate?.slice(0, 10) ?? '';
    if (filter === 'none') return !start;
    if (!start) return false;
    if (filter === 'upcoming') return start > this.todayInput() && !['已取消', '保留'].includes(application.status);
    if (filter === 'next-30') return start > this.todayInput() && start <= this.daysFromToday(30) && !['已取消', '保留'].includes(application.status);
    const month = filter === 'this-month' ? localMonth(new Date()) : filter === 'next-month' ? this.nextMonth() : filter;
    return start.slice(0, 7) === month;
  }

  /**
   * 导出当前列表 (user request 2026-12-03): the orders as filtered now, as a CSV that Excel opens, for counting arrivals or
   * sending a school its list. Only what this employee can already see.
   */
  exportList(): void {
    const rows = this.filteredApplications;
    if (!rows.length) return;
    const header = ['订单号', '学生', '电话', '邮箱', '主顾问', '学校', '课程', '房型', '入学', '结束', '周数', '状态', '签证', '未收', '学生报价'];
    const lines = rows.map((application) => {
      const money = this.moneyLine(application);
      return [
        application.order?.orderNumber ?? '', application.studentName, application.studentPhone ?? '', application.studentEmail ?? '',
        this.employeeName(application.consultantUserId) || application.consultantName || '', application.schoolName ?? '',
        application.courseName ?? '', application.accommodationName ?? '', application.startDate?.slice(0, 10) ?? '',
        application.endDate?.slice(0, 10) ?? '', application.studyWeeks ?? '', application.status, this.visaStatusLabel(application),
        money.settled ? '已付清' : money.owing.map((item) => `${item.amount} ${studentCurrencyName(item.currency)}`).join(' + '),
        money.due != null ? `${money.due} ${studentCurrencyName(money.currency)}` : '',
      ];
    });
    const cell = (value: unknown) => {
      const text = String(value ?? '');
      return /[",\n\r]/.test(text) || /^[=+\-@]/.test(text) ? `"${text.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : text;
    };
    const csv = '\ufeff' + [header, ...lines].map((line) => line.map(cell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `学生订单-${this.filterTitle.replace(/[\\/:*?"<>|\s]+/g, '')}-${this.todayInput()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  trackStartMonth = (_: number, option: { month: string }): string => option.month;

  private nextMonth(): string {
    const today = new Date();
    return localMonth(new Date(today.getFullYear(), today.getMonth() + 1, 1));
  }

  private matchesPayment(application: StudentApplicationDTO, filter: AdminStudentApplicationsComponent['paymentFilter']): boolean {
    if (!filter) return true;
    const summaries = this.feeSummaries(application);
    if (filter === 'owing') return summaries.some((summary) => summary.remaining > 0);
    if (filter === 'overdue') {
      const today = this.todayInput();
      return summaries.some((summary) => summary.remaining > 0 && !!summary.nextDueDate && summary.nextDueDate.slice(0, 10) < today);
    }
    if (filter === 'overpaid') return summaries.some((summary) => (summary.overpaid ?? 0) > 0);
    return summaries.length > 0 && summaries.every((summary) => summary.remaining <= 0);
  }

  /** The months students start in, newest last, with how many orders each; for the 入学时间 filter. */
  get startMonthOptions(): Array<{ month: string; label: string; count: number }> {
    const counts = new Map<string, number>();
    for (const application of this.applications) {
      const month = application.startDate?.slice(0, 7);
      if (month) counts.set(month, (counts.get(month) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, count]) => ({ month, label: `${month.slice(0, 4)}年${Number(month.slice(5))}月入学`, count }));
  }

  startFilterCount(filter: string): number {
    return this.applications.filter((application) => this.matchesStart(application, filter)).length;
  }

  private static readonly FILTER_STORE = 'sida.orders.filters';
  private savedFilterKey = '';

  /** Keeps the list filters for the next visit (user decision 2026-12-03); the search and the 待办 pills are not kept. */
  private rememberFilters(): void {
    const value = JSON.stringify({
      state: this.recordStateFilter, school: this.schoolFilter, visa: this.visaFilter, consultant: this.consultantFilter,
      start: this.startFilter, payment: this.paymentFilter, view: this.viewMode,
    });
    if (value === this.savedFilterKey) return;
    this.savedFilterKey = value;
    try { localStorage.setItem(AdminStudentApplicationsComponent.FILTER_STORE, value); } catch { /* private mode */ }
  }

  private restoreFilters(): void {
    try {
      const saved = JSON.parse(localStorage.getItem(AdminStudentApplicationsComponent.FILTER_STORE) ?? 'null');
      if (!saved || typeof saved !== 'object') return;
      const states: StudentRecordStateFilter[] = ['all', 'not-enrolled', 'studying', 'finished', 'on-hold', 'cancelled'];
      const visas: StudentVisaFilter[] = ['all', 'not-started', 'in-progress', 'approved', 'not-required', 'rework'];
      if (states.includes(saved.state)) this.recordStateFilter = saved.state;
      if (visas.includes(saved.visa)) this.visaFilter = saved.visa;
      if (typeof saved.school === 'string') this.schoolFilter = saved.school;
      if (typeof saved.consultant === 'string') this.consultantFilter = saved.consultant;
      if (typeof saved.start === 'string' && /^(|upcoming|next-30|this-month|next-month|none|\d{4}-\d{2})$/.test(saved.start)) this.startFilter = saved.start;
      if (['', 'owing', 'overdue', 'paid', 'overpaid'].includes(saved.payment)) this.paymentFilter = saved.payment;
      if (saved.view === 'table' || saved.view === 'cards') this.viewMode = saved.view;
    } catch { /* nothing saved */ }
  }

  openCreate(): void {
    this.resetForm();
    this.editorOpen = true;
    this.markQuoteBaseline();
  }

  // ---------- 续费 (user decision 2026-12-04) ----------
  // 一键续费 fills a new order from the one it follows (same student, team and people; course and room as a starting point), then
  // the consultant checks it one step at a time: each step points at its part of the form and must be ticked, a tick falls off when
  // that part changes afterwards, and the order cannot be saved until every step is ticked.

  /** The order whose 续费 chooser is open, and its renewals that already exist (to avoid a second one by mistake). */
  renewChooser: StudentApplicationDTO | null = null;
  renewExisting: StudentApplicationDTO[] = [];
  /** The renewal being created. */
  renewal: { source: StudentApplicationDTO; kind: RenewalKind; checked: Partial<Record<RenewStepKey, string>>; open: RenewStepKey | null } | null = null;

  previousOrderNumber(application: StudentApplicationDTO): string {
    const id = application.order?.previousApplicationId;
    return this.applications.find((item) => item.id === id)?.order?.orderNumber ?? '上一张订单';
  }

  canRenew(application: StudentApplicationDTO): boolean {
    return !['已取消', '保留'].includes(application.status) && !!application.schoolId;
  }

  renewKindLabel(application: StudentApplicationDTO): string {
    const kind = application.order?.orderKind ?? application.orderKind;
    return kind === '在校续费' ? '在校续费' : kind === '再次报名' ? '再次报名' : application.order?.previousApplicationId ? '续费' : '';
  }

  openRenewChooser(application: StudentApplicationDTO): void {
    this.renewExisting = this.applications.filter((item) => item.order?.previousApplicationId === application.id && item.status !== '已取消');
    this.renewChooser = application;
  }

  startRenewal(kind: RenewalKind): void {
    const source = this.renewChooser;
    this.renewChooser = null;
    if (!source) return;
    this.resetForm();
    const order = source.order ?? {};
    this.applicationForm.patchValue({
      enrollmentType: source.enrollmentType,
      email: source.studentEmail ?? '',
      phoneNumber: source.studentPhone ?? '',
      firstName: source.studentFirstName,
      lastName: source.studentLastName,
      enrollmentDate: this.todayInput(),
      schoolId: source.schoolId,
      status: '已注册',
      visaStatus: '未确认',
      // 学生能看到 is ticked again for each order (user request 2026-12-05), so a renewal starts with nothing shown.
      studentHiddenSections: STUDENT_SECTIONS.map((section) => section.key),
      internalNotes: `${kind}，接 ${order.orderNumber ?? '上一张订单'}`,
      consultantName: source.consultantName ?? '',
      consultantUserId: source.consultantUserId ?? '',
      assistantUserId: source.assistantUserId ?? '',
    });
    this.orderGroup.patchValue({
      studentProfileId: order.studentProfileId ?? '',
      country: order.country ?? '',
      previousApplicationId: source.id,
      orderKind: kind,
      quoteCurrencyCode: order.quoteCurrencyCode || 'USD',
      noAccommodation: !!order.noAccommodation,
      stayAddress: order.noAccommodation ? order.stayAddress ?? '' : '',
    }, { emitEvent: false });
    this.profileLabel = order.studentProfileName ?? '';
    this.setRequired('lastName', !!source.studentLastName?.trim());
    this.setRequired('phoneNumber', !!source.studentPhone?.trim());
    this.membersArray.clear();
    source.members.forEach((member) => this.addMember(member));
    this.applicationForm.controls.enrollmentType.setValue(source.enrollmentType);
    // The last course and room of each person, as a starting point; 在校续费 starts the Sunday after the previous end, and the weeks
    // are left empty so the consultant types what the student renews.
    const start = kind === '在校续费' ? this.sundayAfter(source.endDate) : '';
    const lastPer = (plans: StudentApplicationPlanDTO[]) => [...new Map([...plans]
      .sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? ''))
      .map((plan) => [plan.participantKey || 'primary', plan] as const)).values()];
    this.coursePlansArray.clear();
    this.accommodationPlansArray.clear();
    const courses = lastPer(source.coursePlans);
    const rooms = lastPer(source.accommodationPlans);
    (courses.length ? courses : [undefined]).forEach((plan) => this.addRenewalPlan('course', plan, start));
    rooms.forEach((plan) => this.addRenewalPlan('accommodation', plan, start));
    this.applicationForm.markAsDirty();
    this.renewal = { source, kind, checked: {}, open: null };
    this.editorOpen = true;
    this.loadQuoteSource(source.schoolId);
    this.markQuoteBaseline();
    if (order.studentProfileId) {
      this.finance.getProfile(order.studentProfileId).subscribe({
        next: (profile) => {
          if (this.renewal?.source === source && profile.birthDate) this.setProfileBirthDate(profile.birthDate.slice(0, 10));
        },
        error: () => undefined,
      });
    }
    setTimeout(() => this.goToRenewStep(this.renewCurrent?.key ?? 'school'));
  }

  private addRenewalPlan(kind: 'course' | 'accommodation', plan: StudentApplicationPlanDTO | undefined, start: string): void {
    this.addPlan(kind, { key: this.newKey(kind), participantKey: plan?.participantKey || 'primary', name: plan?.name ?? '', startDate: start || undefined } as StudentApplicationPlanDTO);
    const added = (kind === 'course' ? this.coursePlansArray : this.accommodationPlansArray).at(-1);
    added.controls.weeks.setValue(null as unknown as number);
    this.syncPlanEnd(added);
    if (kind === 'course') this.courseDates.set(added.controls.key.value, { start: added.controls.startDate.value, weeks: 0 });
  }

  /** The first Sunday after a stay ends (it ends on a Saturday, so usually the next day). */
  private sundayAfter(end?: string | null): string {
    if (!end) return '';
    const day = new Date(`${end.slice(0, 10)}T00:00:00`);
    do day.setDate(day.getDate() + 1); while (day.getDay() !== 0);
    return this.localDate(day);
  }

  private daysBetween(from: string, to: string): number {
    return Math.round((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86400000);
  }

  private planLines(plans: StudentPlanFormGroup[], kind: 'course' | 'accommodation'): { lines: string[]; missing: string[]; unlisted: string[] } {
    const what = kind === 'course' ? '课程' : '房型';
    const lines: string[] = [];
    const missing = new Set<string>();
    const unlisted: string[] = [];
    const many = this.membersArray.length > 0;
    const library: { name: string }[] = kind === 'course' ? this.libraryCourses : this.libraryRooms;
    for (const plan of plans) {
      const c = plan.controls;
      const person = this.participantOptions.find((item) => item.key === (c.participantKey.value || 'primary'))?.name ?? '';
      const weeks = Number(c.weeks.value) || 0;
      const name = c.name.value?.trim() ?? '';
      if (!name) missing.add(what);
      // A name from the previous school that this school does not list (after 换学校): must be picked again where prices apply.
      else if (library.length && !library.some((item) => item.name === name)) {
        unlisted.push(name);
        if (this.legacyPlanName(plan, kind)) missing.add(`按这所学校重新选${what}`);
      }
      if (!c.startDate.value) missing.add('开始日期');
      if (weeks < 1) missing.add('周数');
      lines.push(`${many && person ? person + '：' : ''}${c.name.value?.trim() || `未选${what}`}，${c.startDate.value ? chineseDate(c.startDate.value) + ' 开始' : '未填开始日期'}，${weeks ? weeks + ' 周' : '未填周数'}${c.endDate.value ? '，到 ' + chineseDate(c.endDate.value) : ''}`);
    }
    return { lines, missing: [...missing], unlisted };
  }

  /** Worked out once per change, not once per template binding. */
  private renewCache: { key: unknown[]; steps: RenewStep[] } | null = null;
  private renewVersion = 0;

  /** The steps of a new renewal, in order, with what to look at and what still blocks the tick. */
  get renewSteps(): RenewStep[] {
    if (!this.renewal) return [];
    const key = [this.applicationForm.value, this.systemQuote, this.renewVersion, this.schools.length, this.referralAgents.length, this.renewal];
    if (this.renewCache && key.every((part, i) => part === this.renewCache!.key[i])) return this.renewCache.steps;
    const steps = this.computeRenewSteps();
    this.renewCache = { key, steps };
    return steps;
  }

  private computeRenewSteps(): RenewStep[] {
    const renewal = this.renewal;
    if (!renewal) return [];
    const { source, kind } = renewal;
    const value = this.applicationForm.getRawValue();
    const order = this.orderGroup.getRawValue();
    const schoolName = this.schools.find((school) => school.id === value.schoolId)?.name ?? '';
    const moved = !!value.schoolId && value.schoolId !== source.schoolId;
    const steps: RenewStep[] = [];
    steps.push({
      key: 'school', label: '学校',
      summary: schoolName ? `${schoolName}${moved ? `（上一段在 ${source.schoolName}，这次换学校）` : '（和上一段同一所学校）'}` : '还没选学校',
      hint: moved && kind === '在校续费' ? '换学校：新学校通常要重新办 SSP，学生怎么过去也要安排（以学校要求为准）。' : '续到别的学校，就在“报名学校”里换。',
      problem: schoolName ? '' : '请先选学校',
      signature: value.schoolId ?? '',
    });
    const people = this.participantOptions.map((person) => person.name || '未填姓名');
    steps.push({
      key: 'people', label: '人员',
      summary: `这次续费的人：${people.join('、')}`,
      hint: '个人信息沿用学生档案。同行人有人不续就删掉，新加的人在“报名人员”里加。',
      problem: '',
      signature: JSON.stringify(people),
    });
    const course = this.planLines(this.coursePlansArray.controls, 'course');
    const firstStart = this.earliestCourseStart();
    const previousEnd = source.endDate?.slice(0, 10) ?? '';
    let dateProblem = '';
    let dateHint = kind === '在校续费' ? '开始日期默认接上一段（上一段结束后的周日），学生要换课程就在这里换。' : '老学员再来：按学生这次的日期填。';
    if (firstStart && previousEnd) {
      const gap = this.daysBetween(previousEnd, firstStart);
      if (gap <= 0) dateProblem = `开始日期和上一段重叠了（上一段 ${chineseDate(previousEnd)} 结束）`;
      else if (kind === '在校续费' && gap > 1) dateHint = `和上一段（${chineseDate(previousEnd)} 结束）之间空了 ${gap - 1} 天，请确认这几天学生住哪里、学校是否知道。`;
    }
    if (firstStart && !isSunday(firstStart)) dateHint += ' 开始日期不是周日，请确认学校同意。';
    if (course.unlisted.length) dateHint += ` 「${course.unlisted.join('、')}」不在这所学校的课程表里，请确认。`;
    steps.push({
      key: 'course', label: '课程和日期',
      summary: course.lines.join('；') || '还没有课程',
      hint: dateHint,
      problem: course.missing.length ? `还没填：${course.missing.join('、')}` : dateProblem,
      signature: JSON.stringify(this.coursePlansArray.getRawValue().map((plan) => [plan.participantKey, plan.name, plan.startDate, plan.weeks])),
    });
    const room = this.planLines(this.accommodationPlansArray.controls, 'accommodation');
    const sameRoom = kind === '在校续费' && !moved && this.accommodationPlansArray.controls.some((plan) =>
      source.accommodationPlans.some((before) => before.name === plan.controls.name.value));
    const weeksDiffer = this.accommodationPlansArray.controls.some((plan) => {
      const courseOfPerson = this.firstCourseOf(plan.controls.participantKey.value);
      return !!courseOfPerson && Number(plan.controls.weeks.value) > 0 && Number(courseOfPerson.controls.weeks.value) > 0 &&
        Number(plan.controls.weeks.value) !== Number(courseOfPerson.controls.weeks.value);
    });
    const stay = order.stayAddress?.trim();
    if (this.walkIn) steps.push({
      key: 'room', label: '住宿',
      summary: `${WALK_IN_NAME}${stay ? `，住 ${stay}` : '，住在哪里还没填'}`,
      hint: '要住学校宿舍就取消勾选“走读”，再选房型。',
      problem: '',
      signature: JSON.stringify(['walk-in', stay ?? '']),
    });
    else steps.push({
      key: 'room', label: '住宿',
      summary: room.lines.join('；') || '这次不订学校住宿',
      hint: [room.unlisted.length ? `「${room.unlisted.join('、')}」不在这所学校的房型表里，请确认。` : '', weeksDiffer ? '住宿周数和课程周数不一样，请确认。' : '', sameRoom ? '和上一段同一房型；学校不一定能保留原来的房间。' : '',
        '换房型就在这里改；不住学校宿舍就勾“走读”。'].filter(Boolean).join(' '),
      problem: room.missing.length ? `还没填：${room.missing.join('、')}` : '',
      signature: JSON.stringify(this.accommodationPlansArray.getRawValue().map((plan) => [plan.participantKey, plan.name, plan.startDate, plan.weeks])),
    });
    const quote = order.quoteAmount == null || `${order.quoteAmount}` === '' ? null : Number(order.quoteAmount);
    const currency = this.currencyName(order.quoteCurrencyCode || 'USD');
    const plan = this.applicationForm.controls.feePlan.getRawValue();
    const deposit = Number(plan.deposit) || 0;
    const due = plan.balanceDue || this.defaultBalanceDue;
    steps.push({
      key: 'fees', label: '费用',
      summary: quote == null ? '还没填学生报价' : `学生报价 ${quote.toLocaleString()} ${currency}${deposit ? `，定金 ${deposit.toLocaleString()}，尾款 ${(this.balanceAmount ?? 0).toLocaleString()}` : '，一次付清'}${due ? `，截止 ${chineseDate(due)}` : ''}`,
      hint: this.systemQuote?.total != null ? `系统按学校网页价格算的是 ${this.systemQuote.total.toLocaleString()}，老学员已按免注册费算（学校另有规定的以学校为准）。` : '系统算不了价，请按学校报价单填写。',
      problem: quote == null ? '请填学生报价' : this.quoteDiffers && !order.quoteDifferenceReason?.trim() ? '和系统报价不一样，请写原因' : '',
      signature: JSON.stringify([order.quoteAmount, order.quoteCurrencyCode, plan.deposit, plan.depositCurrency, plan.depositDue, plan.balanceDue, this.feeItemsArray.length]),
    });
    steps.push({
      key: 'visa', label: '签证',
      summary: `签证状态：${value.visaStatus || '未确认'}`,
      hint: kind === '再次报名' ? '重新入境：按这次的停留时间准备签证。' : moved
        ? '换学校通常要在新学校重新办 SSP，签证延期按停留时间办，以学校和移民局要求为准。'
        : '在学校续读：签证延期和 SSP 一般由学校代办、到校交费，以学校要求为准。',
      problem: '',
      signature: value.visaStatus ?? '',
    });
    // 推荐来源 (user request 2026-12-05): every renewal names it, 无推荐人 included.
    const before = source.order ?? {};
    const agentName = (id?: string | null, fallback?: string | null) => this.referralAgents.find((agent) => agent.id === id)?.name ?? fallback ?? '';
    const beforeWho = before.referralAgentId ? `代理 ${agentName(before.referralAgentId, before.referrerName)}`
      : before.referrerName || before.referrerProfileId ? `推荐人 ${before.referrerName ?? ''}` : before.noReferrer ? '无推荐人' : '没写推荐来源';
    const nowWho = this.referralSource === 'none' ? '无推荐人'
      : this.referralSource === 'agent' ? `代理 ${agentName(order.referralAgentId) || '（还没选）'}`
      : this.referralSource === 'person' ? `推荐人 ${this.referrerLabel || order.referrerName?.trim() || '（还没选）'}` : '还没选';
    const fee = (value: unknown) => value != null && `${value}` !== '' ? `，推荐费 ¥${value}` : '';
    steps.push({
      key: 'referral', label: '推荐来源',
      summary: `上一单：${beforeWho}${fee(before.referralFee)}；这次：${nowWho}${fee(order.referralFee)}`,
      hint: '续费一般不再付推荐费，选“无推荐人”；这次也要算给推荐人或代理的，选对应的来源并填推荐费。',
      problem: this.referralProblem(),
      signature: JSON.stringify([this.referralSource, order.referralAgentId, order.referrerProfileId, order.referrerName, order.referralFee]),
    });
    // 学生能看到 (user request 2026-12-05): ticked by hand for each order; a renewal starts with nothing shown.
    const shown = STUDENT_SECTIONS.filter((section) => this.sectionShown(section.key)).map((section) => section.label);
    steps.push({
      key: 'visible', label: '学生能看到',
      summary: shown.length ? `学生能看到：${shown.join('、')}` : '一项都没勾：学生只看到学校、日期和申请进度',
      hint: '每一项确认没问题再勾；不沿用上一单的设置。签证进度学生看不到。',
      problem: '',
      signature: JSON.stringify(value.studentHiddenSections ?? []),
    });
    return steps.map((step) => ({ ...step, done: renewal.checked[step.key] === step.signature }));
  }

  /** The step to check now: the first one not ticked. */
  get renewCurrent(): RenewStep | null {
    return this.renewSteps.find((step) => !step.done) ?? null;
  }

  /** The step shown open: the one picked (a done one, to look again), else the current one; a step whose tick fell off comes first. */
  get renewShown(): RenewStep | null {
    const steps = this.renewSteps;
    const current = steps.findIndex((step) => !step.done);
    const picked = steps.findIndex((step) => step.key === this.renewal?.open);
    if (picked >= 0 && (current < 0 || picked <= current)) return steps[picked];
    return current >= 0 ? steps[current] : null;
  }

  renewFocus(key: RenewStepKey): boolean {
    return !!this.renewal && this.renewShown?.key === key;
  }

  goToRenewStep(key: RenewStepKey): void {
    if (!this.renewal) return;
    this.renewal.open = key;
    const drawer = document.querySelector('.editor-drawer') as HTMLElement | null;
    const target = document.querySelector(`.editor-drawer [data-renew="${key}"]`) as HTMLElement | null;
    if (!drawer || !target) return;
    const header = drawer.querySelector(':scope > header') as HTMLElement | null;
    const top = target.getBoundingClientRect().top - drawer.getBoundingClientRect().top + drawer.scrollTop - (header?.offsetHeight ?? 0) - 12;
    drawer.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  tickRenewStep(step: RenewStep): void {
    if (!this.renewal || step.problem) return;
    this.renewal.checked[step.key] = step.signature;
    this.renewal.open = null;
    this.renewVersion++;
    const next = this.renewCurrent;
    if (next) setTimeout(() => this.goToRenewStep(next.key));
  }

  untickRenewStep(key: RenewStepKey): void {
    if (!this.renewal) return;
    delete this.renewal.checked[key];
    this.renewVersion++;
    this.goToRenewStep(key);
  }

  /** Steps not ticked yet; saving a new renewal waits for all of them. */
  get renewRemaining(): RenewStep[] {
    return this.renewSteps.filter((step) => !step.done);
  }

  /** 保存草稿 / 不保存 / 继续编辑 (user decision 2026-12-03), asked in the page: closing the editor, the 资料与付款 window or leaving. */
  leavePrompt: { kind: 'editor' | 'modal'; nextUrl?: string } | null = null;
  /** Where to go once the draft asked for in leavePrompt is saved. */
  private pendingLeaveUrl: string | null = null;

  closeEditor(): void {
    if (this.editorHasUnsaved) {
      this.leavePrompt = { kind: 'editor' };
      return;
    }
    if (this.windowForEditorOnly && this.modalHasUnsaved) {
      this.leavePrompt = { kind: 'modal' };
      return;
    }
    this.editorOpen = false;
    this.resetForm();
    this.dropEditorWindow();
    if (!this.selectedApplication) this.backHome();
  }

  /**
   * 编辑订单 shows the order's 费用付款 (payments, refunds, 付学校款), which work on selectedApplication: an editor opened from the
   * list selects its order too, and closing the editor lets it go again, so the list does not turn into the order window.
   */
  private windowForEditorOnly = false;
  /** The refund whose 登记退款 form opens with the window (from a 去登记退款 link or reminder). */
  refundToOpen = '';
  /** The 收款、退款和付学校款 part of 编辑订单 is open (it opens by itself when something there waits). */
  editorMoneyOpen = false;

  private dropEditorWindow(): void {
    if (!this.windowForEditorOnly) return;
    this.windowForEditorOnly = false;
    this.selectedApplication = null;
    this.closePaymentForm();
  }

  /** What waits in an order's money part, for the 编辑订单 bar: refunds and 付学校 for me, payments not confirmed yet. */
  editorMoneyBadges(application: StudentApplicationDTO): string[] {
    const waiting = this.moneyWaiting.get(application.id);
    const payments = (application.payments ?? []).filter((payment) => payment.reviewStatus === 'PendingReview').length;
    return [
      ...(waiting?.refunds.length ? [`${waiting.refunds.length} 待退款`] : []),
      ...(waiting?.schoolRequests.length ? [`${waiting.schoolRequests.length} 待付学校`] : []),
      ...(payments ? [`${payments} 笔付款待确认`] : []),
    ];
  }

  /** Closes the 资料、付款与提醒 window, asking first when a receipt or a file is half entered; from 我的待办 that goes back there. */
  closeWindow(): void {
    if (this.modalHasUnsaved) {
      this.leavePrompt = { kind: 'modal' };
      return;
    }
    this.selectedApplication = null;
    this.backHome();
  }

  /** Esc closes the 资料、付款与提醒 window, unless a file preview or a question is open on top of it. */
  @HostListener('document:keydown.escape')
  closeWindowOnEscape(): void {
    if (!this.selectedApplication || this.editorOpen || this.leavePrompt || document.querySelector('app-file-preview, mat-dialog-container')) return;
    this.closeWindow();
  }

  /** Back to 我的待办 when the order was opened from there; otherwise nothing. */
  backHome(force = false): void {
    if (!this.returnHome && !force) return;
    this.returnHome = false;
    void this.router.navigate(['/admin']);
  }

  private get editorHasUnsaved(): boolean {
    return this.editorOpen && this.applicationForm.dirty && !this.saving;
  }

  private get modalHasUnsaved(): boolean {
    return !!this.selectedApplication
      && ((this.paymentFormOpen && (this.paymentForm.dirty || !!this.selectedPaymentFile)) || !!this.selectedFile || this.documentForm.dirty);
  }

  /** The record editor, or a receipt or file form, holds edits that are not saved yet. */
  get hasUnsavedChanges(): boolean {
    return this.editorHasUnsaved || this.modalHasUnsaved;
  }

  /** The router guard asks here instead of window.confirm. */
  blockLeave(nextUrl: string): void {
    this.leavePrompt = { kind: this.editorHasUnsaved ? 'editor' : 'modal', nextUrl };
  }

  leaveSave(): void {
    this.pendingLeaveUrl = this.leavePrompt?.nextUrl ?? null;
    this.leavePrompt = null;
    this.submitApplication();
  }

  leaveDiscard(): void {
    const prompt = this.leavePrompt;
    this.leavePrompt = null;
    if (this.editorOpen) {
      this.editorOpen = false;
      this.resetForm();
      this.dropEditorWindow();
      if (!this.selectedApplication && !prompt?.nextUrl) this.backHome();
    }
    if (prompt?.kind === 'modal' || prompt?.nextUrl) {
      this.selectedFile = null;
      this.closePaymentForm();
      this.documentForm.reset({ documentType: '学生报价单', displayName: '', isVisibleToStudent: true });
      if (prompt?.kind === 'modal') {
        this.selectedApplication = null;
        if (!prompt.nextUrl) this.backHome();
      }
    }
    if (prompt?.nextUrl) void this.router.navigateByUrl(prompt.nextUrl);
  }

  /** 保存并提交审核 / 保存并同步给学生 (user decision 2026-12-03): saves the draft, then the 同步 step with its change list. */
  saveAndSend(): void {
    this.submitApplication('sync');
  }

  /** The editor's second button: whoever reviews this order syncs it, others submit it. */
  get editorReviewer(): boolean {
    if (this.canPublish) return true;
    if (this.isAssistant) return false;
    const current = this.editingId ? this.applications.find((item) => item.id === this.editingId) : null;
    return current ? this.canReview(current) : true;
  }

  /** Closing or reloading the tab with unsaved edits asks first (the router guard covers in-app navigation). */
  @HostListener('window:beforeunload', ['$event'])
  warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges) event.preventDefault();
  }


  submitApplication(then?: 'sync'): void {
    if (this.applicationForm.invalid || this.saving) {
      this.applicationForm.markAllAsTouched();
      if (!this.saving) {
        const controls = this.applicationForm.controls;
        const missing = ([['firstName', '学生姓名'], ['lastName', '护照姓名'], ['phoneNumber', '联系电话'], ['schoolId', '报名学校']] as const)
          .filter(([key]) => controls[key].invalid).map(([, label]) => label);
        this.notify(missing.length ? `请先填写：${missing.join('、')}` : '有内容没有填好，请检查标红的地方。');
        setTimeout(() => document.querySelector('.editor-drawer .mat-form-field-invalid')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      }
      return;
    }

    if (this.depositTooLarge) {
      this.notify('定金不能大于学生报价。');
      return;
    }
    // A new renewal is saved only after every step was checked (user decision 2026-12-04).
    const unchecked = this.renewal && !this.editingId ? this.renewRemaining : [];
    if (unchecked.length) {
      this.notify(`续费还有 ${unchecked.length} 项没核对：${unchecked.map((step) => step.label).join('、')}。请按上面的步骤逐项核对。`);
      this.goToRenewStep(unchecked[0].key);
      return;
    }
    const referralProblem = this.referralProblem();
    if (referralProblem) {
      this.notify(referralProblem);
      setTimeout(() => document.querySelector('.editor-drawer .order-money')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
      return;
    }
    // 学生能看到 is ticked by hand (user request 2026-12-05): a new order with nothing ticked is saved only after the consultant
    // confirms it (a renewal has its own step for it).
    if (!this.editingId && !this.renewal && !this.hiddenAllConfirmed && STUDENT_SECTIONS.every((section) => !this.sectionShown(section.key))) {
      void this.ask.confirm({
        title: '“学生能看到”一项都没勾',
        message: '学生登录后只看到学校、日期和申请进度。每一项确认没问题再勾；现在先不给看也可以，以后在订单里随时打开。',
        okText: '先不给看，保存',
        cancelText: '去勾选',
      }).then((ok) => {
        if (ok) {
          this.hiddenAllConfirmed = true;
          this.submitApplication(then);
        } else {
          document.querySelector('.editor-drawer .student-sections')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      });
      return;
    }
    const reasonFor = this.changeReasonNeeded;
    if (reasonFor && !this.applicationForm.controls.changeReason.value?.trim()) {
      this.changeReasonAsked = true;
      this.notify(`改了${reasonFor}，请在保存按钮上方写一句修改原因。`);
      setTimeout(() => (document.querySelector('.editor-drawer .change-reason-field input') as HTMLInputElement | null)?.focus());
      return;
    }
    this.saving = true;
    const value = this.applicationForm.getRawValue();
    const members: StudentApplicationMemberDTO[] = (value.members ?? []).map((member) => ({
      key: member.key!,
      name: member.name!.trim(),
      relationship: member.relationship?.trim() || undefined,
      phoneNumber: member.phoneNumber?.trim() || undefined,
      email: member.email?.trim() || undefined,
      birthDate: member.birthDate || null,
    }));
    const coursePlans = this.planPayload(value.coursePlans ?? []);
    const accommodationPlans = this.planPayload(value.accommodationPlans ?? []);
    const feeItems = this.collectFeeItems();
    const requestedDocuments: StudentRequestedDocumentDTO[] = (value.requestedDocuments ?? []).map((request) => ({
      key: request.key || this.newKey('request'),
      documentType: request.documentType,
      note: request.note?.trim() || undefined,
    }));
    const common = {
      feeItems,
      requestedDocuments,
      consultantName: value.consultantName || undefined,
      consultantUserId: value.consultantUserId || undefined,
      assistantUserId: value.assistantUserId || undefined,
      email: value.email || undefined,
      phoneNumber: value.phoneNumber || undefined,
      enrollmentType: value.enrollmentType!,
      enrollmentDate: value.enrollmentDate || undefined,
      visaStatus: value.visaStatus!,
      members,
      coursePlans,
      accommodationPlans,
      firstName: value.firstName!,
      lastName: value.lastName || undefined,
      schoolId: value.schoolId!,
      status: value.status!,
      studentVisibleNotes: value.studentVisibleNotes || undefined,
      studentHiddenSections: value.studentHiddenSections ?? [],
      internalNotes: value.internalNotes || undefined,
      order: this.orderPayload(),
    };

    const request = this.editingId
      ? this.applicationService.update(this.editingId, { ...common, changeReason: value.changeReason?.trim() || undefined } as UpdateStudentApplicationDTO)
      : this.applicationService.create({
          ...common,
        } as CreateStudentApplicationDTO);

    request.subscribe({
      next: (saved) => {
        if (saved?.id) this.uploadPendingQuote(saved.id);
        this.notify(this.editingId
          ? `已保存。学生还看不到，${saved && this.canReview(saved) ? '点“同步到学生账号”' : '点“提交审核”'}就行`
          : `订单已建立。学生还看不到，${saved && this.canReview(saved) ? '点“同步到学生账号”' : '点“提交审核”'}就行`);
        this.editorOpen = false;
        this.resetForm();
        const next = this.pendingLeaveUrl;
        this.pendingLeaveUrl = null;
        this.loadApplications(true);
        if (next) {
          void this.router.navigateByUrl(next);
        } else if (saved?.id) {
          // The next step is syncing it to the student: open the order's window at its 同步 card (user request 2026-12-03).
          this.selectApplication(saved, 'sync');
          if (then === 'sync') void this.syncToStudent(saved);
        } else {
          this.dropEditorWindow();
        }
      },
      error: (error) => {
        this.saving = false;
        const message = this.errorMessage(error);
        if (message.includes('修改原因')) {
          this.changeReasonAsked = true;
          setTimeout(() => (document.querySelector('.editor-drawer .change-reason-field input') as HTMLInputElement | null)?.focus());
        }
        this.notify(message);
      },
    });
  }

  /** The fee items to save: 定金 / 尾款 (or 全款) from the quote, then every other fee line. */
  private collectFeeItems(): StudentFeeItemDTO[] {
    const value = this.applicationForm.getRawValue();
    return [...this.feePlanItems(), ...(value.feeItems ?? [])
      .filter((fee) => !!fee.name?.trim() || fee.amount != null)
      .map((fee) => ({
        key: fee.key || this.newKey('fee'),
        name: fee.name?.trim() ?? '',
        amount: Number(fee.amount ?? 0),
        currencyCode: fee.currencyCode || 'CNY',
        dueDate: fee.dueDate || undefined,
        note: fee.note?.trim() || undefined,
      }))];
  }

  private feeText(items: StudentFeeItemDTO[]): string {
    return items.map((item) => `${item.name}|${Number(item.amount) || 0}|${item.currencyCode}|${item.dueDate?.slice(0, 10) ?? ''}`).join(';');
  }

  private earliestCourseStart(): string {
    return [...this.coursePlansArray.controls, ...this.accommodationPlansArray.controls]
      .map((plan) => plan.controls.startDate.value).filter(Boolean).sort()[0] ?? '';
  }

  /** What the server will ask a 修改原因 for (改期, 应付费用, 学生报价, 推荐费), worked out before saving; '' when nothing. */
  get changeReasonNeeded(): string {
    const original = this.editingOriginal;
    if (!this.editingId || !original) return '';
    const order = this.orderGroup.getRawValue();
    const changed: string[] = [];
    if (original.start && this.earliestCourseStart() !== original.start) changed.push('入学日期');
    if (this.feeText(this.collectFeeItems()) !== original.fees) changed.push('应付费用');
    const quote = order.quoteAmount == null || `${order.quoteAmount}` === '' ? null : Number(order.quoteAmount);
    if (original.quote != null && quote !== original.quote) changed.push('学生报价');
    const referral = order.referralFee == null || `${order.referralFee}` === '' ? null : Number(order.referralFee);
    if (original.referral != null && referral !== original.referral) changed.push('推荐费');
    return changed.join('、');
  }

  edit(application: StudentApplicationDTO): void {
    this.resetForm();
    if (this.selectedApplication?.id !== application.id) {
      this.closePaymentForm();
      this.selectedApplication = application;
      this.windowForEditorOnly = true;
    }
    this.editorMoneyOpen = this.editorMoneyBadges(application).length > 0;
    this.editingId = application.id;
    this.editingHasStudentAccount = application.hasStudentAccount;
    this.applicationForm.patchValue({
      enrollmentType: application.enrollmentType,
      email: application.studentEmail,
      phoneNumber: application.studentPhone ?? '',
      firstName: application.studentFirstName,
      lastName: application.studentLastName,
      enrollmentDate: this.dateInput(application.enrollmentDate ?? application.createdAt),
      schoolId: application.schoolId,
      status: application.status,
      visaStatus: application.visaStatus || '未确认',
      studentVisibleNotes: application.studentVisibleNotes ?? '',
      studentHiddenSections: application.studentHiddenSections ?? [],
      internalNotes: application.internalNotes ?? '',
      consultantName: application.consultantName ?? '',
      consultantUserId: application.consultantUserId ?? '',
      assistantUserId: application.assistantUserId ?? '',
    });
    const order = application.order ?? {};
    this.orderGroup.patchValue({
      studentProfileId: order.studentProfileId ?? '',
      country: order.country ?? '',
      previousApplicationId: order.previousApplicationId ?? '',
      orderKind: order.orderKind ?? '',
      quoteAmount: order.quoteAmount ?? null,
      quoteCurrencyCode: order.quoteCurrencyCode ?? 'USD',
      quoteCnyAmount: order.quoteCnyAmount ?? null,
      quoteRateDate: order.quoteRateDate?.slice(0, 10) ?? '',
      referrerProfileId: order.referrerProfileId ?? '',
      referrerName: order.referrerProfileId ? '' : order.referrerName ?? '',
      referralFee: order.referralFee ?? null,
      referralFeePaid: !!order.referralFeePaid,
      cancelReason: order.cancelReason ?? '',
      holdUntil: order.holdUntil?.slice(0, 10) ?? '',
      schoolPending: !!order.schoolPending,
      systemQuoteAmount: order.systemQuoteAmount ?? null,
      quoteDifferenceReason: order.quoteDifferenceReason ?? '',
      referralAgentId: order.referralAgentId ?? '',
      noReferrer: !!order.noReferrer,
      noAccommodation: !!order.noAccommodation,
      stayAddress: order.stayAddress ?? '',
    }, { emitEvent: false });
    this.referralSource = this.savedReferralSource(order);
    this.editingOrderNumber = order.orderNumber ?? '';
    this.savedReferralFeePaid = !!order.referralFeePaid;
    this.savedAgentSettled = !!order.referralAgentId && !!order.agentSettled;
    this.savedReferrerName = order.referrerName ?? '';
    this.profileLabel = order.studentProfileName ?? '';
    this.referrerLabel = order.referrerProfileId ? order.referrerName ?? '' : '';
    this.loadedQuoteKey = `${Number(order.quoteAmount ?? NaN)}|${order.quoteCurrencyCode || 'USD'}`;
    this.feeItemsArray.clear();
    this.loadFeePlan(application);
    this.requestedDocumentsArray.clear();
    (application.requestedDocuments ?? []).forEach((request) => this.addRequest(request));
    this.membersArray.clear();
    application.members.forEach((member) => this.addMember(member));
    this.applicationForm.controls.enrollmentType.setValue(application.enrollmentType);
    this.coursePlansArray.clear();
    (application.coursePlans.length ? application.coursePlans : [undefined]).forEach((plan) => this.addPlan('course', plan));
    this.accommodationPlansArray.clear();
    if (!order.noAccommodation) {
      (application.accommodationPlans.length ? application.accommodationPlans : [undefined]).forEach((plan) => this.addPlan('accommodation', plan));
    }
    // Orders imported from the finance sheet may have no passport spelling or phone yet: they can still be saved (user request
    // 2026-12-03); a value that exists cannot be cleared.
    this.setRequired('lastName', !!application.studentLastName?.trim());
    this.setRequired('phoneNumber', !!application.studentPhone?.trim());
    this.editingOriginal = {
      start: this.earliestCourseStart(),
      fees: this.feeText(this.collectFeeItems()),
      quote: order.quoteAmount ?? null,
      referral: order.referralFee ?? null,
    };
    this.applicationForm.markAsPristine();
    this.editorOpen = true;
    if (application.schoolId) this.loadQuoteSource(application.schoolId);
    this.markQuoteBaseline();
    const profileId = application.order?.studentProfileId;
    if (profileId) {
      this.finance.getProfile(profileId).subscribe({
        next: (profile) => {
          if (this.editingId === application.id && profile.birthDate) this.setProfileBirthDate(profile.birthDate.slice(0, 10));
        },
        error: () => undefined,
      });
    }
  }

  private setRequired(control: 'lastName' | 'phoneNumber', required: boolean): void {
    const field = this.applicationForm.controls[control];
    field.setValidators(required ? Validators.required : null);
    field.updateValueAndValidity({ emitEvent: false });
  }

  resetForm(): void {
    this.renewal = null;
    this.loadedFeePlan = null;
    this.loadedQuoteKey = null;
    this.quoteBaselineKey = null;
    this.systemQuoteReplaced = null;
    this.quoteRequestSchoolId = '';
    this.profileBirthDate = '';
    this.editingId = null;
    this.editingHasStudentAccount = false;
    this.editingOriginal = null;
    this.changeReasonAsked = false;
    this.saving = false;
    this.setRequired('lastName', true);
    this.setRequired('phoneNumber', true);
    this.applicationForm.reset({
      enrollmentType: '单人报名',
      enrollmentDate: this.todayInput(),
      status: '已注册',
      visaStatus: '未确认',
      consultantName: '',
      consultantUserId: '',
      assistantUserId: '',
      order: { quoteCurrencyCode: 'USD', referralFeePaid: false, noReferrer: false, noAccommodation: false, stayAddress: '' },
      // A new order shows the student nothing until the consultant ticks each part (user request 2026-12-05).
      studentHiddenSections: STUDENT_SECTIONS.map((section) => section.key),
    });
    this.referralSource = '';
    this.hiddenAllConfirmed = false;
    this.editingOrderNumber = '';
    this.savedReferralFeePaid = false;
    this.savedAgentSettled = false;
    this.savedReferrerName = '';
    this.profileLabel = '';
    this.referrerLabel = '';
    this.feeItemsArray.clear();
    this.applicationForm.controls.feePlan.reset();
    this.pendingQuoteFile = null;
    this.editingQuoteFiles = [];
    this.requestedDocumentsArray.clear();
    this.membersArray.clear();
    this.coursePlansArray.clear();
    this.accommodationPlansArray.clear();
    this.addPlan('course');
    this.addPlan('accommodation');
  }

  completion(application: StudentApplicationDTO): number {
    const fields = [
      application.studentName,
      application.studentEmail,
      application.schoolName,
      application.coursePlans.length,
      application.accommodationPlans.length || application.order?.noAccommodation,
      application.startDate,
      application.endDate,
      application.studentVisibleNotes,
    ];
    return Math.round((fields.filter((value) => !!value).length / fields.length) * 100);
  }

  studentInitial(application: StudentApplicationDTO): string {
    return (application.studentFirstName || application.studentLastName || application.studentName || '学').trim().slice(0, 1).toUpperCase();
  }

  visibleDocumentCount(application: StudentApplicationDTO): number {
    return application.documents.filter((document) => document.isVisibleToStudent).length;
  }

  paymentDocumentCount(application: StudentApplicationDTO): number {
    return application.documents.filter((document) => ['付款凭证', '账单', '学校账单/学生发票'].includes(document.documentType)).length;
  }

  documentChecklistComplete(application: StudentApplicationDTO, types: string[]): boolean {
    return (types.includes('付款凭证') && application.payments.length > 0) ||
      application.documents.some((document) => types.includes(document.documentType));
  }

  personCount(application: StudentApplicationDTO): number {
    return 1 + application.members.length;
  }

  documentIcon(document: StudentApplicationDocumentDTO): string {
    if (['付款凭证', '账单', '学校账单/学生发票'].includes(document.documentType)) return 'payments';
    if (['报价单', '学生报价单'].includes(document.documentType)) return 'request_quote';
    if (document.documentType === '入学通知书') return 'school';
    if (['护照首页', '签证材料', '签证结果', '签证文件'].includes(document.documentType)) return 'badge';
    if (document.documentType === '机票行程单') return 'flight';
    return 'description';
  }

  /** 合同已签 or the campus changed in the 学校资料 panel: show it on the order card without reloading. */
  onLibraryChanged(view: ApplicationLibraryDTO): void {
    const application = this.applications.find(item => item.id === view.applicationId);
    if (!application?.order) return;
    application.order.contractSignedAt = view.contractSignedAt;
    application.order.contractSignedByName = view.contractSignedByName;
    application.order.campus = view.campus;
  }

  selectApplication(application: StudentApplicationDTO, section?: OrderWindowSection): void {
    if (this.selectedApplication?.id !== application.id) this.windowOpenedAt = Date.now();
    this.windowForEditorOnly = false;
    this.serviceScrollTo = '';
    this.refundToOpen = '';
    this.selectedApplication = application;
    this.selectedFile = null;
    this.typeGuessed = false;
    this.closePaymentForm();
    this.documentForm.reset({ documentType: '学生报价单', displayName: '', isVisibleToStudent: true });
    if (section) this.jumpTo(section);
  }

  /**
   * Opens the window at a part and, from a 我的待办 chip (?item=), at the very line it is about (user request 2026-12-04, "点击这个
   * 跟进，就自动弹到订单里面对应这个跟进的内容，不用顾问自己去滑动找"): a 学生服务 item scrolls itself once the panel has loaded
   * (serviceScrollTo), a 提醒学员 item (remind-<kind>) is in this window already.
   */
  openAt(application: StudentApplicationDTO, section: OrderWindowSection, item: string): void {
    if (section === 'service' && /^[a-z0-9-]+$/.test(item)) {
      this.selectApplication(application);
      this.serviceScrollTo = item;
    } else if (section === 'follow-ups' && /^remind-[a-z]+$/.test(item)) {
      this.selectApplication(application);
      this.jumpTo(section, `order-${item}`);
    } else if (section === 'money' && /^(payment|refund|school-request|part)-[A-Za-z0-9-]+$/.test(item)) {
      // 审核与发布's 去登记退款 and 核对发票并付款: the very refund or 付学校申请 line (2026-12-04); a refund also opens its 登记退款
      // form for whoever can register it.
      this.selectApplication(application);
      if (item.startsWith('refund-')) this.refundToOpen = item.slice('refund-'.length);
      this.jumpTo(section, item);
    } else {
      this.selectApplication(application, section);
    }
  }

  /**
   * Scrolls the open editor to one of its steps (data-renew / data-fix: people, school, course, room, fees, visa, consultant, hold,
   * referral) and lights it up, for 异常待办's 去订单补… links (owner request 2026-12-05: "点击后，要能直接跳到对应订单，直接修改").
   */
  focusEditorPart(key: string): void {
    let tries = 0;
    const go = (): void => {
      const drawer = document.querySelector('.editor-drawer') as HTMLElement | null;
      const target = drawer?.querySelector(`[data-renew="${key}"], [data-fix="${key}"]`) as HTMLElement | null;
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

  /** A 收款 / 签证 / 入境 / 手机卡 chip on a row opens the window at that 提醒学员 line, where it is marked done. */
  openFollowUp(application: StudentApplicationDTO, kind: string): void {
    this.openAt(application, 'follow-ups', `remind-${kind}`);
  }

  /**
   * Refunds and 付学校申请 waiting for the signed-in employee (the owner, or one given that right), by order: the 待退款 and 待付学校
   * chips on the rows and the 费用付款 badge (user report 2026-12-04: after a refund notice the order list showed nothing to do).
   */
  moneyWaiting = new Map<string, { refunds: string[]; schoolRequests: string[] }>();

  private loadMoneyWaiting(): void {
    if (!this.moneyRights.refunds && !this.moneyRights.schoolPayments) return;
    this.moneyApi.queue().subscribe({
      next: (queue) => {
        const waiting = new Map<string, { refunds: string[]; schoolRequests: string[] }>();
        const entry = (id: string) => waiting.get(id) ?? waiting.set(id, { refunds: [], schoolRequests: [] }).get(id)!;
        if (this.moneyRights.refunds) for (const refund of queue.refunds) entry(refund.studentApplicationId).refunds.push(refund.id);
        if (this.moneyRights.schoolPayments) for (const request of queue.schoolPaymentRequests) entry(request.studentApplicationId).schoolRequests.push(request.id);
        this.moneyWaiting = waiting;
      },
      error: () => (this.moneyWaiting = new Map()),
    });
  }

  /**
   * Scrolls the 资料、付款与提醒 window to one of its parts (the section bar at its top, and links from 待办, 异常 and 审核), or to one
   * line in it (itemId), which then lights up a little longer.
   */
  jumpTo(section: OrderWindowSection, itemId = ''): void {
    // Right after the window opens (a link from 待办, 审核 or a row chip) the move is instant: a smooth scroll started while the window
    // and its panels still load stops short, and a background tab never runs it. Section-bar clicks later scroll smoothly.
    const behavior: ScrollBehavior = Date.now() - this.windowOpenedAt < 2500 ? 'auto' : 'smooth';
    let readerMoved = false;
    let watched: HTMLElement | null = null;
    const moved = () => (readerMoved = true);
    const events = ['wheel', 'touchmove', 'keydown'];
    const unwatch = () => events.forEach((name) => watched?.removeEventListener(name, moved));
    const place = (container: HTMLElement, target: HTMLElement, isItem: boolean): number => {
      if (section === 'sync' && !isItem) return 0;
      // Below the bar that stays on top (the parts, 编辑订单 and 关闭).
      const sticky = container.querySelector('.window-bar') as HTMLElement | null;
      const offset = target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - (sticky?.offsetHeight ?? 0) - 10;
      return Math.max(0, Math.round(offset));
    };
    let moves = 0;
    const move = (container: HTMLElement, target: HTMLElement, isItem: boolean): void => {
      const mine = ++moves;
      container.scrollTo({ top: place(container, target, isItem), behavior });
      // Parts above that are still loading push the line down: as they settle, finish the move (only the latest one).
      for (const delay of [800, 2000]) {
        window.setTimeout(() => {
          if (readerMoved || mine !== moves) return;
          const settled = place(container, target, isItem);
          if (Math.abs(container.scrollTop - settled) > 4) container.scrollTo({ top: settled, behavior });
        }, delay);
      }
    };
    let tries = 0;
    const go = (): void => {
      const container = document.querySelector('.document-modal') as HTMLElement | null;
      if (!container) return unwatch();
      if (!watched) {
        watched = container;
        events.forEach((name) => container.addEventListener(name, moved, { passive: true }));
      }
      const part = document.getElementById(`order-section-${section}`);
      const item = itemId ? document.getElementById(itemId) : null;
      if (itemId && !item) {
        // A line that a panel loads after the window opens (a refund, a 付学校申请): show its part meanwhile, then go on to the line
        // when it appears (up to about 10 s), unless the reader has started scrolling by then.
        if (tries === 0 && part) move(container, part, false);
        if (++tries < 70 && !readerMoved) window.setTimeout(go, 150);
        else unwatch();
        return;
      }
      const target = item ?? part;
      unwatch();
      if (!target) return;
      if (!readerMoved) move(container, target, !!item);
      if (item) {
        // Lines inside the money panels are other components, out of reach of this page's styles: light them up directly.
        const background = getComputedStyle(item).backgroundColor;
        item.animate?.([
          { backgroundColor: '#fff4d6', boxShadow: '0 0 0 3px #f59e0b' },
          { backgroundColor: '#fff4d6', boxShadow: '0 0 0 3px #f59e0b', offset: 0.6 },
          { backgroundColor: background, boxShadow: '0 0 0 3px transparent' },
        ], { duration: 3200, easing: 'ease-out' });
      } else {
        target.classList.add('flash');
        window.setTimeout(() => target.classList.remove('flash'), 1600);
      }
    };
    window.setTimeout(go, 60);
  }

  /** When the 资料、付款与提醒 window last opened: jumps right after it are instant (jumpTo). */
  private windowOpenedAt = 0;

  /** The parts of the window with a count or state for the section bar. */
  windowSections(application: StudentApplicationDTO): { key: OrderWindowSection; label: string; badge?: string; alert?: boolean }[] {
    const follow = this.actionableFollowUps(application).length;
    const owing = this.moneyLine(application).owing.length;
    const waitingPay = this.paymentCount(application, 'PendingReview');
    const red = this.isClosedOrAtSchool(application) ? 0 : application.order?.openChecks?.length ?? 0;
    const uploads = this.pendingUploads(application);
    const refunds = this.moneyWaiting.get(application.id)?.refunds.length ?? 0;
    return [
      ...(application.studentNotice?.pending ? [{ key: 'notice' as OrderWindowSection, label: '提醒学生', badge: '未发', alert: true }] : []),
      { key: 'follow-ups', label: '提醒', badge: follow ? `${follow}` : undefined, alert: follow > 0 },
      { key: 'money', label: '费用付款', badge: waitingPay ? `${waitingPay} 待确认` : refunds ? `${refunds} 待退款` : owing ? '未付清' : undefined, alert: owing > 0 || refunds > 0 },
      { key: 'service', label: '学生服务', badge: red ? `${red} 标红` : undefined, alert: red > 0 },
      { key: 'files', label: '文件', badge: uploads ? `${uploads} 待确认` : `${application.documents.length}`, alert: uploads > 0 },
      { key: 'school', label: '学校资料' },
    ];
  }

  /** The next amount the student owes, for a new payment: the earliest unpaid fee line not already covered by a payment waiting for confirmation. */
  nextPaymentDefaults(application: StudentApplicationDTO): { paymentType: string; amount: number | null; currencyCode: string } {
    const waiting = (currency: string) => (application.payments ?? [])
      .filter((payment) => payment.reviewStatus === 'PendingReview' && payment.currencyCode === currency)
      .reduce((sum, payment) => sum + payment.amount, 0);
    const open = (application.feeSummaries ?? [])
      .map((summary) => ({ summary, rest: Math.round((summary.remaining - waiting(summary.currencyCode)) * 100) / 100 }))
      .filter((item) => item.rest > 0.005)
      .sort((a, b) => (a.summary.nextDueDate ?? '9999').localeCompare(b.summary.nextDueDate ?? '9999'));
    const first = open[0];
    if (!first) return { paymentType: application.payments?.length ? '尾款' : '定金', amount: null, currencyCode: application.payments?.length ? application.order?.quoteCurrencyCode || 'CNY' : 'CNY' };
    const currency = first.summary.currencyCode;
    const item = (application.feeItems ?? []).find((fee) => fee.currencyCode === currency && (!first.summary.nextDueDate || (fee.dueDate ?? '').slice(0, 10) === first.summary.nextDueDate.slice(0, 10)));
    const name = item?.name ?? '';
    const type = name.includes('定金') ? '定金' : name.includes('尾款') ? '尾款' : name.includes('全款') ? '学费/住宿费' : this.paymentTypes.includes(name) ? name : '其他';
    const amount = Math.min(first.rest, first.summary.nextDueAmount ?? first.rest);
    return { paymentType: type, amount: Math.round(amount * 100) / 100, currencyCode: currency };
  }

  openPaymentForm(payment?: StudentPaymentDTO): void {
    if (!this.selectedApplication) return;
    this.editingPaymentId = payment?.id ?? null;
    this.selectedPaymentFile = null;
    // A new payment starts from what is due next and the account used last (user request 2026-12-03: 少填).
    const next = payment ? null : this.nextPaymentDefaults(this.selectedApplication);
    const lastAccount = payment ? '' : this.lastReceivingAccount();
    this.paymentForm.reset({
      payerName: payment?.payerName ?? this.selectedApplication.studentName,
      paymentType: payment?.paymentType ?? next?.paymentType ?? '定金',
      amount: payment?.amount ?? next?.amount ?? null,
      currencyCode: payment?.currencyCode ?? next?.currencyCode ?? 'CNY',
      paidAt: this.dateInput(payment?.paidAt) || this.todayInput(),
      paidTime: payment?.paidAt ? payment.paidAt.slice(11, 16) || '00:00' : nowParts().time,
      paymentMethod: payment?.paymentMethod ?? '微信支付',
      receivingAccount: payment?.receivingAccount ?? lastAccount,
      referenceNumber: payment?.referenceNumber ?? '',
      note: payment?.note ?? '',
      paidToSchool: payment?.paidToSchool ?? false,
      schoolNetAmount: payment?.schoolNetAmount ?? null,
    });
    this.sharedOpen = false;
    this.sharedParts = [];
    this.paymentFormOpen = true;
  }

  private lastReceivingAccount(): string {
    try {
      const name = localStorage.getItem('admin-last-receiving-account') ?? '';
      return this.receivingAccountNames.includes(name) ? name : '';
    } catch {
      return '';
    }
  }

  private rememberReceivingAccount(name?: string | null): void {
    try {
      if (name) localStorage.setItem('admin-last-receiving-account', name);
    } catch {
      /* private mode: nothing to remember */
    }
  }

  closePaymentForm(): void {
    this.paymentFormOpen = false;
    this.editingPaymentId = null;
    this.selectedPaymentFile = null;
    this.paymentBusyId = null;
  }

  onPaymentFilesSelected(files: File[]): void {
    if (files[0]) this.selectedPaymentFile = files[0];
  }

  submitPayment(confirmWarnings = false): void {
    if (!this.selectedApplication || this.paymentForm.invalid || this.paymentBusyId) {
      this.paymentForm.markAllAsTouched();
      return;
    }
    if (!this.editingPaymentId && !this.selectedPaymentFile) {
      this.notify('请上传付款截图或银行回单');
      return;
    }
    const shared = !this.editingPaymentId && this.sharedOpen && this.sharedParts.length > 0;
    if (shared && this.sharedParts.some((part) => !part.studentApplicationId || !(Number(part.amount) > 0))) {
      this.notify('同一笔转账的其他订单：请选好订单并填写每单金额');
      return;
    }

    const value = this.paymentForm.getRawValue();
    const paidToSchool = !!value.paidToSchool;
    const schoolNet = paidToSchool && value.schoolNetAmount != null && `${value.schoolNetAmount}` !== '' ? Number(value.schoolNetAmount) : undefined;
    if (schoolNet != null && schoolNet > Number(value.amount)) {
      this.notify('应付学校的金额不能大于学生付给学校的钱');
      return;
    }
    const request: StudentPaymentSubmissionDTO = {
      payerName: value.payerName!.trim(),
      paymentType: value.paymentType!,
      amount: Number(value.amount),
      currencyCode: value.currencyCode!,
      paidAt: `${value.paidAt!}T${value.paidTime || '00:00'}`,
      paymentMethod: value.paymentMethod!,
      receivingAccount: paidToSchool ? undefined : value.receivingAccount?.trim() || undefined,
      referenceNumber: value.referenceNumber?.trim() || undefined,
      note: value.note?.trim() || undefined,
      paidToSchool,
      schoolNetAmount: shared ? undefined : schoolNet,
      confirmWarnings,
    };
    const applicationId = this.selectedApplication.id;
    this.paymentBusyId = this.editingPaymentId ?? 'new';
    const operation: import('rxjs').Observable<unknown> = shared
      ? this.applicationService.submitSharedPayment(request, [
          { studentApplicationId: applicationId, paymentType: request.paymentType, amount: request.amount },
          ...this.sharedParts.map((part) => ({ studentApplicationId: part.studentApplicationId, paymentType: part.paymentType, amount: Number(part.amount) })),
        ], this.selectedPaymentFile!)
      : this.editingPaymentId
        ? this.applicationService.resubmitPayment(applicationId, this.editingPaymentId, request, this.selectedPaymentFile)
        : this.applicationService.submitPayment(applicationId, request, this.selectedPaymentFile!);
    operation.subscribe({
      next: () => {
        this.rememberReceivingAccount(request.receivingAccount);
        this.notify(this.editingPaymentId ? '付款资料已重新提交老板确认' : shared ? `这笔转账已分到 ${this.sharedParts.length + 1} 个订单，等老板确认` : '付款已提交老板确认');
        this.closePaymentForm();
        this.loadApplications(true);
      },
      error: (error) => {
        this.paymentBusyId = null;
        // 409 warnings (2026-12-03): 疑似重复收款 or 多收; the submitter reads them and may still submit.
        if (error?.status === 409 && error?.error?.code === 'warnings') {
          const warnings: string[] = error.error.warnings ?? [];
          void this.ask.confirm({
            title: '提交前请先核对',
            lines: warnings,
            message: '确认没有问题，仍要提交吗？这些提示会一起给老板看。',
            okText: '仍要提交',
          }).then((ok) => { if (ok) this.submitPayment(true); });
          return;
        }
        this.notify(this.errorMessage(error));
      },
    });
  }

  async confirmPayment(payment: StudentPaymentDTO): Promise<void> {
    if (!this.moneyRights.receipts || !this.selectedApplication || this.paymentBusyId) return;
    const currency = payment.currencyCode.toUpperCase();
    let cny: { cnyAmount: number; rateDate?: string; rateSource?: string } | undefined;
    if (payment.paidToSchool && currency === 'CNY') {
      if (!(await this.ask.confirm({ title: `确认学生已直接付给学校 ${studentMoney(payment.amount, currency)}？`, message: `会计入学生已付款，但不生成公司收款流水。${this.directSplit(payment)}。`, okText: '确认' }))) return;
    } else if (currency === 'CNY') {
      if (!(await this.ask.confirm({ title: `确认已收到 ${studentMoney(payment.amount, currency)}？`, message: '确认后会计入学生已付款金额，并生成一条收款流水。', okText: '确认到账' }))) return;
    } else if (payment.paidToSchool) {
      // Paid straight to the school: the yuan value at the day's rate, for commission and profit (no company ledger row).
      const rate = this.rates?.cnyPer[currency];
      const suggested = rate ? Math.round(payment.amount * rate * 100) / 100 : '';
      const typed = await this.ask.prompt({
        title: `确认学生已直接付给学校 ${studentMoney(payment.amount, currency)}`,
        message: `${this.directSplit(payment)}。请填写折合人民币${rate ? `（按 ${this.rates!.date} 汇率约 ${suggested} 元）` : ''}。`,
        input: { label: '折合人民币（元）', value: `${suggested}`, multiline: false },
        okText: '确认',
      });
      if (typed == null) return;
      const cnyAmount = Number(typed.replace(/[,，\s元]/g, ''));
      if (!Number.isFinite(cnyAmount) || cnyAmount <= 0) {
        this.notify('人民币金额无效');
        return;
      }
      cny = { cnyAmount, rateDate: this.rates?.date };
    } else {
      // Foreign-currency receipt: record the yuan actually received (prefilled at today's live rate) in the ledger.
      const rate = this.rates?.cnyPer[currency];
      const suggested = rate ? Math.round(payment.amount * rate * 100) / 100 : '';
      const typed = await this.ask.prompt({
        title: `确认已收到 ${studentMoney(payment.amount, currency)}`,
        message: `请填写实际到账的人民币金额${rate ? `（按 ${this.rates!.date} 汇率约 ${suggested} 元）` : ''}。`,
        input: { label: '实际到账（元）', value: `${suggested}`, multiline: false },
        okText: '确认到账',
      });
      if (typed == null) return;
      const cnyAmount = Number(typed.replace(/[,，\s元]/g, ''));
      if (!Number.isFinite(cnyAmount) || cnyAmount <= 0) {
        this.notify('人民币金额无效');
        return;
      }
      cny = rate && Math.abs(cnyAmount - Number(suggested)) < 0.01
        ? { cnyAmount, rateDate: this.rates!.date, rateSource: this.rates!.source }
        : { cnyAmount, rateSource: '实际到账' };
    }
    if (!this.selectedApplication) return;
    this.paymentBusyId = payment.id;
    this.applicationService.confirmPayment(this.selectedApplication.id, payment.id, '', cny).subscribe({
      next: () => {
        this.paymentBusyId = null;
        this.notify('已确认到账');
        this.loadApplications();
      },
      error: (error) => {
        this.paymentBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  /** Confirms every part of a yuan transfer that paid several orders. */
  async confirmPaymentGroup(payment: StudentPaymentDTO): Promise<void> {
    if (!this.moneyRights.receipts || !payment.paymentGroupId || this.paymentBusyId) return;
    if (!(await this.ask.confirm({
      title: `确认这笔转账 ${studentMoney(payment.groupTotal ?? payment.amount, payment.currencyCode)} 已到账？`,
      message: '会一起确认它分到的每个订单：',
      lines: payment.groupParts ?? [],
      okText: '确认到账',
    })) || !payment.paymentGroupId) return;
    this.paymentBusyId = payment.id;
    this.applicationService.confirmPaymentGroup(payment.paymentGroupId).subscribe({
      next: () => {
        this.paymentBusyId = null;
        this.notify('整笔转账已确认到账');
        this.loadApplications();
      },
      error: (error) => {
        this.paymentBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  async returnPayment(payment: StudentPaymentDTO): Promise<void> {
    if (!this.moneyRights.receipts || !this.selectedApplication || this.paymentBusyId) return;
    const reason = await this.ask.prompt({
      title: '退回这笔付款',
      message: '顾问会看到原因，改好后重新提交。',
      input: { placeholder: '例如：金额与截图不一致、收款账户不清楚' },
      okText: '退回',
    });
    if (!reason || !this.selectedApplication) return;
    this.paymentBusyId = payment.id;
    this.applicationService.returnPayment(this.selectedApplication.id, payment.id, reason).subscribe({
      next: () => {
        this.paymentBusyId = null;
        this.notify('已退回顾问修改');
        this.loadApplications();
      },
      error: (error) => {
        this.paymentBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  async deletePayment(payment: StudentPaymentDTO): Promise<void> {
    if (!this.selectedApplication || payment.reviewStatus === 'Confirmed' || this.paymentBusyId) return;
    if (!(await this.ask.confirm({ title: `删除这笔${payment.paymentType}付款记录？`, message: `${studentMoney(payment.amount, payment.currencyCode)} · ${payment.payerName}`, okText: '删除', danger: true }))) return;
    if (!this.selectedApplication) return;
    this.paymentBusyId = payment.id;
    this.applicationService.deletePayment(this.selectedApplication.id, payment.id).subscribe({
      next: () => {
        this.paymentBusyId = null;
        this.notify('付款记录已删除');
        this.loadApplications();
      },
      error: (error) => {
        this.paymentBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  downloadPaymentReceipt(payment: StudentPaymentDTO): void {
    if (!this.selectedApplication) return;
    this.applicationService.downloadPaymentReceipt(this.selectedApplication.id, payment);
  }

  paymentCount(application: StudentApplicationDTO, status: StudentPaymentDTO['reviewStatus']): number {
    return application.payments.filter((payment) => payment.reviewStatus === status).length;
  }

  paymentStatusLabel(payment: StudentPaymentDTO): string {
    if (payment.reviewStatus === 'Confirmed') return '已确认到账';
    if (payment.reviewStatus === 'Returned') return '已退回修改';
    return '待老板确认';
  }

  /** The submitter's own words, or null when the summary is just the automatic change list (shown below it anyway). */
  ownNote(application: StudentApplicationDTO): string | null {
    const summary = (application.changeSummary ?? '').trim();
    const auto = (application.pendingChanges ?? []).join('；');
    return summary && summary !== auto && summary !== '只改了内部信息，学生看到的内容没有变化' ? summary : null;
  }

  /** The reason the reviewer gave when returning the order (saved as “｜管理退回：…” or “｜主顾问退回：…” in the change summary). */
  returnReason(application: StudentApplicationDTO): string | null {
    const text = application.changeSummary ?? '';
    const found = ['管理退回：', '主顾问退回：']
      .map((marker) => ({ marker, index: text.lastIndexOf(marker) }))
      .reduce((a, b) => (b.index > a.index ? b : a));
    return found.index >= 0 ? text.slice(found.index + found.marker.length).trim() || null : null;
  }

  copyText(text: string | undefined | null, what: string): void {
    const value = (text ?? '').trim();
    if (!value) return;
    const done = () => this.notify(`已复制${what}`);
    const fallback = () => void this.ask.prompt({ title: `复制${what}`, input: { value, required: false, multiline: false }, okText: '关闭' });
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(value).then(done, fallback); else fallback();
  }

  /** True when the type was picked from the file name, so the form says so and the employee can still change it. */
  typeGuessed = false;

  onFilesSelected(files: File[]): void {
    const file = files[0];
    if (!file) return;
    this.selectedFile = file;
    // Guess the type from the file name only while the employee has not chosen one (2026-12-04).
    const typeControl = this.documentForm.controls.documentType;
    const guess = typeControl.pristine ? guessDocumentType(file.name) : null;
    this.typeGuessed = !!guess && this.uploadableDocumentTypes.includes(guess);
    if (this.typeGuessed) typeControl.setValue(guess);
    this.applyDefaultVisibility();
  }

  /** Showing one of these to a student asks first: a bill is easily the 中介发票. */
  readonly privateByDefaultTypes = ['学校账单/学生发票', '账单', '其他'];

  /** The file being added looks like an agency invoice by its name: it can only be kept for employees. */
  get uploadLooksAgency(): boolean {
    return looksLikeAgencyFile(this.selectedFile?.name, this.documentForm.controls.displayName.value);
  }

  /**
   * Every new file starts as 只给员工看, 入学通知书 included (user decision 2026-12-04: "顾问开放给她，她才能看到"); the consultant
   * ticks 学生可以看 on purpose.
   */
  applyDefaultVisibility(): void {
    const control = this.documentForm.controls.isVisibleToStudent;
    if (control.dirty) return;
    control.setValue(false);
  }

  /** The upload type a checklist item opens, or null when this employee cannot upload that kind (or it is a payment). */
  checklistUploadType(types: string[]): string | null {
    return types.find((type) => this.uploadableDocumentTypes.includes(type)) ?? null;
  }

  /** Click a checklist item: choose its type and open the file picker at once (2026-12-04). */
  startDocumentUpload(type: string): void {
    const typeControl = this.documentForm.controls.documentType;
    typeControl.setValue(type);
    typeControl.markAsDirty();
    this.typeGuessed = false;
    this.applyDefaultVisibility();
    const form = document.getElementById('document-upload-form');
    form?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    form?.querySelector<HTMLInputElement>('input[type=file]')?.click();
  }

  async uploadDocument(): Promise<void> {
    if (!this.selectedApplication || !this.selectedFile || this.documentForm.invalid) {
      this.notify('请选择报名记录和文件');
      return;
    }

    const value = this.documentForm.getRawValue();
    const visible = !!value.isVisibleToStudent && !this.uploadLooksAgency;
    if (visible && this.privateByDefaultTypes.includes(value.documentType ?? '')) {
      const name = value.displayName?.trim() || this.selectedFile.name;
      if (!(await this.ask.confirm({
        title: `让学生看到“${name}”？`,
        message: '请确认这是学校开给学生的账单，不是中介发票（中介价、佣金、付学校款）。中介发票请传到“费用付款 → 付学校款”，那里学生永远看不到。',
        okText: '是给学生的，上传',
      }))) return;
    }
    if (!this.selectedApplication || !this.selectedFile) return;
    this.applicationService
      .uploadDocument(
        this.selectedApplication.id,
        this.selectedFile,
        value.documentType!,
        value.displayName ?? '',
        visible,
      )
      .subscribe({
        next: () => {
          this.notify(visible ? `文件已加入草稿，${this.selectedApplication && this.canReview(this.selectedApplication) ? '同步到学生账号后' : '审核同步后'}学生才能看到` : '文件已上传，只给员工看；要给学生看时在文件上点“给学生看”');
          this.selectedFile = null;
          this.typeGuessed = false;
          this.documentForm.controls.documentType.markAsPristine();
          this.documentForm.controls.displayName.setValue('');
          this.loadApplications();
        },
        error: (error) => this.notify(this.errorMessage(error)),
      });
  }

  download(application: StudentApplicationDTO, document: StudentApplicationDocumentDTO): void {
    this.applicationService.downloadDocument(application.id, document);
  }

  readonly studentSections = STUDENT_SECTIONS;

  sectionShown(key: string): boolean {
    return !(this.applicationForm.controls.studentHiddenSections.value ?? []).includes(key);
  }

  /** Whether the order's working copy shows a section to the student (the 学生能看到 card in the window). */
  windowSectionShown(application: StudentApplicationDTO, key: string): boolean {
    return !(application.studentHiddenSections ?? []).includes(key);
  }

  sectionBusyId = '';

  /**
   * A 学生能看到 switch in the order window (user request 2026-12-04: "针对每一个学生可以设置权限"): saved at once. Off works at once
   * for the student; on works at once for a reviewer of the order, otherwise after the review.
   */
  setWindowSection(application: StudentApplicationDTO, key: string): void {
    if (this.sectionBusyId) return;
    const shown = this.windowSectionShown(application, key);
    const hidden = (application.studentHiddenSections ?? []).filter((item) => item !== key);
    const next = shown ? [...hidden, key] : hidden;
    const label = STUDENT_SECTIONS.find((section) => section.key === key)?.label ?? key;
    this.sectionBusyId = application.id;
    this.applicationService.setStudentSections(application.id, next).subscribe({
      next: (saved) => {
        this.sectionBusyId = '';
        this.replaceApplication(saved);
        this.notify(shown ? `学生已经看不到“${label}”了` : this.canReview(application) ? `学生现在能看到“${label}”` : `“${label}”要${this.reviewerLabel(application)}审核同步后学生才能看到`);
      },
      error: (error) => {
        this.sectionBusyId = '';
        this.notify(this.errorMessage(error));
      },
    });
  }

  /** The order's files the student is shown now. */
  studentFiles(application: StudentApplicationDTO): StudentApplicationDocumentDTO[] {
    return (application.documents ?? []).filter((item) => item.isVisibleToStudent);
  }

  /** A section switch in the editor: turning one off works once saved; turning one on reaches the student with the sync. */
  toggleSection(key: string, shown: boolean): void {
    const control = this.applicationForm.controls.studentHiddenSections;
    const hidden = (control.value ?? []).filter((item) => item !== key);
    control.setValue(shown ? hidden : [...hidden, key]);
    control.markAsDirty();
  }

  /** A file's own switch (user decision 2026-12-03): hiding works at once; showing reaches the student with the sync. */
  async toggleDocumentVisibility(application: StudentApplicationDTO, document: StudentApplicationDocumentDTO): Promise<void> {
    if (!document.isVisibleToStudent) {
      if (looksLikeAgencyFile(document.displayName, document.originalFileName)) {
        this.notify('这个文件名像中介发票或佣金单，不能给学生看。中介发票请放在“付学校款”里，那里学生永远看不到。');
        return;
      }
      if (this.privateByDefaultTypes.includes(document.documentType) && !(await this.ask.confirm({
        title: `让学生看到“${document.displayName}”？`,
        message: '请确认这是学校开给学生的账单，不是中介发票（中介价、佣金、付学校款）。同步给学生以后学生就能打开。',
        okText: '是给学生的',
      }))) return;
    }
    this.applicationService.setDocumentVisibility(application.id, document.id, !document.isVisibleToStudent).subscribe({
      next: (saved) => {
        this.replaceApplication(saved);
        this.notify(saved.documents.find((item) => item.id === document.id)?.isVisibleToStudent ? '已设为学生可见，同步到学生账号后学生能打开' : '已设为只给员工看，学生那边马上看不到了');
      },
      error: () => this.notify('保存失败，请稍后重试'),
    });
  }

  async deleteDocument(application: StudentApplicationDTO, document: StudentApplicationDocumentDTO): Promise<void> {
    if (!(await this.ask.confirm({ title: `删除“${document.displayName}”？`, message: '删除后学生马上看不到这个文件。', okText: '删除', danger: true }))) return;
    this.applicationService.deleteDocument(application.id, document.id).subscribe({
      next: () => {
        this.notify('文件已删除，学生那边也看不到了');
        this.loadApplications();
      },
      error: () => this.notify('文件删除失败'),
    });
  }

  fileSize(bytes: number): string {
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  /**
   * 同步给学生 (user request 2026-12-03): one button per role. The consultant submits, 管理 and the owner publish; both see the list of
   * what the student will see change (server StudentChangeList), so nobody types a change summary unless they want to add one.
   */
  async syncToStudent(application: StudentApplicationDTO): Promise<void> {
    if (this.reviewBusyId) return;
    const changes = application.pendingChanges?.length ? application.pendingChanges : ['学生看到的内容没有变化（只改了内部信息）'];
    const reviewer = this.canReview(application);
    if (application.reviewStatus === 'PendingReview' && reviewer) {
      await this.publish(application);
      return;
    }
    if (application.reviewStatus !== 'Draft') return;
    const typed = (this.reviewNotes[application.id] ?? '').trim();
    const note = await this.ask.prompt({
      title: reviewer ? `把“${application.studentName}”同步到学生账号？` : `提交“${application.studentName}”给${this.reviewerLabel(application)}审核？`,
      message: (reviewer ? '同步后学生账号和专属链接马上显示新内容' : `${this.reviewerLabel(application)}审核同步后学生才会看到`)
        + '。同步不会发邮件或微信，同步后可以在订单里点“提醒学生”。中介发票、付学校款和内部备注不会给学生。学生会看到：',
      lines: changes,
      input: { label: '补充说明（可不填）', placeholder: '不填就用上面的变化作为说明', value: typed, required: false },
      okText: reviewer ? '同步到学生账号' : '提交审核',
    });
    if (note === null) return;
    if (reviewer) this.runPublish(application, note);
    else this.submitForReview(application, note);
  }

  submitForReview(application: StudentApplicationDTO, note?: string): void {
    const summary = (note ?? this.reviewNotes[application.id] ?? '').trim();
    this.reviewBusyId = application.id;
    this.applicationService.submitForReview(application.id, summary).subscribe({
      next: () => {
        this.reviewNotes[application.id] = '';
        this.reviewBusyId = null;
        this.notify(`已提交给${this.reviewerLabel(application)}审核，学生端暂时保持原内容`);
        this.loadApplications();
      },
      error: (error) => {
        this.reviewBusyId = null;
        this.notify(this.errorMessage(error));
        // Red flags block the submission: open 学生服务, where they are fixed or marked as checked.
        if (this.selectedApplication?.id === application.id && this.errorMessage(error).includes('标红')) this.jumpTo('service');
      },
    });
  }

  /** 管理 and the owner review every order; a 主顾问 the orders whose 主顾问 they are (user decision 2026-12-03). */
  canReview(application: StudentApplicationDTO): boolean {
    return this.canPublish || (!this.isAssistant && !!this.myUserId && application.consultantUserId === this.myUserId);
  }

  /** Who reviews this order's changes: its 主顾问, or 管理 when the order has none. */
  reviewerLabel(application: StudentApplicationDTO): string {
    return application.consultantUserId && application.consultantUserId !== this.myUserId ? '主顾问' : '管理';
  }

  async publish(application: StudentApplicationDTO): Promise<void> {
    if (!this.canReview(application) || this.reviewBusyId) return;
    if (application.reviewStatus === 'Draft') {
      await this.syncToStudent(application);
      return;
    }
    const ok = await this.ask.confirm({
      title: `审核通过并同步“${application.studentName}”？`,
      message: `${this.ownNote(application) ? `${application.submittedByName || '顾问'}补充：${this.ownNote(application)}\n` : ''}`
        + '同步后学生马上能看到下面这些变化；不会自动发邮件或微信，同步后可以点“提醒学生”：',
      lines: application.pendingChanges?.length ? application.pendingChanges : ['学生看到的内容没有变化（只改了内部信息）'],
      okText: '审核并同步',
    });
    if (ok) this.runPublish(application);
  }

  private runPublish(application: StudentApplicationDTO, note?: string): void {
    const isDirectPublish = application.reviewStatus === 'Draft';
    this.reviewBusyId = application.id;
    this.applicationService.publish(application.id, isDirectPublish ? (note ?? '').trim() : undefined).subscribe({
      next: (saved) => {
        this.reviewNotes[application.id] = '';
        this.reviewBusyId = null;
        const told = saved.studentNotice?.pending ? '，还没提醒学生（要告诉学生请点“提醒学生”）' : '';
        this.notify((isDirectPublish ? '已同步给学生' : '审核通过，已同步给学生') + told);
        this.loadApplications();
      },
      error: (error) => {
        this.reviewBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  async returnForChanges(application: StudentApplicationDTO): Promise<void> {
    if (!this.canReview(application) || this.reviewBusyId) return;
    const reason = await this.ask.prompt({
      title: `退回“${application.studentName}”给顾问修改`,
      message: '学生端内容不变，顾问会在订单上看到原因。',
      input: { placeholder: '例如：入学日期和报价单不一致，请核对' },
      okText: '退回修改',
    });
    if (!reason) return;
    this.reviewBusyId = application.id;
    this.applicationService.returnToDraft(application.id, reason).subscribe({
      next: () => {
        this.reviewBusyId = null;
        this.notify('已退回修改，学生端内容没有变化');
        this.loadApplications();
      },
      error: (error) => {
        this.reviewBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  /** Red flags matter only until the student starts (the server blocks submitting only then); closed orders hide them. */
  isClosedOrAtSchool(application: StudentApplicationDTO): boolean {
    return ['已入学', '已完成', '已取消', '保留'].includes(application.status);
  }

  /** 提醒学生: the channels this order will be told by; a channel the student cannot receive is off. */
  noticeChoice(application: StudentApplicationDTO): { email: boolean; weChat: boolean } {
    const notice = application.studentNotice;
    const picked = this.noticeChannels[application.id] ?? { email: true, weChat: true };
    return { email: !!notice?.canEmail && picked.email, weChat: !!notice?.canWeChat && picked.weChat };
  }

  setNoticeChannel(application: StudentApplicationDTO, channel: 'email' | 'weChat', event: Event): void {
    const current = this.noticeChannels[application.id] ?? { email: true, weChat: true };
    this.noticeChannels[application.id] = { ...current, [channel]: (event.target as HTMLInputElement).checked };
  }

  /** Whether the system can reach the student at all (an account with an email, or WeChat reminders on). */
  canSendNotice(application: StudentApplicationDTO): boolean {
    const notice = application.studentNotice;
    return !!notice?.hasAccount && (notice.canEmail || notice.canWeChat);
  }

  /** 提醒学生 (user decision 2026-12-04): sends what waits by the picked channels; the card shows the text first. */
  sendNotice(application: StudentApplicationDTO): void {
    const choice = this.noticeChoice(application);
    if (this.noticeBusyId || (!choice.email && !choice.weChat)) return;
    this.noticeBusyId = application.id;
    this.applicationService.sendStudentNotice(application.id, choice.email, choice.weChat).subscribe({
      next: (result) => {
        this.noticeBusyId = null;
        delete this.noticeChannels[application.id];
        this.replaceApplication(result.application);
        this.notify(`已提醒学生（${result.how}）${result.note ? '：' + result.note : ''}`);
      },
      error: (error) => {
        this.noticeBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  /** 不用提醒, or 已自己告诉学生 when the consultant told the student by phone or WeChat. */
  async skipNotice(application: StudentApplicationDTO, toldInPerson: boolean): Promise<void> {
    if (this.noticeBusyId) return;
    const ok = await this.ask.confirm({
      title: toldInPerson ? `已经自己告诉“${application.studentName}”了？` : `这次不提醒“${application.studentName}”？`,
      message: toldInPerson ? '系统不会再发提醒，订单记录里会写“已自己告诉学生”。' : '学生仍然能看到新内容，只是系统不发邮件和微信。',
      okText: toldInPerson ? '已告诉学生' : '不用提醒',
    });
    if (!ok) return;
    this.noticeBusyId = application.id;
    this.applicationService.skipStudentNotice(application.id, toldInPerson).subscribe({
      next: (saved) => {
        this.noticeBusyId = null;
        this.replaceApplication(saved);
        this.notify(toldInPerson ? '已记下：已自己告诉学生' : '已记下：这次不提醒学生');
      },
      error: (error) => {
        this.noticeBusyId = null;
        this.notify(this.errorMessage(error));
      },
    });
  }

  /** Short sync state for the table and the window: 未同步 (draft), 待审核, or nothing when the student sees the current version. */
  syncState(application: StudentApplicationDTO): { label: string; kind: 'draft' | 'pending' | 'synced'; hint: string } {
    const changes = application.pendingChanges ?? [];
    if (application.reviewStatus === 'PendingReview') {
      return { label: '待审核', kind: 'pending', hint: `${this.canReview(application) ? '等你审核' : `等${this.reviewerLabel(application)}审核`}后同步给学生：${changes.join('；') || application.changeSummary || ''}` };
    }
    if (application.reviewStatus === 'Draft') {
      return { label: application.publishedAt ? '有修改未同步' : '未同步给学生', kind: 'draft', hint: changes.join('；') || '学生看到的内容没有变化' };
    }
    return { label: '已同步', kind: 'synced', hint: application.publishedAt ? `学生看到的是 ${application.publishedAt.slice(0, 10)} 同步的版本` : '学生看到的是最新版本' };
  }

  reviewLabel(application: StudentApplicationDTO): string {
    if (application.reviewStatus === 'PendingReview') return this.canReview(application) ? '待你审核' : `等待${this.reviewerLabel(application)}审核`;
    if (application.reviewStatus === 'Published') return '已同步学生账号';
    return `草稿未提交${application.lastEditedByName ? ' · ' + application.lastEditedByName + ' 改的' : ''}`;
  }

  monthLabel(month: string): string {
    const [year, value] = month.split('-');
    return year && value ? `${year}年${Number(value)}月` : month;
  }

  visaStatusLabel(application: StudentApplicationDTO): string {
    return application.visaStatus || '未确认';
  }

  private dateInput(value?: string): string {
    return value ? value.slice(0, 10) : '';
  }

  private todayInput(): string {
    return this.localDate(new Date());
  }

  private matchesRecordState(application: StudentApplicationDTO, filter: StudentRecordStateFilter): boolean {
    if (filter === 'all') return true;
    if (filter === 'studying') return application.status === '已入学';
    if (filter === 'finished') return application.status === '已完成';
    if (filter === 'on-hold') return application.status === '保留';
    if (filter === 'cancelled') return application.status === '已取消';
    return !['已入学', '已完成', '保留', '已取消'].includes(application.status);
  }

  private matchesVisaFilter(application: StudentApplicationDTO, filter: StudentVisaFilter): boolean {
    if (filter === 'all') return true;
    const status = this.visaStatusLabel(application);
    if (filter === 'not-started') return ['未确认', '未办理'].includes(status);
    if (filter === 'in-progress') return ['资料准备', '已递交', '审理中', '待补件'].includes(status);
    if (filter === 'approved') return status === '已获签';
    if (filter === 'not-required') return status === '无需办理';
    return status === '被拒/重新办理';
  }

  private localDate(value: Date): string {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private newKey(prefix: string): string {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  private planPayload(plans: StudentPlanFormValue[]): StudentApplicationPlanDTO[] {
    return plans
      .filter((plan) => !!plan.name?.trim())
      .map((plan) => ({
        key: plan.key || this.newKey('plan'),
        participantKey: plan.participantKey || 'primary',
        name: plan.name!.trim(),
        startDate: plan.startDate || undefined,
        weeks: plan.weeks == null ? undefined : Number(plan.weeks),
        endDate: plan.endDate || undefined,
      }));
  }

  private notify(message: string): void {
    this.snackBar.open(message, '关闭', { duration: 3500 });
  }

  private errorMessage(error: any): string {
    if (typeof error?.error === 'string') return error.error;
    if (Array.isArray(error?.error)) return error.error.join('；');
    return '操作失败，请检查填写内容';
  }
}

type StudentWorkbenchFilter = 'all' | 'incomplete' | 'draft' | 'review' | 'published' | 'payment-review' | 'uploads' | 'due-soon' | 'departing' | 'follow-up';

type StudentFeeFormGroup = FormGroup<{
  key: FormControl<string>;
  name: FormControl<string>;
  amount: FormControl<number | null>;
  currencyCode: FormControl<string>;
  dueDate: FormControl<string>;
  note: FormControl<string>;
}>;

type StudentRequestFormGroup = FormGroup<{
  key: FormControl<string>;
  documentType: FormControl<string>;
  note: FormControl<string>;
}>;
type StudentRecordStateFilter = 'all' | 'not-enrolled' | 'studying' | 'finished' | 'on-hold' | 'cancelled';
type StudentVisaFilter = 'all' | 'not-started' | 'in-progress' | 'approved' | 'not-required' | 'rework';

type StudentMemberFormGroup = FormGroup<{
  key: FormControl<string>;
  name: FormControl<string>;
  relationship: FormControl<string>;
  phoneNumber: FormControl<string>;
  email: FormControl<string>;
  birthDate: FormControl<string>;
}>;

type StudentPlanFormGroup = FormGroup<{
  key: FormControl<string>;
  participantKey: FormControl<string>;
  name: FormControl<string>;
  startDate: FormControl<string>;
  weeks: FormControl<number>;
  endDate: FormControl<string>;
}>;

type StudentPlanFormValue = {
  key: string;
  participantKey: string;
  name: string;
  startDate: string;
  weeks: number;
  endDate: string;
};

/** Under 18 on the arrival date (the student's profile birth date); unknown counts as adult. */
function isMinorAt(birthDate: string, start: string): boolean {
  if (!birthDate || !start) return false;
  const [by, bm, bd] = birthDate.split('-').map(Number);
  const [sy, sm, sd] = start.split('-').map(Number);
  if (!by || !sy) return false;
  const age = sy - by - (sm < bm || (sm === bm && sd < bd) ? 1 : 0);
  return age < 18;
}

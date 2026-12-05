import {
  OnlineLessonSummaryDTO,
  OnlineOrderRefundDTO,
  OnlinePartnerPaymentDTO,
  OnlinePauseDTO,
  OnlineReminderMarkDTO,
  OnlineScheduleDTO,
} from './online-course.dto';
/** Finance phase 1: order fields on a student record, student records (one per person), ledger rows and the performance board. */

/** The room name of a 走读 order (user request 2026-12-05); the server's StudentApplicationsController.WalkInName. */
export const WALK_IN_NAME = '走读（不住学校）';

export interface StudentOrderFieldsDTO {
  /** Read-only: LX-0001. */
  orderNumber?: string;
  studentProfileId?: string;
  /** Read-only. */
  studentProfileName?: string;
  country?: string;
  previousApplicationId?: string;
  /** 续费类型 (2026-12-04): 在校续费 / 再次报名, or empty for a first order. */
  orderKind?: string | null;
  quoteAmount?: number;
  quoteCurrencyCode?: string;
  quoteCnyAmount?: number;
  quoteRateDate?: string;
  /** Read-only: the school's bill (学校账单应付), to prefill the 中介金额 of a 学生直付学校 receipt. */
  schoolBillAmount?: number | null;
  schoolBillCurrency?: string | null;
  referrerProfileId?: string;
  referrerName?: string;
  referralFee?: number;
  referralFeePaid?: boolean;
  /** 无推荐人 (user request 2026-12-05). */
  noReferrer?: boolean;
  /** 走读 (user request 2026-12-05): no room plans; stayAddress is where the student stays. */
  noAccommodation?: boolean;
  stayAddress?: string | null;
  /** Read-only: the order has 代理 settlement lines, so its agency is locked (set by the list and the order save; null elsewhere). */
  agentSettled?: boolean | null;
  /** Somebody asked the owner to delete this order and it is still waiting (2026-12-05). Only the list sets it. */
  deleteRequested?: boolean | null;
  cancelReason?: string;
  /** Read-only. */
  cancelledAt?: string;
  /** 保留 until (status 保留 only); empty when saving 保留 means one year from today. */
  holdUntil?: string;
  /** Read-only: first confirmed student payment; the order is a deal of that month. */
  dealDate?: string;
  /** Read-only: 合同已签 (set in the order's 学校资料 panel) and the order's campus. */
  contractSignedAt?: string;
  contractSignedByName?: string;
  campus?: string;
  /** 定金已交，学校和日期待定 (user decision 2026-12-02): saved as 保留 with a tentative school. */
  schoolPending?: boolean;
  /** The system quote's total (from 用这份报价新建订单); a different 学生报价 needs quoteDifferenceReason. */
  systemQuoteAmount?: number | null;
  quoteDifferenceReason?: string;
  /** An agency referrer (代理); referralAgentName is read-only. */
  referralAgentId?: string;
  referralAgentName?: string;
  /** Red flags not yet fixed or accepted (read-only); submitting for review is refused while any is left. */
  openChecks?: string[];
  /** Non-blocking warnings, such as a passport valid for less than a year at entry (read-only). */
  warnings?: string[];
  /** Read-only here (POST /student-applications/{id}/reminders): 提醒学员 items a consultant marked as sent. */
  reminderMarks?: OrderReminderMarkDTO[];
  /** Read-only, from 报名服务: a SIM tracking number is filled in, the entry QR is uploaded, the flight's arrival time. */
  simShipped?: boolean;
  entryQrUploaded?: boolean;
  arrivalAt?: string | null;
  /** Read-only: someone confirmed the student is at school; travel reminders stop. */
  arrived?: boolean;
}

/** 提醒学员 (user request 2026-12-03): 收款, 签证, 入境二维码, 手机卡. */
export type OrderReminderKind = 'payment' | 'visa' | 'entry' | 'sim';

export interface OrderReminderMarkDTO {
  kind: OrderReminderKind;
  remindedAt: string;
  remindedByName?: string;
  /** The course start the reminder was for; after a 改期 the reminder comes back. */
  forStartDate?: string;
}

export const ORDER_COUNTRIES = ['菲律宾', '爱尔兰', '英国', '新加坡', '马来西亚', '加拿大', '美国', '澳大利亚', '新西兰', '马耳他', '其他'] as const;

export interface StudentProfileOrderDTO {
  id: string;
  orderNumber?: string;
  schoolName: string;
  startDate?: string;
  endDate?: string;
  status: string;
  /** Offline orders: 签证, 主顾问 and 助理顾问 (2026-12-03). */
  visaStatus?: string;
  consultantUserId?: string;
  assistantUserId?: string;
  /** An online (OL) order, opened on the online orders page. */
  online?: boolean;
}

/** An offline order with no 学生档案 yet, listed on 学生档案 so every student can be found (user request 2026-12-03). */
export interface UnlinkedStudentOrderDTO {
  id: string;
  studentName: string;
  phone?: string;
  orderNumber?: string;
  schoolName: string;
  startDate?: string;
  endDate?: string;
  status: string;
  visaStatus?: string;
  consultantUserId?: string;
  assistantUserId?: string;
}

export interface StudentProfileDTO {
  id: string;
  chineseName?: string;
  passportName: string;
  gender?: string;
  birthDate?: string;
  age?: number;
  phone?: string;
  email?: string;
  weChat?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  guardianName?: string;
  guardianPhone?: string;
  referrerProfileId?: string;
  referrerName?: string;
  /** Fixed referral fee (yuan) this student earns per referred friend who enrolls. */
  referralFeeAmount?: number | null;
  /** 金额 (fixed yuan) or 百分比 of the school fees paid (user decision 2026-12-02). */
  referralFeeMode?: string | null;
  referralFeePercent?: number | null;
  passportNumber?: string | null;
  passportExpiry?: string | null;
  note?: string;
  createdByName?: string;
  createdAt: string;
  lastUpdated: string;
  orders: StudentProfileOrderDTO[];
}

export interface SaveStudentProfileDTO {
  chineseName?: string;
  passportName: string;
  gender?: string;
  birthDate?: string;
  phone?: string;
  email?: string;
  weChat?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  guardianName?: string;
  guardianPhone?: string;
  referrerProfileId?: string;
  referralFeeAmount?: number | null;
  /** 金额 (fixed yuan) or 百分比 of the school fees paid (user decision 2026-12-02). */
  referralFeeMode?: string | null;
  referralFeePercent?: number | null;
  passportNumber?: string | null;
  passportExpiry?: string | null;
  note?: string;
  confirmSameName?: boolean;
}

/** A 409 from saving a student record: `duplicate` (same passport name and phone) or `same-name` (confirm it is another person). */
export interface StudentProfileConflict {
  code: 'duplicate' | 'same-name';
  message: string;
  profileId?: string;
}

export function profileDisplayName(profile: Pick<StudentProfileDTO, 'chineseName' | 'passportName'>): string {
  return profile.chineseName ? `${profile.chineseName} ${profile.passportName}` : profile.passportName;
}

export interface LedgerEntryDTO {
  id: string;
  number: string;
  date: string;
  studentApplicationId?: string;
  onlineOrderId?: string;
  orderNumber?: string;
  studentName?: string;
  schoolName?: string;
  businessType: string;
  entryType: string;
  stage?: string;
  amount: number;
  currencyCode: string;
  cnyAmount: number;
  isEstimate?: boolean;
  rate: number;
  rateDate?: string;
  rateSource?: string;
  account?: string;
  counterparty?: string;
  note?: string;
  createdByName?: string;
  createdAt: string;
}

export interface PerformanceRowDTO {
  userId?: string;
  name: string;
  deals: number;
  people: number;
  weeks: number;
  rank: number;
}

export interface PerformanceBoardDTO {
  month: string;
  consultants: PerformanceRowDTO[];
  assistants: PerformanceRowDTO[];
  /** 本月入学: orders whose course starts in the month. */
  entryConsultants: PerformanceRowDTO[];
  entryAssistants: PerformanceRowDTO[];
}

export const ONLINE_PARTNERS = ['思达启航', '11 Talk', 'CPILS'] as const;
/** 暂停 and 保留 are set by the pause button and left by 恢复上课 (2026-12-05). */
export const ONLINE_STATUSES = ['进行中', '暂停', '保留', '已结束', '已取消'] as const;
export const TALK11_COURSE_TYPES = ['固定课程', '自由预约'] as const;
export const ONLINE_PAYMENT_STAGES = ['定金', '尾款', '全款', '其他'] as const;

export interface CommissionSplitDTO {
  userId: string;
  name?: string;
  percent: number;
}

export interface OnlineOrderPaymentDTO {
  id: string;
  onlineOrderId: string;
  orderNumber?: string;
  studentName?: string;
  payerName: string;
  stage: string;
  amount: number;
  currencyCode: string;
  paidAt: string;
  receivingAccount?: string;
  note?: string;
  reviewStatus: 'PendingReview' | 'Confirmed' | 'Returned';
  reviewNote?: string;
  /** Warnings the submitter accepted (疑似重复, 多收), 2026-12-03. */
  warning?: string | null;
  submittedByName?: string;
  submittedAt: string;
  reviewedByName?: string;
  reviewedAt?: string;
  originalFileName: string;
}

export interface OnlineOrderDTO {
  id: string;
  orderNumber: string;
  studentProfileId: string;
  studentName?: string;
  studentPhone?: string;
  partner: string;
  packageName: string;
  /** 11 Talk only: 固定课程 or 自由预约. */
  courseType?: string;
  lessonMinutes: number;
  months: number;
  lessonsPerMonth: number;
  lessonsPurchased: number;
  bonusLessons: number;
  enrollmentDate: string;
  startDate?: string;
  expiryDate?: string;
  dealAmount: number;
  status: string;
  cancelReason?: string;
  cancelledAt?: string;
  accountOpened: boolean;
  accountOpenedAt?: string;
  consultantUserId?: string;
  consultantName?: string;
  assistantUserId?: string;
  assistantName?: string;
  isAgency: boolean;
  commissionSplits: CommissionSplitDTO[];
  note?: string;
  paidCny: number;
  remainingCny: number;
  fullyPaidDate?: string;
  createdByName?: string;
  createdAt: string;
  lastUpdated: string;
  payments: OnlineOrderPaymentDTO[];
  // ----- 2026-12-05: as on offline orders, plus lessons -----
  pendingCny: number;
  refundedCny: number;
  refunds: OnlineOrderRefundDTO[];
  canSeePartner: boolean;
  partnerDueCny?: number | null;
  partnerCostRate?: number | null;
  partnerPaidCny: number;
  partnerPendingCny: number;
  partnerPayments: OnlinePartnerPaymentDTO[];
  previousOrderId?: string;
  previousOrderNumber?: string;
  nextOrderId?: string;
  nextOrderNumber?: string;
  reminderMarks: Record<string, OnlineReminderMarkDTO>;
  deleteRequested: boolean;
  lessonSummary?: OnlineLessonSummaryDTO | null;
  schedules: OnlineScheduleDTO[];
  pausedFrom?: string;
  pausedUntil?: string;
  pauseReason?: string;
  pauseCount: number;
  pauses: OnlinePauseDTO[];
}

export interface SaveOnlineOrderDTO {
  studentProfileId: string;
  partner: string;
  packageName: string;
  courseType?: string;
  lessonMinutes: number;
  months: number;
  lessonsPerMonth: number;
  lessonsPurchased: number;
  bonusLessons: number;
  enrollmentDate?: string;
  startDate?: string;
  expiryDate?: string;
  dealAmount: number;
  status: string;
  cancelReason?: string;
  accountOpened: boolean;
  consultantUserId?: string;
  assistantUserId?: string;
  isAgency: boolean;
  commissionSplits: CommissionSplitDTO[];
  note?: string;
  changeReason?: string;
  /** 续费: the order this one continues. */
  previousOrderId?: string;
}

/** Finance phase 2: rules table, school payments and payroll. */
export interface FinanceRuleDTO {
  id: string;
  kind: string;
  employeeUserId?: string;
  employeeName?: string;
  key?: string;
  value: number;
  effectiveFrom: string;
  note?: string;
  createdByName?: string;
  createdAt: string;
}

export interface FinanceRuleKindInfo {
  kind: string;
  label: string;
  scope: 'employee' | 'key' | 'global';
  unit: 'percent' | 'yuan' | 'switch' | 'factor' | 'date';
  keys?: string[];
  hint: string;
}

export const FINANCE_RULE_KINDS: FinanceRuleKindInfo[] = [
  { kind: 'OfflineRate', label: '线下主顾问提成比例', scope: 'employee', unit: 'percent', hint: '可分配净利润 × 比例，按定金到账日选' },
  { kind: 'Staged', label: '线下按阶段发', scope: 'employee', unit: 'switch', hint: '定金预发、学校尾款付清后补发（Perrin、Lemon）' },
  { kind: 'OnlinePartnerRate', label: '线上合作课提成比例', scope: 'employee', unit: 'percent', hint: '（实收 − 合作方成本 − 助理提成）× 比例' },
  { kind: 'AssistantPer4Weeks', label: '线下助理每 4 周金额', scope: 'employee', unit: 'yuan', hint: '按课程周数折算，学生入学当月计' },
  { kind: 'AssistantOnlineRate', label: '助理线上合作课比例', scope: 'employee', unit: 'percent', hint: '学生实收 × 比例（11 Talk 自由预约、CPILS 等，Lisa 15%）' },
  { kind: 'AssistantFixedCourseRate', label: '助理 11 Talk 固定课程比例', scope: 'employee', unit: 'percent', hint: '学生实收 × 比例（Lisa、Iris 20%）；没填按上一条' },
  { kind: 'AssistantOnlineFactor', label: '主顾问的助理线上系数', scope: 'employee', unit: 'factor', hint: '选主顾问；Zoe 的单助理拿一半填 0.5' },
  { kind: 'BaseSalary', label: '底薪（每月）', scope: 'employee', unit: 'yuan', hint: '每月计入工资单' },
  { kind: 'NoCommission', label: '不参与提成', scope: 'employee', unit: 'switch', hint: '例如 Jenny；不能出现在提成比例里' },
  { kind: 'PartnerCostRate', label: '合作方成本比例', scope: 'key', unit: 'percent', keys: ['11 Talk/固定课程', '11 Talk/自由预约', 'CPILS'], hint: '学生实收 × 比例' },
  { kind: 'FloorPrice', label: '自营课底价（每节）', scope: 'key', unit: 'yuan', keys: ['25', '50'], hint: '按每节分钟数' },
  { kind: 'PayrollStart', label: '后台开始算工资的月份', scope: 'global', unit: 'date', hint: '之前的月份已在财务总表发过，不再计算' },
  { kind: 'MonthlyDeduction', label: '每月代扣（元）', scope: 'employee', unit: 'yuan', hint: '例如社保个人部分（Lemon ¥319）；备注写名称，填 0 停扣' },
  { kind: 'SimCardFee', label: '手机卡报销默认金额', scope: 'global', unit: 'yuan', hint: '员工填手机卡单号时勾选报销，默认 ¥36.80，可逐笔修改' },
  { kind: 'EntryQrFee', label: '入境二维码代填默认金额', scope: 'global', unit: 'yuan', hint: '上传入境二维码时勾选报销，默认 ¥2，可逐笔修改' },
];

export interface SchoolPaymentDTO {
  id: string;
  studentApplicationId: string;
  date: string;
  stage: string;
  amount: number;
  currencyCode: string;
  cnyEstimate: number;
  rateDate?: string;
  cnyActual?: number;
  account?: string;
  note?: string;
  ledgerNumber?: string;
  financeBalanceId?: string;
  balanceNumber?: string;
  createdByName?: string;
  createdAt: string;
  /** Bank slip or screenshot (2026-12-03). */
  proofFileName?: string | null;
  proofUrl?: string | null;
}

export interface PayrollLineDTO {
  key: string;
  category: string;
  label: string;
  detail?: string;
  month: string;
  amount: number;
  orderId?: string;
  orderNumber?: string;
  online: boolean;
  adjustmentId?: string;
  expenseClaimId?: string;
  /** Commission lines are checked by the employee, an assistant's also by the order's main consultant (2026-12-04). */
  needsCheck?: boolean;
  checkStatus?: '待核对' | '已核对' | '有异议';
  checkNote?: string;
  claimedAmount?: number;
  mainUserId?: string;
  mainName?: string;
  mainStatus?: '待核对' | '已核对' | '有异议';
  mainNote?: string;
  mainClaimedAmount?: number;
  resolution?: string;
  resolvedByName?: string;
}

export interface PayrollCheckItemDTO {
  key: string;
  amount: number;
  status: '已核对' | '有异议';
  claimedAmount?: number | null;
  note?: string;
}

/** An assistant's line on one of my orders, waiting for my check as main consultant. */
export interface PayrollMainCheckDTO {
  employeeUserId: string;
  employeeName: string;
  line: PayrollLineDTO;
}

/** 报销 (2026-12-04): SIM cards, entry-QR fees and office costs an employee paid, paid back with the payroll once approved. */
export interface ExpenseClaimDTO {
  id: string;
  number?: string;
  employeeUserId: string;
  employeeName?: string;
  kind: string;
  amount: number;
  spentOn: string;
  studentApplicationId?: string;
  orderNumber?: string;
  studentName?: string;
  platformOrderNumber?: string;
  proofFileName?: string;
  proofUrl?: string;
  note?: string;
  duplicateReason?: string;
  status: '待审核' | '已批准' | '已退回' | '已发';
  reviewNote?: string;
  reviewedByName?: string;
  payrollMonth?: string;
  createdAt: string;
}

export interface SaveExpenseClaim {
  kind: string;
  amount: number;
  spentOn?: string;
  studentApplicationId?: string;
  platformOrderNumber?: string;
  note?: string;
  duplicateReason?: string;
  proof?: File | null;
}

export const EXPENSE_CLAIM_KINDS = ['手机卡', '入境二维码', '行政', '其他'];

export interface PayrollSummaryDTO {
  userId: string;
  name: string;
  status: '已发' | '待发';
  baseSalary: number;
  offlineMain: number;
  offlineAssistant: number;
  online: number;
  adjustments: number;
  reimbursements: number;
  total: number;
  /** 无需核对, 待核对, 有异议 or 已核对 (待发工资明细，请核对). */
  checkState?: string;
  checkWaiting: number;
  checkDisputed: number;
  paidAmount?: number;
  paidAt?: string;
  paidByName?: string;
  lines: PayrollLineDTO[];
}

/** One employee's year at a glance (2026-12-04): paid months, past months still to pay, and the current month so far. */
export interface PayrollOverviewDTO {
  userId: string;
  name: string;
  year: number;
  startMonth: string;
  months: { month: string; status: '已发' | '待发' | '本月累计'; total: number; paidAmount?: number; paidAt?: string; fromSheet: boolean }[];
}

/** PaidByName of a month loaded from the employee's own pay sheet. */
export const PAYROLL_SHEET_IMPORTER = '工资表导入';

export interface PayrollMonthDTO {
  month: string;
  startMonth: string;
  employees: PayrollSummaryDTO[];
  issues: { orderId?: string; orderNumber?: string; online: boolean; message: string }[];
  referralFees: { orderId: string; orderNumber?: string; studentName: string; referrerName?: string; fee: number; paid: boolean; startDate?: string }[];
  mainChecks: PayrollMainCheckDTO[];
  withoutRules: string[];
  pendingClaims: number;
}

/** Finance phase 3: balances, expenses, anomalies and the monthly overview. */
export const BALANCE_KINDS = ['学校可抵扣余额', '在校佣金', '待结算佣金', '个人代付余额', '员工借款'] as const;
export const EXPENSE_CATEGORIES = ['房租', '工资社保', '软件订阅', '广告推广', '办公', '差旅', '教师工资', '退款损失', '其他'] as const;

export interface FinanceBalanceDTO {
  id: string;
  number: string;
  kind: string;
  holder: string;
  studentApplicationId?: string;
  orderNumber?: string;
  /** The student and school of the balance's order (在校佣金 from a direct payment: who paid the school). */
  studentName?: string | null;
  schoolId?: string | null;
  currencyCode: string;
  originalAmount: number;
  /** Yuan value of originalAmount when known; a use is valued pro rata. */
  cnyValue?: number | null;
  used: number;
  remaining: number;
  date: string;
  closed: boolean;
  note?: string;
  createdByName?: string;
  uses: { id: string; date: string; amount: number; studentApplicationId?: string; orderNumber?: string; schoolPaymentId?: string; note?: string }[];
}

export interface CompanyExpenseDTO {
  id: string;
  date: string;
  category: string;
  amount: number;
  currencyCode: string;
  cnyAmount: number;
  account?: string;
  payee?: string;
  countsInProfit: boolean;
  profitMonth: string;
  paid: boolean;
  paidDate?: string;
  note?: string;
  createdByName?: string;
}

export interface AnomalyDTO {
  type: string;
  orderId?: string;
  orderNumber?: string;
  studentName?: string;
  online: boolean;
  message: string;
  importedIssueId?: string;
  /** A 待顾问确认 item the order's 顾问 confirms with a note. */
  orderCheckId?: string;
  /** The chip it is counted under (2026-12-05): finance-sheet items are grouped by what has to be done. */
  group?: string;
  /** Why it matters now (pay or the books from the payroll start, a student not started); for history, why it does not. */
  impact?: string;
  /** What to do, in plain words, and where. */
  action?: string;
  /** The finance sheet's own words. */
  detail?: string;
  /** 顾问 or 老板/管理. */
  handler?: string;
  consultantName?: string;
  /** Nothing to change (no effect on pay or the books from the payroll start, or already handled): listed under 历史订单. */
  history?: boolean;
  /** For history: how it ended, with the note. */
  outcome?: string;
  /** Where it is fixed; the first is the main button. */
  fixes?: AnomalyFixDTO[];
}

/** edit:<part> (offline order editor), window:<section>:<line> (offline order window), online:<part>, profile:<id> or an admin page path. */
export interface AnomalyFixDTO {
  label: string;
  target: string;
}

export interface FinanceOverviewDTO {
  month: string;
  cashIn: number;
  cashOut: number;
  cashByType: { label: string; amount: number }[];
  orders: { orderId: string; orderNumber?: string; studentName?: string; online: boolean; received: number; cost: number; commission: number; referral: number; profit: number; realized: boolean; note?: string }[];
  orderProfit: number;
  baseSalaries: number;
  expenses: number;
  operatingProfit: number;
}

/** 订单按月查看 (GET /student-applications/monthly?month=2026-12). */
export interface OrderMonthCategoryDTO {
  key: 'registered' | 'entered' | 'paid' | 'collected' | 'rescheduled' | 'cancelled';
  label: string;
  orderIds: string[];
  orders: number;
  people: number;
  weeks: number;
  /** 本月已收款 / 本月代收款 only. */
  cnyAmount?: number;
  items?: number;
  /** 本月已收款: payments in another currency without a CNY ledger row, left out of the sum. */
  missingCnyItems: number;
}

export interface OrderMonthSummaryDTO {
  month: string;
  categories: OrderMonthCategoryDTO[];
  /** Every visible order whose start date was ever moved (改期过). */
  rescheduledOrderIds: string[];
}

/** A request to delete an order made by mistake, waiting for the owner (2026-12-05). */
export interface OrderDeletionRequestDTO {
  id: string;
  studentApplicationId: string;
  /** An online order's request (2026-12-05); studentApplicationId is then empty. */
  onlineOrderId?: string | null;
  orderNumber?: string;
  studentName?: string;
  schoolName?: string;
  startDate?: string;
  status?: string;
  reason: string;
  requestedByName?: string;
  requestedAt: string;
  /** Why the order cannot be deleted now, or empty. */
  blocked?: string | null;
}

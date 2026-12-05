import type { StudentOrderFieldsDTO } from './student-order.dto';

export interface StudentApplicationDocumentDTO {
  id: string;
  documentType: string;
  displayName: string;
  originalFileName: string;
  sizeBytes: number;
  isVisibleToStudent: boolean;
  uploadedAt: string;
  downloadUrl: string;
}

export type StudentPaymentReviewStatus = 'PendingReview' | 'Confirmed' | 'Returned';

export interface StudentPaymentDTO {
  id: string;
  /** Confirmed refunds of this payment (2026-12-03); totals count amount − refundedAmount. */
  refundedAmount?: number;
  studentApplicationId: string;
  studentName: string;
  schoolName: string;
  payerName: string;
  paymentType: string;
  amount: number;
  currencyCode: string;
  paidAt: string;
  paymentMethod: string;
  receivingAccount?: string;
  referenceNumber?: string;
  note?: string;
  reviewStatus: StudentPaymentReviewStatus;
  submittedByName?: string;
  submittedAt: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNote?: string;
  originalFileName: string;
  sizeBytes: number;
  isVisibleToStudent: boolean;
  downloadUrl: string;
  orderNumber?: string | null;
  /** 学校直收 (2026-12-03): the student paid the school directly; no money reached the company. */
  paidToSchool?: boolean;
  /** Yuan value of a confirmed 学校直收 payment. */
  cnyAmount?: number | null;
  /** 学生直付学校: the school's own price (中介金额) within this payment; the rest is our 在校佣金 at that school. */
  schoolNetAmount?: number | null;
  /** One transfer for several orders: its total and every part. */
  paymentGroupId?: string | null;
  groupTotal?: number | null;
  groupParts?: string[] | null;
  /** Warnings the submitter accepted (疑似重复, 多收). */
  warning?: string | null;
}

export interface SharedPaymentPart {
  studentApplicationId: string;
  paymentType: string;
  amount: number;
}

export interface StudentPaymentSubmissionDTO {
  payerName: string;
  paymentType: string;
  amount: number;
  currencyCode: string;
  paidAt: string;
  paymentMethod: string;
  receivingAccount?: string;
  referenceNumber?: string;
  note?: string;
  paidToSchool?: boolean;
  schoolNetAmount?: number;
  /** Submit despite the server's warnings (疑似重复, 多收). */
  confirmWarnings?: boolean;
}

export interface StudentFeeItemDTO {
  key: string;
  name: string;
  amount: number;
  currencyCode: string;
  dueDate?: string;
  note?: string;
}

/** Computed by the server on every read: per currency, fees due, confirmed payments and what is left. */
export interface StudentFeeSummaryDTO {
  currencyCode: string;
  totalDue: number;
  paid: number;
  remaining: number;
  /** Paid beyond what is due (多收). */
  overpaid?: number;
  nextDueDate?: string;
  nextDueAmount?: number;
  /** Short on a cancelled or history order (started before 2026-11-01): not chased, remaining is 0 (2026-12-05). */
  notCollected?: number;
  /** Paid beyond what is due on a history order: not refunded, overpaid is 0 (2026-12-05). */
  closedOverpaid?: number;
}

export interface StudentRequestedDocumentDTO {
  key: string;
  documentType: string;
  note?: string;
  /** 未上传 / 待确认 / 已收到 / 需重新上传, computed by the server. */
  uploadStatus?: string;
}

export type StudentSubmissionReviewStatus = 'PendingReview' | 'Accepted' | 'Returned';

export interface StudentSubmissionDTO {
  id: string;
  studentApplicationId: string;
  documentType: string;
  studentNote?: string;
  originalFileName: string;
  sizeBytes: number;
  reviewStatus: StudentSubmissionReviewStatus;
  submittedAt: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNote?: string;
  downloadUrl: string;
}

/** What a student may upload and a consultant may ask for. Keep in step with the server and the mini program. */
export const STUDENT_SUBMISSION_TYPES = ['护照首页', '证件照', '机票行程单', '签证材料', '付款截图', '保险资料', '其他'] as const;

export const STUDENT_FEE_CURRENCIES = ['CNY', 'USD', 'PHP', 'EUR', 'GBP', 'MYR'] as const;

/** Chinese currency names for every amount shown to people (codes stay in data). */
export const STUDENT_CURRENCY_NAMES: Record<string, string> = {
  CNY: '人民币',
  RMB: '人民币',
  USD: '美元',
  PHP: '比索',
  EUR: '欧元',
  GBP: '英镑',
  MYR: '马来西亚林吉特',
  SGD: '新加坡元',
};

export function studentCurrencyName(code: string | undefined | null): string {
  const upper = (code ?? '').toUpperCase();
  return STUDENT_CURRENCY_NAMES[upper] ?? upper;
}

export function studentMoney(amount: number, code: string): string {
  const value = (Number(amount) || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${value} ${studentCurrencyName(code)}`;
}

export type StudentEnrollmentType = '单人报名' | '亲子家庭' | '多人同行';

export interface StudentApplicationMemberDTO {
  key: string;
  name: string;
  relationship?: string;
  email?: string;
  phoneNumber?: string;
  /** yyyy-MM-dd; optional, read by the order's 系统报价 (未成年, a CIEC child's age). */
  birthDate?: string | null;
}

export interface StudentApplicationPlanDTO {
  key: string;
  participantKey: string;
  name: string;
  startDate?: string;
  weeks?: number;
  endDate?: string;
}

export interface StudentApplicationDTO {
  id: string;
  /** 续费订单 (2026-12-04): 在校续费 / 再次报名 or empty, and the order it follows; also sent to the student. */
  orderKind?: string | null;
  previousApplicationId?: string | null;
  studentFirstName: string;
  studentLastName: string;
  studentName: string;
  studentEmail?: string;
  studentPhone?: string;
  hasStudentAccount: boolean;
  enrollmentType: StudentEnrollmentType;
  enrollmentDate?: string;
  visaStatus: string;
  members: StudentApplicationMemberDTO[];
  coursePlans: StudentApplicationPlanDTO[];
  accommodationPlans: StudentApplicationPlanDTO[];
  studyWeeks?: number;
  schoolId: string;
  schoolName: string;
  courseName?: string;
  accommodationName?: string;
  startDate?: string;
  endDate?: string;
  status: string;
  studentVisibleNotes?: string;
  /** Sections hidden from the student (user decision 2026-12-03): see STUDENT_SECTIONS. */
  studentHiddenSections?: string[];
  /** Student views only (user request 2026-12-04): the student's own gender and passport number, from their profile. */
  studentGender?: string | null;
  studentPassportNumber?: string | null;
  /** Employees only: who last changed the order (its draft). */
  lastEditedByName?: string | null;
  internalNotes?: string;
  createdAt: string;
  lastUpdated: string;
  reviewStatus: 'Draft' | 'PendingReview' | 'Published';
  changeSummary?: string;
  submittedByName?: string;
  submittedAt?: string;
  publishedByName?: string;
  publishedAt?: string;
  /** Employees only, while not published: what the student will see change when it is published (server StudentChangeList). */
  pendingChanges?: string[];
  /** Employees only: what the student can see but was not told yet, and the last 提醒学生 (user decision 2026-12-04). */
  studentNotice?: StudentNoticeDTO;
  /** Employees only: 改期, 保留 and 取消 recorded with the 4-week deposit rule, newest first. */
  changes?: StudentApplicationChangeDTO[];
  documents: StudentApplicationDocumentDTO[];
  payments: StudentPaymentDTO[];
  feeItems?: StudentFeeItemDTO[];
  feeSummaries?: StudentFeeSummaryDTO[];
  requestedDocuments?: StudentRequestedDocumentDTO[];
  consultantName?: string;
  /** Employee accounts linked to the record (主顾问 and 助理顾问); never sent to students. */
  consultantUserId?: string;
  assistantUserId?: string;
  /** Order fields (finance phase 1); employees only. */
  order?: StudentOrderFieldsDTO;
  submissions?: StudentSubmissionDTO[];
}

export interface CreateStudentApplicationDTO {
  email?: string;
  phoneNumber?: string;
  enrollmentType: StudentEnrollmentType;
  enrollmentDate?: string;
  visaStatus: string;
  members: StudentApplicationMemberDTO[];
  coursePlans: StudentApplicationPlanDTO[];
  accommodationPlans: StudentApplicationPlanDTO[];
  firstName: string;
  lastName?: string;
  schoolId: string;
  courseName?: string;
  accommodationName?: string;
  startDate?: string;
  endDate?: string;
  status: string;
  studentVisibleNotes?: string;
  studentHiddenSections?: string[];
  internalNotes?: string;
  feeItems: StudentFeeItemDTO[];
  requestedDocuments: StudentRequestedDocumentDTO[];
  consultantName?: string;
  consultantUserId?: string;
  assistantUserId?: string;
  /** Order fields (finance phase 1); employees only. */
  order?: StudentOrderFieldsDTO;
}

/** One row of a student record history (user decision 2026-11-30): who changed what, when, before and after, and why. */
export interface ChangeLogEntryDTO {
  field: string;
  oldValue?: string;
  newValue?: string;
  reason?: string;
  changedByName?: string;
  changedAt: string;
}

export interface UpdateStudentApplicationDTO {
  /** Required by the server when any fee amount changes. */
  changeReason?: string;
  email?: string;
  phoneNumber?: string;
  enrollmentType: StudentEnrollmentType;
  enrollmentDate?: string;
  visaStatus: string;
  members: StudentApplicationMemberDTO[];
  coursePlans: StudentApplicationPlanDTO[];
  accommodationPlans: StudentApplicationPlanDTO[];
  firstName: string;
  lastName?: string;
  schoolId: string;
  courseName?: string;
  accommodationName?: string;
  startDate?: string;
  endDate?: string;
  status: string;
  studentVisibleNotes?: string;
  studentHiddenSections?: string[];
  internalNotes?: string;
  feeItems: StudentFeeItemDTO[];
  requestedDocuments: StudentRequestedDocumentDTO[];
  consultantName?: string;
  consultantUserId?: string;
  assistantUserId?: string;
  /** Order fields (finance phase 1); employees only. */
  order?: StudentOrderFieldsDTO;
}

/**
 * Order statuses (user decision 2026-12-01). 已签合同 is the same as the order's 合同已签 confirmation. Older names (资料准备,
 * 已提交学校, 已收到录取通知书) are renamed by migration RenameApplicationStatuses and by the server when it reads old snapshots.
 */
export const STUDENT_APPLICATION_STATUSES = [
  '已注册',
  '等待学校审核',
  '已签合同',
  '已发入学通知',
  '签证办理中',
  '行前准备',
  '已入学',
  '已完成',
  '保留',
  '已取消',
] as const;

export const STUDENT_VISA_STATUSES = [
  '未确认',
  '无需办理',
  '未办理',
  '资料准备',
  '已递交',
  '审理中',
  '待补件',
  '已获签',
  '被拒/重新办理',
] as const;

/**
 * What a student can be shown, each with its own switch in the order (user decision 2026-12-03); files have their own switch. A new
 * order starts with every switch off and the consultant ticks each one (user request 2026-12-05). 签证进度 is never shown to students.
 */
export const STUDENT_SECTIONS = [
  { key: 'personal', label: '个人信息', hint: '性别、证件号、邮箱、电话、同行人员' },
  { key: 'plans', label: '课程住宿', hint: '课程、房型、周数' },
  { key: 'fees', label: '费用与付款', hint: '要付多少、已付多少' },
  { key: 'notes', label: '顾问留言', hint: '审核后给学生看的说明' },
  { key: 'requested', label: '待上传资料', hint: '要学生上传的证件和资料' },
] as const;

/** Whether the student is shown a section of this order. */
export function studentSees(application: { studentHiddenSections?: string[] }, key: string): boolean {
  return !(application.studentHiddenSections ?? []).includes(key);
}

/**
 * 提醒学生 (user decision 2026-12-04): syncing never messages the student; what they can already see but were not told waits here
 * until an employee sends it (email, WeChat or both) or sets it aside.
 */
export interface StudentNoticeDTO {
  pending: boolean;
  since?: string;
  /** What waits, in the student's words (the lines of the email). */
  lines: string[];
  /** The message's first line. */
  preview?: string;
  hasAccount: boolean;
  canEmail: boolean;
  canWeChat: boolean;
  sentAt?: string;
  sentByName?: string;
  /** 邮件、微信 / 邮件 / 微信 / 不用提醒 / 已自己告诉学生 */
  sentHow?: string;
}

export interface StudentNoticeResultDTO {
  application: StudentApplicationDTO;
  how: string;
  note?: string;
}

/** 改期, 保留 or 取消, recorded by a consultant (POST student-applications/{id}/changes); students cannot create one. */
export type StudentApplicationChangeType = 'Reschedule' | 'Hold' | 'Cancel';

export const STUDENT_CHANGE_LABELS: Record<StudentApplicationChangeType, string> = {
  Reschedule: '改期',
  Hold: '保留',
  Cancel: '取消',
};

export interface StudentApplicationChangeDTO {
  id: string;
  changeType: StudentApplicationChangeType;
  requestedOn: string;
  reason: string;
  originalStartDate?: string;
  newStartDate?: string;
  daysBeforeStart?: number;
  depositOutcome: string;
  depositRetainedUntil?: string;
  previousStatus: string;
  newStatus: string;
  specialApprovalReason?: string;
  internalNote?: string;
  createdByName?: string;
  createdAt: string;
}

export interface CreateStudentApplicationChangeDTO {
  changeType: StudentApplicationChangeType;
  requestedOn: string;
  reason: string;
  newStartDate?: string;
  internalNote?: string;
  specialApprovalReason?: string;
}

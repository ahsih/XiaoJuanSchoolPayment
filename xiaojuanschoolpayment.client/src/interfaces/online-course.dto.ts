/**
 * Online course follow-up (2026-12-05): refunds, 付合作方, 续费, 提醒 marks, the teacher list, 固定排课, lesson records, the 每日课表 and
 * 暂停/保留. Mirrors XiaoJuanSchoolPayment.Server/Data/DTO/OnlineOrderDTO.cs. Lesson times are 北京时间 wall-clock values without a zone.
 */

export const LESSON_KINDS = ['预约', '调课', '请假', '老师请假', '代课', '补课', '缺席'] as const;
export type LessonKind = (typeof LESSON_KINDS)[number];
export const LESSON_REMEDIES = ['补课', '顺延'] as const;
export const ONLINE_REFUND_KINDS = ['多付退回', '改付对公退回', '取消退款', '其他'] as const;
export const ONLINE_REFUND_METHODS = ['原路退回', '微信', '支付宝', '银行转账', '其他'] as const;
export const WEEKDAY_NAMES = ['一', '二', '三', '四', '五', '六', '日'] as const;

export interface OnlineReminderMarkDTO {
  at: string;
  by?: string;
}

export interface OnlineLessonSummaryDTO {
  total: number;
  taken: number;
  upcoming: number;
  unscheduled: number;
  left: number;
  expired: number;
  nextAt?: string;
  nextTeacherName?: string;
  lastAt?: string;
  planLines: string[];
  teacherNames: string[];
  deferred: number;
  openMakeUps: number;
  unnotified: number;
  studentChangesThisWeek: number;
  endsOn?: string;
  /** 预计结课: the last lesson once every lesson is scheduled, else the expiry date. */
  finishOn?: string;
}

export interface OnlinePauseDTO {
  from: string;
  to?: string;
  days: number;
  reason?: string;
  kind?: string;
}

export interface OnlineScheduleDTO {
  id: string;
  teacherId: string;
  teacherName?: string;
  weekdays: number[];
  startTime: string;
  minutes: number;
  from: string;
  to?: string;
  note?: string;
  createdByName?: string;
  createdAt: string;
  state: 'past' | 'current' | 'future';
  text: string;
}

export interface SaveOnlineScheduleDTO {
  teacherId: string;
  weekdays: number[];
  startTime: string;
  minutes?: number;
  from: string;
  to?: string;
  note?: string;
  replacesId?: string;
  confirm?: boolean;
}

export interface OnlineLessonEventDTO {
  id: string;
  kind: string;
  originalAt?: string;
  at?: string;
  teacherId?: string;
  teacherName?: string;
  minutes: number;
  note?: string;
  warning?: string;
  remedy?: string;
  makeUpForId?: string;
  madeUp: boolean;
  notifiedAt?: string;
  notifiedByName?: string;
  createdByName?: string;
  createdAt: string;
}

export interface SaveOnlineLessonDTO {
  kind: string;
  originalAt?: string;
  at?: string;
  teacherId?: string;
  minutes?: number;
  note?: string;
  remedy?: string;
  makeUpForId?: string;
  confirm?: boolean;
}

/** One lesson of a plan; from the 每日课表 it also carries its order and student. */
export interface OnlineLessonDTO {
  at: string;
  minutes: number;
  teacherId?: string;
  teacherName?: string;
  originalTeacherName?: string;
  /** 正常, 调课, 代课, 补课, 预约, 请假, 老师请假, 缺席 or 已调走. */
  status: string;
  counted: boolean;
  planned: boolean;
  scheduleId?: string;
  eventId?: string;
  movedFrom?: string;
  movedTo?: string;
  deferred: boolean;
  overTotal: boolean;
  note?: string;
  remedy?: string;
  notifiedAt?: string;
  notifiedByName?: string;
  number: number;
  orderId?: string;
  orderNumber?: string;
  studentName?: string;
  studentPhone?: string;
  studentWeChat?: string;
  partner?: string;
  packageName?: string;
  consultantName?: string;
  assistantName?: string;
  lessonsLeft: number;
}

export interface OnlineOrderLessonsDTO {
  summary: OnlineLessonSummaryDTO;
  schedules: OnlineScheduleDTO[];
  lessons: OnlineLessonDTO[];
  events: OnlineLessonEventDTO[];
}

export interface OnlineTeacherDTO {
  id: string;
  name: string;
  partner: string;
  note?: string;
  active: boolean;
  studentCount: number;
  used: boolean;
}

export interface SaveOnlineTeacherDTO {
  name: string;
  partner: string;
  note?: string;
  active: boolean;
}

export interface TeacherLeaveDTO {
  teacherId: string;
  lessons: { orderId: string; at: string }[];
  /** 补课, 顺延 or 代课 (with coverTeacherId). */
  remedy: string;
  coverTeacherId?: string;
  note?: string;
}

export interface OnlineOrderRefundDTO {
  id: string;
  onlineOrderId: string;
  orderNumber?: string;
  studentName?: string;
  onlineOrderPaymentId: string;
  paymentText?: string;
  amount: number;
  currencyCode: string;
  kind: string;
  /** A 取消退款 after the course account was opened: only the owner confirms it. */
  policyException: boolean;
  method: string;
  reason: string;
  status: 'PendingReview' | 'Confirmed' | 'Returned';
  refundedAt?: string;
  cnyAmount?: number;
  hasProof: boolean;
  submittedByName?: string;
  submittedAt: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface SubmitOnlineRefundDTO {
  onlineOrderPaymentId: string;
  amount: number;
  kind: string;
  method: string;
  reason: string;
}

export interface OnlinePartnerPaymentDTO {
  id: string;
  onlineOrderId: string;
  orderNumber?: string;
  studentName?: string;
  packageName?: string;
  partner: string;
  amount: number;
  currencyCode: string;
  dueDate?: string;
  note?: string;
  status: 'Pending' | 'Paid' | 'Returned';
  submittedByName?: string;
  submittedAt: string;
  paidAt?: string;
  cnyAmount?: number;
  account?: string;
  transferGroupId?: string;
  hasProof: boolean;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNote?: string;
  orderReceivedCny?: number;
}

export interface SubmitPartnerPaymentDTO {
  amount: number;
  currencyCode: string;
  dueDate?: string;
  note?: string;
}

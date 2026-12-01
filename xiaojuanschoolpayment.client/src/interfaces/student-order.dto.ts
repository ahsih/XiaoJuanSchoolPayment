/** Finance phase 1: order fields on a student record, student records (one per person), ledger rows and the performance board. */

export interface StudentOrderFieldsDTO {
  /** Read-only: LX-0001. */
  orderNumber?: string;
  studentProfileId?: string;
  /** Read-only. */
  studentProfileName?: string;
  country?: string;
  previousApplicationId?: string;
  quoteAmount?: number;
  quoteCurrencyCode?: string;
  quoteCnyAmount?: number;
  quoteRateDate?: string;
  referrerProfileId?: string;
  referrerName?: string;
  referralFee?: number;
  referralFeePaid?: boolean;
  cancelReason?: string;
  /** Read-only. */
  cancelledAt?: string;
  /** Read-only: first confirmed student payment; the order is a deal of that month. */
  dealDate?: string;
}

export const ORDER_COUNTRIES = ['菲律宾', '爱尔兰', '英国', '新加坡', '马来西亚', '加拿大', '美国', '澳大利亚', '新西兰', '马耳他', '其他'] as const;

export interface StudentProfileOrderDTO {
  id: string;
  orderNumber?: string;
  schoolName: string;
  startDate?: string;
  status: string;
  /** An online (OL) order, opened on the online orders page. */
  online?: boolean;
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
export const ONLINE_STATUSES = ['进行中', '已结束', '已取消'] as const;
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
  commissionSplits: CommissionSplitDTO[];
  note?: string;
  paidCny: number;
  remainingCny: number;
  fullyPaidDate?: string;
  createdByName?: string;
  createdAt: string;
  lastUpdated: string;
  payments: OnlineOrderPaymentDTO[];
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
  commissionSplits: CommissionSplitDTO[];
  note?: string;
  changeReason?: string;
}

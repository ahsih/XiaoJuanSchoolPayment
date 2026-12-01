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
  studentApplicationId: string;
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
}

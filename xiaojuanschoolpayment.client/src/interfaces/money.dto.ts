/** Money rights of the signed-in employee (user decision 2026-12-03): the owner has all three; others only what the owner opened. */
export interface MoneyRightsDTO {
  receipts: boolean;
  schoolPayments: boolean;
  refunds: boolean;
}

export interface SetMoneyRightsDTO {
  canConfirmReceipts: boolean;
  canPaySchools: boolean;
  canConfirmRefunds: boolean;
}

export interface SchoolPayeeAccountDTO {
  id: string;
  schoolId: string;
  accountName: string;
  bankName: string;
  accountNumber: string;
  swiftCode?: string | null;
  bankAddress?: string | null;
  currencyCode?: string | null;
  note?: string | null;
  isDefault: boolean;
  isArchived: boolean;
  createdByName?: string | null;
  createdAt: string;
  verifiedByName?: string | null;
  verifiedAt?: string | null;
}

export interface SaveSchoolPayeeAccountDTO {
  schoolId: string;
  accountName: string;
  bankName: string;
  accountNumber: string;
  swiftCode?: string | null;
  bankAddress?: string | null;
  currencyCode?: string | null;
  note?: string | null;
  isDefault: boolean;
}

export type MoneyRequestStatus = 'Pending' | 'Paid' | 'Confirmed' | 'Returned';
/** Verified: paid to before and unchanged; Unverified: never paid to; Changed: edited since the request; Missing: deleted. */
export type PayeeAccountStatus = 'Verified' | 'Unverified' | 'Changed' | 'Missing';

export interface SchoolPaymentRequestDTO {
  id: string;
  studentApplicationId: string;
  orderNumber?: string | null;
  studentName?: string | null;
  schoolName?: string | null;
  stage: string;
  amount: number;
  currencyCode: string;
  dueDate?: string | null;
  schoolPayeeAccountId?: string | null;
  payeeAccountSnapshot: string;
  payeeAccountStatus: PayeeAccountStatus;
  payeeAccountIsDefault: boolean;
  note?: string | null;
  status: MoneyRequestStatus;
  submittedByName?: string | null;
  submittedAt: string;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  schoolPaymentId?: string | null;
}

export interface SubmitSchoolPaymentRequestDTO {
  stage: string;
  amount: number;
  currencyCode: string;
  dueDate?: string | null;
  schoolPayeeAccountId: string;
  note?: string | null;
}

export interface StudentRefundDTO {
  id: string;
  studentApplicationId: string;
  orderNumber?: string | null;
  studentName?: string | null;
  schoolName?: string | null;
  studentPaymentId: string;
  paymentSummary?: string | null;
  amount: number;
  currencyCode: string;
  method: string;
  reason: string;
  status: MoneyRequestStatus;
  refundedAt?: string | null;
  cnyAmount?: number | null;
  submittedByName?: string | null;
  submittedAt: string;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  /** 多付退回, 改付对公退回, 取消报名退款 or 其他. */
  kind: string;
  /** A 定金 refunded on cancellation against the company rule; only the owner confirms it. */
  depositException: boolean;
  proofFileName?: string | null;
  proofUrl?: string | null;
}

export interface SubmitStudentRefundDTO {
  studentPaymentId: string;
  amount: number;
  method: string;
  reason: string;
  kind: string;
  depositException: boolean;
}

export interface ConfirmStudentRefundDTO {
  refundedAt?: string | null;
  cnyAmount?: number | null;
  note?: string | null;
}

export interface MoneyQueueDTO {
  schoolPaymentRequests: SchoolPaymentRequestDTO[];
  refunds: StudentRefundDTO[];
  heldCommissions?: SchoolHeldCommissionDTO[];
}

/** 在校佣金 on one order (2026-12-03). */
export interface SchoolHeldCommissionDTO {
  id: string;
  studentApplicationId: string;
  orderNumber?: string | null;
  studentName?: string | null;
  schoolName?: string | null;
  amount: number;
  currencyCode: string;
  note?: string | null;
  status: MoneyRequestStatus;
  cnyAmount?: number | null;
  balanceNumber?: string | null;
  balanceRemaining?: number | null;
  submittedByName?: string | null;
  submittedAt: string;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
}

export interface SchoolCommissionReceiptDTO {
  id: string;
  holder: string;
  amount: number;
  currencyCode: string;
  cnyAmount: number;
  receivedAt: string;
  account?: string | null;
  note?: string | null;
  ledgerNumber?: string | null;
  proofFileName?: string | null;
  proofUrl?: string | null;
  createdByName?: string | null;
}

/** Commission one school holds for us in one currency. */
export interface SchoolHeldSummaryDTO {
  holder: string;
  currencyCode: string;
  total: number;
  collected: number;
  offset: number;
  otherUsed: number;
  remaining: number;
  balances: {
    balanceId: string;
    number: string;
    studentApplicationId?: string | null;
    orderNumber?: string | null;
    studentName?: string | null;
    amount: number;
    remaining: number;
    date: string;
  }[];
  receipts: SchoolCommissionReceiptDTO[];
}

export interface SaveSchoolCommissionReceiptDTO {
  holder: string;
  currencyCode: string;
  amount: number;
  cnyAmount: number;
  receivedAt: string;
  account?: string | null;
  note?: string | null;
}

/** 多付退回, 改付对公退回, 取消报名退款, 其他 (user decision 2026-12-03). */
export const REFUND_KINDS = ['多付退回', '改付对公退回', '取消报名退款', '其他'] as const;
export const DEPOSIT_RULE = '按公司规定，报名定金不退（入学前 4 周以上申请的，可以改期或保留一年）。';

/**
 * A money time as the pages show it. A UTC time from the server (submitted, reviewed: it ends in Z) shows in the browser's
 * time. A time someone entered (when a student paid, a refund went out: no zone) shows as entered, the date alone when no
 * time was entered (older records keep 00:00).
 */
export function moneyTime(value: string | null | undefined): string {
  if (!value) return '';
  if (/(Z|[+-]\d{2}:?\d{2})$/.test(value)) {
    const at = new Date(value);
    if (Number.isNaN(at.getTime())) return value;
    const pad = (part: number) => String(part).padStart(2, '0');
    return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())} ${pad(at.getHours())}:${pad(at.getMinutes())}`;
  }
  const [date, time = ''] = value.split('T');
  const minute = time.slice(0, 5);
  return minute && minute !== '00:00' ? `${date} ${minute}` : date;
}

/** Today's date and the current minute in the browser's time, for a payment-time field that is never left empty. */
export function nowParts(): { date: string; time: string } {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return {
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
  };
}

/**
 * How close a 付学校申请 is to the school's deadline (2026-12-03): 已过期 N 天, 今天到期 or N 天后到期 within 3 days; empty otherwise.
 * Days count in China time, like every other money date.
 */
export function schoolDueLabel(dueDate: string | null | undefined, today = nowParts().date): { text: string; overdue: boolean } | null {
  if (!dueDate) return null;
  const due = Date.parse(dueDate.slice(0, 10) + 'T00:00:00Z');
  const now = Date.parse(today + 'T00:00:00Z');
  if (!Number.isFinite(due) || !Number.isFinite(now)) return null;
  const days = Math.round((due - now) / 86400000);
  if (days < 0) return { text: `已过期 ${-days} 天`, overdue: true };
  if (days === 0) return { text: '今天到期', overdue: true };
  if (days <= 3) return { text: `${days} 天后到期`, overdue: false };
  return null;
}

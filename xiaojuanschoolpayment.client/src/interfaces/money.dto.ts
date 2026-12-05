import { OnlineOrderRefundDTO, OnlinePartnerPaymentDTO } from './online-course.dto';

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
/** Offset: 在校佣金 pays the whole request, no bank account (2026-12-04). */
export type PayeeAccountStatus = 'Verified' | 'Unverified' | 'Changed' | 'Missing' | 'Offset';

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
  /** Part to take from offsetHolder's 在校佣金 (2026-12-04); the rest is paid by bank. */
  offsetAmount?: number | null;
  offsetHolder?: string | null;
}

export interface SubmitSchoolPaymentRequestDTO {
  stage: string;
  amount: number;
  currencyCode: string;
  dueDate?: string | null;
  /** Not needed when 在校佣金 pays the whole amount. */
  schoolPayeeAccountId?: string | null;
  note?: string | null;
  offsetAmount?: number | null;
  offsetHolder?: string | null;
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
  /** The amount actually refunded, in the refund's currency; the requested amount when left out. */
  amount?: number | null;
  refundedAt?: string | null;
  cnyAmount?: number | null;
  note?: string | null;
}

export interface MoneyQueueDTO {
  schoolPaymentRequests: SchoolPaymentRequestDTO[];
  refunds: StudentRefundDTO[];
  /** 线上订单 refunds and 付合作方 requests (2026-12-05); older servers leave them out. */
  onlineRefunds?: OnlineOrderRefundDTO[];
  partnerPayments?: OnlinePartnerPaymentDTO[];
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
  /** 银行转账 or 现金 (2026-12-04). */
  method?: string;
  collectedBy?: string | null;
  receivedCurrencyCode?: string | null;
  receivedAmount?: number | null;
}

/** Money one school holds for us in one currency (学校代收, 在校佣金, 学校可抵扣余额): where it came from and where it went. */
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
    kind?: string | null;
    /** Where it came from: the student's payment type (学生直付学校) or the balance note. */
    source?: string | null;
    /** Where it went: which student's school fee, or sent to us. */
    uses: { date: string; amount: number; text: string }[];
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
  /** 银行转账 or 现金 (collected at the school, 2026-12-04). */
  method?: string | null;
  collectedBy?: string | null;
  /** What was handed over when it is another currency (pesos for a dollar balance). */
  receivedCurrencyCode?: string | null;
  receivedAmount?: number | null;
}

/** 在校佣金账户 (2026-12-04): one line of a school's commission statement, with the balance after it. */
export interface CommissionLineDTO {
  key: string;
  date: string;
  kind: string;
  amount: number;
  balance: number;
  studentApplicationId?: string | null;
  orderNumber?: string | null;
  /** Empty for a 顾问 when the order is another consultant's (otherConsultant). */
  studentName?: string | null;
  otherConsultant: boolean;
  otherSchool?: string | null;
  detail?: string | null;
  ledgerNumber?: string | null;
  proofUrl?: string | null;
  proofFileName?: string | null;
  createdByName?: string | null;
  deleteKind?: 'receipt' | 'transfer' | 'adjustment' | null;
  deleteId?: string | null;
}

export interface CommissionCheckDTO {
  id: string;
  date: string;
  schoolAmount: number;
  ourAmount: number;
  note?: string | null;
  proofUrl?: string | null;
  proofFileName?: string | null;
  createdByName?: string | null;
}

/** 学生直付学校 still to come: not confirmed yet (待确认到账) or without its 中介金额 (待填中介金额). */
export interface CommissionPendingDTO {
  studentApplicationId: string;
  orderNumber?: string | null;
  studentName?: string | null;
  otherConsultant: boolean;
  paid: number;
  amount?: number | null;
  paidAt: string;
  status: string;
}

export interface CommissionAccountDTO {
  holder: string;
  currencyCode: string;
  remaining: number;
  totalIn: number;
  totalOut: number;
  pendingAmount: number;
  pending: CommissionPendingDTO[];
  lastDate?: string | null;
  checks: CommissionCheckDTO[];
  /** Oldest first. */
  lines: CommissionLineDTO[];
  orders: { id: string; orderNumber?: string | null; studentName?: string | null }[];
}

export interface CommissionAccountsDTO {
  accounts: CommissionAccountDTO[];
  schools: string[];
  /** Records cash, transfers and adjustments: the owner and employees given school payments. */
  canMove: boolean;
  /** Records a school's statement: also 管理. */
  canCheck: boolean;
  isOwner: boolean;
  currentUserName?: string | null;
}

export interface SaveCommissionTransferDTO {
  fromHolder: string;
  fromCurrencyCode: string;
  fromAmount: number;
  toHolder: string;
  toCurrencyCode: string;
  toAmount?: number | null;
  date: string;
  note?: string | null;
}

export interface SaveCommissionAdjustmentDTO {
  holder: string;
  currencyCode: string;
  amount: number;
  date: string;
  reason: string;
  note: string;
  studentApplicationId?: string | null;
  cnyAmount?: number | null;
}

export const COMMISSION_ADD_REASONS = ['学校奖励佣金', '补登佣金', '对账差额', '其他调整'] as const;
export const COMMISSION_TAKE_REASONS = ['学校扣回佣金', '对账差额', '其他调整'] as const;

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

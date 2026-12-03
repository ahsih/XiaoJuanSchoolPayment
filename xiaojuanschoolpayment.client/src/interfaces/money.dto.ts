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
}

export interface SubmitStudentRefundDTO {
  studentPaymentId: string;
  amount: number;
  method: string;
  reason: string;
}

export interface ConfirmStudentRefundDTO {
  refundedAt?: string | null;
  cnyAmount?: number | null;
  note?: string | null;
}

export interface MoneyQueueDTO {
  schoolPaymentRequests: SchoolPaymentRequestDTO[];
  refunds: StudentRefundDTO[];
}

/** A payment's date and time as the pages show it: the date alone when no time was entered (older records keep 00:00). */
export function moneyTime(value: string | null | undefined): string {
  if (!value) return '';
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

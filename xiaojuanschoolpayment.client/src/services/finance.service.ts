import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ChangeLogEntryDTO } from '../interfaces/student-application.dto';
import {
  AnomalyDTO,
  CompanyExpenseDTO,
  FinanceBalanceDTO,
  FinanceOverviewDTO,
  FinanceRuleDTO,
  PayrollMonthDTO,
  PayrollCheckItemDTO,
  PayrollOverviewDTO,
  ExpenseClaimDTO,
  SaveExpenseClaim,
  PayrollSummaryDTO,
  SchoolPaymentDTO,
  LedgerEntryDTO,
  OnlineOrderDTO,
  OnlineOrderPaymentDTO,
  SaveOnlineOrderDTO,
  PerformanceBoardDTO,
  SaveStudentProfileDTO,
  StudentProfileDTO,
  UnlinkedStudentOrderDTO,
} from '../interfaces/student-order.dto';

/** Yuan per unit of each currency, from the same Frankfurter/ECB rates the quotes use (user decision 2026-11-30). */
export interface CnyRates {
  date: string;
  source: string;
  cnyPer: Record<string, number>;
}

/** Finance phase 1: student records, ledger, performance board and live rates for recording yuan amounts. */
@Injectable({ providedIn: 'root' })
export class FinanceService {
  private readonly http = inject(HttpClient);

  searchProfiles(search = ''): Observable<StudentProfileDTO[]> {
    return this.http.get<StudentProfileDTO[]>('/student-profiles', { headers: this.authHeaders(), params: search ? { search } : {} });
  }

  /** Offline orders without a 学生档案, for the 学生档案 list (2026-12-03). */
  unlinkedOrders(search = ''): Observable<UnlinkedStudentOrderDTO[]> {
    return this.http.get<UnlinkedStudentOrderDTO[]>('/student-profiles/unlinked-orders', { headers: this.authHeaders(), params: search ? { search } : {} });
  }

  getProfile(id: string): Observable<StudentProfileDTO> {
    return this.http.get<StudentProfileDTO>(`/student-profiles/${id}`, { headers: this.authHeaders() });
  }

  createProfile(profile: SaveStudentProfileDTO): Observable<StudentProfileDTO> {
    return this.http.post<StudentProfileDTO>('/student-profiles', profile, { headers: this.authHeaders() });
  }

  updateProfile(id: string, profile: SaveStudentProfileDTO): Observable<StudentProfileDTO> {
    return this.http.put<StudentProfileDTO>(`/student-profiles/${id}`, profile, { headers: this.authHeaders() });
  }

  ledger(month: string): Observable<LedgerEntryDTO[]> {
    return this.http.get<LedgerEntryDTO[]>('/finance/ledger', { headers: this.authHeaders(), params: { month } });
  }

  performance(month: string): Observable<PerformanceBoardDTO> {
    return this.http.get<PerformanceBoardDTO>('/finance/performance', { headers: this.authHeaders(), params: { month } });
  }

  onlineOrders(search = ''): Observable<OnlineOrderDTO[]> {
    return this.http.get<OnlineOrderDTO[]>('/online-orders', { headers: this.authHeaders(), params: search ? { search } : {} });
  }

  saveOnlineOrder(id: string | null, order: SaveOnlineOrderDTO): Observable<OnlineOrderDTO> {
    return id
      ? this.http.put<OnlineOrderDTO>(`/online-orders/${id}`, order, { headers: this.authHeaders() })
      : this.http.post<OnlineOrderDTO>('/online-orders', order, { headers: this.authHeaders() });
  }

  onlineOrderChangeLog(id: string): Observable<ChangeLogEntryDTO[]> {
    return this.http.get<ChangeLogEntryDTO[]>(`/online-orders/${id}/change-log`, { headers: this.authHeaders() });
  }

  pendingOnlinePayments(): Observable<OnlineOrderPaymentDTO[]> {
    return this.http.get<OnlineOrderPaymentDTO[]>('/online-orders/payment-reviews', { headers: this.authHeaders() });
  }

  submitOnlinePayment(orderId: string, payment: Record<string, string>, file: File): Observable<OnlineOrderPaymentDTO> {
    const body = new FormData();
    body.append('file', file);
    Object.entries(payment).forEach(([key, value]) => body.append(key, value));
    return this.http.post<OnlineOrderPaymentDTO>(`/online-orders/${orderId}/payments`, body, { headers: this.authHeaders() });
  }

  confirmOnlinePayment(orderId: string, paymentId: string, cny?: { cnyAmount: number; rateDate?: string; rateSource?: string }): Observable<OnlineOrderPaymentDTO> {
    return this.http.post<OnlineOrderPaymentDTO>(`/online-orders/${orderId}/payments/${paymentId}/confirm`, { note: '', ...cny }, { headers: this.authHeaders() });
  }

  returnOnlinePayment(orderId: string, paymentId: string, reason: string): Observable<OnlineOrderPaymentDTO> {
    return this.http.post<OnlineOrderPaymentDTO>(`/online-orders/${orderId}/payments/${paymentId}/return`, { reason }, { headers: this.authHeaders() });
  }

  deleteOnlinePayment(orderId: string, paymentId: string): Observable<void> {
    return this.http.delete<void>(`/online-orders/${orderId}/payments/${paymentId}`, { headers: this.authHeaders() });
  }

  onlineReceipt(orderId: string, paymentId: string): Observable<Blob> {
    return this.http.get(`/online-orders/${orderId}/payments/${paymentId}/receipt`, { headers: this.authHeaders(), responseType: 'blob' });
  }

  rules(): Observable<FinanceRuleDTO[]> {
    return this.http.get<FinanceRuleDTO[]>('/finance/rules', { headers: this.authHeaders() });
  }

  addRule(rule: { kind: string; employeeUserId?: string; key?: string; value: number; effectiveFrom: string; note?: string }): Observable<unknown> {
    return this.http.post('/finance/rules', rule, { headers: this.authHeaders() });
  }

  deleteRule(id: string): Observable<void> {
    return this.http.delete<void>(`/finance/rules/${id}`, { headers: this.authHeaders() });
  }

  schoolPayments(applicationId: string): Observable<SchoolPaymentDTO[]> {
    return this.http.get<SchoolPaymentDTO[]>('/finance/school-payments', { headers: this.authHeaders(), params: { applicationId } });
  }

  /** With schoolPaymentRequestId it pays that 付学校申请 (2026-12-03). */
  /** Records a school payment (or 学校退回) with its bank slip; the proof is required unless it is paid from a balance. */
  addSchoolPayment(payment: Partial<SchoolPaymentDTO> & { schoolPaymentRequestId?: string; offsets?: string }, proof?: File | null): Observable<SchoolPaymentDTO> {
    const body = new FormData();
    Object.entries(payment).forEach(([key, value]) => { if (value != null && value !== '') body.append(key, String(value)); });
    if (proof) body.append('proof', proof);
    return this.http.post<SchoolPaymentDTO>('/finance/school-payments', body, { headers: this.authHeaders() });
  }

  uploadSchoolPaymentProof(id: string, proof: File): Observable<SchoolPaymentDTO> {
    const body = new FormData();
    body.append('proof', proof);
    return this.http.post<SchoolPaymentDTO>(`/finance/school-payments/${id}/proof`, body, { headers: this.authHeaders() });
  }

  updateSchoolPayment(payment: SchoolPaymentDTO): Observable<SchoolPaymentDTO> {
    return this.http.put<SchoolPaymentDTO>(`/finance/school-payments/${payment.id}`, payment, { headers: this.authHeaders() });
  }

  deleteSchoolPayment(id: string): Observable<void> {
    return this.http.delete<void>(`/finance/school-payments/${id}`, { headers: this.authHeaders() });
  }

  payroll(month: string): Observable<PayrollMonthDTO> {
    return this.http.get<PayrollMonthDTO>('/finance/payroll', { headers: this.authHeaders(), params: { month } });
  }

  /** One employee's year (their own; the owner may pass anyone's id). */
  payrollOverview(userId?: string, year?: number): Observable<PayrollOverviewDTO> {
    const params: Record<string, string> = {};
    if (userId) params['userId'] = userId;
    if (year) params['year'] = String(year);
    return this.http.get<PayrollOverviewDTO>('/finance/payroll/overview', { headers: this.authHeaders(), params });
  }

  payPayroll(userId: string, month: string, account?: string): Observable<PayrollSummaryDTO> {
    return this.http.post<PayrollSummaryDTO>(`/finance/payroll/${userId}/${month}/pay`, { account }, { headers: this.authHeaders() });
  }

  balances(): Observable<FinanceBalanceDTO[]> {
    return this.http.get<FinanceBalanceDTO[]>('/finance/balances', { headers: this.authHeaders() });
  }

  addBalance(balance: Record<string, unknown>): Observable<{ id: string; number: string }> {
    return this.http.post<{ id: string; number: string }>('/finance/balances', balance, { headers: this.authHeaders() });
  }

  useBalance(id: string, use: { date?: string; amount: number; note: string }): Observable<void> {
    return this.http.post<void>(`/finance/balances/${id}/uses`, use, { headers: this.authHeaders() });
  }

  closeBalance(id: string, closed: boolean): Observable<void> {
    return this.http.put<void>(`/finance/balances/${id}/closed`, closed, { headers: this.authHeaders() });
  }

  expenses(month: string): Observable<CompanyExpenseDTO[]> {
    return this.http.get<CompanyExpenseDTO[]>('/finance/expenses', { headers: this.authHeaders(), params: { month } });
  }

  addExpense(expense: Record<string, unknown>): Observable<unknown> {
    return this.http.post('/finance/expenses', expense, { headers: this.authHeaders() });
  }

  payExpense(id: string, paidDate: string, account?: string): Observable<void> {
    return this.http.post<void>(`/finance/expenses/${id}/paid`, { paidDate, account }, { headers: this.authHeaders() });
  }

  deleteExpense(id: string): Observable<void> {
    return this.http.delete<void>(`/finance/expenses/${id}`, { headers: this.authHeaders() });
  }

  schoolBill(applicationId: string): Observable<{ amount?: number; currencyCode?: string }> {
    return this.http.get<{ amount?: number; currencyCode?: string }>(`/finance/school-bill/${applicationId}`, { headers: this.authHeaders() });
  }

  setSchoolBill(applicationId: string, amount: number | null, currencyCode: string): Observable<void> {
    return this.http.put<void>(`/finance/school-bill/${applicationId}`, { amount, currencyCode }, { headers: this.authHeaders() });
  }

  /** Closes a finance-sheet item with what was done; 老板 or 管理 may file it as history instead (2026-12-05). */
  resolveImportedIssue(id: string, note: string, history = false): Observable<void> {
    return this.http.post<void>(`/finance/imported-issues/${id}/resolve`, { note, history }, { headers: this.authHeaders() });
  }

  /** Confirms a 待顾问确认 item on an offline or online order, or one with no order yet. */
  confirmOrderCheck(checkId: string, note: string): Observable<void> {
    return this.http.post<void>(`/student-applications/order-checks/${checkId}/confirm`, { note }, { headers: this.authHeaders() });
  }

  /** 老板 or 管理 takes back a 待顾问确认 item that no longer needs the consultant (2026-12-04). */
  withdrawOrderCheck(checkId: string, note: string, history = false): Observable<void> {
    return this.http.post<void>(`/student-applications/order-checks/${checkId}/withdraw`, { note, history }, { headers: this.authHeaders() });
  }

  /** The employee checks their lines; with asMain, a main consultant checks an assistant's lines. */
  checkPayroll(month: string, items: PayrollCheckItemDTO[], employeeUserId?: string, asMain = false): Observable<PayrollSummaryDTO> {
    return this.http.post<PayrollSummaryDTO>('/finance/payroll/checks', { month, items, employeeUserId, asMain }, { headers: this.authHeaders() });
  }

  resolvePayrollCheck(item: { employeeUserId: string; month: string; key: string; amount: number; resolution: string; correctAmount?: number | null }): Observable<PayrollSummaryDTO> {
    return this.http.post<PayrollSummaryDTO>('/finance/payroll/checks/resolve', item, { headers: this.authHeaders() });
  }

  askPayrollCheck(month: string): Observable<{ asked: number }> {
    return this.http.post<{ asked: number }>(`/finance/payroll/${month}/ask-check`, {}, { headers: this.authHeaders() });
  }

  expenseClaims(params: { applicationId?: string; status?: string } = {}): Observable<ExpenseClaimDTO[]> {
    const query: Record<string, string> = {};
    if (params.applicationId) query['applicationId'] = params.applicationId;
    if (params.status) query['status'] = params.status;
    return this.http.get<ExpenseClaimDTO[]>('/finance/expense-claims', { headers: this.authHeaders(), params: query });
  }

  expenseClaimDefaults(): Observable<{ simCard: number; entryQr: number }> {
    return this.http.get<{ simCard: number; entryQr: number }>('/finance/expense-claims/defaults', { headers: this.authHeaders() });
  }

  addExpenseClaim(claim: SaveExpenseClaim): Observable<ExpenseClaimDTO> {
    const form = new FormData();
    form.append('kind', claim.kind);
    form.append('amount', String(claim.amount));
    if (claim.spentOn) form.append('spentOn', claim.spentOn);
    if (claim.studentApplicationId) form.append('studentApplicationId', claim.studentApplicationId);
    if (claim.platformOrderNumber?.trim()) form.append('platformOrderNumber', claim.platformOrderNumber.trim());
    if (claim.note?.trim()) form.append('note', claim.note.trim());
    if (claim.duplicateReason?.trim()) form.append('duplicateReason', claim.duplicateReason.trim());
    if (claim.proof) form.append('proof', claim.proof, claim.proof.name);
    return this.http.post<ExpenseClaimDTO>('/finance/expense-claims', form, { headers: this.authHeaders() });
  }

  reviewExpenseClaim(id: string, approve: boolean, note?: string): Observable<ExpenseClaimDTO> {
    return this.http.post<ExpenseClaimDTO>(`/finance/expense-claims/${id}/review`, { approve, note }, { headers: this.authHeaders() });
  }

  deleteExpenseClaim(id: string): Observable<void> {
    return this.http.delete<void>(`/finance/expense-claims/${id}`, { headers: this.authHeaders() });
  }

  expenseClaimProof(id: string): Observable<Blob> {
    return this.http.get(`/finance/expense-claims/${id}/proof`, { headers: this.authHeaders(), responseType: 'blob' });
  }

  anomalies(): Observable<AnomalyDTO[]> {
    return this.http.get<AnomalyDTO[]>('/finance/anomalies', { headers: this.authHeaders() });
  }

  overview(month: string): Observable<FinanceOverviewDTO> {
    return this.http.get<FinanceOverviewDTO>('/finance/overview', { headers: this.authHeaders(), params: { month } });
  }

  unlockPayroll(userId: string, month: string): Observable<void> {
    return this.http.delete<void>(`/finance/payroll/${userId}/${month}`, { headers: this.authHeaders() });
  }

  addPayrollAdjustment(item: { employeeUserId: string; month: string; kind: string; amount: number; note?: string }): Observable<unknown> {
    return this.http.post('/finance/payroll/adjustments', item, { headers: this.authHeaders() });
  }

  deletePayrollAdjustment(id: string): Observable<void> {
    return this.http.delete<void>(`/finance/payroll/adjustments/${id}`, { headers: this.authHeaders() });
  }

  cnyRates(): Observable<CnyRates> {
    return this.http.get<{ date: string; rates: Record<string, number> }>('/exchange-rates/cny').pipe(
      map((response) => {
        const cnyPer: Record<string, number> = { CNY: 1 };
        Object.entries(response.rates ?? {}).forEach(([code, perCny]) => {
          if (perCny > 0) cnyPer[code.toUpperCase()] = 1 / perCny;
        });
        return { date: response.date, source: 'Frankfurter（ECB）', cnyPer };
      }),
    );
  }

  private authHeaders(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

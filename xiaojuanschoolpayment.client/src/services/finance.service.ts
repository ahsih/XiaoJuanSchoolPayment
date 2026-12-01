import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ChangeLogEntryDTO } from '../interfaces/student-application.dto';
import {
  FinanceRuleDTO,
  PayrollMonthDTO,
  PayrollSummaryDTO,
  SchoolPaymentDTO,
  LedgerEntryDTO,
  OnlineOrderDTO,
  OnlineOrderPaymentDTO,
  SaveOnlineOrderDTO,
  PerformanceBoardDTO,
  SaveStudentProfileDTO,
  StudentProfileDTO,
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

  addSchoolPayment(payment: Partial<SchoolPaymentDTO>): Observable<SchoolPaymentDTO> {
    return this.http.post<SchoolPaymentDTO>('/finance/school-payments', payment, { headers: this.authHeaders() });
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

  payPayroll(userId: string, month: string): Observable<PayrollSummaryDTO> {
    return this.http.post<PayrollSummaryDTO>(`/finance/payroll/${userId}/${month}/pay`, {}, { headers: this.authHeaders() });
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

import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of } from 'rxjs';
import {
  ConfirmStudentRefundDTO,
  MoneyQueueDTO,
  MoneyRightsDTO,
  SaveSchoolPayeeAccountDTO,
  SchoolPayeeAccountDTO,
  SchoolPaymentRequestDTO,
  StudentRefundDTO,
  SubmitSchoolPaymentRequestDTO,
  SubmitStudentRefundDTO,
} from '../interfaces/money.dto';

const NO_RIGHTS: MoneyRightsDTO = { receipts: false, schoolPayments: false, refunds: false };

/**
 * Money confirmation (user decision 2026-12-03): the owner confirms receipts, pays schools and confirms refunds, or an employee the
 * owner opened that right to. Consultants submit 付学校申请 and 退款申请 here; school receiving accounts are kept per school.
 */
@Injectable({ providedIn: 'root' })
export class MoneyService {
  private readonly http = inject(HttpClient);
  /** The signed-in employee's rights, read fresh each time (another account may sign in in the same tab); none when it fails. */
  rights(): Observable<MoneyRightsDTO> {
    return this.http.get<MoneyRightsDTO>('/finance/money-rights', { headers: this.authHeaders() }).pipe(catchError(() => of(NO_RIGHTS)));
  }

  queue(): Observable<MoneyQueueDTO> {
    return this.http.get<MoneyQueueDTO>('/finance/money-queue', { headers: this.authHeaders() });
  }

  schoolPaymentRequests(applicationId: string): Observable<SchoolPaymentRequestDTO[]> {
    return this.http.get<SchoolPaymentRequestDTO[]>(`/student-applications/${applicationId}/school-payment-requests`, { headers: this.authHeaders() });
  }

  submitSchoolPaymentRequest(applicationId: string, request: SubmitSchoolPaymentRequestDTO): Observable<SchoolPaymentRequestDTO> {
    return this.http.post<SchoolPaymentRequestDTO>(`/student-applications/${applicationId}/school-payment-requests`, request, { headers: this.authHeaders() });
  }

  returnSchoolPaymentRequest(applicationId: string, requestId: string, reason: string): Observable<SchoolPaymentRequestDTO> {
    return this.http.post<SchoolPaymentRequestDTO>(
      `/student-applications/${applicationId}/school-payment-requests/${requestId}/return`, { reason }, { headers: this.authHeaders() });
  }

  deleteSchoolPaymentRequest(applicationId: string, requestId: string): Observable<void> {
    return this.http.delete<void>(`/student-applications/${applicationId}/school-payment-requests/${requestId}`, { headers: this.authHeaders() });
  }

  refunds(applicationId: string): Observable<StudentRefundDTO[]> {
    return this.http.get<StudentRefundDTO[]>(`/student-applications/${applicationId}/refunds`, { headers: this.authHeaders() });
  }

  submitRefund(applicationId: string, request: SubmitStudentRefundDTO): Observable<StudentRefundDTO> {
    return this.http.post<StudentRefundDTO>(`/student-applications/${applicationId}/refunds`, request, { headers: this.authHeaders() });
  }

  confirmRefund(applicationId: string, refundId: string, request: ConfirmStudentRefundDTO): Observable<StudentRefundDTO> {
    return this.http.post<StudentRefundDTO>(`/student-applications/${applicationId}/refunds/${refundId}/confirm`, request, { headers: this.authHeaders() });
  }

  returnRefund(applicationId: string, refundId: string, reason: string): Observable<StudentRefundDTO> {
    return this.http.post<StudentRefundDTO>(`/student-applications/${applicationId}/refunds/${refundId}/return`, { reason }, { headers: this.authHeaders() });
  }

  deleteRefund(applicationId: string, refundId: string): Observable<void> {
    return this.http.delete<void>(`/student-applications/${applicationId}/refunds/${refundId}`, { headers: this.authHeaders() });
  }

  schoolAccounts(schoolId: string, includeArchived = false): Observable<SchoolPayeeAccountDTO[]> {
    return this.http.get<SchoolPayeeAccountDTO[]>('/student-applications/school-accounts', {
      headers: this.authHeaders(),
      params: { schoolId, includeArchived },
    });
  }

  createSchoolAccount(account: SaveSchoolPayeeAccountDTO): Observable<SchoolPayeeAccountDTO> {
    return this.http.post<SchoolPayeeAccountDTO>('/student-applications/school-accounts', account, { headers: this.authHeaders() });
  }

  makeSchoolAccountDefault(accountId: string): Observable<SchoolPayeeAccountDTO> {
    return this.http.post<SchoolPayeeAccountDTO>(`/student-applications/school-accounts/${accountId}/default`, {}, { headers: this.authHeaders() });
  }

  setSchoolAccountArchived(accountId: string, archived: boolean): Observable<SchoolPayeeAccountDTO> {
    return this.http.post<SchoolPayeeAccountDTO>(`/student-applications/school-accounts/${accountId}/archive`, {}, {
      headers: this.authHeaders(),
      params: { archived },
    });
  }

  private authHeaders(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

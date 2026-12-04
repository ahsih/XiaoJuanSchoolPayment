import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of } from 'rxjs';
import {
  CommissionAccountsDTO,
  ConfirmStudentRefundDTO,
  SaveCommissionAdjustmentDTO,
  SaveCommissionTransferDTO,
  MoneyQueueDTO,
  MoneyRightsDTO,
  SaveSchoolCommissionReceiptDTO,
  SchoolCommissionReceiptDTO,
  SchoolHeldSummaryDTO,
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

  /** Confirms a refund with its screenshot (required, user decision 2026-12-03). */
  confirmRefund(applicationId: string, refundId: string, request: ConfirmStudentRefundDTO, proof: File): Observable<StudentRefundDTO> {
    const body = new FormData();
    if (request.refundedAt) body.append('refundedAt', request.refundedAt);
    if (request.cnyAmount != null) body.append('cnyAmount', String(request.cnyAmount));
    if (request.note) body.append('note', request.note);
    body.append('proof', proof);
    return this.http.post<StudentRefundDTO>(`/student-applications/${applicationId}/refunds/${refundId}/confirm`, body, { headers: this.authHeaders() });
  }

  schoolHeld(): Observable<SchoolHeldSummaryDTO[]> {
    return this.http.get<SchoolHeldSummaryDTO[]>('/finance/school-held-commissions', { headers: this.authHeaders() });
  }

  /** A school sent us the commission it held: needs the bank record. */
  addCommissionReceipt(request: SaveSchoolCommissionReceiptDTO, proof: File): Observable<SchoolCommissionReceiptDTO> {
    const body = new FormData();
    Object.entries(request).forEach(([key, value]) => { if (value != null && value !== '') body.append(key, String(value)); });
    body.append('proof', proof);
    return this.http.post<SchoolCommissionReceiptDTO>('/finance/school-commission-receipts', body, { headers: this.authHeaders() });
  }

  deleteCommissionReceipt(id: string): Observable<void> {
    return this.http.delete<void>(`/finance/school-commission-receipts/${id}`, { headers: this.authHeaders() });
  }

  /** 在校佣金账户 (2026-12-04): every school's commission statement; 助理顾问 get 403. */
  commissionAccounts(): Observable<CommissionAccountsDTO> {
    return this.http.get<CommissionAccountsDTO>('/finance/commission-accounts', { headers: this.authHeaders() });
  }

  addCommissionTransfer(request: SaveCommissionTransferDTO, proof: File | null): Observable<{ id: string }> {
    return this.http.post<{ id: string }>('/finance/commission-accounts/transfers', this.form(request, proof), { headers: this.authHeaders() });
  }

  deleteCommissionTransfer(id: string): Observable<void> {
    return this.http.delete<void>(`/finance/commission-accounts/transfers/${id}`, { headers: this.authHeaders() });
  }

  addCommissionAdjustment(request: SaveCommissionAdjustmentDTO): Observable<{ id: string; number?: string | null }> {
    return this.http.post<{ id: string; number?: string | null }>('/finance/commission-accounts/adjustments', request, { headers: this.authHeaders() });
  }

  deleteCommissionAdjustment(id: string): Observable<void> {
    return this.http.delete<void>(`/finance/commission-accounts/adjustments/${id}`, { headers: this.authHeaders() });
  }

  addCommissionCheck(request: { holder: string; currencyCode: string; date: string; schoolAmount: number; note?: string | null }, proof: File | null): Observable<{ id: string; ourAmount: number }> {
    return this.http.post<{ id: string; ourAmount: number }>('/finance/commission-accounts/checks', this.form(request, proof), { headers: this.authHeaders() });
  }

  deleteCommissionCheck(id: string): Observable<void> {
    return this.http.delete<void>(`/finance/commission-accounts/checks/${id}`, { headers: this.authHeaders() });
  }

  private form(request: object, proof: File | null): FormData {
    const body = new FormData();
    Object.entries(request).forEach(([key, value]) => { if (value != null && value !== '') body.append(key, String(value)); });
    if (proof) body.append('proof', proof);
    return body;
  }

  /** Opens a private proof file (refund screenshot, bank slip) the server returns for a signed-in employee. */
  openProof(url: string, fileName?: string | null): void {
    this.http.get(`/${url.replace(/^\//, '')}`, { headers: this.authHeaders(), responseType: 'blob' }).subscribe((blob) => {
      const href = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = href;
      link.target = '_blank';
      if (fileName && !blob.type.startsWith('image/') && blob.type !== 'application/pdf') link.download = fileName;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 60_000);
    });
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

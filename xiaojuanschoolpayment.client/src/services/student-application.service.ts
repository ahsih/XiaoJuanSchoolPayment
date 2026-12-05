import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { FilePreviewService } from '../app/components/file-preview.component';
import { Observable, from, switchMap } from 'rxjs';
import { watermarkIdentityFile } from './id-watermark';
import { OrderDeletionRequestDTO, OrderMonthSummaryDTO, OrderReminderKind } from '../interfaces/student-order.dto';
import {
  ChangeLogEntryDTO,
  CreateStudentApplicationChangeDTO,
  CreateStudentApplicationDTO,
  StudentApplicationDTO,
  StudentNoticeResultDTO,
  StudentApplicationDocumentDTO,
  StudentPaymentDTO,
  StudentPaymentSubmissionDTO,
  StudentSubmissionDTO,
  UpdateStudentApplicationDTO,
} from '../interfaces/student-application.dto';

@Injectable({ providedIn: 'root' })
export class StudentApplicationService {
  private readonly apiUrl = 'student-applications';

  private readonly preview = inject(FilePreviewService);

  constructor(private http: HttpClient) {}

  getAll(search = ''): Observable<StudentApplicationDTO[]> {
    return this.http.get<StudentApplicationDTO[]>(this.apiUrl, {
      headers: this.authHeaders(),
      params: search ? { search } : {},
    });
  }

  getMine(): Observable<StudentApplicationDTO[]> {
    return this.http.get<StudentApplicationDTO[]>(`${this.apiUrl}/me`, { headers: this.authHeaders() });
  }

  /** 学生看到的样子 (2026-12-04): exactly what this order's student gets from getMine, for an employee. */
  getStudentPreview(id: string): Observable<StudentApplicationDTO> {
    return this.http.get<StudentApplicationDTO>(`${this.apiUrl}/${id}/student-preview`, { headers: this.authHeaders() });
  }

  getPendingReviews(): Observable<StudentApplicationDTO[]> {
    return this.http.get<StudentApplicationDTO[]>(`${this.apiUrl}/reviews`, { headers: this.authHeaders() });
  }

  getPendingPaymentReviews(): Observable<StudentPaymentDTO[]> {
    return this.http.get<StudentPaymentDTO[]>(`${this.apiUrl}/payment-reviews`, { headers: this.authHeaders() });
  }

  create(request: CreateStudentApplicationDTO): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(this.apiUrl, request, { headers: this.authHeaders() });
  }

  update(id: string, request: UpdateStudentApplicationDTO): Observable<StudentApplicationDTO> {
    return this.http.put<StudentApplicationDTO>(`${this.apiUrl}/${id}`, request, { headers: this.authHeaders() });
  }

  /** The record history, newest first. */
  /** 订单按月查看: 本月报名 (first confirmed payment), 入学, 已收款, 代收款, 改期 and 取消, plus every order ever rescheduled. */
  getMonthlySummary(month: string): Observable<OrderMonthSummaryDTO> {
    return this.http.get<OrderMonthSummaryDTO>(`${this.apiUrl}/monthly`, { headers: this.authHeaders(), params: { month } });
  }

  /** 提醒学员: mark a reminder as sent (or take the mark back); saved at once, internal only. */
  markReminder(id: string, kind: OrderReminderKind, reminded: boolean): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(`${this.apiUrl}/${id}/reminders`, { kind, reminded }, { headers: this.authHeaders() });
  }

  /** 提醒 to-do list: change 学生状态 and/or 签证状态 in place (管理's change reaches the student at once, a 顾问's waits for 发布). */
  /** 改期, 保留 or 取消 with the 4-week deposit rule; saved like quickStatus (a 助理顾问's change goes to review). */
  recordChange(id: string, request: CreateStudentApplicationChangeDTO): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(`${this.apiUrl}/${id}/changes`, request, { headers: this.authHeaders() });
  }

  quickStatus(id: string, change: { status?: string; visaStatus?: string; cancelReason?: string }): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(`${this.apiUrl}/${id}/quick-status`, change, { headers: this.authHeaders() });
  }

  getChangeLog(id: string): Observable<ChangeLogEntryDTO[]> {
    return this.http.get<ChangeLogEntryDTO[]>(`${this.apiUrl}/${id}/change-log`, { headers: this.authHeaders() });
  }

  submitForReview(id: string, changeSummary: string): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(
      `${this.apiUrl}/${id}/submit-review`,
      { changeSummary },
      { headers: this.authHeaders() },
    );
  }

  /** Syncs the order to the student; it never messages them (user decision 2026-12-04): that is sendStudentNotice. */
  publish(id: string, changeSummary?: string): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(
      `${this.apiUrl}/${id}/publish`,
      { changeSummary },
      { headers: this.authHeaders() },
    );
  }

  /** 提醒学生: tells the student what waits (studentNotice.lines) by email, WeChat or both. */
  sendStudentNotice(id: string, email: boolean, weChat: boolean): Observable<StudentNoticeResultDTO> {
    return this.http.post<StudentNoticeResultDTO>(`${this.apiUrl}/${id}/student-notice`, { email, weChat }, { headers: this.authHeaders() });
  }

  /** 不用提醒 (toldInPerson false) or 已自己告诉学生 (true): the waiting notice is set aside without a message. */
  skipStudentNotice(id: string, toldInPerson = false): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(`${this.apiUrl}/${id}/student-notice/skip`, { toldInPerson }, { headers: this.authHeaders() });
  }

  returnToDraft(id: string, reason: string): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(
      `${this.apiUrl}/${id}/return-to-draft`,
      { reason },
      { headers: this.authHeaders() },
    );
  }

  uploadDocument(
    applicationId: string,
    file: File,
    documentType: string,
    displayName: string,
    isVisibleToStudent: boolean,
  ): Observable<StudentApplicationDocumentDTO> {
    // Identity files are watermarked in the browser first (user decision 2026-12-02).
    return from(watermarkIdentityFile(file, documentType)).pipe(switchMap((upload) => {
      const body = new FormData();
      body.append('file', upload);
      body.append('documentType', documentType);
      body.append('displayName', displayName);
      body.append('isVisibleToStudent', String(isVisibleToStudent));
      return this.http.post<StudentApplicationDocumentDTO>(`${this.apiUrl}/${applicationId}/documents`, body, {
        headers: this.authHeaders(),
      });
    }));
  }

  /** The order's 学生能看到 switches from the order window: turning one off works at once, turning one on with the reviewer's rights. */
  setStudentSections(applicationId: string, hiddenSections: string[]): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(`/student-applications/${applicationId}/student-sections`, { hiddenSections }, { headers: this.authHeaders() });
  }

  setDocumentVisibility(applicationId: string, documentId: string, isVisibleToStudent: boolean): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(`/student-applications/${applicationId}/documents/${documentId}/visibility`, { isVisibleToStudent }, { headers: this.authHeaders() });
  }

  /** 老板 deletes an order made by mistake (refused when it holds money, files or a student account). */
  deleteOrder(applicationId: string, reason: string): Observable<void> {
    return this.http.delete<void>(`/student-applications/${applicationId}`, { headers: this.authHeaders(), params: { reason } });
  }

  /** Everybody but the owner asks the owner to delete an order (owner decision 2026-12-05). */
  requestDelete(applicationId: string, reason: string): Observable<unknown> {
    return this.http.post(`/student-applications/${applicationId}/delete-request`, { reason }, { headers: this.authHeaders() });
  }

  getDeleteRequests(): Observable<OrderDeletionRequestDTO[]> {
    return this.http.get<OrderDeletionRequestDTO[]>('/student-applications/delete-requests', { headers: this.authHeaders() });
  }

  approveDelete(requestId: string): Observable<void> {
    return this.http.post<void>(`/student-applications/delete-requests/${requestId}/approve`, {}, { headers: this.authHeaders() });
  }

  returnDelete(requestId: string, reason: string): Observable<void> {
    return this.http.post<void>(`/student-applications/delete-requests/${requestId}/return`, { reason }, { headers: this.authHeaders() });
  }

  deleteDocument(applicationId: string, documentId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${applicationId}/documents/${documentId}`, {
      headers: this.authHeaders(),
    });
  }

  submitPayment(
    applicationId: string,
    request: StudentPaymentSubmissionDTO,
    file: File,
  ): Observable<StudentPaymentDTO> {
    return this.http.post<StudentPaymentDTO>(
      `${this.apiUrl}/${applicationId}/payments`,
      this.paymentFormData(request, file),
      { headers: this.authHeaders() },
    );
  }

  resubmitPayment(
    applicationId: string,
    paymentId: string,
    request: StudentPaymentSubmissionDTO,
    file?: File | null,
  ): Observable<StudentPaymentDTO> {
    return this.http.put<StudentPaymentDTO>(
      `${this.apiUrl}/${applicationId}/payments/${paymentId}`,
      this.paymentFormData(request, file),
      { headers: this.authHeaders() },
    );
  }

  /** One transfer for several orders (2026-12-03): one screenshot, one part per order. */
  submitSharedPayment(
    request: Omit<StudentPaymentSubmissionDTO, 'paymentType' | 'amount'>,
    parts: { studentApplicationId: string; paymentType: string; amount: number }[],
    file: File,
  ): Observable<StudentPaymentDTO[]> {
    const body = this.paymentFormData({ ...request, paymentType: '', amount: 0 }, file);
    body.delete('paymentType');
    body.delete('amount');
    body.append('parts', JSON.stringify(parts));
    return this.http.post<StudentPaymentDTO[]>(`${this.apiUrl}/payments/shared`, body, { headers: this.authHeaders() });
  }

  /** Confirms every part of a yuan transfer for several orders at once. */
  confirmPaymentGroup(groupId: string, note = ''): Observable<StudentPaymentDTO[]> {
    return this.http.post<StudentPaymentDTO[]>(`${this.apiUrl}/payments/group/${groupId}/confirm`, { note }, { headers: this.authHeaders() });
  }

  confirmPayment(
    applicationId: string,
    paymentId: string,
    note = '',
    cny?: { cnyAmount: number; rateDate?: string; rateSource?: string },
  ): Observable<StudentPaymentDTO> {
    return this.http.post<StudentPaymentDTO>(
      `${this.apiUrl}/${applicationId}/payments/${paymentId}/confirm`,
      { note, ...cny },
      { headers: this.authHeaders() },
    );
  }

  /** 学生直付学校: the school's 中介金额 in it (user decision 2026-12-03); once confirmed, its 付学校款 and 在校佣金 are made again. */
  setSchoolNet(applicationId: string, paymentId: string, schoolNetAmount: number): Observable<StudentApplicationDTO> {
    return this.http.post<StudentApplicationDTO>(`${this.apiUrl}/${applicationId}/payments/${paymentId}/school-net`, { schoolNetAmount }, { headers: this.authHeaders() });
  }

  returnPayment(applicationId: string, paymentId: string, reason: string): Observable<StudentPaymentDTO> {
    return this.http.post<StudentPaymentDTO>(
      `${this.apiUrl}/${applicationId}/payments/${paymentId}/return`,
      { reason },
      { headers: this.authHeaders() },
    );
  }

  deletePayment(applicationId: string, paymentId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${applicationId}/payments/${paymentId}`, {
      headers: this.authHeaders(),
    });
  }

  /** Shows the file on the page (images enlarged, PDFs inline) with a separate 下载 (user request 2026-12-04). */
  downloadPaymentReceipt(applicationId: string, payment: StudentPaymentDTO): void {
    this.preview.open(this.http.get(`${this.apiUrl}/${applicationId}/payments/${payment.id}/receipt`, { headers: this.authHeaders(), responseType: 'blob' }), payment.originalFileName || `${payment.paymentType}-付款凭证`);
  }

  /** Student: upload a file the consultant asked for (or any allowed type). */
  uploadSubmission(applicationId: string, file: File, documentType: string, note: string): Observable<StudentSubmissionDTO> {
    return from(watermarkIdentityFile(file, documentType)).pipe(switchMap((upload) => {
      const body = new FormData();
      body.append('file', upload);
      body.append('documentType', documentType);
      body.append('note', note);
      return this.http.post<StudentSubmissionDTO>(`${this.apiUrl}/${applicationId}/submissions`, body, {
        headers: this.authHeaders(),
      });
    }));
  }

  /** Student: remove an own upload that the consultant has not accepted yet. */
  deleteSubmission(applicationId: string, submissionId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${applicationId}/submissions/${submissionId}`, {
      headers: this.authHeaders(),
    });
  }

  acceptSubmission(applicationId: string, submissionId: string): Observable<StudentSubmissionDTO> {
    return this.http.post<StudentSubmissionDTO>(
      `${this.apiUrl}/${applicationId}/submissions/${submissionId}/accept`,
      {},
      { headers: this.authHeaders() },
    );
  }

  returnSubmission(applicationId: string, submissionId: string, reason: string): Observable<StudentSubmissionDTO> {
    return this.http.post<StudentSubmissionDTO>(
      `${this.apiUrl}/${applicationId}/submissions/${submissionId}/return`,
      { reason },
      { headers: this.authHeaders() },
    );
  }

  /** Shows the file on the page (images enlarged, PDFs inline) with a separate 下载 (user request 2026-12-04). */
  downloadSubmission(applicationId: string, submission: StudentSubmissionDTO): void {
    this.preview.open(this.http.get(`${this.apiUrl}/${applicationId}/submissions/${submission.id}/file`, { headers: this.authHeaders(), responseType: 'blob' }), submission.originalFileName || submission.documentType);
  }

  /** Shows the file on the page (images enlarged, PDFs inline) with a separate 下载 (user request 2026-12-04). */
  downloadDocument(applicationId: string, document: StudentApplicationDocumentDTO): void {
    this.preview.open(this.http.get(`${this.apiUrl}/${applicationId}/documents/${document.id}`, { headers: this.authHeaders(), responseType: 'blob' }), document.originalFileName || document.displayName);
  }

  private authHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }

  private paymentFormData(request: StudentPaymentSubmissionDTO, file?: File | null): FormData {
    const body = new FormData();
    if (file) body.append('file', file);
    body.append('payerName', request.payerName);
    body.append('paymentType', request.paymentType);
    body.append('amount', String(request.amount));
    body.append('currencyCode', request.currencyCode);
    body.append('paidAt', request.paidAt);
    body.append('paymentMethod', request.paymentMethod);
    body.append('receivingAccount', request.receivingAccount ?? '');
    body.append('referenceNumber', request.referenceNumber ?? '');
    body.append('note', request.note ?? '');
    body.append('paidToSchool', String(!!request.paidToSchool));
    if (request.paidToSchool && request.schoolNetAmount != null) body.append('schoolNetAmount', String(request.schoolNetAmount));
    body.append('confirmWarnings', String(!!request.confirmWarnings));
    return body;
  }
}

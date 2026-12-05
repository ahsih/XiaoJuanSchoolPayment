import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  OnlineLessonDTO,
  OnlineLessonEventDTO,
  OnlineOrderLessonsDTO,
  OnlineOrderRefundDTO,
  OnlinePartnerPaymentDTO,
  OnlineTeacherDTO,
  SaveOnlineLessonDTO,
  SaveOnlineScheduleDTO,
  SaveOnlineTeacherDTO,
  SubmitOnlineRefundDTO,
  SubmitPartnerPaymentDTO,
  TeacherLeaveDTO,
} from '../interfaces/online-course.dto';
import { OnlineOrderDTO, OrderDeletionRequestDTO } from '../interfaces/student-order.dto';

/** The 2026-12-05 online order endpoints (OnlineOrdersController.Money/Work/Lessons); orders and receipts stay in FinanceService. */
@Injectable({ providedIn: 'root' })
export class OnlineCourseService {
  private readonly http = inject(HttpClient);
  private readonly base = '/online-orders';

  // ----- 老师列表 -----
  teachers(): Observable<OnlineTeacherDTO[]> {
    return this.http.get<OnlineTeacherDTO[]>(`${this.base}/teachers`, { headers: this.headers() });
  }
  addTeacher(teacher: SaveOnlineTeacherDTO): Observable<OnlineTeacherDTO> {
    return this.http.post<OnlineTeacherDTO>(`${this.base}/teachers`, teacher, { headers: this.headers() });
  }
  updateTeacher(id: string, teacher: SaveOnlineTeacherDTO): Observable<OnlineTeacherDTO> {
    return this.http.put<OnlineTeacherDTO>(`${this.base}/teachers/${id}`, teacher, { headers: this.headers() });
  }
  deleteTeacher(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/teachers/${id}`, { headers: this.headers() });
  }

  // ----- 排课与上课 -----
  lessons(orderId: string): Observable<OnlineOrderLessonsDTO> {
    return this.http.get<OnlineOrderLessonsDTO>(`${this.base}/${orderId}/lessons`, { headers: this.headers() });
  }
  addSchedule(orderId: string, schedule: SaveOnlineScheduleDTO): Observable<OnlineOrderLessonsDTO> {
    return this.http.post<OnlineOrderLessonsDTO>(`${this.base}/${orderId}/schedules`, schedule, { headers: this.headers() });
  }
  updateSchedule(orderId: string, scheduleId: string, schedule: SaveOnlineScheduleDTO): Observable<OnlineOrderLessonsDTO> {
    return this.http.put<OnlineOrderLessonsDTO>(`${this.base}/${orderId}/schedules/${scheduleId}`, schedule, { headers: this.headers() });
  }
  deleteSchedule(orderId: string, scheduleId: string): Observable<OnlineOrderLessonsDTO> {
    return this.http.delete<OnlineOrderLessonsDTO>(`${this.base}/${orderId}/schedules/${scheduleId}`, { headers: this.headers() });
  }
  addLesson(orderId: string, lesson: SaveOnlineLessonDTO): Observable<OnlineOrderLessonsDTO> {
    return this.http.post<OnlineOrderLessonsDTO>(`${this.base}/${orderId}/lessons`, lesson, { headers: this.headers() });
  }
  deleteLesson(orderId: string, lessonId: string): Observable<OnlineOrderLessonsDTO> {
    return this.http.delete<OnlineOrderLessonsDTO>(`${this.base}/${orderId}/lessons/${lessonId}`, { headers: this.headers() });
  }
  markNotified(lessonId: string, undo = false): Observable<OnlineLessonEventDTO> {
    return this.http.post<OnlineLessonEventDTO>(`${this.base}/lessons/${lessonId}/notified`, { undo }, { headers: this.headers() });
  }
  timetable(params: { from: string; to?: string; teacherId?: string; teacher?: string; q?: string; mine?: boolean }): Observable<OnlineLessonDTO[]> {
    const query: Record<string, string> = { from: params.from, to: params.to ?? params.from };
    if (params.teacherId) query['teacherId'] = params.teacherId;
    if (params.teacher) query['teacher'] = params.teacher;
    if (params.q) query['q'] = params.q;
    if (params.mine) query['mine'] = 'true';
    return this.http.get<OnlineLessonDTO[]>(`${this.base}/timetable`, { headers: this.headers(), params: query });
  }
  teacherLeave(request: TeacherLeaveDTO): Observable<HttpResponse<OnlineLessonDTO[]>> {
    return this.http.post<OnlineLessonDTO[]>(`${this.base}/teacher-leave`, request, { headers: this.headers(), observe: 'response' });
  }

  // ----- 暂停 / 保留 -----
  pause(orderId: string, request: { from: string; until: string; reason: string; confirm?: boolean }): Observable<OnlineOrderDTO> {
    return this.http.post<OnlineOrderDTO>(`${this.base}/${orderId}/pause`, request, { headers: this.headers() });
  }
  resume(orderId: string, date: string): Observable<OnlineOrderDTO> {
    return this.http.post<OnlineOrderDTO>(`${this.base}/${orderId}/resume`, { date }, { headers: this.headers() });
  }

  // ----- 提醒, 状态, 删除 -----
  mark(orderId: string, kind: string, undo = false): Observable<OnlineOrderDTO> {
    return this.http.post<OnlineOrderDTO>(`${this.base}/${orderId}/reminders`, { kind, undo }, { headers: this.headers() });
  }
  quickStatus(orderId: string, request: { status?: string; cancelReason?: string; accountOpened?: boolean }): Observable<OnlineOrderDTO> {
    return this.http.post<OnlineOrderDTO>(`${this.base}/${orderId}/quick-status`, request, { headers: this.headers() });
  }
  deleteOrder(orderId: string, reason: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${orderId}`, { headers: this.headers(), params: { reason } });
  }
  requestDelete(orderId: string, reason: string): Observable<OrderDeletionRequestDTO> {
    return this.http.post<OrderDeletionRequestDTO>(`${this.base}/${orderId}/delete-request`, { reason }, { headers: this.headers() });
  }

  // ----- 退款 -----
  submitRefund(orderId: string, refund: SubmitOnlineRefundDTO): Observable<OnlineOrderRefundDTO> {
    return this.http.post<OnlineOrderRefundDTO>(`${this.base}/${orderId}/refunds`, refund, { headers: this.headers() });
  }
  confirmRefund(orderId: string, refundId: string, fields: { amount?: number; refundedAt?: string; cnyAmount?: number; note?: string }, proof: File): Observable<OnlineOrderRefundDTO> {
    return this.http.post<OnlineOrderRefundDTO>(`${this.base}/${orderId}/refunds/${refundId}/confirm`, this.form(fields, proof), { headers: this.headers() });
  }
  returnRefund(orderId: string, refundId: string, reason: string): Observable<OnlineOrderRefundDTO> {
    return this.http.post<OnlineOrderRefundDTO>(`${this.base}/${orderId}/refunds/${refundId}/return`, { reason }, { headers: this.headers() });
  }
  deleteRefund(orderId: string, refundId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${orderId}/refunds/${refundId}`, { headers: this.headers() });
  }
  refundProof(orderId: string, refundId: string): Observable<Blob> {
    return this.http.get(`${this.base}/${orderId}/refunds/${refundId}/proof`, { headers: this.headers(), responseType: 'blob' });
  }

  // ----- 付合作方 -----
  submitPartner(orderId: string, request: SubmitPartnerPaymentDTO): Observable<OnlinePartnerPaymentDTO> {
    return this.http.post<OnlinePartnerPaymentDTO>(`${this.base}/${orderId}/partner-payments`, request, { headers: this.headers() });
  }
  payPartner(fields: { ids: string; paidAt: string; account?: string; cnyAmount?: number; amount?: number; note?: string }, proof: File): Observable<unknown> {
    return this.http.post(`${this.base}/partner-payments/pay`, this.form(fields, proof), { headers: this.headers() });
  }
  returnPartner(orderId: string, id: string, reason: string): Observable<OnlinePartnerPaymentDTO> {
    return this.http.post<OnlinePartnerPaymentDTO>(`${this.base}/${orderId}/partner-payments/${id}/return`, { reason }, { headers: this.headers() });
  }
  deletePartner(orderId: string, id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${orderId}/partner-payments/${id}`, { headers: this.headers() });
  }
  undoPartner(orderId: string, id: string, reason: string): Observable<OnlinePartnerPaymentDTO> {
    return this.http.post<OnlinePartnerPaymentDTO>(`${this.base}/${orderId}/partner-payments/${id}/undo`, { reason }, { headers: this.headers() });
  }
  partnerProof(orderId: string, id: string): Observable<Blob> {
    return this.http.get(`${this.base}/${orderId}/partner-payments/${id}/proof`, { headers: this.headers(), responseType: 'blob' });
  }

  private form(fields: Record<string, string | number | undefined>, file: File): FormData {
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) if (value !== undefined && value !== '') body.append(key, String(value));
    body.append('proof', file);
    return body;
  }

  private headers(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

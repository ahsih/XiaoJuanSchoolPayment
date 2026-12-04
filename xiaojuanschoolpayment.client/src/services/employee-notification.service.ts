import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import {
  EmployeeNotificationListDTO,
  EmployeeNotificationUnreadDTO,
} from '../interfaces/employee-notification.dto';

/**
 * The 提醒 bell of the employee backend (user request 2026-12-04: "顾问提交了审核，我这边收到提醒；我审核通过后顾问那边有提醒").
 * The server writes the reminders when the work happens; this reads and clears the signed-in employee's own.
 */
@Injectable({ providedIn: 'root' })
export class EmployeeNotificationService {
  private readonly http = inject(HttpClient);
  private readonly unreadSubject = new BehaviorSubject<number>(0);
  /** The number on the bell. */
  readonly unread$ = this.unreadSubject.asObservable();

  list(options: { before?: string; unreadOnly?: boolean; category?: string } = {}): Observable<EmployeeNotificationListDTO> {
    let params = new HttpParams();
    if (options.before) params = params.set('before', options.before);
    if (options.unreadOnly) params = params.set('unreadOnly', 'true');
    if (options.category) params = params.set('category', options.category);
    return this.http
      .get<EmployeeNotificationListDTO>('/employee-notifications', { headers: this.authHeaders(), params })
      .pipe(tap((list) => this.unreadSubject.next(list.unreadCount)));
  }

  unread(since?: string): Observable<EmployeeNotificationUnreadDTO> {
    const params = since ? new HttpParams().set('since', since) : undefined;
    return this.http
      .get<EmployeeNotificationUnreadDTO>('/employee-notifications/unread', { headers: this.authHeaders(), params })
      .pipe(tap((result) => this.unreadSubject.next(result.unreadCount)));
  }

  markRead(id: string): Observable<void> {
    return this.http.post<void>(`/employee-notifications/${id}/read`, null, { headers: this.authHeaders() });
  }

  markUnread(id: string): Observable<void> {
    return this.http.post<void>(`/employee-notifications/${id}/unread`, null, { headers: this.authHeaders() });
  }

  readAll(category?: string): Observable<void> {
    const params = category ? new HttpParams().set('category', category) : undefined;
    return this.http.post<void>('/employee-notifications/read-all', null, { headers: this.authHeaders(), params });
  }

  /** Moves the bell's number at once after a local change, before the next poll confirms it. */
  adjustUnread(delta: number): void {
    this.unreadSubject.next(Math.max(0, this.unreadSubject.value + delta));
  }

  setUnread(count: number): void {
    this.unreadSubject.next(Math.max(0, count));
  }

  private authHeaders(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

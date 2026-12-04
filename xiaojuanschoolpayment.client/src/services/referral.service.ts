import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

/** 推荐费 (user decision 2026-12-01); mirrors Controllers/ReferralsController.cs. */
export interface ReferralFeeRowDTO {
  applicationId: string;
  orderNumber?: string;
  studentName: string;
  schoolName: string;
  startDate?: string;
  referrerName: string;
  referrerPhone?: string;
  referralFee: number;
  /** yyyy-MM, the month after the start month; empty while the start date is unknown. */
  dueMonth?: string;
  paid: boolean;
  paidAt?: string;
  paidByName?: string;
  overdue: boolean;
  /** The 代理 of the order: its fee is settled on the 代理 page with the transfer screenshot (2026-12-04). */
  agentId?: string | null;
}

export interface ReferralFeeListDTO {
  month: string;
  canMarkPaid: boolean;
  unpaidTotal: number;
  paidTotal: number;
  rows: ReferralFeeRowDTO[];
}

@Injectable({ providedIn: 'root' })
export class ReferralService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/finance/referrals';

  list(month: string, status: 'all' | 'unpaid' | 'paid'): Observable<ReferralFeeListDTO> {
    return this.http.get<ReferralFeeListDTO>(`${this.apiUrl}?month=${month}&status=${status}`, { headers: this.headers() });
  }

  setPaid(applicationId: string, paid: boolean): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${applicationId}/paid`, { paid }, { headers: this.headers() });
  }

  todo(): Observable<{ dueUnpaid: number; dueUnpaidTotal: number }> {
    return this.http.get<{ dueUnpaid: number; dueUnpaidTotal: number }>(`${this.apiUrl}/todo`, { headers: this.headers() });
  }

  /** The student's referral code, created on first use. */
  code(profileId: string): Observable<{ code: string }> {
    return this.http.post<{ code: string }>(`${this.apiUrl}/code/${profileId}`, {}, { headers: this.headers() });
  }

  private headers(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

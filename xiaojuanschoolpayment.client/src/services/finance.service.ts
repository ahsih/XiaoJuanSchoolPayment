import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  LedgerEntryDTO,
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

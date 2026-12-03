import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay, tap } from 'rxjs';
import { quotePageKey } from '../app/config/quote-pages';
import { AuthService } from './auth.service';

export interface SchoolQuoteAccessEntry {
  pagePath: string;
  employeeOnly: boolean;
  updatedBy?: string | null;
  updatedAt?: string | null;
}

export interface QuotePageAccess {
  /** The page's switch is set to employees only. */
  employeeOnly: boolean;
  /** The current visitor may use the calculator (public page, or a signed-in employee). */
  visible: boolean;
}

/** Per-page quote calculator switch (user decision 2026-11-30); call it only in the browser, never during prerendering. */
@Injectable({ providedIn: 'root' })
export class SchoolQuoteAccessService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = '/school/quote-access';
  private entries$?: Observable<SchoolQuoteAccessEntry[]>;

  list(refresh = false): Observable<SchoolQuoteAccessEntry[]> {
    if (!this.entries$ || refresh) {
      // Only employees send their token (it adds who changed each switch); a visitor's or student's stale token must
      // never reach AuthSessionInterceptor's sign-out on a public school page.
      const headers = this.isEmployee() ? this.authHeaders() : new HttpHeaders();
      this.entries$ = this.http.get<SchoolQuoteAccessEntry[]>(this.apiUrl, { headers }).pipe(
        // A failed read keeps today's behaviour (public), as a page without a stored switch does.
        catchError(() => of([] as SchoolQuoteAccessEntry[])),
        shareReplay(1),
      );
    }
    return this.entries$;
  }

  /** For /admin/school-quotes: a failed read reaches the caller, so it is never shown as "every page public". */
  loadForAdmin(): Observable<SchoolQuoteAccessEntry[]> {
    this.entries$ = undefined;
    return this.http.get<SchoolQuoteAccessEntry[]>(this.apiUrl, { headers: this.authHeaders() });
  }

  /** Admin, Manager and Staff accounts; Student accounts and visitors are not employees. */
  isEmployee(): boolean {
    if (!this.auth.isAuthenticated()) return false;
    return this.auth.getRoles().some(role => ['admin', 'manager', 'staff'].includes(role.toLowerCase()));
  }

  pageAccess(url: string): Observable<QuotePageAccess> {
    const key = quotePageKey(url).toLowerCase();
    return this.list().pipe(
      map(entries => {
        const employeeOnly = entries.some(entry => entry.employeeOnly && entry.pagePath.toLowerCase() === key);
        return { employeeOnly, visible: !employeeOnly || this.isEmployee() };
      }),
    );
  }

  set(pagePath: string, employeeOnly: boolean): Observable<SchoolQuoteAccessEntry> {
    return this.http
      .put<SchoolQuoteAccessEntry>(this.apiUrl, { pagePath, employeeOnly }, { headers: this.authHeaders() })
      .pipe(tap(() => (this.entries$ = undefined)));
  }

  private authHeaders(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

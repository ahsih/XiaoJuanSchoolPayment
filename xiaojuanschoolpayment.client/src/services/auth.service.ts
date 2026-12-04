import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Router } from '@angular/router';
import { JwtHelperService } from '@auth0/angular-jwt';
import { finalize, map } from 'rxjs/operators';
import { SchoolUserDTO } from '../interfaces/SchoolUser.dto';
import { JWTLoginTokenDTO } from '../interfaces/JWTLoginToken.dto';
import {
  LoginRequestDTO,
  InvitationCodeDTO,
  ResetPasswordRequestDTO,
  ScanLoginCreatedDTO,
  ScanLoginStatusDTO,
} from '../interfaces/Auth.dto';

/** A token is renewed once it is this old (or half its lifetime, if shorter), so an employee who keeps working stays signed in. */
const SESSION_RENEW_AFTER_MS = 24 * 60 * 60 * 1000;

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'auth';
  private jwtHelper = new JwtHelperService();
  private renewing = false;

  constructor(private http: HttpClient, private router: Router) { }

  register(user: SchoolUserDTO): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/register`, user);
  }

  requestPasswordReset(account: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/forgot-password`, { account });
  }

  resetPassword(request: ResetPasswordRequestDTO): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/reset-password`, request);
  }

  getInvitations(): Observable<InvitationCodeDTO[]> {
    return this.http.get<InvitationCodeDTO[]>(`${this.apiUrl}/invitations`, {
      headers: this.authHeaders(),
    });
  }

  createInvitation(
    expiresInDays: number,
    employeeType?: 'Consultant' | 'Manager' | 'Student',
  ): Observable<InvitationCodeDTO> {
    return this.http.post<InvitationCodeDTO>(
      `${this.apiUrl}/invitations`,
      { expiresInDays, employeeType },
      { headers: this.authHeaders() },
    );
  }

  revokeInvitation(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/invitations/${id}`, {
      headers: this.authHeaders(),
    });
  }

  login(request: LoginRequestDTO): Observable<JWTLoginTokenDTO> {
    return this.http.post<JWTLoginTokenDTO>(`${this.apiUrl}/login`, request).pipe(
      map((response: JWTLoginTokenDTO) => {
        this.storeSession(response);
        return response;
      })
    );
  }

  /** 微信扫码登录 (2026-12-04): a one-time 小程序码 for the login page; 503 with a message while it is not available. */
  createScanLogin(): Observable<ScanLoginCreatedDTO> {
    return this.http.post<ScanLoginCreatedDTO>(`${this.apiUrl}/qr-login`, {});
  }

  /** Polls the code; a confirmed answer carries the login, which is stored like a password login. */
  scanLoginStatus(ticket: string, secret: string): Observable<ScanLoginStatusDTO> {
    return this.http.post<ScanLoginStatusDTO>(`${this.apiUrl}/qr-login/status`, { ticket, secret }).pipe(
      map((status) => {
        if (status.state === 'confirmed' && status.login) this.storeSession(status.login);
        return status;
      })
    );
  }

  private storeSession(response: JWTLoginTokenDTO): void {
    localStorage.setItem('token', response.token);
    localStorage.setItem(
      'user',
      JSON.stringify({
        account: response.account,
        email: response.email,
        phoneNumber: response.phoneNumber,
        name: response.name,
        role: response.roles,
      })
    );
  }

  public isAuthenticated(): boolean {
    const token = localStorage.getItem('token');
    return token != null && !this.jwtHelper.isTokenExpired(token);
  }

  public getRole(): string | null {
    return this.getRoles()[0] ?? null;
  }

  public getRoles(): string[] {
    const token = localStorage.getItem('token');
    if (!token) return [];
    const decoded = this.jwtHelper.decodeToken(token);
    const value = (
      decoded?.role ||
      decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      []
    );
    return (Array.isArray(value) ? value : [value]).map((role) => String(role));
  }

  /** The signed-in account's display name (FirstName + LastName) from the stored session, or '' when there is none. */
  public getDisplayName(): string {
    if (typeof localStorage === 'undefined') return '';
    try {
      const user = JSON.parse(localStorage.getItem('user') ?? 'null');
      return typeof user?.name === 'string' ? user.name : '';
    } catch {
      return '';
    }
  }

  /** The server rotates the security stamp on success and returns a replacement token for this session. */
  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    const token = localStorage.getItem('token');
    return this.http.post<JWTLoginTokenDTO | null>(
      `${this.apiUrl}/change-password`,
      { currentPassword, newPassword },
      { headers: token ? { Authorization: `Bearer ${token}` } : {} },
    ).pipe(
      map((response) => {
        if (response?.token) {
          this.storeSession(response);
        }
      }),
    );
  }

  /**
   * Swaps a still-valid token for a fresh one once it is a day old (user request 2026-12-04: the admin signed out too often).
   * Cheap to call often: it only decodes the stored token until a renewal is due. A token the server rejects signs the
   * browser out through AuthSessionInterceptor; any other failure is retried on a later call.
   */
  renewSessionIfDue(): void {
    const token = localStorage.getItem('token');
    if (!token || this.renewing) return;
    let payload: { iat?: unknown; exp?: unknown } | null = null;
    try {
      if (this.jwtHelper.isTokenExpired(token)) return;
      payload = this.jwtHelper.decodeToken(token);
    } catch {
      return;
    }
    const issuedAtMs = typeof payload?.iat === 'number' ? payload.iat * 1000 : 0;
    const lifetimeMs = typeof payload?.exp === 'number' && issuedAtMs > 0 ? payload.exp * 1000 - issuedAtMs : 0;
    const renewAfterMs = lifetimeMs > 0 ? Math.min(SESSION_RENEW_AFTER_MS, lifetimeMs / 2) : 0;
    if (Date.now() - issuedAtMs < renewAfterMs) return;

    this.renewing = true;
    this.http.post<JWTLoginTokenDTO>(`${this.apiUrl}/refresh`, {}, { headers: { Authorization: `Bearer ${token}` } })
      .pipe(finalize(() => (this.renewing = false)))
      .subscribe({
        next: (response) => {
          // Keep a sign-out or another account's sign-in that happened meanwhile.
          if (response?.token && localStorage.getItem('token') === token) {
            this.storeSession(response);
          }
        },
        error: () => undefined,
      });
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.router.navigate(['/']);
  }

  private authHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

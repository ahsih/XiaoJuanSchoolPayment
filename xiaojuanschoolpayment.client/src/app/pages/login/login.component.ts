import { Component, OnDestroy, inject } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../services/auth.service';
import { ScanLoginCreatedDTO, ScanLoginStatusDTO } from '../../../interfaces/Auth.dto';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnDestroy {
  hidePassword = true;
  loading = false;
  recoveryMode = false;
  resetRequested = false;

  loginForm: FormGroup;
  forgotPasswordForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar,
  ) {
    this.loginForm = this.fb.group({
      account: ['', [Validators.required, this.accountValidator]],
      password: ['', [Validators.required]],
    });
    this.forgotPasswordForm = this.fb.group({
      account: ['', [Validators.required, this.accountValidator]],
    });
    // From the student's own link (/my-study/...): prefill the email and go back to the link after login.
    const query = inject(ActivatedRoute).snapshot.queryParamMap;
    const email = query.get('email');
    if (email) this.loginForm.patchValue({ account: email });
  }

  /** Only the student's own link page may be a return target (no open redirect). */
  private get nextUrl(): string | null {
    const next = this.router.parseUrl(this.router.url).queryParamMap.get('next');
    return next && /^\/my-study\/[A-Za-z0-9_-]+$/.test(next) ? next : null;
  }

  onSubmit(): void {
    if (this.loginForm.invalid || this.loading) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const value = this.loginForm.getRawValue();
    this.loading = true;
    this.loginError = '';
    this.authService.login({
      account: value.account.trim(),
      password: value.password,
    }).subscribe({
      next: (response) => {
        this.loading = false;
        this.goAfterLogin(response.roles);
      },
      error: (error) => {
        this.loading = false;
        this.loginError = this.showError(error, '登录失败，请检查邮箱、手机号码或密码');
      },
    });
  }

  private goAfterLogin(roleNames: string[]): void {
    const roles = roleNames.map((role) => role.toLowerCase());
    const employee = roles.some((role) => role === 'admin' || role === 'manager' || role === 'staff');
    // 代理 accounts (2026-12-04) have their own page, never the employee backend.
    if (!employee && roles.includes('agent')) this.router.navigate(['/agent']);
    else if (!employee && this.nextUrl) this.router.navigateByUrl(this.nextUrl);
    else this.router.navigate([employee ? '/admin' : '/student']);
  }

  // ================= 微信扫码登录 (user request 2026-12-04) =================
  // The phone that scans must be signed in to the mini program; this browser is then signed in to that same account.

  scanMode = false;
  scan: ScanLoginCreatedDTO | null = null;
  scanState: ScanLoginStatusDTO['state'] | 'loading' = 'loading';
  /** Why scanning cannot be used right now (not set up, not released yet, or a network error). */
  scanError = '';
  private scanTimer: ReturnType<typeof setInterval> | null = null;
  private scanPolling = false;

  openScan(): void {
    this.scanMode = true;
    this.refreshScan();
  }

  closeScan(): void {
    this.scanMode = false;
    this.stopScan();
  }

  refreshScan(): void {
    this.stopScan();
    this.scan = null;
    this.scanError = '';
    this.scanState = 'loading';
    this.authService.createScanLogin().subscribe({
      next: (scan) => {
        if (!this.scanMode) return;
        this.scan = scan;
        this.scanState = 'waiting';
        this.scanTimer = setInterval(() => this.pollScan(), 2000);
      },
      error: (error) => {
        const body = error?.error;
        this.scanError = (typeof body === 'string' ? body : body?.message) || '二维码暂时出不来，请稍后再试，或用账号密码登录。';
      },
    });
  }

  private pollScan(): void {
    const scan = this.scan;
    if (!scan || this.scanPolling) return;
    if (Date.parse(scan.expiresAt) <= Date.now()) {
      this.scanState = 'expired';
      this.stopScan();
      return;
    }
    this.scanPolling = true;
    this.authService.scanLoginStatus(scan.ticket, scan.secret).subscribe({
      next: (status) => {
        this.scanPolling = false;
        if (!this.scanMode || this.scan !== scan) return;
        this.scanState = status.state;
        if (status.state === 'confirmed' && status.login) {
          this.stopScan();
          this.goAfterLogin(status.login.roles);
        } else if (status.state === 'cancelled' || status.state === 'expired') {
          if (status.message) this.scanError = status.message;
          this.stopScan();
        }
      },
      // A dropped poll is retried on the next tick.
      error: () => (this.scanPolling = false),
    });
  }

  private stopScan(): void {
    if (this.scanTimer) clearInterval(this.scanTimer);
    this.scanTimer = null;
    this.scanPolling = false;
  }

  ngOnDestroy(): void {
    this.stopScan();
  }

  /** The last sign-in failure, shown under the button until the next attempt. */
  loginError = '';

  openPasswordRecovery(): void {
    this.recoveryMode = true;
    this.resetRequested = false;
    this.forgotPasswordForm.patchValue({
      account: this.loginForm.get('account')?.value ?? '',
    });
  }

  closePasswordRecovery(): void {
    this.recoveryMode = false;
    this.resetRequested = false;
  }

  requestPasswordReset(): void {
    if (this.forgotPasswordForm.invalid || this.loading) {
      this.forgotPasswordForm.markAllAsTouched();
      return;
    }

    const account = this.forgotPasswordForm.getRawValue().account.trim();
    this.loading = true;
    this.authService.requestPasswordReset(account).subscribe({
      next: () => {
        this.loading = false;
        this.resetRequested = true;
      },
      error: (error) => {
        this.loading = false;
        this.showError(error, '密码重置邮件暂时无法发送，请稍后重试');
      },
    });
  }

  private accountValidator(control: AbstractControl): ValidationErrors | null {
    const rawValue = String(control.value ?? '').trim();
    if (!rawValue) return null;

    if (rawValue.includes('@')) {
      return Validators.email(control) ? { account: true } : null;
    }

    let phone = rawValue.replace(/[\s()-]/g, '');
    if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;
    if (/^1[3-9]\d{9}$/.test(phone)) return null;
    return /^\+[1-9]\d{7,14}$/.test(phone) ? null : { account: true };
  }

  private showError(error: any, fallback: string): string {
    const body = error?.error;
    const message = typeof body === 'string'
      ? body
      : Array.isArray(body)
        ? body.join('；')
        : body?.message || fallback;
    this.snackBar.open(message, '关闭', { duration: 5000 });
    return message;
  }
}

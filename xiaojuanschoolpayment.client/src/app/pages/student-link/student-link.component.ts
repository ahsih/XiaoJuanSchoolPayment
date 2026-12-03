import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, Meta, SafeUrl, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { mainNavigation, NavigationItem } from '../../config/navigation.config';
import { AuthService } from '../../../services/auth.service';
import { WATERMARKED_TYPES } from '../../../services/id-watermark';
import { StudentLinkViewDTO, StudentServiceService, serviceErrorText } from '../../../services/student-service.service';

/** The two 报名与入学前 rules, word for word as on the school pages (user rule 2026-11-24). */
const DEPOSIT_RULES = [
  { when: '报名定金', text: '通过思达启航报名时预收定金2,000元人民币，为学生向学校订位；定金交了以后不退。' },
  { when: '改期与保留', text: '入学4周前告诉顾问，可以免费改入学日期，或申请把定金保留1年。' },
];
const UPLOAD_TYPES = ['护照首页', '证件照', '机票行程单', '签证材料', '付款截图', '保险资料', '其他'];
const FEEDBACK_TYPES = ['住宿', '课程', '生活', '身体', '其他'];

/**
 * 学生专属链接 /my-study/:token (user decisions 2026-12-02): after logging in with a Student account that has the order's email
 * (a forwarded link shows nothing; a new student registers with the one-time code in ?code=), the student sees, right after
 * registration, the booking, the quote and other files, the fees, the school's files and page, the travel details and the entry QR
 * code; uploads identity files (watermarked in the browser), confirms the booking, reports a problem and says they arrived.
 * Files are fetched with the login token. No 付款确认单 (user decision 2026-12-02). Not prerendered and not indexed.
 */
@Component({
  selector: 'app-student-link',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './student-link.component.html',
  styleUrl: './student-link.component.css',
})
export class StudentLinkComponent implements OnInit, OnDestroy {
  private readonly api = inject(StudentServiceService);
  private readonly route = inject(ActivatedRoute);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly auth = inject(AuthService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly depositRules = DEPOSIT_RULES;
  readonly uploadTypes = UPLOAD_TYPES;
  readonly feedbackTypes = FEEDBACK_TYPES;
  token = '';
  view: StudentLinkViewDTO | null = null;
  error = '';
  message = '';
  busy = false;
  uploadType = '护照首页';
  feedbackType = '住宿';
  feedbackText = '';
  schoolRoute: string | null = null;
  /** Not logged in as a student: show 注册 / 登录 with the masked order email. */
  needLogin = false;
  /** Logged in, but not as this order's student. */
  wrongAccount = false;
  emailHint = '';
  accountExists = false;
  invitationCode = '';
  qrUrl: SafeUrl | null = null;
  private qrObjectUrl = '';

  ngOnInit(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    this.title.setTitle('我的报名 - 思达启航');
    this.token = this.route.snapshot.paramMap.get('token') ?? '';
    this.invitationCode = this.route.snapshot.queryParamMap.get('code') ?? '';
    this.load();
  }

  ngOnDestroy(): void {
    if (this.qrObjectUrl) URL.revokeObjectURL(this.qrObjectUrl);
  }

  /** Where login and registration come back to. */
  get nextUrl(): string {
    return `/my-study/${this.token}`;
  }

  /** Log out of the other account and log in again with the order's email. */
  switchAccount(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.wrongAccount = false;
    this.load();
  }

  openFile(path: string | null | undefined): void {
    if (!path) return;
    const tab = window.open('', '_blank');
    this.api.linkFile(path).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        if (tab) tab.location.href = url;
        else window.location.href = url;
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: (error) => { tab?.close(); this.message = serviceErrorText(error, '文件打开失败，请稍后再试'); },
    });
  }

  get application() {
    return this.view?.application ?? null;
  }

  get confirmed(): boolean {
    return !!this.view?.bookingConfirmedAt;
  }

  get watermarked(): boolean {
    return WATERMARKED_TYPES.has(this.uploadType);
  }

  /** The one thing to do now, shown at the top. */
  get nextStep(): string {
    const v = this.view;
    const a = v?.application;
    if (!v || !a) return '';
    if (!this.confirmed) return '请先核对下面的报名内容，没问题点“确认报名内容”。';
    const missing = a.requestedDocuments?.filter((item) => item.uploadStatus === '未上传' || item.uploadStatus === '需重新上传') ?? [];
    if (missing.length) return `请上传：${missing.map((item) => item.documentType).join('、')}。`;
    const next = a.feeSummaries?.find((item) => item.nextDueAmount);
    if (next?.nextDueDate) return `下一笔费用 ${next.nextDueAmount} ${this.currency(next.currencyCode)}，请在 ${next.nextDueDate.slice(0, 10)} 前付清。`;
    if (v.travel.entryQrUrl && !v.travel.arrived) return '入境二维码已经准备好，请截图保存到相册，入境时出示。';
    if (!v.travel.arrivalFlight && a.startDate) return '买好机票后，请把机票行程单发给顾问或在下面上传。';
    return '';
  }

  confirm(): void {
    this.busy = true;
    this.api.linkConfirm(this.token).subscribe({
      next: () => { this.busy = false; this.message = '已确认，谢谢！'; this.load(); },
      error: (error) => this.fail(error, '确认失败，请稍后再试'),
    });
  }

  upload(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.busy = true;
    this.message = '正在上传…';
    this.api.linkUpload(this.token, this.uploadType, file).subscribe({
      next: () => { this.busy = false; this.message = '已上传，顾问确认后会显示“已收到”。'; this.load(); },
      error: (error) => this.fail(error, '上传失败，请稍后再试'),
    });
  }

  sendFeedback(): void {
    const text = this.feedbackText.trim();
    if (!text) { this.message = '请写一下遇到的问题'; return; }
    this.busy = true;
    this.api.linkFeedback(this.token, this.feedbackType, text).subscribe({
      next: () => { this.busy = false; this.feedbackText = ''; this.message = '已发给你的顾问，会尽快联系你。'; this.load(); },
      error: (error) => this.fail(error, '发送失败，请直接联系你的顾问'),
    });
  }

  arrived(): void {
    this.busy = true;
    this.api.linkArrived(this.token).subscribe({
      next: () => { this.busy = false; this.message = '已告诉你的顾问，祝学习顺利！'; this.load(); },
      error: (error) => this.fail(error, '发送失败，请直接联系你的顾问'),
    });
  }

  copy(text: string | null | undefined): void {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => (this.message = '已复制'), () => (this.message = '复制失败，请长按选择复制'));
  }

  /** Currency names in Chinese on every student-facing price (site rule). */
  currency(code?: string | null): string {
    return ({ USD: '美元', PHP: '比索', CNY: '人民币', GBP: '英镑', EUR: '欧元', SGD: '新加坡元', MYR: '马来西亚林吉特' } as Record<string, string>)[code ?? ''] ?? code ?? '';
  }

  private load(): void {
    const student = this.auth.isAuthenticated() && this.auth.getRoles().some((role) => role.toLowerCase() === 'student');
    if (!student) {
      this.showLogin();
      return;
    }
    this.api.linkView(this.token).subscribe({
      next: (view) => {
        this.view = view;
        this.error = '';
        this.needLogin = false;
        this.schoolRoute = view.schoolPending ? null : findSchoolRoute(view.schoolName);
        this.loadQr(view.travel.entryQrUrl);
      },
      error: (error) => {
        const status = (error as { status?: number })?.status;
        if (status === 401) { this.showLogin(); return; }
        this.wrongAccount = status === 403;
        this.error = serviceErrorText(error, '链接已失效，请联系你的顾问重新发送。');
      },
    });
  }

  private showLogin(): void {
    this.needLogin = true;
    this.view = null;
    this.api.linkHint(this.token).subscribe({
      next: (hint) => { this.emailHint = hint.emailHint ?? ''; this.accountExists = hint.accountExists; this.error = ''; },
      error: (error) => { this.needLogin = false; this.error = serviceErrorText(error, '链接已失效，请联系你的顾问重新发送。'); },
    });
  }

  /** The entry QR code as an image fetched with the login token. */
  private loadQr(path: string | null | undefined): void {
    if (this.qrObjectUrl) URL.revokeObjectURL(this.qrObjectUrl);
    this.qrObjectUrl = '';
    this.qrUrl = null;
    if (!path) return;
    this.api.linkFile(path).subscribe({
      next: (blob) => {
        this.qrObjectUrl = URL.createObjectURL(blob);
        this.qrUrl = this.sanitizer.bypassSecurityTrustUrl(this.qrObjectUrl);
      },
      error: () => (this.qrUrl = null),
    });
  }

  private fail(error: unknown, fallback: string): void {
    this.busy = false;
    this.message = serviceErrorText(error, fallback);
  }
}

/** The public page of a school in the navbar whose label matches the order's school name. */
function findSchoolRoute(schoolName: string): string | null {
  const key = schoolName.toLowerCase().replace(/[^a-z0-9一-龥]/g, '');
  if (!key) return null;
  let found: string | null = null;
  const walk = (items: NavigationItem[]) => {
    for (const item of items) {
      if (found) return;
      const label = item.label.toLowerCase().replace(/[^a-z0-9一-龥]/g, '');
      if (item.route && label && (label === key || label.startsWith(key) || key.startsWith(label))) found = item.route;
      if (item.children) walk(item.children);
    }
  };
  walk(mainNavigation);
  return found;
}

import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  STUDENT_APPLICATION_STATUSES,
  STUDENT_SUBMISSION_TYPES,
  StudentApplicationDTO,
  StudentApplicationDocumentDTO,
  StudentPaymentDTO,
  StudentSubmissionDTO,
  studentCurrencyName,
  studentMoney, studentSees } from '../../../interfaces/student-application.dto';
import { AuthService } from '../../../services/auth.service';
import { StudentApplicationService } from '../../../services/student-application.service';
import { SchoolLibraryService, StudentLibraryGroupDTO, libraryFileSize } from '../../../services/school-library.service';
import { SIDA_PHILIPPINES_CONSULTANTS, SidaConsultant } from '../../components/sida-consultants';
import { ReferralShareComponent } from '../../components/referral-share.component';
import { FileDropDirective } from '../../components/file-drop.directive';

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const UPLOAD_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.docx'];

interface UploadDraft {
  documentType: string;
  note: string;
  file: File | null;
  busy: boolean;
}

@Component({
  selector: 'app-student-portal',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
    RouterLink,
    ReferralShareComponent,
    FileDropDirective,
  ],
  templateUrl: './student-portal.component.html',
  styleUrl: './student-portal.component.css',
})
export class StudentPortalComponent implements OnInit {
  /** Sections the order hides from the student (user decision 2026-12-03). */
  readonly sees = studentSees;

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  /**
   * 学生看到的样子 (user request 2026-12-04): an employee opens /student-preview/:id and sees this page exactly as the order's
   * student does, read only, to show the student where things are. Uploads, deletes and the password stay disabled.
   */
  readonly preview = this.route.snapshot.data['preview'] === true;
  private readonly previewId = this.route.snapshot.paramMap.get('id') ?? '';
  /** Why the preview has nothing to show (not synced to the student yet, or no access). */
  previewNotice = '';
  readonly statuses = STUDENT_APPLICATION_STATUSES.filter((status) => !['已取消', '保留'].includes(status));
  readonly submissionTypes = STUDENT_SUBMISSION_TYPES;
  readonly uploadAccept = UPLOAD_EXTENSIONS.join(',');
  readonly maxUploadBytes = MAX_UPLOAD_BYTES;
  readonly currencyName = studentCurrencyName;
  readonly money = studentMoney;
  applications: StudentApplicationDTO[] = [];
  /**
   * Several orders stay tidy (user decision 2026-12-04, "学生看着不要太乱"): current and upcoming orders in date order, a renewal
   * marked 续费订单 with the stay it follows; finished and cancelled ones fold into 以往的订单 (with nothing current, the latest stays).
   */
  showPast = false;
  readonly openedPast = new Set<string>();

  private isPast(application: StudentApplicationDTO): boolean {
    return application.status === '已完成' || application.status === '已取消';
  }

  private get pastSplit(): { shown: StudentApplicationDTO[]; older: StudentApplicationDTO[] } {
    const byStart = (a: StudentApplicationDTO, b: StudentApplicationDTO) => (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999');
    const current = this.applications.filter((item) => !this.isPast(item)).sort(byStart);
    const past = this.applications.filter((item) => this.isPast(item)).sort((a, b) => byStart(b, a));
    if (this.applications.length < 2) return { shown: this.applications, older: [] };
    const shown = current.length ? current : past.slice(0, 1);
    const older = past.filter((item) => !shown.includes(item));
    return { shown: [...shown, ...older.filter((item) => this.openedPast.has(item.id))], older: older.filter((item) => !this.openedPast.has(item.id)) };
  }

  get shownApplications(): StudentApplicationDTO[] {
    return this.pastSplit.shown;
  }

  get olderApplications(): StudentApplicationDTO[] {
    return this.pastSplit.older;
  }

  renewalLabel(application: StudentApplicationDTO): string {
    return application.orderKind === '在校续费' ? '续费订单' : application.orderKind === '再次报名' ? '再次报名' : '';
  }

  /** The stay this renewal follows, when the student can see it: 接上一段：学校 · 日期. */
  previousStay(application: StudentApplicationDTO): string {
    const previous = this.applications.find((item) => item.id === application.previousApplicationId);
    if (!previous) return '';
    const day = (value?: string) => (value ? value.slice(0, 10) : '待定');
    return `${previous.schoolName} · ${day(previous.startDate)} 至 ${day(previous.endDate)}`;
  }

  /** 学校资料: approved library files of the student's orders (合同已签 or added by a consultant). */
  libraryGroups: StudentLibraryGroupDTO[] = [];
  readonly libraryFileSize = libraryFileSize;
  private readonly schoolLibrary = inject(SchoolLibraryService);
  loading = true;
  changingPassword = false;
  deletingSubmissionId: string | null = null;
  private readonly uploads = new Map<string, UploadDraft>();

  readonly passwordForm = this.fb.group(
    {
      currentPassword: ['', [Validators.required, Validators.minLength(6)]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: (group) => (group.value.newPassword === group.value.confirmPassword ? null : { passwordMismatch: true }) },
  );

  constructor(
    private authService: AuthService,
    private applicationService: StudentApplicationService,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    if (this.preview) {
      this.loadPreview();
      return;
    }
    this.schoolLibrary.mine().subscribe({
      next: (groups) => (this.libraryGroups = groups ?? []),
      error: () => (this.libraryGroups = []),
    });
    this.applicationService.getMine().subscribe({
      next: (applications) => {
        this.applications = applications ?? [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.snackBar.open('报名信息加载失败，请重新登录后再试', '关闭', { duration: 4000 });
      },
    });
  }

  private loadPreview(): void {
    this.schoolLibrary.studentPreview(this.previewId).subscribe({
      next: (groups) => (this.libraryGroups = groups ?? []),
      error: () => (this.libraryGroups = []),
    });
    this.applicationService.getStudentPreview(this.previewId).subscribe({
      next: (application) => {
        this.applications = application ? [application] : [];
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.previewNotice = error?.error?.message || (error?.status === 403 ? '你不能查看这个订单。' : '读取失败，请刷新再试。');
      },
    });
  }

  /** The preview opens in its own tab from the order window; closing it returns there. */
  closePreview(): void {
    window.close();
    // A tab the script did not open stays open: go to the orders instead.
    setTimeout(() => this.router.navigate(['/admin/student-applications']), 150);
  }

  consultant(application: StudentApplicationDTO): SidaConsultant | undefined {
    const name = application.consultantName?.trim().toLowerCase();
    return name ? SIDA_PHILIPPINES_CONSULTANTS.find((item) => item.name.toLowerCase() === name) : undefined;
  }

  hasFees(application: StudentApplicationDTO): boolean {
    return !!application.feeItems?.length || !!application.payments.length;
  }

  upload(application: StudentApplicationDTO): UploadDraft {
    let draft = this.uploads.get(application.id);
    if (!draft) {
      const waiting = application.requestedDocuments?.find((request) => request.uploadStatus !== '已收到' && request.uploadStatus !== '待确认');
      draft = { documentType: waiting?.documentType ?? STUDENT_SUBMISSION_TYPES[0], note: '', file: null, busy: false };
      this.uploads.set(application.id, draft);
    }
    return draft;
  }

  chooseUploadType(application: StudentApplicationDTO, documentType: string): void {
    this.upload(application).documentType = documentType;
  }

  /** The file button, drag-and-drop and paste all arrive here after the type (UPLOAD_EXTENSIONS) and 15MB checks. */
  onUploadFiles(application: StudentApplicationDTO, files: File[]): void {
    if (this.preview) return;
    if (files[0]) this.upload(application).file = files[0];
  }

  onUploadRejected(application: StudentApplicationDTO, message: string): void {
    if (this.preview) return;
    this.upload(application).file = null;
    this.snackBar.open(message, '关闭', { duration: 4000 });
  }

  submitUpload(application: StudentApplicationDTO, input: HTMLInputElement): void {
    if (this.preview) return;
    const draft = this.upload(application);
    if (draft.busy) return;
    if (!draft.file) {
      this.snackBar.open('请先选择要上传的文件', '关闭', { duration: 3000 });
      return;
    }
    draft.busy = true;
    this.applicationService.uploadSubmission(application.id, draft.file, draft.documentType, draft.note.trim()).subscribe({
      next: () => {
        this.uploads.delete(application.id);
        input.value = '';
        this.snackBar.open('已上传，顾问确认后会显示“已收到”', '关闭', { duration: 4000 });
        this.load();
      },
      error: (error) => {
        draft.busy = false;
        this.snackBar.open(this.errorText(error, '上传失败，请稍后再试'), '关闭', { duration: 5000 });
      },
    });
  }

  deleteSubmission(application: StudentApplicationDTO, submission: StudentSubmissionDTO): void {
    if (this.preview) return;
    if (this.deletingSubmissionId || !window.confirm(`删除“${submission.originalFileName}”？`)) return;
    this.deletingSubmissionId = submission.id;
    this.applicationService.deleteSubmission(application.id, submission.id).subscribe({
      next: () => {
        this.deletingSubmissionId = null;
        this.load();
      },
      error: (error) => {
        this.deletingSubmissionId = null;
        this.snackBar.open(this.errorText(error, '删除失败，请稍后再试'), '关闭', { duration: 4000 });
      },
    });
  }

  downloadSubmission(application: StudentApplicationDTO, submission: StudentSubmissionDTO): void {
    this.applicationService.downloadSubmission(application.id, submission);
  }

  submissionStatus(submission: StudentSubmissionDTO): string {
    if (submission.reviewStatus === 'Accepted') return '已收到';
    if (submission.reviewStatus === 'Returned') return '需重新上传';
    return '待顾问确认';
  }

  private errorText(error: unknown, fallback: string): string {
    const body = (error as { error?: unknown; status?: number })?.error;
    if ((error as { status?: number })?.status === 429) return '操作太频繁，请过几分钟再试';
    if (typeof body === 'string' && body.trim()) return body;
    const message = (body as { message?: string } | null)?.message;
    return message?.trim() || fallback;
  }

  logout(): void {
    this.authService.logout();
  }

  download(application: StudentApplicationDTO, document: StudentApplicationDocumentDTO): void {
    this.applicationService.downloadDocument(application.id, document);
  }

  downloadPaymentReceipt(application: StudentApplicationDTO, payment: StudentPaymentDTO): void {
    this.applicationService.downloadPaymentReceipt(application.id, payment);
  }

  statusIndex(application: StudentApplicationDTO): number {
    return Math.max(0, this.statuses.indexOf(application.status as typeof this.statuses[number]));
  }

  progress(application: StudentApplicationDTO): number {
    if (['已取消', '保留'].includes(application.status)) return 0;
    return Math.round(((this.statusIndex(application) + 1) / this.statuses.length) * 100);
  }

  participantName(application: StudentApplicationDTO, participantKey: string): string {
    if (participantKey === 'primary') return application.studentName;
    return application.members.find((member) => member.key === participantKey)?.name ?? '同行成员';
  }

  documentBadge(document: StudentApplicationDocumentDTO): string {
    if (document.documentType === '入学通知书') return '录';
    if (['学生报价单', '报价单'].includes(document.documentType)) return '价';
    if (['学校账单/学生发票', '账单', '付款凭证'].includes(document.documentType)) return '款';
    if (document.documentType.includes('签证')) return '签';
    if (document.documentType === '机票行程单') return '行';
    if (document.documentType === '护照首页') return '护';
    return '文';
  }

  fileSize(bytes: number): string {
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  changePassword(): void {
    if (this.preview) return;
    if (this.passwordForm.invalid || this.changingPassword) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.changingPassword = true;
    const value = this.passwordForm.getRawValue();
    this.authService.changePassword(value.currentPassword!, value.newPassword!).subscribe({
      next: () => {
        this.changingPassword = false;
        this.passwordForm.reset();
        this.snackBar.open('密码已修改', '关闭', { duration: 3000 });
      },
      error: () => {
        this.changingPassword = false;
        this.snackBar.open('密码修改失败，请检查原密码和新密码强度', '关闭', { duration: 4000 });
      },
    });
  }
}

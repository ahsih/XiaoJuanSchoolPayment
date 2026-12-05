import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

/** School file library (user decisions 2026-12-01, docs/agents/school-library.md). Mirrors Data/DTO/SchoolLibraryDTO.cs. */
export const LIBRARY_CATEGORIES = ['规章制度', '新生手册', '假期表', '优惠信息', '其他'] as const;
export const LIBRARY_ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx';
export const LIBRARY_MAX_BYTES = 30 * 1024 * 1024;
export type LibraryVisibility = 'Student' | 'Internal' | 'Leads';

/**
 * The three visibility levels (user decision 2026-12-04; 学生可见 renamed 可给学生 on 2026-12-05, since each order ticks its files): 可给学生, 仅内部 (everyone in the company, and agencies once they get
 * library access) and 仅管理 (老板, 管理 and 主顾问 only: commission and agency-only material).
 */
export const LIBRARY_VISIBILITIES: ReadonlyArray<{ value: LibraryVisibility; label: string; who: string }> = [
  { value: 'Student', label: '可给学生', who: '订单里勾选了它的学生，以及公司所有人' },
  { value: 'Internal', label: '仅内部', who: '公司所有人（以后也给代理看），学生看不到' },
  { value: 'Leads', label: '仅管理', who: '只有老板、管理和主顾问' },
];

export function libraryVisibilityLabel(visibility: LibraryVisibility): string {
  return LIBRARY_VISIBILITIES.find(level => level.value === visibility)?.label ?? '仅内部';
}

export interface SchoolLibraryVersionDTO {
  id: string;
  versionNumber: number;
  originalFileName: string;
  contentType: string;
  sizeBytes: number;
  note?: string;
  reviewStatus: 'PendingReview' | 'Approved' | 'Returned';
  uploadedByName?: string;
  uploadedAt: string;
  reviewedByName?: string;
  reviewedAt?: string;
  returnReason?: string;
  viewUrl: string;
  downloadUrl: string;
  canReview: boolean;
  canWithdraw: boolean;
}

export interface SchoolLibraryDocumentDTO {
  id: string;
  schoolId: string;
  schoolName: string;
  campus?: string;
  category: string;
  title: string;
  appliesTo: string;
  visibility: LibraryVisibility;
  createdByName?: string;
  createdAt: string;
  current?: SchoolLibraryVersionDTO;
  pending?: SchoolLibraryVersionDTO;
  returned?: SchoolLibraryVersionDTO;
  versionCount: number;
  studentCount: number;
  /** Orders this employee sees whose student was not told about this file yet (通知学生, user decision 2026-12-04). */
  noticeWaiting?: number;
  /**
   * 转发: the /file/<token> page for a student's WeChat; only on approved 学生可见 files (never 仅内部 or 仅管理). It has no end
   * date (user decision 2026-12-04): it stops working once the file is deleted, set to 仅内部 or 仅管理, or has no approved version.
   */
  forwardPath?: string | null;
  forwardTitle?: string | null;
}

/** What a /file/<token> page shows: the file's current approved version and hour-long links to it. */
export interface SharedLibraryFileDTO {
  title: string;
  schoolName: string;
  campus?: string | null;
  category: string;
  appliesTo: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  updatedAt: string;
  viewUrl: string;
  downloadUrl: string;
}

export interface SchoolLibraryTodoDTO {
  canReview: boolean;
  toReview: number;
  myReturned: number;
  /** Files whose update this employee's students were not told about yet. */
  toNotify?: number;
}

/** 通知学生 for one file: who waits, and how the system can reach each of them. */
export interface LibraryNoticeDTO {
  documentId: string;
  /** The line the students read, for example 学校资料有更新：2027 假期表（假期表，适用 2027）. */
  line: string;
  recipients: LibraryNoticeRecipientDTO[];
  /** Other consultants' students who wait too (not shown to a 顾问). */
  othersWaiting: number;
}

export interface LibraryNoticeRecipientDTO {
  applicationId: string;
  orderNumber?: string;
  studentName: string;
  consultantName?: string;
  startDate?: string;
  canEmail: boolean;
  canWeChat: boolean;
}

export interface LibraryNoticeResultDTO {
  sent: number;
  skipped: number;
  notes: string[];
  failed: string[];
}

export interface SchoolLibraryListDTO {
  canReview: boolean;
  canDelete: boolean;
  /** 老板, 管理 and 主顾问 see, upload and change 仅管理 files; 助理顾问 never see them. */
  canSeeLeads: boolean;
  pendingCount: number;
  documents: SchoolLibraryDocumentDTO[];
}

export interface SchoolLibraryFields {
  campus?: string;
  category: string;
  title: string;
  appliesTo: string;
  visibility: LibraryVisibility;
}

export interface StudentLibraryFileDTO {
  documentId: string;
  versionId: string;
  schoolName: string;
  campus?: string;
  category: string;
  title: string;
  appliesTo: string;
  fileName: string;
  sizeBytes: number;
  updatedAt: string;
  source: 'auto' | 'manual';
  downloadPath: string;
  viewUrl: string;
}

export interface StudentLibraryGroupDTO {
  applicationId: string;
  schoolName: string;
  campus?: string;
  startDate?: string;
  files: StudentLibraryFileDTO[];
}

export interface ApplicationLibraryDTO {
  applicationId: string;
  schoolId: string;
  schoolName: string;
  campus?: string;
  campusOptions: string[];
  contractSignedAt?: string;
  contractSignedByName?: string;
  studentLinked: boolean;
  cancelled: boolean;
  hasConfirmedPayment: boolean;
  canUndoContract: boolean;
  /** The order is open (报名后 or 合同已签): only then does the student see the ticked files. */
  opens: boolean;
  files: StudentLibraryFileDTO[];
  /** The checklist (user decision 2026-12-05): the school's 可给学生 files and any others this order ticked. */
  choices: LibraryChoiceDTO[];
}

export interface LibraryChoiceDTO extends StudentLibraryFileDTO {
  /** Ticked: the student sees it once the order is open. */
  shown: boolean;
  /** 规章制度, 新生手册 or 假期表 of the order's school and campus: ticked unless someone unticks it. */
  isDefault: boolean;
  chosenByName?: string;
  chosenAt?: string;
}

@Injectable({ providedIn: 'root' })
export class SchoolLibraryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/school-library';

  list(schoolId?: string): Observable<SchoolLibraryListDTO> {
    const query = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : '';
    return this.http.get<SchoolLibraryListDTO>(`${this.apiUrl}${query}`, { headers: this.headers() });
  }

  /** 我的待办: uploads waiting for this employee's review and their own returned uploads. */
  todo(): Observable<SchoolLibraryTodoDTO> {
    return this.http.get<SchoolLibraryTodoDTO>(`${this.apiUrl}/todo`, { headers: this.headers() });
  }

  versions(documentId: string): Observable<SchoolLibraryVersionDTO[]> {
    return this.http.get<SchoolLibraryVersionDTO[]>(`${this.apiUrl}/${documentId}/versions`, { headers: this.headers() });
  }

  create(schoolId: string, fields: SchoolLibraryFields, note: string, file: File): Observable<SchoolLibraryDocumentDTO> {
    const form = new FormData();
    form.append('schoolId', schoolId);
    form.append('campus', fields.campus ?? '');
    form.append('category', fields.category);
    form.append('title', fields.title);
    form.append('appliesTo', fields.appliesTo);
    form.append('visibility', fields.visibility);
    form.append('note', note);
    form.append('file', file, file.name);
    return this.http.post<SchoolLibraryDocumentDTO>(this.apiUrl, form, { headers: this.headers() });
  }

  uploadVersion(documentId: string, note: string, file: File): Observable<SchoolLibraryDocumentDTO> {
    const form = new FormData();
    form.append('note', note);
    form.append('file', file, file.name);
    return this.http.post<SchoolLibraryDocumentDTO>(`${this.apiUrl}/${documentId}/versions`, form, { headers: this.headers() });
  }

  update(documentId: string, fields: SchoolLibraryFields): Observable<SchoolLibraryDocumentDTO> {
    return this.http.put<SchoolLibraryDocumentDTO>(`${this.apiUrl}/${documentId}`, fields, { headers: this.headers() });
  }

  noticeRecipients(documentId: string): Observable<LibraryNoticeDTO> {
    return this.http.get<LibraryNoticeDTO>(`${this.apiUrl}/${documentId}/student-notice`, { headers: this.headers() });
  }

  /** Sends the file's line to the chosen students (once per student account) by email, WeChat or both. */
  sendNotice(documentId: string, applicationIds: string[], email: boolean, weChat: boolean): Observable<LibraryNoticeResultDTO> {
    return this.http.post<LibraryNoticeResultDTO>(`${this.apiUrl}/${documentId}/student-notice`, { applicationIds, email, weChat }, { headers: this.headers() });
  }

  /** 不用通知: the chosen students stop waiting for this file; nobody is messaged. */
  skipNotice(documentId: string, applicationIds: string[]): Observable<LibraryNoticeResultDTO> {
    return this.http.post<LibraryNoticeResultDTO>(`${this.apiUrl}/${documentId}/student-notice/skip`, { applicationIds, email: false, weChat: false }, { headers: this.headers() });
  }

  approve(versionId: string): Observable<SchoolLibraryDocumentDTO> {
    return this.http.post<SchoolLibraryDocumentDTO>(`${this.apiUrl}/versions/${versionId}/approve`, {}, { headers: this.headers() });
  }

  returnVersion(versionId: string, reason: string): Observable<SchoolLibraryDocumentDTO> {
    return this.http.post<SchoolLibraryDocumentDTO>(`${this.apiUrl}/versions/${versionId}/return`, { reason }, { headers: this.headers() });
  }

  withdraw(versionId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/versions/${versionId}`, { headers: this.headers() });
  }

  archive(documentId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${documentId}`, { headers: this.headers() });
  }

  /** A forwarded file (/file/<token>), for anyone who has the link: no sign-in. */
  shared(token: string): Observable<SharedLibraryFileDTO> {
    return this.http.get<SharedLibraryFileDTO>(`${this.apiUrl}/share/${encodeURIComponent(token)}`);
  }

  // ----- an order's 学校资料 -----

  forApplication(applicationId: string): Observable<ApplicationLibraryDTO> {
    return this.http.get<ApplicationLibraryDTO>(`${this.apiUrl}/applications/${applicationId}`, { headers: this.headers() });
  }

  confirmContract(applicationId: string, campus: string): Observable<ApplicationLibraryDTO> {
    return this.http.post<ApplicationLibraryDTO>(`${this.apiUrl}/applications/${applicationId}/contract-signed`, { campus }, { headers: this.headers() });
  }

  undoContract(applicationId: string, reason: string): Observable<ApplicationLibraryDTO> {
    return this.http.post<ApplicationLibraryDTO>(`${this.apiUrl}/applications/${applicationId}/contract-signed/undo`, { reason }, { headers: this.headers() });
  }

  setCampus(applicationId: string, campus: string): Observable<ApplicationLibraryDTO> {
    return this.http.put<ApplicationLibraryDTO>(`${this.apiUrl}/applications/${applicationId}/campus`, { campus }, { headers: this.headers() });
  }

  /** Ticks (show) or unticks one file for one order's student. */
  setChoice(applicationId: string, documentId: string, show: boolean): Observable<ApplicationLibraryDTO> {
    return this.http.put<ApplicationLibraryDTO>(`${this.apiUrl}/applications/${applicationId}/files/${documentId}`, { show }, { headers: this.headers() });
  }

  // ----- students -----

  mine(): Observable<StudentLibraryGroupDTO[]> {
    return this.http.get<StudentLibraryGroupDTO[]>(`${this.apiUrl}/me`, { headers: this.headers() });
  }

  /** 学生看到的样子 (2026-12-04): this order's 学校资料 as its student sees them, for an employee. */
  studentPreview(applicationId: string): Observable<StudentLibraryGroupDTO[]> {
    return this.http.get<StudentLibraryGroupDTO[]>(`${this.apiUrl}/applications/${applicationId}/student-preview`, { headers: this.headers() });
  }

  private headers(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

/** 1.2 MB style sizes for file lists. */
export function libraryFileSize(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** How long a 转发 link works, for the consultant's notice (user decision 2026-12-04: no end date). */
export const FORWARD_LASTS = '链接长期有效，资料删除或改为仅内部、仅管理后失效。';

/** How a /file/ page shows a file: PDF pages, an image, or (Word, Excel) a button to open it. */
export function sharedFileKind(contentType: string | null | undefined): 'pdf' | 'image' | 'other' {
  const type = (contentType || '').toLowerCase();
  if (type === 'application/pdf') return 'pdf';
  return type.startsWith('image/') ? 'image' : 'other';
}

/** Whether a browser can show the file inline (PDF and images); Word and Excel are downloaded instead. */
export function libraryPreviewable(fileName: string): boolean {
  return /\.(pdf|png|jpe?g|webp)$/i.test(fileName || '');
}

export function libraryErrorText(error: unknown, fallback: string): string {
  const body = (error as { error?: unknown })?.error;
  if (typeof body === 'string' && body && !body.trimStart().startsWith('<')) return body;
  const status = (error as { status?: number })?.status;
  if (status === 403) return '没有权限做这个操作。';
  if (status === 413) return '文件太大，请压缩到 30MB 以内再上传。';
  return fallback;
}

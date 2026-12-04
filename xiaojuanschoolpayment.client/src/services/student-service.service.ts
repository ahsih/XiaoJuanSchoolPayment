import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, from, switchMap } from 'rxjs';
import { watermarkIdentityFile } from './id-watermark';
import { StudentApplicationDTO, StudentSubmissionDTO } from '../interfaces/student-application.dto';
import { StudentLibraryFileDTO } from './school-library.service';

/** Registration service (user decisions 2026-12-02): the student's own link, the order's 学生服务 panel, arrivals, to-dos and 代理. */
export interface OrderCheckDTO { key: string; level: 'red' | 'warn' | 'info'; text: string; }
export interface StudentTravelDTO {
  simCarrier?: string | null;
  simTrackingNumber?: string | null;
  simShippedAt?: string | null;
  arrivalFlight?: string | null;
  arrivalAt?: string | null;
  /** Take-off time of the outbound flight (China time). */
  departureAt?: string | null;
  hasReturnTicket: boolean;
  pickupNote?: string | null;
  arrived: boolean;
  arrivedAt?: string | null;
  entryQrUrl?: string | null;
  entryQrUploadedAt?: string | null;
}
export interface StudentFollowUpDTO { key: string; label: string; due: string; doneText?: string | null; }
export interface StudentFeedbackDTO {
  id: string; category: string; message: string; createdAt: string;
  resolution?: string | null; resolvedAt?: string | null; resolvedByName?: string | null;
}
export interface StudentServiceDTO {
  checks: OrderCheckDTO[];
  checkedAt?: string | null;
  checkedByName?: string | null;
  checkedFlags: string[];
  linkActive: boolean;
  linkCreatedAt?: string | null;
  linkExpiresAt?: string | null;
  linkLastOpenedAt?: string | null;
  published: boolean;
  bookingConfirmedAt?: string | null;
  bookingConfirmedBy?: string | null;
  bookingChanged: boolean;
  travel: StudentTravelDTO;
  followUps: StudentFollowUpDTO[];
  feedback: StudentFeedbackDTO[];
  schoolForm: string;
  socialReview: StudentSocialReviewDTO;
  weChat: StudentWeChatBindDTO;
}
/** 小红书 review after the course: posted link, checked a month later, 3 free one-to-one online lessons if still there. */
export interface StudentSocialReviewDTO {
  link?: string | null; postedAt?: string | null; checkDue?: string | null; checkedAt?: string | null; rewarded?: boolean | null; checkedBy?: string | null;
}
/** 微信一键登录: whether the order has an account and signs in with WeChat; code and qrImage only right after creating a code. */
export interface StudentWeChatBindDTO {
  accountLinked: boolean; weChatLogin: boolean; codeActive: boolean; codeExpiresAt?: string | null; code?: string | null; qrImage?: string | null;
}
export interface StudentLinkViewDTO {
  application?: StudentApplicationDTO | null;
  schoolName: string;
  schoolPending: boolean;
  files: StudentLibraryFileDTO[];
  bookingText?: string | null;
  bookingConfirmedAt?: string | null;
  travel: StudentTravelDTO;
  feedback: StudentFeedbackDTO[];
}
export interface StudentArrivalDTO {
  applicationId: string; orderNumber?: string; schoolName: string; campus?: string; studentName: string;
  passportName?: string; gender?: string; people: number; courseName?: string; accommodationName?: string;
  startDate?: string; endDate?: string; arrivalFlight?: string; arrivalAt?: string; pickupNote?: string; consultantName?: string;
}
export interface StudentServiceTodoDTO {
  applicationId: string; orderNumber?: string; studentName: string; kind: string; text: string; due?: string | null;
  /**
   * One-click action on 我的待办: arrived (确认已到校), review (open the 小红书 link, then 送课 or 链接没了) or follow-up
   * (标记已回访 / 标记已祝福, with key).
   */
  action?: 'arrived' | 'review' | 'follow-up' | null; link?: string | null;
  /** The follow-up's key (day2, week2, renew, home, after, birthday-2027) for 回访 and 生日. */
  key?: string | null;
}
export interface PassportOcrResultDTO {
  passportName?: string; passportNumber?: string; birthDate?: string; expiry?: string; gender?: string;
  mrzValid: boolean; warning?: string | null; filled: string[]; differences: string[];
}
export interface ReferralAgentDTO {
  id?: string; name: string; phone?: string | null; weChat?: string | null; feeMode: '金额' | '百分比';
  feeAmount?: number | null; feePercent?: number | null; note?: string | null; archived?: boolean; orders?: number; unpaidFees?: number;
}

@Injectable({ providedIn: 'root' })
export class StudentServiceService {
  private readonly http = inject(HttpClient);

  // ---- employees ----
  service(id: string): Observable<StudentServiceDTO> {
    return this.http.get<StudentServiceDTO>(`/student-applications/${id}/service`, { headers: this.auth() });
  }
  createLink(id: string): Observable<{ token: string; expiresAt: string; invitationCode?: string | null }> {
    return this.http.post<{ token: string; expiresAt: string; invitationCode?: string | null }>(`/student-applications/${id}/service/link`, {}, { headers: this.auth() });
  }
  revokeLink(id: string): Observable<void> {
    return this.http.delete<void>(`/student-applications/${id}/service/link`, { headers: this.auth() });
  }
  markChecked(id: string, flags: string[]): Observable<void> {
    return this.http.post<void>(`/student-applications/${id}/service/checked`, { flags }, { headers: this.auth() });
  }
  recordBookingConfirmed(id: string): Observable<void> {
    return this.http.post<void>(`/student-applications/${id}/service/booking-confirmed`, {}, { headers: this.auth() });
  }
  saveTravel(id: string, travel: StudentTravelDTO): Observable<void> {
    return this.http.put<void>(`/student-applications/${id}/service/travel`, travel, { headers: this.auth() });
  }
  uploadEntryQr(id: string, file: File): Observable<void> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<void>(`/student-applications/${id}/service/entry-qr`, body, { headers: this.auth() });
  }
  entryQr(id: string): Observable<Blob> {
    return this.http.get(`/student-applications/${id}/service/entry-qr`, { headers: this.auth(), responseType: 'blob' });
  }
  markFollowUp(id: string, key: string): Observable<void> {
    return this.http.post<void>(`/student-applications/${id}/service/follow-ups/${key}`, {}, { headers: this.auth() });
  }
  /** 撤销 a follow-up mark: the follow-up is open again. */
  unmarkFollowUp(id: string, key: string): Observable<void> {
    return this.http.delete<void>(`/student-applications/${id}/service/follow-ups/${key}`, { headers: this.auth() });
  }
  markArrived(id: string): Observable<void> {
    return this.http.post<void>(`/student-applications/${id}/service/arrived`, {}, { headers: this.auth() });
  }
  saveSocialReview(id: string, link: string): Observable<StudentSocialReviewDTO> {
    return this.http.put<StudentSocialReviewDTO>(`/student-applications/${id}/service/social-review`, { link }, { headers: this.auth() });
  }
  checkSocialReview(id: string, rewarded: boolean): Observable<StudentSocialReviewDTO> {
    return this.http.post<StudentSocialReviewDTO>(`/student-applications/${id}/service/social-review/check`, { rewarded }, { headers: this.auth() });
  }
  createWeChatCode(id: string): Observable<StudentWeChatBindDTO> {
    return this.http.post<StudentWeChatBindDTO>(`/student-applications/${id}/service/wechat-code`, {}, { headers: this.auth() });
  }
  resolveFeedback(id: string, feedbackId: string, resolution: string): Observable<void> {
    return this.http.post<void>(`/student-applications/${id}/service/feedback/${feedbackId}/resolve`, { resolution }, { headers: this.auth() });
  }
  readPassport(id: string): Observable<PassportOcrResultDTO> {
    return this.http.post<PassportOcrResultDTO>(`/student-applications/${id}/service/passport-ocr`, {}, { headers: this.auth() });
  }
  purgeIdentityFiles(id: string): Observable<number> {
    return this.http.post<number>(`/student-applications/${id}/service/purge-identity-files`, {}, { headers: this.auth() });
  }
  arrivals(from: string, to: string): Observable<StudentArrivalDTO[]> {
    return this.http.get<StudentArrivalDTO[]>(`/student-applications/arrivals`, { headers: this.auth(), params: { from, to } });
  }
  todo(): Observable<StudentServiceTodoDTO[]> {
    return this.http.get<StudentServiceTodoDTO[]>(`/student-applications/service/todo`, { headers: this.auth() });
  }
  agents(): Observable<ReferralAgentDTO[]> {
    return this.http.get<ReferralAgentDTO[]>(`/finance/referral-agents`, { headers: this.auth() });
  }
  saveAgent(agent: ReferralAgentDTO): Observable<ReferralAgentDTO> {
    return agent.id
      ? this.http.put<ReferralAgentDTO>(`/finance/referral-agents/${agent.id}`, agent, { headers: this.auth() })
      : this.http.post<ReferralAgentDTO>(`/finance/referral-agents`, agent, { headers: this.auth() });
  }

  // ---- the student's own link: a Student account with the order's email (user decision 2026-12-02) ----
  /** Before login: the masked order email and whether that account exists. */
  linkHint(token: string): Observable<{ emailHint?: string | null; accountExists: boolean }> {
    return this.http.get<{ emailHint?: string | null; accountExists: boolean }>(`/student-applications/link/${encodeURIComponent(token)}/hint`);
  }
  linkView(token: string): Observable<StudentLinkViewDTO> {
    return this.http.get<StudentLinkViewDTO>(`/student-applications/link/${encodeURIComponent(token)}`, { headers: this.auth() });
  }
  /** A file of the order or the entry QR code, fetched with the login token (no anonymous file links). */
  linkFile(path: string): Observable<Blob> {
    return this.http.get(path.startsWith('/') ? path : `/${path}`, { headers: this.auth(), responseType: 'blob' });
  }
  linkUpload(token: string, documentType: string, file: File, note?: string): Observable<StudentSubmissionDTO> {
    return from(watermarkIdentityFile(file, documentType)).pipe(switchMap((upload) => {
      const body = new FormData();
      body.append('documentType', documentType);
      body.append('file', upload, upload.name);
      body.append('fileName', upload.name);
      if (note) body.append('note', note);
      return this.http.post<StudentSubmissionDTO>(`/student-applications/link/${encodeURIComponent(token)}/submissions`, body, { headers: this.auth() });
    }));
  }
  linkConfirm(token: string): Observable<void> {
    return this.http.post<void>(`/student-applications/link/${encodeURIComponent(token)}/confirm`, {}, { headers: this.auth() });
  }
  linkFeedback(token: string, category: string, message: string): Observable<StudentFeedbackDTO> {
    return this.http.post<StudentFeedbackDTO>(`/student-applications/link/${encodeURIComponent(token)}/feedback`, { category, message }, { headers: this.auth() });
  }
  linkArrived(token: string): Observable<void> {
    return this.http.post<void>(`/student-applications/link/${encodeURIComponent(token)}/arrived`, {}, { headers: this.auth() });
  }

  private auth(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

/** The student's link as the consultant sends it; a new student's one-time invitation code rides along for registration. */
export function studentLinkUrl(token: string, invitationCode?: string | null): string {
  const base = `https://sidaqihang.com/my-study/${token}`;
  return invitationCode ? `${base}?code=${encodeURIComponent(invitationCode)}` : base;
}

/** Plain error text from an HttpErrorResponse (string body or ProblemDetails). */
export function serviceErrorText(error: unknown, fallback: string): string {
  const body = (error as { error?: unknown })?.error;
  if (typeof body === 'string' && body.trim()) return body;
  const title = (body as { title?: string } | null)?.title;
  return title || fallback;
}

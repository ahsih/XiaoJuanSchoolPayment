import { ReferralService } from '../../../services/referral.service';
import { referralLink } from '../../../services/referral-code';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AnomalyFixBannerComponent } from '../../components/anomaly-fix-banner.component';
import { Subject, catchError, debounceTime, forkJoin, of } from 'rxjs';
import {
  SaveStudentProfileDTO,
  StudentProfileConflict,
  StudentProfileDTO,
  StudentProfileOrderDTO,
  UnlinkedStudentOrderDTO,
  profileDisplayName,
} from '../../../interfaces/student-order.dto';
import { StaffPermissionService } from '../../../services/staff-permission.service';
import { EmployeeDirectoryEntryDTO } from '../../../interfaces/staff-permission.dto';
import { FinanceService } from '../../../services/finance.service';
import { StudentProfilePickerComponent } from '../../components/student-profile-picker.component';
import { parseStudentPaste, passportPinyin, samePassportName } from '../../../services/student-intake';

/**
 * 学生档案 (finance phase 1): one record per person with its orders. 顾问 see the students they created or whose orders they can
 * see; personal details stay with the student's own 顾问 and 管理.
 */
@Component({
  selector: 'app-admin-students',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterLink, StudentProfilePickerComponent, AnomalyFixBannerComponent],
  templateUrl: './admin-students.component.html',
  styleUrls: ['../admin-finance.css', './admin-students.component.css'],
})
export class AdminStudentsComponent implements OnInit {
  private readonly finance = inject(FinanceService);
  private readonly route = inject(ActivatedRoute);
  private readonly referrals = inject(ReferralService);
  private readonly staffPermissions = inject(StaffPermissionService);
  /** Employee names for the 顾问 line. */
  private directory: EmployeeDirectoryEntryDTO[] = [];
  /** Offline orders with no 档案 yet, so every student shows here (user request 2026-12-03). */
  unlinked: UnlinkedStudentOrderDTO[] = [];
  /** The server returns at most this many of each list; a full list asks to search. */
  readonly listLimit = 200;
  copyingLink = false;
  referralMessage = '';

  /** 推荐链接 (user decision 2026-12-01): new students who register through it get this student as referrer automatically. */
  copyReferralLink(profile: StudentProfileDTO): void {
    this.copyingLink = true;
    this.referrals.code(profile.id).subscribe({
      next: async ({ code }) => {
        this.copyingLink = false;
        const link = referralLink(code);
        try {
          await navigator.clipboard.writeText(link);
          this.referralMessage = `已复制 ${this.name(profile)} 的推荐链接：${link}。新学生通过它咨询或注册后，订单会自动记下推荐人。`;
        } catch {
          window.prompt('复制这个推荐链接：', link);
        }
      },
      error: () => {
        this.copyingLink = false;
        this.referralMessage = '推荐链接生成失败，请稍后再试。';
      },
    });
  }
  private readonly search$ = new Subject<string>();
  search = '';
  profiles: StudentProfileDTO[] = [];
  loading = true;
  error = '';
  selected: StudentProfileDTO | null = null;
  draft: SaveStudentProfileDTO = { passportName: '' };
  /** Paste box and pinyin check (user decisions 2026-12-02). */
  pasteText = '';
  pinyinWarning = '';

  applyPaste(): void {
    const fields = parseStudentPaste(this.pasteText);
    const found = Object.entries(fields).filter(([, value]) => !!value);
    for (const [key, value] of found) (this.draft as unknown as Record<string, unknown>)[key] = value;
    this.saveError = found.length ? '' : '没有识别到内容，请检查格式（每行“项目：内容”）';
    if (found.length) this.fillPinyin();
  }

  /** Pre-fills the passport pinyin from the Chinese name, or warns when the two differ (多音字 surnames: check the passport). */
  fillPinyin(): void {
    const chinese = this.draft.chineseName?.trim() ?? '';
    passportPinyin(chinese).then((suggested) => {
      if (!suggested) { this.pinyinWarning = ''; return; }
      if (!this.draft.passportName.trim()) { this.draft.passportName = suggested; this.pinyinWarning = '已按中文名预填拼音，请和护照核对'; return; }
      this.pinyinWarning = samePassportName(this.draft.passportName, suggested) ? '' : `和中文名的拼音（${suggested}）不一样，请按护照核对`;
    });
  }
  referrerLabel = '';
  saving = false;
  saveError = '';
  conflict: StudentProfileConflict | null = null;
  creating = false;
  readonly name = profileDisplayName;

  ngOnInit(): void {
    this.search$.pipe(debounceTime(250)).subscribe(() => this.load());
    this.staffPermissions.getDirectory().subscribe({ next: (entries) => (this.directory = entries) });
    this.load();
    // ?profileId= (异常待办's 去学生档案补…, 2026-12-05): opens that student's file to fill in.
    const profileId = this.route.snapshot.queryParamMap.get('profileId');
    if (profileId) this.finance.getProfile(profileId).subscribe({ next: (profile) => this.open(profile), error: () => (this.error = '没找到这个学生档案。') });
  }

  get listFull(): boolean {
    return this.profiles.length >= this.listLimit || this.unlinked.length >= this.listLimit;
  }

  /** The order a student is about now: the next or current one not cancelled, otherwise the latest. */
  currentOrder(profile: StudentProfileDTO): StudentProfileOrderDTO | undefined {
    const orders = profile.orders.filter((order) => !order.online);
    const live = orders.filter((order) => order.status !== '已取消' && order.status !== '已完成');
    const byStart = (a: StudentProfileOrderDTO, b: StudentProfileOrderDTO) => (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999');
    if (live.length) return [...live].sort(byStart)[0];
    return [...orders].sort(byStart).reverse()[0] ?? profile.orders[0];
  }

  /** 学校 · 状态 · 入学日期 · 周数 · 签证 (user request 2026-12-03: 学校、学习周期、入学时间 at a glance). */
  orderLine(order: Pick<StudentProfileOrderDTO, 'schoolName' | 'status' | 'startDate' | 'endDate' | 'visaStatus'>): string {
    const start = order.startDate?.slice(0, 10);
    const weeks = studyWeeks(order.startDate, order.endDate);
    return [
      order.schoolName,
      order.status,
      start ? `${start} 入学` : '入学日期待定',
      weeks ? `${weeks} 周` : '',
      order.visaStatus && order.visaStatus !== '未确认' ? `签证${order.visaStatus}` : '',
    ].filter(Boolean).join(' · ');
  }

  staffLine(order: { consultantUserId?: string; assistantUserId?: string } | undefined): string {
    if (!order?.consultantUserId && !order?.assistantUserId) return '';
    const name = (id?: string) => (id ? this.directory.find((entry) => entry.userId === id)?.name ?? '' : '');
    const main = name(order.consultantUserId);
    const assistant = name(order.assistantUserId);
    return [main ? `顾问：${main}` : '', assistant ? `助理：${assistant}` : ''].filter(Boolean).join(' · ');
  }

  onSearch(value: string): void {
    this.search = value;
    this.search$.next(value);
  }

  load(): void {
    this.loading = true;
    this.error = '';
    const search = this.search.trim();
    forkJoin({
      profiles: this.finance.searchProfiles(search),
      unlinked: this.finance.unlinkedOrders(search).pipe(catchError(() => of([] as UnlinkedStudentOrderDTO[]))),
    }).subscribe({
      next: ({ profiles, unlinked }) => {
        this.profiles = profiles;
        this.unlinked = unlinked;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = '学生档案读取失败，请稍后刷新。';
      },
    });
  }

  open(profile: StudentProfileDTO): void {
    this.creating = false;
    this.selected = profile;
    this.conflict = null;
    this.saveError = '';
    this.referrerLabel = profile.referrerName ?? '';
    this.draft = {
      chineseName: profile.chineseName,
      passportName: profile.passportName,
      gender: profile.gender,
      birthDate: profile.birthDate?.slice(0, 10),
      phone: profile.phone,
      email: profile.email,
      weChat: profile.weChat,
      emergencyContactName: profile.emergencyContactName,
      emergencyContactPhone: profile.emergencyContactPhone,
      guardianName: profile.guardianName,
      guardianPhone: profile.guardianPhone,
      referrerProfileId: profile.referrerProfileId,
      referralFeeAmount: profile.referralFeeAmount ?? null,
      referralFeeMode: profile.referralFeeMode ?? null,
      referralFeePercent: profile.referralFeePercent ?? null,
      passportNumber: profile.passportNumber ?? null,
      passportExpiry: profile.passportExpiry?.slice(0, 10) ?? null,
      note: profile.note,
    };
    this.pinyinWarning = '';
  }

  created(profile: StudentProfileDTO | null): void {
    this.creating = false;
    if (!profile) return;
    this.load();
    this.open(profile);
  }

  onReferrerPicked(profile: StudentProfileDTO | null): void {
    this.draft.referrerProfileId = profile?.id;
    this.referrerLabel = profile ? profileDisplayName(profile) : '';
  }

  get underEighteen(): boolean {
    if (!this.draft.birthDate) return false;
    const birth = new Date(`${this.draft.birthDate}T00:00:00`);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
    return age < 18;
  }

  save(confirmSameName = false): void {
    if (!this.selected || this.saving) return;
    this.saving = true;
    this.saveError = '';
    this.conflict = null;
    const clean = (value?: string) => value?.trim() || undefined;
    const request: SaveStudentProfileDTO = {
      ...this.draft,
      passportName: this.draft.passportName.trim(),
      chineseName: clean(this.draft.chineseName),
      phone: clean(this.draft.phone),
      email: clean(this.draft.email),
      birthDate: clean(this.draft.birthDate),
      referralFeeAmount: typeof this.draft.referralFeeAmount === 'number' && this.draft.referralFeeAmount >= 0 ? this.draft.referralFeeAmount : null,
      referralFeePercent: typeof this.draft.referralFeePercent === 'number' ? this.draft.referralFeePercent : null,
      passportNumber: this.draft.passportNumber?.trim() || null,
      passportExpiry: this.draft.passportExpiry || null,
      confirmSameName,
    };
    this.finance.updateProfile(this.selected.id, request).subscribe({
      next: (profile) => {
        this.saving = false;
        this.profiles = this.profiles.map((item) => (item.id === profile.id ? profile : item));
        this.open(profile);
      },
      error: (error) => {
        this.saving = false;
        if (error?.status === 409 && error.error?.code) {
          this.conflict = error.error as StudentProfileConflict;
          return;
        }
        this.saveError = typeof error?.error === 'string' ? error.error : '保存失败，请检查填写内容后重试。';
      },
    });
  }
}

/** Weeks from the arrival day to the last day (Sunday to Saturday is whole weeks). */
export function studyWeeks(start?: string, end?: string): number | null {
  if (!start || !end) return null;
  const days = (Date.parse(end.slice(0, 10)) - Date.parse(start.slice(0, 10))) / 86_400_000 + 1;
  return days > 0 ? Math.round(days / 7) : null;
}

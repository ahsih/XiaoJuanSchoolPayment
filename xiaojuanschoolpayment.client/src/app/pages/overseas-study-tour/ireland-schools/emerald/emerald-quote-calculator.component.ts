import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ExchangeRateService, isUsableExchangeRates } from '../../../../../services/exchange-rate.service';
import { AuthService } from '../../../../../services/auth.service';
import { defaultQuoteConsultantName } from '../../../../../services/signed-in-consultant';
import { QuoteImageCardData, QuoteImageDownloadButtonComponent } from '../../../../components/quote-image-download-button.component';
import { SIDA_CALLABLE_CONSULTANTS } from '../../../../components/sida-consultants';
import { UkQuoteSheetComponent } from '../../../../components/uk-quote/uk-quote-sheet.component';
import { UkQuoteSheet, ukDateText } from '../../../../components/uk-quote/uk-quote-sheet';
import {
  EMERALD_CAMBRIDGE_SESSIONS,
  EMERALD_COURSES,
  EMERALD_EXAMS,
  EMERALD_FEES,
  EMERALD_HOMESTAY,
  EMERALD_RESIDENCE,
  EmeraldCourseId,
  EmeraldStayType,
  emeraldCourse,
} from './emerald-pricing';
import {
  EmeraldPlanInput,
  EmeraldQuoteInput,
  buildEmeraldSheet,
  defaultEmeraldPlan,
  defaultEmeraldQuote,
  emeraldStartsFor,
} from './emerald-quote';

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Ireland is handled by these consultants; the quote image needs one with a phone number. */
const EMERALD_CONSULTANT_NAMES = ['Jenny', 'Lemon'];

@Component({
  selector: 'app-emerald-quote-calculator',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, UkQuoteSheetComponent, QuoteImageDownloadButtonComponent],
  templateUrl: './emerald-quote-calculator.component.html',
  styleUrl: './emerald-quote-calculator.component.css',
})
export class EmeraldQuoteCalculatorComponent {
  readonly today = localToday();
  readonly courseGroups = [...new Set(EMERALD_COURSES.map(course => course.group))].map(group => ({
    group, courses: EMERALD_COURSES.filter(course => course.group === group),
  }));
  readonly exams = EMERALD_EXAMS;
  readonly fees = EMERALD_FEES;
  readonly homestay = EMERALD_HOMESTAY;
  readonly residence = EMERALD_RESIDENCE;
  readonly consultants = SIDA_CALLABLE_CONSULTANTS.filter(item => EMERALD_CONSULTANT_NAMES.includes(item.name)).length
    ? SIDA_CALLABLE_CONSULTANTS.filter(item => EMERALD_CONSULTANT_NAMES.includes(item.name))
    : SIDA_CALLABLE_CONSULTANTS;
  readonly stayWeekOptions = Array.from({ length: 40 }, (_, index) => index + 1);
  readonly planTags = ['方案一', '方案二'];
  readonly dateText = ukDateText;

  input: EmeraldQuoteInput = defaultEmeraldQuote(this.today);
  // The signed-in employee's own consultant when in this list (owner decision 2026-12-02), else today's first.
  consultantName = defaultQuoteConsultantName(this.consultants, inject(AuthService));

  private eurToCny: number | null = null;
  private rateDate = '';
  private readonly rates = inject(ExchangeRateService).getLatestCnyRates().pipe(takeUntilDestroyed()).subscribe(snapshot => {
    const rate = snapshot.rates?.['EUR']?.rate;
    const usable = isUsableExchangeRates(snapshot) && typeof rate === 'number' && Number.isFinite(rate) && rate > 0;
    this.eurToCny = usable ? 1 / rate : null;
    this.rateDate = usable ? snapshot.date : '';
  });

  get contact() {
    return this.consultants.find(item => item.name === this.consultantName) ?? this.consultants[0];
  }

  get sheet(): UkQuoteSheet {
    const contact = this.contact;
    return buildEmeraldSheet(this.input, this.quoteDateText, { eurToCny: this.eurToCny, date: this.rateDate },
      { name: contact.name, title: contact.title, phone: contact.phone, qrSrc: contact.qrSrc });
  }

  get quoteDateText(): string {
    const [year, month, day] = this.today.split('-').map(Number);
    return `${year}年${month}月${day}日`;
  }

  get canExport(): boolean {
    const sheet = this.sheet;
    return !sheet.issues.length && sheet.requiredTotalsCny.every(value => value !== null);
  }

  get hasTransfer(): boolean {
    return this.input.plans.some(plan => plan.transfer !== 'none');
  }

  get quoteImage(): QuoteImageCardData {
    const sheet = this.sheet;
    const contact = this.contact;
    return {
      layout: 'uk-package',
      ukSheet: sheet,
      fileName: sheet.fileName,
      logoSrc: '/assets/sida-qihang-navbar-logo.jpg',
      heroSrc: '/assets/sida-qihang-navbar-logo.jpg',
      schoolCode: 'EMERALD',
      title: sheet.title,
      subtitle: sheet.subtitle,
      quoteDateText: sheet.quoteDate,
      updatedAtText: sheet.quoteDate,
      studentItems: [],
      paymentItems: [],
      totalLabel: '必付合计',
      totalUsd: '',
      totalCny: '',
      localFeeAmount: '',
      localFeeDescription: '',
      localFeeNote: '',
      note: '',
      contact: { name: contact.name, phone: contact.phone, avatarSrc: contact.avatarSrc, qrSrc: contact.qrSrc },
    };
  }

  startsFor(plan: EmeraldPlanInput): string[] {
    return emeraldStartsFor(plan.course);
  }

  isCambridge(plan: EmeraldPlanInput): boolean {
    return emeraldCourse(plan.course).kind === 'cambridge';
  }

  weekOptions(plan: EmeraldPlanInput): number[] {
    const course = emeraldCourse(plan.course);
    return Array.from({ length: course.maxWeeks - course.minWeeks + 1 }, (_, index) => index + course.minWeeks);
  }

  isYear(plan: EmeraldPlanInput): boolean {
    return emeraldCourse(plan.course).kind === 'year';
  }

  courseNote(plan: EmeraldPlanInput): string {
    const course = emeraldCourse(plan.course);
    return `${course.hoursText}；${course.level}${course.minAge > 18 ? `；${course.minAge}岁以上` : ''}`;
  }

  /** Applies a change and keeps the accommodation as long as the course when it was before. */
  private update(plan: EmeraldPlanInput, change: () => void): void {
    const before = plan.weeks;
    change();
    if (plan.stayWeeks === before) plan.stayWeeks = plan.weeks;
  }

  changeCourse(plan: EmeraldPlanInput, courseId: EmeraldCourseId): void {
    this.update(plan, () => {
      const wasCambridge = this.isCambridge(plan);
      plan.course = courseId;
      const course = emeraldCourse(courseId);
      if (course.kind === 'cambridge') {
        const session = EMERALD_CAMBRIDGE_SESSIONS.find(item => item.start >= this.today) ?? EMERALD_CAMBRIDGE_SESSIONS[0];
        plan.start = session.start;
        plan.weeks = session.weeks;
      } else if (wasCambridge) {
        plan.start = defaultEmeraldPlan(this.today).start;
      }
      plan.weeks = Math.min(course.maxWeeks, Math.max(course.minWeeks, plan.weeks));
      if (course.kind === 'year') plan.exam = 'none';
    });
  }

  changeStart(plan: EmeraldPlanInput, start: string): void {
    plan.start = start;
  }

  changeWeeks(plan: EmeraldPlanInput, weeks: number): void {
    this.update(plan, () => { plan.weeks = weeks; });
  }

  changeStayType(plan: EmeraldPlanInput, stayType: EmeraldStayType): void {
    plan.stayType = stayType;
    if (stayType === 'residence') plan.room = 'single';
    if (stayType !== 'none' && plan.stayWeeks < 1) plan.stayWeeks = plan.weeks;
  }

  addPlan(): void {
    if (this.input.plans.length >= 2) return;
    const first = this.input.plans[0];
    this.input.plans = [first, { ...first, stayType: first.stayType === 'homestay' ? 'residence' : 'homestay', room: 'single' }];
  }

  removePlan(index: number): void {
    this.input.plans = this.input.plans.filter((_, position) => position !== index);
  }

  trackIndex(index: number): number {
    return index;
  }
}

import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ExchangeRateService, isUsableExchangeRates } from '../../../../../services/exchange-rate.service';
import { AuthService } from '../../../../../services/auth.service';
import { defaultQuoteConsultantName } from '../../../../../services/signed-in-consultant';
import { QuoteImageCardData, QuoteImageDownloadButtonComponent } from '../../../../components/quote-image-download-button.component';
import { SIDA_PHILIPPINES_CONSULTANTS, SidaConsultant } from '../../../../components/sida-consultants';
import { UkQuoteSheetComponent } from '../../../../components/uk-quote/uk-quote-sheet.component';
import { UkQuoteSheet, ukDateText } from '../../../../components/uk-quote/uk-quote-sheet';
import {
  GEC_AGES,
  GEC_DISCOUNT,
  GEC_FEES,
  GEC_MAX_COURSE_WEEKS,
  GEC_MAX_INTERNSHIP_WEEKS,
  GEC_STAYS,
  GEC_VISA_FEES,
  GecAge,
  GecCourseId,
  gecDiscountAmount,
  gecStayPrice,
} from './gec-pricing';
import {
  GEC_SHUTTLE_OPTIONAL,
  GecInternshipTiming,
  GecPlanInput,
  GecQuoteInput,
  GecStayChoice,
  buildGecSheet,
  defaultGecPlan,
  defaultGecQuote,
  gecAge,
  gecCourse,
  gecDefaultStayWeeks,
  gecDiscountApplies,
  gecInternshipAllowed,
  gecPresenceWeeks,
  gecShuttleRoute,
  gecShuttleWeekly,
  gecStarts,
  gecStayWeekOptions,
} from './gec-quote';

/**
 * Whether an employee (admin, manager, staff) is signed in: only they enter the internship fee they confirmed with the
 * school (user, 2026-12-04), so a visitor cannot print a consultant's quote with a fee of their own. False on the
 * server (prerender) and for students.
 */
function signedInEmployee(auth: AuthService): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return auth.isAuthenticated() && auth.getRoles().some(role => ['admin', 'manager', 'staff'].includes(role.toLowerCase()));
  } catch {
    return false;
  }
}

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * Every consultant can sign the quote (user, 2026-12-02). Perrin handles Southeast Asia, so she is listed first and is
 * the default; Iris and Lisa have no phone, so their quote image shows WeChat only.
 */
const GEC_CONSULTANTS: SidaConsultant[] = [
  ...SIDA_PHILIPPINES_CONSULTANTS.filter(item => item.name === 'Perrin'),
  ...SIDA_PHILIPPINES_CONSULTANTS.filter(item => item.name !== 'Perrin'),
];

@Component({
  selector: 'app-gec-quote-calculator',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, UkQuoteSheetComponent, QuoteImageDownloadButtonComponent],
  templateUrl: './gec-quote-calculator.component.html',
  styleUrl: './gec-quote-calculator.component.css',
})
export class GecQuoteCalculatorComponent {
  readonly today = localToday();
  readonly ages = GEC_AGES;
  readonly stays = GEC_STAYS;
  readonly fees = GEC_FEES;
  readonly visaFees = GEC_VISA_FEES;
  readonly consultants = GEC_CONSULTANTS;
  readonly starts = gecStarts(this.today);
  readonly weekOptions = Array.from({ length: GEC_MAX_COURSE_WEEKS }, (_, index) => index + 1);
  readonly internshipWeekOptions = Array.from({ length: GEC_MAX_INTERNSHIP_WEEKS }, (_, index) => index + 1);
  readonly partyOptions = Array.from({ length: GEC_FEES.transferMaxParty }, (_, index) => index + 1);
  readonly planTags = ['方案一', '方案二'];
  readonly dateText = ukDateText;

  input: GecQuoteInput = defaultGecQuote(this.today);
  private readonly auth = inject(AuthService);
  // The signed-in employee's own consultant when in this list (owner decision 2026-12-02), else today's first.
  consultantName = defaultQuoteConsultantName(this.consultants, this.auth);
  /** Employees enter the internship fee; visitors are asked to contact a consultant. */
  readonly employee = signedInEmployee(this.auth);

  private usdToCny: number | null = null;
  private rateDate = '';
  private readonly rates = inject(ExchangeRateService).getLatestCnyRates().pipe(takeUntilDestroyed()).subscribe(snapshot => {
    const rate = snapshot.rates?.['USD']?.rate;
    const usable = isUsableExchangeRates(snapshot) && typeof rate === 'number' && Number.isFinite(rate) && rate > 0;
    this.usdToCny = usable ? 1 / rate : null;
    this.rateDate = usable ? snapshot.date : '';
  });

  get contact() {
    return this.consultants.find(item => item.name === this.consultantName) ?? this.consultants[0];
  }

  get sheet(): UkQuoteSheet {
    const contact = this.contact;
    return buildGecSheet(this.input, this.quoteDateText, { usdToCny: this.usdToCny, date: this.rateDate },
      { name: contact.name, title: contact.title, phone: contact.phone ?? '', qrSrc: contact.qrSrc });
  }

  get quoteDateText(): string {
    const [year, month, day] = this.today.split('-').map(Number);
    return `${year}年${month}月${day}日`;
  }

  get canExport(): boolean {
    const sheet = this.sheet;
    return !sheet.issues.length && sheet.requiredTotalsCny.every(value => value !== null);
  }

  get lunchRequired(): boolean {
    return gecAge(this.input.age).lunchRequired;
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
      schoolCode: 'GEC',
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
      contact: { name: contact.name, phone: contact.phone ?? '', avatarSrc: contact.avatarSrc, qrSrc: contact.qrSrc },
    };
  }

  /** Built once, so the course select never gets new option objects (desktop browsers close an open list otherwise). */
  readonly courseOptions = Object.fromEntries(GEC_AGES.map(age => [age.id, age.courses.map(id => {
    const course = gecCourse(id);
    return { id, name: course.name, weekly: course.weekly };
  })])) as Record<GecAge, Array<{ id: GecCourseId; name: string; weekly: number }>>;

  courseNote(plan: GecPlanInput): string {
    const course = gecCourse(plan.course);
    const discount = GEC_DISCOUNT.courses.includes(course.id) ? '；2026年12月1日起开课学费减15%' : '';
    return `每周约${course.hoursPerWeek}小时，${course.who}${discount}`;
  }

  /** Course fee shown beside each week option: the weekly rate times the weeks, after the 15% discount when it applies. */
  coursePrice(plan: GecPlanInput, weeks: number): string {
    const tuition = gecCourse(plan.course).weekly * weeks;
    if (!gecDiscountApplies(plan)) return `${tuition.toLocaleString('en-US')}美元`;
    return `${(tuition - gecDiscountAmount(tuition)).toLocaleString('en-US')}美元（已减15%）`;
  }

  internshipAllowed(plan: GecPlanInput): boolean {
    return gecInternshipAllowed(this.input.age, plan.course);
  }

  /** 15–17: English and Volunteer goes through a consultant; the internship may be applied for (user, 2026-12-04). */
  get workAgeHint(): boolean {
    return this.input.age === 'seventeen' || this.input.age === 'fifteen';
  }

  stayWeeksFor(plan: GecPlanInput): number[] {
    return gecStayWeekOptions(plan.stay);
  }

  stayPrice(stayId: GecStayChoice, weeks: number): string {
    const stay = GEC_STAYS.find(item => item.id === stayId);
    const price = stay ? gecStayPrice(stay, weeks) : null;
    return price === null ? '' : `${price.toLocaleString('en-US')}美元`;
  }

  showShuttle(plan: GecPlanInput): boolean {
    return GEC_SHUTTLE_OPTIONAL.includes(plan.stay);
  }

  shuttleLabel(plan: GecPlanInput): string {
    return `坐学校班车，周一至周五往返（每周${gecShuttleWeekly(gecShuttleRoute(plan))}美元）`;
  }

  /** The stay length a plan defaults to: the course plus an after-course internship. */
  private defaultStayWeeks(plan: GecPlanInput, stay = plan.stay): number {
    return gecDefaultStayWeeks(stay, gecPresenceWeeks(this.input, plan));
  }

  /** Applies a change and keeps the stay length following the course and internship, unless it was changed by hand. */
  private keepStay(plans: GecPlanInput[], change: () => void): void {
    const followed = plans.map(plan => plan.stayWeeks === this.defaultStayWeeks(plan));
    change();
    plans.forEach((plan, index) => { if (followed[index]) plan.stayWeeks = this.defaultStayWeeks(plan); });
  }

  changeAge(age: GecAge): void {
    this.keepStay(this.input.plans, () => {
      this.input.age = age;
      const allowed = gecAge(age).courses;
      for (const plan of this.input.plans) {
        if (!allowed.includes(plan.course)) plan.course = allowed[0];
      }
    });
  }

  changeCourse(plan: GecPlanInput, course: GecCourseId): void {
    this.keepStay([plan], () => { plan.course = course; });
  }

  changeWeeks(plan: GecPlanInput, weeks: number): void {
    this.keepStay([plan], () => { plan.weeks = weeks; });
  }

  changeInternshipWeeks(plan: GecPlanInput, weeks: number): void {
    this.keepStay([plan], () => { plan.internshipWeeks = weeks; });
  }

  changeInternshipTiming(plan: GecPlanInput, timing: GecInternshipTiming): void {
    this.keepStay([plan], () => { plan.internshipTiming = timing; });
  }

  changeStay(plan: GecPlanInput, stay: GecStayChoice): void {
    plan.stay = stay;
    plan.stayWeeks = this.defaultStayWeeks(plan, stay);
    if (!this.showShuttle(plan)) plan.shuttle = false;
  }

  addPlan(): void {
    if (this.input.plans.length >= 2) return;
    const first = this.input.plans[0];
    const stay: GecStayChoice = first.stay === 'gec-hotel' ? 'homestay' : 'gec-hotel';
    const second: GecPlanInput = { ...first, stay, stayWeeks: this.defaultStayWeeks(first, stay), shuttle: false };
    this.input.plans = [first, second];
  }

  removePlan(index: number): void {
    this.input.plans = this.input.plans.filter((_, position) => position !== index);
    if (!this.input.plans.length) this.input.plans = [defaultGecPlan(this.today)];
  }

  trackIndex(index: number): number {
    return index;
  }
}

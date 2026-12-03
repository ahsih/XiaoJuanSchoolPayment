// GITC College (Iloilo and Cebu campus pages) on the shared Philippine school quote and plan comparison. GITC's two
// price lists (current, and from 15 February 2027), the score-guarantee rules, extra one-to-one classes and the local
// fees are calculated here per student; the template's PhSchoolQuote and PhPlanComparison only add students up and lay
// out the result. Keep this file free of Angular, DOM and storage access, so the WeChat mini program can bundle it.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, SchoolQuotePlan } from '../../../components/school-quote-plan';
import type { CiaLocalFeeRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { PhComparePricing, PhPlanComparison } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhExtraChoice, PhPageStudent } from '../school-page/ph-school-profile';
import {
  GITC_2027_PRICE_ARRIVAL,
  GITC_CEBU_CAMPUS_ROOM_IDS,
  GITC_EXTRA_ONE_TO_ONE_FEE,
  GITC_GUARANTEE_COURSE_IDS,
  GITC_GUARANTEE_WEEKS,
  GITC_RETURNING_RULE_ID,
  gitcSchoolCode,
  type GitcCampus,
  type GitcCourseContent,
  type GitcRoomContent,
} from './gitc-content-config';

/** Campus photo at the top of each campus's quote image. */
export const GITC_QUOTE_IMAGE_HERO: Readonly<Record<GitcCampus, string>> = {
  iloilo: '/assets/gitc-iloilo/campus/college-building.webp',
  cebu: '/assets/gitc-cebu/campus/campus-view.webp',
};

export const GITC_CAMPUS_NAMES: Readonly<Record<GitcCampus, { short: string; full: string; file: string }>> = {
  iloilo: { short: 'GITC伊洛伊洛', full: '菲律宾伊洛伊洛GITC College', file: 'GITC-Iloilo' },
  cebu: { short: 'GITC宿务', full: '菲律宾宿务GITC College宿务校区', file: 'GITC-Cebu' },
};

/** Everything GITC's quote reads; the page component is one. */
export interface GitcQuotePricing extends PhComparePricing {
  courseFees: CiaQuoteCourse[];
  roomFees: CiaQuoteRoom[];
  readonly gitcCampus: GitcCampus;
  /** The applied content document's courses and rooms, with both price lists. */
  readonly gitcCourses: readonly GitcCourseContent[];
  readonly gitcRooms: readonly GitcRoomContent[];
}

/** Courses a student usually weighs against each other, for the comparison's “同类课程” shortcut. */
export const GITC_COMPARE_COURSE_GROUPS = [
  { id: 'esl', label: '综合英语', courseIds: ['esl-basic', 'esl-regular', 'power-speaking'] },
  { id: 'exam', label: '托业与雅思', courseIds: ['pre-exam', 'ielts-guarantee', 'toeic-guarantee'] },
] as const;

const DAY = 86400000;
const round = (value: number): number => Math.round(value * 100) / 100;
const formatPhp = (value: number): string => `${Math.round(value).toLocaleString('en-US')} 比索`;
const isoDate = (time: number): string => new Date(time).toISOString().slice(0, 10);
const slashDate = (iso: string): string => iso.replace(/-/g, '/');

/** Whether a first arrival on this Sunday pays the price list from 15 February 2027. */
export const gitcUses2027Prices = (arrival: string): boolean => !!arrival && arrival >= GITC_2027_PRICE_ARRIVAL;

/** The third Monday of a month (UTC date at midnight). */
const thirdMonday = (year: number, month: number): number => {
  const first = Date.UTC(year, month, 1);
  const offset = (8 - new Date(first).getUTCDay()) % 7;
  return first + (offset + 14) * DAY;
};

/**
 * Sunday arrivals for the Iloilo score-guarantee intakes (classes start on the third Monday of each month), from the
 * month of `from`; the first `count` dates on or after it.
 */
export function gitcGuaranteeArrivals(from: string, count: number): string[] {
  const start = Date.parse(`${from}T00:00:00Z`);
  if (!Number.isFinite(start)) return [];
  const result: string[] = [];
  const date = new Date(start);
  for (let year = date.getUTCFullYear(), month = date.getUTCMonth(); result.length < count; month++) {
    const sunday = thirdMonday(year + Math.floor(month / 12), month % 12) - DAY;
    if (sunday >= start) result.push(isoDate(sunday));
  }
  return result;
}

/** Whether a Sunday is the eve of a third Monday. */
export const gitcIsGuaranteeArrival = (sunday: string): boolean => {
  const time = Date.parse(`${sunday}T00:00:00Z`);
  if (!Number.isFinite(time)) return false;
  const date = new Date(time + DAY);
  return thirdMonday(date.getUTCFullYear(), date.getUTCMonth()) === time + DAY;
};

/**
 * A fee GITC's current table (2026-09-16) charges per 4 weeks, with 1–3 remaining weeks at 40%／75%／90% of a block;
 * the list from 15 February 2027 charges it by the week (a quarter of the 4-week amount).
 */
export function gitcPeriodFee(amount: number, weeks: number, uses2027: boolean): number {
  if (weeks <= 0) return 0;
  if (uses2027) return round(amount * weeks / 4);
  const remainderRatio = [0, 0.4, 0.75, 0.9][weeks % 4];
  return round(Math.floor(weeks / 4) * amount + amount * remainderRatio);
}

interface GitcExtraChoice<T> extends PhExtraChoice {
  readonly options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
}

const EXTRA_ONE_TO_ONE_OPTIONS = [
  { value: 0, label: '不加购' },
  { value: 1, label: `每天加1节（每4周${GITC_EXTRA_ONE_TO_ONE_FEE}美元）` },
  { value: 2, label: `每天加2节（每4周${GITC_EXTRA_ONE_TO_ONE_FEE * 2}美元）` },
] as const;

/** One GITC student: plan, conditions and every amount the template and quote image show. */
export class GitcPageStudent implements PhPageStudent {
  readonly visaOptions = SCHOOL_VISA_OPTIONS;
  readonly quotePlan: SchoolQuotePlan;
  visaType = 'tourist59';
  selectedAgeGroup: 'adult' | 'minor' = 'adult';
  returningStudent = false;
  /** Extra one-to-one classes a day, bought in 4-week blocks of 150 dollars each. */
  extraOneToOne = 0;
  readonly extraChoices: readonly PhExtraChoice[];

  constructor(private readonly pricing: GitcQuotePricing) {
    const student = this;
    this.quotePlan = new SchoolQuotePlan(
      'esl-regular', pricing.gitcCampus === 'iloilo' ? 'os-single-b' : 'campus-regular', nextQuoteSunday(), [],
      kind => kind === 'course'
        ? pricing.courseFees.map(option => ({ id: option.id, name: option.name, details: option.schedule }))
        : pricing.roomFees.map(option => ({ id: option.id, name: option.name, details: option.note })),
      (kind, row) => {
        const fourWeeks = kind === 'course' ? student.courseFourWeekPrice(row.optionId) : student.roomFourWeekPrice(row.optionId);
        return fourWeeks * row.weeks / 4;
      },
    );
    const extra: GitcExtraChoice<number> = {
      label: '加购一对一课',
      options: EXTRA_ONE_TO_ONE_OPTIONS,
      inComparison: false,
      visible: true,
      get note() { return student.extraOneToOne ? '每节45分钟，按所读课程周数计费；老师和时段由学校安排。' : ''; },
      get value() { return student.extraOneToOne; },
      set value(selected: number) { student.extraOneToOne = selected; },
    };
    this.extraChoices = [extra];
  }

  // ---- prices -----------------------------------------------------------------------------------

  /** The whole stay pays one price list, chosen by its first arrival. */
  get uses2027Prices(): boolean { return gitcUses2027Prices(this.quotePlan.startDate); }

  courseFourWeekPrice(courseId: string): number {
    const course = this.pricing.gitcCourses.find(item => item.id === courseId);
    const listed = this.pricing.courseFees.find(item => item.id === courseId);
    const price2027 = listed?.tuition2027 ?? course?.tuition2027 ?? 0;
    return this.uses2027Prices ? price2027 : course?.tuitionBefore2027 ?? price2027;
  }

  roomFourWeekPrice(roomId: string): number {
    const room = this.pricing.gitcRooms.find(item => item.id === roomId);
    const listed = this.pricing.roomFees.find(item => item.id === roomId);
    const price2027 = listed?.fee ?? room?.fee ?? 0;
    return this.uses2027Prices ? price2027 : room?.feeBefore2027 ?? price2027;
  }

  // ---- checks ----------------------------------------------------------------------------------

  minimumWeeks(courseId: string): number {
    return this.pricing.courseFees.find(item => item.id === courseId)?.minimumWeeks ?? 0;
  }

  private courseWeeksOf(courseId: string): number {
    return this.quotePlan.courses.filter(row => row.optionId === courseId).reduce((sum, row) => sum + row.weeks, 0);
  }

  get courseLengthError(): string {
    for (const course of this.pricing.courseFees) {
      const weeks = this.courseWeeksOf(course.id);
      if (!weeks) continue;
      if (GITC_GUARANTEE_COURSE_IDS.includes(course.id) && !GITC_GUARANTEE_WEEKS.includes(weeks)) {
        return `${course.name}须读12、16、20或24周，请调整课程周数。`;
      }
      const minimum = course.minimumWeeks ?? 0;
      if (minimum && weeks < minimum) return `${course.name}须至少就读${minimum}周，请把课程周数改为${minimum}周或以上。`;
    }
    return '';
  }

  /** Iloilo's score-guarantee program (from the 15 February 2027 intake) starts on the third Monday of each month. */
  private get intakeError(): string {
    if (this.pricing.gitcCampus !== 'iloilo') return '';
    const first = this.quotePlan.courses
      .filter(row => GITC_GUARANTEE_COURSE_IDS.includes(row.optionId))
      .map(row => row.startDate)
      .sort()[0];
    if (!first || first < GITC_2027_PRICE_ARRIVAL || gitcIsGuaranteeArrival(first)) return '';
    const options = gitcGuaranteeArrivals(first, 3).map(slashDate).join('、');
    return `伊洛伊洛保分班每月第三个周一开课，请把保分班的开始日期改为开课前的周日（如${options}）。`;
  }

  get quoteError(): string {
    if (!this.visaOptions.some(option => option.value === this.visaType)) return '请选择有效的签证类型。';
    return this.quotePlan.error || this.courseLengthError || this.intakeError;
  }

  // ---- school payment ---------------------------------------------------------------------------

  get registration(): number {
    const returningWaiver = this.returningStudent
      && this.pricing.promotions.some(rule => rule.id === GITC_RETURNING_RULE_ID && rule.enabled);
    return returningWaiver ? 0 : this.pricing.registrationFee;
  }

  get tuition(): number { return this.quotePlan.total('course'); }
  get accommodation(): number { return this.quotePlan.total('room'); }
  readonly peakWeeks = 0;
  readonly seasonalSurcharge = 0;
  readonly promotionDiscountTotal = 0;
  readonly discountNames = '';

  /** Extra one-to-one classes: 150 dollars per class a day for every 4 course weeks. */
  get extraOneToOneFee(): number {
    return round(this.extraOneToOne * GITC_EXTRA_ONE_TO_ONE_FEE * this.quotePlan.courseWeeks / 4);
  }

  get quoteUsd(): number {
    return Math.max(0, round(this.registration + this.tuition + this.accommodation + this.extraOneToOneFee));
  }

  get paymentLines(): SchoolPaymentLine[] {
    return this.extraOneToOne ? [{
      icon: '加',
      label: '加购一对一课',
      value: this.extraOneToOneFee,
      note: `每天加${this.extraOneToOne}节，共${this.quotePlan.courseWeeks}周，每节每4周${GITC_EXTRA_ONE_TO_ONE_FEE}美元`,
    }] : [];
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }
  get minorNote(): string {
    return '未满18岁的学生报名前，请先由顾问向学校确认监护和住宿安排；学校另有青少年营和亲子课程。';
  }

  // ---- local fees -------------------------------------------------------------------------------

  private get longTermVisa(): boolean { return !['tourist30', 'tourist59'].includes(this.visaType); }

  /** One extension per started 4 weeks past the entry visa: 30-day visa from week 5, 59-day visa from week 9. */
  get visaExtensionCount(): number {
    if (this.longTermVisa) return 0;
    const coveredWeeks = this.visaType === 'tourist30' ? 4 : 8;
    return Math.max(0, Math.ceil((this.quotePlan.stayWeeks - coveredWeeks) / 4));
  }

  private feeRule(id: string): CiaLocalFeeRule | undefined {
    return this.pricing.localFeeRules.find(item => item.id === id && item.enabled);
  }

  private visaExtensionAmounts(rule: CiaLocalFeeRule): number[] {
    const sequence = (this.visaType === 'tourist59' ? rule.tourist59Rates ?? rule.rates : rule.rates) ?? [rule.amount];
    return Array.from({ length: this.visaExtensionCount }, (_, index) => sequence[index] ?? sequence.at(-1) ?? rule.amount);
  }

  /** Weeks in Cebu's on-campus rooms, the only rooms with a fixed water and electricity fee. */
  private get campusRoomWeeks(): number {
    return this.quotePlan.rooms
      .filter(row => GITC_CEBU_CAMPUS_ROOM_IDS.includes(row.optionId))
      .reduce((sum, row) => sum + row.weeks, 0);
  }

  get localFees(): SchoolLocalFee[] {
    const plan = this.quotePlan;
    const uses2027 = this.uses2027Prices;
    const extensions = this.visaExtensionCount;
    const longTerm = this.longTermVisa;
    const visaLabel = this.visaLabel;
    const longTermNote = `${visaLabel}相关费用暂按0估算，是否免收请由顾问向学校确认，以学校最新政策为准。`;
    const rows: SchoolLocalFee[] = [];
    const add = (id: string, quantity: number, total: number, unitLabel: string, note?: string, waived = false) => {
      const rule = this.feeRule(id);
      if (!rule) return;
      rows.push({ item: rule.name, unitLabel, quantity, total, note: note ?? rule.note, ...(waived ? { waived } : {}) });
    };
    const once = (id: string, quantity: number, waived = false) => {
      const rule = this.feeRule(id);
      if (rule) add(id, quantity, rule.amount * quantity, `${formatPhp(rule.amount)}／次`, waived ? longTermNote : undefined, waived);
    };
    // Weekly-billed fees: GITC's table from 15 February 2027 charges them by the week; the current table by 4-week
    // blocks with 40%／75%／90% for remaining weeks.
    const periodic = (id: string, weeks: number) => {
      const rule = this.feeRule(id);
      if (!rule || weeks <= 0) return;
      const total = gitcPeriodFee(rule.amount, weeks, uses2027);
      const unit = uses2027 ? `${formatPhp(rule.amount / 4)}／周` : `${formatPhp(rule.amount)}／4周`;
      const quantity = uses2027 ? weeks : round(weeks / 4);
      const note = uses2027 ? rule.note : `${rule.note}不满4周的部分按学校现行表的40%／75%／90%计。`;
      add(id, quantity, total, unit, note);
    };

    once('pickup', 1);
    periodic('facility', plan.stayWeeks);
    if (this.pricing.gitcCampus === 'cebu') periodic('campus-utilities', this.campusRoomWeeks);
    once('ssp', longTerm ? 0 : 1, longTerm);
    once('ssp-i-card', longTerm ? 0 : 1, longTerm);
    // ACR I-Card comes with the first extension (every Philippine school, user rule 2026-11-24).
    once('acr-i-card', extensions > 0 ? 1 : 0, longTerm);
    const visaRule = this.feeRule('visa-extension');
    if (visaRule) {
      const amounts = this.visaExtensionAmounts(visaRule);
      const sequence = (this.visaType === 'tourist59' ? visaRule.tourist59Rates ?? visaRule.rates : visaRule.rates) ?? [visaRule.amount];
      const note = longTerm ? longTermNote
        : `${extensions ? `按${visaLabel}预估，本次${extensions}次` : `按${visaLabel}预估，本次无需续签`}；${visaRule.note}`;
      add('visa-extension', extensions, amounts.reduce((sum, amount) => sum + amount, 0),
        `${formatPhp(sequence[0] ?? visaRule.amount)}起／次`, note, longTerm);
    }
    once('student-id', 1);
    return rows;
  }
}

const quoteOptions = (campus: GitcCampus) => GITC_CAMPUS_NAMES[campus];

export class GitcQuote extends PhSchoolQuote<GitcPageStudent> {
  constructor(pricing: GitcQuotePricing) {
    const names = quoteOptions(pricing.gitcCampus);
    super(pricing, {
      createStudent: () => new GitcPageStudent(pricing),
      headingPrefix: names.short,
      image: {
        schoolCode: gitcSchoolCode(pricing.gitcCampus),
        schoolName: names.full,
        filePrefix: names.file,
        heroSrc: GITC_QUOTE_IMAGE_HERO[pricing.gitcCampus],
      },
      priceMultiplier: weeks => weeks / 4,
      expandTotalNote: true,
      layoutVersion: 2,
    });
  }
}

export class GitcPlanComparison extends PhPlanComparison<GitcPageStudent> {
  constructor(pricing: GitcQuotePricing, conditions: () => GitcPageStudent) {
    super(pricing, conditions, {
      createStudent: () => new GitcPageStudent(pricing),
      copyConditions: (from, to) => {
        to.visaType = from.visaType;
        to.selectedAgeGroup = from.selectedAgeGroup;
        to.returningStudent = from.returningStudent;
      },
      heading: `${quoteOptions(pricing.gitcCampus).short} 方案对比报价`,
      courseGroups: GITC_COMPARE_COURSE_GROUPS,
      peakRate: () => 0,
      layoutVersion: 2,
    });
  }
}

// WE Academy Iloilo on the shared Philippine school quote and plan comparison. WE's own prices, its 1–3 week ratios,
// the IELTS official tests and the local fees are calculated here per student; the template's PhSchoolQuote and
// PhPlanComparison only add students up and lay out the result. Keep this file free of Angular, DOM and storage access,
// so the WeChat mini program can bundle it later.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, SchoolQuotePlan } from '../../../components/school-quote-plan';
import type { CiaLocalFeeRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { PhComparePricing, PhPlanComparison } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhPageStudent } from '../school-page/ph-school-profile';
import {
  WE_ILOILO_GUARDIAN_ID,
  WE_ILOILO_GUARDIAN_ROOM_IDS,
  WE_ILOILO_IELTS_ID,
  WE_ILOILO_IELTS_TEST_WEEKS,
  WE_ILOILO_RETURNING_RULE_ID,
} from './we-iloilo-content-config';

export const WE_ILOILO_QUOTE_IMAGE_HERO = '/assets/we-iloilo/campus-building-1.webp';

/** Rooms the calculator cannot price yet (the family room's occupancy and price basis await the school). */
export const WE_ILOILO_UNQUOTED_ROOM_IDS: readonly string[] = ['family'];

/** Everything WE Iloilo's quote reads; the page component is one. */
export interface WeIloiloQuotePricing extends PhComparePricing {
  courseFees: CiaQuoteCourse[];
  roomFees: CiaQuoteRoom[];
  shortTermPriceRatios: Record<string, number>;
}

/** Courses a student usually weighs against each other, for the comparison's “同类课程” shortcut. */
export const WE_ILOILO_COMPARE_COURSE_GROUPS = [
  { id: 'esl', label: '综合英语', courseIds: ['esl-a', 'esl-b', 'esl-c', 'esl-d'] },
  { id: 'exam', label: '考试与商务', courseIds: ['toeic', 'ielts', 'business'] },
  { id: 'family', label: '青少年与家长', courseIds: ['junior', 'guardian'] },
] as const;

/** Price ratio of a row of this many weeks: 1–3 weeks from the school's ratios, longer ones proportional. */
export const weIloiloPriceMultiplier = (weeks: number, ratios: Record<string, number>): number =>
  ratios[String(weeks)] ?? weeks / 4;

/** Official IELTS tests included: one for every 8 IELTS weeks (price list and brochure). */
export const weIloiloIeltsTests = (ieltsWeeks: number): number => Math.floor(ieltsWeeks / WE_ILOILO_IELTS_TEST_WEEKS);

const round = (value: number): number => Math.round(value * 100) / 100;
const formatPhp = (value: number): string => `${Math.round(value).toLocaleString('en-US')} 比索`;

/** One WE Iloilo student: plan, conditions and every amount the template and quote image show. */
export class WeIloiloPageStudent implements PhPageStudent {
  readonly visaOptions = SCHOOL_VISA_OPTIONS;
  readonly quotePlan: SchoolQuotePlan;
  visaType = 'tourist30';
  selectedAgeGroup: 'adult' | 'minor' = 'adult';
  returningStudent = false;

  constructor(private readonly pricing: WeIloiloQuotePricing) {
    this.quotePlan = new SchoolQuotePlan(
      'esl-a', 'triple', nextQuoteSunday(), [1, 2, 3],
      kind => kind === 'course'
        ? pricing.courseFees.map(option => ({ id: option.id, name: option.name, details: option.schedule }))
        : pricing.roomFees.map(option => ({ id: option.id, name: option.name, details: option.note })),
      (kind, row) => {
        const base = kind === 'course'
          ? pricing.courseFees.find(item => item.id === row.optionId)?.tuition2027
          : pricing.roomFees.find(item => item.id === row.optionId)?.fee;
        return (base ?? 0) * weIloiloPriceMultiplier(row.weeks, pricing.shortTermPriceRatios);
      },
    );
  }

  // ---- checks ----------------------------------------------------------------------------------

  private courseName(id: string): string {
    return this.pricing.courseFees.find(item => item.id === id)?.name ?? '';
  }

  minimumWeeks(courseId: string): number {
    return this.pricing.courseFees.find(item => item.id === courseId)?.minimumWeeks ?? 0;
  }

  get courseLengthError(): string {
    for (const course of this.pricing.courseFees) {
      const minimum = course.minimumWeeks ?? 0;
      const weeks = this.quotePlan.courses.filter(row => row.optionId === course.id).reduce((sum, row) => sum + row.weeks, 0);
      if (minimum && weeks && weeks < minimum) return `${course.name}须至少就读${minimum}周，请把课程周数改为${minimum}周或以上。`;
    }
    return '';
  }

  private get roomError(): string {
    const family = this.quotePlan.rooms.find(row => WE_ILOILO_UNQUOTED_ROOM_IDS.includes(row.optionId));
    if (family) return '家庭房的入住人数和计价方式待学校确认，暂不能在线报价，请联系顾问。';
    const guardian = this.quotePlan.courses.some(row => row.optionId === WE_ILOILO_GUARDIAN_ID);
    if (guardian && this.quotePlan.rooms.some(row => !WE_ILOILO_GUARDIAN_ROOM_IDS.includes(row.optionId))) {
      return `${this.courseName(WE_ILOILO_GUARDIAN_ID)}只能搭配双人间或三人间，请调整房型。`;
    }
    return '';
  }

  get quoteError(): string {
    if (!this.visaOptions.some(option => option.value === this.visaType)) return '请选择有效的签证类型。';
    return this.quotePlan.error || this.courseLengthError || this.roomError;
  }

  // ---- school payment ---------------------------------------------------------------------------

  get registration(): number {
    const returningWaiver = this.returningStudent
      && this.pricing.promotions.some(rule => rule.id === WE_ILOILO_RETURNING_RULE_ID && rule.enabled);
    return returningWaiver ? 0 : this.pricing.registrationFee;
  }

  get tuition(): number { return this.quotePlan.total('course'); }
  get accommodation(): number { return this.quotePlan.total('room'); }
  readonly peakWeeks = 0;
  readonly seasonalSurcharge = 0;
  readonly promotionDiscountTotal = 0;
  readonly discountNames = '';

  get quoteUsd(): number {
    return Math.max(0, round(this.registration + this.tuition + this.accommodation));
  }

  readonly paymentLines: SchoolPaymentLine[] = [];

  private get ieltsWeeks(): number {
    return this.quotePlan.courses.filter(row => row.optionId === WE_ILOILO_IELTS_ID).reduce((sum, row) => sum + row.weeks, 0);
  }

  /** The official IELTS tests the IELTS weeks include. */
  get extraPaymentNote(): string | undefined {
    const tests = weIloiloIeltsTests(this.ieltsWeeks);
    return tests ? `雅思课程${this.ieltsWeeks}周，学费含${tests}次官方雅思考试，考试日期按考场安排。` : undefined;
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }
  get minorNote(): string {
    return '未成年学生的监护和入学安排由顾问向学校确认；家长陪读可报陪读家长课程（只能搭配双人间或三人间）。';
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

  /** Extension amounts in order; a 59-day entry starts one step later in the school's sequence. */
  private visaExtensionAmounts(rule: CiaLocalFeeRule): number[] {
    const sequence = (this.visaType === 'tourist59' ? rule.tourist59Rates ?? rule.rates : rule.rates) ?? [rule.amount];
    return Array.from({ length: this.visaExtensionCount }, (_, index) => sequence[index] ?? sequence.at(-1) ?? rule.amount);
  }

  get localFees(): SchoolLocalFee[] {
    const plan = this.quotePlan;
    const periods = Math.ceil(plan.roomWeeks / 4);
    const extensions = this.visaExtensionCount;
    const longTerm = this.longTermVisa;
    const visaLabel = this.visaLabel;
    const longTermNote = `${visaLabel}相关费用暂按0估算，是否免收请由顾问向学校确认，以学校最新政策为准。`;
    const create = (id: string, quantity: number, note?: string, total?: number, unitLabel?: string, waived = false): SchoolLocalFee[] => {
      const rule = this.feeRule(id);
      if (!rule) return [];
      const unit = unitLabel ?? (rule.periodWeeks ? `${formatPhp(rule.amount)}／${rule.periodWeeks}周` : `${formatPhp(rule.amount)}／次`);
      return [{ item: rule.name, unitLabel: unit, quantity, total: total ?? rule.amount * quantity, note: note ?? rule.note, ...(waived ? { waived } : {}) }];
    };
    const visaRule = this.feeRule('visa-extension');
    const visaAmounts = visaRule ? this.visaExtensionAmounts(visaRule) : [];
    const visaTotal = visaAmounts.reduce((sum, amount) => sum + amount, 0);
    const visaUnit = visaRule
      ? `${formatPhp((this.visaType === 'tourist59' ? visaRule.tourist59Rates ?? visaRule.rates : visaRule.rates)?.[0] ?? visaRule.amount)}起／次`
      : '';
    const visaNote = longTerm ? longTermNote
      : `${extensions ? `按${visaLabel}预估，本次${extensions}次` : `按${visaLabel}预估，本次无需续签`}；${visaRule?.note ?? ''}`;
    return [
      ...create('ssp', longTerm ? 0 : 1, longTerm ? longTermNote : undefined, undefined, undefined, longTerm),
      ...create('e-card', longTerm ? 0 : 1, longTerm ? longTermNote : undefined, undefined, undefined, longTerm),
      ...create('visa-extension', extensions, visaNote, visaTotal, visaUnit, longTerm),
      ...create('maintenance', periods),
      ...create('electricity', periods),
      ...create('water', periods),
    ];
  }
}

export class WeIloiloQuote extends PhSchoolQuote<WeIloiloPageStudent> {
  constructor(pricing: WeIloiloQuotePricing) {
    super(pricing, {
      createStudent: () => new WeIloiloPageStudent(pricing),
      headingPrefix: 'WE伊洛伊洛',
      image: {
        schoolCode: 'WE-ILOILO', schoolName: '菲律宾伊洛伊洛WE Academy', filePrefix: 'WE-Iloilo', heroSrc: WE_ILOILO_QUOTE_IMAGE_HERO,
      },
      priceMultiplier: weeks => weIloiloPriceMultiplier(weeks, pricing.shortTermPriceRatios),
      expandTotalNote: true,
      layoutVersion: 2,
    });
  }
}

export class WeIloiloPlanComparison extends PhPlanComparison<WeIloiloPageStudent> {
  constructor(pricing: WeIloiloQuotePricing, conditions: () => WeIloiloPageStudent) {
    super(pricing, conditions, {
      createStudent: () => new WeIloiloPageStudent(pricing),
      copyConditions: (from, to) => {
        to.visaType = from.visaType;
        to.selectedAgeGroup = from.selectedAgeGroup;
        to.returningStudent = from.returningStudent;
      },
      heading: 'WE伊洛伊洛 方案对比报价',
      courseGroups: WE_ILOILO_COMPARE_COURSE_GROUPS,
      peakRate: () => 0,
      layoutVersion: 2,
    });
  }
}

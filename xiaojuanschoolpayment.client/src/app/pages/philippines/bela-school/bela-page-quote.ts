// BELA E4U Academy on the shared Philippine school quote and plan comparison. BELA's prices, family rules, visa table
// and per-room electricity and utility fees are calculated here per student; the template's PhSchoolQuote and
// PhPlanComparison only add students up and lay out the result. Keep this file free of Angular, DOM and storage
// access, so the WeChat mini program can bundle it later.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, QuotePlanRow, SchoolQuotePlan } from '../../../components/school-quote-plan';
import type { CiaLocalFeeRule, CiaPromotionRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { PhComparePricing, PhPlanComparison } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhPageStudent } from '../school-page/ph-school-profile';
import {
  BELA_JUNIOR_COURSE_IDS,
  BELA_NO_CLASS_COURSE_ID,
  BELA_OFF_SEASON_RULE_ID,
  BELA_OFF_SEASON_UNTIL,
  BELA_PEAK_SEASONS,
  BELA_RETURNING_RULE_ID,
  BELA_ROOM_OCCUPANCY,
} from './bela-content-config';

export const BELA_QUOTE_IMAGE_HERO = '/assets/bela/campus/pool-view.jpg';
export const BELA_SCHOOL_NAME = '菲律宾克拉克BELA语言学校';

/** Everything BELA's quote reads; the page component is one. */
export interface BelaQuotePricing extends PhComparePricing {
  courseFees: CiaQuoteCourse[];
  roomFees: CiaQuoteRoom[];
  shortTermPriceRatios: Record<string, number>;
}

/** Courses a student usually weighs against each other, for the comparison's “同类课程” shortcut. */
export const BELA_COMPARE_COURSE_GROUPS = [
  { id: 'esl', label: '一般英语', courseIds: ['esl-flexible', 'esl-standard', 'esl-intensive', 'esl-sparta', 'business'] },
  { id: 'exam', label: '考试课程', courseIds: ['ielts', 'toefl-ibt', 'toeic-a', 'toeic-b', 'pte'] },
  { id: 'junior', label: '青少年课程', courseIds: [...BELA_JUNIOR_COURSE_IDS] },
] as const;

/** Price ratio of a row: 1–3 weeks at 35/60/80% of four weeks (rooms as an estimate), four weeks and longer proportional. */
export const belaPriceMultiplier = (weeks: number, ratios: Record<string, number>): number =>
  ratios[String(weeks)] ?? weeks / 4;

const formatPhp = (value: number): string => `${Math.round(value).toLocaleString('en-US')} 比索`;
const occupancy = (row: QuotePlanRow): number => BELA_ROOM_OCCUPANCY[row.optionId] ?? 0;
const DAY = 86400000;
const parseDay = (value: string): number => Date.parse(`${value}T00:00:00Z`);
/** A study week (Sunday start) is off-season when it touches no peak range and starts before BELA_OFF_SEASON_UNTIL. */
export const belaOffSeasonWeek = (start: number): boolean =>
  start < parseDay(BELA_OFF_SEASON_UNTIL)
  && !BELA_PEAK_SEASONS.some(range => start <= parseDay(range.end) && start + 6 * DAY >= parseDay(range.start));

/** One BELA student: plan, conditions and every amount the template and quote image show. */
export class BelaPageStudent implements PhPageStudent {
  readonly visaOptions = SCHOOL_VISA_OPTIONS;
  readonly quotePlan: SchoolQuotePlan;
  visaType = 'tourist59';
  selectedAgeGroup: 'adult' | 'minor' = 'adult';
  returningStudent = false;

  constructor(private readonly pricing: BelaQuotePricing) {
    this.quotePlan = new SchoolQuotePlan(
      // 1–3 weeks: the school's tuition ratios, used for rooms too as an estimate (user decision 2026-11-30).
      'esl-standard', 'room-2', nextQuoteSunday(), [1, 2, 3],
      kind => kind === 'course'
        ? pricing.courseFees.map(option => ({ id: option.id, name: option.name, details: option.schedule }))
        : pricing.roomFees.map(option => ({ id: option.id, name: option.name, details: option.note })),
      (kind, row) => {
        const base = kind === 'course'
          ? pricing.courseFees.find(item => item.id === row.optionId)?.tuition2027
          : pricing.roomFees.find(item => item.id === row.optionId)?.fee;
        return (base ?? 0) * belaPriceMultiplier(row.weeks, pricing.shortTermPriceRatios);
      },
    );
  }

  // ---- plan facts -------------------------------------------------------------------------------

  /** A parent who only accompanies a child: no tuition and no SSP. */
  get noClass(): boolean { return this.quotePlan.courses.every(row => row.optionId === BELA_NO_CLASS_COURSE_ID); }

  // ---- checks ----------------------------------------------------------------------------------

  minimumWeeks(_courseId: string): number { return 0; }

  get courseRoomError(): string {
    const courses = this.quotePlan.courses.map(row => row.optionId);
    const single = this.quotePlan.rooms.some(row => occupancy(row) === 1);
    const childCourse = courses.some(id => BELA_JUNIOR_COURSE_IDS.includes(id));
    if (childCourse && this.selectedAgeGroup === 'adult') return '青少年和国际学校课程只收未成年学生，请在学生情况里改选未满18岁。';
    if (courses.includes(BELA_NO_CLASS_COURSE_ID) && this.selectedAgeGroup === 'minor') return '只陪读不上课须由成年家长报名，请调整学生情况或课程。';
    if ((childCourse || courses.includes(BELA_NO_CLASS_COURSE_ID)) && single) {
      return '亲子研修的家长和孩子同住，请选双人间、三人间或四人间（学校的家庭房型）。';
    }
    return '';
  }

  /** Shown right under the plan: a course and room combination BELA does not accept. */
  get courseLengthError(): string { return this.courseRoomError; }

  get quoteError(): string {
    if (!this.visaOptions.some(option => option.value === this.visaType)) return '请选择有效的签证类型。';
    return this.quotePlan.error || this.courseLengthError;
  }

  // ---- school payment ---------------------------------------------------------------------------

  private enabledRule(id: string): CiaPromotionRule | undefined {
    return this.pricing.promotions.find(rule => rule.id === id && rule.enabled);
  }

  get registration(): number {
    return this.returningStudent && !!this.enabledRule(BELA_RETURNING_RULE_ID) ? 0 : this.pricing.registrationFee;
  }

  get tuition(): number { return this.quotePlan.total('course'); }
  get accommodation(): number { return this.quotePlan.total('room'); }
  readonly peakWeeks = 0;
  readonly seasonalSurcharge = 0;

  /**
   * The off-season room offer: each off-season room week takes the room's four-week discount at the plan's price ratio
   * (a quarter per week from four weeks, the 35/60/80% short-stay ratio below four), as the room price itself does.
   * A parent without classes gets none (school: 若家長未報名，折扣僅適用於其子女).
   */
  get offSeason(): { amount: number; weeks: number } {
    const rule = this.enabledRule(BELA_OFF_SEASON_RULE_ID);
    if (!rule || this.noClass) return { amount: 0, weeks: 0 };
    const plan = this.quotePlan;
    const courseWeeks = plan.courseWeeks;
    const tier = courseWeeks >= 4 ? 4 : courseWeeks;
    if (!Number.isInteger(tier) || tier < 1) return { amount: 0, weeks: 0 };
    const perWeek = belaPriceMultiplier(tier, this.pricing.shortTermPriceRatios) / tier;
    let amount = 0, weeks = 0;
    for (const row of plan.rooms) {
      const perFour = rule.discountTiers?.[row.optionId] ?? 0;
      const offWeeks = plan.weekStarts([row]).filter(belaOffSeasonWeek).length;
      if (!perFour || !offWeeks) continue;
      amount += perFour * perWeek * offWeeks;
      weeks += offWeeks;
    }
    return { amount: Math.round(amount * 100) / 100, weeks };
  }

  get promotionDiscountTotal(): number { return this.offSeason.amount; }
  get discountNames(): string { return this.offSeason.amount > 0 ? this.enabledRule(BELA_OFF_SEASON_RULE_ID)?.name ?? '' : ''; }

  get paymentLines(): SchoolPaymentLine[] {
    const rule = this.enabledRule(BELA_OFF_SEASON_RULE_ID);
    const { amount, weeks } = this.offSeason;
    return rule && amount > 0
      ? [{ icon: '惠', label: rule.name, value: -amount, note: `${rule.description}；本次淡季住宿${weeks}周`, promotionKey: rule.id }]
      : [];
  }

  get quoteUsd(): number {
    return Math.max(0, Math.round((this.registration + this.tuition + this.accommodation - this.promotionDiscountTotal) * 100) / 100);
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }
  get minorNote(): string {
    return '孩子须和家长一起来（亲子研修），可读青少年英语、青少年托福、国际学校或考试课程；没有家长陪同的孩子请咨询学校的青少年营。未满18岁用泳池须有家长在场，健身房15岁以上才能用。';
  }

  // ---- local fees -------------------------------------------------------------------------------

  private get longTermVisa(): boolean { return !['tourist30', 'tourist59'].includes(this.visaType); }

  get visaExtensionCount(): number {
    if (this.longTermVisa) return 0;
    const initialDays = this.visaType === 'tourist30' ? 30 : 59;
    return Math.max(0, Math.ceil((this.quotePlan.stayWeeks * 7 - initialDays) / 30));
  }

  private rule(id: string): CiaLocalFeeRule | undefined {
    return this.pricing.localFeeRules.find(item => item.id === id && item.enabled);
  }

  /**
   * Extension amounts in order; a 59-day entry starts one step later in the school's 30-day table. Beyond the table
   * (over 20 weeks) the last step is repeated as an estimate (user decision 2026-11-30).
   */
  private visaExtensionAmounts(rule: CiaLocalFeeRule): number[] {
    const sequence = (this.visaType === 'tourist59' ? rule.tourist59Rates ?? rule.rates : rule.rates) ?? [rule.amount];
    return Array.from({ length: this.visaExtensionCount }, (_, index) => sequence[index] ?? sequence.at(-1) ?? rule.amount);
  }

  /** Electricity or the utility fee: each room row's per-person four-week rate for its room size, by the week. */
  private roomFee(rule: CiaLocalFeeRule): { total: number; periods: number; sizes: number[] } {
    const period = rule.periodWeeks || 4;
    let total = 0, weeks = 0;
    const sizes = new Set<number>();
    for (const row of this.quotePlan.rooms) {
      const size = occupancy(row);
      if (!size) continue;
      const rate = rule.rates?.[size - 1] ?? rule.amount;
      total += rate * row.weeks / period;
      weeks += row.weeks;
      sizes.add(size);
    }
    return { total: Math.round(total), periods: Math.round(weeks / period * 100) / 100, sizes: [...sizes].sort() };
  }

  get localFees(): SchoolLocalFee[] {
    const longTerm = this.longTermVisa;
    const visaLabel = this.visaLabel;
    const extensions = this.visaExtensionCount;
    const longTermNote = `${visaLabel}相关费用暂按0估算，是否免收请由顾问向学校确认，以学校最新政策为准。`;
    const create = (id: string, quantity: number, note?: string, total?: number, unitLabel?: string): SchoolLocalFee[] => {
      const rule = this.rule(id);
      if (!rule) return [];
      const unit = unitLabel ?? `${formatPhp(rule.amount)}／次`;
      return [{ item: rule.name, unitLabel: unit, quantity, total: total ?? rule.amount * quantity, note: note ?? rule.note, ...(longTerm && note === longTermNote ? { waived: true } : {}) }];
    };
    const sspQuantity = longTerm || this.noClass ? 0 : 1;
    const sspNote = longTerm ? longTermNote : this.noClass ? '只陪读不上课，不用办SSP学习许可。' : undefined;
    const visaRule = this.rule('visa-extension');
    const visaTotal = visaRule ? this.visaExtensionAmounts(visaRule).reduce((sum, amount) => sum + amount, 0) : 0;
    const visaUnit = visaRule
      ? `${formatPhp((this.visaType === 'tourist59' ? visaRule.tourist59Rates ?? visaRule.rates : visaRule.rates)?.[0] ?? visaRule.amount)}起／次`
      : '';
    const visaNote = longTerm ? longTermNote
      : `${extensions ? `按${visaLabel}预估，本次${extensions}次` : `按${visaLabel}预估，本次无需续签`}；${visaRule?.note ?? ''}`;
    const perRoom = (id: string): SchoolLocalFee[] => {
      const rule = this.rule(id);
      if (!rule) return [];
      const { total, periods, sizes } = this.roomFee(rule);
      const unit = sizes.length === 1 ? `${formatPhp(rule.rates?.[sizes[0] - 1] ?? rule.amount)}／4周` : '按房型／4周';
      return [{ item: rule.name, unitLabel: unit, quantity: periods, total, note: rule.note }];
    };
    return [
      ...create('ssp', sspQuantity, sspNote),
      ...create('e-card', longTerm ? 0 : 1, longTerm ? longTermNote : undefined),
      ...create('acr-i-card', !longTerm && extensions > 0 ? 1 : 0, longTerm ? longTermNote : undefined),
      ...create('visa-extension', extensions, visaNote, visaTotal, visaUnit),
      ...create('student-id', 1),
      ...perRoom('electricity'),
      ...perRoom('utility'),
    ];
  }
}

export class BelaQuote extends PhSchoolQuote<BelaPageStudent> {
  constructor(pricing: BelaQuotePricing) {
    super(pricing, {
      createStudent: () => new BelaPageStudent(pricing),
      headingPrefix: 'BELA',
      image: { schoolCode: 'BELA', schoolName: BELA_SCHOOL_NAME, filePrefix: 'BELA', heroSrc: BELA_QUOTE_IMAGE_HERO },
      priceMultiplier: weeks => belaPriceMultiplier(weeks, pricing.shortTermPriceRatios),
      expandTotalNote: true,
      layoutVersion: 2,
    });
  }
}

export class BelaPlanComparison extends PhPlanComparison<BelaPageStudent> {
  constructor(pricing: BelaQuotePricing, conditions: () => BelaPageStudent) {
    super(pricing, conditions, {
      createStudent: () => new BelaPageStudent(pricing),
      copyConditions: (from, to) => {
        to.visaType = from.visaType;
        to.selectedAgeGroup = from.selectedAgeGroup;
        to.returningStudent = from.returningStudent;
      },
      heading: 'BELA 方案对比报价',
      courseGroups: BELA_COMPARE_COURSE_GROUPS,
      peakRate: () => 0,
      layoutVersion: 2,
    });
  }
}

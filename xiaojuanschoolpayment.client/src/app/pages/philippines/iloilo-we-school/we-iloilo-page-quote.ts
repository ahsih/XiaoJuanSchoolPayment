// WE Academy Iloilo on the shared Philippine school quote and plan comparison. WE's own prices, its 1–3 week ratios,
// the IELTS official tests and the local fees are calculated here per student; the template's PhSchoolQuote and
// PhPlanComparison only add students up and lay out the result. Keep this file free of Angular, DOM and storage access,
// so the WeChat mini program can bundle it later.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, QuotePlanRow, SchoolQuotePlan } from '../../../components/school-quote-plan';
import type { CiaLocalFeeRule, CiaPromotionRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { PhComparePricing, PhPlanComparison } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhPageStudent } from '../school-page/ph-school-profile';
import {
  WE_ILOILO_GUARDIAN_ID,
  WE_ILOILO_GUARDIAN_ROOM_IDS,
  WE_ILOILO_IELTS_ID,
  WE_ILOILO_IELTS_TEST_WEEKS,
  WE_ILOILO_NO_DORM_ID,
  WE_ILOILO_NO_DORM_SURCHARGE_RATE,
  WE_ILOILO_RETURNING_RULE_ID,
  WE_ILOILO_SEASON_RULE_KIND,
  WE_ILOILO_SIDA_RULE_ID,
} from './we-iloilo-content-config';

export const WE_ILOILO_QUOTE_IMAGE_HERO = '/assets/we-iloilo/campus-building-1.webp';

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
const DAY = 86400000;

/**
 * The school's seasonal offer of each study week (user 2026-12-02: by study week, not by arrival): a course week counts
 * from its Monday, the first class day after the Sunday arrival. Only the rule's courses count, and only when the
 * student's course weeks reach its minimum. Returns each rule used with its number of weeks.
 */
export const weIloiloSeasonWeeks = (
  rows: readonly QuotePlanRow[], rules: readonly CiaPromotionRule[], courseWeeks: number,
): { rule: CiaPromotionRule; weeks: number }[] => {
  const seasons = rules.filter(rule => rule.enabled && rule.ruleKind === WE_ILOILO_SEASON_RULE_KIND && courseWeeks >= rule.minimumCourseWeeks);
  const counts = new Map<string, number>();
  for (const row of rows) {
    const sunday = Date.parse(`${row.startDate}T00:00:00Z`);
    if (!Number.isFinite(sunday)) continue;
    for (let week = 0; week < row.weeks; week++) {
      const monday = new Date(sunday + (week * 7 + 1) * DAY).toISOString().slice(0, 10);
      const rule = seasons.find(item => (item.eligibleCourseIds ?? []).includes(row.optionId)
        && (!item.coverageStart || monday >= item.coverageStart) && (!item.coverageEnd || monday <= item.coverageEnd));
      if (rule) counts.set(rule.id, (counts.get(rule.id) ?? 0) + 1);
    }
  }
  return seasons.filter(rule => counts.has(rule.id)).map(rule => ({ rule, weeks: counts.get(rule.id)! }));
};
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

  /** Weeks booked as 不住宿舍 (course only). */
  private get noDormWeeks(): number {
    return this.quotePlan.rooms.filter(row => row.optionId === WE_ILOILO_NO_DORM_ID).reduce((sum, row) => sum + row.weeks, 0);
  }

  /** Weeks in a school room. */
  private get dormWeeks(): number {
    return this.quotePlan.roomWeeks - this.noDormWeeks;
  }

  private get roomError(): string {
    if (this.noDormWeeks > 0 && this.dormWeeks > 0) {
      return '同一份报价不能同时有住宿舍和不住宿舍的周数，请分开报价或咨询顾问。';
    }
    const guardian = this.quotePlan.courses.some(row => row.optionId === WE_ILOILO_GUARDIAN_ID);
    if (guardian && this.quotePlan.rooms.some(row => !WE_ILOILO_GUARDIAN_ROOM_IDS.includes(row.optionId))) {
      return `${this.courseName(WE_ILOILO_GUARDIAN_ID)}只能搭配双人间、三人间或家庭房，请调整房型。`;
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

  // ---- offers -----------------------------------------------------------------------------------

  private rule(id: string): CiaPromotionRule | undefined {
    return this.pricing.promotions.find(item => item.id === id && item.enabled);
  }

  /** The school's seasonal offers this stay's study weeks fall in. */
  get seasonOffers(): { rule: CiaPromotionRule; weeks: number }[] {
    return weIloiloSeasonWeeks(this.quotePlan.courses, this.pricing.promotions, this.quotePlan.courseWeeks);
  }

  get seasonDiscount(): number {
    return round(this.seasonOffers.reduce((sum, item) => sum + item.weeks * item.rule.discountValue, 0));
  }

  /** 思达启航 10% of the listed course and room fees from 4 course weeks; stacks with the school's offer (user 2026-12-02). */
  get sidaDiscount(): number {
    const rule = this.rule(WE_ILOILO_SIDA_RULE_ID);
    if (!rule || this.quotePlan.courseWeeks < rule.minimumCourseWeeks) return 0;
    return round((this.tuition + this.accommodation) * rule.discountValue / 100);
  }

  get promotionDiscountTotal(): number { return round(this.seasonDiscount + this.sidaDiscount); }

  get discountNames(): string {
    const sida = this.sidaDiscount ? [this.rule(WE_ILOILO_SIDA_RULE_ID)!.name] : [];
    return [...sida, ...this.seasonOffers.map(item => item.rule.name)].join('、');
  }

  /** Course only (不住宿舍 for the whole stay): the school adds 25% of the tuition. */
  get noDormSurcharge(): number {
    return this.noDormWeeks > 0 && this.dormWeeks === 0 ? round(this.tuition * WE_ILOILO_NO_DORM_SURCHARGE_RATE) : 0;
  }

  get quoteUsd(): number {
    return Math.max(0, round(this.registration + this.tuition + this.accommodation + this.noDormSurcharge - this.promotionDiscountTotal));
  }

  get paymentLines(): SchoolPaymentLine[] {
    if (this.quoteError) return [];
    const lines: SchoolPaymentLine[] = [];
    if (this.noDormSurcharge > 0) {
      lines.push({ icon: '加', label: '不住宿舍附加费', value: this.noDormSurcharge, note: '只报课程、不住学校宿舍时，学校另收课程费的25%' });
    }
    const sida = this.rule(WE_ILOILO_SIDA_RULE_ID);
    if (sida && this.sidaDiscount) {
      lines.push({ icon: '折', label: sida.name, value: -this.sidaDiscount, note: `课程费和住宿费 × ${sida.discountValue}%`, promotionKey: sida.id });
    }
    for (const { rule, weeks } of this.seasonOffers) {
      const quota = rule.description.match(/限\d+名/)?.[0];
      lines.push({
        icon: '惠', label: rule.name, value: -round(weeks * rule.discountValue),
        note: `${weeks}个上课周 × ${rule.discountValue}美元（每4周${rule.discountValue * 4}美元）${quota ? `；${quota}，以学校确认为准` : ''}`,
        promotionKey: rule.id,
      });
    }
    return lines;
  }

  private get ieltsWeeks(): number {
    return this.quotePlan.courses.filter(row => row.optionId === WE_ILOILO_IELTS_ID).reduce((sum, row) => sum + row.weeks, 0);
  }

  /** The official IELTS tests the IELTS weeks include. */
  get extraPaymentNote(): string | undefined {
    const tests = weIloiloIeltsTests(this.ieltsWeeks);
    return tests ? `雅思课程${this.ieltsWeeks}周，学费含${tests}次官方雅思考试，考试日期和地点按报名的考点安排。` : undefined;
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }
  get minorNote(): string {
    return '未成年学生的监护和入学安排由顾问向学校确认；家长陪读可报陪读家长课程（可搭配双人间、三人间或家庭房）。';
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
    // Water and electricity are the dormitory's; a course-only stay pays neither.
    const dormPeriods = Math.ceil(this.dormWeeks / 4);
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
      ...create('electricity', dormPeriods),
      ...create('water', dormPeriods),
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

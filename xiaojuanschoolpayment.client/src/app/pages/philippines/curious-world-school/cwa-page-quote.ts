// CWA (Curious World Academy, Cebu) on the shared Philippine school quote and plan comparison. CWA's 2027 prices,
// long-term discount, CALA summer surcharge, Workcation season and local fees are calculated here per student; the
// template's PhSchoolQuote and PhPlanComparison only add students up and lay out the result. Keep this file free of
// Angular, DOM and storage access, so the WeChat mini program can bundle it later.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, SchoolQuotePlan } from '../../../components/school-quote-plan';
import { associationPeakBreakdownText, calculateAssociationPeakSurcharge } from '../association-peak-surcharge';
import type { CiaLocalFeeRule, CiaPromotionRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { PhComparePricing, PhPlanComparison } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhPageStudent } from '../school-page/ph-school-profile';
import {
  CWA_LONG_TERM_RULE_ID,
  CWA_OFF_SEASON_FREE_REGISTRATION_WEEKS,
  CWA_OFF_SEASON_RULE_KIND,
  CWA_RETURNING_RULE_ID,
  CWA_WORKCATION_COURSE_ID,
  CWA_WORKCATION_MONTHS,
} from './cwa-content-config';

export const CWA_QUOTE_IMAGE_HERO = '/assets/cwa/campus/building.jpg';
const DAY = 86400000;

/** Everything CWA's quote reads; the page component is one. */
export interface CwaQuotePricing extends PhComparePricing {
  courseFees: CiaQuoteCourse[];
  roomFees: CiaQuoteRoom[];
  shortTermPriceRatios: Record<string, number>;
}

/** Courses a student usually weighs against each other, for the comparison's “同类课程” shortcut. */
export const CWA_COMPARE_COURSE_GROUPS = [
  { id: 'esl', label: '一般英语', courseIds: ['esl-standard', 'esl-intensive', 'esl-super-intensive'] },
  { id: 'test', label: '考试英语', courseIds: ['test-standard', 'test-intensive', 'test-super-intensive'] },
  { id: 'business', label: '商务英语', courseIds: ['business-standard', 'business-intensive', 'business-super-intensive'] },
  { id: 'working-holiday', label: '打工度假英语', courseIds: ['working-holiday-standard', 'working-holiday-intensive', 'working-holiday-super-intensive'] },
] as const;

/** Price ratio of a 1–3 week stay (45/65/85% of four weeks, 2027 price list); four weeks and longer are proportional. */
export const cwaPriceMultiplier = (weeks: number, ratios: Record<string, number>): number =>
  ratios[String(weeks)] ?? weeks / 4;

/** The long-term discount for a student's total course weeks: the highest tier reached, else 0. */
export const cwaLongTermDiscount = (rule: CiaPromotionRule | undefined, courseWeeks: number): number => {
  const tiers = Object.entries(rule?.discountTiers ?? {})
    .map(([weeks, amount]) => ({ weeks: Number(weeks), amount }))
    .filter(tier => Number.isFinite(tier.weeks) && courseWeeks >= tier.weeks)
    .sort((a, b) => b.weeks - a.weeks);
  return tiers[0]?.amount ?? 0;
};

/** Visa extensions on a 59-day entry, from the school's local fee table: one more for each 4 weeks after week 8. */
export const cwaVisaExtensionCount59 = (stayWeeks: number): number => Math.max(0, Math.ceil((stayWeeks - 8) / 4));

const parseDay = (value: string): number => Date.parse(`${value}T00:00:00Z`);
const formatPhp = (value: number): string => `${Math.round(value).toLocaleString('en-US')} 比索`;
const money = (value: number): number => Math.round(value * 100) / 100;

/** A fee's amount for an arrival date: the dated 2027 amount from its effective Sunday, else the earlier amount. */
export const cwaLocalFeeAmount = (rule: CiaLocalFeeRule, arrivalDate: string): number =>
  rule.futureEffectiveStart && rule.futureAmount !== undefined && arrivalDate >= rule.futureEffectiveStart
    ? rule.futureAmount : rule.amount;

/** True when every day from the arrival Sunday to the leaving Saturday falls in a Workcation month. */
export const cwaWorkcationAllowed = (startDate: string, weeks: number): boolean => {
  const start = parseDay(startDate);
  if (!Number.isFinite(start)) return false;
  for (let offset = 0; offset < weeks * 7; offset += 1) {
    if (!CWA_WORKCATION_MONTHS.includes(new Date(start + offset * DAY).getUTCMonth() + 1)) return false;
  }
  return true;
};

/** One CWA student: plan, conditions and every amount the template and quote image show. */
export class CwaPageStudent implements PhPageStudent {
  readonly visaOptions = SCHOOL_VISA_OPTIONS;
  readonly quotePlan: SchoolQuotePlan;
  visaType = 'tourist59';
  selectedAgeGroup: 'adult' | 'minor' = 'adult';
  returningStudent = false;

  constructor(private readonly pricing: CwaQuotePricing) {
    this.quotePlan = new SchoolQuotePlan(
      'esl-standard', 'twin', nextQuoteSunday(), [1, 2, 3],
      kind => kind === 'course'
        ? pricing.courseFees.map(option => ({ id: option.id, name: option.name, details: option.schedule }))
        : pricing.roomFees.map(option => ({ id: option.id, name: option.name, details: option.note })),
      (kind, row) => {
        const base = kind === 'course'
          ? pricing.courseFees.find(item => item.id === row.optionId)?.tuition2027
          : pricing.roomFees.find(item => item.id === row.optionId)?.fee;
        return (base ?? 0) * cwaPriceMultiplier(row.weeks, pricing.shortTermPriceRatios);
      },
    );
  }

  // ---- checks ----------------------------------------------------------------------------------

  minimumWeeks(_courseId: string): number { return 0; }

  /** Workcation Light runs only from April to June and from September to January. */
  get workcationError(): string {
    const outside = this.quotePlan.courses.some(row =>
      row.optionId === CWA_WORKCATION_COURSE_ID && !cwaWorkcationAllowed(row.startDate, row.weeks));
    return outside ? '轻工作度假 Workcation Light 只在淡季开课（4–6月、9月–次年1月），整段课程都须在淡季内，请调整日期或课程。' : '';
  }

  /** Shown right under the plan: a course or stay CWA does not accept. */
  get courseLengthError(): string { return this.workcationError; }

  get quoteError(): string {
    if (!this.visaOptions.some(option => option.value === this.visaType)) return '请选择有效的签证类型。';
    return this.quotePlan.error || this.workcationError;
  }

  // ---- discounts -------------------------------------------------------------------------------

  private enabledRule(id: string): CiaPromotionRule | undefined {
    return this.pricing.promotions.find(rule => rule.id === id && rule.enabled);
  }

  /** The school's long-term discount, by the student's total course weeks (8+ weeks). */
  get longTermDiscount(): number {
    return cwaLongTermDiscount(this.enabledRule(CWA_LONG_TERM_RULE_ID), this.quotePlan.courseWeeks);
  }

  /** The off-season offer whose arrival window holds this student's course start, if any. */
  get offSeasonRule(): CiaPromotionRule | undefined {
    const start = this.quotePlan.courses[0]?.startDate ?? '';
    return this.pricing.promotions.find(rule => rule.enabled && rule.ruleKind === CWA_OFF_SEASON_RULE_KIND
      && (!rule.arrivalStart || start >= rule.arrivalStart) && (!rule.arrivalEnd || start <= rule.arrivalEnd));
  }

  /** The school's off-season offer by total course weeks (4+ weeks); none for courses starting in the peak. */
  get offSeasonDiscount(): number {
    const rule = this.offSeasonRule;
    return rule && this.quotePlan.courseWeeks >= rule.minimumCourseWeeks ? cwaLongTermDiscount(rule, this.quotePlan.courseWeeks) : 0;
  }

  get promotionDiscountTotal(): number { return this.longTermDiscount + this.offSeasonDiscount; }

  get discountNames(): string {
    return [
      this.longTermDiscount ? this.enabledRule(CWA_LONG_TERM_RULE_ID)?.name ?? '' : '',
      this.offSeasonDiscount ? this.offSeasonRule?.name ?? '' : '',
    ].filter(Boolean).join('、');
  }

  /** The off-season offer waives registration from 8 course weeks. */
  get registrationWaiverName(): string | undefined {
    const rule = this.offSeasonRule;
    return rule?.waiveRegistration && this.quotePlan.courseWeeks >= CWA_OFF_SEASON_FREE_REGISTRATION_WEEKS ? rule.name : undefined;
  }

  // ---- school payment ---------------------------------------------------------------------------

  get registration(): number {
    if (this.returningStudent && this.enabledRule(CWA_RETURNING_RULE_ID)) return 0;
    return this.registrationWaiverName !== undefined ? 0 : this.pricing.registrationFee;
  }

  get tuition(): number { return money(this.quotePlan.total('course')); }
  get accommodation(): number { return money(this.quotePlan.total('room')); }

  /** CALA summer peak: 60 dollars per study week overlapping 2027/07/04–08/28; course and room weeks count once. */
  private get peak() {
    const ranges = this.pricing.peakSeasonRanges.filter(range => range.enabled !== false);
    const weeks = this.quotePlan.weekStarts([...this.quotePlan.courses, ...this.quotePlan.rooms]);
    return calculateAssociationPeakSurcharge('CWA', weeks, ranges, this.pricing.seasonalFeePerWeek);
  }
  get peakWeeks(): number { return this.peak.weeks; }
  get seasonalSurcharge(): number { return this.peak.total; }

  get quoteUsd(): number {
    return Math.max(0, money(this.registration + this.tuition + this.accommodation + this.seasonalSurcharge - this.promotionDiscountTotal));
  }

  get paymentLines(): SchoolPaymentLine[] {
    const rule = this.enabledRule(CWA_LONG_TERM_RULE_ID);
    const offSeason = this.offSeasonRule;
    return [
      ...(rule && this.longTermDiscount ? [{
        icon: '惠', label: rule.name, value: -this.longTermDiscount,
        note: `课程共${this.quotePlan.courseWeeks}周，按学校2027年价格表减${this.longTermDiscount}美元`,
        promotionKey: rule.id,
      }] : []),
      ...(offSeason && this.offSeasonDiscount ? [{
        icon: '惠', label: offSeason.name, value: -this.offSeasonDiscount,
        note: `淡季入学、课程共${this.quotePlan.courseWeeks}周，减${this.offSeasonDiscount}美元，可与长期报名折扣叠加`,
        promotionKey: offSeason.id,
      }] : []),
      ...(this.seasonalSurcharge ? [{
        icon: '旺', label: '暑期旺季附加费', value: this.seasonalSurcharge,
        note: `学习周与2027/07/04–08/28暑期旺季重叠：${associationPeakBreakdownText(this.peak)}；不参与折扣`,
        promotionKey: 'cwa-peak',
      }] : []),
    ];
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }
  get minorNote(): string {
    return '5岁起可入学：5–15岁须由监护人陪同，16–17岁可单独就读；未成年人外出须由成人陪同，20:00前回校。';
  }

  // ---- local fees -------------------------------------------------------------------------------

  private get longTermVisa(): boolean { return !['tourist30', 'tourist59'].includes(this.visaType); }

  /** 59-day entry: one every 4 weeks from week 9 (school's table); 30-day entry: one every 4 weeks from week 5. */
  get visaExtensionCount(): number {
    if (this.longTermVisa) return 0;
    const weeks = this.quotePlan.stayWeeks;
    return this.visaType === 'tourist30' ? Math.max(0, Math.ceil((weeks - 4) / 4)) : cwaVisaExtensionCount59(weeks);
  }

  private rule(id: string): CiaLocalFeeRule | undefined {
    return this.pricing.localFeeRules.find(item => item.id === id && item.enabled);
  }

  get localFees(): SchoolLocalFee[] {
    const plan = this.quotePlan;
    const longTerm = this.longTermVisa;
    const visaLabel = this.visaLabel;
    const longTermNote = `${visaLabel}相关费用暂按0估算，是否免收请由顾问向学校确认，以学校最新政策为准。`;
    const roomWeeks = plan.weekStarts(plan.rooms).length;
    const extensions = this.visaExtensionCount;
    const create = (id: string, quantity: number, note?: string, total?: number, unitLabel?: string): SchoolLocalFee[] => {
      const rule = this.rule(id);
      if (!rule) return [];
      const amount = cwaLocalFeeAmount(rule, plan.startDate);
      const unit = unitLabel ?? (rule.periodWeeks ? `${formatPhp(amount)}／周` : `${formatPhp(amount)}／次`);
      return [{
        item: rule.name, unitLabel: unit, quantity, total: total ?? amount * quantity, note: note ?? rule.note,
        ...(longTerm && note === longTermNote ? { waived: true } : {}),
      }];
    };
    const visaRule = this.rule('visa-extension');
    const steps = (this.visaType === 'tourist30' ? visaRule?.rates : visaRule?.tourist59Rates) ?? [visaRule?.amount ?? 0];
    const visaTotal = longTerm ? 0
      : Array.from({ length: extensions }, (_, index) => steps[index] ?? steps.at(-1) ?? 0).reduce((sum, amount) => sum + amount, 0);
    const visaDays = this.visaType === 'tourist30' ? 30 : 59;
    const visaNote = longTerm ? longTermNote
      : `${extensions ? `按${visaDays}天签证预估，本次${extensions}次` : `按${visaDays}天签证预估，本次无需续签`}；${visaRule?.note ?? ''}`;
    return [
      ...create('ssp', longTerm ? 0 : 1, longTerm ? longTermNote : undefined),
      ...create('ssp-e-card', longTerm ? 0 : 1, longTerm ? longTermNote : undefined),
      ...create('acr-i-card', !longTerm && extensions > 0 ? 1 : 0, longTerm ? longTermNote : undefined),
      ...create('visa-extension', extensions, visaNote, visaTotal, visaRule ? '按停留周数' : undefined),
      ...create('student-id', 1),
      ...create('electricity', roomWeeks),
      ...create('water', roomWeeks),
      ...create('cleaning', roomWeeks),
      ...create('pickup', 1),
      ...create('deposit', 1),
    ];
  }
}

export class CwaQuote extends PhSchoolQuote<CwaPageStudent> {
  constructor(pricing: CwaQuotePricing) {
    super(pricing, {
      createStudent: () => new CwaPageStudent(pricing),
      headingPrefix: 'CWA',
      image: { schoolCode: 'CWA', schoolName: '菲律宾宿务CWA语言学校', filePrefix: 'CWA', heroSrc: CWA_QUOTE_IMAGE_HERO },
      priceMultiplier: weeks => cwaPriceMultiplier(weeks, pricing.shortTermPriceRatios),
      expandTotalNote: true,
      layoutVersion: 2,
    });
  }
}

export class CwaPlanComparison extends PhPlanComparison<CwaPageStudent> {
  constructor(pricing: CwaQuotePricing, conditions: () => CwaPageStudent) {
    super(pricing, conditions, {
      createStudent: () => new CwaPageStudent(pricing),
      copyConditions: (from, to) => {
        to.visaType = from.visaType;
        to.selectedAgeGroup = from.selectedAgeGroup;
        to.returningStudent = from.returningStudent;
      },
      heading: 'CWA 方案对比报价',
      courseGroups: CWA_COMPARE_COURSE_GROUPS,
      peakRate: () => 60,
      layoutVersion: 2,
    });
  }
}

// WALES Baguio City Academy on the shared Philippine school quote and plan comparison. WALES's own prices, course
// lengths, the agent portal's offers (wales-offers.ts), BESA 2027 peak and local fees are calculated here per student; the
// template's PhSchoolQuote and PhPlanComparison only add students up and lay out the result. Keep this file free of
// Angular, DOM and storage access, so the WeChat mini program can bundle it later.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, SchoolQuotePlan } from '../../../components/school-quote-plan';
import { associationPeakBreakdownText, calculateAssociationPeakSurcharge } from '../association-peak-surcharge';
import type { CiaLocalFeeRule, CiaPromotionRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { PhComparePricing, PhPlanComparison } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhExtraChoice, PhPageStudent } from '../school-page/ph-school-profile';
import {
  WALES_GENERAL_OFFER,
  WALES_GENERAL_RULE_ID,
  WALES_GUARANTEE_COURSE_ID,
  WALES_GUARANTEE_WEEKS,
  WALES_JUNIOR_COURSE_IDS,
  WALES_LIGHT_TEXTBOOK_COURSE_IDS,
  WALES_LONG_TERM_BLOCKED_STARTS,
  WALES_LONG_TERM_RULE_ID,
  WALES_LONG_TERM_STARTS,
  WALES_LONG_TERM_TIERS,
  WALES_PEAK_OFFER,
  WALES_PEAK_OFFER_RULE_ID,
  WALES_PTE_COURSE_ID,
  WALES_PTE_WEEKS,
  WALES_SUMMER_MINIMUM,
} from './wales-content-config';
import { walesCoveredWeeks, walesPercentDiscount, walesRowPrice, WALES_SHORT_STAY_RATIOS } from './wales-offers';

export const WALES_QUOTE_IMAGE_HERO = '/assets/wales-baguio/building.jpg';

/** Everything WALES's quote reads; the page component is one. */
export interface WalesQuotePricing extends PhComparePricing {
  courseFees: CiaQuoteCourse[];
  roomFees: CiaQuoteRoom[];
  shortTermPriceRatios: Record<string, number>;
}

export type WalesPickup = 'none' | 'group-manila' | 'group-clark' | 'private-manila' | 'private-clark';

const PICKUP_OPTIONS: ReadonlyArray<{ value: WalesPickup; label: string }> = [
  { value: 'none', label: '不需要接机（自行到校）' },
  { value: 'group-manila', label: '马尼拉机场团体接机（3,000比索）' },
  { value: 'group-clark', label: '克拉克机场团体接机（3,000比索）' },
  { value: 'private-manila', label: '马尼拉机场专车（12,000比索／车）' },
  { value: 'private-clark', label: '克拉克机场专车（8,000比索／车）' },
];
const PICKUP_RULE: Readonly<Record<Exclude<WalesPickup, 'none'>, string>> = {
  'group-manila': 'pickup-group', 'group-clark': 'pickup-group',
  'private-manila': 'pickup-private-manila', 'private-clark': 'pickup-private-clark',
};
const PICKUP_LABEL: Readonly<Record<Exclude<WalesPickup, 'none'>, string>> = {
  'group-manila': '马尼拉机场团体接机', 'group-clark': '克拉克机场团体接机',
  'private-manila': '马尼拉机场专车接机', 'private-clark': '克拉克机场专车接机',
};

/** Courses a student usually weighs against each other, for the comparison's “同类课程” shortcut. */
export const WALES_COMPARE_COURSE_GROUPS = [
  { id: 'eep', label: '生活口语 EEP', courseIds: ['eep-lite', 'eep'] },
  { id: 'infinity', label: '综合英语 Infinity', courseIds: ['infinity-lite', 'infinity-standard', 'infinity-intensive', 'infinity-pro'] },
  { id: 'exam', label: '考试课程', courseIds: [WALES_PTE_COURSE_ID, 'ielts', WALES_GUARANTEE_COURSE_ID] },
  { id: 'junior', label: '青少年课程', courseIds: [...WALES_JUNIOR_COURSE_IDS] },
] as const;

const formatPhp = (value: number): string => `${Math.round(value).toLocaleString('en-US')} 比索`;
const round = (value: number): number => Math.round(value * 100) / 100;
const slash = (value: string): string => value.replace(/-/g, '/');

const inRange = (value: string, range: { start: string; end: string }): boolean => !!value && value >= range.start && value <= range.end;

/** One WALES student: plan, conditions and every amount the template and quote image show. */
export class WalesPageStudent implements PhPageStudent {
  readonly visaOptions = SCHOOL_VISA_OPTIONS;
  readonly quotePlan: SchoolQuotePlan;
  visaType = 'tourist59';
  selectedAgeGroup: 'adult' | 'minor' = 'adult';
  /** WALES charges registration to every student, so the template's 新学员／老学员 choice is hidden. */
  readonly hideReturning = true;
  returningStudent = false;
  pickup: WalesPickup = 'none';
  readonly extraChoices: readonly PhExtraChoice[];

  constructor(private readonly pricing: WalesQuotePricing) {
    // Prices round to whole dollars per row, as the school's quote tool does; short stays use the 40/65/85% ratios.
    this.quotePlan = new SchoolQuotePlan(
      'eep-lite', 'share-type-double', nextQuoteSunday(), [1, 2, 3],
      kind => kind === 'course'
        ? pricing.courseFees.map(option => ({ id: option.id, name: option.name, details: option.schedule }))
        : pricing.roomFees.map(option => ({ id: option.id, name: option.name, details: option.note })),
      (kind, row) => {
        const base = kind === 'course'
          ? pricing.courseFees.find(item => item.id === row.optionId)?.tuition2027
          : pricing.roomFees.find(item => item.id === row.optionId)?.fee;
        const ratios = Object.keys(pricing.shortTermPriceRatios ?? {}).length ? pricing.shortTermPriceRatios : WALES_SHORT_STAY_RATIOS;
        return walesRowPrice(base ?? 0, row.weeks, this.quotePlan.courseWeeks, ratios);
      },
      24, true, false,
    );
    const student = this;
    const pickup: PhExtraChoice = {
      label: '机场接机',
      options: PICKUP_OPTIONS,
      visible: true,
      inComparison: false,
      get note() {
        return student.pickup.startsWith('private') ? '专车按车计费、每车最多6人；同行家人或朋友合乘一辆时，请只给其中一位学生选专车。' : '';
      },
      get value() { return student.pickup; },
      set value(selected: unknown) { student.pickup = selected as WalesPickup; },
    };
    this.extraChoices = [pickup];
  }

  // ---- checks ----------------------------------------------------------------------------------

  minimumWeeks(courseId: string): number { return courseId === WALES_GUARANTEE_COURSE_ID ? 8 : 1; }

  private get longTermVisa(): boolean { return !['tourist30', 'tourist59'].includes(this.visaType); }

  /** Shown right under the plan: a course length or course the school does not offer this way. */
  get courseLengthError(): string {
    const weeks = this.quotePlan.courseWeeks;
    if (inRange(this.quotePlan.startDate, WALES_SUMMER_MINIMUM) && weeks < WALES_SUMMER_MINIMUM.weeks) {
      return `2027/06/20–08/08期间开学至少须报${WALES_SUMMER_MINIMUM.weeks}周，请延长周数或改选其他开学日期。`;
    }
    for (const row of this.quotePlan.courses) {
      if (row.optionId === WALES_PTE_COURSE_ID && !WALES_PTE_WEEKS.includes(row.weeks)) return 'PTE课程只开4、8或12周，请调整周数。';
      if (row.optionId === WALES_GUARANTEE_COURSE_ID && !WALES_GUARANTEE_WEEKS.includes(row.weeks)) {
        return '雅思保分班按8、12、16、20或24周报名，请调整周数。';
      }
    }
    const junior = this.quotePlan.courses.some(row => WALES_JUNIOR_COURSE_IDS.includes(row.optionId));
    if (junior && this.selectedAgeGroup === 'adult') return '青少年课程只收7–14周岁的孩子，请在学生情况里改选未满18岁。';
    return '';
  }

  get quoteError(): string {
    if (!this.visaOptions.some(option => option.value === this.visaType)) return '请选择有效的签证类型。';
    const error = this.quotePlan.error || this.courseLengthError;
    if (error) return error;
    if (this.longTermVisa) return `${this.visaLabel}的SSP、I-CARD、ACR和续签费用WALES尚未明确，须由顾问向学校确认后才能保存报价图片。`;
    return '';
  }

  // ---- offers (the school's agent portal, read 2026-12-02) -----------------------------------------

  private enabledRule(id: string): CiaPromotionRule | undefined {
    return this.pricing.promotions.find(rule => rule.id === id && rule.enabled);
  }

  /** 20% of the weeks starting 2026/11/29–2027/12/31; none when the stay touches 2027/06/27–08/21. */
  get generalDiscount(): number {
    const rule = this.enabledRule(WALES_GENERAL_RULE_ID);
    return rule ? walesPercentDiscount(this.quotePlan, { ...WALES_GENERAL_OFFER, percent: rule.discountValue || WALES_GENERAL_OFFER.percent }) : 0;
  }

  /** 10% of the weeks after the summer peak for 8+ weeks starting 2027/06/27–08/20. */
  get peakOfferDiscount(): number {
    const rule = this.enabledRule(WALES_PEAK_OFFER_RULE_ID);
    return rule ? walesPercentDiscount(this.quotePlan, { ...WALES_PEAK_OFFER, percent: rule.discountValue || WALES_PEAK_OFFER.percent }) : 0;
  }

  /** 100/150/200/300 dollars at 12/16/20/24 course weeks, unless the stay starts in a summer peak. */
  get longTermDiscount(): number {
    if (!this.enabledRule(WALES_LONG_TERM_RULE_ID)) return 0;
    const start = this.quotePlan.startDate;
    if (!inRange(start, WALES_LONG_TERM_STARTS) || WALES_LONG_TERM_BLOCKED_STARTS.some(range => inRange(start, range))) return 0;
    return WALES_LONG_TERM_TIERS.find(tier => this.quotePlan.courseWeeks >= tier.weeks)?.amount ?? 0;
  }

  get promotionDiscountTotal(): number { return this.generalDiscount + this.longTermDiscount + this.peakOfferDiscount; }

  get discountNames(): string {
    return [
      ...(this.generalDiscount > 0 ? [this.enabledRule(WALES_GENERAL_RULE_ID)?.name ?? ''] : []),
      ...(this.longTermDiscount > 0 ? [this.enabledRule(WALES_LONG_TERM_RULE_ID)?.name ?? ''] : []),
      ...(this.peakOfferDiscount > 0 ? [this.enabledRule(WALES_PEAK_OFFER_RULE_ID)?.name ?? ''] : []),
    ].filter(Boolean).join('、');
  }

  // ---- school payment ---------------------------------------------------------------------------

  get registration(): number { return this.pricing.registrationFee; }
  get tuition(): number { return this.quotePlan.total('course'); }
  get accommodation(): number { return this.quotePlan.total('room'); }

  /** BESA 2027 summer peak: 60 dollars a week, course and room weeks counted once, outside every discount. */
  private get peak() {
    const ranges = this.pricing.peakSeasonRanges.filter(range => range.enabled !== false);
    const weeks = this.quotePlan.weekStarts([...this.quotePlan.courses, ...this.quotePlan.rooms]);
    return calculateAssociationPeakSurcharge('WALES', weeks, ranges, this.pricing.seasonalFeePerWeek);
  }
  get peakWeeks(): number { return this.peak.weeks; }
  get seasonalSurcharge(): number { return this.peak.total; }

  get quoteUsd(): number {
    return Math.max(0, round(this.registration + this.tuition + this.accommodation + this.seasonalSurcharge - this.promotionDiscountTotal));
  }

  get paymentLines(): SchoolPaymentLine[] {
    const general = this.enabledRule(WALES_GENERAL_RULE_ID);
    const longTerm = this.enabledRule(WALES_LONG_TERM_RULE_ID);
    const peakOffer = this.enabledRule(WALES_PEAK_OFFER_RULE_ID);
    return [
      ...(this.seasonalSurcharge > 0 ? [{
        icon: '旺', label: '暑期旺季附加费', value: this.seasonalSurcharge,
        note: `2027/06/27–08/22：${associationPeakBreakdownText(this.peak)}；同一周课程与住宿只计一次，不参与优惠`,
        promotionKey: 'wales-peak',
      }] : []),
      ...(this.generalDiscount > 0 ? [{
        icon: '惠', label: general?.name ?? '', value: -this.generalDiscount,
        note: `本次${walesCoveredWeeks(this.quotePlan, WALES_GENERAL_OFFER)}个学习周的学费和住宿费8折；可与长期就读优惠同享`,
        promotionKey: WALES_GENERAL_RULE_ID,
      }] : []),
      ...(this.longTermDiscount > 0 ? [{
        icon: '惠', label: longTerm?.name ?? '', value: -this.longTermDiscount,
        note: `课程${this.quotePlan.courseWeeks}周，满12／16／20／24周分别减100／150／200／300美元`,
        promotionKey: WALES_LONG_TERM_RULE_ID,
      }] : []),
      ...(this.peakOfferDiscount > 0 ? [{
        icon: '惠', label: peakOffer?.name ?? '', value: -this.peakOfferDiscount,
        note: `暑期旺季以外的${walesCoveredWeeks(this.quotePlan, WALES_PEAK_OFFER)}个学习周学费和住宿费9折`,
        promotionKey: WALES_PEAK_OFFER_RULE_ID,
      }] : []),
    ];
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }
  get minorNote(): string {
    return '未满15周岁只能报青少年课程（Junior ESL 7–14周岁，Junior IELTS 12–14周岁），须有监护人同行，监护人也须报名一门课程；15–17周岁可报成人课程。';
  }

  // ---- local fees -------------------------------------------------------------------------------

  private rule(id: string): CiaLocalFeeRule | undefined {
    return this.pricing.localFeeRules.find(item => item.id === id && item.enabled);
  }

  get visaExtensionCount(): number {
    if (this.longTermVisa) return 0;
    const initialDays = this.visaType === 'tourist30' ? 30 : 59;
    return Math.max(0, Math.ceil((this.quotePlan.stayWeeks * 7 - initialDays) / 30));
  }

  get pickupLabel(): string { return this.pickup === 'none' ? '自行到校' : PICKUP_LABEL[this.pickup]; }

  get localFees(): SchoolLocalFee[] {
    const plan = this.quotePlan;
    const longTerm = this.longTermVisa;
    const longTermNote = `${this.visaLabel}相关费用WALES尚未明确，暂按0估算，不代表免收；须由顾问向学校确认。`;
    const rows: SchoolLocalFee[] = [];
    const add = (id: string, quantity: number, total: number, unitLabel?: string, note?: string, item?: string, waived = false) => {
      const rule = this.rule(id);
      if (!rule) return;
      rows.push({
        item: item ?? rule.name,
        unitLabel: unitLabel ?? `${formatPhp(rule.amount)}／次`,
        quantity, total: round(total), note: note ?? rule.note,
        ...(waived ? { waived: true } : {}),
      });
    };
    for (const id of ['ssp', 'ssp-card']) {
      const amount = this.rule(id)?.amount ?? 0;
      if (longTerm) add(id, 0, 0, '待顾问确认', longTermNote, undefined, true);
      else add(id, 1, amount);
    }
    const visaRule = this.rule('visa');
    const extensions = this.visaExtensionCount;
    if (visaRule) {
      const sequence = visaRule.rates?.length ? visaRule.rates : [visaRule.amount];
      const total = Array.from({ length: extensions }, (_, index) => sequence[Math.min(index, sequence.length - 1)])
        .reduce((sum, amount) => sum + amount, 0);
      if (longTerm) add('visa', 0, 0, '待顾问确认', longTermNote, undefined, true);
      else add('visa', extensions, total, `首次${formatPhp(sequence[0])}，之后${formatPhp(sequence.at(-1) ?? sequence[0])}／次`,
        `按${this.visaLabel}和${plan.stayWeeks}周停留预估，本次${extensions ? `${extensions}次` : '无需续签'}；${visaRule.note}`);
    }
    const acr = this.rule('acr');
    if (longTerm) add('acr', 0, 0, '待顾问确认', longTermNote, undefined, true);
    else if (acr) add('acr', extensions > 0 ? 1 : 0, extensions > 0 ? acr.amount : 0);
    const roomPeriods = plan.roomWeeks / 4;
    for (const id of ['management', 'utilities']) {
      const rule = this.rule(id);
      if (rule) add(id, roomPeriods, rule.amount * roomPeriods, `${formatPhp(rule.amount)}／4住宿周`);
    }
    add('student-id', 1, this.rule('student-id')?.amount ?? 0);
    add('deposit', 1, this.rule('deposit')?.amount ?? 0);
    const textbook = this.rule('textbook');
    const multiple = plan.courses.length > 1;
    plan.courses.forEach((row, index) => {
      const course = this.pricing.courseFees.find(item => item.id === row.optionId);
      const suffix = multiple ? ` · 课程${index + 1}` : '';
      const period = `${course?.name ?? '所选课程'}｜${slash(row.startDate)}–${slash(plan.end(row))}`;
      if (textbook) {
        const unit = WALES_LIGHT_TEXTBOOK_COURSE_IDS.includes(row.optionId) ? textbook.secondaryAmount ?? textbook.amount : textbook.amount;
        add('textbook', row.weeks / 4, unit * row.weeks / 4, `${formatPhp(unit)}／4课程周`, `${period}；${textbook.note}`, `${textbook.name}${suffix}`);
      }
      if (row.optionId === WALES_PTE_COURSE_ID) {
        const rule = this.rule('pte-fee');
        const amount = rule ? (rule.rates ?? [rule.amount])[WALES_PTE_WEEKS.indexOf(row.weeks)] ?? 0 : 0;
        if (rule) add('pte-fee', amount > 0 ? 1 : 0, amount, `${formatPhp(amount)}／期`, `${row.weeks}周PTE课程；${rule.note}`, `${rule.name}${suffix}`);
      }
      if (row.optionId === WALES_GUARANTEE_COURSE_ID) {
        const rule = this.rule('ielts-guarantee-fee');
        if (rule) add('ielts-guarantee-fee', 1, rule.amount, `${formatPhp(rule.amount)}／期`, `${row.weeks}周雅思保分班；${rule.note}`, `${rule.name}${suffix}`);
      }
    });
    if (this.pickup !== 'none') {
      const rule = this.rule(PICKUP_RULE[this.pickup]);
      if (rule) add(rule.id, 1, rule.amount, `${formatPhp(rule.amount)}／${this.pickup.startsWith('private') ? '车' : '人'}`, rule.note, PICKUP_LABEL[this.pickup]);
    }
    return rows;
  }
}

export class WalesQuote extends PhSchoolQuote<WalesPageStudent> {
  constructor(pricing: WalesQuotePricing) {
    super(pricing, {
      createStudent: () => new WalesPageStudent(pricing),
      headingPrefix: 'WALES',
      image: { schoolCode: 'WALES', schoolName: '菲律宾碧瑶WALES语言学校', filePrefix: 'WALES', heroSrc: WALES_QUOTE_IMAGE_HERO },
      priceMultiplier: weeks => weeks < 4 ? WALES_SHORT_STAY_RATIOS[String(weeks)] ?? weeks / 4 : weeks / 4,
      layoutVersion: 2,
    });
  }

  /** WALES charges registration to new and returning students alike. */
  protected override get registrationBaseNote(): string { return '一次性费用，新学员和返校老学员都收取'; }

  /** The 报价条件 line also names a selected pickup. */
  override studentConditionText(student: WalesPageStudent): string {
    return [super.studentConditionText(student), student.pickup === 'none' ? '' : student.pickupLabel]
      .filter(Boolean).join(' · ');
  }
}

export class WalesPlanComparison extends PhPlanComparison<WalesPageStudent> {
  constructor(pricing: WalesQuotePricing, conditions: () => WalesPageStudent) {
    super(pricing, conditions, {
      createStudent: () => new WalesPageStudent(pricing),
      copyConditions: (from, to) => {
        to.visaType = from.visaType;
        to.selectedAgeGroup = from.selectedAgeGroup;
      },
      heading: 'WALES 方案对比报价',
      courseGroups: WALES_COMPARE_COURSE_GROUPS,
      peakRate: () => 60,
      layoutVersion: 2,
    });
  }
}

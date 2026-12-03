// WALES New Clark Academy on the shared Philippine school quote and plan comparison. New Clark's 2026 prices, short-stay
// ratios, the agent portal's offers (wales-offers.ts) and local fees are calculated here per student; Sports (no price
// yet) and the Family Camp packages are left out of the quote. The template's PhSchoolQuote and PhPlanComparison only add
// students up. Keep this file free of Angular, DOM and storage access, so the WeChat mini program can bundle it later.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, SchoolQuotePlan } from '../../../components/school-quote-plan';
import type { CiaLocalFeeRule, CiaPromotionRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { PhComparePricing, PhPlanComparison, type PhCompareFocus } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhExtraChoice, PhPageStudent } from '../school-page/ph-school-profile';
import {
  WALES_NCA_BETA_OFFER,
  WALES_NCA_BETA_RULE_ID,
  WALES_NCA_FAMILY_ROOM_ID,
  WALES_NCA_LIGHT_TEXTBOOK_COURSE_IDS,
  WALES_NCA_OPEN_OFFER,
  WALES_NCA_OPEN_RULE_ID,
  WALES_NCA_PEAK_OFFER,
  WALES_NCA_PEAK_RULE_ID,
  WALES_NCA_UNQUOTED_COURSE_IDS,
} from './wales-new-clark-content-config';
import { walesCoveredWeeks, walesPercentDiscount, walesRowPrice, WALES_SHORT_STAY_RATIOS, type WalesPercentOffer } from './wales-offers';

export const WALES_NEW_CLARK_QUOTE_IMAGE_HERO = '/assets/wales-new-clark/building.jpg';

export interface WalesNewClarkPricing extends PhComparePricing {
  courseFees: CiaQuoteCourse[];
  roomFees: CiaQuoteRoom[];
  shortTermPriceRatios: Record<string, number>;
}

export type WalesNewClarkPickup = 'none' | 'manila-group' | 'clark-group' | 'manila-private' | 'clark-private';

const PICKUP_OPTIONS: ReadonlyArray<{ value: WalesNewClarkPickup; label: string }> = [
  { value: 'none', label: '不需要接机（自行到校）' },
  { value: 'clark-group', label: '克拉克机场团体接机（2,000比索）' },
  { value: 'manila-group', label: '马尼拉机场团体接机（3,000比索）' },
  { value: 'clark-private', label: '克拉克机场专车（4,000比索／车）' },
  { value: 'manila-private', label: '马尼拉机场专车（8,000比索／车）' },
];
const PICKUP_RULE: Readonly<Record<Exclude<WalesNewClarkPickup, 'none'>, string>> = {
  'manila-group': 'pickup-manila-group', 'clark-group': 'pickup-clark-group',
  'manila-private': 'pickup-private-manila', 'clark-private': 'pickup-private-clark',
};

/** Courses a student usually weighs against each other, for the comparison's “同类课程” shortcut. */
export const WALES_NCA_COMPARE_COURSE_GROUPS = [
  { id: 'infinity', label: '综合英语 Infinity', courseIds: ['infinity-lite', 'infinity-standard', 'infinity-intensive'] },
  { id: 'eep', label: '生活口语 EEP', courseIds: ['eep-lite', 'eep'] },
  { id: 'toeic', label: '托业 TOEIC', courseIds: ['toeic'] },
] as const;

const formatPhp = (value: number): string => `${Math.round(value).toLocaleString('en-US')} 比索`;
const slash = (value: string): string => value.replace(/-/g, '/');
const quoted = <T extends { id: string }>(items: readonly T[], skip: readonly string[]): T[] => items.filter(item => !skip.includes(item.id));

/** One New Clark student: plan, conditions and every amount the template and quote image show. */
export class WalesNewClarkStudent implements PhPageStudent {
  readonly visaOptions = SCHOOL_VISA_OPTIONS;
  readonly quotePlan: SchoolQuotePlan;
  visaType = 'tourist59';
  selectedAgeGroup: 'adult' | 'minor' = 'adult';
  /** WALES charges registration to every student, so the template's 新学员／老学员 choice is hidden. */
  readonly hideReturning = true;
  returningStudent = false;
  pickup: WalesNewClarkPickup = 'none';
  readonly extraChoices: readonly PhExtraChoice[];

  constructor(private readonly pricing: WalesNewClarkPricing) {
    // The template builds the quote before the page's price lists exist, so the first choices are fixed ids.
    this.quotePlan = new SchoolQuotePlan(
      'infinity-standard', 'twin', nextQuoteSunday(), [1, 2, 3],
      kind => kind === 'course'
        ? quoted(pricing.courseFees, WALES_NCA_UNQUOTED_COURSE_IDS).map(option => ({ id: option.id, name: option.name, details: option.schedule }))
        : quoted(pricing.roomFees, [WALES_NCA_FAMILY_ROOM_ID]).map(option => ({ id: option.id, name: option.name, details: option.note })),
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
        return student.pickup === 'manila-group' ? '回国送机只送到克拉克机场，去马尼拉机场须自行乘大巴。'
          : student.pickup.endsWith('private') ? '专车按车计费；同行家人或朋友合乘一辆时，请只给其中一位学生选专车。' : '';
      },
      get value() { return student.pickup; },
      set value(selected: unknown) { student.pickup = selected as WalesNewClarkPickup; },
    };
    this.extraChoices = [pickup];
  }

  // ---- checks ----------------------------------------------------------------------------------

  minimumWeeks(): number { return 1; }

  private get longTermVisa(): boolean { return !['tourist30', 'tourist59'].includes(this.visaType); }

  get courseLengthError(): string {
    if (this.selectedAgeGroup === 'minor') return '新克拉克常规课程18周岁起；17周岁及以下请由家长陪同报家庭营，或在固定日期参加少儿营，请联系顾问。';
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

  private offer(id: string, base: WalesPercentOffer): number {
    const rule = this.enabledRule(id);
    return rule ? walesPercentDiscount(this.quotePlan, { ...base, percent: rule.discountValue || base.percent }) : 0;
  }

  /** 40% of the weeks up to 2027/01/02; the 2027 weeks of the same stay get the Open offer instead. */
  get betaDiscount(): number { return this.offer(WALES_NCA_BETA_RULE_ID, WALES_NCA_BETA_OFFER); }
  /** 30% of the 2027 weeks; none for a stay touching 2027/06/27–08/21. */
  get openDiscount(): number { return this.offer(WALES_NCA_OPEN_RULE_ID, WALES_NCA_OPEN_OFFER); }
  /** 10% of the weeks after 2027/08/20 for a stay starting in the summer peak. */
  get peakOfferDiscount(): number { return this.offer(WALES_NCA_PEAK_RULE_ID, WALES_NCA_PEAK_OFFER); }

  get promotionDiscountTotal(): number { return this.betaDiscount + this.openDiscount + this.peakOfferDiscount; }

  private get appliedOffers(): Array<{ id: string; amount: number; base: WalesPercentOffer; rate: string }> {
    return [
      { id: WALES_NCA_BETA_RULE_ID, amount: this.betaDiscount, base: WALES_NCA_BETA_OFFER, rate: '6折' },
      { id: WALES_NCA_OPEN_RULE_ID, amount: this.openDiscount, base: WALES_NCA_OPEN_OFFER, rate: '7折' },
      { id: WALES_NCA_PEAK_RULE_ID, amount: this.peakOfferDiscount, base: WALES_NCA_PEAK_OFFER, rate: '9折' },
    ].filter(item => item.amount > 0);
  }

  get discountNames(): string {
    return this.appliedOffers.map(item => this.enabledRule(item.id)?.name ?? '').filter(Boolean).join('、');
  }

  // ---- school payment ---------------------------------------------------------------------------

  get registration(): number { return this.pricing.registrationFee; }
  get tuition(): number { return this.quotePlan.total('course'); }
  get accommodation(): number { return this.quotePlan.total('room'); }
  readonly peakWeeks = 0;
  readonly seasonalSurcharge = 0;

  get quoteUsd(): number {
    return Math.max(0, this.registration + this.tuition + this.accommodation - this.promotionDiscountTotal);
  }

  get paymentLines(): SchoolPaymentLine[] {
    return this.appliedOffers.map(item => ({
      icon: '惠',
      label: this.enabledRule(item.id)?.name ?? '',
      value: -item.amount,
      note: `本次${walesCoveredWeeks(this.quotePlan, item.base)}个学习周的学费和住宿费${item.rate}`,
      promotionKey: item.id,
    }));
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }
  get minorNote(): string { return '常规课程18周岁起；17周岁及以下须由家长陪同报家庭营，或在固定日期参加少儿营。'; }

  // ---- local fees -------------------------------------------------------------------------------

  private rule(id: string): CiaLocalFeeRule | undefined {
    return this.pricing.localFeeRules.find(item => item.id === id && item.enabled);
  }

  get visaExtensionCount(): number {
    if (this.longTermVisa) return 0;
    const initialDays = this.visaType === 'tourist30' ? 30 : 59;
    return Math.max(0, Math.ceil((this.quotePlan.stayWeeks * 7 - initialDays) / 30));
  }

  get pickupLabel(): string { return this.pickup === 'none' ? '自行到校' : this.rule(PICKUP_RULE[this.pickup])?.name ?? ''; }

  get localFees(): SchoolLocalFee[] {
    const plan = this.quotePlan;
    const longTerm = this.longTermVisa;
    const longTermNote = `${this.visaLabel}相关费用WALES尚未明确，暂按0估算，不代表免收；须由顾问向学校确认。`;
    const rows: SchoolLocalFee[] = [];
    const add = (id: string, quantity: number, total: number, unitLabel?: string, note?: string, item?: string, waived = false) => {
      const rule = this.rule(id);
      if (!rule) return;
      rows.push({
        item: item ?? rule.name, unitLabel: unitLabel ?? `${formatPhp(rule.amount)}／次`,
        quantity, total: Math.round(total), note: note ?? rule.note, ...(waived ? { waived: true } : {}),
      });
    };
    for (const id of ['ssp', 'ssp-card']) {
      if (longTerm) add(id, 0, 0, '待顾问确认', longTermNote, undefined, true);
      else add(id, 1, this.rule(id)?.amount ?? 0);
    }
    const visaRule = this.rule('visa');
    const extensions = this.visaExtensionCount;
    if (visaRule) {
      const sequence = visaRule.rates?.length ? visaRule.rates : [visaRule.amount];
      const total = Array.from({ length: extensions }, (_, index) => sequence[Math.min(index, sequence.length - 1)]).reduce((sum, amount) => sum + amount, 0);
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
      if (!textbook) return;
      const course = this.pricing.courseFees.find(item => item.id === row.optionId);
      const unit = WALES_NCA_LIGHT_TEXTBOOK_COURSE_IDS.includes(row.optionId) ? textbook.secondaryAmount ?? textbook.amount : textbook.amount;
      add('textbook', row.weeks / 4, unit * row.weeks / 4, `${formatPhp(unit)}／4课程周`,
        `${course?.name ?? '所选课程'}｜${slash(row.startDate)}–${slash(plan.end(row))}；${textbook.note}`, `${textbook.name}${multiple ? ` · 课程${index + 1}` : ''}`);
    });
    if (this.pickup !== 'none') {
      const rule = this.rule(PICKUP_RULE[this.pickup]);
      if (rule) add(rule.id, 1, rule.amount, `${formatPhp(rule.amount)}／${this.pickup.endsWith('private') ? '车' : '人'}`);
    }
    return rows;
  }
}

export class WalesNewClarkQuote extends PhSchoolQuote<WalesNewClarkStudent> {
  constructor(pricing: WalesNewClarkPricing) {
    super(pricing, {
      createStudent: () => new WalesNewClarkStudent(pricing),
      headingPrefix: 'WALES 新克拉克',
      image: { schoolCode: 'WALES-NCA', schoolName: '菲律宾克拉克WALES新克拉克校区', filePrefix: 'WALES-NCA', heroSrc: WALES_NEW_CLARK_QUOTE_IMAGE_HERO },
      priceMultiplier: weeks => weeks < 4 ? WALES_SHORT_STAY_RATIOS[String(weeks)] ?? weeks / 4 : weeks / 4,
      layoutVersion: 2,
    });
  }

  /** WALES charges registration to new and returning students alike. */
  protected override get registrationBaseNote(): string { return '一次性费用，新学员和返校老学员都收取'; }

  /** The 报价条件 line also names a selected pickup. */
  override studentConditionText(student: WalesNewClarkStudent): string {
    return [super.studentConditionText(student), student.pickup === 'none' ? '' : student.pickupLabel].filter(Boolean).join(' · ');
  }
}

export class WalesNewClarkPlanComparison extends PhPlanComparison<WalesNewClarkStudent> {
  constructor(pricing: WalesNewClarkPricing, conditions: () => WalesNewClarkStudent) {
    super(pricing, conditions, {
      createStudent: () => new WalesNewClarkStudent(pricing),
      copyConditions: (from, to) => { to.visaType = from.visaType; to.selectedAgeGroup = from.selectedAgeGroup; },
      heading: 'WALES 新克拉克 方案对比报价',
      courseGroups: WALES_NCA_COMPARE_COURSE_GROUPS,
      peakRate: () => 0,
      layoutVersion: 2,
    });
  }

  /** Sports and the family package child course are not priced; the family room comes only with a package. */
  override get courseOptions(): PhComparePricing['courseFees'] { return quoted(this.pricing.courseFees, WALES_NCA_UNQUOTED_COURSE_IDS); }
  override get roomOptions(): PhComparePricing['roomFees'] { return quoted(this.pricing.roomFees, [WALES_NCA_FAMILY_ROOM_ID]); }

  /**
   * The template's 对比住宿 shortcut picks from every room in the price list, so 方案B defaulted to the family triple,
   * which the quote refuses outside a family package. Leave those plans out; twin and single still make two plans.
   */
  override applyFocus(focus: PhCompareFocus): void {
    super.applyFocus(focus);
    for (let index = this.plans.length - 1; index > 0; index--) {
      if (this.roomId(this.plans[index]) === WALES_NCA_FAMILY_ROOM_ID) this.plans.splice(index, 1);
    }
  }
}

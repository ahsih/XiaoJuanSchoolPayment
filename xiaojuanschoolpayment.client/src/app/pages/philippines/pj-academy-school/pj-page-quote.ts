// PJ Academy Cebu on the shared Philippine school quote and plan comparison. PJ sells adult ESL as whole packages
// (3, 4, 8, 12 or 16 weeks, twin residence included) with weekly room supplements, so a student books one course for
// the whole stay; the local fees follow the school's 2027 adult fee sheet. The template's PhSchoolQuote and
// PhPlanComparison only add students up and lay out the result. Keep this file free of Angular, DOM and storage
// access, so the WeChat mini program can bundle it later.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, QuotePlanKind, QuotePlanRow, SchoolQuotePlan } from '../../../components/school-quote-plan';
import type { CiaLocalFeeRule, CiaPromotionRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { PhComparePricing, PhPlanComparison } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhPageStudent } from '../school-page/ph-school-profile';
import { PJ_PACKAGE_WEEKS, PJ_RESIDENCE_ROOM_IDS, PJ_TWIN_ROOM_ID } from './pj-content-config';

export const PJ_QUOTE_IMAGE_HERO = '/assets/pj-academy/campus/building.jpg';
/** The longest package; the plan allows no more weeks. */
export const PJ_MAX_WEEKS = 16;

/** Everything PJ's quote reads; the page component is one. */
export interface PjQuotePricing extends PhComparePricing {
  courseFees: CiaQuoteCourse[];
  roomFees: CiaQuoteRoom[];
}

/** Courses a student usually weighs against each other, for the comparison's “同类课程” shortcut. */
export const PJ_COMPARE_COURSE_GROUPS = [
  { id: 'general', label: '综合英语', courseIds: ['basic-esl', 'intermediate-esl', 'one-on-one-esl', 'sparta-esl'] },
  { id: 'exam', label: '雅思托福', courseIds: ['ielts-foundation', 'ielts-regular', 'ielts-advanced'] },
  { id: 'business', label: '商务与托业', courseIds: ['business-english', 'esl-toeic', 'toeic-intensive'] },
] as const;

/** Room supplements are weekly (the content keeps them per 4 weeks). */
export const pjRoomMultiplier = (weeks: number): number => weeks / 4;

/** Visa extensions after a 30-day entry (one from week 5) or a 59-day entry (one from week 9), one per 4 weeks. */
export const pjVisaExtensionCount = (visaType: string, stayWeeks: number): number => {
  const free = visaType === 'tourist30' ? 4 : 8;
  return Math.max(0, Math.ceil((stayWeeks - free) / 4));
};

const formatPhp = (value: number): string => `${Math.round(value).toLocaleString('en-US')} 比索`;
const money = (value: number): number => Math.round(value * 100) / 100;
const PACKAGE_WEEKS_TEXT = PJ_PACKAGE_WEEKS.join('、');

/** One PJ student: plan, conditions and every amount the template and quote image show. */
export class PjPageStudent implements PhPageStudent {
  readonly visaOptions = SCHOOL_VISA_OPTIONS;
  readonly quotePlan: SchoolQuotePlan;
  visaType = 'tourist30';
  selectedAgeGroup: 'adult' | 'minor' = 'adult';
  /** The package price is the same for returning students, so the choice is hidden. */
  returningStudent = false;
  readonly hideReturning = true;

  constructor(private readonly pricing: PjQuotePricing) {
    this.quotePlan = new SchoolQuotePlan(
      'basic-esl', PJ_TWIN_ROOM_ID, nextQuoteSunday(), [3],
      kind => kind === 'course'
        ? pricing.courseFees.map(option => ({ id: option.id, name: option.name, details: option.schedule }))
        : pricing.roomFees.map(option => ({ id: option.id, name: option.name, details: option.note })),
      (kind, row) => this.rowPrice(kind, row),
      PJ_MAX_WEEKS, true, false,
    );
  }

  /** A course row is a whole package (its own length); a room row is the weekly supplement. */
  private rowPrice(kind: QuotePlanKind, row: QuotePlanRow): number {
    if (kind === 'room') return (this.pricing.roomFees.find(item => item.id === row.optionId)?.fee ?? 0) * pjRoomMultiplier(row.weeks);
    const course = this.pricing.courseFees.find(item => item.id === row.optionId);
    // The 4-week package is the course's listed price (tuition2027), so an edited price reaches the quote.
    return row.weeks === 4 ? course?.tuition2027 ?? 0 : course?.feeByWeeks?.[String(row.weeks)] ?? 0;
  }

  // ---- checks ----------------------------------------------------------------------------------

  /** The shortest package (the comparison's week shortcut reads it). */
  minimumWeeks(): number { return PJ_PACKAGE_WEEKS[0]; }

  /** Shown right under the plan: a length or course mix the package list does not sell. */
  get courseLengthError(): string {
    const plan = this.quotePlan;
    if (plan.courses.length > 1) return 'PJ的成人课程是整段套餐价，一次报价请只选一门课程；到校后想换课，请先向顾问确认。';
    if (!PJ_PACKAGE_WEEKS.includes(plan.courseWeeks)) return `PJ的成人套餐只有${PACKAGE_WEEKS_TEXT}周的价格，请选其中一个周数。`;
    return '';
  }

  /** Extensions beyond the listed amounts (none within 16 weeks): the quote waits for the school. */
  private get visaStepError(): string {
    if (this.longTermVisa) return '';
    const steps = this.visaSteps.length;
    return this.visaExtensionCount > steps
      ? '这个停留时间要续签的次数超出了已列出的续签费用，请先联系顾问确认后再报价。'
      : '';
  }

  get quoteError(): string {
    if (!this.visaOptions.some(option => option.value === this.visaType)) return '请选择有效的签证类型。';
    return this.quotePlan.error || this.courseLengthError || this.visaStepError;
  }

  // ---- school payment ---------------------------------------------------------------------------

  readonly registration = 0;
  get tuition(): number { return money(this.quotePlan.total('course')); }
  get accommodation(): number { return money(this.quotePlan.total('room')); }
  readonly peakWeeks = 0;
  readonly seasonalSurcharge = 0;
  get quoteUsd(): number { return Math.max(0, money(this.tuition + this.accommodation - this.promotionDiscountTotal)); }

  /** A dated percentage offer (the December 2026 one) for this arrival Sunday; never applied to the local fees. */
  private get appliedOffer(): CiaPromotionRule | undefined {
    const start = this.quotePlan.startDate;
    return this.pricing.promotions.find(rule => rule.enabled && rule.discountType === 'percentage'
      && !!rule.arrivalStart && !!rule.arrivalEnd && rule.arrivalStart <= start && start <= rule.arrivalEnd);
  }

  get promotionDiscountTotal(): number {
    const rule = this.appliedOffer;
    if (!rule) return 0;
    const base = rule.appliesTo === 'tuition' ? this.tuition
      : rule.appliesTo === 'accommodation' ? this.accommodation : this.tuition + this.accommodation;
    return money(base * rule.discountValue / 100);
  }

  get discountNames(): string { return this.appliedOffer?.name ?? ''; }

  get paymentLines(): SchoolPaymentLine[] {
    const rule = this.appliedOffer;
    return rule
      ? [{ icon: '惠', label: rule.name, value: -this.promotionDiscountTotal, note: rule.description, promotionKey: rule.id }]
      : [];
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }
  get minorNote(): string {
    return 'PJ的成人ESL套餐面向大学生和在职成人；带孩子的家庭和独自参加的孩子请看下方的亲子营和青少年营，或先向顾问确认。';
  }

  // ---- local fees -------------------------------------------------------------------------------

  private get longTermVisa(): boolean { return !['tourist30', 'tourist59'].includes(this.visaType); }

  get visaExtensionCount(): number {
    return this.longTermVisa ? 0 : pjVisaExtensionCount(this.visaType, this.quotePlan.stayWeeks);
  }

  private rule(id: string): CiaLocalFeeRule | undefined {
    return this.pricing.localFeeRules.find(item => item.id === id && item.enabled);
  }

  /** The school's extension amounts in order: a 59-day entry starts from the second one. */
  private get visaSteps(): number[] {
    const rule = this.rule('visa-extension');
    return (this.visaType === 'tourist30' ? rule?.rates : rule?.tourist59Rates) ?? [];
  }

  get localFees(): SchoolLocalFee[] {
    const plan = this.quotePlan;
    const longTerm = this.longTermVisa;
    const longTermNote = `${this.visaLabel}相关费用暂按0估算，是否免收请由顾问向学校确认，以学校最新政策为准。`;
    const extensions = this.visaExtensionCount;
    const create = (id: string, quantity: number, note?: string, total?: number, unitLabel?: string): SchoolLocalFee[] => {
      const rule = this.rule(id);
      if (!rule) return [];
      const unit = unitLabel ?? (rule.periodWeeks ? `${formatPhp(rule.amount)}／周` : `${formatPhp(rule.amount)}／次`);
      return [{
        item: rule.name, unitLabel: unit, quantity, total: total ?? rule.amount * quantity, note: note ?? rule.note,
        ...(longTerm && note === longTermNote ? { waived: true } : {}),
      }];
    };

    const steps = this.visaSteps;
    const visaTotal = longTerm ? 0 : steps.slice(0, extensions).reduce((sum, amount) => sum + amount, 0);
    const entry = this.visaType === 'tourist30' ? '30天' : '59天';
    const visaNote = longTerm ? longTermNote
      : `${extensions ? `按${entry}入境预估，本次${extensions}次` : `按${entry}入境预估，本次无需续签`}；${this.rule('visa-extension')?.note ?? ''}`;

    // Utilities and the deposit are for residence weeks only; the hotel includes utilities and keeps its own deposit.
    const residenceRows = plan.rooms.filter(row => PJ_RESIDENCE_ROOM_IDS.includes(row.optionId));
    const residenceWeeks = plan.weekStarts(residenceRows).length;

    return [
      ...create('ssp-ecard', longTerm ? 0 : 1, longTerm ? longTermNote : undefined),
      ...create('acr-i-card', !longTerm && extensions > 0 ? 1 : 0, longTerm ? longTermNote : undefined),
      ...create('visa-extension', extensions, visaNote, visaTotal, '按停留周数'),
      ...(residenceWeeks ? create('utilities', residenceWeeks) : []),
      ...create('deposit', residenceWeeks ? 1 : 0),
    ];
  }
}

export class PjQuote extends PhSchoolQuote<PjPageStudent> {
  constructor(pricing: PjQuotePricing) {
    super(pricing, {
      createStudent: () => new PjPageStudent(pricing),
      headingPrefix: 'PJ',
      image: { schoolCode: 'PJ', schoolName: '菲律宾宿务PJ Academy语言学校', filePrefix: 'PJ', heroSrc: PJ_QUOTE_IMAGE_HERO },
      priceMultiplier: pjRoomMultiplier,
      expandTotalNote: true,
      layoutVersion: 2,
    });
  }

  /** The package includes registration for every student, so the line never counts paid students. */
  protected override get registrationBaseNote(): string { return '套餐价已含注册费'; }
  override get registrationNote(): string { return this.registrationBaseNote; }
}

export class PjPlanComparison extends PhPlanComparison<PjPageStudent> {
  constructor(pricing: PjQuotePricing, conditions: () => PjPageStudent) {
    super(pricing, conditions, {
      createStudent: () => new PjPageStudent(pricing),
      copyConditions: (from, to) => {
        to.visaType = from.visaType;
        to.selectedAgeGroup = from.selectedAgeGroup;
      },
      heading: 'PJ 方案对比报价',
      courseGroups: PJ_COMPARE_COURSE_GROUPS,
      peakRate: () => 0,
      layoutVersion: 2,
    });
  }
}

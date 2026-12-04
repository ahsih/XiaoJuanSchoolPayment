// Clark TALK Academy on the shared Philippine school quote and plan comparison. TALK's prices (2026-09 price list),
// whole-room family rooms, course-length rules and local fees are calculated here per student; the template's
// PhSchoolQuote and PhPlanComparison only add students up and lay out the result. Keep this file free of Angular,
// DOM and storage access, so the WeChat mini program can bundle it later.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, QuotePlanKind, QuotePlanRow, SchoolQuotePlan } from '../../../components/school-quote-plan';
import type { CiaLocalFeeRule, CiaPromotionRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { PhComparePricing, PhPlanComparison } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhExtraChoice, PhPageStudent } from '../school-page/ph-school-profile';
import {
  TALK_CHRISTMAS_RULE_ID,
  TALK_EIGHT_WEEK_COURSE_IDS,
  TALK_EXAM_COURSE_IDS,
  TALK_FAMILY_MEALS_FROM,
  TALK_FAMILY_ROOM_EXTRA_BEDS,
  TALK_FAMILY_SHARE_ROOM_ID,
  TALK_HALF_PRICE_RULE_ID,
  TALK_NO_ONE_WEEK_COURSE_IDS,
  TALK_RETURNING_RULE_ID,
  TALK_WALK_IN_ROOM_ID,
} from './talk-content-config';

export const TALK_QUOTE_IMAGE_HERO = '/assets/talk/campus/team.jpg';

/** Everything TALK's quote reads; the page component is one. */
export interface TalkQuotePricing extends PhComparePricing {
  courseFees: CiaQuoteCourse[];
  roomFees: CiaQuoteRoom[];
  shortTermPriceRatios: Record<string, number>;
}

/** Courses a student usually weighs against each other, for the comparison's “同类课程” shortcut. */
export const TALK_COMPARE_COURSE_GROUPS = [
  { id: 'one-on-one', label: '一对一课程', courseIds: ['talk4', 'talk6', 'senior'] },
  { id: 'hybrid', label: '一对一加小组课', courseIds: ['talk4-hybrid', 'talk6-hybrid'] },
  { id: 'exam-business', label: '考试与商务', courseIds: ['toeic', 'ielts', 'business'] },
] as const;

/** Courses are priced in proportion to their weeks (the 1-week column is a quarter of 4 weeks). */
export const talkCourseMultiplier = (weeks: number): number => weeks / 4;
/** Rooms: 1–3 weeks are 45/65/85% of 4 weeks (price list); 4 weeks and longer are proportional. */
export const talkRoomMultiplier = (weeks: number, ratios: Record<string, number>): number => ratios[String(weeks)] ?? weeks / 4;

/** Visa extensions after a 30-day entry (one from week 5) or a 59-day entry (one from week 9), one per 4 weeks. */
export const talkVisaExtensionCount = (visaType: string, stayWeeks: number): number => {
  const free = visaType === 'tourist30' ? 4 : 8;
  return Math.max(0, Math.ceil((stayWeeks - free) / 4));
};

const formatPhp = (value: number): string => `${Math.round(value).toLocaleString('en-US')} 比索`;
const money = (value: number): number => Math.round(value * 100) / 100;

/** The weekly utilities row each room uses; walk-in students pay none. */
const UTILITIES_BY_ROOM: Readonly<Record<string, string>> = {
  single: 'utilities-single-family',
  family2: 'utilities-single-family',
  family3: 'utilities-single-family',
  family4: 'utilities-single-family',
  [TALK_FAMILY_SHARE_ROOM_ID]: 'utilities-single-family',
  double: 'utilities-double',
  'triple-teacher': 'utilities-triple-teacher',
  quad: 'utilities-quad',
};
const UTILITY_FEE_IDS = ['utilities-single-family', 'utilities-double', 'utilities-triple-teacher', 'utilities-quad'];

const isFamilyRoom = (roomId: string): boolean => roomId in TALK_FAMILY_ROOM_EXTRA_BEDS || roomId === TALK_FAMILY_SHARE_ROOM_ID;

/**
 * The school offer a student picks under 学生情况. A student who meets both offers' conditions may use both
 * (user decision 2026-12-04): the free week comes off first, then the paid weeks' tuition is halved.
 */
export type TalkSchoolOffer = 'none' | 'half-price' | 'christmas' | 'both';
const OFFER_NONE = { value: 'none', label: '不使用' };
const OFFER_HALF = { value: 'half-price', label: '2026下半年学费半价（需配合学校社群推广）' };
const OFFER_CHRISTMAS = { value: 'christmas', label: '圣诞节多送1周课程和住宿' };
const OFFER_BOTH = { value: 'both', label: '两项同时用：多送1周 + 学费半价' };
/** Fixed arrays, so the select keeps the same option objects between checks. */
const OFFER_OPTION_SETS = {
  both: [OFFER_NONE, OFFER_HALF, OFFER_CHRISTMAS, OFFER_BOTH],
  half: [OFFER_NONE, OFFER_HALF],
  christmas: [OFFER_NONE, OFFER_CHRISTMAS],
} as const;

interface TalkAppliedOffer { rule: CiaPromotionRule; amount: number; detail: string }

/** One TALK student: plan, conditions and every amount the template and quote image show. */
export class TalkPageStudent implements PhPageStudent {
  readonly visaOptions = SCHOOL_VISA_OPTIONS;
  readonly quotePlan: SchoolQuotePlan;
  visaType = 'tourist59';
  selectedAgeGroup: 'adult' | 'minor' = 'adult';
  returningStudent = false;
  schoolOffer: TalkSchoolOffer = 'none';
  readonly extraChoices: readonly PhExtraChoice[];

  constructor(private readonly pricing: TalkQuotePricing) {
    this.quotePlan = new SchoolQuotePlan(
      'talk4', 'double', nextQuoteSunday(), [1, 2, 3],
      kind => kind === 'course'
        ? pricing.courseFees.map(option => ({ id: option.id, name: option.name, details: option.schedule }))
        : pricing.roomFees.map(option => ({ id: option.id, name: option.name, details: option.note })),
      (kind, row) => this.rowPrice(kind, row),
    );
    const student = this;
    const offer: PhExtraChoice = {
      label: '学校优惠',
      get options() { return student.offerOptions; },
      get visible() { return student.offerOptions.length > 1; },
      inComparison: false,
      get note() { return student.offerNote; },
      get value() { return student.schoolOffer; },
      set value(value: unknown) { student.schoolOffer = value as TalkSchoolOffer; },
    };
    this.extraChoices = [offer];
  }

  private rowPrice(kind: QuotePlanKind, row: QuotePlanRow): number {
    return kind === 'course'
      ? (this.pricing.courseFees.find(item => item.id === row.optionId)?.tuition2027 ?? 0) * talkCourseMultiplier(row.weeks)
      : (this.pricing.roomFees.find(item => item.id === row.optionId)?.fee ?? 0) * talkRoomMultiplier(row.weeks, this.pricing.shortTermPriceRatios);
  }

  // ---- checks ----------------------------------------------------------------------------------

  minimumWeeks(courseId: string): number {
    if (TALK_EIGHT_WEEK_COURSE_IDS.includes(courseId)) return 8;
    return TALK_NO_ONE_WEEK_COURSE_IDS.includes(courseId) ? 2 : 1;
  }

  private courseName(id: string): string { return this.pricing.courseFees.find(item => item.id === id)?.name ?? '这门课程'; }

  /** Shown right under the plan: a course length the price list does not sell. */
  get courseLengthError(): string {
    for (const row of this.quotePlan.courses) {
      if (TALK_EIGHT_WEEK_COURSE_IDS.includes(row.optionId) && row.weeks !== 8) return `${this.courseName(row.optionId)}只开8周，请把这门课设为8周。`;
      if (TALK_NO_ONE_WEEK_COURSE_IDS.includes(row.optionId) && row.weeks < 2) return `${this.courseName(row.optionId)}不能只报1周，请选2周或以上。`;
    }
    return '';
  }

  get quoteError(): string {
    if (!this.visaOptions.some(option => option.value === this.visaType)) return '请选择有效的签证类型。';
    return this.quotePlan.error || this.courseLengthError;
  }

  /** Family-room nights before 2027-01-03 have no meals (the school's website): food is paid outside the total. */
  get extraPaymentNote(): string {
    return this.quotePlan.rooms.some(row => isFamilyRoom(row.optionId) && row.startDate < TALK_FAMILY_MEALS_FROM)
      ? '家庭房2027年1月3日前的住宿不含餐，餐费自理；从1月3日起含工作日三餐，房费不变。'
      : '';
  }

  // ---- school offers ------------------------------------------------------------------------------

  private get courseStart(): string { return this.quotePlan.courses[0]?.startDate ?? ''; }

  /** An offer can be picked when its rule is on and the course starts on one of its Sundays. */
  private offerRuleFor(id: string): CiaPromotionRule | undefined {
    const rule = this.enabledRule(id);
    const start = this.courseStart;
    if (!rule || !start) return undefined;
    if (rule.arrivalStart && start < rule.arrivalStart) return undefined;
    if (rule.arrivalEnd && start > rule.arrivalEnd) return undefined;
    return rule;
  }

  get offerOptions(): ReadonlyArray<{ value: unknown; label: string }> {
    const half = !!this.offerRuleFor(TALK_HALF_PRICE_RULE_ID);
    const christmas = !!this.offerRuleFor(TALK_CHRISTMAS_RULE_ID);
    if (half && christmas) return OFFER_OPTION_SETS.both;
    if (half) return OFFER_OPTION_SETS.half;
    return christmas ? OFFER_OPTION_SETS.christmas : [OFFER_NONE];
  }

  private get wantsHalfPrice(): boolean { return this.schoolOffer === 'half-price' || this.schoolOffer === 'both'; }
  private get wantsChristmas(): boolean { return this.schoolOffer === 'christmas' || this.schoolOffer === 'both'; }
  /** The weeks the student pays for: the Christmas free week is not one of them. */
  private get paidCourseWeeks(): number { return this.quotePlan.courseWeeks - (this.wantsChristmas ? 1 : 0); }

  /** Why a picked offer does not apply yet, or '' when it does (or none is picked). */
  private get offerProblem(): string {
    const plan = this.quotePlan;
    if (this.wantsChristmas) {
      const rule = this.offerRuleFor(TALK_CHRISTMAS_RULE_ID);
      if (!rule) return '这个入学日期不在圣诞节优惠的开课日期内。';
      if (plan.courses.some(row => TALK_EIGHT_WEEK_COURSE_IDS.includes(row.optionId))) return '实习和咖啡师课程只开8周，不参加圣诞节多送1周。';
      if (plan.courseWeeks < rule.minimumCourseWeeks) return '圣诞节优惠要报至少2周，再送1周：请把课程设为3周或以上（含送的1周）。';
    }
    if (this.wantsHalfPrice) {
      const rule = this.offerRuleFor(TALK_HALF_PRICE_RULE_ID);
      if (!rule) return '这个入学日期不在学费半价的报价范围内。';
      if (this.paidCourseWeeks < rule.minimumCourseWeeks) {
        return this.wantsChristmas
          ? `学费半价要报至少${rule.minimumCourseWeeks}周课程，不含圣诞节送的1周：请把课程设为${rule.minimumCourseWeeks + 1}周或以上。`
          : `学费半价要报至少${rule.minimumCourseWeeks}周课程。`;
      }
      if (!plan.rooms.length || plan.rooms.some(row => row.optionId === TALK_WALK_IN_ROOM_ID)) return '学费半价要住学校宿舍，走读不参加。';
    }
    return '';
  }

  private get offerNote(): string {
    const problem = this.offerProblem;
    if (problem) return problem;
    const weeks = this.quotePlan.courseWeeks;
    const promotion = '在校期间配合学校每两周一次的社群推广，具体方式以学校安排为准';
    if (this.schoolOffer === 'half-price') return `${promotion}；只减学费，住宿不打折。`;
    if (this.schoolOffer === 'christmas') return `周数含送的1周：付${weeks - 1}周，学${weeks}周；免费那周照常交到校学杂费。`;
    if (this.schoolOffer === 'both') return `周数含送的1周：付${weeks - 1}周，学${weeks}周，付费的${weeks - 1}周学费5折，住宿不打折；免费那周照常交到校学杂费。${promotion}。`;
    return '条件见上方“学校优惠”；两项条件都符合的可以同时用。';
  }

  /** What one week of course and room is worth when the student pays one week fewer (1–3-week room rates included). */
  private freeWeekValue(kind: QuotePlanKind): number {
    const rows = this.quotePlan.rows(kind);
    const paidWeeks = this.quotePlan.courseWeeks - 1;
    if (!rows.length || paidWeeks < 1) return 0;
    const tier = paidWeeks >= 4 ? 4 : paidWeeks;
    const paid = rows.reduce((sum, row, index) => {
      const weeks = index === rows.length - 1 ? row.weeks - 1 : row.weeks;
      return sum + Math.round(this.rowPrice(kind, { ...row, weeks: tier }) / tier * weeks * 100) / 100;
    }, 0);
    return money(this.quotePlan.total(kind) - paid);
  }

  /** The free week first, then half of the tuition still paid, so stacking halves only the paid weeks. */
  get appliedOffers(): TalkAppliedOffer[] {
    if (this.schoolOffer === 'none' || this.offerProblem) return [];
    const offers: TalkAppliedOffer[] = [];
    let paidTuition = this.tuition;
    const christmas = this.wantsChristmas ? this.offerRuleFor(TALK_CHRISTMAS_RULE_ID) : undefined;
    if (christmas) {
      const courseValue = this.freeWeekValue('course');
      const amount = money(courseValue + this.freeWeekValue('room'));
      const weeks = this.quotePlan.courseWeeks;
      if (amount > 0) offers.push({ rule: christmas, amount, detail: `付${weeks - 1}周，学${weeks}周` });
      paidTuition = money(paidTuition - courseValue);
    }
    const half = this.wantsHalfPrice ? this.offerRuleFor(TALK_HALF_PRICE_RULE_ID) : undefined;
    if (half) {
      const detail = christmas ? `付费的${this.paidCourseWeeks}周学费5折` : '学费5折';
      offers.push({ rule: half, amount: money(paidTuition * half.discountValue / 100), detail });
    }
    return offers;
  }

  // ---- school payment ---------------------------------------------------------------------------

  private enabledRule(id: string): CiaPromotionRule | undefined {
    return this.pricing.promotions.find(rule => rule.id === id && rule.enabled);
  }

  get registration(): number {
    return this.returningStudent && !!this.enabledRule(TALK_RETURNING_RULE_ID) ? 0 : this.pricing.registrationFee;
  }

  get tuition(): number { return money(this.quotePlan.total('course')); }
  get accommodation(): number { return money(this.quotePlan.total('room')); }
  readonly peakWeeks = 0;
  readonly seasonalSurcharge = 0;
  get promotionDiscountTotal(): number { return money(this.appliedOffers.reduce((sum, item) => sum + item.amount, 0)); }
  get discountNames(): string { return this.appliedOffers.map(item => item.rule.name).join('、'); }

  get quoteUsd(): number {
    return Math.max(0, money(this.registration + this.tuition + this.accommodation - this.promotionDiscountTotal));
  }

  get paymentLines(): SchoolPaymentLine[] {
    return this.appliedOffers.map(({ rule, amount, detail }) => ({
      icon: '惠', label: rule.name, value: -amount, note: `${detail}；${rule.description}`, promotionKey: rule.id,
    }));
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }
  get minorNote(): string {
    return 'Hybrid J小组按7–15岁分组。未成年人入学和陪同要求请先向顾问确认。';
  }

  // ---- local fees -------------------------------------------------------------------------------

  private get longTermVisa(): boolean { return !['tourist30', 'tourist59'].includes(this.visaType); }

  get visaExtensionCount(): number {
    return this.longTermVisa ? 0 : talkVisaExtensionCount(this.visaType, this.quotePlan.stayWeeks);
  }

  private rule(id: string): CiaLocalFeeRule | undefined {
    return this.pricing.localFeeRules.find(item => item.id === id && item.enabled);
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

    const visaRule = this.rule('visa-extension');
    const steps = (this.visaType === 'tourist30' ? visaRule?.rates : visaRule?.tourist59Rates) ?? [visaRule?.amount ?? 0];
    const visaTotal = longTerm ? 0
      : Array.from({ length: extensions }, (_, index) => steps[index] ?? steps.at(-1) ?? 0).reduce((sum, amount) => sum + amount, 0);
    const entry = this.visaType === 'tourist30' ? '30天' : '59天';
    const visaNote = longTerm ? longTermNote
      : `${extensions ? `按${entry}入境预估，本次${extensions}次` : `按${entry}入境预估，本次无需续签`}；${visaRule?.note ?? ''}`;

    // Weekly utilities by room type; a student who changes rooms pays each room's weeks.
    const utilities = UTILITY_FEE_IDS.flatMap(id => {
      const weeks = plan.weekStarts(plan.rooms.filter(row => UTILITIES_BY_ROOM[row.optionId] === id)).length;
      return weeks ? create(id, weeks) : [];
    });

    const higherDeposit = plan.rooms.some(row => isFamilyRoom(row.optionId))
      || plan.courses.some(row => TALK_EXAM_COURSE_IDS.includes(row.optionId));
    const studentIdNote = this.returningStudent ? '老学员免收学生证费。' : undefined;

    return [
      ...create('ssp', longTerm ? 0 : 1, longTerm ? longTermNote : undefined),
      ...create('acr-i-card', !longTerm && extensions > 0 ? 1 : 0, longTerm ? longTermNote : undefined),
      ...create('visa-extension', extensions, visaNote, visaTotal, visaRule ? '按停留周数' : undefined),
      ...utilities,
      ...create(higherDeposit ? 'deposit-family-exam' : 'deposit', 1),
      ...create('student-id', this.returningStudent ? 0 : 1, studentIdNote),
    ];
  }
}

/** Family members who share a family room need a family member in the same quote who books the whole room. */
export const talkFamilyShareError = (students: readonly TalkPageStudent[], group: boolean): string => {
  const sharers = students.filter(student => student.quotePlan.rooms.some(row => row.optionId === TALK_FAMILY_SHARE_ROOM_ID)).length;
  if (!sharers) return '';
  if (!group) return '“家庭房同住家人”请在多人报价里选，并由一位家人订整间家庭房。';
  const beds = students.reduce((sum, student) => sum + Math.max(0, ...student.quotePlan.rooms.map(row => TALK_FAMILY_ROOM_EXTRA_BEDS[row.optionId] ?? 0)), 0);
  if (!beds) return '“家庭房同住家人”须有一位家人在同一份报价里订整间家庭房。';
  return sharers > beds ? '同住家人比家庭房的床位多：双人家庭房可再住1人，三人家庭房2人，四人家庭房3人。' : '';
};

export class TalkQuote extends PhSchoolQuote<TalkPageStudent> {
  constructor(pricing: TalkQuotePricing) {
    super(pricing, {
      createStudent: () => new TalkPageStudent(pricing),
      headingPrefix: 'TALK',
      image: { schoolCode: 'TALK', schoolName: '菲律宾克拉克TALK语言学校', filePrefix: 'TALK', heroSrc: TALK_QUOTE_IMAGE_HERO },
      priceMultiplier: weeks => talkRoomMultiplier(weeks, pricing.shortTermPriceRatios),
      expandTotalNote: true,
      layoutVersion: 2,
    });
  }

  override get quoteError(): string {
    return super.quoteError || talkFamilyShareError(this.activeStudents, this.quoteMode === 'group');
  }
}

export class TalkPlanComparison extends PhPlanComparison<TalkPageStudent> {
  constructor(pricing: TalkQuotePricing, conditions: () => TalkPageStudent) {
    super(pricing, conditions, {
      createStudent: () => new TalkPageStudent(pricing),
      copyConditions: (from, to) => {
        to.visaType = from.visaType;
        to.selectedAgeGroup = from.selectedAgeGroup;
        to.returningStudent = from.returningStudent;
      },
      heading: 'TALK 方案对比报价',
      courseGroups: TALK_COMPARE_COURSE_GROUPS,
      peakRate: () => 0,
      layoutVersion: 2,
    });
  }
}

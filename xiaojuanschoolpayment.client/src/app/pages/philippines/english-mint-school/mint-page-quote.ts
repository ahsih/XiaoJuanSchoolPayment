// English MINT on the shared Philippine school quote and plan comparison. MINT's prices, family packages and its
// fee-by-duration local fee table are calculated here per student; the template's PhSchoolQuote and PhPlanComparison only
// add students up and lay out the result. Keep this file free of Angular, DOM and storage access, so the WeChat mini
// program can bundle it later.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, SchoolQuotePlan } from '../../../components/school-quote-plan';
import type { CiaLocalFeeRule, CiaPromotionRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { PhComparePricing, PhPlanComparison } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhExtraChoice, PhPageStudent } from '../school-page/ph-school-profile';
import { MINT_QUOTE_IMAGE_HERO } from './mint-page-content';
import {
  isMintFamilyCourse,
  MINT_FAMILY_PERIOD,
  MINT_LOCAL_FEE_WEEKS,
  MINT_LOCAL_FEES,
  MintLocalFeeWeeks,
  mintEndDate,
  mintFamilyNoCourseDeduction,
  mintFamilyOfCourse,
  MINT_2027H1_OFFER,
  MINT_SIDA_DISCOUNT,
  mintClock,
  mintTierAmount,
} from './mint-pricing';

/** The room a family package brings; its price is inside the package. */
export const MINT_FAMILY_ROOM_ID = 'family-room';
const DEFAULT_ROOM_ID = 'deluxe-twin';

/** Everything MINT's quote reads; the page component is one. */
export interface MintQuotePricing extends PhComparePricing {
  courseFees: CiaQuoteCourse[];
  roomFees: CiaQuoteRoom[];
}

export const MINT_COMPARE_COURSE_GROUPS = [
  { id: 'adult', label: '成人课程', courseIds: ['adult-esl', 'speaking-master', 'lite-esl'] },
  { id: 'family', label: '家庭项目', courseIds: ['family-one-one', 'family-one-two', 'family-two-one', 'family-two-two'] },
] as const;

/**
 * Whole price of a course or family package for `weeks` total weeks. With the school's week rows: that row, scaled by
 * the four-week price, so an employee's edited price (which changes only the four-week price) moves every length and an
 * unedited one gives the exact rows. A length the school lists no price for is 0 for a family package (待学校确认) and
 * the four-week price ÷ 4 × weeks otherwise, as for rooms (regular courses only quote 4–24 weeks anyway). The plan
 * splits the result over the rows by week.
 */
export const mintPriceForWeeks = (fourWeekPrice: number, feeByWeeks: Record<string, number> | undefined, weeks: number, packagePrice = false): number => {
  const fourWeekRow = feeByWeeks?.['4'];
  if (feeByWeeks && fourWeekRow) {
    const row = feeByWeeks[String(weeks)];
    if (row) return Math.round(row * fourWeekPrice / fourWeekRow * 100) / 100;
    if (packagePrice) return 0;
  }
  return weeks >= 4 ? fourWeekPrice * weeks / 4 : 0;
};

const formatPhp = (value: number): string => `${Math.round(value).toLocaleString('en-US')} 比索`;

/** One MINT student (or, for a family package, one whole family): plan, conditions and every amount shown. */
export class MintPageStudent implements PhPageStudent {
  readonly visaOptions = SCHOOL_VISA_OPTIONS;
  readonly quotePlan: SchoolQuotePlan;
  visaType = 'tourist30';
  selectedAgeGroup: 'adult' | 'minor' = 'adult';
  returningStudent = false;
  /** Family packages: parents who do not take classes (fixed at registration). */
  nonStudyingParents = 0;
  readonly extraChoices: readonly PhExtraChoice[];

  constructor(private readonly pricing: MintQuotePricing) {
    this.quotePlan = new SchoolQuotePlan(
      'lite-esl', DEFAULT_ROOM_ID, nextQuoteSunday(), [2, 3],
      kind => kind === 'course'
        ? pricing.courseFees.map(option => ({ id: option.id, name: option.name, details: option.schedule }))
        : [
          ...pricing.roomFees.map(option => ({ id: option.id, name: option.name, details: option.note })),
          { id: MINT_FAMILY_ROOM_ID, name: '家庭套餐房型（含在套餐价里）', details: '按家庭组合安排双床房或三人房' },
        ],
      (kind, row) => {
        if (kind === 'room') {
          const room = pricing.roomFees.find(item => item.id === row.optionId);
          return room ? mintPriceForWeeks(room.fee, undefined, row.weeks) : 0;
        }
        const course = pricing.courseFees.find(item => item.id === row.optionId);
        return course ? mintPriceForWeeks(course.tuition2027, course.feeByWeeks, row.weeks, isMintFamilyCourse(course.id)) : 0;
      },
      24,
    );
    const student = this;
    const parentOptions = [0, 1, 2].map(value => ({ value, label: value ? `${value}位家长不上课` : '家长都上课' }));
    // One fixed array per number of parents, so the select keeps the same option objects between checks.
    const optionSets = [parentOptions.slice(0, 1), parentOptions.slice(0, 2), parentOptions];
    this.extraChoices = [{
      label: '不上课的家长',
      get options() { return optionSets[student.family?.parents ?? 0]; },
      get visible() { return student.isFamily; },
      get note() { return student.isFamily ? '每位不上课的家长按周数减免，须报名时确定，之后不能恢复或转让课程。' : ''; },
      inComparison: false,
      get value() { return student.nonStudyingParents; },
      set value(next: unknown) { student.nonStudyingParents = Number(next) || 0; },
    }];
  }

  // ---- what is quoted ---------------------------------------------------------------------------

  get isFamily(): boolean { return this.quotePlan.courses.some(row => isMintFamilyCourse(row.optionId)); }
  get family() { return mintFamilyOfCourse(this.quotePlan.courses[0]?.optionId ?? ''); }
  get hideReturning(): boolean { return this.isFamily; }
  get hideAgeGroup(): boolean { return this.isFamily; }

  /** A family package brings its own room; leaving it brings back the standard twin room (template hook). */
  planOptionChanged(): void {
    const family = this.isFamily;
    for (const row of this.quotePlan.rooms) {
      if (family) row.optionId = MINT_FAMILY_ROOM_ID;
      else if (row.optionId === MINT_FAMILY_ROOM_ID) row.optionId = DEFAULT_ROOM_ID;
    }
    if (!family) this.nonStudyingParents = 0;
    else this.nonStudyingParents = Math.min(this.nonStudyingParents, this.family?.parents ?? 0);
  }

  minimumWeeks(_courseId: string): number { return 0; }

  get courseLengthError(): string {
    const plan = this.quotePlan;
    const weeks = plan.courseWeeks;
    if (this.isFamily) {
      const ids = new Set(plan.courses.map(row => row.optionId));
      if (ids.size !== 1 || plan.courses.some(row => !isMintFamilyCourse(row.optionId))) return '家庭项目整段只能选同一个家庭组合，不能和其他课程拼接。';
      if (plan.rooms.some(row => row.optionId !== MINT_FAMILY_ROOM_ID)) return '家庭项目的房间含在套餐里，住宿请选“家庭套餐房型”。';
      const family = this.family;
      const course = this.pricing.courseFees.find(item => item.id === plan.courses[0].optionId);
      if (!course?.feeByWeeks?.[String(weeks)]) {
        return family?.id === 'two-one' && weeks > 4
          ? '2位家长＋1位孩子的6–12周价格待学校确认，暂不能生成报价，请联系顾问向学校询价。'
          : '家庭项目可选2、3、4、6、8、10、12周，请改选周数。';
      }
      const start = plan.startDate;
      if (start < MINT_FAMILY_PERIOD.start || mintEndDate(start, weeks) > MINT_FAMILY_PERIOD.end) {
        return '家庭项目须完整安排在2026年12月1日至2027年2月28日之间。';
      }
      return '';
    }
    if (plan.rooms.some(row => row.optionId === MINT_FAMILY_ROOM_ID)) return '“家庭套餐房型”只用于家庭项目，请改选其他房型。';
    if (!MINT_LOCAL_FEE_WEEKS.includes(weeks as MintLocalFeeWeeks)) return '常规课程可报4、8、12、16、20、24周；其他周数请联系顾问。';
    return '';
  }

  get quoteError(): string {
    if (!this.visaOptions.some(option => option.value === this.visaType)) return '请选择有效的签证类型。';
    if (!this.isFamily && this.visaType === 'tourist59') return '学校的学杂费表按30天入境签证列出；59天签证的续签费用待学校确认，请联系顾问。';
    return this.quotePlan.error || this.courseLengthError;
  }

  get minorNote(): string {
    return '未成年人可报 Junior ESL（Pre-A1–B1）；门禁22:00，18:00后外出须有成年人同行。6至14岁的孩子也可以和家长一起报冬季家庭项目。';
  }

  // ---- school payment ---------------------------------------------------------------------------

  get registration(): number {
    if (this.isFamily || this.returningStudent) return 0;
    return this.pricing.registrationFee;
  }

  get registrationNote(): string | undefined {
    return this.isFamily ? '家庭套餐总价已含每个家庭500美元预订定金，不另收注册费' : undefined;
  }

  get tuition(): number { return this.quotePlan.total('course'); }
  get accommodation(): number { return this.isFamily ? 0 : this.quotePlan.total('room'); }
  readonly peakWeeks = 0;
  readonly seasonalSurcharge = 0;

  get parentDeduction(): number {
    if (!this.isFamily || !this.family) return 0;
    return Math.min(this.nonStudyingParents, this.family.parents) * mintFamilyNoCourseDeduction(this.quotePlan.courseWeeks);
  }

  /**
   * The 2027 first-half offer rule `id` when this plan qualifies: an enabled rule, only its courses (never a family
   * package), and the first class week inside its Sunday arrival window. The base tier comes from the student's own
   * total course weeks; the Deluxe Twin tier from the weeks in a Deluxe Twin only (user decision 2026-12-04: in a
   * mixed stay only the twin period counts).
   */
  private offerRule(id: string): CiaPromotionRule | undefined {
    const rule = this.pricing.promotions.find(item => item.id === id && item.enabled);
    const plan = this.quotePlan;
    if (!rule || this.isFamily || !plan.courses.length || plan.courseWeeks < (rule.minimumCourseWeeks || 0)) return undefined;
    if (rule.eligibleCourseIds?.length && plan.courses.some(row => !rule.eligibleCourseIds!.includes(row.optionId))) return undefined;
    const start = plan.courses.map(row => row.startDate).sort()[0] ?? '';
    if (!start || (rule.arrivalStart && start < rule.arrivalStart) || (rule.arrivalEnd && start > rule.arrivalEnd)) return undefined;
    return rule;
  }

  /** Weeks the offer's tier counts: room weeks in the rule's rooms, or the total course weeks. */
  private offerWeeks(rule: CiaPromotionRule): number {
    const rooms = rule.eligibleRoomIds;
    if (!rooms?.length) return this.quotePlan.courseWeeks;
    return this.quotePlan.rooms.filter(row => rooms.includes(row.optionId)).reduce((sum, row) => sum + row.weeks, 0);
  }

  private offerLines(): SchoolPaymentLine[] {
    const weeks = this.quotePlan.courseWeeks;
    return [MINT_2027H1_OFFER.baseId, MINT_2027H1_OFFER.twinId].flatMap(id => {
      const rule = this.offerRule(id);
      const counted = rule ? this.offerWeeks(rule) : 0;
      const amount = rule ? mintTierAmount(rule.discountTiers, counted) : 0;
      if (!rule || amount <= 0) return [];
      const twin = id === MINT_2027H1_OFFER.twinId;
      return [{
        icon: '减', label: rule.name, value: -amount, promotionKey: rule.id,
        note: twin ? `住标准双人间（Deluxe Twin）${counted}周` : `2027/01/04–06/18入学，按${weeks}周减免学费和住宿费`,
      }];
    });
  }

  /**
   * 思达启航 discount: its rate on the full course and room fees, before the school's offers, while today is not after
   * its registration end. Regular courses only; a family package never gets it.
   */
  get sidaDiscount(): number {
    const rule = this.pricing.promotions.find(item => item.id === MINT_SIDA_DISCOUNT.id && item.enabled);
    const plan = this.quotePlan;
    if (!rule || this.isFamily || !plan.courses.length) return 0;
    if (rule.registrationEnd && mintClock.today() > rule.registrationEnd) return 0;
    if (rule.eligibleCourseIds?.length && plan.courses.some(row => !rule.eligibleCourseIds!.includes(row.optionId))) return 0;
    return Math.round((this.tuition + this.accommodation) * rule.discountValue) / 100;
  }

  private sidaLines(): SchoolPaymentLine[] {
    const amount = this.sidaDiscount;
    const rule = this.pricing.promotions.find(item => item.id === MINT_SIDA_DISCOUNT.id);
    return amount > 0 && rule ? [{ icon: '折', label: rule.name, value: -amount, note: rule.description, promotionKey: rule.id }] : [];
  }

  /** Dollars off from the 2027 first-half offer (base and Deluxe Twin together). */
  get offerDiscount(): number { return this.offerLines().reduce((sum, line) => sum - line.value, 0); }

  get promotionDiscountTotal(): number { return this.parentDeduction + this.sidaDiscount + this.offerDiscount; }
  get discountNames(): string {
    return [...(this.parentDeduction ? ['家长不上课减免'] : []), ...this.sidaLines().map(line => line.label), ...this.offerLines().map(line => line.label)].join('、');
  }

  get quoteUsd(): number { return Math.max(0, this.registration + this.tuition + this.accommodation - this.promotionDiscountTotal); }

  get paymentLines(): SchoolPaymentLine[] {
    const lines = [...this.sidaLines(), ...this.offerLines()];
    if (!this.parentDeduction) return lines;
    const each = mintFamilyNoCourseDeduction(this.quotePlan.courseWeeks);
    return [{
      icon: '减', label: '家长不上课减免', value: -this.parentDeduction,
      note: `${this.nonStudyingParents}位家长不上课，每位减${each}美元；报名时确定，之后不能恢复、追加或转让课程`,
    }, ...lines];
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }

  // ---- local fees -------------------------------------------------------------------------------

  private get longTermVisa(): boolean { return !['tourist30', 'tourist59'].includes(this.visaType); }

  private rule(id: string): CiaLocalFeeRule | undefined {
    return this.pricing.localFeeRules.find(item => item.id === id);
  }

  /**
   * The school's local fee table for the quoted length (4–24 weeks), row by row; ACR I-Card comes with the first visa
   * extension (8 weeks on). A long-term visa leaves the visa rows at 0 until the school confirms. Family packages already
   * include these fees.
   */
  get localFees(): SchoolLocalFee[] {
    if (this.isFamily) {
      return [{ item: '家庭套餐已含当地费用', unitLabel: '套餐内', quantity: 1, total: 0, note: 'SSP、签证延期、ACR I-Card（如适用）、教材、水电管理和机场接机都含在家庭套餐里，不另收' }];
    }
    const weeks = this.quotePlan.courseWeeks as MintLocalFeeWeeks;
    if (!MINT_LOCAL_FEE_WEEKS.includes(weeks)) return [];
    const longTerm = this.longTermVisa;
    const longTermNote = `${this.visaLabel}相关费用暂按0估算，是否免收请由顾问向学校确认，以学校最新政策为准。`;
    const visaRows = new Set(['visa', 'ssp', 'ssp-e-card', 'acr']);
    return MINT_LOCAL_FEES.flatMap(row => {
      const configured = this.rule(row.id);
      if (configured && !configured.enabled) return [];
      const amount = row.amounts[weeks];
      const waived = longTerm && visaRows.has(row.id);
      const total = waived ? 0 : amount;
      return [{
        item: configured?.name ?? row.name,
        unitLabel: `${weeks}周学校表格`,
        quantity: total > 0 ? 1 : 0,
        total,
        note: waived ? longTermNote : configured?.note ?? row.note,
        ...(waived ? { waived: true } : {}),
      }];
    });
  }
}

export class MintQuote extends PhSchoolQuote<MintPageStudent> {
  constructor(pricing: MintQuotePricing) {
    super(pricing, {
      createStudent: () => new MintPageStudent(pricing),
      headingPrefix: 'English MINT ',
      image: { schoolCode: 'MINT', schoolName: '菲律宾薄荷岛English MINT International Academy', filePrefix: 'English-MINT', heroSrc: MINT_QUOTE_IMAGE_HERO },
      priceMultiplier: weeks => weeks / 4,
      optionalFeeItems: students => students.some(student => !student.isFamily) ? [
        { label: '教材费', amount: '按实际购买', cnyAmount: '未计入预估', note: '普通课程教材费未列入学校学杂费表。' },
        { label: '离校送机或码头送站', amount: `机场${formatPhp(500)}／码头${formatPhp(1200)}／人`, cnyAmount: '按实际选择', note: '离校交通不计入学杂费合计。' },
        { label: '超额用电', amount: '20比索／千瓦时', cnyAmount: '按实际使用', note: '每周基础电量20千瓦时，超出部分离校时结算。' },
      ] : [],
      layoutVersion: 2,
    });
  }

  protected override get registrationBaseNote(): string { return '一次性费用，复课生免收'; }
}

export class MintPlanComparison extends PhPlanComparison<MintPageStudent> {
  constructor(pricing: MintQuotePricing, conditions: () => MintPageStudent) {
    super(pricing, conditions, {
      createStudent: () => new MintPageStudent(pricing),
      copyConditions: (from, to) => {
        to.visaType = from.visaType;
        to.selectedAgeGroup = from.selectedAgeGroup;
        to.returningStudent = from.returningStudent;
      },
      heading: 'English MINT 方案对比报价',
      courseGroups: MINT_COMPARE_COURSE_GROUPS,
      extraNotes: () => ['常规课程可报4、8、12、16、20、24周；家庭项目是整个家庭的套餐总价，含住宿和当地费用。'],
      layoutVersion: 2,
    });
  }
}

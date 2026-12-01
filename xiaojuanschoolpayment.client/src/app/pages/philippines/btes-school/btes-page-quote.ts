// BTES on the shared Philippine school quote and plan comparison. BTES's own prices (short stays, walk-in, the two
// packages), low-season and group discounts, the 思达启航95折, the minor care fee, the 2027 peak surcharge and the local
// fees are calculated here per student; the template's PhSchoolQuote and PhPlanComparison only add students up and
// lay out the result. Keep this file free of Angular, DOM and storage access, so the WeChat mini program can bundle it.
import { SCHOOL_VISA_OPTIONS, SchoolLocalFee, SchoolPaymentLine } from '../../../components/school-group-quote';
import { nextQuoteSunday, QuotePlanRow, SchoolQuotePlan } from '../../../components/school-quote-plan';
import { associationPeakBreakdownText, calculateAssociationPeakSurcharge } from '../association-peak-surcharge';
import type { CiaLocalFeeRule, CiaPromotionRule } from '../cia-school/cia-content-config';
import type { CiaQuoteCourse, CiaQuoteRoom } from '../cia-school/cia-quote-engine';
import { textbookGroups } from '../school-textbook-estimate';
import { PhComparePricing, PhPlanComparison } from '../school-page/ph-plan-compare';
import { PhSchoolQuote } from '../school-page/ph-school-quote';
import type { PhExtraChoice, PhPageStudent } from '../school-page/ph-school-profile';
import {
  BTES_ALL_IN_ONE_COURSE_ID,
  BTES_ALL_IN_ONE_RULE_ID,
  BTES_ELECTRICITY_FEE_IDS,
  BTES_GROUP_RULE_ID,
  BTES_IELTS_COURSE_IDS,
  BTES_JUNIOR_COURSE_IDS,
  BTES_LOW_SEASON_RULE_ID,
  BTES_NO_SINGLE_COURSE_IDS,
  BTES_PACKAGE_2027_COURSE_IDS,
  BTES_PACKAGE_2027_RULE_ID,
  BTES_PACKAGE_COURSE_IDS,
  BTES_PARENT_COURSE_ID,
  BTES_RETURNING_RULE_ID,
  BTES_SIDA_RULE_ID,
  BTES_TEXTBOOK_STEPS,
  BTES_TOEIC_COURSE_IDS,
  BTES_WALK_IN_ROOM_ID,
  type BtesPeriod,
  type BtesQuoteExtension,
} from './btes-content-config';
import { BTES_QUOTE_IMAGE_HERO } from './btes-page-content';

/** A stay longer than six months needs a second SSP and the exit clearance (ECC). */
const SIX_MONTHS_DAYS = 183;

/** Everything BTES's quote reads; the page component is one. */
export interface BtesQuotePricing extends PhComparePricing {
  courseFees: CiaQuoteCourse[];
  roomFees: CiaQuoteRoom[];
  shortTermPriceRatios: Record<string, number>;
  /** BTES-only settings of the applied content document. */
  readonly btes: BtesQuoteExtension;
}

/** Courses a student usually weighs against each other, for the comparison's “同类课程” shortcut. */
export const BTES_COMPARE_COURSE_GROUPS = [
  { id: 'esl', label: 'ESL课程', courseIds: ['chill', 'speak-up', 'speak-more', 'talkative'] },
  { id: 'exam', label: '考试课程', courseIds: ['pre-ielts', 'ielts', 'pre-toeic', 'toeic'] },
  { id: 'family', label: '亲子课程', courseIds: ['junior-5-9', 'junior-10-14', BTES_PARENT_COURSE_ID] },
] as const;

type BtesGuardian = 'with-guardian' | 'alone';
const GUARDIAN_OPTIONS: ReadonlyArray<{ value: BtesGuardian; label: string }> = [
  { value: 'with-guardian', label: '家长或监护人同行' },
  { value: 'alone', label: '独自就读（8–17岁）' },
];

interface BtesExtraChoice<T> extends PhExtraChoice {
  readonly options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
}

const round = (value: number): number => Math.round(value * 100) / 100;
const slash = (value: string): string => value.replace(/-/g, '/');
const formatPhp = (value: number): string => `${Math.round(value).toLocaleString('en-US')} 比索`;
const formatUsd = (value: number): string => value.toLocaleString('en-US', { maximumFractionDigits: 2 });
const periodText = (period: BtesPeriod): string => `${slash(period.start)}–${slash(period.end)}`;
const inside = (start: string, end: string, period: BtesPeriod): boolean =>
  !!start && !!end && start >= period.start && end <= period.end;

/**
 * The price list's 1/2/3-week cells are the four-week price × 0.40/0.65/0.85, rounded to whole dollars; four weeks
 * and longer are the four-week price ÷ 4 × weeks. `tierWeeks` is the student's total-weeks tier (the shared plan
 * passes it and prorates the result to the row).
 */
export const btesTierPrice = (base: number, tierWeeks: number, ratios: Record<string, number>): number =>
  tierWeeks >= 4 ? base : Math.round(base * (ratios[String(tierWeeks)] ?? tierWeeks / 4));

/** One course type's first-four-week textbooks: 1 week 1,000, 2 weeks 1,400, 3 weeks 1,700, 4 weeks and more 2,000 pesos. */
export const btesTextbookFee = (weeks: number): number =>
  weeks <= 0 ? 0 : BTES_TEXTBOOK_STEPS[Math.min(weeks, 4) - 1];

const textbookKind = (id: string): string =>
  BTES_IELTS_COURSE_IDS.includes(id) ? 'ielts'
    : BTES_TOEIC_COURSE_IDS.includes(id) ? 'toeic'
      : id === 'business' ? 'business'
        : BTES_JUNIOR_COURSE_IDS.includes(id) ? 'junior'
          : 'esl';

/** One BTES student: plan, conditions and every amount the template and quote image show. */
export class BtesPageStudent implements PhPageStudent {
  readonly visaOptions = SCHOOL_VISA_OPTIONS;
  readonly quotePlan: SchoolQuotePlan;
  visaType = 'tourist30';
  selectedAgeGroup: 'adult' | 'minor' = 'adult';
  returningStudent = false;
  guardian: BtesGuardian = 'with-guardian';
  /** BTES's choice under 学生情况 (template: PhPageStudent.extraChoices). */
  readonly extraChoices: readonly PhExtraChoice[];

  /** `group` returns the students of the same group quote, for the three-student low-season offer. */
  constructor(private readonly pricing: BtesQuotePricing, private readonly group: () => readonly BtesPageStudent[] = () => []) {
    this.quotePlan = new SchoolQuotePlan(
      'speak-up', 'quad', nextQuoteSunday(), [1, 2, 3],
      kind => kind === 'course'
        ? pricing.courseFees.map(option => ({ id: option.id, name: option.name, details: option.schedule }))
        : pricing.roomFees.map(option => ({ id: option.id, name: option.name, details: option.note })),
      (kind, row) => this.rowPrice(kind, row),
    );
    const student = this;
    const guardian: BtesExtraChoice<BtesGuardian> = {
      label: '家长是否同行',
      options: GUARDIAN_OPTIONS,
      get visible() { return student.selectedAgeGroup === 'minor'; },
      get note() {
        return student.minorCareFee > 0
          ? `8–17岁独自就读，每4周加收${formatUsd(student.pricing.btes.minorCareFeePer4Weeks)}美元未成年人管理费；5–7岁须由家长或监护人同行。`
          : '';
      },
      get value() { return student.guardian; },
      set value(value: BtesGuardian) { student.guardian = value === 'alone' ? 'alone' : 'with-guardian'; },
    };
    this.extraChoices = [guardian];
  }

  // ---- catalogue --------------------------------------------------------------------------------

  private get btes(): BtesQuoteExtension { return this.pricing.btes; }

  private enabledRule(id: string): CiaPromotionRule | undefined {
    return this.pricing.promotions.find(rule => rule.id === id && rule.enabled);
  }

  private course(id: string): CiaQuoteCourse | undefined { return this.pricing.courseFees.find(item => item.id === id); }

  /** The package course of this plan, if one is chosen. */
  get packageCourseId(): string {
    return this.quotePlan.courses.map(row => row.optionId).find(id => BTES_PACKAGE_COURSE_IDS.includes(id)) ?? '';
  }

  get isPackage(): boolean { return !!this.packageCourseId; }
  private get isPackage2027(): boolean { return BTES_PACKAGE_2027_COURSE_IDS.includes(this.packageCourseId); }
  get walkIn(): boolean { return this.quotePlan.rooms.some(row => row.optionId === BTES_WALK_IN_ROOM_ID); }

  minimumWeeks(courseId: string): number {
    const allowed = this.btes.allowedWeeks[courseId];
    return this.course(courseId)?.minimumWeeks ?? (allowed?.length ? Math.min(...allowed) : 0);
  }

  // ---- prices -----------------------------------------------------------------------------------

  /** Price of one row at the student's total-weeks tier (the shared plan prorates it to the row's weeks). */
  private rowPrice(kind: 'course' | 'room', row: QuotePlanRow): number {
    const ratios = this.pricing.shortTermPriceRatios;
    if (kind === 'course') {
      const course = this.course(row.optionId);
      if (!course) return 0;
      if (BTES_PACKAGE_COURSE_IDS.includes(course.id)) return row.weeks === 4 ? course.tuition2027 : 0;
      if (this.walkIn) return (this.btes.walkInWeekly[course.id] ?? 0) * row.weeks;
      return btesTierPrice(course.tuition2027, row.weeks, ratios);
    }
    if (row.optionId === BTES_WALK_IN_ROOM_ID) return 0;
    const room = this.pricing.roomFees.find(item => item.id === row.optionId);
    if (!room) return 0;
    if (this.packageCourseId === BTES_ALL_IN_ONE_COURSE_ID) return 0;
    if (this.isPackage2027) return row.weeks === 4 ? this.btes.package2027RoomSupplements[room.id] ?? 0 : 0;
    return btesTierPrice(room.fee, row.weeks, ratios);
  }

  get tuition(): number { return this.quotePlan.total('course'); }
  get accommodation(): number { return this.quotePlan.total('room'); }

  // ---- checks -----------------------------------------------------------------------------------

  private courseWeeks(courseId: string): number {
    return this.quotePlan.courses.filter(row => row.optionId === courseId).reduce((sum, row) => sum + row.weeks, 0);
  }

  get courseLengthError(): string {
    for (const id of new Set(this.quotePlan.courses.map(row => row.optionId))) {
      const course = this.course(id);
      if (!course) continue;
      const weeks = this.courseWeeks(id);
      const allowed = this.btes.allowedWeeks[id];
      if (allowed?.length && !allowed.includes(weeks)) {
        return BTES_PACKAGE_COURSE_IDS.includes(id)
          ? `${course.name}固定4周；想读更久请咨询顾问。`
          : `${course.name}可报${Math.min(...allowed)}–${Math.max(...allowed)}周。`;
      }
      if (course.minimumWeeks && weeks < course.minimumWeeks) return `${course.name}须报${course.minimumWeeks}周以上。`;
    }
    return '';
  }

  /** The package rules: one row, four weeks, the right room and the whole stay inside the package period. */
  private get packageError(): string {
    const id = this.packageCourseId;
    if (!id) return '';
    const plan = this.quotePlan;
    if (plan.courses.some(row => !BTES_PACKAGE_COURSE_IDS.includes(row.optionId)) || plan.courses.length > 1 || plan.rooms.length > 1) {
      return '套餐不能和其他课程或房型分段混报，请分开报价。';
    }
    if (this.walkIn) return '套餐含住宿，不能选走读。';
    const roomId = plan.rooms[0]?.optionId ?? '';
    const start = plan.startDate;
    const end = plan.endDate;
    if (id === BTES_ALL_IN_ONE_COURSE_ID) {
      if (!this.enabledRule(BTES_ALL_IN_ONE_RULE_ID)) return 'ALL IN ONE套餐目前不开放，请选其他课程。';
      if (roomId !== 'quad') return 'ALL IN ONE套餐只能住四人房。';
      const period = this.btes.allInOnePeriod;
      if (!inside(start, end, period)) return `ALL IN ONE套餐须在${periodText(period)}之间完整就学。`;
      return '';
    }
    if (!this.enabledRule(BTES_PACKAGE_2027_RULE_ID)) return '2027套餐目前不开放，请选其他课程。';
    if (!(roomId in this.btes.package2027RoomSupplements)) return '2027套餐可住四人房，或加价升级双人房、单人房；不能选三人房。';
    if (!this.btes.package2027Periods.some(period => inside(start, end, period))) {
      return `2027套餐须在${this.btes.package2027Periods.map(periodText).join('或')}之间完整就学。`;
    }
    return '';
  }

  private get conditionError(): string {
    const ids = this.quotePlan.courses.map(row => row.optionId);
    const rooms = this.quotePlan.rooms.map(row => row.optionId);
    if (this.walkIn && rooms.some(id => id !== BTES_WALK_IN_ROOM_ID)) return '走读和住宿不能混报，请分开报价或咨询顾问。';
    if (this.selectedAgeGroup === 'adult' && ids.some(id => BTES_JUNIOR_COURSE_IDS.includes(id))) return 'Junior课程适用于5–14岁的学生，成人请选其他课程。';
    if (this.selectedAgeGroup === 'minor' && ids.includes(BTES_PARENT_COURSE_ID)) return 'Parents家长英语只给陪读家长，未成年学生请选其他课程。';
    if (ids.some(id => BTES_NO_SINGLE_COURSE_IDS.includes(id)) && rooms.includes('single')) return 'Junior儿童英语（5–9岁）和Parents家长英语不能住单人房。';
    return '';
  }

  get quoteError(): string {
    if (!this.visaOptions.some(option => option.value === this.visaType)) return '请选择有效的签证类型。';
    return this.quotePlan.error || this.courseLengthError || this.packageError || this.conditionError;
  }

  get minorNote(): string {
    return '5–9岁读Junior儿童英语，10–14岁读Junior青少年英语，15岁以上可读成人课程；5–7岁须由家长或监护人同行。8–17岁独自就读须另付未成年人管理费，到校前须交家长同意书。';
  }

  // ---- offers -----------------------------------------------------------------------------------

  /** The low-season period that holds the whole stay (courses and rooms), if any. */
  get lowSeasonPeriod(): BtesPeriod | undefined {
    const start = this.quotePlan.startDate;
    const end = this.quotePlan.endDate;
    return this.btes.lowSeasonPeriods.find(period => inside(start, end, period));
  }

  /** Students of this group quote (this one included) with the same arrival and graduation, outside the packages. */
  private get sameDateGroupSize(): number {
    const start = this.quotePlan.startDate;
    const end = this.quotePlan.endDate;
    return this.group().filter(other => !other.isPackage && other.quotePlan.startDate === start && other.quotePlan.endDate === end).length;
  }

  get groupDiscountRate(): number {
    if (this.isPackage || !this.lowSeasonPeriod || !this.enabledRule(BTES_GROUP_RULE_ID)) return 0;
    return this.sameDateGroupSize >= this.btes.lowSeasonRates.groupMinimum ? this.btes.lowSeasonRates.group : 0;
  }

  get individualDiscountRate(): number {
    if (this.isPackage || !this.lowSeasonPeriod || this.groupDiscountRate || !this.enabledRule(BTES_LOW_SEASON_RULE_ID)) return 0;
    const weeks = this.quotePlan.courseWeeks;
    return weeks >= 4 ? this.btes.lowSeasonRates.fourWeeksPlus : weeks === 3 ? this.btes.lowSeasonRates.threeWeeks : 0;
  }

  /** Percent off the course and room price; the three BTES offers are never added together. */
  get schoolDiscountRate(): number { return this.groupDiscountRate || this.individualDiscountRate; }
  get schoolDiscount(): number { return round((this.tuition + this.accommodation) * this.schoolDiscountRate / 100); }

  /** 思达启航95折 on the course and room price left after the BTES offer; the packages are excluded. */
  get sidaDiscount(): number {
    const rule = this.enabledRule(BTES_SIDA_RULE_ID);
    if (!rule || this.isPackage) return 0;
    return round(Math.max(0, this.tuition + this.accommodation - this.schoolDiscount) * rule.discountValue / 100);
  }

  get promotionDiscountTotal(): number { return round(this.schoolDiscount + this.sidaDiscount); }

  get discountNames(): string {
    return [
      this.groupDiscountRate ? this.enabledRule(BTES_GROUP_RULE_ID)?.name : '',
      this.individualDiscountRate ? this.enabledRule(BTES_LOW_SEASON_RULE_ID)?.name : '',
      this.sidaDiscount > 0 ? this.enabledRule(BTES_SIDA_RULE_ID)?.name : '',
    ].filter(Boolean).join('、');
  }

  // ---- other school charges ---------------------------------------------------------------------

  get minorCareFee(): number {
    if (this.selectedAgeGroup !== 'minor' || this.guardian !== 'alone') return 0;
    return Math.ceil(this.quotePlan.courseWeeks / 4) * this.btes.minorCareFeePer4Weeks;
  }

  private get peakCalculation() {
    const plan = this.quotePlan;
    return calculateAssociationPeakSurcharge('BTES', plan.weekStarts([...plan.courses, ...plan.rooms]), this.pricing.peakSeasonRanges, this.pricing.seasonalFeePerWeek);
  }
  get peakWeeks(): number { return this.peakCalculation.weeks; }
  get seasonalSurcharge(): number { return round(this.peakCalculation.total); }

  get registration(): number {
    if (this.isPackage) return 0;
    if (this.returningStudent && this.enabledRule(BTES_RETURNING_RULE_ID)) return 0;
    return this.pricing.registrationFee;
  }

  /** A package price already holds the registration fee (the template adds this after its standard line). */
  get registrationNote(): string { return this.isPackage ? '套餐价已含注册费，本次不另收' : ''; }

  get quoteUsd(): number {
    return Math.max(0, round(this.registration + this.tuition + this.accommodation + this.seasonalSurcharge + this.minorCareFee - this.promotionDiscountTotal));
  }

  get paymentLines(): SchoolPaymentLine[] {
    const lines: SchoolPaymentLine[] = [];
    const peak = this.peakCalculation;
    if (this.seasonalSurcharge > 0) {
      const range = this.pricing.peakSeasonRanges.find(item => item.enabled !== false);
      lines.push({
        icon: '旺', label: '旺季附加费', value: this.seasonalSurcharge,
        note: `${range ? `${slash(range.start)}–${slash(range.end)}暑期旺季；` : ''}${associationPeakBreakdownText(peak)}；同一周课程和住宿只算一次，不打折`,
      });
    }
    if (this.minorCareFee > 0) {
      const periods = Math.ceil(this.quotePlan.courseWeeks / 4);
      lines.push({ icon: '未', label: '未成年人管理费', value: this.minorCareFee, note: `8–17岁独自就读，每4周${formatUsd(this.btes.minorCareFeePer4Weeks)}美元 × ${periods}` });
    }
    const packageRule = this.enabledRule(this.packageCourseId === BTES_ALL_IN_ONE_COURSE_ID ? BTES_ALL_IN_ONE_RULE_ID : BTES_PACKAGE_2027_RULE_ID);
    if (this.isPackage && packageRule) {
      lines.push({ icon: '包', label: packageRule.name, value: 0, promotionKey: packageRule.id, note: packageRule.description });
    }
    const period = this.lowSeasonPeriod;
    if (this.schoolDiscount > 0 && period) {
      const group = this.groupDiscountRate > 0;
      const rule = this.enabledRule(group ? BTES_GROUP_RULE_ID : BTES_LOW_SEASON_RULE_ID);
      if (rule) {
        lines.push({
          icon: group ? '团' : '淡', label: `${rule.name}（减${this.schoolDiscountRate}%）`, value: -this.schoolDiscount, promotionKey: rule.id,
          note: group
            ? `${periodText(period)}淡季；${this.sameDateGroupSize}人同一天入学、同一天结业，课程费和住宿费减${this.schoolDiscountRate}%`
            : `${periodText(period)}淡季；读${this.quotePlan.courseWeeks}周，课程费和住宿费减${this.schoolDiscountRate}%`,
        });
      }
    }
    const sida = this.enabledRule(BTES_SIDA_RULE_ID);
    if (sida && this.sidaDiscount > 0) {
      lines.push({ icon: '折', label: sida.name, value: -this.sidaDiscount, promotionKey: sida.id, note: '课程费和住宿费减去学校优惠后再打95折' });
    }
    return lines;
  }

  // ---- conditions -------------------------------------------------------------------------------

  get visaLabel(): string { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }

  // ---- local fees -------------------------------------------------------------------------------

  private get longTermVisa(): boolean { return !['tourist30', 'tourist59'].includes(this.visaType); }

  /** One extension for every started 30 days beyond the entry visa (user rule for every Philippine school). */
  get visaExtensionCount(): number {
    if (this.longTermVisa) return 0;
    const initialDays = this.visaType === 'tourist30' ? 30 : 59;
    return Math.max(0, Math.ceil((this.quotePlan.stayWeeks * 7 - initialDays) / 30));
  }

  private rule(id: string): CiaLocalFeeRule | undefined {
    return this.pricing.localFeeRules.find(item => item.id === id && item.enabled);
  }

  /** Extension amounts in order (5,130, 6,400, then 4,430 each), from the first extension of either entry visa. */
  private visaExtensionAmounts(rule: CiaLocalFeeRule): number[] {
    const sequence = rule.rates?.length ? rule.rates : [rule.amount];
    return Array.from({ length: this.visaExtensionCount }, (_, index) => sequence[index] ?? sequence.at(-1) ?? rule.amount);
  }

  private get dormWeeks(): number {
    return this.quotePlan.rooms.filter(row => row.optionId !== BTES_WALK_IN_ROOM_ID).reduce((sum, row) => sum + row.weeks, 0);
  }

  private get textbookTotal(): number {
    return textbookGroups(this.quotePlan.courses, textbookKind).reduce((sum, group) => sum + btesTextbookFee(group.weeks), 0);
  }

  get localFees(): SchoolLocalFee[] {
    const plan = this.quotePlan;
    const extensions = this.visaExtensionCount;
    const longTerm = this.longTermVisa;
    const longTermNote = `${this.visaLabel}相关费用暂按0估算，是否免收请由顾问向学校确认，以学校最新政策为准。`;
    const packageName = this.isPackage ? (this.course(this.packageCourseId)?.name ?? '套餐') : '';
    const included = (note: string): string => `${packageName}已含。${note}`;
    const sixMonths = plan.stayWeeks * 7 > SIX_MONTHS_DAYS;
    const create = (id: string, quantity: number, options: { note?: string; total?: number; unit?: string; packageIncluded?: boolean } = {}): SchoolLocalFee[] => {
      const rule = this.rule(id);
      if (!rule) return [];
      const unit = options.unit ?? (rule.periodWeeks === 1 ? `${formatPhp(rule.amount)}／周` : `${formatPhp(rule.amount)}／次`);
      const total = options.packageIncluded ? 0 : options.total ?? rule.amount * quantity;
      const note = options.packageIncluded ? included(rule.note) : options.note ?? rule.note;
      return [{ item: rule.name, unitLabel: unit, quantity, total, note }];
    };
    const visaRule = this.rule('visa');
    const visaTotal = visaRule ? this.visaExtensionAmounts(visaRule).reduce((sum, amount) => sum + amount, 0) : 0;
    const visaNote = longTerm ? longTermNote
      : `${extensions ? `按${this.visaLabel}预估，本次${extensions}次` : `按${this.visaLabel}预估，本次无需续签`}；${visaRule?.note ?? ''}`;
    const books = this.textbookTotal;
    const longBooks = textbookGroups(plan.courses, textbookKind).some(group => group.weeks > 4);
    const packageAllInOne = this.packageCourseId === BTES_ALL_IN_ONE_COURSE_ID;
    const package2027 = this.isPackage2027;
    const electricity = Object.entries(BTES_ELECTRICITY_FEE_IDS).flatMap(([roomId, feeId]) => {
      const weeks = plan.rooms.filter(row => row.optionId === roomId).reduce((sum, row) => sum + row.weeks, 0);
      if (!weeks) return [];
      return create(feeId, weeks, package2027
        ? { packageIncluded: true, note: '' }
        : {});
    }).map(fee => package2027 ? { ...fee, note: `${packageName}已含基本电费；每周用电超过20度的部分每度另收25比索。` } : fee);
    return [
      ...create('visa', extensions, { note: visaNote, total: visaTotal, unit: '按学校续签表' }),
      ...create('ssp', longTerm ? 0 : sixMonths ? 2 : 1, { note: longTerm ? longTermNote : undefined, unit: '7,800 比索／6个月', packageIncluded: !longTerm && this.isPackage }),
      ...create('ssp-e-card', longTerm ? 0 : 1, { note: longTerm ? longTermNote : undefined, packageIncluded: !longTerm && this.isPackage }),
      ...create('acr', !longTerm && extensions > 0 ? 1 : 0, { note: longTerm ? longTermNote : undefined }),
      ...create('student-id', 1, { packageIncluded: this.isPackage }),
      ...create('books', books > 0 ? 1 : 0, {
        total: books, unit: '按课程周数',
        note: longBooks ? '已按每种课程前4周的教材预估；第5周起按实际购买，每本约250–500比索。' : undefined,
        packageIncluded: this.isPackage,
      }),
      ...create('water', this.dormWeeks, { packageIncluded: this.isPackage }),
      ...create('maintenance', this.dormWeeks, { packageIncluded: this.isPackage }),
      ...electricity,
      ...create('ecc', !longTerm && sixMonths ? 1 : 0, { note: longTerm ? longTermNote : undefined }),
    ].map(fee => longTerm && fee.quantity === 0 && fee.note === longTermNote ? { ...fee, waived: true } : fee)
      .map(fee => packageAllInOne && fee.item.startsWith('电费') ? { ...fee, note: `ALL IN ONE套餐不含电费。${fee.note}` } : fee);
  }
}

/** Students are told the group they quote in, for the three-student low-season offer. */
export class BtesQuote extends PhSchoolQuote<BtesPageStudent> {
  constructor(pricing: BtesQuotePricing) {
    const group: { students: () => readonly BtesPageStudent[] } = { students: () => [] };
    super(pricing, {
      createStudent: () => new BtesPageStudent(pricing, () => group.students()),
      headingPrefix: 'BTES',
      image: { schoolCode: 'BTES', schoolName: '菲律宾宿务BTES English Academy', filePrefix: 'BTES', heroSrc: BTES_QUOTE_IMAGE_HERO },
      priceMultiplier: weeks => (weeks >= 4 ? weeks / 4 : pricing.shortTermPriceRatios[String(weeks)] ?? weeks / 4),
      layoutVersion: 2,
    });
    group.students = () => (this.quoteMode === 'group' ? this.activeStudents : []);
  }
}

export class BtesPlanComparison extends PhPlanComparison<BtesPageStudent> {
  constructor(pricing: BtesQuotePricing, conditions: () => BtesPageStudent) {
    super(pricing, conditions, {
      createStudent: () => new BtesPageStudent(pricing),
      copyConditions: (from, to) => {
        to.visaType = from.visaType;
        to.selectedAgeGroup = from.selectedAgeGroup;
        to.returningStudent = from.returningStudent;
        to.guardian = from.guardian;
      },
      heading: 'BTES 方案对比报价',
      courseGroups: BTES_COMPARE_COURSE_GROUPS,
      peakRate: () => pricing.seasonalFeePerWeek,
      extraNotes: () => ['淡季优惠和思达启航95折按每个方案的日期自动计算；2027年入学暂按2026年价目表计算，以学校确认为准。'],
      layoutVersion: 2,
    });
  }
}

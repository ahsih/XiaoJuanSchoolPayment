// A Philippine school on the shared school template (school-page/) as a cross-school comparison
// entry. The school's own per-student calculator (the one its page, plan comparison and quote image
// use) prices every plan; this adapter only hands it one course row, one room row and the shared
// conditions, and reads the results back. Several students (多人) are priced by the school page's own quote in its
// 多人 mode, which the comparison page shows as that school's calculator; every school rule applies as on its page.
// Keep it free of Angular, DOM and storage access.
import type { PhComparePricing, PhCompareStudent } from '../philippines/school-page/ph-plan-compare';
import type { PhSchoolQuote } from '../philippines/school-page/ph-school-quote';
import {
  compareRoomFacts,
  type CompareAgeGroup,
  type CompareConditions,
  type CompareCourseOption,
  type CompareCurrency,
  type CompareGoal,
  type CompareRates,
  type CompareRoomOption,
  type CompareSchool,
  type CompareSchoolPlan,
  type CompareSchoolResult,
} from './school-compare';

export interface PhCompareSchoolOptions<S extends PhCompareStudent> {
  id: string;
  tag: string;
  name: string;
  city: string;
  location: string;
  pagePath: string;
  /** The school's live prices; a published revision updates this object in place. */
  pricing: PhComparePricing;
  createStudent(): S;
  /** Copies the shared conditions onto the school's own student. */
  applyConditions(student: S, conditions: CompareConditions): void;
  /** The school page's own quote (what its page's createQuote builds); 多人 is priced in its 多人 mode. */
  createQuote?(): PhSchoolQuote<S>;
  /** Course ids per goal, best match first; `closest` when the school has no real course of that kind. */
  goals: Partial<Record<CompareGoal, { ids: readonly string[]; closest?: boolean }>>;
  /**
   * The school's calculator reads `usdToCny`/`phpPerCny` from its pricing object, as its page component supplies
   * them (Genius converts dollar-priced local fees to pesos); the comparison then hands it the live rates.
   */
  ratesInPricing?: boolean;
}

export class PhCompareSchool<S extends PhCompareStudent> implements CompareSchool {
  readonly schoolCurrency: CompareCurrency = 'USD';
  readonly localCurrency: CompareCurrency = 'PHP';
  private probe?: S;
  private courseCache?: { source: PhComparePricing['courseFees']; list: CompareCourseOption[] };
  private roomCache?: { source: PhComparePricing['roomFees']; list: CompareRoomOption[] };

  constructor(readonly options: PhCompareSchoolOptions<S>) {}

  get id(): string { return this.options.id; }
  get tag(): string { return this.options.tag; }
  get name(): string { return this.options.name; }
  readonly country = '菲律宾';
  get city(): string { return this.options.city; }
  get location(): string { return this.options.location; }
  get pagePath(): string { return this.options.pagePath; }

  get courses(): CompareCourseOption[] {
    const source = this.options.pricing.courseFees;
    if (this.courseCache?.source !== source) {
      this.courseCache = { source, list: source.map(course => ({ id: course.id, name: course.name, schedule: course.schedule ?? '' })) };
    }
    return this.courseCache.list;
  }

  get rooms(): CompareRoomOption[] {
    const source = this.options.pricing.roomFees;
    if (this.roomCache?.source !== source) {
      this.roomCache = { source, list: source.map(room => ({ id: room.id, name: room.name, fee: room.fee, ...compareRoomFacts(room.name) })) };
    }
    return this.roomCache.list;
  }

  goalCourses(goal: CompareGoal): { ids: string[]; closest?: boolean } {
    const entry = this.options.goals[goal];
    return { ids: [...(entry?.ids ?? [])], ...(entry?.closest ? { closest: true } : {}) };
  }

  minimumWeeks(courseId: string): number {
    this.probe ??= this.options.createStudent();
    return this.probe.minimumWeeks(courseId);
  }

  createPlan(courseId: string, roomId: string): CompareSchoolPlan {
    return new PhComparePlan(this.options, courseId, roomId);
  }

  useRates(rates: CompareRates): void {
    if (!this.options.ratesInPricing) return;
    Object.assign(this.options.pricing, { usdToCny: rates.usdToCny, phpPerCny: rates.phpPerCny });
  }
}

export class PhComparePlan<S extends PhCompareStudent> implements CompareSchoolPlan {
  private readonly student: S;
  private rowsKey = '';
  /** 多人: the school page's own quote, shown on the comparison page as the school's calculator. */
  groupQuote?: PhSchoolQuote<S>;
  /** 多人: students already given the shared setup; later changes in the calculator are theirs to keep. */
  private readonly prepared = new WeakSet<S>();

  constructor(private readonly options: PhCompareSchoolOptions<S>, public courseId: string, public roomId: string) {
    this.student = options.createStudent();
  }

  result(conditions: CompareConditions): CompareSchoolResult {
    if (conditions.group) return this.groupResult(conditions, conditions.group.length);
    const { weeks, startDate } = conditions;
    const key = [this.courseId, this.roomId, weeks, startDate].join('|');
    const plan = this.student.quotePlan;
    if (key !== this.rowsKey) {
      plan.courses = [{ id: 1, optionId: this.courseId, weeks, startDate }];
      plan.rooms = [{ id: 2, optionId: this.roomId, weeks, startDate }];
      this.rowsKey = key;
    }
    this.options.applyConditions(this.student, conditions);
    const student = this.student;
    const pricing = this.options.pricing;
    const course = pricing.courseFees.find(item => item.id === this.courseId);
    const room = pricing.roomFees.find(item => item.id === this.roomId);
    const extra = student.extraPaymentNote ?? '';
    return {
      courseName: course?.name ?? '请选择课程',
      courseSchedule: course?.schedule ?? '',
      roomName: room?.name ?? '请选择房型',
      error: student.quoteError,
      tuition: student.tuition,
      accommodation: student.accommodation,
      registration: student.registration,
      discount: student.promotionDiscountTotal,
      discountNames: student.discountNames,
      surcharge: student.seasonalSurcharge,
      schoolTotal: student.quoteUsd,
      localTotal: student.localFees.reduce((sum, fee) => sum + fee.total, 0),
      notes: extra ? [`${this.options.tag}：${extra}`] : [],
    };
  }

  syncGroup(conditions: CompareConditions, rows: boolean): void {
    const group = conditions.group;
    if (!group || !this.options.createQuote) return;
    const quote = this.groupQuote ??= this.options.createQuote();
    quote.setQuoteMode('group');
    quote.studentCount = group.length;
    const { weeks, startDate } = conditions;
    quote.activeStudents.forEach((student, index) => {
      const fresh = !this.prepared.has(student);
      if (fresh || rows) {
        student.quotePlan.courses = [{ id: 1, optionId: this.courseId, weeks, startDate }];
        student.quotePlan.rooms = [{ id: 2, optionId: this.roomId, weeks, startDate }];
      }
      if (fresh) {
        this.options.applyConditions(student, { ...conditions, ageGroup: group[index] });
        this.prepared.add(student);
      }
    });
    quote.retainValidSelections();
  }

  setGroupAge(index: number, ageGroup: CompareAgeGroup): void {
    const student = this.groupQuote?.activeStudents[index] as { selectedAgeGroup?: CompareAgeGroup } | undefined;
    if (student) student.selectedAgeGroup = ageGroup;
  }

  /** Everyone on one sheet: the school's 多人 totals, each student's courses and rooms as set in its quote. */
  private groupResult(conditions: CompareConditions, count: number): CompareSchoolResult {
    const pricing = this.options.pricing;
    const tag = this.options.tag;
    if (this.groupQuote?.activeStudents.length !== count) this.syncGroup(conditions, false);
    const quote = this.groupQuote;
    const students = quote?.activeStudents;
    if (!quote || !students) {
      return { courseName: '—', courseSchedule: '', roomName: '—', ...EMPTY_RESULT, error: `${tag}暂不能在这里报多人价格，请到学校页面用多人报价` };
    }
    const ownDates = students.some(student => [...student.quotePlan.courses, ...student.quotePlan.rooms]
      .some(row => row.weeks !== conditions.weeks || row.startDate !== conditions.startDate));
    const rowsText = (rows: ReadonlyArray<{ optionId: string; weeks: number }>, names: ReadonlyArray<{ id: string; name: string }>) =>
      rows.map(row => `${names.find(item => item.id === row.optionId)?.name ?? '请选择'}${ownDates ? `（${row.weeks}周）` : ''}`).join('＋');
    // The same choice for everyone is written once (×N); otherwise each student's line.
    const perStudent = (texts: string[], suffix: string) => new Set(texts).size === 1
      ? `${texts[0]}${suffix}`
      : texts.map((text, index) => `学生${index + 1}：${text}`).join('；');
    const courseIds = [...new Set(students.flatMap(student => student.quotePlan.courses.map(row => row.optionId)))];
    const courses = courseIds.map(id => pricing.courseFees.find(item => item.id === id)).filter(course => !!course);
    const notes = students.flatMap((student, index) => {
      const extra = student.extraPaymentNote ?? '';
      return extra ? [`${tag} · 学生${index + 1}：${extra}`] : [];
    });
    return {
      courseName: perStudent(students.map(student => rowsText(student.quotePlan.courses, pricing.courseFees)), ` ×${count}`),
      courseSchedule: courses.length === 1 ? courses[0].schedule ?? '' : courses.map(course => `${course.name}：${course.schedule || '—'}`).join('；'),
      roomName: perStudent(students.map(student => rowsText(student.quotePlan.rooms, pricing.roomFees)), `（${count}人）`),
      error: quote.quoteError,
      tuition: quote.tuitionForSelectedWeeks,
      accommodation: quote.roomFeeForSelectedWeeks,
      registration: quote.payableRegistrationFee,
      discount: students.reduce((sum, student) => sum + student.promotionDiscountTotal, 0),
      discountNames: [...new Set(students.flatMap(student => student.discountNames.split('、')).filter(Boolean))].join('、'),
      surcharge: quote.seasonalSurcharge,
      schoolTotal: quote.quoteUsd,
      localTotal: quote.estimatedLocalFeeTotal,
      notes,
      ownDates,
    };
  }
}

const EMPTY_RESULT = {
  tuition: 0, accommodation: 0, registration: 0, discount: 0, discountNames: '', surcharge: 0, schoolTotal: 0, localTotal: 0,
  notes: [] as string[],
};

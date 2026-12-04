// GEC (Global English Centre, Kota Kinabalu) quote engine. Builds the shared UkQuoteSheet in US dollars, so the web
// table and the quote image show the same rows. Pure module: no Angular, DOM, storage or regex lookbehind.
import {
  UK_QUOTE_PLAN_TAGS,
  UK_QUOTE_WEBSITE,
  UkQuoteAmount,
  UkQuoteContact,
  UkQuoteInfoItem,
  UkQuoteMoneyRow,
  UkQuoteOptionalRow,
  UkQuoteSheet,
  ukAddDays,
  ukCny,
  ukDateText,
  ukParseDate,
  ukShortDateText,
} from '../../../../components/uk-quote/uk-quote-sheet';
import {
  GEC_AGES,
  GEC_COURSES,
  GEC_DISCOUNT,
  GEC_FAMILY_STAYS,
  GEC_FEES,
  GEC_INTERNSHIP_COURSES,
  GEC_MAX_COURSE_WEEKS,
  GEC_MAX_INTERNSHIP_WEEKS,
  GEC_STAYS,
  GEC_VISA_FEES,
  GEC_INTERNSHIP_AGES,
  GecAge,
  GecCourseId,
  GecStayId,
  gecDiscountAmount,
  gecStayBasis,
  gecStayPrice,
  gecStayWeeks,
  gecTransferFee,
} from './gec-pricing';

export type GecStayChoice = GecStayId | 'none';
export type GecVisa = 'none' | '3' | '6';
/** GEC bus route for students who arrange their own accommodation. */
export type GecShuttleRoute = 'jq' | 'bay';
/** When the internship takes place: after the course (the school's usual way) or on weekends during it. */
export type GecInternshipTiming = 'after' | 'weekends';

export interface GecPlanInput {
  course: GecCourseId;
  /** Course start Monday (YYYY-MM-DD). */
  start: string;
  weeks: number;
  stay: GecStayChoice;
  stayWeeks: number;
  /** Lunch for students of 17 and over (younger students always pay it). */
  lunch: boolean;
  /**
   * Optional GEC bus (50 dollars a week) for K Avenue residents and students in their own accommodation. Tune Hotel
   * and JQ Apartments include the daily transport.
   */
  shuttle: boolean;
  shuttleRoute: GecShuttleRoute;
  /** Airport transfer; only offered with GEC-arranged accommodation. */
  transfer: boolean;
  visa: GecVisa;
  /**
   * Internship weeks the student chooses, 0 for none (user, 2026-12-04), for the dates and the stay length. No second
   * registration. Only for 18 and over with IEP, IELTS or TOEFL; ignored otherwise.
   */
  internshipWeeks?: number;
  /** After the course (default: its weeks add to the stay) or on weekends during the course. */
  internshipTiming?: GecInternshipTiming;
  /**
   * The internship fee in dollars, as a whole: the amount the student pays, entered by a signed-in consultant after
   * asking the school (user, 2026-12-04: the fee depends on the type of work and may be charged by the week, by the
   * weekend or otherwise; no 15% discount). Missing, the quote cannot be exported.
   */
  internshipFee?: number | null;
  /** How the school charges it, in the consultant's words (for example 每周50美元 × 4周); shown under the fee. */
  internshipFeeNote?: string;
}

export interface GecQuoteInput {
  /** Quote date (YYYY-MM-DD). */
  today: string;
  studentName: string;
  age: GecAge;
  /** People travelling together, the student included (family members who come along but do not study). */
  party: number;
  plans: GecPlanInput[];
}

export interface GecQuoteRate {
  usdToCny: number | null;
  date: string;
}

interface PlanLine {
  key: string;
  label: string;
  note?: string;
  amount: UkQuoteAmount;
}

interface PlanText {
  key: string;
  label: string;
  value: string;
  /**
   * The fee row this text explains: the quote shows it under that row (user request 2026-12-04: no separate 费用包含
   * table). Texts without a row (no stay, so no transfer) become a quote note.
   */
  row?: string;
}

interface PlanOptional extends UkQuoteOptionalRow {
  key: string;
}

export interface GecPlanResult {
  title: string;
  weeks: number;
  /** Internship weeks charged (0 for none). */
  internshipWeeks: number;
  required: PlanLine[];
  includes: PlanText[];
  optional: PlanOptional[];
  issues: string[];
  warnings: string[];
  total: number | null;
  dateText: string;
}

/** Stays whose price includes the GEC bus to school and back, Monday to Friday (price list note). */
const SHUTTLE_INCLUDED: GecStayChoice[] = ['tune'];
/**
 * Stays from which students may add the weekly GEC bus: JQ and K Avenue residents and students in their own
 * accommodation (user decision 2026-12-02, Chinese price table).
 */
export const GEC_SHUTTLE_OPTIONAL: GecStayChoice[] = ['jq', 'bay-studio', 'bay-2br', 'none'];

/** The bus route a plan uses: the apartment's own pick-up point, or the route chosen with own accommodation. */
export function gecShuttleRoute(plan: GecPlanInput): GecShuttleRoute {
  if (plan.stay === 'jq') return 'jq';
  if (plan.stay === 'bay-studio' || plan.stay === 'bay-2br') return 'bay';
  return plan.shuttleRoute;
}

/** Weekly GEC bus fee of a route, in US dollars. */
export function gecShuttleWeekly(route: GecShuttleRoute): number {
  return route === 'jq' ? GEC_FEES.shuttleJesseltonQuayWeekly : GEC_FEES.shuttleBaySuitesWeekly;
}

function money(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

/** People travelling together, the student included, kept within the calculator's range. */
export function gecParty(input: Pick<GecQuoteInput, 'party'>): number {
  const value = Math.floor(Number(input.party) || 1);
  return Math.min(GEC_FEES.transferMaxParty, Math.max(1, value));
}

function isMonday(value: string): boolean {
  return ukParseDate(value)?.getUTCDay() === 1;
}

export function gecCourse(id: GecCourseId) {
  return GEC_COURSES.find(course => course.id === id) ?? GEC_COURSES[0];
}

export function gecAge(id: GecAge) {
  return GEC_AGES.find(age => age.id === id) ?? GEC_AGES[0];
}

/** Course start Mondays from the Monday after `today`, for about a year. */
export function gecStarts(today: string, count = 52): string[] {
  const date = ukParseDate(today);
  if (!date) return [];
  let monday = ukAddDays(today, ((8 - date.getUTCDay()) % 7) || 7);
  const list: string[] = [];
  for (let index = 0; index < count; index += 1) {
    list.push(monday);
    monday = ukAddDays(monday, 7);
  }
  return list;
}

/** The stay length that matches the course, else the shortest bookable length that covers it, else the longest. */
export function gecDefaultStayWeeks(stay: GecStayChoice, weeks: number): number {
  if (stay === 'none') return weeks;
  const option = GEC_STAYS.find(item => item.id === stay);
  if (!option) return weeks;
  const lengths = gecStayWeeks(option);
  return lengths.find(value => value >= weeks) ?? lengths[lengths.length - 1];
}

/** Whether this student and course may add the internship. */
export function gecInternshipAllowed(age: GecAge, course: GecCourseId): boolean {
  return GEC_INTERNSHIP_AGES.includes(age) && GEC_INTERNSHIP_COURSES.includes(course);
}

/** Internship weeks charged: the weeks chosen when the student's age and course allow it, else 0. */
export function gecInternshipWeeks(input: Pick<GecQuoteInput, 'age'>, plan: GecPlanInput): number {
  if (!gecInternshipAllowed(input.age, plan.course)) return 0;
  return Math.min(GEC_MAX_INTERNSHIP_WEEKS, Math.max(0, Math.floor(Number(plan.internshipWeeks) || 0)));
}

/** The consultant's internship fee rounded to the dollar, or null while none is entered. */
export function gecInternshipFee(plan: GecPlanInput): number | null {
  const fee = plan.internshipFee;
  return typeof fee === 'number' && Number.isFinite(fee) && fee >= 0 ? Math.round(fee) : null;
}

/** The consultant's note on how the internship is charged: one short line. */
export function gecInternshipFeeNote(plan: GecPlanInput): string {
  return (plan.internshipFeeNote ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
}

/** Weeks of course plus an after-course internship: the length the stay defaults to and the visa must cover. */
export function gecPresenceWeeks(input: Pick<GecQuoteInput, 'age'>, plan: GecPlanInput): number {
  const course = Math.max(0, Math.floor(plan.weeks));
  return plan.internshipTiming === 'weekends' ? course : course + gecInternshipWeeks(input, plan);
}

export function gecDiscountApplies(plan: Pick<GecPlanInput, 'course' | 'start'>): boolean {
  return GEC_DISCOUNT.courses.includes(plan.course) && !!plan.start && plan.start >= GEC_DISCOUNT.startFrom;
}

export function defaultGecPlan(today: string): GecPlanInput {
  const starts = gecStarts(today);
  const start = starts.find(date => date >= ukAddDays(today, 28)) ?? starts[0] ?? '';
  return {
    course: 'iep', start, weeks: 4, stay: 'gec-hotel', stayWeeks: 4, lunch: false, shuttle: false,
    shuttleRoute: 'jq', transfer: true, visa: 'none', internshipWeeks: 0, internshipTiming: 'after',
  };
}

export function defaultGecQuote(today: string): GecQuoteInput {
  return { today, studentName: '', age: 'adult', party: 1, plans: [defaultGecPlan(today)] };
}

function stayLines(input: GecQuoteInput, plan: GecPlanInput, result: GecPlanResult): void {
  if (plan.stay === 'none') {
    result.includes.push({ key: 'stay', label: '住宿', value: '住宿自己安排' });
    return;
  }
  const stay = GEC_STAYS.find(item => item.id === plan.stay);
  if (!stay) {
    result.issues.push('请重新选择住宿');
    return;
  }
  const weeks = Math.max(0, Math.floor(plan.stayWeeks));
  const price = gecStayPrice(stay, weeks);
  if (price === null) {
    result.issues.push(`${stay.name}只能订${gecStayWeeks(stay).join('、')}周，请重新选择住宿周数`);
    return;
  }
  const average = gecStayBasis(stay, weeks) === 'average';
  result.required.push({
    key: 'stay', label: `住宿：${stay.name}`,
    note: `${weeks}周（${weeks * 7}晚）${average ? '，按4周价格的每周均价计算' : ''}`,
    amount: price,
  });
  // Tune's bus and Courtyard's own transport are in the shuttle text, shown under this row too.
  const value: Record<GecStayId, string> = {
    'gec-hotel': '单人间，学校对面步行约10秒；共用卫浴和厨房，含床单，不含餐',
    tune: '大床房，独立卫浴，含床单毛巾，不含餐',
    courtyard: '独立卫浴，每周打扫1次；不含毛巾、洗漱用品、洗衣和餐食',
    homestay: '马来西亚当地家庭的独立房间，{{周一至周五早晚餐、周末三餐}}',
    'bay-studio': '一居室公寓（1张大床），带厨房，含床单毛巾，每周打扫和换床单1次；不含餐',
    'bay-2br': '两居室公寓（大床＋2张单人床或2张大床），带厨房，含床单毛巾，每周打扫和换床单1次；不含餐',
    jq: '两居室公寓（大床＋2张单人床或2张大床），带厨房，含床单毛巾，每周打扫和换床单1次；不含餐',
  };
  result.includes.push({ key: 'stay', label: '住宿', value: value[stay.id], row: 'stay' });
  const party = gecParty(input);
  if (party > 1) {
    result.includes.push({
      key: 'family', label: '陪读家人', row: 'stay',
      value: GEC_FAMILY_STAYS.includes(stay.id)
        ? '陪读家人{{同住不另收住宿费}}，只按学生本人收费，床位以所订房型为准'
        : '寄宿家庭只按学生本人报价，陪读家人的住宿请找顾问向学校确认',
    });
  }
  result.includes.push({
    key: 'deposit', label: '住宿押金', row: 'stay',
    value: `押金：入住时付现金${stay.deposit}美元${stay.depositRinggit ? `（也可以付${stay.depositRinggit}林吉特）` : ''}，退房交还钥匙、房间正常即退还，不在合计内`,
  });
  if (stay.id === 'courtyard') {
    result.includes.push({
      key: 'tourism-tax', label: '酒店旅游税', row: 'stay',
      value: `酒店旅游税每晚${GEC_FEES.courtyardTaxRinggit}林吉特，入住时在前台自付，不在合计内`,
    });
  }
  const needed = gecPresenceWeeks(input, plan);
  const what = needed > plan.weeks ? '课程和实习' : '课程';
  if (weeks < needed) {
    result.warnings.push(`住宿${weeks}周、${what}共${needed}周：其余${needed - weeks}周需要自己安排住宿`);
  } else if (weeks > needed) {
    result.warnings.push(`住宿${weeks}周，比${what}多${weeks - needed}周`);
  }
  result.optional.push({ key: 'extra-night', label: '加住', price: `每晚${GEC_FEES.extraNight}美元`, note: '按周订以外多住的晚数' });
}

function shuttleLines(plan: GecPlanInput, result: GecPlanResult, weeks: number): void {
  if (SHUTTLE_INCLUDED.includes(plan.stay)) {
    result.includes.push({ key: 'shuttle', label: '上下学', value: '{{已含周一至周五往返学校班车}}', row: 'stay' });
    return;
  }
  if (plan.stay === 'courtyard') {
    result.includes.push({ key: 'shuttle', label: '上下学', value: '上下学自己安排（到学校车程约10分钟）', row: 'stay' });
    return;
  }
  if (!GEC_SHUTTLE_OPTIONAL.includes(plan.stay)) return;
  const route = gecShuttleRoute(plan);
  const routeName = route === 'jq' ? 'Jesselton Quay线' : 'K Avenue线';
  const fee = gecShuttleWeekly(route);
  if (plan.shuttle && weeks > 0) {
    result.required.push({ key: 'shuttle', label: `学校班车：${routeName}`, note: `每周${fee}美元 × ${weeks}周`, amount: fee * weeks });
  } else {
    result.optional.push({
      key: 'shuttle', label: `学校班车（${routeName}）`, price: `每周${fee}美元`,
      note: '周一至周五，在指定上车点等车；不坐班车需自己安排上下学',
    });
  }
}

function lunchLines(input: GecQuoteInput, plan: GecPlanInput, result: GecPlanResult, weeks: number): void {
  const required = gecAge(input.age).lunchRequired;
  if ((required || plan.lunch) && weeks > 0) {
    result.required.push({
      key: 'lunch', label: '学校午餐', note: `${required ? '17岁以下必订，' : ''}每周${GEC_FEES.lunchWeekly}美元 × ${weeks}周`,
      amount: GEC_FEES.lunchWeekly * weeks,
    });
  } else {
    result.optional.push({ key: 'lunch', label: '学校午餐', price: `每周${GEC_FEES.lunchWeekly}美元`, note: '周一至周五，学校对面餐厅，有老师和工作人员陪同' });
  }
}

function transferLines(input: GecQuoteInput, plan: GecPlanInput, result: GecPlanResult): void {
  if (plan.stay === 'none') {
    result.includes.push({ key: 'transfer', label: '机场接送', value: '不住学校安排的住宿，学校不提供接机，需自己安排' });
    return;
  }
  const party = gecParty(input);
  const fee = gecTransferFee(party);
  const extra = party - GEC_FEES.transferIncludedPeople;
  const note = extra > 0
    ? `${party}人同行：1–4人${GEC_FEES.airportTransfer}美元，另${extra}人每人${GEC_FEES.transferExtraPerson}美元`
    : `${party > 1 ? `${party}人同行，` : ''}24小时，可能与其他学生拼车；航班有变至少提前24小时通知学校，否则不退`;
  if (plan.transfer) {
    result.required.push({ key: 'transfer', label: '机场接送（接机＋送机）', note, amount: fee });
  } else {
    result.optional.push({ key: 'transfer', label: '机场接送（接机＋送机）', price: `${money(fee)}美元`, note });
  }
}

function visaLines(plan: GecPlanInput, result: GecPlanResult, presence: number): void {
  if (plan.visa === 'none') {
    result.optional.push({
      key: 'visa', label: '学生签证（学校代办）',
      price: `3个月${GEC_VISA_FEES.application3}美元，6个月${GEC_VISA_FEES.application6}美元`,
      note: `另付体检${GEC_VISA_FEES.medicalExam}美元；6个月签证另付医疗保险${GEC_VISA_FEES.medicalInsurance}美元`,
    });
    return;
  }
  const six = plan.visa === '6';
  result.required.push({
    key: 'visa', label: `学生签证申请（${six ? '6' : '3'}个月）`, note: '学校代办',
    amount: six ? GEC_VISA_FEES.application6 : GEC_VISA_FEES.application3,
  });
  result.required.push({ key: 'visa-medical', label: '学生签证体检', amount: GEC_VISA_FEES.medicalExam });
  if (six) result.required.push({ key: 'visa-insurance', label: '学生医疗保险', note: '学习6个月及以上必买', amount: GEC_VISA_FEES.medicalInsurance });
  if (!six && presence > 13) {
    result.warnings.push(`${presence > plan.weeks ? '课程和实习' : '课程'}超过3个月：3个月学生签证需要延期（延期费${GEC_VISA_FEES.extension}美元），或直接办6个月签证`);
  }
}

export function computeGecPlan(input: GecQuoteInput, plan: GecPlanInput): GecPlanResult {
  const result: GecPlanResult = {
    title: '', weeks: 0, internshipWeeks: 0, required: [], includes: [], optional: [], issues: [], warnings: [], total: null,
    dateText: '',
  };
  const course = gecCourse(plan.course);
  const age = gecAge(input.age);
  const weeks = Math.max(0, Math.floor(plan.weeks));
  const internshipWeeks = gecInternshipWeeks(input, plan);
  const weekendInternship = plan.internshipTiming === 'weekends';
  result.weeks = weeks;
  result.internshipWeeks = internshipWeeks;
  result.title = `${course.shortName}·${weeks}周${internshipWeeks ? `＋实习${internshipWeeks}周` : ''}`;

  if (!age.courses.includes(course.id)) {
    const names = age.courses.map(id => gecCourse(id).shortName).join('、');
    result.issues.push(`${age.name}的学生请选${names}`);
  }
  if (!plan.start || !isMonday(plan.start)) result.issues.push('请选择开课日期（每周一）');
  if (weeks < 1 || weeks > GEC_MAX_COURSE_WEEKS) result.issues.push(`课程周数需在1–${GEC_MAX_COURSE_WEEKS}周之间`);
  if (weekendInternship && internshipWeeks > weeks) result.issues.push(`周末实习在上课期间，实习周数不能超过课程的${weeks}周`);
  const internshipFee = internshipWeeks ? gecInternshipFee(plan) : null;
  if (internshipWeeks && internshipFee === null) result.issues.push('实习费按工作类型和安排收费，需由顾问向学校确认后填写');

  if (weeks >= 1) {
    const tuition = course.weekly * weeks;
    result.required.push({ key: 'tuition', label: `课程学费：${course.name}`, note: `每周${course.weekly}美元 × ${weeks}周`, amount: tuition });
    if (internshipFee !== null) {
      result.required.push({
        key: 'internship', label: '实习费', note: [gecInternshipFeeNote(plan), '注册费不另收'].filter(Boolean).join('；'),
        amount: internshipFee,
      });
    }
    if (gecDiscountApplies(plan)) {
      // Tuition only: the internship fee is what the consultant confirmed with the school (user, 2026-12-04).
      result.required.push({
        key: 'discount', label: '思达启航优惠：学费减15%', note: '2026年12月1日起开课，1周起，四舍五入到美元',
        amount: -gecDiscountAmount(tuition),
      });
    }
  }
  result.required.push({ key: 'registration', label: '注册费', note: '一次性，不退', amount: course.registration });
  // One set of books (user, 2026-12-02); a student who finishes it pays again for the next set.
  result.required.push({ key: 'textbooks', label: '教材和学习材料', note: '一套教材；学完换新一套时另付', amount: GEC_FEES.textbooks });

  // The course name is in the fee row's label, so the text under it gives the hours and classes.
  result.includes.push(
    { key: 'course', label: '课程', value: `每周约${course.hoursPerWeek}小时，周一至周五上课`, row: 'tuition' },
    {
      key: 'class',
      label: '班级',
      row: 'tuition',
      value: course.id === 'children' || course.id === 'young-learners'
        ? '到校至少2周前做在线分级测试，按水平分班，每班一般不超过10人'
        : '到校至少2周前做在线分级测试，按水平分班，一般每班约10人、最多约15人，旺季可能最多约18人',
    },
  );
  if (course.id === 'young-learners') {
    result.includes.push({ key: 'partner', label: '上课地点', value: '在学校隔壁的合作幼儿中心上课，由当地老师授课，作息与GEC同步', row: 'tuition' });
  }
  if (course.id === 'volunteer') {
    result.includes.push({ key: 'volunteer', label: '志愿活动', value: '另有学校组织的志愿活动，具体项目和时间以学校实际安排为准', row: 'tuition' });
  }
  if (internshipWeeks) {
    result.includes.push({
      key: 'internship', label: '实习', row: 'internship',
      value: `{{${weekendInternship ? '上课期间周末实习' : '课程结束后实习'}}}，可以填3个意向（如酒店、旅行社、大学、商场、餐厅、诊所），学校尽量按意向安排，实习单位和时间以学校实际安排为准`,
    });
    if (input.age !== 'adult') {
      result.includes.push({ key: 'internship-age', label: '实习年龄', row: 'internship', value: '实习常规18岁以上，15–17岁需顾问向学校确认后安排' });
    }
  }

  stayLines(input, plan, result);
  lunchLines(input, plan, result, weeks);
  shuttleLines(plan, result, weeks);
  transferLines(input, plan, result);
  visaLines(plan, result, gecPresenceWeeks(input, plan));
  result.optional.push(
    {
      key: 'tours', label: '周末自选活动和出游', price: `${GEC_FEES.toursMin}–${GEC_FEES.toursMax}美元`,
      note: '如海岛浮潜、白水漂流、萤火虫、神山一日游，按项目收费，自愿报名',
    },
    { key: 'extra-books', label: '加购教材', price: `每份${GEC_FEES.extraTextbooks}美元`, note: '需要额外教材时' },
  );

  if (weeks >= 1 && plan.start && isMonday(plan.start)) {
    const end = ukAddDays(plan.start, (weeks - 1) * 7 + 4);
    const stayWeeks = Math.max(0, Math.floor(plan.stayWeeks));
    // The school books stays Saturday to Saturday around a Monday-to-Friday course (2026-11 invoice).
    const checkIn = ukAddDays(plan.start, -2);
    const stayText = plan.stay === 'none' || stayWeeks < 1
      ? ''
      : `\n住宿：${ukDateText(checkIn)}–${ukShortDateText(ukAddDays(checkIn, stayWeeks * 7))}，${stayWeeks}周（${stayWeeks * 7}晚），以学校确认为准`;
    const internshipText = internshipWeeks && !weekendInternship
      ? `\n实习：${ukDateText(ukAddDays(plan.start, weeks * 7))}起，${internshipWeeks}周，以学校安排为准`
      : '';
    result.dateText = `课程：${ukDateText(plan.start)}–${ukShortDateText(end)}${internshipText}${stayText}`;
  } else {
    result.dateText = '日期待选';
  }

  const numbers = result.required.map(line => line.amount).filter((amount): amount is number => typeof amount === 'number');
  result.total = result.issues.length || !result.required.some(line => line.key === 'tuition')
    ? null
    : numbers.reduce((sum, amount) => sum + amount, 0);
  return result;
}

function unionKeys<T extends { key: string }>(lists: T[][]): string[] {
  const keys: string[] = [];
  lists.forEach(list => list.forEach(item => { if (!keys.includes(item.key)) keys.push(item.key); }));
  return keys;
}

function combined(values: Array<string | undefined>, tags: string[]): string | undefined {
  const present = values.filter((value): value is string => !!value);
  if (!present.length) return undefined;
  if (new Set(values).size === 1) return present[0];
  return values.map((value, index) => value ? `${tags[index]}：${value}` : '').filter(Boolean).join('；');
}

export function buildGecSheet(input: GecQuoteInput, quoteDate: string, rate: GecQuoteRate,
  contact: Omit<UkQuoteContact, 'website'>): UkQuoteSheet {
  const results = input.plans.map(plan => computeGecPlan(input, plan));
  const multiple = results.length > 1;
  const tags = multiple ? UK_QUOTE_PLAN_TAGS.slice(0, results.length) : [''];

  const requiredRows: UkQuoteMoneyRow[] = unionKeys(results.map(result => result.required)).map(key => {
    const lines = results.map(result => result.required.find(line => line.key === key));
    const labels = lines.map(line => line?.label);
    const first = lines.find(Boolean)!;
    const sameLabel = new Set(labels.filter(Boolean)).size === 1;
    const label = sameLabel ? first.label : first.label.split('：')[0];
    const notes = sameLabel ? lines.map(line => line?.note) : lines.map(line => line ? [line.label.split('：')[1], line.note].filter(Boolean).join('，') : undefined);
    // What the fee covers sits under it (user request 2026-12-04: one table instead of 必付费用 plus 费用包含).
    // With two plans, a text both plans share (the same deposit, the same class size) is said once, after each plan's own.
    const texts = results.map((result, index) => lines[index] ? result.includes.filter(item => item.row === key).map(item => item.value) : null);
    const withRow = texts.filter((list): list is string[] => !!list);
    const shared = withRow.length === results.length ? withRow[0].filter(text => withRow.every(list => list.includes(text))) : [];
    const own = texts.map((list, index) => {
      const text = (list ?? []).filter(item => !shared.includes(item)).join('；');
      return text && multiple ? `${tags[index]}：${text}` : text;
    });
    const detail = [...own, shared.join('；')].filter(Boolean).join('\n') || undefined;
    return { label, note: combined(notes, tags), detail, amounts: lines.map(line => line ? line.amount : null) };
  });
  const optionalRows: UkQuoteOptionalRow[] = unionKeys(results.map(result => result.optional)).map(key => {
    const rows = results.map(result => result.optional.find(item => item.key === key));
    const first = rows.find(Boolean)!;
    const only = multiple && rows.some(row => !row) ? rows.map((row, index) => row ? tags[index] : '').filter(Boolean).join('、') : '';
    const note = [first.note, only ? `仅${only}` : ''].filter(Boolean).join('；');
    return { label: first.label, price: first.price, tag: first.tag, note: note || undefined };
  });
  const issues = results.flatMap((result, index) => result.issues.map(issue => multiple ? `${tags[index]}：${issue}` : issue));
  const warnings = [...new Set(results.flatMap((result, index) =>
    result.warnings.map(warning => multiple && results.some(other => !other.warnings.includes(warning)) ? `${tags[index]}：${warning}` : warning)))];
  const totals = results.map(result => result.total);
  const usableRate = rate.usdToCny !== null && Number.isFinite(rate.usdToCny) && rate.usdToCny > 0 ? rate.usdToCny : null;

  const weeksList = [...new Set(results.map(result => result.weeks))];
  const weeksText = weeksList.length === 1 && weeksList[0] > 0 ? `${weeksList[0]}周` : '';
  const courseIds = [...new Set(input.plans.map(plan => plan.course))];
  const course = courseIds.length === 1 ? gecCourse(courseIds[0]) : null;
  const internshipList = [...new Set(results.map(result => result.internshipWeeks))];
  const allInternship = results.every(result => result.internshipWeeks > 0);
  const internshipText = internshipList.length === 1 && internshipList[0] > 0 ? `＋实习${internshipList[0]}周` : '';
  const title = `GEC ${weeksText}${weeksText ? internshipText : ''}报价`;

  // The school is named in the title band and the level and placement test sit in 02, so the info list keeps only the
  // student and the dates (user request 2026-12-02: a shorter image, each fact said once).
  const info: UkQuoteInfoItem[] = [];
  const party = gecParty(input);
  const student = [input.studentName.trim(), gecAge(input.age).name, party > 1 ? `${party}人同行（含学生）` : '']
    .filter(Boolean).join('，');
  info.push({ label: '学生', value: student, wide: true });
  const dateValues = results.map(result => result.dateText || '日期待选');
  info.push({
    label: weeksText ? `日期（课程${weeksText}）` : '日期',
    value: new Set(dateValues).size === 1 ? dateValues[0] : dateValues.map((value, index) => `${tags[index]}：${value}`).join('\n'),
    wide: true,
  });

  // The renminbi rate, the discount, the deposit and the activities are explained once, in their own rows.
  const notes = [
    '以上按学校现行价格以美元计算，价格、课程、活动和住宿以学校最终确认为准；不含机票、个人医疗保险和个人花费。',
    '所有费用要在到校前付清；接受录取通知书后学校调价不影响本次报名，政府新增的税费除外。',
    '取消退款：开课前超过14天书面取消，学费全退；4–14天退学费的50%；3天内退25%；开课当天及以后不退。注册费、住宿费、签证费和保险费不退。',
    '马来西亚公共假日和沙巴州假日停课；停课、迟开课和缺课的课时不补，也不退费。',
  ];
  // Texts that explain no fee row (no stay booked, so no transfer either) become one note.
  const unattached = results.map(result => result.includes.filter(item => !item.row).map(item => item.value).join('；'));
  const unattachedNote = combined(unattached.map(text => text || undefined), tags);
  if (unattachedNote) notes.unshift(`${unattachedNote}。`);
  if (input.plans.some(plan => plan.stay !== 'none')) notes.push('房间以学校分配为准，满房时学校可能安排其他房型。');
  if (input.plans.some(plan => {
    const stay = GEC_STAYS.find(item => item.id === plan.stay);
    return !!stay && gecStayBasis(stay, Math.floor(plan.stayWeeks)) === 'average';
  })) {
    notes.push('学校价目表没有列出的住宿周数，按4周价格的每周均价计算，四舍五入到美元。');
  }
  notes.push('中国大陆护照短期入境能否直接上课、要不要办学生签证，以马来西亚移民局最新规定和学校确认为准。');
  notes.push(...warnings);

  return {
    compact: true,
    fileName: `${title}.png`,
    schoolName: 'GEC Global English Centre',
    eyebrow: '马来西亚 · 沙巴州亚庇',
    title,
    subtitle: `GEC 英语学校（Global English Centre）｜${course ? course.name : '英语课程'}${course && allInternship ? '＋实习' : ''}${multiple ? '｜两种方案对比' : ''}`,
    quoteDate,
    currencyLabel: '美元',
    info,
    plans: results.map((result, index) => ({ tag: tags[index], title: result.title })),
    requiredRows,
    requiredTotals: totals,
    requiredTotalsCny: totals.map(total => ukCny(total, usableRate)),
    rateNote: usableRate
      ? `人民币按1美元≈${usableRate.toFixed(4)}元估算（汇率日期${rate.date}），最终以实际支付汇率为准。`
      : '人民币汇率待更新，汇率更新后再保存报价图片。',
    includeRows: [],
    // The activity examples are in the optional 周末自选活动和出游 row.
    examplesTitle: '',
    examples: [],
    optionalRows,
    optionalNote: '按需自选，不含在以上费用中',
    notes,
    contact: { ...contact, website: UK_QUOTE_WEBSITE },
    issues,
    warnings,
  };
}

/** Bookable stay lengths for the calculator's select. */
export function gecStayWeekOptions(stay: GecStayChoice): number[] {
  if (stay === 'none') return [];
  const option = GEC_STAYS.find(item => item.id === stay);
  return option ? gecStayWeeks(option) : [];
}

export function gecMoney(value: number): string {
  return money(value);
}

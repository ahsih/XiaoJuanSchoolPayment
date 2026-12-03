// Emerald Cultural Institute quote engine. Builds the shared UkQuoteSheet (in euros), so the web table and the
// quote image show the same rows. Pure module: no Angular, DOM, storage or regex lookbehind.
import {
  UK_QUOTE_PLAN_TAGS,
  UK_QUOTE_WEBSITE,
  UkQuoteAmount,
  UkQuoteContact,
  UkQuoteInfoItem,
  UkQuoteMoneyRow,
  UkQuoteOptionalRow,
  UkQuoteSheet,
  UkQuoteTextRow,
  ukAddDays,
  ukCny,
  ukDateText,
  ukParseDate,
  ukShortDateText,
} from '../../../../components/uk-quote/uk-quote-sheet';
import {
  EMERALD_CAMBRIDGE_SESSIONS,
  EMERALD_CHRISTMAS_BREAK,
  EMERALD_EXAMS,
  EMERALD_FEES,
  EMERALD_FIRST_START,
  EMERALD_HOMESTAY,
  EMERALD_LAST_START,
  EMERALD_SUMMER_SUPPLEMENT_MONTHS,
  EMERALD_PUBLIC_HOLIDAYS_2027,
  EMERALD_REGISTER_OVER_WEEKS,
  EMERALD_RESIDENCE,
  EMERALD_YEAR_MIN_WEEKS,
  EmeraldCourseId,
  EmeraldExamId,
  EmeraldRoomId,
  EmeraldStayType,
  emeraldCourse,
  emeraldTuition,
  emeraldWeeklyPrice,
} from './emerald-pricing';

export type EmeraldTransfer = 'none' | 'arrival' | 'return';

export interface EmeraldPlanInput {
  course: EmeraldCourseId;
  /** Course start Monday (YYYY-MM-DD). */
  start: string;
  weeks: number;
  stayType: EmeraldStayType;
  room: EmeraldRoomId;
  stayWeeks: number;
  /** Homestay supplements. */
  bathroom: boolean;
  diet: boolean;
  lunch: boolean;
  exam: EmeraldExamId;
  individualHours: number;
  transfer: EmeraldTransfer;
}

export interface EmeraldQuoteInput {
  /** Quote date (YYYY-MM-DD). */
  today: string;
  studentName: string;
  /** Students booking together share the transfer (70 euros each way per person). */
  sharedTransfer: boolean;
  plans: EmeraldPlanInput[];
}

export interface EmeraldQuoteRate {
  eurToCny: number | null;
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
}

interface PlanOptional extends UkQuoteOptionalRow {
  key: string;
}

export interface EmeraldPlanResult {
  title: string;
  weeks: number;
  required: PlanLine[];
  includes: PlanText[];
  optional: PlanOptional[];
  issues: string[];
  warnings: string[];
  total: number | null;
  dateText: string;
}

function isMonday(value: string): boolean {
  return ukParseDate(value)?.getUTCDay() === 1;
}

function monthOf(value: string): number {
  return Number(value.slice(5, 7));
}

function money(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

const HOLIDAY_DATES = EMERALD_PUBLIC_HOLIDAYS_2027.map(holiday => holiday.date);

/** Mondays from `from` to `to`. */
export function emeraldMondays(from: string, to: string): string[] {
  const list: string[] = [];
  const first = ukParseDate(from);
  let date = first ? ukAddDays(from, (8 - first.getUTCDay()) % 7) : from;
  for (; date <= to; date = ukAddDays(date, 7)) list.push(date);
  return list;
}

/** Start Mondays of a 2027 course; on a public-holiday Monday the course starts on Tuesday. */
export function emeraldCourseStarts(): string[] {
  return emeraldMondays(EMERALD_FIRST_START, EMERALD_LAST_START);
}

export function emeraldStartsFor(course: EmeraldCourseId): string[] {
  return emeraldCourse(course).kind === 'cambridge'
    ? EMERALD_CAMBRIDGE_SESSIONS.map(session => session.start)
    : emeraldCourseStarts();
}

/** Mondays of the weeks from `start` on. */
function weekMondays(start: string, weeks: number): string[] {
  return Array.from({ length: Math.max(0, weeks) }, (_, index) => ukAddDays(start, index * 7));
}

function crossesChristmas(start: string, weeks: number): boolean {
  return weekMondays(start, weeks).some(monday => EMERALD_CHRISTMAS_BREAK.closedMondays.includes(monday));
}

export function defaultEmeraldPlan(today: string): EmeraldPlanInput {
  const starts = emeraldCourseStarts();
  const start = starts.find(date => date >= ukAddDays(today, 28)) ?? starts[0];
  return {
    course: 'gen1', start, weeks: 4, stayType: 'homestay', room: 'single', stayWeeks: 4,
    bathroom: false, diet: false, lunch: false, exam: 'none', individualHours: 0, transfer: 'arrival',
  };
}

export function defaultEmeraldQuote(today: string): EmeraldQuoteInput {
  return { today, studentName: '', sharedTransfer: false, plans: [defaultEmeraldPlan(today)] };
}

function homestayLines(plan: EmeraldPlanInput, weeks: number, result: EmeraldPlanResult): void {
  const single = plan.room === 'single';
  const weekly = single ? EMERALD_HOMESTAY.single : EMERALD_HOMESTAY.twin;
  result.required.push({
    key: 'stay', label: `住宿：寄宿家庭${single ? '单人间' : '双人间（两人同住）'}`,
    note: `含早餐和晚餐，每周${weekly}欧元 × ${weeks}周（每周7晚）`, amount: weekly * weeks,
  });
  if (!single) result.warnings.push('寄宿家庭双人间供两人同住，视房源而定');
  const extras: Array<[boolean, string, string, number, string]> = [
    [plan.bathroom, 'stay-bathroom', '寄宿家庭独立卫浴', EMERALD_HOMESTAY.bathroom, ''],
    [plan.diet, 'stay-diet', '特殊饮食（寄宿家庭）', EMERALD_HOMESTAY.diet, '素食、无麸质、乳糖不耐、坚果过敏等'],
    [plan.lunch, 'stay-lunch', '学校热午餐券（周一至周五）', EMERALD_HOMESTAY.lunch, ''],
  ];
  for (const [on, key, label, price, note] of extras) {
    if (on) result.required.push({ key, label, note: [note, `每周${price}欧元 × ${weeks}周`].filter(Boolean).join('，'), amount: price * weeks });
  }

  const mondays = weekMondays(plan.start, weeks);
  const summerWeeks = mondays.filter(monday => EMERALD_SUMMER_SUPPLEMENT_MONTHS.includes(monthOf(monday))).length;
  if (weeks <= EMERALD_HOMESTAY.summerMaxWeeks && summerWeeks) {
    result.required.push({
      key: 'stay-summer', label: '寄宿家庭暑期附加费', note: `6–9月住11周以内，每周${EMERALD_HOMESTAY.summer}欧元 × ${summerWeeks}周`,
      amount: EMERALD_HOMESTAY.summer * summerWeeks,
    });
  }
  const christmasWeeks = mondays.filter(monday => EMERALD_CHRISTMAS_BREAK.closedMondays.includes(monday)).length;
  if (christmasWeeks) {
    result.required.push({
      key: 'stay-christmas', label: '寄宿家庭圣诞期间附加费', note: `每周${EMERALD_HOMESTAY.christmas}欧元 × ${christmasWeeks}周；圣诞期间房源很少`,
      amount: EMERALD_HOMESTAY.christmas * christmasWeeks,
    });
  }
  result.includes.push({
    key: 'stay', label: '住宿',
    value: `寄宿家庭${single ? '单人间' : '双人间'}，{{含早餐和晚餐}}${plan.bathroom ? '，独立卫浴' : ''}；周六或周日入住`,
  });
  result.optional.push({ key: 'extra-night', label: '寄宿家庭加住', price: `每晚${EMERALD_HOMESTAY.extraNight}欧元`, note: '视房源而定，需提前申请' });
}

function residenceLines(plan: EmeraldPlanInput, weeks: number, result: EmeraldPlanResult): void {
  const mondays = weekMondays(plan.start, weeks);
  const summer = mondays.filter(monday => EMERALD_RESIDENCE.summerMonths.includes(monthOf(monday))).length;
  const yearRound = weeks - summer;
  const parts = [
    yearRound ? `全年宿舍每周${EMERALD_RESIDENCE.yearRound}欧元起 × ${yearRound}周` : '',
    summer ? `暑期宿舍（6–8月）每周${EMERALD_RESIDENCE.summer}欧元起 × ${summer}周` : '',
  ].filter(Boolean);
  result.required.push({
    key: 'stay', label: '住宿：学生宿舍单人间（自己做饭）', note: parts.join('；'),
    amount: EMERALD_RESIDENCE.yearRound * yearRound + EMERALD_RESIDENCE.summer * summer,
  });
  result.warnings.push('学生宿舍按学校公布的起价计算，具体宿舍和价格以学校确认的房源为准');
  result.includes.push({ key: 'stay', label: '住宿', value: '学生宿舍单人间，不含餐，共用厨房；只能周日入住' });
  result.optional.push({
    key: 'residence-deposit', label: '宿舍押金', tag: '入住当天付', price: `${EMERALD_RESIDENCE.deposit}欧元`,
    note: '交回钥匙、房间无损坏即退还',
  });
}

function stayLines(plan: EmeraldPlanInput, result: EmeraldPlanResult): void {
  if (plan.stayType === 'none') {
    result.includes.push({ key: 'stay', label: '住宿', value: '不含' });
    return;
  }
  const weeks = Math.max(0, Math.floor(plan.stayWeeks));
  if (weeks < 1) {
    result.issues.push('住宿至少1周');
    return;
  }
  if (plan.stayType === 'homestay') homestayLines(plan, weeks, result);
  else residenceLines(plan, weeks, result);
  result.required.push({ key: 'placement', label: '住宿安排费', note: '一次性', amount: EMERALD_FEES.placement });
}

function transferLine(input: EmeraldQuoteInput, plan: EmeraldPlanInput, result: EmeraldPlanResult): void {
  const each = input.sharedTransfer ? EMERALD_FEES.transferShared : EMERALD_FEES.transfer;
  if (plan.transfer === 'none') {
    result.optional.push({
      key: 'transfer', label: '都柏林机场接送', tag: '不在报价内',
      price: `每程${EMERALD_FEES.transfer}欧元`, note: `一起预订的学生拼车每人每程${EMERALD_FEES.transferShared}欧元`,
    });
    return;
  }
  const trips = plan.transfer === 'return' ? 2 : 1;
  result.required.push({
    key: 'transfer', label: plan.transfer === 'return' ? '接机＋送机' : '接机',
    note: `${input.sharedTransfer ? '一起预订拼车，' : ''}每程${each}欧元 × ${trips}程`, amount: each * trips,
  });
}

function individualLine(plan: EmeraldPlanInput, result: EmeraldPlanResult): void {
  const hours = Math.max(0, Math.floor(plan.individualHours || 0));
  if (hours > 0) {
    result.required.push({
      key: 'individual', label: '加购一对一课', note: `每小时${EMERALD_FEES.individualHour}欧元 × ${hours}小时`, amount: hours * EMERALD_FEES.individualHour,
    });
  } else {
    result.optional.push({ key: 'individual', label: '加购一对一课', price: `每小时${EMERALD_FEES.individualHour}欧元` });
  }
}

export function computeEmeraldPlan(input: EmeraldQuoteInput, plan: EmeraldPlanInput): EmeraldPlanResult {
  const result: EmeraldPlanResult = {
    title: '', weeks: 0, required: [], includes: [], optional: [], issues: [], warnings: [], total: null, dateText: '',
  };
  const course = emeraldCourse(plan.course);
  const year = course.kind === 'year';
  let weeks = Math.max(0, Math.floor(plan.weeks));
  let start = plan.start;
  let end = '';

  if (course.kind === 'cambridge') {
    const session = EMERALD_CAMBRIDGE_SESSIONS.find(item => item.start === plan.start);
    if (!session) {
      result.issues.push('剑桥备考只在2027年3月15日和9月20日开课，请重新选择开课日期');
    } else {
      weeks = session.weeks;
      start = session.start;
      end = session.end;
      result.warnings.push(`剑桥考试在结课后的${ukDateText(session.examDate)}，考试费另付；开课日期为暂定，人数不足可能不开班`);
    }
  } else {
    if (!start || !isMonday(start) || start < EMERALD_FIRST_START || start > EMERALD_LAST_START) {
      result.issues.push('请选择2027年的开课日期（每周一）');
    }
    if (weeks < course.minWeeks || weeks > course.maxWeeks) {
      result.issues.push(`${course.shortName}可报${course.minWeeks}–${course.maxWeeks}周`);
    }
  }

  const tuition = weeks >= 1 ? emeraldTuition(course, weeks) : null;
  result.weeks = weeks;
  result.title = `${course.shortName}·${weeks}周`;

  if (tuition !== null) {
    let note = '';
    if (year) {
      const yearPrice = course.year!;
      note = weeks === 25 ? '25周课程价'
        : weeks === 35 ? '35周课程价'
          : `25周${money(yearPrice.weeks25)}欧元＋多读${weeks - 25}周 × ${yearPrice.extra25}欧元`;
    } else if (course.kind === 'cambridge') {
      note = `固定开课12周，每周${emeraldWeeklyPrice(course, weeks)}欧元`;
    } else if (course.kind === 'flat') {
      note = `每周${course.weekly}欧元 × ${weeks}周`;
    } else {
      note = `${weeks}周价格档，每周${emeraldWeeklyPrice(course, weeks)}欧元 × ${weeks}周`;
    }
    result.required.push({ key: 'tuition', label: `课程学费：${course.name}`, note, amount: tuition });
  }

  const study = start && weeks > 0 ? weekMondays(start, weeks) : [];
  if (crossesChristmas(start, weeks)) {
    result.warnings.push('2027年12月19日–2028年1月3日学校圣诞放假，这两周照常计入课程周数，不顺延、不退费');
  }
  const holidays = EMERALD_PUBLIC_HOLIDAYS_2027.filter(holiday =>
    study.some(monday => holiday.date >= monday && holiday.date <= ukAddDays(monday, 4)));
  if (holidays.length) result.warnings.push(`课程期间遇公共假日停课（${holidays.map(holiday => holiday.name).join('、')}），缺课不退费`);
  const startsTuesday = HOLIDAY_DATES.includes(start);

  result.required.push({ key: 'registration', label: '注册费', note: '一次性', amount: EMERALD_FEES.registration });
  result.required.push({
    key: 'textbook', label: '课本费', note: `按1本计；换新课本时另购，每本${EMERALD_FEES.textbook}欧元，视个人学习进度而定`,
    amount: EMERALD_FEES.textbook,
  });
  result.required.push({ key: 'bank', label: '非欧盟银行付款手续费', note: '从欧盟以外的银行汇款时收取', amount: EMERALD_FEES.bankNonEu });

  if (year) {
    result.required.push({
      key: 'medical', label: '医疗保险', note: '非欧盟学生学年课程学校自动加入，保期1年', amount: EMERALD_FEES.medical,
    });
    result.required.push({
      key: 'exam-deposit', label: '考试押金', note: '学年课程须报名并参加认可的英语考试，预订时付', amount: EMERALD_FEES.examDeposit,
    });
    result.optional.push({
      key: 'pel', label: '学费保障保险（PEL）', tag: '学年课程必付', price: '金额请咨询顾问',
      note: '非欧盟学年课程学生按TrustEd规定购买',
    });
  } else if (weeks > EMERALD_REGISTER_OVER_WEEKS) {
    result.optional.push({
      key: 'medical', label: '医疗保险', price: `每年${EMERALD_FEES.medical}欧元`,
      note: '超过12周的非欧盟学生须在爱尔兰登记居留，须持有效医疗保险；可由学校代办',
    });
  } else {
    result.optional.push({ key: 'medical', label: '医疗保险', price: `每年${EMERALD_FEES.medical}欧元`, note: '短期课程也可自备旅行医疗保险' });
  }

  if (!year) {
    const exam = EMERALD_EXAMS.find(item => item.id === plan.exam);
    if (exam) {
      result.required.push({ key: 'exam', label: `考试报名：${exam.name}`, note: '可能需提前12周报名', amount: exam.price });
    } else {
      result.optional.push({
        key: 'exam', label: '考试报名', price: `${Math.min(...EMERALD_EXAMS.map(item => item.price))}–${Math.max(...EMERALD_EXAMS.map(item => item.price))}欧元`,
        note: EMERALD_EXAMS.map(item => `${item.name} ${item.price}欧元`).join('；'),
      });
    }
  }

  result.includes.push(
    { key: 'course', label: '课程', value: `${course.hoursText}，每节课60分钟，周一至周五上课` },
    { key: 'level', label: '级别', value: `${course.level}；开课前在线口试和笔试分级` },
    {
      key: 'included', label: '学费包含',
      value: '{{教学讲义、学习中心和Wi‑Fi、欢迎包、开课前测评、结业证书、社交活动安排、学生服务平台}}（课本另付）',
    },
  );
  if (weeks > EMERALD_REGISTER_OVER_WEEKS) {
    result.optional.push({
      key: 'immigration', label: '爱尔兰居留登记（IRP）', tag: '付给移民局', price: `${EMERALD_FEES.immigration}欧元`,
      note: '课程超过12周的非欧盟学生到爱尔兰后登记，以移民局最新收费为准',
    });
  }

  stayLines(plan, result);
  transferLine(input, plan, result);
  individualLine(plan, result);

  if (weeks > 0 && start && (course.kind === 'cambridge' ? end : study.length === weeks)) {
    const courseEnd = end || ukAddDays(study[study.length - 1], 4);
    const firstDay = startsTuesday ? ukAddDays(start, 1) : start;
    const stayWeeks = Math.max(0, Math.floor(plan.stayWeeks));
    const stayText = plan.stayType === 'none' || stayWeeks < 1
      ? ''
      : `\n住宿：${ukShortDateText(ukAddDays(start, -1))}入住，共${stayWeeks}周（${stayWeeks * 7}晚）`;
    result.dateText = `课程：${ukDateText(firstDay)}–${ukShortDateText(courseEnd)}${startsTuesday ? '（周一公共假日，周二开课）' : ''}${stayText}`;
  } else {
    result.dateText = '日期待选';
  }

  const numbers = result.required.map(line => line.amount).filter((amount): amount is number => typeof amount === 'number');
  result.total = result.issues.length || tuition === null ? null : numbers.reduce((sum, amount) => sum + amount, 0);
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

export function buildEmeraldSheet(input: EmeraldQuoteInput, quoteDate: string, rate: EmeraldQuoteRate,
  contact: Omit<UkQuoteContact, 'website'>): UkQuoteSheet {
  const results = input.plans.map(plan => computeEmeraldPlan(input, plan));
  const multiple = results.length > 1;
  const tags = multiple ? UK_QUOTE_PLAN_TAGS.slice(0, results.length) : [''];

  const requiredRows: UkQuoteMoneyRow[] = unionKeys(results.map(result => result.required)).map(key => {
    const lines = results.map(result => result.required.find(line => line.key === key));
    const labels = lines.map(line => line?.label);
    const first = lines.find(Boolean)!;
    const sameLabel = new Set(labels.filter(Boolean)).size === 1;
    const label = sameLabel ? first.label : first.label.split('：')[0];
    const notes = sameLabel ? lines.map(line => line?.note) : lines.map(line => line ? [line.label.split('：')[1], line.note].filter(Boolean).join('，') : undefined);
    return { label, note: combined(notes, tags), amounts: lines.map(line => line ? line.amount : null) };
  });
  const includeRows: UkQuoteTextRow[] = unionKeys(results.map(result => result.includes)).map(key => {
    const values = results.map(result => result.includes.find(item => item.key === key)?.value ?? '不含');
    const label = results.map(result => result.includes.find(item => item.key === key)).find(Boolean)!.label;
    return { label, values: new Set(values).size === 1 ? [values[0]] : values };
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
  const usableRate = rate.eurToCny !== null && Number.isFinite(rate.eurToCny) && rate.eurToCny > 0 ? rate.eurToCny : null;

  const weeksList = [...new Set(results.map(result => result.weeks))];
  const weeksText = weeksList.length === 1 && weeksList[0] > 0 ? `${weeksList[0]}周` : '';
  const courseIds = [...new Set(input.plans.map(plan => plan.course))];
  const course = courseIds.length === 1 ? emeraldCourse(courseIds[0]) : undefined;
  const title = `Emerald 都柏林 ${weeksText}报价`;
  const subtitle = `${course ? course.name : '成人英语课程'}${multiple ? '｜两种方案对比' : ''}`;

  const requirement = course
    ? `${course.minAge}岁以上\n${course.level}`
    : '18岁以上（一对一和高管课程21岁以上）\n不设零基础班';
  const info: UkQuoteInfoItem[] = [
    { label: '学校', value: 'Emerald Cultural Institute（爱蒙路学院）\n都柏林Palmerston Park校区，获TrustEd Ireland质量标章' },
    { label: '入学要求', value: requirement },
  ];
  const student = input.studentName.trim();
  if (student) info.push({ label: '学生', value: student, wide: true });
  const dateValues = results.map(result => result.dateText || '日期待选');
  info.push({
    label: weeksText ? `日期（课程${weeksText}）` : '日期',
    value: new Set(dateValues).size === 1 ? dateValues[0] : dateValues.map((value, index) => `${tags[index]}：${value}`).join('\n'),
    wide: true,
  });

  const notes = [
    '以上为2027年价格（2027年开课），报名前以学校最终确认为准。',
    '费用以欧元计，人民币按参考汇率估算，最终以实际支付汇率为准；信用卡付款学校另收3%手续费。',
    '不含机票、签证、个人零花钱和自费活动。',
    '课程每周一开课，周一遇公共假日改周二开课；公共假日停课，缺课不退费。',
  ];
  if (input.plans.some(plan => plan.stayType !== 'none')) {
    notes.push('住宿按每周7晚计；寄宿家庭周六或周日入住，学生宿舍只能周日入住；房间以学校最终确认为准。');
  }
  notes.push('课程安排、活动和住宿规定仅供参考，以学校实际安排为准。');
  if (results.some(result => result.weeks >= EMERALD_YEAR_MIN_WEEKS)) {
    notes.push('学年课程可申请爱尔兰学生签证（Stamp 2）：上课期间每周最多打工20小时，12月15日–1月15日和6–9月每周最多40小时；以爱尔兰移民局最新规定为准。');
  }
  notes.push(...warnings);

  return {
    fileName: `${title}.png`,
    schoolName: 'Emerald Cultural Institute',
    eyebrow: '爱尔兰 · 都柏林南城 Rathgar',
    title,
    subtitle,
    quoteDate,
    currencyLabel: '欧元',
    info,
    plans: results.map((result, index) => ({ tag: tags[index], title: result.title })),
    requiredRows,
    requiredTotals: totals,
    requiredTotalsCny: totals.map(total => ukCny(total, usableRate)),
    rateNote: usableRate
      ? `人民币按1欧元≈${usableRate.toFixed(4)}元估算（汇率日期${rate.date}），最终以实际支付汇率为准。`
      : '人民币汇率待更新，汇率更新后再保存报价图片。',
    includeRows,
    examplesTitle: '学校服务（以学校当期安排为准）',
    examples: [
      { label: '学习', text: '个人导师面谈、每周测验、下午免费学习俱乐部、GELnet在线学习平台' },
      { label: '生活', text: '下午社交和文化活动、在爱尔兰生活和求职讲座、租房和安全讲座、IRP和PPS号码办理指导' },
    ],
    optionalRows,
    optionalNote: '按需自选，不含在以上费用中',
    notes,
    contact: { ...contact, website: UK_QUOTE_WEBSITE },
    issues,
    warnings,
  };
}

// Emerald Cultural Institute (Dublin, Ireland): 2027 adult prices, all in euros ("2027 Emerald Adult Price List",
// received 2026-11-30). Sources and open questions: docs/emerald-source-2026-11-26.md.
// Pure data: no Angular, DOM, storage or regex lookbehind (mini program compatible).

export type EmeraldTierKey = 'ie20' | 'ie25' | 'ie26';
export type EmeraldCourseKind = 'tier' | 'cambridge' | 'year' | 'flat';
export type EmeraldCourseId =
  | 'gen1' | 'gen2' | 'gen4' | 'gen5b' | 'gen6' | 'gen7' | 'gen8' | 'gen5a'
  | 'ayp1' | 'ayp2' | 'ayp3' | 'spc1c' | 'spc1b' | 'spc1a' | 'spc3';
export type EmeraldStayType = 'none' | 'homestay' | 'residence';
export type EmeraldRoomId = 'single' | 'twin';
export type EmeraldExamId = 'none' | 'fce' | 'cae' | 'ielts' | 'oxford';

/** Weekly price by total course weeks; every week is charged at the tier of the total. */
export interface EmeraldTier {
  minWeeks: number;
  maxWeeks: number;
  ie20: number;
  ie25: number;
  ie26: number;
}

export const EMERALD_TIERS: EmeraldTier[] = [
  { minWeeks: 1, maxWeeks: 4, ie20: 390, ie25: 810, ie26: 485 },
  { minWeeks: 5, maxWeeks: 11, ie20: 365, ie25: 775, ie26: 455 },
  { minWeeks: 12, maxWeeks: 24, ie20: 340, ie25: 750, ie26: 430 },
];

/** Academic Year: package price for 25 or 35 weeks, plus a price for each week beyond 25 (or beyond 35). */
export interface EmeraldYearPrice {
  weeks25: number;
  extra25: number;
  weeks35: number;
  extra35: number;
}

export interface EmeraldCourse {
  id: EmeraldCourseId;
  code: string;
  group: string;
  name: string;
  shortName: string;
  englishName: string;
  hoursText: string;
  kind: EmeraldCourseKind;
  tierKey?: EmeraldTierKey;
  year?: EmeraldYearPrice;
  /** Euros per week for the specialised courses. */
  weekly?: number;
  minWeeks: number;
  maxWeeks: number;
  minAge: number;
  level: string;
}

const GENERAL = '综合英语课程（1–24周）';
const EXAM = '考试备考';
const YEAR = '学年课程（25–35周，可申请学生签证）';
const SPECIAL = '一对一和高管课程（21岁以上）';

export const EMERALD_COURSES: EmeraldCourse[] = [
  {
    id: 'gen1', code: 'GEN1', group: GENERAL, name: '综合英语（每周20小时小班课）', shortName: '综合英语20小时',
    englishName: 'Integrated English', hoursText: '每周20小时小班课', kind: 'tier', tierKey: 'ie20',
    minWeeks: 1, maxWeeks: 24, minAge: 18, level: 'A1–C1（不设零基础班）',
  },
  {
    id: 'gen4', code: 'GEN4', group: GENERAL, name: '综合英语＋口语（每周26小时小班课）', shortName: '综合英语＋口语26小时',
    englishName: 'Integrated English Plus Speaking Skills', hoursText: '每周26小时小班课', kind: 'tier', tierKey: 'ie26',
    minWeeks: 1, maxWeeks: 24, minAge: 18, level: 'A2起，开A2、B1、B2三个级别',
  },
  {
    id: 'gen2', code: 'GEN2', group: GENERAL, name: '综合英语＋一对一（每周20小时小班＋5小时一对一）', shortName: '综合英语＋一对一',
    englishName: 'Integrated English Plus Individual Tuition', hoursText: '每周20小时小班课＋5小时一对一', kind: 'tier', tierKey: 'ie25',
    minWeeks: 1, maxWeeks: 24, minAge: 18, level: 'A1–C1（不设零基础班）',
  },
  {
    id: 'gen7', code: 'GEN7', group: GENERAL, name: '综合英语＋商务英语（每周26小时小班课）', shortName: '综合英语＋商务英语',
    englishName: 'Integrated English Plus Business', hoursText: '每周26小时小班课', kind: 'tier', tierKey: 'ie26',
    minWeeks: 1, maxWeeks: 24, minAge: 18, level: '至少B2',
  },
  {
    id: 'gen8', code: 'GEN8', group: GENERAL, name: '综合英语＋学术英语（每周26小时小班课）', shortName: '综合英语＋学术英语',
    englishName: 'Integrated English Plus EAP', hoursText: '每周26小时小班课', kind: 'tier', tierKey: 'ie26',
    minWeeks: 1, maxWeeks: 24, minAge: 18, level: '至少B2',
  },
  {
    id: 'gen5b', code: 'GEN5B', group: EXAM, name: '雅思备考（每周20小时小班课）', shortName: '雅思备考20小时',
    englishName: 'IELTS Preparation', hoursText: '每周20小时小班课', kind: 'tier', tierKey: 'ie20',
    minWeeks: 1, maxWeeks: 24, minAge: 18, level: '目标5.5分起，入学需测试',
  },
  {
    id: 'gen6', code: 'GEN6', group: EXAM, name: '综合英语＋雅思（每周26小时小班课）', shortName: '综合英语＋雅思26小时',
    englishName: 'Integrated English Plus IELTS Preparation', hoursText: '每周26小时小班课', kind: 'tier', tierKey: 'ie26',
    minWeeks: 1, maxWeeks: 24, minAge: 18, level: '目标5.5分起，入学需测试',
  },
  {
    id: 'gen5a', code: 'GEN5A', group: EXAM, name: '剑桥FCE／CAE备考（固定开课，12周）', shortName: '剑桥考试备考',
    englishName: 'Cambridge Preparation (FCE, CAE)', hoursText: '每周20小时小班课', kind: 'cambridge', tierKey: 'ie20',
    minWeeks: 12, maxWeeks: 12, minAge: 18, level: 'FCE约B2、CAE约C1，入学需测试',
  },
  {
    id: 'ayp1', code: 'AYP1', group: YEAR, name: '学年课程1（每周20小时小班课）', shortName: '学年课程1',
    englishName: 'Academic Year Programme 1', hoursText: '每周20小时小班课', kind: 'year',
    year: { weeks25: 6600, extra25: 255, weeks35: 9100, extra35: 250 }, minWeeks: 25, maxWeeks: 35, minAge: 18, level: 'A1起（不设零基础班）',
  },
  {
    id: 'ayp2', code: 'AYP2', group: YEAR, name: '学年课程2（每周26小时，下午小班课）', shortName: '学年课程2',
    englishName: 'Academic Year Programme 2', hoursText: '每周26小时小班课（下午上课）', kind: 'year',
    year: { weeks25: 8720, extra25: 345, weeks35: 12050, extra35: 340 }, minWeeks: 25, maxWeeks: 35, minAge: 18, level: 'A2起',
  },
  {
    id: 'ayp3', code: 'AYP3', group: YEAR, name: '学年课程3（平均每周23小时小班课）', shortName: '学年课程3',
    englishName: 'Academic Year Programme 3', hoursText: '平均每周23小时小班课（20小时和26小时课程组合）', kind: 'year',
    year: { weeks25: 7675, extra25: 300, weeks35: 10570, extra35: 295 }, minWeeks: 25, maxWeeks: 35, minAge: 18, level: 'A1起（不设零基础班）',
  },
  {
    id: 'spc1c', code: 'SPC1 C', group: SPECIAL, name: '个人强化课程（每周20小时一对一）', shortName: '一对一20小时',
    englishName: 'Personal Intensive Course', hoursText: '每周20小时一对一', kind: 'flat', weekly: 1660,
    minWeeks: 1, maxWeeks: 24, minAge: 21, level: '各级别，零基础也可',
  },
  {
    id: 'spc1b', code: 'SPC1 B', group: SPECIAL, name: '个人强化课程（每周25小时一对一）', shortName: '一对一25小时',
    englishName: 'Personal Intensive Course', hoursText: '每周25小时一对一', kind: 'flat', weekly: 2050,
    minWeeks: 1, maxWeeks: 24, minAge: 21, level: '各级别，零基础也可',
  },
  {
    id: 'spc1a', code: 'SPC1 A', group: SPECIAL, name: '个人强化课程（每周30小时一对一）', shortName: '一对一30小时',
    englishName: 'Personal Intensive Course', hoursText: '每周30小时一对一', kind: 'flat', weekly: 2430,
    minWeeks: 1, maxWeeks: 24, minAge: 21, level: '各级别，零基础也可',
  },
  {
    id: 'spc3', code: 'SPC3', group: SPECIAL, name: '强化组合课程（每周20小时小班＋10小时一对一）', shortName: '强化组合课程',
    englishName: 'Intensive Combined Course', hoursText: '每周20小时小班课＋10小时一对一', kind: 'flat', weekly: 1220,
    minWeeks: 1, maxWeeks: 24, minAge: 21, level: 'A1–C1（不设零基础班）',
  },
];

export interface EmeraldCambridgeSession {
  start: string;
  end: string;
  weeks: number;
  examDate: string;
}

/** 2027 Cambridge FCE and CAE courses (provisional dates; they run only with enough students). */
export const EMERALD_CAMBRIDGE_SESSIONS: EmeraldCambridgeSession[] = [
  { start: '2027-03-15', end: '2027-06-04', weeks: 12, examDate: '2027-06-05' },
  { start: '2027-09-20', end: '2027-12-10', weeks: 12, examDate: '2027-12-11' },
];

export const EMERALD_HOMESTAY = {
  single: 300,
  twin: 275,
  extraNight: 45,
  diet: 45,
  lunch: 65,
  bathroom: 80,
  christmas: 75,
  summer: 40,
  /** The summer supplement applies to homestay bookings up to this many weeks. */
  summerMaxWeeks: 11,
};

/** Student residences, self-catering single rooms; "from" prices. */
export const EMERALD_RESIDENCE = {
  yearRound: 395,
  summer: 415,
  /** Months (1–12) of the summer university residence. */
  summerMonths: [6, 7, 8],
  deposit: 150,
};

export const EMERALD_FEES = {
  registration: 100,
  /** Per textbook; a student buys another one at each change of book (user decision 2026-11-30). */
  textbook: 55,
  bankNonEu: 35,
  medical: 170,
  examDeposit: 180,
  placement: 100,
  transfer: 115,
  transferShared: 70,
  individualHour: 95,
  immigration: 300,
  accommodationChange: 100,
  postponement: 200,
  visaRefusalAdmin: 265,
  creditCardRate: 0.03,
};

export interface EmeraldExam {
  id: Exclude<EmeraldExamId, 'none'>;
  name: string;
  price: number;
}

export const EMERALD_EXAMS: EmeraldExam[] = [
  { id: 'fce', name: '剑桥 FCE（B2 First）', price: 265 },
  { id: 'cae', name: '剑桥 CAE（C1 Advanced）', price: 265 },
  { id: 'ielts', name: '雅思', price: 240 },
  { id: 'oxford', name: '牛津英语测试（Oxford Test of English，四项）', price: 195 },
];
export const EMERALD_TOEIC_FROM = 195;
export const EMERALD_OXFORD_MODULE = 75;

/** Weeks of the Academic Year Programme; non-EU students may work part-time on its Stamp 2 permission. */
export const EMERALD_YEAR_MIN_WEEKS = 25;
/** Non-EU students on courses longer than this register with immigration and need medical insurance. */
export const EMERALD_REGISTER_OVER_WEEKS = 12;

/** 2027 Mondays on which a course can start (2027 prices). */
export const EMERALD_FIRST_START = '2027-01-04';
export const EMERALD_LAST_START = '2027-12-13';

export interface EmeraldHoliday {
  date: string;
  name: string;
}

export const EMERALD_PUBLIC_HOLIDAYS_2027: EmeraldHoliday[] = [
  { date: '2027-01-01', name: '元旦' },
  { date: '2027-02-01', name: '圣布里吉德节（St Brigid’s Day）' },
  { date: '2027-03-17', name: '圣帕特里克节（St Patrick’s Day）' },
  { date: '2027-03-29', name: '复活节周一' },
  { date: '2027-05-03', name: '五月公共假日' },
  { date: '2027-06-07', name: '六月公共假日' },
  { date: '2027-08-02', name: '八月公共假日' },
  { date: '2027-10-25', name: '十月公共假日' },
];

/**
 * School closed 2027-12-19 to 2028-01-03 inclusive. User decision 2026-11-30: the two closed weeks count as
 * ordinary course weeks (no extension, no refund) and the course keeps its 2027 price.
 */
export const EMERALD_CHRISTMAS_BREAK = {
  start: '2027-12-19',
  end: '2028-01-03',
  closedMondays: ['2027-12-20', '2027-12-27'],
};

/**
 * Homestay summer supplement months. User decision 2026-11-30: follow the price table (bookings of 1–11 weeks,
 * June to September), not the narrower July–August wording in the terms.
 */
export const EMERALD_SUMMER_SUPPLEMENT_MONTHS = [6, 7, 8, 9];

export function emeraldCourse(id: EmeraldCourseId): EmeraldCourse {
  return EMERALD_COURSES.find(course => course.id === id) ?? EMERALD_COURSES[0];
}

export function emeraldTier(weeks: number): EmeraldTier | undefined {
  return EMERALD_TIERS.find(tier => weeks >= tier.minWeeks && weeks <= tier.maxWeeks);
}

/** Tuition in euros for a course of `weeks` weeks, or null when the course cannot be booked for that length. */
export function emeraldTuition(course: EmeraldCourse, weeks: number): number | null {
  if (weeks < course.minWeeks || weeks > course.maxWeeks) return null;
  if (course.kind === 'year' && course.year) {
    const year = course.year;
    return weeks >= 35 ? year.weeks35 + (weeks - 35) * year.extra35 : year.weeks25 + (weeks - 25) * year.extra25;
  }
  if (course.kind === 'flat') return (course.weekly ?? 0) * weeks;
  const tier = emeraldTier(weeks);
  return tier && course.tierKey ? tier[course.tierKey] * weeks : null;
}

export function emeraldWeeklyPrice(course: EmeraldCourse, weeks: number): number | null {
  if (course.kind === 'flat') return course.weekly ?? null;
  if (course.kind === 'year') return null;
  const tier = emeraldTier(weeks);
  return tier && course.tierKey ? tier[course.tierKey] : null;
}

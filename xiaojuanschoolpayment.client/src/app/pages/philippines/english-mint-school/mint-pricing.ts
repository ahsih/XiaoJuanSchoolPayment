export const MINT_WEEK_OPTIONS = [4, 8, 12, 16, 20, 24] as const;
export const MINT_LOCAL_FEE_WEEKS = [4, 8, 12, 16, 20, 24] as const;
export const MINT_PRICE_WEEKS = [1, 2, 3, 4, 8, 12, 16, 20, 24] as const;
export type MintQuoteWeeks = typeof MINT_WEEK_OPTIONS[number];
export type MintLocalFeeWeeks = typeof MINT_LOCAL_FEE_WEEKS[number];

export interface MintCourse {
  id: string;
  name: string;
  chineseName: string;
  schedule: string;
  suitable: string;
  prices: Record<number, number>;
}

export interface MintRoom {
  id: string;
  name: string;
  description: string;
  prices: Record<number, number>;
}

const price = (values: number[]) => Object.fromEntries(
  MINT_PRICE_WEEKS.map((weeks, index) => [weeks, values[index]]),
) as Record<number, number>;

export const MINT_COURSES: MintCourse[] = [
  { id: 'adult-esl', name: 'Adult ESL', chineseName: '成人综合英语', schedule: '每天4节一对一＋2节1:2 Speak-Up Duo＋2节1:8 Debate / Roundtable', suitable: '希望均衡训练听、说、读、写，并增加口语互动的成人学生。', prices: price([420, 625, 800, 950, 1900, 2850, 3800, 4750, 5700]) },
  { id: 'junior-esl', name: 'Junior ESL', chineseName: '青少年英语', schedule: '每天4节一对一＋4节团体课', suitable: 'Pre-A1至B1的青少年；具体分班按年龄和英语水平安排。', prices: price([550, 825, 1055, 1250, 2500, 3750, 5000, 6250, 7500]) },
  { id: 'speaking-master', name: 'Speaking Master', chineseName: '口语强化', schedule: '每天4节一对一＋2节1:2 Speak-Up Duo', suitable: '希望集中训练表达、互动与口语反应的学生。', prices: price([400, 600, 760, 900, 1800, 2700, 3600, 4500, 5400]) },
  { id: 'lite-esl', name: 'Lite ESL', chineseName: '轻量综合英语', schedule: '每天4节一对一；可参加开放的视听课和图书馆自习', suitable: '希望保留更多自由时间、以一对一训练为主的学生。', prices: price([370, 560, 720, 850, 1700, 2550, 3400, 4250, 5100]) },
];

export const MINT_ROOMS: MintRoom[] = [
  { id: 'premium-single', name: '高级单人间（Premium Single）', description: '独立空间；实际房间、楼层与空房以学校确认结果为准。', prices: price([540, 810, 1080, 1350, 2700, 4050, 5400, 6750, 8100]) },
  { id: 'premium-twin', name: '高级双人间（Premium Twin）', description: '两人入住；实际房间、室友与空房以学校确认结果为准。', prices: price([400, 600, 800, 1000, 2000, 3000, 4000, 5000, 6000]) },
  { id: 'deluxe-single', name: '标准单人间（Deluxe Single）', description: '标准房型的单人入住方案；实际空房须确认。', prices: price([480, 720, 960, 1200, 2400, 3600, 4800, 6000, 7200]) },
  { id: 'deluxe-twin', name: '标准双人间（Deluxe Twin）', description: '两人入住；2周成人及亲子全包方案使用此房型。', prices: price([380, 570, 760, 950, 1900, 2850, 3800, 4750, 5700]) },
];

export interface MintLocalFeeRow {
  id: string;
  name: string;
  amounts: Record<MintLocalFeeWeeks, number>;
  note: string;
}

const local = (values: number[]) => Object.fromEntries(
  MINT_LOCAL_FEE_WEEKS.map((weeks, index) => [weeks, values[index]]),
) as Record<MintLocalFeeWeeks, number>;

export const MINT_ACR_NOTE = '第一次签证续签时（8周起）办理一次。';

export const MINT_LOCAL_FEES: MintLocalFeeRow[] = [
  { id: 'deposit', name: '房间押金（可退）', amounts: local([3000, 3000, 3000, 3000, 3000, 3000]), note: '无损坏、无欠费时按学校规则结算退还；学校列明的当地费总额包含此项。' },
  { id: 'visa', name: '签证延期累计费用', amounts: local([0, 5140, 11550, 15990, 21030, 25470]), note: '按学校公布的对应周数累计金额估算，最终以移民局和学校实收为准。' },
  { id: 'ssp', name: 'SSP特殊学习许可证', amounts: local([7800, 7800, 7800, 7800, 7800, 7800]), note: '本次学习期间的一次性费用。' },
  { id: 'ssp-e-card', name: 'SSP E-Card', amounts: local([4500, 4500, 4500, 4500, 4500, 4500]), note: '与SSP相关的证件费用。' },
  // ACR I-Card comes with the first visa extension (user rule 2026-11-24), so 8 weeks pays it too.
  { id: 'acr', name: 'ACR I-Card', amounts: local([0, 4000, 4000, 4000, 4000, 4000]), note: MINT_ACR_NOTE },
  { id: 'pickup', name: '薄荷岛机场接机', amounts: local([500, 500, 500, 500, 500, 500]), note: '按薄荷岛邦劳国际机场（TAG）接机计算。' },
  { id: 'maintenance', name: '综合管理费', amounts: local([4000, 8000, 12000, 16000, 20000, 24000]), note: '按1,000比索／周计算。' },
  { id: 'water', name: '水费', amounts: local([1000, 2000, 3000, 4000, 5000, 6000]), note: '按250比索／周计算。' },
  { id: 'electricity', name: '基础电费', amounts: local([2000, 4000, 6000, 8000, 10000, 12000]), note: '每周包含20千瓦时；超出部分按20比索／千瓦时结算。' },
];

export const MINT_LOCAL_TOTALS: Record<MintLocalFeeWeeks, number> = {
  4: 22800, 8: 38940, 12: 52350, 16: 63790, 20: 75830, 24: 87270,
};

export const MINT_REGISTRATION_FEE = 100;

// 2027 first-half adult offer (school poster and message of 2026-12-04, docs/mint-source-2026-11-30.md): cash off
// tuition and accommodation by the student's total course weeks, plus an extra amount for a Deluxe Twin stay.
// Entry dates 2027/01/04–06/18 are the Monday class starts, so the Sunday arrivals 2027/01/03–06/13 qualify.
export const MINT_2027H1_OFFER = {
  baseId: 'mint-2027h1-base',
  twinId: 'mint-2027h1-deluxe-twin',
  courseIds: ['adult-esl', 'speaking-master', 'lite-esl'],
  roomId: 'deluxe-twin',
  arrivalStart: '2027-01-03',
  arrivalEnd: '2027-06-13',
  /** The card and FAQ hide the day after the last entry date. */
  until: '2027-06-19',
} as const;
/**
 * 思达启航 discount (user decisions 2026-12-04): 10% off course and room fees for students who register by 2026-12-31;
 * the school forbids agency discounts from 2027-01-01. Taken off the full price before the school's offers (user rule
 * 2026-11-24). Family packages (which include local fees) and the registration fee are left out.
 */
export const MINT_SIDA_DISCOUNT = {
  id: 'mint-sida-90',
  percent: 10,
  registrationEnd: '2026-12-31',
  courseIds: ['adult-esl', 'junior-esl', 'speaking-master', 'lite-esl'],
  /** The offer card hides from this day. */
  until: '2027-01-01',
} as const;

/** Today's local date (YYYY-MM-DD), the registration date of a quote; tests replace `today`. */
export const mintClock = {
  today: (): string => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  },
};

/** Tier start week → dollars; 4–7, 8–11, 12–15, 16–19, 20–23 and 24+ weeks. */
export const MINT_2027H1_BASE_TIERS: Record<string, number> = { 4: 300, 8: 600, 12: 900, 16: 1200, 20: 1500, 24: 1800 };
export const MINT_2027H1_TWIN_TIERS: Record<string, number> = { 4: 100, 8: 200, 12: 300, 16: 400, 20: 500, 24: 600 };

/** Amount of a week-tier table for `weeks` total course weeks: the highest tier that is not above them. */
export const mintTierAmount = (tiers: Record<string, number> | undefined, weeks: number): number => {
  const starts = Object.keys(tiers ?? {}).map(Number).filter(start => start > 0 && start <= weeks).sort((a, b) => b - a);
  return starts.length ? tiers![String(starts[0])] ?? 0 : 0;
};

// 2026/12/01–2027/02/28 family program, school guide and PPT of 2026-11-25 (docs/mint-family-source-2026-11-26.md).
export type MintFamilyCombination = 'one-one' | 'one-two' | 'two-one' | 'two-two';
export const MINT_FAMILY_WEEKS = [2, 3, 4, 6, 8, 10, 12] as const;
export const MINT_FAMILY_DEPOSIT = 500;

export const MINT_FAMILY_COMBINATIONS: { id: MintFamilyCombination; label: string; shortLabel: string; parents: number; children: number; room: string; roomNote: string }[] = [
  { id: 'one-one', label: '1位家长＋1位孩子', shortLabel: '1家长＋1孩子', parents: 1, children: 1, room: '1间Deluxe Twin双床房', roomNote: '' },
  { id: 'one-two', label: '1位家长＋2位孩子', shortLabel: '1家长＋2孩子', parents: 1, children: 2, room: '1间Deluxe Twin双床房', roomNote: '三人共住一间双床房，空间相对紧凑。' },
  { id: 'two-one', label: '2位家长＋1位孩子', shortLabel: '2家长＋1孩子', parents: 2, children: 1, room: '1间Triple三人房', roomNote: '学校目前只公布2至4周价格。' },
  { id: 'two-two', label: '2位家长＋2位孩子', shortLabel: '2家长＋2孩子', parents: 2, children: 2, room: '2间Deluxe Twin双床房', roomNote: '报名时须直接申请两间房套餐。' },
];

// Whole-family totals in dollars, deposit included. 2 parents + 1 child has no 6–12 week price yet (待学校确认).
export const MINT_FAMILY_PRICES: Record<MintFamilyCombination, Record<number, number>> = {
  'one-one': { 2: 3000, 3: 4000, 4: 5000, 6: 7500, 8: 10000, 10: 12500, 12: 15000 },
  'one-two': { 2: 3900, 3: 5200, 4: 6500, 6: 9750, 8: 13000, 10: 16250, 12: 19500 },
  'two-one': { 2: 3720, 3: 4960, 4: 6200 },
  'two-two': { 2: 6000, 3: 8000, 4: 10000, 6: 15000, 8: 20000, 10: 25000, 12: 30000 },
};

/** Content-document course id of a family group, e.g. family-one-one. */
export const mintFamilyCourseId = (combination: MintFamilyCombination): string => `family-${combination}`;
export const isMintFamilyCourse = (courseId: string): boolean => courseId.startsWith('family-');
export const mintFamilyOfCourse = (courseId: string) =>
  MINT_FAMILY_COMBINATIONS.find(item => mintFamilyCourseId(item.id) === courseId);
/** The family program runs 2026/12/01–2027/02/28; a family stay must fit inside it. */
export const MINT_FAMILY_PERIOD = { start: '2026-12-01', end: '2027-02-28' } as const;

/** Per non-studying parent; 2–3 weeks 150, 4–6 weeks 250, 8–10 weeks 350, 12+ weeks 500. */
export const mintFamilyNoCourseDeduction = (weeks: number): number => weeks >= 12 ? 500 : weeks >= 8 ? 350 : weeks >= 4 ? 250 : weeks >= 2 ? 150 : 0;

export const mintEndDate = (startDate: string, weeks: number): string => {
  const date = new Date(`${startDate}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== startDate || !Number.isInteger(weeks) || weeks <= 0) return '';
  date.setUTCDate(date.getUTCDate() + weeks * 7 - 1);
  return date.toISOString().slice(0, 10);
};

export const isSunday = (value: string): boolean => {
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && date.getUTCDay() === 0;
};

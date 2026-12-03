// CWA (Curious World Academy) 2027 prices from the school's "2027 Price List" (registrations from 2027-01-01)
// and "2027 Local Fee List" (effective 2027-01-03). Sources: docs/cwa-source-2026-11-30.md.
// Pure module: no Angular, DOM, storage or regex lookbehind, so the mini program can reuse it.

export type CwaRoomId = 'single' | 'twin' | 'triple' | 'quad';
export type CwaCourseId =
  | 'esl-standard'
  | 'esl-intensive'
  | 'esl-super-intensive'
  | 'test-standard'
  | 'test-intensive'
  | 'test-super-intensive'
  | 'workcation';
export type CwaVisaType = 'tourist30' | 'tourist59';

export const CWA_PRICE_YEAR = 2027;
export const CWA_REGISTRATION_FEE = 150;
export const CWA_MAX_WEEKS = 24;
export const CWA_SUMMER_SURCHARGE_RANGE = { start: '2027-07-04', end: '2027-08-28' } as const;
export const CWA_SUMMER_SURCHARGE_PER_WEEK = 60;

/** Course + room + three daily meals, US dollars per 4 weeks (school price table, VAT included). */
export const CWA_FOUR_WEEK_FEES: Record<CwaCourseId, Record<CwaRoomId, number>> = {
  'esl-standard': { single: 2100, twin: 1600, triple: 1500, quad: 1400 },
  'esl-intensive': { single: 2300, twin: 1800, triple: 1700, quad: 1600 },
  'esl-super-intensive': { single: 2400, twin: 1900, triple: 1800, quad: 1700 },
  'test-standard': { single: 2200, twin: 1700, triple: 1600, quad: 1500 },
  'test-intensive': { single: 2400, twin: 1900, triple: 1800, quad: 1700 },
  'test-super-intensive': { single: 2500, twin: 2000, triple: 1900, quad: 1800 },
  workcation: { single: 1900, twin: 1400, triple: 1300, quad: 1200 },
};

/** Accommodation-only price for a parent in a parent-child programme, US dollars per 4 weeks. */
export const CWA_PARENT_ROOM_FOUR_WEEK_FEES: Record<CwaRoomId, number> = {
  single: 1400,
  twin: 900,
  triple: 800,
  quad: 700,
};

const SHORT_STAY_PERCENT: Record<number, number> = { 1: 45, 2: 65, 3: 85 };

/** Long-term discount in dollars for the whole booking (school table: 8–24 weeks). */
export function cwaLongTermDiscount(weeks: number): number {
  if (weeks >= 24) return 100;
  if (weeks >= 20) return 80;
  if (weeks >= 16) return 60;
  if (weeks >= 12) return 40;
  if (weeks >= 8) return 20;
  return 0;
}

/** Package price for 1–24 weeks: 45/65/85% of 4 weeks under 4 weeks, then 4 weeks ÷ 4 × weeks less the long-term discount. */
export function cwaPackageFee(fourWeekFee: number, weeks: number): number {
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > CWA_MAX_WEEKS) return Number.NaN;
  if (weeks < 4) return (fourWeekFee * SHORT_STAY_PERCENT[weeks]) / 100;
  return (fourWeekFee * weeks) / 4 - cwaLongTermDiscount(weeks);
}

/** Workcation Light is offered only in the low season: April–June and September–January. */
const WORKCATION_MONTHS = [1, 4, 5, 6, 9, 10, 11, 12];

function parseIsoDate(value: string): number {
  const parts = value.split('-').map(Number);
  if (parts.length !== 3 || parts.some(part => !Number.isInteger(part))) return Number.NaN;
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

/** True when every day from the arrival Sunday to the leaving Saturday falls in a low-season month. */
export function cwaWorkcationAllowed(startIso: string, weeks: number): boolean {
  const start = parseIsoDate(startIso);
  if (Number.isNaN(start)) return false;
  const day = 86_400_000;
  for (let offset = 0; offset < weeks * 7; offset += 1) {
    const month = new Date(start + offset * day).getUTCMonth() + 1;
    if (WORKCATION_MONTHS.indexOf(month) < 0) return false;
  }
  return true;
}

/** 2027 local fees in pesos, paid at the school's orientation after arrival. */
export const CWA_LOCAL_FEES = {
  ssp: 7800,
  sspECard: 4500,
  acrICard: 4500,
  idCard: 500,
  electricityPerWeek: 900,
  waterPerWeek: 400,
  cleaningPerWeek: 700,
  airportTransfer: 1600,
  deposit: 1500,
  extraNight: 2000,
  courseChange: 1000,
} as const;

/** Cumulative visa extension fees for a 59-day entry visa, by total weeks (school table). */
export function cwaVisaExtension59(weeks: number): number {
  if (weeks <= 8) return 0;
  if (weeks <= 12) return 5130;
  if (weeks <= 16) return 11530;
  if (weeks <= 20) return 16960;
  return 21390;
}

export interface CwaLocalFeeLine {
  item: string;
  /** Pesos; null when the school's table gives no amount for this case. */
  amount: number | null;
}

/** First visa extension (and ACR I-Card): week 5 on a 30-day entry, week 9 on a 59-day entry. */
export function cwaNeedsVisaExtension(weeks: number, visa: CwaVisaType): boolean {
  return weeks > (visa === 'tourist30' ? 4 : 8);
}

export function cwaLocalFeeLines(weeks: number, visa: CwaVisaType): CwaLocalFeeLine[] {
  const fees = CWA_LOCAL_FEES;
  const extension = cwaNeedsVisaExtension(weeks, visa);
  const lines: CwaLocalFeeLine[] = [
    { item: 'SSP', amount: fees.ssp },
    { item: 'SSP E-Card', amount: fees.sspECard },
    { item: 'ID卡', amount: fees.idCard },
    { item: `电费（${weeks}周）`, amount: fees.electricityPerWeek * weeks },
    { item: `水费（${weeks}周）`, amount: fees.waterPerWeek * weeks },
    { item: `清洁管理费（${weeks}周）`, amount: fees.cleaningPerWeek * weeks },
    { item: '机场接机', amount: fees.airportTransfer },
    { item: '押金', amount: fees.deposit },
  ];
  if (extension) {
    lines.push({ item: 'ACR I-Card', amount: fees.acrICard });
    lines.push({ item: '签证延期', amount: visa === 'tourist59' ? cwaVisaExtension59(weeks) : null });
  }
  return lines;
}

export function cwaLocalFeeKnownTotal(lines: readonly CwaLocalFeeLine[]): number {
  return lines.reduce((sum, line) => sum + (line.amount ?? 0), 0);
}

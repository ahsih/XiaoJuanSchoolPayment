// The offer arithmetic both WALES campuses share, as the school's agent portal applies it (read 2026-12-02): a
// percentage offer counts study weeks by their Sunday start, is lost entirely when the stay touches its blocked summer
// dates, and every price and discount is rounded to whole dollars. Pure functions, no Angular, DOM or storage.
import type { QuotePlanRow, SchoolQuotePlan } from '../../../components/school-quote-plan';

const DAY = 86400000;
const parseDay = (value: string): number => Date.parse(`${value}T00:00:00Z`);

export interface WalesDateRange { start: string; end: string }

/** A percentage offer on tuition and room, counted per study week. */
export interface WalesPercentOffer {
  id: string;
  /** Percent off, e.g. 20. */
  percent: number;
  /** A week counts when its Sunday start is inside this range. */
  weeks: WalesDateRange;
  /** The stay must start inside this range (the summer offers). */
  starts?: WalesDateRange;
  /** No discount at all when any study day falls inside this range. */
  noneIfOverlap?: WalesDateRange;
  /** Weeks starting inside this range get no discount. */
  excludeWeeks?: WalesDateRange;
  /** Shortest stay, in course weeks. */
  minWeeks?: number;
}

/** Short stays: 1, 2 and 3 weeks cost 40%, 65% and 85% of four weeks; four weeks and longer are proportional. */
export const WALES_SHORT_STAY_RATIOS: Readonly<Record<string, number>> = { '1': 0.4, '2': 0.65, '3': 0.85 };

/**
 * One row's price from a four-week rate. A row covering the whole stay is rounded to whole dollars, as the school's quote
 * tool prints its single line (2 weeks of 650 → 423); rows of a split stay keep cents, so they add up to the whole price.
 */
export function walesRowPrice(rate: number, rowWeeks: number, totalWeeks: number, ratios: Record<string, number> = WALES_SHORT_STAY_RATIOS): number {
  if (!rowWeeks || !totalWeeks) return 0;
  const factor = totalWeeks < 4 ? (ratios[String(totalWeeks)] ?? totalWeeks / 4) * rowWeeks / totalWeeks : rowWeeks / 4;
  return rowWeeks === totalWeeks ? Math.round(rate * factor) : Math.round(rate * factor * 100) / 100;
}

const inRange = (day: number, range: WalesDateRange): boolean => day >= parseDay(range.start) && day <= parseDay(range.end);

/** Whether any study day of these rows falls inside the range. */
export function walesStayTouches(plan: SchoolQuotePlan, range: WalesDateRange): boolean {
  return plan.overlapWeeks(range.start, range.end, [...plan.courses, ...plan.rooms]) > 0;
}

/** The discounted part of the rows' price: each row's weekly price times its covered weeks. */
function coveredPrice(plan: SchoolQuotePlan, kind: 'course' | 'room', offer: WalesPercentOffer): number {
  return plan.rows(kind).reduce((sum, row: QuotePlanRow) => {
    const start = plan.date(row.startDate);
    if (start === null || !row.weeks) return sum;
    const weekly = plan.price(kind, row) / row.weeks;
    let covered = 0;
    for (let week = 0; week < row.weeks; week++) {
      const day = start + week * 7 * DAY;
      if (inRange(day, offer.weeks) && !(offer.excludeWeeks && inRange(day, offer.excludeWeeks))) covered++;
    }
    return sum + weekly * covered;
  }, 0);
}

/** The offer's discount in whole dollars, 0 when the plan does not qualify. */
export function walesPercentDiscount(plan: SchoolQuotePlan, offer: WalesPercentOffer): number {
  if (offer.minWeeks && plan.courseWeeks < offer.minWeeks) return 0;
  const first = plan.date(plan.startDate);
  if (offer.starts && (first === null || !inRange(first, offer.starts))) return 0;
  if (offer.noneIfOverlap && walesStayTouches(plan, offer.noneIfOverlap)) return 0;
  const base = coveredPrice(plan, 'course', offer) + coveredPrice(plan, 'room', offer);
  return Math.round(base * offer.percent / 100);
}

/** Weeks of the stay an offer covers, for the payment line's note. */
export function walesCoveredWeeks(plan: SchoolQuotePlan, offer: WalesPercentOffer): number {
  if (walesPercentDiscount(plan, offer) === 0) return 0;
  return plan.weekStarts(plan.courses)
    .filter(day => inRange(day, offer.weeks) && !(offer.excludeWeeks && inRange(day, offer.excludeWeeks))).length;
}

// Side-by-side comparison of two or three quote plans for one student (for example different
// rooms, courses or durations at the same school). A school's calculator fills the sheet; the
// web table (PlanCompareTableComponent) and the quote image (plan-compare-image-renderer.ts)
// both draw this same data, so the page and the image always agree.
// Keep this file free of Angular and DOM types: the WeChat mini program can bundle it.

/** How a row is emphasised: plain text, a small grey detail, money, a subtotal, the grand total or a difference. */
export type PlanCompareRowStyle = 'text' | 'detail' | 'money' | 'subtotal' | 'total' | 'diff';

export interface PlanCompareRow {
  label: string;
  /** One value per plan, in plan order. */
  values: string[];
  /** Optional second line per plan (for example the renminbi estimate or discount names). */
  subValues?: string[];
  style: PlanCompareRowStyle;
}

export interface PlanCompareColumn {
  /** Short tag such as “方案A”. */
  tag: string;
  /** What makes this plan different, for example the room or course name. */
  title: string;
  /** Why this plan cannot be quoted yet; its values are then shown as “—”. */
  error?: string;
  /**
   * The amount plans are ranked by (lowest first) in the list image drawn for more than three plans, in one
   * currency for every plan. Plans without it, or with an error, follow in their own order.
   */
  sortValue?: number;
}

export interface PlanCompareSheet {
  /** Image heading, for example “CIA 方案对比报价”. */
  heading: string;
  /** What every plan has in common, for example “Regular ESL · 4周 · 2027/03/07入学”. */
  conditions: string;
  plans: PlanCompareColumn[];
  rows: PlanCompareRow[];
  /** Short footer notes (exchange rate, exclusions, final confirmation). */
  notes: string[];
}

/** Plan indexes ranked by `sortValue` (lowest first); plans that cannot be ranked keep their order at the end. */
export function planCompareRanking(sheet: PlanCompareSheet): number[] {
  const indexes = sheet.plans.map((_, index) => index);
  const ranked = indexes.filter(index => !sheet.plans[index].error && Number.isFinite(sheet.plans[index].sortValue));
  ranked.sort((a, b) => (sheet.plans[a].sortValue as number) - (sheet.plans[b].sortValue as number) || a - b);
  return [...ranked, ...indexes.filter(index => !ranked.includes(index))];
}

/** One plan of a ranked list (the web list for seven or more schools): its overview line and all its rows. */
export interface PlanCompareSummary {
  index: number;
  /** 1 for the lowest `sortValue`; absent when the plan cannot be ranked. */
  rank?: number;
  tag: string;
  title: string;
  error?: string;
  /** The plan's `text` and `detail` rows in sheet order, for example the course, its 课程安排 and the room. */
  texts: string[];
  total: { value: string; sub: string };
  diff: string;
  local: { value: string; sub: string };
  rows: Array<{ label: string; value: string; sub: string; style: PlanCompareRowStyle }>;
}

/** The plans in ranked order, with the overview values taken from the `total`, `diff` and `subtotal` rows. */
export function planCompareSummaries(sheet: PlanCompareSheet): PlanCompareSummary[] {
  const cell = (row: PlanCompareRow | undefined, index: number) => ({ value: row?.values[index] ?? '', sub: row?.subValues?.[index] ?? '' });
  const total = sheet.rows.find(row => row.style === 'total');
  const diff = sheet.rows.find(row => row.style === 'diff');
  const local = sheet.rows.find(row => row.style === 'subtotal');
  let rank = 0;
  return planCompareRanking(sheet).map(index => {
    const plan = sheet.plans[index];
    const ranked = !plan.error && Number.isFinite(plan.sortValue);
    const diffValue = cell(diff, index).value;
    return {
      index,
      ...(ranked ? { rank: ++rank } : {}),
      tag: plan.tag,
      title: plan.title,
      ...(plan.error ? { error: plan.error } : {}),
      texts: sheet.rows.filter(row => row.style === 'text' || row.style === 'detail').map(row => row.values[index] ?? '').filter(Boolean),
      total: cell(total, index),
      diff: diffValue === '—' ? '' : diffValue,
      local: cell(local, index),
      rows: sheet.rows.filter(row => row.style !== 'diff').map(row => ({ label: row.label, style: row.style, ...cell(row, index) })),
    };
  });
}

/** True when every plan can be quoted, so the image may be exported. */
export function planCompareReady(sheet: PlanCompareSheet): boolean {
  return sheet.plans.length >= 2 && sheet.plans.every(plan => !plan.error);
}

// Quote image for a plan comparison with more than three plans (the cross-school comparison with four to six
// schools), drawn on any 2D canvas context. Side-by-side columns get too narrow for that many plans, so this
// image runs down the page instead: brand header and title card as in the column image, 01 an overview with
// one line per plan ranked by `sortValue` (lowest first), 02 one card per plan with all its rows (two cards
// per row from PLAN_COMPARE_TWO_UP_FROM plans on, so ten schools stay about as long as six), 03 notes.
// plan-compare-image-renderer.ts calls it; the sheet is the same one the web table shows.
// Keep this file free of Angular, DOM types and regex lookbehind so the WeChat mini program can bundle it.
import { drawRoundedRect, drawSolidLine, type QuoteCanvasContext, type QuoteCanvasImage } from '../quote-image-detailed-renderer';
import type { QuoteImageCardData } from '../quote-image-types';
import {
  COLORS,
  blockHeight,
  drawBlocks,
  drawPlanCompareTitleCard,
  drawSectionNumber,
  font,
  lines,
  planCompareTitleLayout,
  type Block,
  type TextContext,
  type TextStyle,
} from './plan-compare-image-renderer';
import { planCompareRanking, type PlanCompareRow, type PlanCompareSheet } from './plan-compare-sheet';

const PAD = 18;
const LEFT = 36;
const RIGHT = 992;
const CELL_PAD_Y = 12;
const SECTION_HEAD = 50;
const SECTION_GAP = 10;

// Students read this image in WeChat at about a third of its width, so its text is larger than the column image's.
const STYLE = {
  tag: { font: font(16, 900), color: COLORS.white, lineHeight: 20 },
  place: { font: font(14, 600), color: COLORS.gray, lineHeight: 19 },
  strong: { font: font(18, 800), color: COLORS.navy, lineHeight: 24 },
  detail: { font: font(15, 500), color: '#475569', lineHeight: 21 },
  sub: { font: font(14, 500), color: COLORS.gray, lineHeight: 19 },
  total: { font: font(25, 900), color: COLORS.orange, lineHeight: 31 },
  local: { font: font(20, 850), color: COLORS.navy, lineHeight: 26 },
  diff: { font: font(19, 850), color: COLORS.diff, lineHeight: 25 },
  lowest: { font: font(19, 900), color: COLORS.green, lineHeight: 25 },
  error: { font: font(15, 600), color: COLORS.error, lineHeight: 21 },
  label: { font: font(15, 850), color: COLORS.green, lineHeight: 21 },
  money: { font: font(17, 800), color: COLORS.navy, lineHeight: 23 },
  head: { font: font(15, 850), color: COLORS.green, lineHeight: 20 },
} satisfies Record<string, TextStyle>;

const VALUE_STYLE: Record<PlanCompareRow['style'], TextStyle> = {
  text: STYLE.strong,
  detail: STYLE.detail,
  money: STYLE.money,
  subtotal: { font: font(18, 900), color: COLORS.navy, lineHeight: 24 },
  total: STYLE.total,
  diff: STYLE.diff,
};

// 01 overview: per school a line of amounts in columns (school, school fee total, difference to the lowest,
// estimated local fees), then the course, its 课程安排 and the room across the full width under it.
const SCHOOL_W = 236;
const TOTAL_W = 250;
const DIFF_W = 190;
const TOTAL_X = LEFT + SCHOOL_W;
const DIFF_X = TOTAL_X + TOTAL_W;
const LOCAL_X = DIFF_X + DIFF_W;
const LOCAL_W = RIGHT - LOCAL_X;
const COURSE_W = RIGHT - LEFT - 28;
const OVERVIEW_HEAD = 40;

// 02 cards: full-width rows for text, then money rows in two columns.
const CARD_HEAD = 50;
const CARD_LABEL_W = 156;
const HALF = (RIGHT - LEFT) / 2;

interface OverviewRow { index: number; course: Block[]; total: Block[]; diff: Block[]; local: Block[]; topHeight: number; height: number }
interface CardRow { cells: Array<{ label: string[]; value: Block[] }>; height: number }
/** `x` and `top` (from the top of the card area) are set by listLayout. */
interface Card { index: number; rows: CardRow[]; height: number; x?: number; top?: number }

const block = (context: TextContext, text: string, width: number, style: TextStyle): Block => ({ lines: lines(context, text, width, style), style });
const present = (blocks: Block[]) => blocks.filter(item => item.lines.length);

export { planCompareRanking } from './plan-compare-sheet';

function valueOf(row: PlanCompareRow | undefined, index: number): { value: string; sub: string } {
  return { value: row?.values[index] ?? '', sub: row?.subValues?.[index] ?? '' };
}

function overviewRows(context: TextContext, sheet: PlanCompareSheet): OverviewRow[] {
  // Course, its 课程安排 and the room, each with its label: the course in bold, the rest on the next line.
  const textRows = sheet.rows.filter(row => row.style === 'text' || row.style === 'detail');
  const total = sheet.rows.find(row => row.style === 'total');
  const diff = sheet.rows.find(row => row.style === 'diff');
  const local = sheet.rows.find(row => row.style === 'subtotal');
  return planCompareRanking(sheet).map(index => {
    const plan = sheet.plans[index];
    const labelled = textRows.map(row => ({ label: row.label, value: row.values[index] ?? '' })).filter(item => item.value);
    const course = plan.error
      ? [block(context, plan.error, COURSE_W, STYLE.error)]
      : present([
        block(context, labelled[0] ? `${labelled[0].label}：${labelled[0].value}` : '', COURSE_W, STYLE.strong),
        block(context, labelled.slice(1).map(item => `${item.label}：${item.value}`).join('　　'), COURSE_W, STYLE.detail),
      ]);
    const totalValue = valueOf(total, index);
    const diffValue = valueOf(diff, index).value;
    const localValue = valueOf(local, index);
    const dash = (width: number) => [block(context, '—', width, STYLE.sub)];
    const totalBlocks = plan.error ? dash(TOTAL_W - 20) : present([
      block(context, totalValue.value, TOTAL_W - 20, STYLE.total),
      block(context, totalValue.sub, TOTAL_W - 20, STYLE.sub),
    ]);
    const diffBlocks = plan.error || !diffValue || diffValue === '—' ? dash(DIFF_W - 20)
      : [block(context, diffValue === '最低' ? '最低价' : diffValue, DIFF_W - 20, diffValue === '最低' ? STYLE.lowest : STYLE.diff)];
    const localBlocks = plan.error ? dash(LOCAL_W - 20) : present([
      block(context, localValue.value, LOCAL_W - 20, STYLE.local),
      block(context, localValue.sub, LOCAL_W - 20, STYLE.sub),
    ]);
    const schoolHeight = 26 + 6 + lines(context, plan.title, SCHOOL_W - 60, STYLE.place).length * STYLE.place.lineHeight;
    const topHeight = Math.max(schoolHeight, blockHeight(totalBlocks), blockHeight(diffBlocks), blockHeight(localBlocks)) + CELL_PAD_Y * 2;
    const height = topHeight + blockHeight(course) + CELL_PAD_Y + 4;
    return { index, course, total: totalBlocks, diff: diffBlocks, local: localBlocks, topHeight, height };
  });
}

/** From this many plans on, the detail cards sit two per row and list their rows one under another. */
export const PLAN_COMPARE_TWO_UP_FROM = 7;
const CARD_GAP = 12;

const twoUp = (sheet: PlanCompareSheet) => sheet.plans.length >= PLAN_COMPARE_TWO_UP_FROM;
const cardWidth = (sheet: PlanCompareSheet) => twoUp(sheet) ? (RIGHT - LEFT - CARD_GAP) / 2 : RIGHT - LEFT;

function cards(context: TextContext, sheet: PlanCompareSheet): Card[] {
  const width = cardWidth(sheet);
  const shown = sheet.rows.filter(row => row.style !== 'diff');
  // One card per row of the image: text rows full width, then money rows two to a line. Two cards per row:
  // every row on its own line, as each card is only half as wide.
  const wide = twoUp(sheet) ? shown : shown.filter(row => row.style === 'text' || row.style === 'detail');
  const pairs = twoUp(sheet) ? [] : shown.filter(row => row.style !== 'text' && row.style !== 'detail');
  const cell = (row: PlanCompareRow, index: number, width: number) => {
    const valueWidth = width - CARD_LABEL_W - 28;
    const value = valueOf(row, index);
    return {
      label: lines(context, row.label, CARD_LABEL_W - 8, STYLE.label),
      value: present([block(context, value.value, valueWidth, VALUE_STYLE[row.style]), block(context, value.sub, valueWidth, STYLE.sub)]),
    };
  };
  const heightOf = (cells: CardRow['cells']) => Math.max(36, ...cells.map(item =>
    Math.max(item.label.length * STYLE.label.lineHeight, blockHeight(item.value)) + 16));
  return planCompareRanking(sheet).map(index => {
    const plan = sheet.plans[index];
    const rows: CardRow[] = [];
    if (plan.error) {
      const cells = [{ label: lines(context, '无法报价', CARD_LABEL_W - 8, STYLE.label), value: [block(context, plan.error, width - CARD_LABEL_W - 28, STYLE.error)] }];
      rows.push({ cells, height: heightOf(cells) });
    } else {
      for (const row of wide) {
        const cells = [cell(row, index, width)];
        rows.push({ cells, height: heightOf(cells) });
      }
      for (let start = 0; start < pairs.length; start += 2) {
        const cells = pairs.slice(start, start + 2).map(row => cell(row, index, HALF));
        rows.push({ cells, height: heightOf(cells) });
      }
    }
    return { index, rows, height: CARD_HEAD + rows.reduce((sum, row) => sum + row.height, 0) + 8 };
  });
}

interface ListLayout {
  titleHeight: number;
  conditionLines: string[];
  overview: OverviewRow[];
  overviewHeight: number;
  cards: Card[];
  cardsHeight: number;
  noteLines: string[][];
  notesHeight: number;
  height: number;
}

/**
 * Which part of the list image to draw: everything, only the overview (the image consultants usually send) or
 * only the per-school cards. Both parts keep the title card and the notes, so either can be sent on its own.
 */
export type PlanCompareListPart = 'all' | 'overview' | 'details';

const partOf = (quote?: QuoteImageCardData): PlanCompareListPart => quote?.planCompareListPart ?? 'all';

function listLayout(context: TextContext, sheet: PlanCompareSheet, quote?: QuoteImageCardData): ListLayout {
  const part = partOf(quote);
  const { titleHeight, conditionLines } = planCompareTitleLayout(context, sheet, quote);
  const overview = part === 'details' ? [] : overviewRows(context, sheet);
  const overviewHeight = part === 'details' ? 0 : SECTION_HEAD + OVERVIEW_HEAD + overview.reduce((sum, row) => sum + row.height, 0) + 18;
  const cardList = part === 'overview' ? [] : cards(context, sheet);
  // Place the cards: one per row, or two per row with both as tall as the taller one.
  const perRow = twoUp(sheet) ? 2 : 1;
  let offset = 0;
  for (let start = 0; start < cardList.length; start += perRow) {
    const group = cardList.slice(start, start + perRow);
    const rowHeight = Math.max(...group.map(card => card.height));
    group.forEach((card, column) => Object.assign(card, { x: LEFT + column * (cardWidth(sheet) + CARD_GAP), top: offset, height: rowHeight }));
    offset += rowHeight + CARD_GAP;
  }
  const cardsHeight = part === 'overview' ? 0 : SECTION_HEAD + offset + 6;
  const noteLines = sheet.notes.map(note => lines(context, `✓ ${note}`, 920, { font: font(15, 400), color: COLORS.gray, lineHeight: 22 }));
  const notesHeight = 54 + noteLines.reduce((sum, item) => sum + item.length * 22, 0) + 14;
  const sections = [overviewHeight, cardsHeight, notesHeight].filter(Boolean);
  const height = 80 + titleHeight + sections.reduce((sum, value) => sum + SECTION_GAP + value, 0) + PAD;
  return { titleHeight, conditionLines, overview, overviewHeight, cards: cardList, cardsHeight, noteLines, notesHeight, height: Math.ceil(height) };
}

export function planCompareListImageHeight(context: TextContext, sheet: PlanCompareSheet, quote?: QuoteImageCardData): number {
  return listLayout(context, sheet, quote).height;
}

function drawTag(context: TextContext, text: string, x: number, top: number): number {
  context.font = STYLE.tag.font;
  const width = context.measureText(text).width + 22;
  drawRoundedRect(context, x, top, width, 26, 13, COLORS.orange);
  context.fillStyle = COLORS.white;
  context.fillText(text, x + 11, top + 19);
  return width;
}

function drawRank(context: TextContext, rank: number, x: number, top: number): void {
  drawRoundedRect(context, x, top, 26, 26, 13, COLORS.green);
  context.font = font(15, 900);
  context.fillStyle = COLORS.white;
  context.textAlign = 'center';
  context.fillText(String(rank), x + 13, top + 19);
  context.textAlign = 'left';
}

export function drawPlanCompareListImage<TImage extends QuoteCanvasImage>(
  context: QuoteCanvasContext<TImage>,
  quote: QuoteImageCardData,
  sheet: PlanCompareSheet,
  assets: { logo: TImage; hero: TImage; contactQr?: TImage },
  width: number,
  height: number,
): void {
  const text = context as unknown as TextContext;
  const plan = listLayout(text, sheet, quote);
  const part = partOf(quote);
  // The details image says so in its heading, e.g. 宿务学校对比明细.
  const titleSheet = part === 'details' ? { ...sheet, heading: sheet.heading.replace(/报价$/, '明细') } : sheet;
  drawPlanCompareTitleCard(context, quote, titleSheet, assets, width, height, plan.titleHeight, plan.conditionLines);
  const ranked = (index: number) => !sheet.plans[index].error && Number.isFinite(sheet.plans[index].sortValue);
  let section = 0;
  const nextNumber = () => String(++section).padStart(2, '0');

  // Overview: one line per school, cheapest school fee first.
  const overviewTop = 80 + plan.titleHeight + SECTION_GAP;
  if (part !== 'details') {
    drawRoundedRect(text, PAD, overviewTop, width - PAD * 2, plan.overviewHeight, 9, COLORS.white, COLORS.border, 1);
    drawSectionNumber(text, nextNumber(), '费用一览（学校费用从低到高）', overviewTop + 34);
    let top = overviewTop + SECTION_HEAD;
    context.fillStyle = COLORS.head;
    context.fillRect(LEFT, top, RIGHT - LEFT, OVERVIEW_HEAD);
    context.font = STYLE.head.font;
    context.fillStyle = STYLE.head.color;
    for (const [label, x] of [['学校', LEFT + 14], ['学校费用合计', TOTAL_X + 10], ['比最低价多', DIFF_X + 10], ['到校学杂费（预计）', LOCAL_X + 10]] as const) {
      context.fillText(label, x, top + 26);
  }
  top += OVERVIEW_HEAD;
  plan.overview.forEach((row, rowIndex) => {
    const planColumn = sheet.plans[row.index];
    if (rowIndex % 2 === 1) {
      context.fillStyle = COLORS.stripe;
      context.fillRect(LEFT, top, RIGHT - LEFT, row.height);
    }
    drawSolidLine(text, LEFT, top, RIGHT, top, COLORS.line);
    const schoolTop = top + CELL_PAD_Y;
    let tagX = LEFT + 14;
    if (ranked(row.index)) {
      drawRank(text, rowIndex + 1, tagX, schoolTop);
      tagX += 32;
    }
    drawTag(text, planColumn.tag, tagX, schoolTop);
    const place = [block(text, planColumn.title, SCHOOL_W - 60, STYLE.place)];
    drawBlocks(text, place, tagX, schoolTop + 30, blockHeight(place), 'left');
    drawBlocks(text, row.total, TOTAL_X + 10, top, row.topHeight, 'left');
    drawBlocks(text, row.diff, DIFF_X + 10, top, row.topHeight, 'left');
    drawBlocks(text, row.local, LOCAL_X + 10, top, row.topHeight, 'left');
    drawBlocks(text, row.course, LEFT + 14, top + row.topHeight - 4, blockHeight(row.course), 'left');
    top += row.height;
  });
  drawSolidLine(text, LEFT, top, RIGHT, top, COLORS.line);
  }

  // One card per school with every row of the comparison.
  const cardsTop = overviewTop + (plan.overviewHeight ? plan.overviewHeight + SECTION_GAP : 0);
  if (part !== 'overview') {
    drawRoundedRect(text, PAD, cardsTop, width - PAD * 2, plan.cardsHeight, 9, COLORS.white, COLORS.border, 1);
    drawSectionNumber(text, nextNumber(), '各校费用明细（学校费用从低到高）', cardsTop + 34);
    const areaTop = cardsTop + SECTION_HEAD;
    const cw = cardWidth(sheet);
    plan.cards.forEach((card, cardIndex) => {
      const planColumn = sheet.plans[card.index];
      const cardLeft = card.x ?? LEFT;
      const top = areaTop + (card.top ?? 0);
      drawRoundedRect(text, cardLeft, top, cw, card.height, 8, COLORS.white, COLORS.line, 1);
      context.fillStyle = COLORS.head;
      context.fillRect(cardLeft + 1, top + 1, cw - 2, CARD_HEAD - 2);
      let x = cardLeft + 14;
      if (ranked(card.index)) {
        drawRank(text, cardIndex + 1, x, top + 12);
        x += 32;
      }
      x += drawTag(text, planColumn.tag, x, top + 12) + 10;
      context.font = font(16, 800);
      context.fillStyle = COLORS.green;
      context.fillText(planColumn.title, x, top + 31);
      let rowTop = top + CARD_HEAD;
      for (const row of card.rows) {
        drawSolidLine(text, cardLeft + 12, rowTop, cardLeft + cw - 12, rowTop, COLORS.line);
        row.cells.forEach((cell, cellIndex) => {
          const cellLeft = cardLeft + cellIndex * HALF;
          drawBlocks(text, [{ lines: cell.label, style: STYLE.label }], cellLeft + 14, rowTop, row.height, 'left');
          drawBlocks(text, cell.value, cellLeft + 14 + CARD_LABEL_W, rowTop, row.height, 'left');
        });
        rowTop += row.height;
      }
    });

  }

  // Notes, on both parts.
  const notesTop = cardsTop + (plan.cardsHeight ? plan.cardsHeight + SECTION_GAP : 0);
  drawRoundedRect(text, PAD, notesTop, width - PAD * 2, plan.notesHeight, 8, '#f7faf8', '#dce7e1', 1);
  drawSectionNumber(text, nextNumber(), '报价说明', notesTop + 34);
  let noteY = notesTop + 54 + 14;
  context.font = font(15, 400);
  context.fillStyle = '#475569';
  for (const note of plan.noteLines) {
    for (const line of note) {
      context.fillText(line, 54, noteY);
      noteY += 22;
    }
  }
}

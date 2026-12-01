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

const STYLE = {
  tag: { font: font(14, 900), color: COLORS.white, lineHeight: 18 },
  place: { font: font(12, 600), color: COLORS.gray, lineHeight: 16 },
  strong: { font: font(15, 800), color: COLORS.navy, lineHeight: 20 },
  detail: { font: font(12, 400), color: COLORS.gray, lineHeight: 16 },
  total: { font: font(20, 900), color: COLORS.orange, lineHeight: 26 },
  local: { font: font(16, 800), color: COLORS.navy, lineHeight: 21 },
  diff: { font: font(13, 800), color: COLORS.diff, lineHeight: 18 },
  error: { font: font(13, 600), color: COLORS.error, lineHeight: 18 },
  label: { font: font(13, 850), color: COLORS.green, lineHeight: 18 },
  money: { font: font(15, 800), color: COLORS.navy, lineHeight: 20 },
  head: { font: font(13, 850), color: COLORS.green, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

const VALUE_STYLE: Record<PlanCompareRow['style'], TextStyle> = {
  text: STYLE.strong,
  detail: STYLE.detail,
  money: STYLE.money,
  subtotal: { font: font(16, 900), color: COLORS.navy, lineHeight: 21 },
  total: STYLE.total,
  diff: STYLE.diff,
};

// 01 overview columns: school, course and room, school fee total (with difference), local fees.
const SCHOOL_W = 200;
const TOTAL_W = 200;
const LOCAL_W = 176;
const COURSE_X = LEFT + SCHOOL_W;
const COURSE_W = RIGHT - LEFT - SCHOOL_W - TOTAL_W - LOCAL_W;
const TOTAL_X = COURSE_X + COURSE_W;
const LOCAL_X = TOTAL_X + TOTAL_W;
const OVERVIEW_HEAD = 36;

// 02 cards: full-width rows for text, then money rows in two columns.
const CARD_HEAD = 46;
const CARD_LABEL_W = 112;
const HALF = (RIGHT - LEFT) / 2;

interface OverviewRow { index: number; course: Block[]; total: Block[]; local: Block[]; height: number }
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
  // Course, its 课程安排 and the room: the course in bold, the rest smaller, all visible in the overview.
  const textRows = sheet.rows.filter(row => row.style === 'text' || row.style === 'detail');
  const total = sheet.rows.find(row => row.style === 'total');
  const diff = sheet.rows.find(row => row.style === 'diff');
  const local = sheet.rows.find(row => row.style === 'subtotal');
  return planCompareRanking(sheet).map(index => {
    const plan = sheet.plans[index];
    const course = plan.error
      ? [block(context, plan.error, COURSE_W - 24, STYLE.error)]
      : present(textRows.map((row, rowIndex) => block(context, row.values[index] ?? '', COURSE_W - 24, rowIndex === 0 ? STYLE.strong : STYLE.detail)));
    const totalValue = valueOf(total, index);
    const diffValue = valueOf(diff, index).value;
    const localValue = valueOf(local, index);
    const totalBlocks = plan.error ? [block(context, '—', TOTAL_W - 20, STYLE.detail)] : present([
      block(context, totalValue.value, TOTAL_W - 20, STYLE.total),
      block(context, totalValue.sub, TOTAL_W - 20, STYLE.detail),
      block(context, diffValue && diffValue !== '—' ? diffValue : '', TOTAL_W - 20, STYLE.diff),
    ]);
    const localBlocks = plan.error ? [block(context, '—', LOCAL_W - 20, STYLE.detail)] : present([
      block(context, localValue.value, LOCAL_W - 20, STYLE.local),
      block(context, localValue.sub, LOCAL_W - 20, STYLE.detail),
    ]);
    const schoolHeight = 26 + 4 + lines(context, plan.title, SCHOOL_W - 60, STYLE.place).length * STYLE.place.lineHeight;
    const height = Math.max(64, Math.max(schoolHeight, blockHeight(course), blockHeight(totalBlocks), blockHeight(localBlocks)) + CELL_PAD_Y * 2);
    return { index, course, total: totalBlocks, local: localBlocks, height };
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
      value: present([block(context, value.value, valueWidth, VALUE_STYLE[row.style]), block(context, value.sub, valueWidth, STYLE.detail)]),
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

function listLayout(context: TextContext, sheet: PlanCompareSheet, quote?: QuoteImageCardData): ListLayout {
  const { titleHeight, conditionLines } = planCompareTitleLayout(context, sheet, quote);
  const overview = overviewRows(context, sheet);
  const overviewHeight = SECTION_HEAD + OVERVIEW_HEAD + overview.reduce((sum, row) => sum + row.height, 0) + 18;
  const cardList = cards(context, sheet);
  // Place the cards: one per row, or two per row with both as tall as the taller one.
  const perRow = twoUp(sheet) ? 2 : 1;
  let offset = 0;
  for (let start = 0; start < cardList.length; start += perRow) {
    const group = cardList.slice(start, start + perRow);
    const rowHeight = Math.max(...group.map(card => card.height));
    group.forEach((card, column) => Object.assign(card, { x: LEFT + column * (cardWidth(sheet) + CARD_GAP), top: offset, height: rowHeight }));
    offset += rowHeight + CARD_GAP;
  }
  const cardsHeight = SECTION_HEAD + offset + 6;
  const noteLines = sheet.notes.map(note => lines(context, `✓ ${note}`, 900, { font: font(13, 400), color: COLORS.gray, lineHeight: 19 }));
  const notesHeight = 54 + noteLines.reduce((sum, item) => sum + item.length * 19, 0) + 14;
  const height = 80 + titleHeight + SECTION_GAP + overviewHeight + SECTION_GAP + cardsHeight + SECTION_GAP + notesHeight + PAD;
  return { titleHeight, conditionLines, overview, overviewHeight, cards: cardList, cardsHeight, noteLines, notesHeight, height: Math.ceil(height) };
}

export function planCompareListImageHeight(context: TextContext, sheet: PlanCompareSheet, quote?: QuoteImageCardData): number {
  return listLayout(context, sheet, quote).height;
}

function drawTag(context: TextContext, text: string, x: number, top: number): number {
  context.font = STYLE.tag.font;
  const width = context.measureText(text).width + 22;
  drawRoundedRect(context, x, top, width, 24, 12, COLORS.orange);
  context.fillStyle = COLORS.white;
  context.fillText(text, x + 11, top + 17);
  return width;
}

function drawRank(context: TextContext, rank: number, x: number, top: number): void {
  drawRoundedRect(context, x, top, 24, 24, 12, COLORS.green);
  context.font = font(13, 900);
  context.fillStyle = COLORS.white;
  context.textAlign = 'center';
  context.fillText(String(rank), x + 12, top + 17);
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
  drawPlanCompareTitleCard(context, quote, sheet, assets, width, height, plan.titleHeight, plan.conditionLines);
  const ranked = (index: number) => !sheet.plans[index].error && Number.isFinite(sheet.plans[index].sortValue);

  // 01 overview: one line per school, cheapest school fee first.
  const overviewTop = 80 + plan.titleHeight + SECTION_GAP;
  drawRoundedRect(text, PAD, overviewTop, width - PAD * 2, plan.overviewHeight, 9, COLORS.white, COLORS.border, 1);
  drawSectionNumber(text, '01', '费用一览（学校费用从低到高）', overviewTop + 34);
  let top = overviewTop + SECTION_HEAD;
  context.fillStyle = COLORS.head;
  context.fillRect(LEFT, top, RIGHT - LEFT, OVERVIEW_HEAD);
  context.font = STYLE.head.font;
  context.fillStyle = STYLE.head.color;
  for (const [label, x] of [['学校', LEFT + 14], ['课程 · 课程安排 · 住宿', COURSE_X + 12], ['学校费用合计', TOTAL_X + 10], ['到校学杂费', LOCAL_X + 10]] as const) {
    context.fillText(label, x, top + 23);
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
    drawBlocks(text, place, tagX, schoolTop + 28, blockHeight(place), 'left');
    drawBlocks(text, row.course, COURSE_X + 12, top, row.height, 'left');
    drawBlocks(text, row.total, TOTAL_X + 10, top, row.height, 'left');
    drawBlocks(text, row.local, LOCAL_X + 10, top, row.height, 'left');
    top += row.height;
  });
  drawSolidLine(text, LEFT, top, RIGHT, top, COLORS.line);

  // 02 one card per school with every row of the comparison.
  const cardsTop = overviewTop + plan.overviewHeight + SECTION_GAP;
  drawRoundedRect(text, PAD, cardsTop, width - PAD * 2, plan.cardsHeight, 9, COLORS.white, COLORS.border, 1);
  drawSectionNumber(text, '02', '各校费用明细', cardsTop + 34);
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
      drawRank(text, cardIndex + 1, x, top + 11);
      x += 32;
    }
    x += drawTag(text, planColumn.tag, x, top + 11) + 10;
    context.font = font(14, 800);
    context.fillStyle = COLORS.green;
    context.fillText(planColumn.title, x, top + 28);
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

  // 03 notes.
  const notesTop = cardsTop + plan.cardsHeight + SECTION_GAP;
  drawRoundedRect(text, PAD, notesTop, width - PAD * 2, plan.notesHeight, 8, '#f7faf8', '#dce7e1', 1);
  drawSectionNumber(text, '03', '报价说明', notesTop + 34);
  let noteY = notesTop + 54 + 14;
  context.font = font(13, 400);
  context.fillStyle = '#475569';
  for (const note of plan.noteLines) {
    for (const line of note) {
      context.fillText(line, 54, noteY);
      noteY += 19;
    }
  }
}

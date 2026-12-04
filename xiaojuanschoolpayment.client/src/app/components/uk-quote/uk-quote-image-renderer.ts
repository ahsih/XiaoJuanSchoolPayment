// Quote image for UK schools ("uk-package" layout), drawn on any 2D canvas context.
// Sections: brand header, title band, student/school/date cards, 01 required fees with the
// highlighted total, 02 what the fees include, 03 optional reference prices (never totalled),
// 04 notes, consultant card with QR code, footer. A `compact` sheet (GEC) moves the consultant line and QR code
// into the title band, drops the bottom card and draws the info and rows tighter; its fee rows may carry a
// `detail` (what the fee covers) under the label, and an empty include list skips 02 and renumbers the rest
// (user request 2026-12-04). Other sheets are drawn exactly as before. QuoteImageDownloadButtonComponent draws it
// with a browser canvas. Keep this file free of Angular, DOM types and regex lookbehind so the
// WeChat mini program can bundle it like quote-image-detailed-renderer.ts.
import {
  QuoteCanvasContext,
  QuoteCanvasImage,
  drawImageContain,
  drawRoundedRect,
  drawSolidLine,
  roundedRectPath,
} from '../quote-image-detailed-renderer';
import { UkQuoteSheet, ukAmountText, ukEmphasisRuns, ukMoney } from './uk-quote-sheet';

type Context<TImage> = QuoteCanvasContext<TImage>;
type TextContext = QuoteCanvasContext<never>;

const FONT = '"Microsoft YaHei", "PingFang SC", Arial, sans-serif';
const font = (size: number, weight = 400) => `${weight} ${size}px ${FONT}`;
const COLORS = {
  page: '#f4f1ea', card: '#ffffff', green: '#0f4a2f', green2: '#1d6b45', greenSoft: '#eaf3ec',
  orange: '#ee7d1a', orangeDark: '#b4560a', orangeSoft: '#fff3e6', ink: '#1f2a24', muted: '#6b766f',
  line: '#dde5df', soft: '#f8faf8', gold: '#f7c873', tagline: '#bc9d87',
};
const CARD_X = 20;
const CARD_W = 992;
const X0 = 56;
const CW = 920;

interface Run { text: string; emphasis: boolean }

/** Same tokens as wrapCanvasText: keeps Latin words and attached punctuation together. */
function tokens(text: string): string[] {
  return text.match(/[（(【「“]*[A-Za-z0-9]+(?:[./:+-][A-Za-z0-9]+)*[）)】」”，。；：！？、]*|\s+|[（(【「“]*.[）)】」”，。；：！？、]*/g) ?? [text];
}

/** Wraps `{{emphasis}}` text, honouring line breaks; each line is a list of styled runs. */
function richLines(context: TextContext, text: string, maxWidth: number, size: number, weight = 400): Run[][] {
  const lines: Run[][] = [];
  for (const paragraph of text.split('\n')) {
    let line: Run[] = [];
    let width = 0;
    for (const run of ukEmphasisRuns(paragraph)) {
      for (const token of tokens(run.text)) {
        context.font = font(size, run.emphasis ? 800 : weight);
        const tokenWidth = context.measureText(token).width;
        if (line.length && width + tokenWidth > maxWidth) {
          lines.push(line);
          const trimmed = token.trimStart();
          context.font = font(size, run.emphasis ? 800 : weight);
          line = trimmed ? [{ text: trimmed, emphasis: run.emphasis }] : [];
          width = trimmed ? context.measureText(trimmed).width : 0;
          continue;
        }
        line.push({ text: token, emphasis: run.emphasis });
        width += tokenWidth;
      }
    }
    lines.push(line);
  }
  return lines;
}

function plainLines(context: TextContext, text: string, maxWidth: number, size: number, weight = 400): string[] {
  return richLines(context, text.split('{{').join('').split('}}').join(''), maxWidth, size, weight)
    .map(line => line.map(run => run.text).join(''));
}

class UkPainter<TImage extends QuoteCanvasImage> {
  constructor(readonly context: Context<TImage>, readonly draw: boolean) {}

  rect(x: number, y: number, width: number, height: number, color: string): void {
    if (!this.draw) return;
    this.context.fillStyle = color;
    this.context.fillRect(x, y, width, height);
  }

  rounded(x: number, y: number, width: number, height: number, radius: number, fill: string, stroke?: string): void {
    if (this.draw) drawRoundedRect(this.context, x, y, width, height, radius, fill, stroke);
  }

  line(x1: number, y1: number, x2: number, y2: number, color = COLORS.line): void {
    if (this.draw) drawSolidLine(this.context, x1, y1, x2, y2, color);
  }

  text(text: string, x: number, y: number, size: number, weight: number, color: string, align = 'left'): void {
    if (!this.draw) return;
    this.context.font = font(size, weight);
    this.context.fillStyle = color;
    this.context.textAlign = align;
    this.context.fillText(text, x, y);
    this.context.textAlign = 'left';
  }

  width(text: string, size: number, weight = 400): number {
    this.context.font = font(size, weight);
    return this.context.measureText(text).width;
  }

  /** Draws wrapped plain text and returns its height. */
  paragraph(text: string, x: number, y: number, maxWidth: number, size: number, lineHeight: number,
    color: string, weight = 400, align = 'left'): number {
    const lines = plainLines(this.context, text, maxWidth, size, weight);
    lines.forEach((line, index) => this.text(line, x, y + index * lineHeight, size, weight, color, align));
    return lines.length * lineHeight;
  }

  /** Draws wrapped text with orange emphasis runs and returns its height. */
  rich(text: string, x: number, y: number, maxWidth: number, size: number, lineHeight: number, color: string,
    weight = 400, center = false): number {
    const lines = richLines(this.context, text, maxWidth, size, weight);
    lines.forEach((line, index) => {
      let cursor = x;
      if (center) {
        const lineWidth = line.reduce((sum, run) => sum + this.width(run.text, size, run.emphasis ? 800 : weight), 0);
        cursor = x + (maxWidth - lineWidth) / 2;
      }
      line.forEach(run => {
        const runWeight = run.emphasis ? 800 : weight;
        this.text(run.text, cursor, y + index * lineHeight, size, runWeight, run.emphasis ? COLORS.orange : color);
        cursor += this.width(run.text, size, runWeight);
      });
    });
    return lines.length * lineHeight;
  }

  richHeight(text: string, maxWidth: number, size: number, lineHeight: number, weight = 400): number {
    return richLines(this.context, text, maxWidth, size, weight).length * lineHeight;
  }

  /** Horizontal two-colour gradient made of thin strips (the canvas subset has no gradients). */
  gradient(x: number, y: number, width: number, height: number, from: string, to: string): void {
    if (!this.draw) return;
    const steps = 48;
    const parse = (hex: string) => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
    const [a, b] = [parse(from), parse(to)];
    for (let step = 0; step < steps; step += 1) {
      const t = step / (steps - 1);
      const color = `rgb(${a.map((value, index) => Math.round(value + (b[index] - value) * t)).join(',')})`;
      this.rect(x + (width * step) / steps, y, width / steps + 1, height, color);
    }
  }

  sectionHeading(number: string, title: string, unit: string, y: number): number {
    this.rounded(X0, y, 36, 26, 6, COLORS.orange);
    this.text(number, X0 + 18, y + 19, 14, 800, '#ffffff', 'center');
    this.text(title, X0 + 48, y + 21, 22, 800, COLORS.green);
    if (unit) this.text(unit, X0 + 56 + this.width(title, 22, 800), y + 20, 13, 400, COLORS.muted);
    return 40;
  }
}

function layout<TImage extends QuoteCanvasImage>(painter: UkPainter<TImage>, sheet: UkQuoteSheet,
  assets: { logo?: TImage; qr?: TImage }, height: number): number {
  const p = painter;
  const plans = Math.max(1, sheet.plans.length);
  const cardTop = 20;
  const compact = !!sheet.compact;

  if (p.draw) {
    p.rect(0, 0, 1032, height, COLORS.page);
    p.rounded(CARD_X, cardTop + 3, CARD_W, height - 40, 18, '#e7e1d4');
    p.rounded(CARD_X, cardTop, CARD_W, height - 40, 18, COLORS.card);
    p.context.save();
    roundedRectPath(p.context, CARD_X, cardTop, CARD_W, height - 40, 18);
    p.context.clip();
  }

  // Brand header.
  const logoWidth = 230;
  const logoHeight = Math.round(logoWidth * 312 / 1215);
  if (p.draw && assets.logo) {
    const logo = assets.logo;
    const natural = (logo.naturalWidth || logo.width);
    if (natural === 1672) {
      p.context.drawImage(logo, 247, 295, 1215, 312, CARD_X + 36, cardTop + 32, logoWidth, logoHeight);
    } else {
      drawImageContain(p.context, logo, CARD_X + 36, cardTop + 32, logoWidth, logoHeight);
    }
  }
  const taglineX = CARD_X + 36 + logoWidth + 22;
  p.line(taglineX - 12, cardTop + 34, taglineX - 12, cardTop + 34 + logoHeight - 4, '#ead5c3');
  p.text('留学规划 · 语言提升', taglineX, cardTop + 56, 15, 700, COLORS.tagline);
  p.text('从思达启航，走向更美好的未来', taglineX, cardTop + 80, 15, 700, COLORS.tagline);
  const right = CARD_X + CARD_W - 36;
  p.rounded(right - 92, cardTop + 26, 92, 32, 6, '#ffffff', COLORS.green);
  p.text('报 价 单', right - 46, cardTop + 48, 15, 800, COLORS.green, 'center');
  p.text(`报价日期：${sheet.quoteDate}`, right, cardTop + 80, 13, 400, COLORS.muted, 'right');
  p.text(`官网 ${sheet.contact.website}`, right, cardTop + 100, 13, 700, COLORS.green2, 'right');

  // Title band. A compact sheet also carries the consultant line and WeChat QR code here, at the top of the image.
  let y = cardTop + 124;
  const qrBox = 112;
  const bandTextWidth = compact ? CW - qrBox - 36 : CW;
  const subtitleHeight = plainLines(p.context, sheet.subtitle, bandTextWidth, 16).length * 24;
  const bandHeight = compact ? Math.max(112 + subtitleHeight + 40, 18 + qrBox + 38) : 112 + subtitleHeight + 6;
  p.gradient(CARD_X, y, CARD_W, bandHeight, COLORS.green, COLORS.green2);
  p.gradient(CARD_X, y + bandHeight - 5, CARD_W, 5, '#f05a1a', '#f7b733');
  p.text(sheet.eyebrow, X0, y + 36, 14, 700, COLORS.gold);
  p.text(sheet.title, X0, y + 82, sheet.title.length > 32 ? 28 : 33, 800, '#ffffff');
  p.paragraph(sheet.subtitle, X0, y + 114, bandTextWidth, 16, 24, '#d9e9de');
  if (compact) {
    // Same wording as the Philippine quote images; a consultant without a phone (Iris, Lisa) shows the name only.
    const consultant = `咨询顾问：${sheet.contact.name}${sheet.contact.phone ? ` · 电话/微信 ${sheet.contact.phone}` : ''}`;
    p.text(consultant, X0, y + 114 + subtitleHeight + 10, 16, 700, '#ffffff');
    const qrX = X0 + CW - qrBox;
    p.rounded(qrX, y + 18, qrBox, qrBox, 10, '#ffffff');
    if (p.draw && assets.qr) drawImageContain(p.context, assets.qr, qrX + 6, y + 24, qrBox - 12, qrBox - 12);
    else p.text('微信二维码', qrX + qrBox / 2, y + 18 + qrBox / 2 + 5, 13, 400, COLORS.muted, 'center');
    p.text('扫码加微信咨询', qrX + qrBox / 2, y + 18 + qrBox + 22, 13, 700, COLORS.gold, 'center');
  }
  y += bandHeight + (compact ? 22 : 28);

  if (compact && sheet.info.length) {
    // Info as one list: label on the left, value beside it.
    const infoLabel = Math.max(...sheet.info.map(item => p.width(item.label, 14, 700))) + 22;
    const valueWidth = CW - 36 - infoLabel;
    const heights = sheet.info.map(item => plainLines(p.context, item.value, valueWidth, 15).length * 23);
    const boxHeight = 14 + heights.reduce((sum, value) => sum + value, 0) + 12 * (heights.length - 1) + 10;
    p.rounded(X0, y, CW, boxHeight, 12, COLORS.soft, COLORS.line);
    let top = y + 14;
    sheet.info.forEach((item, index) => {
      if (index) p.line(X0 + 18, top - 6, X0 + CW - 18, top - 6);
      p.text(item.label, X0 + 18, top + 17, 14, 700, COLORS.green2);
      p.paragraph(item.value, X0 + 18 + infoLabel, top + 17, valueWidth, 15, 23, COLORS.ink);
      top += heights[index] + 12;
    });
    y += boxHeight + 4;
  } else {
    // Info cards: two per row, wide cards span the row.
    const gap = 12;
    const half = (CW - gap) / 2;
    const cardHeight = (item: { value: string }, width: number) =>
      46 + plainLines(p.context, item.value, width - 32, 16).length * 25 + 8;
    for (let index = 0; index < sheet.info.length;) {
      const item = sheet.info[index];
      const next = sheet.info[index + 1];
      const pair = !item.wide && next && !next.wide ? [item, next] : [item];
      const width = pair.length === 2 ? half : CW;
      const rowHeight = Math.max(...pair.map(entry => cardHeight(entry, width)));
      pair.forEach((entry, column) => {
        const x = X0 + column * (half + gap);
        p.rounded(x, y, width, rowHeight, 12, COLORS.soft, COLORS.line);
        p.text(entry.label, x + 16, y + 26, 13, 700, COLORS.green2);
        p.paragraph(entry.value, x + 16, y + 52, width - 32, 16, 25, COLORS.ink);
      });
      y += rowHeight + gap;
      index += pair.length;
    }
  }

  // 01 Required fees.
  y += 18;
  y += p.sectionHeading('01', '必付费用', `单位：${sheet.currencyLabel}`, y) + 6;
  const planWidth = plans === 1 ? 250 : 220;
  const labelWidth = CW - planWidth * plans;
  const columnRight = (index: number) => X0 + labelWidth + planWidth * (index + 1) - 20;
  // Compact with one plan: no header row, the title band already names the plan.
  const headerHeight = compact && sheet.plans.length <= 1 ? 0 : Math.max(58, ...sheet.plans.map(plan =>
    (plan.tag ? 22 : 8) + plainLines(p.context, plan.title, planWidth - 30, 15, 700).length * 21 + 16));
  // Compact: a note that fits beside its label stays on the label's line.
  const noteBeside = (row: { label: string; note?: string }) => compact && !!row.note && !row.note.includes('\n')
    && p.width(row.label, 16, 700) + 14 + p.width(row.note, 13) <= labelWidth - 36;
  // Compact: what the fee covers (`detail`) follows in 14 px text under the label and note. The amount stays on the
  // label's line, so with one plan the detail may run on under the amount column.
  const detailWidth = plans === 1 ? CW - 36 - 110 : labelWidth - 36;
  const detailHeight = (row: { detail?: string }) => compact && row.detail ? p.richHeight(row.detail, detailWidth, 14, 20) : 0;
  const noteHeight = (row: { label: string; note?: string }) =>
    !row.note || noteBeside(row) ? 0 : plainLines(p.context, row.note, labelWidth - 36, 13).length * 18;
  const rows = sheet.requiredRows.map(row => compact
    ? 48 + noteHeight(row) + detailHeight(row)
    : Math.max(56, 20 + 22 + (row.note ? plainLines(p.context, row.note, labelWidth - 36, 13).length * 19 : 0) + 12));
  const totalHeight = compact ? 76 : 88;
  const tableHeight = headerHeight + rows.reduce((sum, value) => sum + value, 0) + totalHeight;
  const tableTop = y;
  if (p.draw) {
    p.context.save();
    roundedRectPath(p.context, X0, tableTop, CW, tableHeight, 12);
    p.context.clip();
  }
  if (headerHeight) {
    p.rect(X0, y, CW, headerHeight, COLORS.green);
    p.text('项目', X0 + 18, y + headerHeight / 2 + 6, 16, 700, '#ffffff');
    sheet.plans.forEach((plan, index) => {
      const block = (plan.tag ? 20 : 0) + plainLines(p.context, plan.title, planWidth - 30, 15, 700).length * 21;
      let top = y + (headerHeight - block) / 2;
      if (plan.tag) { p.text(plan.tag, columnRight(index), top + 12, 12, 400, '#bfe0c9', 'right'); top += 20; }
      p.paragraph(plan.title, columnRight(index), top + 16, planWidth - 30, 15, 21, '#ffffff', 700, 'right');
    });
    y += headerHeight;
  }
  sheet.requiredRows.forEach((row, rowIndex) => {
    const rowHeight = rows[rowIndex];
    if (headerHeight || rowIndex) p.line(X0, y, X0 + CW, y);
    if (!compact) {
      p.text(row.label, X0 + 18, y + 30, 16, 700, COLORS.ink);
      if (row.note) p.paragraph(row.note, X0 + 18, y + 52, labelWidth - 36, 13, 19, COLORS.muted);
    } else if (!row.note || noteBeside(row)) {
      p.text(row.label, X0 + 18, y + 30, 16, 700, COLORS.ink);
      if (row.note) p.text(row.note, X0 + 32 + p.width(row.label, 16, 700), y + 30, 13, 400, COLORS.muted);
    } else {
      p.text(row.label, X0 + 18, y + 28, 16, 700, COLORS.ink);
      p.paragraph(row.note, X0 + 18, y + 48, labelWidth - 36, 13, 18, COLORS.muted);
    }
    const detail = compact && row.detail;
    if (detail) p.rich(detail, X0 + 18, y + 52 + noteHeight(row), detailWidth, 14, 20, '#3d4741');
    row.amounts.forEach((amount, index) => {
      const text = ukAmountText(amount);
      const numeric = typeof amount === 'number';
      // A row with a detail keeps its amount on the label's line.
      p.text(text, columnRight(index), detail ? y + 31 : y + rowHeight / 2 + 7, numeric ? 19 : 15, numeric ? 800 : 700,
        numeric ? COLORS.ink : amount === 'included' ? COLORS.green2 : '#9aa49d', 'right');
    });
    y += rowHeight;
  });
  p.rect(X0, y, CW, totalHeight, COLORS.orangeSoft);
  p.line(X0, y, X0 + CW, y, '#f2d9bf');
  const totalShift = compact ? -4 : 0;
  p.text('必付合计', X0 + 18, y + 40 + totalShift, 19, 800, COLORS.orangeDark);
  sheet.requiredTotals.forEach((total, index) => {
    p.text(total === null ? '待确认' : ukMoney(total), columnRight(index), y + 42 + totalShift, total === null ? 18 : 27, 800, COLORS.orange, 'right');
    const cny = sheet.requiredTotalsCny[index];
    p.text(cny === null ? '人民币待更新' : `约 ${ukMoney(cny)} 元人民币`, columnRight(index), y + 68 + totalShift * 1.5, 13, 400, COLORS.muted, 'right');
  });
  y += totalHeight;
  if (p.draw) {
    p.context.restore();
    drawRoundedRect(p.context, X0, tableTop, CW, tableHeight, 12, 'rgba(0,0,0,0)', COLORS.line);
  }
  y += 12;
  y += p.paragraph(sheet.rateNote, X0, y + 14, CW, 13, 20, COLORS.muted);

  // 02 Included. Compact: 14 px text, and no header row for a single plan (01 already names it); a compact sheet
  // without include rows (GEC) skips the section.
  const showIncludes = !compact || sheet.includeRows.length > 0;
  if (showIncludes) {
    y += compact ? 22 : 26;
    y += p.sectionHeading('02', '费用包含', '', y) + 6;
    const incLabel = 130;
    const incWidth = (CW - incLabel) / plans;
    const incSize = compact ? 14 : 15;
    const incLine = compact ? 21 : 23;
    const incHeader = compact && sheet.plans.length <= 1 ? 0 : Math.max(compact ? 44 : 54, ...sheet.plans.map(plan =>
      (plan.tag ? 22 : 8) + plainLines(p.context, plan.title, incWidth - 32, 15, 700).length * 21 + 14));
    const incRows = sheet.includeRows.map(row => {
      const widths = row.values.length === 1 ? [CW - incLabel] : row.values.map(() => incWidth);
      return Math.max(compact ? 44 : 52,
        ...row.values.map((value, index) => p.richHeight(value, widths[index] - 32, incSize, incLine) + (compact ? 20 : 26)));
    });
    const incTop = y;
    const incHeight = incHeader + incRows.reduce((sum, value) => sum + value, 0);
    if (p.draw) {
      p.context.save();
      roundedRectPath(p.context, X0, incTop, CW, incHeight, 12);
      p.context.clip();
    }
    if (incHeader) {
      p.rect(X0, y, CW, incHeader, COLORS.green);
      p.text('内容', X0 + 18, y + incHeader / 2 + 6, 16, 700, '#ffffff');
      sheet.plans.forEach((plan, index) => {
        const x = X0 + incLabel + index * incWidth + 16;
        const block = (plan.tag ? 20 : 0) + plainLines(p.context, plan.title, incWidth - 32, 15, 700).length * 21;
        let top = y + (incHeader - block) / 2;
        if (plan.tag) { p.text(plan.tag, x, top + 12, 12, 400, '#bfe0c9'); top += 20; }
        p.paragraph(plan.title, x, top + 16, incWidth - 32, 15, 21, '#ffffff', 700);
      });
      y += incHeader;
    }
    const incBaseline = compact ? 15 : 17;
    sheet.includeRows.forEach((row, rowIndex) => {
      const rowHeight = incRows[rowIndex];
      p.rect(X0, y, incLabel, rowHeight, COLORS.soft);
      if (incHeader || rowIndex) p.line(X0, y, X0 + CW, y);
      p.text(row.label, X0 + 18, y + rowHeight / 2 + (compact ? 5 : 6), incSize, 700, COLORS.green);
      if (row.values.length === 1) {
        const height = p.richHeight(row.values[0], CW - incLabel - 32, incSize, incLine);
        p.rich(row.values[0], X0 + incLabel + 16, y + (rowHeight - height) / 2 + incBaseline, CW - incLabel - 32, incSize, incLine, COLORS.ink);
      } else {
        row.values.forEach((value, index) => {
          const height = p.richHeight(value, incWidth - 32, incSize, incLine);
          const muted = value === '不含';
          p.rich(value, X0 + incLabel + index * incWidth + 16, y + (rowHeight - height) / 2 + incBaseline, incWidth - 32, incSize, incLine,
            muted ? '#a3aaa5' : COLORS.ink);
        });
      }
      y += rowHeight;
    });
    if (p.draw) {
      p.context.restore();
      drawRoundedRect(p.context, X0, incTop, CW, incHeight, 12, 'rgba(0,0,0,0)', COLORS.line);
    }
  }

  if (sheet.examples.length) {
    y += 14;
    const exampleRows = sheet.examples.map(example => {
      const labelWidth = p.width(`${example.label}：`, 14, 700);
      return { example, labelWidth, height: plainLines(p.context, example.text, CW - 40 - labelWidth, 14).length * 22 };
    });
    const boxHeight = 44 + exampleRows.reduce((sum, row) => sum + row.height, 0) + 12;
    p.rounded(X0, y, CW, boxHeight, 12, COLORS.soft, COLORS.line);
    p.text(sheet.examplesTitle, X0 + 20, y + 28, 14, 800, COLORS.green2);
    let top = y + 54;
    exampleRows.forEach(row => {
      p.text(`${row.example.label}：`, X0 + 20, top, 14, 700, COLORS.ink);
      p.paragraph(row.example.text, X0 + 20 + row.labelWidth, top, CW - 40 - row.labelWidth, 14, 22, '#3d4741');
      top += row.height;
    });
    y += boxHeight;
  }

  // 03 Optional (reference only).
  if (sheet.optionalRows.length) {
    y += compact ? 24 : 30;
    y += p.sectionHeading(showIncludes ? '03' : '02', '可选费用', sheet.optionalNote, y) + 6;
    const priceWidth = Math.max(...sheet.optionalRows.map(row => p.width(row.price, 14))) + 8;
    const textWidth = CW - 40 - priceWidth - 24;
    const labelRun = (row: { label: string; tag?: string }) => p.width(row.label, 14) + (row.tag ? p.width(row.tag, 11) + 18 : 0);
    // Compact: a note that fits beside its label stays on the label's line.
    const optionalBeside = (row: { label: string; tag?: string; note?: string }) => compact && !!row.note
      && labelRun(row) + 14 + p.width(row.note, 13) <= textWidth;
    const optionalRows = sheet.optionalRows.map(row => compact && (!row.note || optionalBeside(row))
      ? 34
      : 22 + (row.note ? plainLines(p.context, row.note, textWidth, 13).length * 20 : 0) + 14);
    const boxHeight = optionalRows.reduce((sum, value) => sum + value, 0) + 16;
    if (p.draw) {
      p.context.save();
      p.context.setLineDash([5, 4]);
      drawRoundedRect(p.context, X0, y, CW, boxHeight, 12, '#ffffff', '#cfd6d1');
      p.context.restore();
    }
    let top = y + 10;
    sheet.optionalRows.forEach((row, index) => {
      p.text(row.label, X0 + 20, top + 20, 14, 400, '#4f5953');
      if (row.tag) {
        const tagX = X0 + 26 + p.width(row.label, 14);
        const tagWidth = p.width(row.tag, 11) + 12;
        p.rounded(tagX, top + 6, tagWidth, 19, 4, '#fffaf2', '#e6cfa7');
        p.text(row.tag, tagX + 6, top + 20, 11, 400, '#9a6b2b');
      }
      p.text(row.price, X0 + CW - 20, top + 20, 14, 400, '#4f5953', 'right');
      if (row.note && optionalBeside(row)) p.text(row.note, X0 + 34 + labelRun(row), top + 20, 13, 400, '#8a938d');
      else if (row.note) p.paragraph(row.note, X0 + 20, top + 42, textWidth, 13, 20, '#8a938d');
      top += optionalRows[index];
    });
    y += boxHeight;
  }

  // 04 Notes.
  y += compact ? 24 : 30;
  y += p.sectionHeading(`0${2 + (showIncludes ? 1 : 0) + (sheet.optionalRows.length ? 1 : 0)}`, '报价说明', '', y) + 8;
  const noteSize = compact ? 13 : 14;
  const noteLine = compact ? 20 : 22;
  sheet.notes.forEach((note, index) => {
    p.rounded(X0, y, 22, 22, 11, COLORS.greenSoft);
    p.text(String(index + 1), X0 + 11, y + 16, 12, 800, COLORS.green, 'center');
    const height = p.paragraph(note, X0 + 34, y + 16, CW - 34, noteSize, noteLine, '#3d4741');
    y += Math.max(compact ? 24 : 26, height + (compact ? 4 : 6));
  });

  if (compact) {
    // The consultant line (with the phone) and QR code are in the title band, so the footer gives only the website.
    y += 24;
  } else {
    // Consultant card.
    y += 22;
    const contactHeight = 178;
    p.rounded(X0, y, CW, contactHeight, 14, '#f6faf6', COLORS.line);
    p.rounded(X0 + 22, y + 18, 142, 142, 10, '#ffffff', COLORS.line);
    if (p.draw && assets.qr) drawImageContain(p.context, assets.qr, X0 + 30, y + 26, 126, 126);
    const cx = X0 + 192;
    p.text('联系顾问 · 预留学位', cx, y + 40, 13, 800, COLORS.orange);
    p.text(sheet.contact.name, cx, y + 74, 23, 800, COLORS.green);
    p.text(sheet.contact.title, cx + p.width(sheet.contact.name, 23, 800) + 12, y + 73, 14, 700, COLORS.muted);
    // A consultant without a phone (Iris, Lisa) shows WeChat and the website only, as the Philippine quote images do.
    const contactRows = [['电话', sheet.contact.phone], ['微信', '扫左侧二维码添加'], ['官网', sheet.contact.website]]
      .filter(([, value]) => !!value);
    contactRows.forEach(([label, value], index) => {
      p.text(label, cx, y + 106 + index * 26, 15, 400, COLORS.muted);
      p.text(value, cx + 46, y + 106 + index * 26, 16, 700, COLORS.ink);
    });
    y += contactHeight + 28;
  }

  // Footer.
  const footerHeight = 60;
  p.rect(CARD_X, y, CARD_W, footerHeight, COLORS.green);
  p.text('思达启航教育', X0, y + 37, 16, 800, '#ffffff');
  const footerPhone = !compact && sheet.contact.phone ? `　电话 ${sheet.contact.phone}` : '';
  p.text(`官网 ${sheet.contact.website}${footerPhone}`, X0 + 116, y + 37, 14, 400, '#d9e9de');
  p.text('从思达启航，走向更美好的未来', X0 + CW, y + 37, 14, 400, COLORS.gold, 'right');
  y += footerHeight;
  if (p.draw) p.context.restore();
  return y + 20;
}

/** Logical height of a UK quote image (multiply by the canvas scale for pixels). */
export function ukQuoteImageHeight(context: TextContext, sheet: UkQuoteSheet): number {
  return Math.ceil(layout(new UkPainter(context, false), sheet, {}, 0));
}

export function drawUkQuoteImage<TImage extends QuoteCanvasImage>(context: Context<TImage>, sheet: UkQuoteSheet,
  assets: { logo?: TImage; qr?: TImage }, height: number): void {
  layout(new UkPainter(context, true), sheet, assets, height);
}

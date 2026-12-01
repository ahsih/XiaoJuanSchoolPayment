// 录取喜报 poster for referral sharing (user decisions 2026-12-01: shared by the student, and it should look premium, simple and make
// friends curious). Pure drawing code shared by the website student portal and the WeChat mini program (exported through
// mini-program/quote-engine.ts): no Angular, DOM, storage or regex lookbehind. It never shows personal data: only the school,
// the 录取 line and the student's own mini program code.

export const REFERRAL_POSTER_WIDTH = 750;
export const REFERRAL_POSTER_HEIGHT = 1334;

export interface ReferralPosterImage {
  width: number;
  height: number;
}

export interface ReferralPosterGradient {
  addColorStop(offset: number, color: string): void;
}

export interface ReferralPosterContext<TImage extends ReferralPosterImage> {
  font: string;
  fillStyle: unknown;
  textAlign: string;
  textBaseline: string;
  fillRect(x: number, y: number, width: number, height: number): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): ReferralPosterGradient;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  fill(): void;
  save(): void;
  restore(): void;
  drawImage(image: TImage, ...args: number[]): void;
}

export interface ReferralPosterData {
  /** The school as it should read on the poster, e.g. "菲律宾宿务 CIA 语言学校". */
  schoolName: string;
}

export interface ReferralPosterImages<TImage> {
  /** The school's photo; a plain dark background is used when it is missing. */
  photo?: TImage;
  /** The student's mini program code. */
  code?: TImage;
}

const INK = '#0c1612';
const GOLD = '#d4b47c';
const GOLD_SOFT = 'rgba(212, 180, 124, 0.55)';
const WHITE = '#f7f3ea';
const WHITE_SOFT = 'rgba(247, 243, 234, 0.62)';
const SERIF = '"Songti SC", "STSong", "Noto Serif SC", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif';
/** A display serif for the English headline: Didot / Bodoni on iPhone, Georgia or the system serif elsewhere. */
const LATIN_SERIF = '"Didot", "Bodoni 72", "Playfair Display", Georgia, "Times New Roman", serif';
const SANS ='"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';

function roundedRect<T extends ReferralPosterImage>(ctx: ReferralPosterContext<T>, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Draws the image to cover the box, cropping the overflow evenly. */
function drawCover<T extends ReferralPosterImage>(ctx: ReferralPosterContext<T>, image: T, x: number, y: number, w: number, h: number): void {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h);
}

/** Letter-spaced text centred on x (canvas letterSpacing is not available in the mini program). */
function spacedText<T extends ReferralPosterImage>(ctx: ReferralPosterContext<T>, text: string, x: number, y: number, spacing: number): void {
  const chars = Array.from(text);
  const widths = chars.map((char) => ctx.measureText(char).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (chars.length - 1);
  let cursor = x - total / 2;
  ctx.textAlign = 'left';
  chars.forEach((char, index) => {
    ctx.fillText(char, cursor, y);
    cursor += widths[index] + spacing;
  });
}

/**
 * Splits text into lines no wider than maxWidth: Chinese breaks between characters, an English word or number ("Mactan", "2027")
 * stays whole, and an opening bracket moves down with the word it opens. The last line ends in … when the text does not fit.
 */
export function wrapPosterText<T extends ReferralPosterImage>(ctx: ReferralPosterContext<T>, text: string, maxWidth: number, maxLines: number): string[] {
  const tokens = text.trim().match(/[A-Za-z0-9&'.\-]+|\s+|[^A-Za-z0-9&'.\-\s]/g) ?? [];
  const lines: string[] = [];
  let line = '';
  let used = 0;
  for (const token of tokens) {
    if (line && ctx.measureText(line + token).width > maxWidth) {
      const opener = /[（(《“]$/.exec(line.trim());
      lines.push(opener ? line.trim().slice(0, -1) : line.trim());
      if (lines.length === maxLines) break;
      line = (opener ? opener[0] : '') + (token.trim() ? token : '');
    } else {
      line += token;
    }
    used++;
  }
  if (lines.length < maxLines && line.trim()) lines.push(line.trim());
  if (lines.length === maxLines && used < tokens.length) {
    let last = lines[maxLines - 1];
    while (last && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = last + '…';
  }
  return lines;
}

/**
 * The school name on one line when it fits at 40, 36 or 32 px; otherwise two lines of about equal length at 34 px, so no line ends
 * up with a single character.
 */
function fitSchoolName<T extends ReferralPosterImage>(ctx: ReferralPosterContext<T>, name: string, maxWidth: number): { size: number; lines: string[] } {
  for (const size of [40, 36, 32]) {
    ctx.font = `600 ${size}px ${SERIF}`;
    if (ctx.measureText(name).width <= maxWidth) return { size, lines: [name] };
  }
  const size = 34;
  ctx.font = `600 ${size}px ${SERIF}`;
  // Prefer a natural break (a space, or before a bracket) that gives two even lines that both fit.
  const chars = Array.from(name);
  let best: string[] | null = null;
  let bestGap = Infinity;
  chars.forEach((char, index) => {
    if (index === 0 || !(char === ' ' || char === '（' || char === '(')) return;
    const first = chars.slice(0, index).join('').trim();
    const second = chars.slice(index).join('').trim();
    const a = ctx.measureText(first).width;
    const b = ctx.measureText(second).width;
    if (a <= maxWidth && b <= maxWidth && Math.abs(a - b) < bestGap) {
      bestGap = Math.abs(a - b);
      best = [first, second];
    }
  });
  if (best) return { size, lines: best };
  const balanced = wrapPosterText(ctx, name, Math.min(maxWidth, ctx.measureText(name).width / 2 + size), 3);
  return { size, lines: balanced.length <= 2 ? balanced : wrapPosterText(ctx, name, maxWidth, 2) };
}

export function drawReferralPoster<T extends ReferralPosterImage>(
  ctx: ReferralPosterContext<T>,
  data: ReferralPosterData,
  images: ReferralPosterImages<T>,
): void {
  const W = REFERRAL_POSTER_WIDTH;
  const H = REFERRAL_POSTER_HEIGHT;
  const cx = W / 2;
  ctx.textBaseline = 'alphabetic';

  // Ground, then the photo across the top two thirds, fading into it.
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  const photoH = 900;
  if (images.photo) {
    drawCover(ctx, images.photo, 0, 0, W, photoH);
    const veil = ctx.createLinearGradient(0, 0, 0, photoH);
    veil.addColorStop(0, 'rgba(12, 22, 18, 0.55)');
    veil.addColorStop(0.28, 'rgba(12, 22, 18, 0.12)');
    veil.addColorStop(0.62, 'rgba(12, 22, 18, 0.55)');
    veil.addColorStop(1, INK);
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, W, photoH);
  } else {
    const glow = ctx.createLinearGradient(0, 0, 0, photoH);
    glow.addColorStop(0, '#1d3a2e');
    glow.addColorStop(1, INK);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, photoH);
  }

  // Brand, quiet, at the top.
  ctx.fillStyle = WHITE;
  ctx.font = `600 26px ${SERIF}`;
  spacedText(ctx, '思达启航', cx, 92, 10);
  ctx.fillStyle = GOLD_SOFT;
  ctx.font = `500 15px ${SANS}`;
  spacedText(ctx, 'SIDA QIHANG', cx, 124, 6);

  // The message, in English (user decision 2026-12-01: it reads more premium), with the school in Chinese below.
  ctx.fillStyle = GOLD;
  ctx.font = `500 20px ${SANS}`;
  spacedText(ctx, 'CONGRATULATIONS', cx, 716, 9);
  ctx.textAlign = 'center';
  // "Offer", the word students use for an admission (拿到 offer).
  ctx.font = `italic 400 156px ${LATIN_SERIF}`;
  ctx.fillText('Offer', cx, 868);
  ctx.fillStyle = GOLD;
  // Below the italic f's tail.
  ctx.fillRect(cx - 36, 936, 72, 2);

  ctx.fillStyle = WHITE_SOFT;
  ctx.font = `500 18px ${SANS}`;
  spacedText(ctx, 'NEXT STOP · 我的下一站', cx, 990, 5);
  ctx.textAlign = 'center';
  ctx.fillStyle = WHITE;
  const { size, lines: schoolLines } = fitSchoolName(ctx, data.schoolName || '理想的学校', W - 180);
  ctx.font = `600 ${size}px ${SERIF}`;
  schoolLines.forEach((line, index) => ctx.fillText(line, cx, 1048 + index * Math.round(size * 1.3)));

  // The invitation: the code in a small card, and one line that makes a friend want to scan.
  const footerTop = 1150;
  ctx.fillStyle = 'rgba(212, 180, 124, 0.28)';
  ctx.fillRect(60, footerTop - 26, W - 120, 1);
  const card = 132;
  const cardX = 72;
  const cardY = footerTop;
  if (images.code) {
    ctx.fillStyle = WHITE;
    roundedRect(ctx, cardX, cardY, card, card, 14);
    ctx.fill();
    ctx.drawImage(images.code, 0, 0, images.code.width, images.code.height, cardX + 8, cardY + 8, card - 16, card - 16);
  }
  const textX = images.code ? cardX + card + 32 : 72;
  ctx.textAlign = 'left';
  ctx.fillStyle = WHITE;
  ctx.font = `600 30px ${SERIF}`;
  ctx.fillText('想知道我是怎么去的？', textX, cardY + 52);
  ctx.fillStyle = GOLD;
  ctx.font = `400 22px ${SANS}`;
  ctx.fillText(images.code ? '长按识别小程序码' : '微信搜索「思达启航」小程序', textX, cardY + 92);
  ctx.fillStyle = WHITE_SOFT;
  ctx.font = `400 18px ${SANS}`;
  ctx.fillText('思达启航 · 留学与游学', textX, cardY + 124);
}

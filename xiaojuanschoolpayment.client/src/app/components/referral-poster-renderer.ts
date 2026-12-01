// 录取喜报 poster for referral sharing (user decision 2026-12-01). Pure drawing code shared by the website student portal and the
// WeChat mini program (exported through mini-program/quote-engine.ts): no Angular, DOM, storage or regex lookbehind.
// It never shows personal data: only the school, the "录取" line and the student's own mini program code.

export const REFERRAL_POSTER_WIDTH = 750;
export const REFERRAL_POSTER_HEIGHT = 1180;

export interface ReferralPosterImage {
  width: number;
  height: number;
}

export interface ReferralPosterContext<TImage extends ReferralPosterImage> {
  font: string;
  fillStyle: unknown;
  textAlign: string;
  textBaseline: string;
  fillRect(x: number, y: number, width: number, height: number): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  fill(): void;
  clip(): void;
  save(): void;
  restore(): void;
  drawImage(image: TImage, ...args: number[]): void;
}

export interface ReferralPosterData {
  /** The school as it should read on the poster, e.g. "菲律宾宿务 CIA 语言学校". */
  schoolName: string;
}

export interface ReferralPosterImages<TImage> {
  /** The school's photo; a green band is drawn when it is missing. */
  photo?: TImage;
  /** The student's mini program code. */
  code?: TImage;
  logo?: TImage;
}

const GREEN = '#145c3d';
const ORANGE = '#ff5b00';
const INK = '#14281d';
const MUTED = '#5f6f66';
const FONT = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';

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

/**
 * Splits text into lines no wider than maxWidth: Chinese breaks between characters, an English word or number ("Mactan", "2027")
 * stays whole. The last line ends in … when the text does not fit.
 */
export function wrapPosterText<T extends ReferralPosterImage>(ctx: ReferralPosterContext<T>, text: string, maxWidth: number, maxLines: number): string[] {
  const tokens = text.trim().match(/[A-Za-z0-9&'.\-]+|\s+|[^A-Za-z0-9&'.\-\s]/g) ?? [];
  const lines: string[] = [];
  let line = '';
  let used = 0;
  for (const token of tokens) {
    if (line && ctx.measureText(line + token).width > maxWidth) {
      // An opening bracket or quote moves down with the word it opens.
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

export function drawReferralPoster<T extends ReferralPosterImage>(
  ctx: ReferralPosterContext<T>,
  data: ReferralPosterData,
  images: ReferralPosterImages<T>,
): void {
  const W = REFERRAL_POSTER_WIDTH;
  const H = REFERRAL_POSTER_HEIGHT;
  ctx.textBaseline = 'alphabetic';

  // Background and photo.
  ctx.fillStyle = '#f4f8f5';
  ctx.fillRect(0, 0, W, H);
  const photoH = 500;
  if (images.photo) drawCover(ctx, images.photo, 0, 0, W, photoH);
  else {
    ctx.fillStyle = GREEN;
    ctx.fillRect(0, 0, W, photoH);
  }

  // Brand tag on the photo: the name in text, because the logo image is unreadable at this size.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  roundedRect(ctx, 32, 32, 196, 64, 32);
  ctx.fill();
  ctx.fillStyle = GREEN;
  ctx.font = `800 32px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('思达启航', 32 + 98, 76);

  // Message card.
  const cardY = photoH - 60;
  ctx.fillStyle = '#ffffff';
  roundedRect(ctx, 32, cardY, W - 64, 330, 28);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = ORANGE;
  ctx.font = `800 60px ${FONT}`;
  ctx.fillText('录取喜报', W / 2, cardY + 92);
  ctx.fillStyle = MUTED;
  ctx.font = `500 30px ${FONT}`;
  ctx.fillText('我已被', W / 2, cardY + 150);
  ctx.fillStyle = INK;
  ctx.font = `800 40px ${FONT}`;
  const schoolLines = wrapPosterText(ctx, data.schoolName || '心仪的学校', W - 160, 2);
  schoolLines.forEach((line, index) => ctx.fillText(line, W / 2, cardY + 206 + index * 52));
  ctx.fillStyle = MUTED;
  ctx.font = `500 30px ${FONT}`;
  ctx.fillText('录取', W / 2, cardY + 222 + schoolLines.length * 52);

  // Code card.
  const codeY = cardY + 360;
  ctx.fillStyle = '#ffffff';
  roundedRect(ctx, 32, codeY, W - 64, H - codeY - 40, 28);
  ctx.fill();
  const codeSize = 220;
  const codeX = 64;
  const codeTop = codeY + (H - codeY - 40 - codeSize) / 2;
  if (images.code) ctx.drawImage(images.code, 0, 0, images.code.width, images.code.height, codeX, codeTop, codeSize, codeSize);
  ctx.textAlign = 'left';
  const textX = codeX + codeSize + 36;
  ctx.fillStyle = GREEN;
  ctx.font = `800 36px ${FONT}`;
  ctx.fillText('思达启航', textX, codeTop + 62);
  ctx.fillStyle = INK;
  ctx.font = `500 28px ${FONT}`;
  ctx.fillText('菲律宾游学 · 爱尔兰留学', textX, codeTop + 112);
  ctx.fillText('海外游学 · 线上英语', textX, codeTop + 152);
  ctx.fillStyle = MUTED;
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText(images.code ? '长按识别小程序码，咨询顾问' : '微信搜索「思达启航」小程序', textX, codeTop + 202);
}

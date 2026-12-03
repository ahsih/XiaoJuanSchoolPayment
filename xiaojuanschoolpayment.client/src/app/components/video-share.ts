/**
 * Sharing one school video on its own (user decision 2026-11-30): a consultant sends a single video instead of the
 * whole school page. The shared page shows only that video, its title, the 免费咨询 button and the consultants' WeChat
 * QR codes; it has no link to the school page.
 *
 * The title names the school and the video, for example 「EV 校内宿舍」 (user decision 2026-12-01, replacing the
 * earlier rule that hid the school's name: a student who gets a bare video finds it confusing). The link carries the
 * video and poster paths, a small corner code such as EV-03 and that title, base64url-encoded. The paths must be this
 * site's own media; the code must have a fixed shape; the title must be short plain text with no web address or long
 * number in it, so a made-up link cannot put contact details on our domain.
 *
 * Pure module (no Angular, DOM or regex lookbehind): the mini program keeps its own copy of the title rule.
 */

export type VideoShareShape = 'wide' | 'tall' | 'square';

export interface VideoShareTarget {
  src: string;
  poster?: string;
  shape?: VideoShareShape;
  /**
   * Small corner code such as EV-03 or CG SPARTA-02 (user decision 2026-11-30), so a consultant knows the school
   * when a student comes back with the video. Only this fixed shape is accepted from a link.
   */
  label?: string;
  /** School and video, for example 「EV 校内宿舍」; shown on the shared page and as the browser tab title. */
  title?: string;
}

const LABEL = /^[A-Z0-9&.' ]{1,16}-\d{2,3}$/;

/** Plain short text only: Chinese, letters, digits and light punctuation, no web address or long number. */
const TITLE_TEXT = /^[一-龥A-Za-z0-9 &.'’·:：()（）+\-–—,，、]{1,40}$/;
const TITLE_BLOCKED = /\d{5,}|https?|www|\.(com|cn|net|org)|微信|wechat/i;

function safeTitle(title: string | undefined | null): string {
  const text = (title ?? '').replace(/\s+/g, ' ').trim();
  return TITLE_TEXT.test(text) && !TITLE_BLOCKED.test(text) ? text : '';
}

/** The school part of the corner code: the English name, 斯巴达 as SPARTA, other Chinese words left out. */
export function schoolShortCode(name: string | undefined): string {
  const text = (name ?? '')
    .replace(/斯巴达/g, ' SPARTA ')
    .replace(/[^A-Za-z0-9&.' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
  return text.slice(0, 16).trim();
}

/** EV-03: the school's short code and the video's 1-based number on that school's page. */
export function videoShareLabel(schoolName: string | undefined, index: number): string {
  const school = schoolShortCode(schoolName);
  const label = `${school}-${String(Math.max(1, index)).padStart(2, '0')}`;
  return school && LABEL.test(label) ? label : '';
}

/** This site's own media only: static assets, published uploads and legacy local uploads. */
const VIDEO_PATH = /^\/(assets\/[A-Za-z0-9._\/-]+\.(mp4|m4v|webm|mov)|school\/media-file\/\d+|uploads\/schools\/[A-Za-z0-9._\/-]+\.(mp4|m4v|webm|mov))$/i;
const POSTER_PATH = /^\/(assets\/[A-Za-z0-9._\/-]+\.(jpg|jpeg|png|webp)|school\/media-file\/\d+|uploads\/schools\/[A-Za-z0-9._\/-]+\.(jpg|jpeg|png|webp))$/i;
const SHAPES: readonly VideoShareShape[] = ['wide', 'tall', 'square'];

const isOwnPath = (path: string, pattern: RegExp): boolean => pattern.test(path) && path.indexOf('..') < 0;

/** Some pages write media as `assets/…` (CIA) or with the site's origin; the link always carries `/assets/…`. */
function ownMediaPath(path: string | undefined | null): string {
  const text = (path ?? '').trim().replace(/^https?:\/\/(www\.)?sidaqihang\.com(?=\/)/i, '');
  return text && text.charAt(0) !== '/' ? `/${text}` : text;
}

export function canShareVideo(src: string | undefined | null): boolean {
  return isOwnPath(ownMediaPath(src), VIDEO_PATH);
}

function toBase64Url(text: string): string {
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string | null {
  // A link pasted from some chats keeps base64 padding; accept it.
  if (!/^[A-Za-z0-9_-]+=*$/.test(code)) return null;
  const base64 = code.replace(/=+$/, '').replace(/-/g, '+').replace(/_/g, '/');
  try {
    return atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  } catch {
    return null;
  }
}

/** The code after /video/ for one video, or '' when the video is not this site's own media. */
export function videoShareCode(target: VideoShareTarget): string {
  const src = ownMediaPath(target.src);
  if (!isOwnPath(src, VIDEO_PATH)) return '';
  const posterPath = ownMediaPath(target.poster);
  const poster = isOwnPath(posterPath, POSTER_PATH) ? posterPath : '';
  const shape = target.shape && target.shape !== 'wide' ? target.shape : '';
  const label = target.label && LABEL.test(target.label) ? target.label : '';
  // The title is percent-encoded so the code stays ASCII (btoa takes no Chinese) and never holds a | of its own.
  const title = encodeURIComponent(safeTitle(target.title));
  return toBase64Url([src, poster, shape, label, title].join('|').replace(/\|+$/, ''));
}

export function videoSharePath(target: VideoShareTarget): string {
  const code = videoShareCode(target);
  return code ? `/video/${code}` : '';
}

/** Reads a /video/ code back; null for anything that is not one of our own videos. */
export function readVideoShareCode(code: string | null | undefined): VideoShareTarget | null {
  const text = code ? fromBase64Url(code) : null;
  if (!text) return null;
  const [src, poster, shape, label, encodedTitle] = text.split('|');
  if (!src || !isOwnPath(src, VIDEO_PATH)) return null;
  const target: VideoShareTarget = {
    src,
    poster: poster && isOwnPath(poster, POSTER_PATH) ? poster : undefined,
    shape: SHAPES.indexOf(shape as VideoShareShape) >= 0 ? (shape as VideoShareShape) : 'wide',
  };
  if (label && LABEL.test(label)) target.label = label;
  let title = '';
  try {
    title = safeTitle(decodeURIComponent(encodedTitle ?? ''));
  } catch { /* a broken title is left out; the video still plays */ }
  if (title) target.title = title;
  return target;
}

/**
 * The title a shared video goes out with: the school's name, then the video's own title, for example 「EV 校内宿舍」
 * (user decision 2026-12-01). `schoolNames[0]` is the name shown; every listed spelling is taken out of the video's
 * title first, so the school is never named twice. Without a video title it is 「EV 视频」.
 */
export function videoShareTitle(title: string | undefined, schoolNames: readonly (string | undefined)[]): string {
  const school = (schoolNames[0] ?? '').replace(/\s+/g, ' ').trim();
  const video = videoTitleWithoutSchool(title, schoolNames);
  if (!school) return video || '视频分享';
  return `${school} ${video || '视频'}`;
}

function videoTitleWithoutSchool(title: string | undefined, schoolNames: readonly (string | undefined)[]): string {
  let text = (title ?? '').trim();
  const names = schoolNames
    .map(name => (name ?? '').trim())
    .filter(name => name.length > 1)
    .sort((a, b) => b.length - a.length);
  for (const name of names) {
    text = text.split(name).join(' ');
  }
  text = text
    .replace(/\s+/g, ' ')
    .replace(/^[\s·:：|\-—–,，、]+/, '')
    .replace(/[\s·:：|\-—–,，、]+$/, '')
    .trim();
  return text;
}

/**
 * The one-time "点右上角 ··· 转发给朋友" hint on a /video/ page opened from a 转发 button inside WeChat (user report
 * 2026-11-30: tapping 转发 did nothing there). It is kept in this tab's sessionStorage, never in the link, so a
 * student who opens the forwarded link does not see it. Browser only.
 */
const KEY = 'sida-video-share-hint';

export function markVideoShareHint(path: string): void {
  try {
    sessionStorage.setItem(KEY, path);
  } catch { /* storage blocked: the page opens without the hint */ }
}

/** True once for the page the hint was set for; the mark is cleared either way. */
export function takeVideoShareHint(path: string): boolean {
  try {
    const marked = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return marked === path;
  } catch {
    return false;
  }
}

/** 转发给朋友 in the mini program's web-view, 发送给朋友 in WeChat's own browser. */
export function wechatForwardLabel(): string {
  const env = (globalThis as { __wxjs_environment?: string }).__wxjs_environment;
  return env === 'miniprogram' || /miniProgram/i.test(navigator.userAgent) ? '转发给朋友' : '发送给朋友';
}

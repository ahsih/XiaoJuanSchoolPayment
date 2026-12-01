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

/** True inside the WeChat mini program's web-view (our school pages opened from the mini program). */
export function inMiniProgramWebView(): boolean {
  const env = (globalThis as { __wxjs_environment?: string }).__wxjs_environment;
  return env === 'miniprogram' || /miniProgram/i.test(navigator.userAgent);
}

/** 转发给朋友 in the mini program's web-view, 发送给朋友 in WeChat's own browser. */
export function wechatForwardLabel(): string {
  return inMiniProgramWebView() ? '转发给朋友' : '发送给朋友';
}

/** WeChat's official web-view bridge (wx.miniProgram); Tencent-hosted, reachable in mainland China. */
const JWEIXIN = 'https://res.wx.qq.com/open/js/jweixin-1.6.0.js';

type MiniProgramBridge = {
  navigateTo(options: { url: string; success?: () => void; fail?: () => void }): void;
};

function loadMiniProgramBridge(): Promise<MiniProgramBridge | null> {
  const current = (globalThis as { wx?: { miniProgram?: MiniProgramBridge } }).wx?.miniProgram;
  if (current) return Promise.resolve(current);
  return new Promise(resolve => {
    const script = document.createElement('script');
    script.src = JWEIXIN;
    script.onload = () => resolve((globalThis as { wx?: { miniProgram?: MiniProgramBridge } }).wx?.miniProgram ?? null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
}

/**
 * Inside the mini program, 转发 opens the mini program's own video page (user decision 2026-12-01: forward
 * straight away as a mini program card, never a website link). That page has a one-tap 转发给朋友 button.
 * Resolves false when it cannot (a mini program version without that page, or the bridge did not load), and the
 * caller falls back to the ··· hint.
 */
export function openMiniProgramVideoPage(code: string, title: string): Promise<boolean> {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(false), 3000);
    const done = (ok: boolean) => {
      clearTimeout(timer);
      resolve(ok);
    };
    loadMiniProgramBridge().then(bridge => {
      if (!bridge) return done(false);
      try {
        bridge.navigateTo({
          url: `/pages/video/video?v=${encodeURIComponent(code)}&t=${encodeURIComponent(title)}`,
          success: () => done(true),
          fail: () => done(false),
        });
      } catch {
        done(false);
      }
    });
  });
}

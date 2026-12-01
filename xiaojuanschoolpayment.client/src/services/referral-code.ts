/**
 * 推荐链接 (user decision 2026-12-01): sidaqihang.com/any-page?ref=CODE. The code is remembered in this browser for 60 days and sent
 * with the contact form and with a student registration, so the referrer is recorded without the consultant typing it.
 * Browser only; safe to call during prerendering (it does nothing there).
 */
const STORAGE_KEY = 'sida_referral';
const KEEP_DAYS = 60;
const CODE_PATTERN = /^[A-Z0-9]{4,16}$/;

export function captureReferralCode(): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    const code = new URLSearchParams(window.location.search).get('ref')?.trim().toUpperCase();
    if (code && CODE_PATTERN.test(code)) localStorage.setItem(STORAGE_KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    // Storage may be blocked; the link then simply records nothing.
  }
}

export function currentReferralCode(): string | undefined {
  if (typeof localStorage === 'undefined') return undefined;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as { code?: string; at?: number } | null;
    if (!saved?.code || !CODE_PATTERN.test(saved.code)) return undefined;
    if (!saved.at || Date.now() - saved.at > KEEP_DAYS * 86_400_000) return undefined;
    return saved.code;
  } catch {
    return undefined;
  }
}

/** The link an employee copies for a student: the home page with that student's code. */
export function referralLink(code: string): string {
  const origin = typeof window === 'undefined' ? 'https://sidaqihang.com' : window.location.origin;
  return `${origin}/?ref=${encodeURIComponent(code)}`;
}

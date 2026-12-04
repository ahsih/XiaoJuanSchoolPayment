/**
 * School pages whose quote calculator honours the per-page switch in /admin/school-quotes (user decision 2026-11-30):
 * every page built on the shared Philippine template (`school-page/`). Each campus page has its own switch, keyed by
 * its path. Older standalone calculators are not wired yet; add a page here only after its quote section checks
 * `SchoolQuoteAccessService`. A page without a stored switch stays public.
 */
export interface QuotePageEntry {
  path: string;
  name: string;
  region: '宿务' | '碧瑶' | '克拉克' | '薄荷岛' | '怡朗';
  /** The CIA page is locked (AGENTS.md): employees can open its quote, but its switch stays public. */
  locked?: boolean;
}

export const QUOTE_PAGES: readonly QuotePageEntry[] = [
  { path: '/philippines-study/cebu/cia-cebu-international-academy', name: 'CIA', region: '宿务', locked: true },
  { path: '/philippines-study/cebu/bcebu', name: "B'Cebu", region: '宿务' },
  { path: '/philippines-study/cebu/cebu-blue-ocean-academy', name: 'Cebu Blue Ocean', region: '宿务' },
  { path: '/philippines-study/cebu/cg-academy-banilad-campus', name: 'CG Banilad 校区', region: '宿务' },
  { path: '/philippines-study/cebu/cg-academy-sparta-campus', name: 'CG Sparta 校区', region: '宿务' },
  { path: '/philippines-study/cebu/ciec', name: 'CIEC', region: '宿务' },
  { path: '/philippines-study/cebu/cpi-cebu-pelis-institute', name: 'CPI', region: '宿务' },
  { path: '/philippines-study/cebu/cpils', name: 'CPILS', region: '宿务' },
  { path: '/philippines-study/cebu/elsa-international-language-school', name: 'ELSA', region: '宿务' },
  { path: '/philippines-study/cebu/english-fella-first-campus', name: 'English Fella 第一校区', region: '宿务' },
  { path: '/philippines-study/cebu/english-fella-second-campus', name: 'English Fella 第二校区', region: '宿务' },
  { path: '/philippines-study/cebu/ev-academy', name: 'EV Academy', region: '宿务' },
  { path: '/philippines-study/cebu/ev-la-mer', name: 'EV La Mer', region: '宿务' },
  { path: '/philippines-study/cebu/genius-english-academy', name: 'Genius', region: '宿务' },
  { path: '/philippines-study/cebu/gitc-cebu-campus', name: 'GITC 宿务校区', region: '宿务' },
  { path: '/philippines-study/cebu/global-language-cebu', name: 'GLC', region: '宿务' },
  { path: '/philippines-study/cebu/ibreeze', name: 'I.BREEZE', region: '宿务' },
  { path: '/philippines-study/cebu/ims-academy', name: 'IMS', region: '宿务' },
  { path: '/philippines-study/cebu/pj-academy', name: 'PJ', region: '宿务' },
  { path: '/philippines-study/cebu/iu-english-academy', name: 'IU', region: '宿务' },
  { path: '/philippines-study/cebu/philinter-academy', name: 'PHILINTER', region: '宿务' },
  { path: '/philippines-study/cebu/qqenglish-it-park-campus', name: 'CampusTop IT Park 校区', region: '宿务' },
  { path: '/philippines-study/cebu/qqenglish-beachfront-campus', name: 'CampusTop Beach Front 校区', region: '宿务' },
  { path: '/philippines-study/cebu/smeag-capital', name: 'SMEAG Capital 校区', region: '宿务' },
  { path: '/philippines-study/cebu/smeag-encanto', name: 'SMEAG Encanto 校区', region: '宿务' },
  { path: '/philippines-study/cebu/target-global-english-academy', name: 'TARGET', region: '宿务' },
  { path: '/philippines-study/cebu/winning-ayala-campus', name: 'Winning Ayala 校区', region: '宿务' },
  { path: '/philippines-study/cebu/winning-ocean-campus', name: 'Winning Ocean 校区', region: '宿务' },
  { path: '/philippines-study/baguio/anj-e-edu-english-academy', name: 'A&J', region: '碧瑶' },
  { path: '/philippines-study/baguio/beci-eop-campus', name: 'BECI EOP 校区', region: '碧瑶' },
  { path: '/philippines-study/baguio/beci-sparta-campus', name: 'BECI Sparta 校区', region: '碧瑶' },
  { path: '/philippines-study/baguio/api-beci-city-campus', name: 'BECI City 校区', region: '碧瑶' },
  { path: '/philippines-study/baguio/baguio-jic-challenger', name: 'JIC Challenger 校区', region: '碧瑶' },
  { path: '/philippines-study/baguio/baguio-jic-premium', name: 'JIC Premium 校区', region: '碧瑶' },
  { path: '/philippines-study/baguio/monol', name: 'MONOL 主校区', region: '碧瑶' },
  { path: '/philippines-study/baguio/monol-sparta-campus', name: 'MONOL Sparta 校区', region: '碧瑶' },
  { path: '/philippines-study/baguio/pines-international-academy', name: 'PINES', region: '碧瑶' },
  { path: '/philippines-study/clark/cip-english-kepos', name: 'CIP', region: '克拉克' },
  { path: '/philippines-study/clark/hana-academy', name: 'HANA', region: '克拉克' },
  { path: '/philippines-study/clark/help-english-clark', name: 'HELP Clark', region: '克拉克' },
  { path: '/philippines-study/bohol/english-mint-international-academy', name: 'English MINT', region: '薄荷岛' },
  { path: '/philippines-study/iloilo/gitc-college-international-language-center', name: 'GITC 怡朗校区', region: '怡朗' },
];

/** The switch key for a page URL: no query, hash or trailing slash, and MINT's quote-only `/quote` view shares its page's switch. */
export function quotePageKey(url: string): string {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, '');
  return path.endsWith('/quote') ? path.slice(0, -'/quote'.length) : path;
}

import { QUOTE_PAGES } from './quote-pages';

/**
 * Every school opens in the one-window school workspace (`/admin/school?schoolId=…`): quote, page content, quote image
 * and school files under one header (user request 2026-12-02, CIA first, then every school the same day). The table
 * below says which public pages belong to a school and whether its page content is edited in the unified editors;
 * a school missing here still gets a workspace with its school files and a link to its older basic-data tables.
 * Pages are found by their route (`app-routing.module.ts`), so a new campus page needs only a line here.
 */
export interface SchoolWorkspacePage {
  /** Campus label shown when a school has more than one page; empty for a single page. */
  label: string;
  path: string;
}

export interface SchoolWorkspaceEntry {
  key: string;
  shortName: string;
  city: string;
  /** Database school names (`School.Name`), compared after `normalizeSchoolName`. */
  names: readonly string[];
  /** Public pages, main page first. Pages listed in `QUOTE_PAGES` get the 报价 tab. */
  pages: readonly SchoolWorkspacePage[];
  /** Page content and the quote image are edited in the unified editors (课程、住宿、杂费、优惠、媒体、报价图片). */
  editable: boolean;
}

const one = (path: string): SchoolWorkspacePage[] => [{ label: '', path }];
const CEBU = '/philippines-study/cebu/';
const BAGUIO = '/philippines-study/baguio/';
const CLARK = '/philippines-study/clark/';

export const SCHOOL_WORKSPACES: readonly SchoolWorkspaceEntry[] = [
  { key: 'cia', shortName: 'CIA', city: '宿务', editable: true, names: ['CIA Cebu International Academy'], pages: one(CEBU + 'cia-cebu-international-academy') },
  { key: 'bcebu', shortName: "B'Cebu", city: '宿务', editable: true, names: ["菲律宾宿务B'Cebu语言学校"], pages: one(CEBU + 'bcebu') },
  { key: 'cboa', shortName: 'Cebu Blue Ocean', city: '宿务', editable: true, names: ['菲律宾宿务Cebu Blue Ocean Academy'], pages: one(CEBU + 'cebu-blue-ocean-academy') },
  { key: 'cg-banilad', shortName: 'CG Banilad 校区', city: '宿务', editable: true, names: ['菲律宾宿务CG Academy（Banilad Campus）'], pages: one(CEBU + 'cg-academy-banilad-campus') },
  { key: 'cg-sparta', shortName: 'CG Sparta 校区', city: '宿务', editable: true, names: ['菲律宾宿务CG Academy（Sparta Campus）'], pages: one(CEBU + 'cg-academy-sparta-campus') },
  { key: 'cpi', shortName: 'CPI', city: '宿务', editable: true, names: ['菲律宾宿务CPI语言学校'], pages: one(CEBU + 'cpi-cebu-pelis-institute') },
  { key: 'cpils', shortName: 'CPILS', city: '宿务', editable: true, names: ['菲律宾宿务CPILS语言学校'], pages: one(CEBU + 'cpils') },
  {
    key: 'fella', shortName: 'English Fella', city: '宿务', editable: true, names: ['菲律宾宿务English Fella语言学校'],
    pages: [{ label: '第一校区', path: CEBU + 'english-fella-first-campus' }, { label: '第二校区', path: CEBU + 'english-fella-second-campus' }],
  },
  { key: 'ev', shortName: 'EV Academy', city: '宿务', editable: true, names: ['EV Academy'], pages: one(CEBU + 'ev-academy') },
  { key: 'la-mer', shortName: 'EV La Mer', city: '宿务', editable: true, names: ['EV Academy La Mer'], pages: one(CEBU + 'ev-la-mer') },
  { key: 'glc', shortName: 'GLC', city: '宿务', editable: true, names: ['菲律宾宿务Global Language Cebu'], pages: one(CEBU + 'global-language-cebu') },
  { key: 'ibreeze', shortName: 'I.BREEZE', city: '宿务', editable: true, names: ['菲律宾宿务I.BREEZE语言学校'], pages: one(CEBU + 'ibreeze') },
  { key: 'ims', shortName: 'IMS', city: '宿务', editable: true, names: ['菲律宾宿务IMS Academy'], pages: one(CEBU + 'ims-academy') },
  { key: 'iu', shortName: 'IU', city: '宿务', editable: true, names: ['菲律宾宿务IU English Academy'], pages: one(CEBU + 'iu-english-academy') },
  { key: 'icl', shortName: 'ICL', city: '宿务', editable: true, names: ['菲律宾宿务ICL English Academy'], pages: one(CEBU + 'icl') },
  { key: 'philinter', shortName: 'PHILINTER', city: '宿务', editable: true, names: ['菲律宾宿务Philinter语言学校'], pages: one(CEBU + 'philinter-academy') },
  {
    key: 'smeag', shortName: 'SMEAG', city: '宿务', editable: true, names: ['SMEAG Capital'],
    pages: [{ label: 'Capital 校区', path: CEBU + 'smeag-capital' }, { label: 'Encanto 校区', path: CEBU + 'smeag-encanto' }],
  },
  { key: 'target', shortName: 'TARGET', city: '宿务', editable: true, names: ['菲律宾宿务TARGET Global English Academy'], pages: one(CEBU + 'target-global-english-academy') },
  { key: 'btes', shortName: 'BTES', city: '宿务', editable: true, names: ['菲律宾宿务BTES English Academy'], pages: one(CEBU + 'btes-english-academy') },
  { key: 'cella-uni', shortName: 'CELLA Uni Sparta', city: '宿务', editable: true, names: ['菲律宾宿务CELLA Uni Sparta Campus'], pages: one(CEBU + 'cella-uni-sparta-campus') },
  { key: 'cella-premium', shortName: 'CELLA Premium', city: '宿务', editable: true, names: ['菲律宾宿务CELLA Premium Campus'], pages: one(CEBU + 'cella-premium-campus') },
  { key: 'ciec', shortName: 'CIEC', city: '宿务', editable: false, names: ['菲律宾宿务CIEC'], pages: one(CEBU + 'ciec') },
  { key: 'elsa', shortName: 'ELSA', city: '宿务', editable: false, names: ['菲律宾宿务ELSA International Language School'], pages: one(CEBU + 'elsa-international-language-school') },
  { key: 'genius', shortName: 'Genius', city: '宿务', editable: false, names: ['菲律宾宿务Genius English Academy语言学校'], pages: one(CEBU + 'genius-english-academy') },
  { key: 'pj', shortName: 'PJ', city: '宿务', editable: false, names: ['菲律宾宿务PJ Academy语言学校'], pages: one(CEBU + 'pj-academy') },
  {
    key: 'qq', shortName: 'QQEnglish', city: '宿务', editable: false, names: ['菲律宾宿务QQEnglish（Beachfront Campus）'],
    pages: [{ label: 'IT Park 校区', path: CEBU + 'qqenglish-it-park-campus' }, { label: 'Beach Front 校区', path: CEBU + 'qqenglish-beachfront-campus' }],
  },
  {
    key: 'winning', shortName: 'Winning', city: '宿务', editable: false, names: ['菲律宾宿务Winning English Academy'],
    pages: [{ label: 'Ayala 校区', path: CEBU + 'winning-ayala-campus' }, { label: 'Ocean 校区', path: CEBU + 'winning-ocean-campus' }],
  },
  { key: 'anj', shortName: 'A&J', city: '碧瑶', editable: true, names: ['菲律宾碧瑶A&J e-Edu English Academy'], pages: one(BAGUIO + 'anj-e-edu-english-academy') },
  {
    key: 'beci', shortName: 'BECI', city: '碧瑶', editable: true, names: ['菲律宾碧瑶BECI语言学校'],
    pages: [{ label: 'EOP 校区', path: BAGUIO + 'beci-eop-campus' }, { label: 'Sparta 校区', path: BAGUIO + 'beci-sparta-campus' }],
  },
  { key: 'beci-city', shortName: 'BECI City 校区', city: '碧瑶', editable: true, names: ['菲律宾碧瑶API BECI（City Campus）'], pages: one(BAGUIO + 'api-beci-city-campus') },
  {
    key: 'jic', shortName: 'JIC', city: '碧瑶', editable: true, names: ['菲律宾碧瑶JIC语言学校'],
    pages: [{ label: 'Challenger 校区', path: BAGUIO + 'baguio-jic-challenger' }, { label: 'Premium 校区', path: BAGUIO + 'baguio-jic-premium' }],
  },
  { key: 'monol', shortName: 'MONOL 主校区', city: '碧瑶', editable: true, names: ['菲律宾碧瑶MONOL语言学校'], pages: one(BAGUIO + 'monol') },
  { key: 'monol-sparta', shortName: 'MONOL Sparta 校区', city: '碧瑶', editable: true, names: ['菲律宾碧瑶MONOL斯巴达校区'], pages: one(BAGUIO + 'monol-sparta-campus') },
  { key: 'pines', shortName: 'PINES', city: '碧瑶', editable: true, names: ['菲律宾碧瑶PINES语言学校'], pages: one(BAGUIO + 'pines-international-academy') },
  { key: 'wales', shortName: 'WALES', city: '碧瑶', editable: true, names: ['菲律宾碧瑶WALES语言学校'], pages: one(BAGUIO + 'wales-academy') },
  { key: 'cip', shortName: 'CIP', city: '克拉克', editable: false, names: ['菲律宾克拉克 CIP语言学校'], pages: one(CLARK + 'cip-english-kepos') },
  { key: 'hana', shortName: 'HANA', city: '克拉克', editable: false, names: ['菲律宾克拉克HANA Academy'], pages: one(CLARK + 'hana-academy') },
  { key: 'help-clark', shortName: 'HELP Clark', city: '克拉克', editable: false, names: ['菲律宾克拉克HELP English语言学校'], pages: one(CLARK + 'help-english-clark') },
  { key: 'mint', shortName: 'English MINT', city: '薄荷岛', editable: true, names: ['菲律宾薄荷岛English MINT International Academy'], pages: one('/philippines-study/bohol/english-mint-international-academy') },
  {
    key: 'gitc', shortName: 'GITC', city: '怡朗', editable: false, names: ['菲律宾怡朗GITC College International Language Center'],
    pages: [{ label: '怡朗校区', path: '/philippines-study/iloilo/gitc-college-international-language-center' }, { label: '宿务校区', path: CEBU + 'gitc-cebu-campus' }],
  },
];

/** Lowercase, letters, digits and Chinese only, so 「MONOL语言学校」 and 「MONOL斯巴达校区」 stay apart. */
export function normalizeSchoolName(name: string): string {
  return (name ?? '').toLowerCase().replace(/[^a-z0-9一-鿿]/g, '');
}

const CITY_PREFIX = /^菲律宾\s*(宿务|碧瑶|克拉克|马尼拉|薄荷岛|怡朗|伊洛伊洛|长滩岛|巴科洛德)\s*/;

/** The school's workspace entry; a school missing from the table gets one with school files only. */
export function schoolWorkspaceFor(schoolName: string): SchoolWorkspaceEntry {
  const normalized = normalizeSchoolName(schoolName);
  const listed = SCHOOL_WORKSPACES.find(entry => entry.names.some(name => normalizeSchoolName(name) === normalized));
  if (listed) return listed;
  const city = CITY_PREFIX.exec(schoolName ?? '')?.[1] ?? '';
  const shortName = (schoolName ?? '').replace(CITY_PREFIX, '').replace(/语言学校$/, '').trim() || schoolName;
  return { key: '', shortName, city, names: [schoolName], pages: [], editable: false };
}

export function schoolWorkspaceByKey(key: string | null | undefined): SchoolWorkspaceEntry | undefined {
  return key ? SCHOOL_WORKSPACES.find(entry => entry.key === key) : undefined;
}

/** The workspace entry owning a public quote page (学校报价 → 打开报价). */
export function schoolWorkspaceForPage(path: string): SchoolWorkspaceEntry | undefined {
  return SCHOOL_WORKSPACES.find(entry => entry.pages.some(page => page.path === path));
}

/** The school's pages that have an online quote (`QUOTE_PAGES`), in the school's own order. */
export function workspaceQuotePages(entry: SchoolWorkspaceEntry): SchoolWorkspacePage[] {
  return entry.pages.filter(page => QUOTE_PAGES.some(quote => quote.path === page.path));
}

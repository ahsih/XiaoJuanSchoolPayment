// Search list for the WeChat mini program, written to /content/search-index.json by
// scripts/export-mini-program-content.cjs. It comes from the website menu (navigation.config.ts),
// so every page and school in the menu can be searched in the mini program as on the website,
// and the mini program's school list shows every Philippine school by city.
// Pure data code: no Angular, DOM, storage or regex lookbehind.
import { mainNavigation, NavigationItem } from '../config/navigation.config';
import { MINI_PROGRAM_SCHOOL_PAGES } from './school-pages';
import {
  buildNavigationSearchIndex,
  NAVIGATION_SEARCH_ALIASES,
} from '../config/navigation-search';

export interface MiniSearchEntry {
  /** Page name as shown in the menu. */
  t: string;
  /** Website path, for example /philippines-study/cebu/ciec. */
  p: string;
  /** Where the page sits in the menu, for example "菲律宾游学 › 宿务游学". */
  g: string;
  /** Normalized page name (see normalizeNavigationSearch). */
  l: string;
  /** Normalized name, menu path and keywords together. */
  k: string;
}

export interface MiniSearchCity {
  name: string;
  path: string;
  /** Schools in that city: short name and website path. */
  schools: Array<{ name: string; path: string }>;
}

/** A website school page the mini program can show natively (school-pages.ts). */
export interface MiniSchoolPageEntry {
  /** Website path, for example /philippines-study/clark/cip-english-kepos. */
  path: string;
  /** The page's JSON, for example /content/schools/cip.json. */
  detail: string;
  /** Its quote calculator (pricing.quoteEngine); a mini program without it opens the website page instead. */
  engine?: string;
}

export interface MiniSearchIndex {
  schemaVersion: 1;
  /** Spelling pairs the query is normalized with before matching, for example 宿雾 → 宿务. */
  aliases: Array<[string, string]>;
  entries: MiniSearchEntry[];
  /** Philippine cities in menu order, each with all its school pages. */
  phCities: MiniSearchCity[];
  /** Every school page exported for the mini program (read by mini program 1.0.9 and later). */
  schoolPages: MiniSchoolPageEntry[];
}

function miniSchoolPages(): MiniSchoolPageEntry[] {
  return Object.entries(MINI_PROGRAM_SCHOOL_PAGES).map(([id, build]) => {
    const page = build();
    const engine = page.pricing?.quoteEngine;
    return { path: page.sitePath, detail: `/content/schools/${id}.json`, ...(engine ? { engine } : {}) };
  });
}

/** "菲律宾宿务 CIA 语言学校" → "CIA 语言学校": the city is already the group heading. */
function shortSchoolName(label: string, city: string): string {
  const short = label.replace(/^菲律宾/, '').replace(city, '').trim();
  return short || label;
}

function philippineCities(items: NavigationItem[]): MiniSearchCity[] {
  const philippines = items.find((item) => item.id === 'philippines-study');
  const cityOrder = ['cebu-study', 'baguio-study', 'clark-study', 'manila-study', 'iloilo-study', 'bohol-study', 'boracay-study', 'bacolod-study'];
  const cities = (philippines?.children ?? []).filter((child) => cityOrder.includes(child.id));
  cities.sort((a, b) => cityOrder.indexOf(a.id) - cityOrder.indexOf(b.id));

  return cities.map((city) => {
    const name = city.label.replace(/游学$/, '');
    return {
      name,
      path: city.route ?? '',
      schools: (city.children ?? [])
        .filter((school) => school.route && !school.route.endsWith('/quote'))
        .map((school) => ({ name: shortSchoolName(school.label, name), path: school.route as string })),
    };
  });
}

export function buildMiniProgramSearchIndex(): MiniSearchIndex {
  return {
    schemaVersion: 1,
    aliases: NAVIGATION_SEARCH_ALIASES.map(([from, to]) => [from, to] as [string, string]),
    entries: buildNavigationSearchIndex(mainNavigation)
      .filter((entry) => !entry.external)
      .map((entry) => ({ t: entry.label, p: entry.route, g: entry.path, l: entry.labelKey, k: entry.searchKey })),
    phCities: philippineCities(mainNavigation),
    schoolPages: miniSchoolPages(),
  };
}

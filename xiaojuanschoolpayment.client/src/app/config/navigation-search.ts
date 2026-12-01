import { NavigationItem } from './navigation.config';

/** One page the header search can open. Pure data, no Angular or DOM. */
export interface NavigationSearchEntry {
  id: string;
  label: string;
  route: string;
  external: boolean;
  /** Where the page sits in the menu, for example "菲律宾游学 › 宿务游学". */
  path: string;
  labelKey: string;
  searchKey: string;
}

/**
 * Other spellings visitors and staff type for the same place. Applied to both the query and
 * the page text, so English city names find the Chinese ones. The mini program search uses
 * the same list (exported in /content/search-index.json).
 */
export const NAVIGATION_SEARCH_ALIASES: ReadonlyArray<readonly [string, string]> = [
  ['宿雾', '宿务'],
  ['碧瑤', '碧瑶'],
  ['sparta', '斯巴达'],
  ['cebu', '宿务'],
  ['baguio', '碧瑶'],
  ['clark', '克拉克'],
  ['manila', '马尼拉'],
  ['iloilo', '伊洛伊洛'],
  ['bohol', '薄荷岛'],
  ['boracay', '长滩岛'],
  ['bacolod', '巴科洛德'],
];

export function normalizeNavigationSearch(text: string): string {
  let value = text.toLowerCase();
  for (const [from, to] of NAVIGATION_SEARCH_ALIASES) {
    value = value.split(from).join(to);
  }
  return value.replace(/[\s'’`·・/／\-_.,，、（）()【】[\]&]+/g, '');
}

export function buildNavigationSearchIndex(
  items: NavigationItem[],
  ignoredRoutes: string[] = ['/']
): NavigationSearchEntry[] {
  const entries: NavigationSearchEntry[] = [];
  const seenRoutes = new Set<string>();

  const visit = (item: NavigationItem, ancestors: string[]): void => {
    if (item.route && !ignoredRoutes.includes(item.route) && !seenRoutes.has(item.route)) {
      seenRoutes.add(item.route);
      const path = ancestors.join(' › ');
      entries.push({
        id: item.id,
        label: item.label,
        route: item.route,
        external: Boolean(item.external),
        path,
        labelKey: normalizeNavigationSearch(item.label),
        searchKey: normalizeNavigationSearch(
          [item.label, path, ...(item.keywords ?? [])].join(' ')
        ),
      });
    }

    for (const child of item.children ?? []) {
      visit(child, [...ancestors, item.label]);
    }
  };

  for (const item of items) {
    visit(item, []);
  }

  return entries;
}

/**
 * Every word of the query must appear in the page name, its menu path or its
 * keywords. Pages whose own name matches rank before pages matched by path.
 */
export function searchNavigation(
  index: NavigationSearchEntry[],
  query: string,
  limit = 12
): NavigationSearchEntry[] {
  const terms = query
    .split(/\s+/)
    .map(normalizeNavigationSearch)
    .filter(Boolean);

  if (!terms.length) {
    return [];
  }

  const scored: Array<{ entry: NavigationSearchEntry; score: number; order: number }> = [];

  index.forEach((entry, order) => {
    if (!terms.every(term => entry.searchKey.includes(term))) {
      return;
    }

    let score = 0;
    for (const term of terms) {
      const position = entry.labelKey.indexOf(term);
      if (position === -1) {
        score += 3;
      } else if (position === 0) {
        score += 0;
      } else {
        score += 1;
      }
    }

    scored.push({ entry, score, order });
  });

  return scored
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .slice(0, limit)
    .map(item => item.entry);
}

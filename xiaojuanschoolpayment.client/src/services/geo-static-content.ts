// Build-only entry for scripts/export-seo-pages.cjs. The Angular app does not import this file.
//
// The site is rendered in the browser, so crawlers that do not run JavaScript (most AI crawlers,
// Baidu, WeChat link previews) used to see an empty <app-root>. At build time the script turns the
// data below into a short page summary (heading, one-paragraph answer, FAQ, related links and the
// brand fact card) plus JSON-LD; the server puts them into the initial HTML and Angular replaces the
// summary with the full page once it starts. Every text here must come from what the page itself
// shows (the same pure data modules), so crawlers and visitors read the same answers.
import { HOME_HERO, HOME_HERO_HEADING } from '../app/pages/home/home-page-content';
import { CIA_FAQS } from '../app/pages/philippines/cia-school/cia-page-content';
import { PHILIPPINES_INFO_PAGES } from '../app/pages/philippines/info-page/philippines-info-pages';

export { BRAND_FACTS } from './brand-facts';
export {
  DEFAULT_IMAGE,
  DEFAULT_SEO,
  SECTION_SEO,
  SEO_PAGES,
  SITE_NAME,
  breadcrumbTrail,
  buildStructuredData,
  seoTitle,
} from './seo.service';

export interface GeoItem {
  title: string;
  text?: string;
  path?: string;
}

export interface GeoSection {
  heading: string;
  text?: string;
  items?: GeoItem[];
  list?: string[];
}

export interface GeoPage {
  /** Defaults to the page's SEO title. */
  heading?: string;
  /** The page's direct answer; defaults to its SEO description. */
  answer?: string;
  sections?: GeoSection[];
  /** Other indexed pages to link, in order; each must have an SEO_PAGES entry. */
  related?: string[];
}

export interface GeoFaq {
  question: string;
  answer: string;
}

/** Site-wide links at the top of every summary. */
export const GEO_NAV: Array<{ label: string; path: string }> = [
  { label: '菲律宾游学选校', path: '/philippines-study/schools/by-city' },
  { label: '宿务', path: '/philippines-study/cebu' },
  { label: '碧瑶', path: '/philippines-study/baguio' },
  { label: '克拉克', path: '/philippines-study/clark' },
  { label: '游学费用', path: '/philippines-study/cost' },
  { label: '常见问题', path: '/philippines-study/faq' },
  { label: '爱尔兰留学', path: '/ireland-study/undergraduate-application' },
  { label: '联系我们', path: '/about-sida/contact' },
];

function infoPage(key: string, related: string[]): GeoPage {
  const page = PHILIPPINES_INFO_PAGES[key];
  return {
    heading: page.title,
    answer: page.intro,
    sections: [
      { heading: page.cardsTitle, items: page.cards.map((card) => ({ title: card.title, text: card.text })) },
      { heading: page.checklistTitle, list: page.checklist },
    ],
    related,
  };
}

const CITY_PAGES = [
  '/philippines-study/cebu',
  '/philippines-study/baguio',
  '/philippines-study/clark',
  '/philippines-study/manila',
  '/philippines-study/boracay',
  '/philippines-study/bacolod',
  '/philippines-study/iloilo',
  '/philippines-study/davao',
  '/philippines-study/subic',
  '/philippines-study/bohol/english-mint-international-academy',
];

const RECOMMENDATION_PAGES = [
  '/philippines-study/recommendations/ielts-schools',
  '/philippines-study/recommendations/budget-schools',
  '/philippines-study/recommendations/family-schools',
  '/philippines-study/recommendations/junior-camp',
  '/philippines-study/recommendations/sparta-schools',
];

export const GEO_PAGES: Record<string, GeoPage> = {
  '/': {
    heading: HOME_HERO_HEADING,
    answer: HOME_HERO.lead,
    related: [
      '/philippines-study/why-philippines',
      '/philippines-study/schools/by-city',
      ...CITY_PAGES.slice(0, 3),
      '/philippines-study/cost',
      '/philippines-study/faq',
      '/philippines-study/offers',
      ...RECOMMENDATION_PAGES,
      '/study-tour-guide/philippines',
      '/student-feedback/study-tour',
      '/about-sida/contact',
    ],
  },
  '/philippines-study/why-philippines': {
    related: ['/philippines-study/schools/by-city', ...CITY_PAGES.slice(0, 3), '/philippines-study/cost', '/philippines-study/faq'],
  },
  '/philippines-study/schools/by-city': { related: CITY_PAGES },
  '/philippines-study/schools/by-course': { related: RECOMMENDATION_PAGES },
  '/philippines-study/schools/by-style': { related: RECOMMENDATION_PAGES },
  '/philippines-study/schools/popular': { related: ['/philippines-study/schools/by-city', ...RECOMMENDATION_PAGES] },
  '/philippines-study/cost': infoPage('cost', ['/philippines-study/faq', '/philippines-study/offers', '/philippines-study/schools/by-city']),
  '/philippines-study/offers': infoPage('offers', ['/philippines-study/cost', '/philippines-study/faq', '/about-sida/contact']),
  '/philippines-study/faq': infoPage('faq', ['/philippines-study/cost', '/philippines-study/offers', '/philippines-study/why-philippines', '/about-sida/contact']),
  '/philippines-study/cebu/cia-cebu-international-academy': {
    sections: [{ heading: '常见问题', items: CIA_FAQS.map((faq) => ({ title: faq.question, text: faq.answer })) }],
  },
  '/about-sida/contact': {
    related: ['/philippines-study/schools/by-city', '/philippines-study/cost', '/philippines-study/faq'],
  },
};

for (const path of RECOMMENDATION_PAGES) {
  GEO_PAGES[path] = { related: ['/philippines-study/schools/by-city', ...RECOMMENDATION_PAGES.filter((other) => other !== path)] };
}

/** Questions and answers each page visibly shows; exported as FAQPage structured data. */
export const GEO_FAQS: Record<string, GeoFaq[]> = {
  '/philippines-study/faq': PHILIPPINES_INFO_PAGES['faq'].cards.map((card) => ({ question: card.title, answer: card.text })),
  '/philippines-study/cebu/cia-cebu-international-academy': CIA_FAQS,
};

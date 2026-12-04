// Quote calculators of the schools on the shared Philippine page template (EV, CPILS, the two CELLA campuses,
// the two English Fella and QQ English campuses, HELP Clark, CIP and BTES) for the WeChat mini program, which bundles them through quote-engine.ts. Each entry builds the
// same pricing object the school's page component holds after a content document is applied
// (PhSchoolPageComponent.applyContentConfig: applyCiaQuoteContent, then the page's afterContentApplied), so the
// mini program quotes exactly like the website (one-price schools also get syncSingleCoursePrices, as the page does).
// Keep it pure: no Angular, DOM or storage.
import { associationPeakRateForWeek } from '../pages/philippines/association-peak-surcharge';
import type { CiaContentConfig } from '../pages/philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../pages/philippines/cia-school/cia-quote-engine';
import {
  BTES_SCHOOL_CODE,
  BTES_WALK_IN_ROOM_ID,
  btesQuoteExtension,
  cloneBtesContentConfig,
} from '../pages/philippines/btes-school/btes-content-config';
import { BtesQuote, type BtesQuotePricing } from '../pages/philippines/btes-school/btes-page-quote';
import { btesCourseOffered } from '../pages/philippines/btes-school/btes-page-profile';
import { cloneCellaContentConfig } from '../pages/philippines/cella-quote/cella-content-config';
import { CellaQuote, isCellaFamilyPackage, type CellaQuotePricing } from '../pages/philippines/cella-quote/cella-page-quote';
import type { CellaCampus } from '../pages/philippines/cella-quote/cella-pricing';
import { cloneCpilsContentConfig } from '../pages/philippines/cpils-school/cpils-content-config';
import { CpilsQuote, type CpilsQuotePricing } from '../pages/philippines/cpils-school/cpils-page-quote';
import { cpilsRooms2027, cpilsShortStayRatios, cpilsVisibleCourses } from '../pages/philippines/cpils-school/cpils-pricing';
import { cloneEvContentConfig } from '../pages/philippines/ev-school/ev-content-config';
import { EvQuote, type EvQuotePricing } from '../pages/philippines/ev-school/ev-page-quote';
import { cipCourseRate, CipQuote, type CipQuotePricing } from '../pages/philippines/cip-school/cip-page-quote';
import { CIP_SCHOOL_CODE, cloneCipContentConfig } from '../pages/philippines/cip-school/cip-content-config';
import { fellaCampusContent } from '../pages/philippines/fella-school/fella-content-config';
import { FellaQuote, type FellaQuotePricing } from '../pages/philippines/fella-school/fella-page-quote';
import { FELLA_CAMPUS_NAMES, type FellaCampus } from '../pages/philippines/fella-school/fella-pricing';
import { cloneHelpContentConfig, HELP_SCHOOL_CODE } from '../pages/philippines/help-school/help-content-config';
import { HelpQuote, type HelpQuotePricing } from '../pages/philippines/help-school/help-page-quote';
import { QQ_SCHOOL_CODE, qqCampusContent } from '../pages/philippines/qq-school/qq-content-config';
import { QqQuote, type QqQuotePricing } from '../pages/philippines/qq-school/qq-page-quote';
import type { QqCampus } from '../pages/philippines/qq-school/qq-pricing';
import { syncSingleCoursePrices } from '../pages/philippines/school-page/course-price-years';
import type { PhSchoolQuote } from '../pages/philippines/school-page/ph-school-quote';
import type { PhPageStudent } from '../pages/philippines/school-page/ph-school-profile';

/** `pricing.quoteEngine` values of these schools in /content/schools/<id>.json. */
export type MiniTemplateQuoteEngine = 'ev' | 'cpils' | 'cella-uni' | 'cella-premium'
  | 'fella-first' | 'fella-second' | 'qq-it-park' | 'qq-beachfront' | 'help-clark' | 'cip' | 'btes';

export interface MiniQuoteSchool {
  /** Short name in the quote heading and the share title, e.g. 'EV'. */
  readonly school: string;
  /** schoolCode of the school's content document. */
  readonly schoolCode: string;
  isContent(value: unknown): value is CiaContentConfig;
  /** Fills a saved document up to the current schema and policy versions (the page's profile.cloneContent). */
  clone(value: CiaContentConfig): CiaContentConfig;
  /** The pricing object for a cloned document. */
  createPricing(content: CiaContentConfig): CiaQuotePricing;
  /** Applies a newer cloned document to an existing pricing object (rates and filled plans stay). */
  applyContent(pricing: CiaQuotePricing, content: CiaContentConfig): void;
  createQuote(pricing: CiaQuotePricing): PhSchoolQuote<PhPageStudent>;
  /**
   * The cloned document as the school page's price lists show it: courses the quote does not offer are
   * switched off, prices are the ones the page lists, and the peak rate is the 2027 one the page shows.
   */
  priceList(content: CiaContentConfig): CiaContentConfig;
}

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** Same check as isCpiContentConfig, for any school code. */
const isContentFor = (code: string) => (value: unknown): value is CiaContentConfig => {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === code
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions)
    && !!content.quoteImageSettings;
};

/** The 2027 peak rate the page shows (PhSchoolPageComponent.peakRate2027): BESA/CALA members charge 60 dollars. */
const with2027PeakRate = (code: string, content: CiaContentConfig): CiaContentConfig => {
  content.quoteSettings.peakSeasonFeePerWeek = associationPeakRateForWeek(code, '2027-01-03', content.quoteSettings.peakSeasonFeePerWeek);
  return content;
};

// ---------- EV ----------

type EvPricing = CiaQuotePricing & EvQuotePricing;

const evMinorFee = (content: CiaContentConfig) => content.quoteSettings.minorManagementFeePerPeriod ?? 100;

const EV: MiniQuoteSchool = {
  school: 'EV',
  schoolCode: 'EV',
  isContent: isContentFor('EV'),
  clone: value => syncSingleCoursePrices(cloneEvContentConfig(value)),
  createPricing: content => ({ ...createCiaQuotePricing(content), minorManagementFeePerPeriod: evMinorFee(content) }) as EvPricing,
  applyContent(pricing, content) {
    applyCiaQuoteContent(pricing, content);
    (pricing as EvPricing).minorManagementFeePerPeriod = evMinorFee(content);
  },
  createQuote: pricing => new EvQuote(pricing as EvPricing),
  priceList: content => with2027PeakRate('EV', copy(content)),
};

// ---------- CPILS ----------

/** The page component holds the applied document in a field the quote only reads. */
type CpilsPricing = CiaQuotePricing & Omit<CpilsQuotePricing, 'cpilsContent'> & { cpilsContent: CiaContentConfig };

/** CpilsSchoolPageComponent.afterContentApplied. */
function applyCpilsFilters(pricing: CpilsPricing, content: CiaContentConfig): void {
  pricing.cpilsContent = content;
  pricing.courseFees = cpilsVisibleCourses(content, pricing.courseFees);
  pricing.roomFees = cpilsRooms2027(content, pricing.roomFees);
  pricing.shortTermPriceRatios = cpilsShortStayRatios(content);
}

/** CpilsSchoolPageComponent's room group titles. */
const CPILS_ROOM_GROUP_TITLES: Record<string, string> = { Regular: '普通房', Premium: '高级房', 无对外窗: '无对外窗房' };

const CPILS: MiniQuoteSchool = {
  school: 'CPILS',
  schoolCode: 'CPILS',
  isContent: isContentFor('CPILS'),
  clone: cloneCpilsContentConfig,
  createPricing(content) {
    const pricing = { ...createCiaQuotePricing(content), cpilsContent: content } as CpilsPricing;
    applyCpilsFilters(pricing, content);
    return pricing;
  },
  applyContent(pricing, content) {
    applyCiaQuoteContent(pricing, content);
    applyCpilsFilters(pricing as CpilsPricing, content);
  },
  createQuote: pricing => new CpilsQuote(pricing as CpilsPricing),
  // The page lists 2027 prices; a guarantee course without a 4-week price shows its whole package price.
  priceList(content) {
    const list = copy(content);
    const visible = new Set(cpilsVisibleCourses(list, list.courses).map(course => course.id));
    for (const course of list.courses) {
      if (!visible.has(course.id)) course.enabled = false;
      const packageWeeks = !course.tuition2027 ? course.allowedWeeks2027?.[0] : undefined;
      const packagePrice = packageWeeks ? course.feeByWeeks2027?.[String(packageWeeks)] ?? 0 : 0;
      if (packageWeeks && packagePrice > 0) {
        course.tuition = packagePrice;
        course.name = `${course.name.replace(/（\d+周）$/, '')}（${packageWeeks}周套餐总价）`;
      } else {
        course.tuition = course.tuition2027 || course.tuition;
      }
    }
    for (const room of list.rooms) {
      if (room.fee2027) room.fee = room.fee2027;
      room.group = CPILS_ROOM_GROUP_TITLES[room.group] ?? room.group;
    }
    list.quoteSettings.shortStayRatios = cpilsShortStayRatios(content);
    return with2027PeakRate('CPILS', list);
  },
};

// ---------- CELLA ----------

/**
 * CellaSchoolPageComponent.afterContentApplied: Premium's family packages are quoted but kept out of the course
 * list and 方案对比.
 */
function applyCellaFamilyPackages(pricing: CellaQuotePricing): void {
  pricing.familyPackageFees = pricing.courseFees.filter(item => isCellaFamilyPackage(item.id));
  pricing.courseFees = pricing.courseFees.filter(item => !isCellaFamilyPackage(item.id));
}

function cellaSchool(campus: CellaCampus): MiniQuoteSchool {
  const code = campus === 'uni' ? 'CELLA-UNI' : 'CELLA-PREMIUM';
  return {
    school: campus === 'uni' ? 'CELLA Uni' : 'CELLA Premium',
    schoolCode: code,
    isContent: isContentFor(code),
    clone: value => syncSingleCoursePrices(cloneCellaContentConfig(value, campus)),
    createPricing(content) {
      const pricing = createCiaQuotePricing(content);
      applyCellaFamilyPackages(pricing as CiaQuotePricing & CellaQuotePricing);
      return pricing;
    },
    applyContent(pricing, content) {
      applyCiaQuoteContent(pricing, content);
      applyCellaFamilyPackages(pricing as CiaQuotePricing & CellaQuotePricing);
    },
    createQuote: pricing => new CellaQuote(pricing as CiaQuotePricing & CellaQuotePricing, campus),
    priceList(content) {
      const list = copy(content);
      for (const course of list.courses) {
        if (isCellaFamilyPackage(course.id)) course.enabled = false;
      }
      return with2027PeakRate(code, list);
    },
  };
}

// ---------- Schools whose page only applies the content document ----------

/**
 * A school page that applies its document with applyCiaQuoteContent alone (no afterContentApplied that changes
 * prices) and lists the document's own prices: English Fella, QQ English, HELP Clark and CIP. `clone` is the
 * page profile's cloneContent; the two-campus schools keep only that campus's courses, rooms and image copy.
 */
function plainSchool(
  school: string,
  schoolCode: string,
  cloneContent: (value: CiaContentConfig) => CiaContentConfig,
  createQuote: (pricing: CiaQuotePricing) => PhSchoolQuote<PhPageStudent>,
  priceList: (content: CiaContentConfig) => CiaContentConfig = content => with2027PeakRate(schoolCode, copy(content)),
): MiniQuoteSchool {
  return {
    school,
    schoolCode,
    isContent: isContentFor(schoolCode),
    clone: value => syncSingleCoursePrices(cloneContent(value)),
    createPricing: createCiaQuotePricing,
    applyContent: applyCiaQuoteContent,
    createQuote,
    priceList,
  };
}

const fellaSchool = (campus: FellaCampus): MiniQuoteSchool => plainSchool(
  FELLA_CAMPUS_NAMES[campus], 'FELLA', value => fellaCampusContent(value, campus),
  pricing => new FellaQuote(pricing as CiaQuotePricing & FellaQuotePricing, campus),
);

/** QqCampusPage's short names (qq-page-content.ts). */
const QQ_NAMES: Record<QqCampus, string> = { itp: 'QQ English IT Park校区', bfc: 'QQ English Beach Front校区' };

const qqSchool = (campus: QqCampus): MiniQuoteSchool => plainSchool(
  QQ_NAMES[campus], QQ_SCHOOL_CODE, value => qqCampusContent(value, campus),
  pricing => new QqQuote(pricing as CiaQuotePricing & QqQuotePricing, campus),
);

const HELP: MiniQuoteSchool = plainSchool(
  'HELP 克拉克', HELP_SCHOOL_CODE, cloneHelpContentConfig,
  pricing => new HelpQuote(pricing as CiaQuotePricing & HelpQuotePricing),
);

/**
 * CipSchoolPageComponent.listPrice / coursePriceUnit: a course with a cheaper rate for a longer length (IELTS
 * Guarantee 12 weeks) lists that rate per 4 weeks with 起; `priceFrom` asks the mini program for the 起.
 */
const CIP: MiniQuoteSchool = plainSchool(
  'CIP', CIP_SCHOOL_CODE, cloneCipContentConfig,
  pricing => new CipQuote(pricing as CiaQuotePricing & CipQuotePricing),
  content => {
    const list = copy(content);
    for (const course of list.courses) {
      const lengths = Object.keys(course.feeByWeeks ?? {}).map(Number);
      const lowest = Math.min(course.tuition2027, ...lengths.map(weeks => cipCourseRate(course, weeks)));
      if (lowest < course.tuition2027) {
        course.tuition = lowest;
        (course as typeof course & { priceFrom?: boolean }).priceFrom = true;
      }
    }
    return with2027PeakRate(CIP_SCHOOL_CODE, list);
  },
);

// ---------- BTES ----------

type BtesPricing = CiaQuotePricing & { btes: BtesQuotePricing['btes'] };

/**
 * BtesSchoolComponent.afterContentApplied: the document's BTES settings (walk-in prices, offer and package periods)
 * and the course list without the packages whose last arrival has passed (by today's date, as on the page).
 */
function applyBtesContent(pricing: CiaQuotePricing, content: CiaContentConfig): void {
  applyCiaQuoteContent(pricing, content);
  (pricing as BtesPricing).btes = btesQuoteExtension(content);
  pricing.courseFees = pricing.courseFees.filter(course => btesCourseOffered(course.id));
}

const BTES: MiniQuoteSchool = {
  school: 'BTES',
  schoolCode: BTES_SCHOOL_CODE,
  isContent: isContentFor(BTES_SCHOOL_CODE),
  clone: value => syncSingleCoursePrices(cloneBtesContentConfig(value)),
  createPricing: content => {
    const pricing = createCiaQuotePricing(content);
    applyBtesContent(pricing, content);
    return pricing;
  },
  applyContent: applyBtesContent,
  createQuote: pricing => new BtesQuote(pricing as unknown as BtesQuotePricing),
  // The page lists the four campus rooms (walk-in is chosen in the quote) and only the packages still offered.
  priceList: content => {
    const list = copy(content);
    for (const course of list.courses) if (!btesCourseOffered(course.id)) course.enabled = false;
    for (const room of list.rooms) if (room.id === BTES_WALK_IN_ROOM_ID) room.enabled = false;
    return with2027PeakRate(BTES_SCHOOL_CODE, list);
  },
};

export const MINI_TEMPLATE_QUOTE_SCHOOLS: Record<MiniTemplateQuoteEngine, MiniQuoteSchool> = {
  ev: EV,
  cpils: CPILS,
  'cella-uni': cellaSchool('uni'),
  'cella-premium': cellaSchool('premium'),
  'fella-first': fellaSchool('campus1'),
  'fella-second': fellaSchool('campus2'),
  'qq-it-park': qqSchool('itp'),
  'qq-beachfront': qqSchool('bfc'),
  'help-clark': HELP,
  cip: CIP,
  btes: BTES,
};

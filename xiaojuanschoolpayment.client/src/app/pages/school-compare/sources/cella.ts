// The two CELLA campuses (Uni Sparta and Premium) as comparison sources. Each builds the same pricing the
// campus page builds (content defaults, published revision through cloneCellaContentConfig and
// syncSingleCoursePrices, family packages kept out of the course list) and prices a student through
// the page's own CellaQuote student factory. Keep this file free of Angular, DOM and storage access.
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneCellaContentConfig, createDefaultCellaContentConfig } from '../../philippines/cella-quote/cella-content-config';
import { CELLA_SCHOOL_NAMES } from '../../philippines/cella-quote/cella-page-profile';
import { CellaPageStudent, CellaQuote, isCellaFamilyPackage, type CellaQuotePricing } from '../../philippines/cella-quote/cella-page-quote';
import type { CellaCampus } from '../../philippines/cella-quote/cella-pricing';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import { PhCompareSchool, type PhCompareSchoolOptions } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

type CellaPricing = CiaQuotePricing & CellaQuotePricing;

function cellaPricing(campus: CellaCampus): { pricing: CellaPricing; applyPublished(value: unknown): void } {
  const defaults = createDefaultCellaContentConfig(campus);
  const pricing: CellaPricing = createCiaQuotePricing(defaults);
  // The page lists ordinary courses only; family packages join once a content document is applied.
  pricing.courseFees = pricing.courseFees.filter(item => !isCellaFamilyPackage(item.id));
  return {
    pricing,
    applyPublished: value => {
      const document = value as { schemaVersion?: number; schoolCode?: string } | null;
      if (document?.schemaVersion !== 1 || document.schoolCode !== defaults.schoolCode) return;
      const content = syncSingleCoursePrices(cloneCellaContentConfig(value as never, campus));
      applyCiaQuoteContent(pricing, content);
      pricing.familyPackageFees = pricing.courseFees.filter(item => isCellaFamilyPackage(item.id));
      pricing.courseFees = pricing.courseFees.filter(item => !isCellaFamilyPackage(item.id));
    },
  };
}

function createCellaSource(
  campus: CellaCampus,
  identity: { id: string; tag: string; name: string; location: string; pagePath: string },
  goals: PhCompareSchoolOptions<CellaPageStudent>['goals'],
): CompareSchoolSource {
  const { pricing, applyPublished } = cellaPricing(campus);
  const school = new PhCompareSchool<CellaPageStudent>({
    ...identity,
    city: '宿务',
    pricing,
    // The page's own student factory (it holds the catalog view of the page's prices).
    createStudent: () => new CellaQuote(pricing, campus).students[0],
    createQuote: () => new CellaQuote(pricing, campus),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals,
  });
  return { school, pricingSchoolName: CELLA_SCHOOL_NAMES[campus][0], applyPublished };
}

export function createCellaUniCompareSource(): CompareSchoolSource {
  return createCellaSource('uni', {
    id: 'cella-uni',
    tag: 'CELLA Uni',
    name: '菲律宾宿务 CELLA Uni Sparta 校区',
    location: '宿务市区 Talamban',
    pagePath: '/philippines-study/cebu/cella-uni-sparta-campus',
  }, {
    // Uni has no plain general course; Power Speaking 1 (the cheapest) is its entry course.
    general: { ids: ['uni-power-speaking-1', 'uni-power-speaking-2'], closest: true },
    speaking: { ids: ['uni-power-speaking-1', 'uni-power-speaking-2'] },
    ielts: { ids: ['uni-ielts-pre', 'uni-ielts-intensive'] },
    'ielts-guarantee': { ids: ['uni-ielts-guarantee'] },
    toeic: { ids: ['uni-toeic-pre', 'uni-toeic-intensive'] },
    // No business course at Uni; Power Speaking 2 is its most intensive speaking course.
    business: { ids: ['uni-power-speaking-2'], closest: true },
  });
}

export function createCellaPremiumCompareSource(): CompareSchoolSource {
  return createCellaSource('premium', {
    id: 'cella-premium',
    tag: 'CELLA Premium',
    name: '菲律宾宿务 CELLA Premium 校区',
    location: '宿务市区 Banilad',
    pagePath: '/philippines-study/cebu/cella-premium-campus',
  }, {
    general: { ids: ['premium-light-esl', 'premium-power-speaking-1'] },
    speaking: { ids: ['premium-power-speaking-1', 'premium-power-speaking-2'] },
    // Premium has no IELTS, guarantee or TOEIC course: Power Speaking 2 is its most intensive one.
    ielts: { ids: ['premium-power-speaking-2'], closest: true },
    'ielts-guarantee': { ids: ['premium-power-speaking-2'], closest: true },
    toeic: { ids: ['premium-power-speaking-2'], closest: true },
    business: { ids: ['premium-business-preparation', 'premium-business-intensive'] },
  });
}

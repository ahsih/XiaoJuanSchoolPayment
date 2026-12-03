// IU English Academy and ICL as comparison entries. Each campus is its own school with its own content document;
// the pricing object mirrors IuIclSchoolPageComponent (applyCiaQuoteContent after syncSingleCoursePrices, plus the
// campus's school packages) and the school's own student class prices every plan.
// Keep this file free of Angular, DOM and storage access.
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import {
  cloneIuIclContentConfig,
  createDefaultIuIclContentConfig,
  isIuIclContentConfig,
  type IuIclCampus,
} from '../../philippines/iu-school/iu-icl-content-config';
import { IU_ICL_PAGE_PATHS } from '../../philippines/iu-school/iu-icl-page-profile';
import {
  IU_ICL_SCHOOL_NAMES,
  iuIclPackageData,
  IuIclPageStudent,
  IuIclQuote,
  type IuIclPackageData,
  type IuIclQuotePricing,
} from '../../philippines/iu-school/iu-icl-page-quote';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

function iuIclPricing(campus: IuIclCampus): { pricing: IuIclQuotePricing; applyPublished(value: unknown): void } {
  let applied = syncSingleCoursePrices(cloneIuIclContentConfig(createDefaultIuIclContentConfig(campus), campus));
  let packages: IuIclPackageData = iuIclPackageData(applied);
  const base = createCiaQuotePricing(applied);
  const pricing = Object.defineProperty(base, 'iuIclPackages', { get: () => packages, enumerable: true }) as CiaQuotePricing & IuIclQuotePricing;
  applyCiaQuoteContent(pricing, applied);
  return {
    pricing,
    applyPublished: value => {
      if (!isIuIclContentConfig(value, campus)) return;
      applied = syncSingleCoursePrices(cloneIuIclContentConfig(value, campus));
      applyCiaQuoteContent(pricing, applied);
      packages = iuIclPackageData(applied);
    },
  };
}

function createIuIclCompareSource(campus: IuIclCampus): CompareSchoolSource {
  const { pricing, applyPublished } = iuIclPricing(campus);
  const iu = campus === 'IU';
  const light = iu ? 'light-esl' : 'light-speaking';
  const school = new PhCompareSchool<IuIclPageStudent>({
    id: iu ? 'iu' : 'icl',
    tag: campus,
    name: iu ? '菲律宾宿务 IU English Academy' : '菲律宾宿务 ICL English Academy',
    city: '宿务',
    location: '宿务市区',
    pagePath: IU_ICL_PAGE_PATHS[campus],
    pricing,
    createStudent: () => new IuIclPageStudent(pricing),
    createQuote: () => new IuIclQuote(pricing, campus),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      // Power Speaking is the school's general English line; Light is the lightest load.
      general: { ids: ['power-speaking-4', 'power-speaking-6', light] },
      speaking: { ids: ['power-speaking-8', 'power-speaking-6', 'power-speaking-4', light] },
      ielts: { ids: ['ielts'] },
      'ielts-guarantee': { ids: ['ielts-guarantee-12', 'ielts-guarantee-8'] },
      toeic: { ids: ['toeic'] },
      business: { ids: ['business-4', 'business-6'] },
    },
  });
  return { school, pricingSchoolName: IU_ICL_SCHOOL_NAMES[campus], applyPublished };
}

export const createIuCompareSource = (): CompareSchoolSource => createIuIclCompareSource('IU');
export const createIclCompareSource = (): CompareSchoolSource => createIuIclCompareSource('ICL');

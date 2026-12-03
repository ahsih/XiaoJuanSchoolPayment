// EV La Mer in the cross-school comparison: the same pricing object and student class as its page.
// Keep this file free of Angular, DOM and storage access.
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneLaMerContentConfig, createDefaultLaMerContentConfig, LA_MER_SCHOOL_NAME } from '../../philippines/la-mer-school/la-mer-content-config';
import { LaMerPageStudent, LaMerQuote, type LaMerQuotePricing } from '../../philippines/la-mer-school/la-mer-page-quote';
import type { LaMerPolicy } from '../../philippines/la-mer-school/la-mer-types';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { contentPricingFor } from './sparta-smeag-lamer-pricing';

export function createLaMerCompareSource(): CompareSchoolSource {
  const defaultPolicy: LaMerPolicy = createDefaultLaMerContentConfig().quoteSettings.laMer!;
  // The page reads the published family policy, else the defaults (afterContentApplied).
  let policy = defaultPolicy;
  const { pricing, applyPublished } = contentPricingFor<CiaQuotePricing & LaMerQuotePricing>(
    'EV-LAMER', createDefaultLaMerContentConfig(), cloneLaMerContentConfig,
    base => Object.defineProperty(base, 'laMerPolicy', { get: () => policy, enumerable: true }) as CiaQuotePricing & LaMerQuotePricing,
    content => { policy = content.quoteSettings.laMer ?? defaultPolicy; });
  const school = new PhCompareSchool<LaMerPageStudent>({
    id: 'la-mer',
    tag: 'EV La Mer',
    name: '菲律宾宿务 EV Academy La Mer 校区',
    city: '宿务',
    location: '麦克坦岛 Cordova',
    pagePath: '/philippines-study/cebu/ev-la-mer',
    pricing,
    createStudent: () => new LaMerPageStudent(pricing),
    createQuote: () => new LaMerQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['esl-classic'] },
      speaking: { ids: ['power-speaking-8', 'power-speaking-6'] },
      // La Mer has no IELTS, guarantee, TOEIC or business course: ESL Classic is its general course.
      ielts: { ids: ['esl-classic'], closest: true },
      'ielts-guarantee': { ids: ['esl-classic'], closest: true },
      toeic: { ids: ['esl-classic'], closest: true },
      business: { ids: ['esl-classic'], closest: true },
    },
  });
  return { school, pricingSchoolName: LA_MER_SCHOOL_NAME, applyPublished };
}

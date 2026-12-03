// HANA Academy (Clark) as a cross-school comparison entry: the same pricing object the HANA page builds (content
// document only; the page's applyPricingData is empty) priced by the page's own HanaPageStudent.
// Keep this file free of Angular, DOM and storage access.
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneHanaContentConfig, createDefaultHanaContentConfig } from '../../philippines/hana-school/hana-content-config';
import { HanaPageStudent, HanaQuote, type HanaQuotePricing } from '../../philippines/hana-school/hana-page-quote';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

export function createHanaCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & HanaQuotePricing>(
    'HANA', createDefaultHanaContentConfig(), cloneHanaContentConfig, base => base);
  const school = new PhCompareSchool<HanaPageStudent>({
    id: 'hana',
    tag: 'HANA',
    name: '菲律宾克拉克 HANA Academy 语言学校',
    city: '克拉克',
    location: '克拉克',
    pagePath: '/philippines-study/clark/hana-academy',
    pricing,
    createStudent: () => new HanaPageStudent(pricing),
    createQuote: () => new HanaQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
      // Like the page's plan comparison: standard prices, not the 付4周读8周 offer (it fixes its own room and course).
      student.bigPromoChosen = false;
    },
    goals: {
      general: { ids: ['light-esl', 'general-esl'] },
      // Native ESL / Native Only put the most one-to-one classes with a native teacher.
      speaking: { ids: ['native-esl', 'native-only', 'general-esl'] },
      ielts: { ids: ['ielts'] },
      // No guarantee course; IELTS is the nearest.
      'ielts-guarantee': { ids: ['ielts'], closest: true },
      toeic: { ids: ['toeic'] },
      // No business course; General ESL is the nearest.
      business: { ids: ['general-esl'], closest: true },
    },
  });
  return { school, pricingSchoolName: '菲律宾克拉克HANA Academy', applyPublished };
}

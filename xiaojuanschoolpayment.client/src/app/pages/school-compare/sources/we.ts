// WE Academy (Clark) as a cross-school comparison entry: the same pricing object the WE page builds (content document
// only; the page ignores database prices) priced by the page's own WePageStudent.
// Keep this file free of Angular, DOM and storage access.
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneWeContentConfig, createDefaultWeContentConfig } from '../../philippines/we-school/we-content-config';
import { WePageStudent, WeQuote, type WeQuotePricing } from '../../philippines/we-school/we-page-quote';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

export function createWeCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & WeQuotePricing>(
    'WE', createDefaultWeContentConfig(), cloneWeContentConfig, base => base);
  const school = new PhCompareSchool<WePageStudent>({
    id: 'we',
    tag: 'WE',
    name: '菲律宾克拉克 WE Academy 语言学校',
    city: '克拉克',
    location: '克拉克（安吉利斯市）',
    pagePath: '/philippines-study/clark/clark-we-academy',
    pricing,
    createStudent: () => new WePageStudent(pricing),
    createQuote: () => new WeQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
      // WE's quote has no pickup choice; pickup is a reference line outside the local-fee total.
    },
    goals: {
      general: { ids: ['esl-4', 'esl-5', 'esl-6', 'native-mix-light'] },
      // No pure speaking course; the one-to-one-heavy ESL 6 and the native-teacher mixes are the nearest.
      speaking: { ids: ['esl-6', 'native-mix-intensive', 'native-mix-general'], closest: true },
      ielts: { ids: ['ielts'] },
      // No guarantee course; the IELTS course is the nearest.
      'ielts-guarantee': { ids: ['ielts'], closest: true },
      toeic: { ids: ['toeic'] },
      business: { ids: ['business'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾克拉克WE Academy语言学校', applyPublished };
}

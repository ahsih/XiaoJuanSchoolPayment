// A&J ECO Campus in the cross-school comparison: the same pricing object and student class as its page
// (content document only; the page ignores database prices). Keep this file free of Angular, DOM and storage access.
import { AnjPageStudent, AnjQuote, type AnjQuotePricing } from '../../philippines/anj-school/anj-page-quote';
import { cloneAnjContentConfig, createDefaultAnjContentConfig } from '../../philippines/anj-school/anj-content-config';
import { ANJ_PAGE_PROFILE } from '../../philippines/anj-school/anj-page-profile';
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

const enabledInOrder = <T extends { enabled: boolean; sortOrder: number }>(items: T[]): T[] =>
  items.filter(item => item.enabled).sort((a, b) => a.sortOrder - b.sortOrder);

export function createAnjCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & AnjQuotePricing>(
    'ANJ', createDefaultAnjContentConfig(), cloneAnjContentConfig,
    (base, content: () => CiaContentConfig) => Object.defineProperties(base, {
      // The page's own A&J rows (allowed weeks, whole-room occupancy), from the content document in use.
      anjCourses: { get: () => enabledInOrder(content().courses), enumerable: true },
      anjRooms: { get: () => enabledInOrder(content().rooms), enumerable: true },
    }) as CiaQuotePricing & AnjQuotePricing);
  const school = new PhCompareSchool<AnjPageStudent>({
    id: 'anj',
    tag: 'A&J',
    name: '菲律宾碧瑶 A&J e-Edu Academy ECO 校区',
    city: '碧瑶',
    location: '碧瑶松林校园',
    pagePath: '/philippines-study/baguio/anj-e-edu-english-academy',
    pricing,
    createStudent: () => new AnjPageStudent(pricing),
    createQuote: () => new AnjQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
      // The comparison's local fees leave pickup out at every school.
      student.pickup = false;
    },
    goals: {
      general: { ids: ['eco-relax-plus', 'eco-relax-lite', 'eco-sparta'] },
      speaking: { ids: ['eco-hub', 'eco-sparta'] },
      ielts: { ids: ['test-ielts'] },
      'ielts-guarantee': { ids: ['ielts-guarantee'] },
      toeic: { ids: ['test-course', 'toeic-guarantee'] },
      business: { ids: ['eco-hub'] },
    },
  });
  return { school, pricingSchoolName: ANJ_PAGE_PROFILE.pricingSchoolName, applyPublished };
}

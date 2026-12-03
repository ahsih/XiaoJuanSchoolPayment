// MONOL Sparta in the cross-school comparison: the same pricing object and student class as its page, including the
// database's 4-week prices the page still lays over its defaults before a published revision.
// Keep this file free of Angular, DOM and storage access.
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneMonolSpartaContentConfig, createDefaultMonolSpartaContentConfig } from '../../philippines/monol-sparta-school/monol-sparta-content-config';
import { applyMonolSpartaDatabasePrices, MONOL_SPARTA_SCHOOL_NAMES } from '../../philippines/monol-sparta-school/monol-sparta-database-prices';
import { MonolSpartaPageStudent, MonolSpartaQuote, type MonolSpartaQuotePricing } from '../../philippines/monol-sparta-school/monol-sparta-page-quote';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

export function createMonolSpartaCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & MonolSpartaQuotePricing>(
    'MONOL-SPARTA', createDefaultMonolSpartaContentConfig(), cloneMonolSpartaContentConfig, base => base);
  const school = new PhCompareSchool<MonolSpartaPageStudent>({
    id: 'monol-sparta',
    tag: 'MONOL斯巴达',
    name: '菲律宾碧瑶 MONOL 斯巴达校区',
    city: '碧瑶',
    location: '碧瑶',
    pagePath: '/philippines-study/baguio/monol-sparta-campus',
    pricing,
    createStudent: () => new MonolSpartaPageStudent(pricing),
    createQuote: () => new MonolSpartaQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
      // The comparison's local fees leave pickup out at every school.
      student.pickup = 'none';
    },
    goals: {
      general: { ids: ['booster-esl'] },
      // MONOL Sparta has only two courses: Booster ESL (the most one-to-one classes) and Master IELTS.
      speaking: { ids: ['booster-esl'], closest: true },
      ielts: { ids: ['master-ielts'] },
      'ielts-guarantee': { ids: ['master-ielts'], closest: true },
      toeic: { ids: ['booster-esl'], closest: true },
      business: { ids: ['booster-esl'], closest: true },
    },
  });
  return {
    school,
    pricingSchoolName: MONOL_SPARTA_SCHOOL_NAMES[0],
    applyPublished,
    // The page still lays the database's 4-week prices over the defaults before its published revision.
    applyDatabasePrices: (lessons, rooms, fees) => applyMonolSpartaDatabasePrices(pricing, lessons, rooms, fees),
  };
}

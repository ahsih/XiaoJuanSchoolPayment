// SMEAG Capital in the cross-school comparison: the same pricing object and student class as its page.
// Keep this file free of Angular, DOM and storage access.
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneSmeagContentConfig, createDefaultSmeagContentConfig } from '../../philippines/smeag-capital-school/smeag-content-config';
import { applySmeagDatabasePrices, SMEAG_SCHOOL_NAMES } from '../../philippines/smeag-capital-school/smeag-database-prices';
import { SmeagPageStudent, SmeagQuote, type SmeagQuotePricing } from '../../philippines/smeag-capital-school/smeag-page-quote';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { contentPricingFor } from './sparta-smeag-lamer-pricing';

export function createSmeagCapitalCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = contentPricingFor<CiaQuotePricing & SmeagQuotePricing>(
    'SMEAG', createDefaultSmeagContentConfig(), cloneSmeagContentConfig, base => base);
  const school = new PhCompareSchool<SmeagPageStudent>({
    id: 'smeag-capital',
    tag: 'SMEAG Capital',
    name: '菲律宾宿务 SMEAG Capital 语言学校',
    city: '宿务',
    location: '宿务市区 Guadalupe',
    pagePath: '/philippines-study/cebu/smeag-capital',
    pricing,
    createStudent: () => new SmeagPageStudent(pricing),
    createQuote: () => new SmeagQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
      student.selectedRegistrationDate = conditions.registrationDate;
    },
    goals: {
      general: { ids: ['esl-regular-ket-pet-fce', 'esl-2', 'esl-cae'] },
      speaking: { ids: ['speaking-master-ket-pet-fce', 'speaking-master-cae'] },
      ielts: { ids: ['ielts-regular', 'ielts-pre'] },
      // The priced course list has no guarantee course; IELTS Regular is the school's exam course.
      'ielts-guarantee': { ids: ['ielts-regular'], closest: true },
      toeic: { ids: ['toeic-regular', 'toeic-pre'] },
      business: { ids: ['business'] },
    },
  });
  return {
    school,
    pricingSchoolName: SMEAG_SCHOOL_NAMES[0],
    applyPublished,
    // The page still lays the database's 4-week prices over the defaults before its published revision.
    applyDatabasePrices: (lessons, rooms, fees) => applySmeagDatabasePrices(pricing, lessons, rooms, fees),
  };
}

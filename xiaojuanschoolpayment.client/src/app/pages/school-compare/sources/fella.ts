// The two English Fella campuses as comparison sources. Both campuses share one school record and one
// content document; each page keeps its own campus's courses and rooms (fellaCampusContent) and prices
// a student through FellaPageStudent. Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { fellaCampusContent } from '../../philippines/fella-school/fella-content-config';
import { FELLA_SCHOOL_NAME, fellaCampusDefaults } from '../../philippines/fella-school/fella-page-profile';
import { FellaPageStudent, FellaQuote, type FellaQuotePricing } from '../../philippines/fella-school/fella-page-quote';
import type { FellaCampus } from '../../philippines/fella-school/fella-pricing';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import { PhCompareSchool, type PhCompareSchoolOptions } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

function createFellaSource(
  campus: FellaCampus,
  identity: { id: string; tag: string; name: string; location: string; pagePath: string },
  goals: PhCompareSchoolOptions<FellaPageStudent>['goals'],
): CompareSchoolSource {
  const pricing: CiaQuotePricing & FellaQuotePricing = createCiaQuotePricing(fellaCampusDefaults(campus));
  const school = new PhCompareSchool<FellaPageStudent>({
    ...identity,
    city: '宿务',
    pricing,
    createStudent: () => new FellaPageStudent(pricing, campus),
    createQuote: () => new FellaQuote(pricing, campus),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals,
  });
  return {
    school,
    pricingSchoolName: FELLA_SCHOOL_NAME,
    applyPublished: value => {
      const document = value as CiaContentConfig | null;
      if (document?.schemaVersion !== 1 || document.schoolCode !== 'FELLA') return;
      applyCiaQuoteContent(pricing, syncSingleCoursePrices(fellaCampusContent(document, campus)));
    },
  };
}

export function createFellaFirstCompareSource(): CompareSchoolSource {
  return createFellaSource('campus1', {
    id: 'fella-first',
    tag: 'Fella 1校区',
    name: '菲律宾宿务 English Fella 第一校区',
    location: '宿务市区 Talamban',
    pagePath: '/philippines-study/cebu/english-fella-first-campus',
  }, {
    general: { ids: ['pic-4', 'pic-5'] },
    speaking: { ids: ['pic-6'] },
    ielts: { ids: ['pift-e', 'pift', 'pirc'] },
    'ielts-guarantee': { ids: ['pigi'] },
    toeic: { ids: ['toeic-esl', 'toeic-practice', 'toeic-guarantee'] },
    // The first campus has no business course (EBC is only at the second campus); PIC-6 is the nearest.
    business: { ids: ['pic-6'], closest: true },
  });
}

export function createFellaSecondCompareSource(): CompareSchoolSource {
  return createFellaSource('campus2', {
    id: 'fella-second',
    tag: 'Fella 2校区',
    name: '菲律宾宿务 English Fella 第二校区',
    location: '宿务市区 Talamban',
    pagePath: '/philippines-study/cebu/english-fella-second-campus',
  }, {
    general: { ids: ['pic-4', 'pic-5'] },
    speaking: { ids: ['pic-6'] },
    ielts: { ids: ['pift-e', 'pift', 'pirc'] },
    // The second campus has no IELTS guarantee class (PIGI is first campus only); the sprint course is nearest.
    'ielts-guarantee': { ids: ['pirc'], closest: true },
    toeic: { ids: ['toeic-esl', 'toeic-practice'] },
    business: { ids: ['ebc'] },
  });
}

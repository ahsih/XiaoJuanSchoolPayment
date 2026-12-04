// The two CampusTop (QQ English) campuses in the cross-school comparison. Both campuses share one school record and one
// content document; each campus prices its own courses and rooms through the page's own student class (QqPageStudent).
// Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import { QqPageStudent, QqQuote, type QqQuotePricing } from '../../philippines/qq-school/qq-page-quote';
import { qqCampusContent } from '../../philippines/qq-school/qq-content-config';
import { QQ_SCHOOL_NAME, qqCampusDefaults } from '../../philippines/qq-school/qq-page-profile';
import type { QqCampus } from '../../philippines/qq-school/qq-pricing';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

const isQqContent = (value: unknown): value is CiaContentConfig => {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && (content.schoolCode as string) === 'QQ';
};

function createQqCampusSource(campus: QqCampus, info: { id: string; tag: string; name: string; location: string; pagePath: string }): CompareSchoolSource {
  // Same mapping as the page: the campus part of the document, then applyCiaQuoteContent.
  const applied = syncSingleCoursePrices(qqCampusDefaults(campus));
  const pricing = createCiaQuotePricing(applied) as CiaQuotePricing & QqQuotePricing;
  applyCiaQuoteContent(pricing, applied);
  const school = new PhCompareSchool<QqPageStudent>({
    ...info,
    city: '宿务',
    pricing,
    createStudent: () => new QqPageStudent(pricing, campus),
    createQuote: () => new QqQuote(pricing, campus),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
      // The comparison's local fees leave pickup out at every school.
      student.pickup = false;
    },
    goals: {
      general: { ids: ['one4-group2', 'one4', 'one6-group2', 'one6'] },
      // QQ English sells only "classes per day" packages; the all-one-to-one 8-class package is the most speaking practice.
      speaking: { ids: ['one8', 'one6'], closest: true },
      // No exam courses: the largest one-to-one package with group classes is the nearest for exam study.
      ielts: { ids: ['one6-group2', 'one8'], closest: true },
      'ielts-guarantee': { ids: ['one6-group2', 'one8'], closest: true },
      toeic: { ids: ['one6-group2', 'one8'], closest: true },
      business: { ids: ['one6', 'one8'], closest: true },
    },
  });
  return {
    school,
    pricingSchoolName: QQ_SCHOOL_NAME,
    applyPublished: value => {
      if (!isQqContent(value)) return;
      applyCiaQuoteContent(pricing, syncSingleCoursePrices(qqCampusContent(value, campus)));
    },
  };
}

export function createQqItParkCompareSource(): CompareSchoolSource {
  return createQqCampusSource('itp', {
    id: 'qq-it-park', tag: 'CampusTop IT Park', name: '菲律宾宿务 CampusTop IT Park校区',
    location: '宿务市区 IT Park', pagePath: '/philippines-study/cebu/qqenglish-it-park-campus',
  });
}

export function createQqBeachFrontCompareSource(): CompareSchoolSource {
  return createQqCampusSource('bfc', {
    id: 'qq-beachfront', tag: 'CampusTop Beach Front', name: '菲律宾宿务 CampusTop Beach Front校区',
    location: '麦克坦岛 Mactan Newtown', pagePath: '/philippines-study/cebu/qqenglish-beachfront-campus',
  });
}

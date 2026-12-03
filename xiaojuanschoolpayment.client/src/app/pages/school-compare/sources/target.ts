// TARGET as a cross-school comparison entry: the same pricing object its page builds (prices only from the content
// document after syncSingleCoursePrices, as the page applies a published revision), priced one student at a
// time through the school's own student class. Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import {
  cloneTargetContentConfig,
  createDefaultTargetContentConfig,
  TARGET_IELTS_GUARANTEE_ID,
  TARGET_SCHOOL_CODE,
} from '../../philippines/target-school/target-content-config';
import { TargetPageStudent, TargetQuote, type TargetQuotePricing } from '../../philippines/target-school/target-page-quote';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

const isContent = (value: unknown): value is CiaContentConfig => {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === TARGET_SCHOOL_CODE
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions) && !!content.quoteImageSettings;
};

export function createTargetCompareSource(): CompareSchoolSource {
  const applied = syncSingleCoursePrices(cloneTargetContentConfig(createDefaultTargetContentConfig()));
  const pricing = createCiaQuotePricing(applied) as CiaQuotePricing & TargetQuotePricing;
  applyCiaQuoteContent(pricing, applied);
  const school = new PhCompareSchool<TargetPageStudent>({
    id: 'target',
    tag: 'TARGET',
    name: '菲律宾宿务 TARGET Global English Academy',
    city: '宿务',
    location: '宿务市区 Talamban',
    pagePath: '/philippines-study/cebu/target-global-english-academy',
    pricing,
    createStudent: () => new TargetPageStudent(pricing),
    createQuote: () => new TargetQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['target4', 'target5', 'target6', 'lite4'] },
      // No speaking-only course; Ultimate 8 has the most one-to-one classes (8 a day).
      speaking: { ids: ['ultimate8', 'target6'], closest: true },
      ielts: { ids: ['ielts-regular'] },
      'ielts-guarantee': { ids: [TARGET_IELTS_GUARANTEE_ID] },
      // No TOEIC or business course; TARGET 5 (the school's standard course) is the nearest.
      toeic: { ids: ['target5'], closest: true },
      business: { ids: ['target5'], closest: true },
    },
  });
  return {
    school,
    pricingSchoolName: 'TARGET',
    applyPublished: value => {
      if (isContent(value)) applyCiaQuoteContent(pricing, syncSingleCoursePrices(cloneTargetContentConfig(value)));
    },
  };
}

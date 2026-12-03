// ELSA as a cross-school comparison entry: the same pricing object its page builds (prices only from the content
// document after syncSingleCoursePrices, as the page applies a published revision), priced one student at a
// time through the school's own student class. Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneElsaContentConfig, createDefaultElsaContentConfig, ELSA_SCHOOL_CODE } from '../../philippines/elsa-school/elsa-content-config';
import { ElsaPageStudent, ElsaQuote, type ElsaQuotePricing } from '../../philippines/elsa-school/elsa-page-quote';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

const isContent = (value: unknown): value is CiaContentConfig => {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === ELSA_SCHOOL_CODE
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions) && !!content.quoteImageSettings;
};

export function createElsaCompareSource(): CompareSchoolSource {
  const applied = syncSingleCoursePrices(cloneElsaContentConfig(createDefaultElsaContentConfig()));
  const pricing = createCiaQuotePricing(applied) as CiaQuotePricing & ElsaQuotePricing;
  applyCiaQuoteContent(pricing, applied);
  const school = new PhCompareSchool<ElsaPageStudent>({
    id: 'elsa',
    tag: 'ELSA',
    name: '菲律宾宿务 ELSA 国际语言学校',
    city: '宿务',
    location: '宿务北部',
    pagePath: '/philippines-study/cebu/elsa-international-language-school',
    pricing,
    createStudent: () => new ElsaPageStudent(pricing),
    createQuote: () => new ElsaQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['general', 'basic', 'intensive'] },
      // No speaking-only course; Super Intensive has the most one-to-one classes (6 a day).
      speaking: { ids: ['super-intensive', 'intensive'], closest: true },
      // ELSA sells no IELTS, TOEIC or business course; Intensive ESL is the nearest adult course.
      ielts: { ids: ['intensive'], closest: true },
      'ielts-guarantee': { ids: ['intensive'], closest: true },
      toeic: { ids: ['intensive'], closest: true },
      business: { ids: ['intensive'], closest: true },
    },
  });
  return {
    school,
    pricingSchoolName: '菲律宾宿务ELSA International Language School',
    applyPublished: value => {
      if (isContent(value)) applyCiaQuoteContent(pricing, syncSingleCoursePrices(cloneElsaContentConfig(value)));
    },
  };
}

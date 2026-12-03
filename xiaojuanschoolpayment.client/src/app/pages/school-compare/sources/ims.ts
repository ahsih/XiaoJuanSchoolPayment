// IMS as a cross-school comparison entry: the same pricing object its page builds (prices only from the content
// document after syncSingleCoursePrices, as the page applies a published revision), priced one student at a
// time through the school's own student class. Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneImsContentConfig, createDefaultImsContentConfig } from '../../philippines/ims-school/ims-content-config';
import { ImsPageStudent, ImsQuote, type ImsQuotePricing } from '../../philippines/ims-school/ims-page-quote';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

const isContent = (value: unknown): value is CiaContentConfig => {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === 'IMS'
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions) && !!content.quoteImageSettings;
};

export function createImsCompareSource(): CompareSchoolSource {
  const applied = syncSingleCoursePrices(cloneImsContentConfig(createDefaultImsContentConfig()));
  const pricing = createCiaQuotePricing(applied) as CiaQuotePricing & ImsQuotePricing;
  applyCiaQuoteContent(pricing, applied);
  const school = new PhCompareSchool<ImsPageStudent>({
    id: 'ims',
    tag: 'IMS',
    name: '菲律宾宿务 IMS Academy 语言学校',
    city: '宿务',
    location: '宿务市区 Banilad',
    pagePath: '/philippines-study/cebu/ims-academy',
    pricing,
    createStudent: () => new ImsPageStudent(pricing),
    createQuote: () => new ImsQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['essential-esl-4', 'essential-esl-5', 'essential-esl-6', 'intensive-esl', 'premium-esl'] },
      speaking: { ids: ['power-speaking'] },
      ielts: { ids: ['ielts', 'pre-ielts'] },
      'ielts-guarantee': { ids: ['ielts-guarantee'] },
      toeic: { ids: ['toeic', 'pre-toeic', 'toeic-speaking'] },
      business: { ids: ['business-english'] },
    },
  });
  return {
    school,
    pricingSchoolName: '菲律宾宿务IMS Academy',
    applyPublished: value => {
      if (isContent(value)) applyCiaQuoteContent(pricing, syncSingleCoursePrices(cloneImsContentConfig(value)));
    },
  };
}

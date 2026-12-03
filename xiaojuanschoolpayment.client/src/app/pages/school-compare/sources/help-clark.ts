// HELP Clark as a cross-school comparison entry: the same pricing object the HELP page builds (content document only;
// the page's applyPricingData is empty) priced by the page's own HelpPageStudent.
// Keep this file free of Angular, DOM and storage access.
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneHelpContentConfig, createDefaultHelpContentConfig, HELP_SCHOOL_CODE } from '../../philippines/help-school/help-content-config';
import { HelpPageStudent, HelpQuote, type HelpQuotePricing } from '../../philippines/help-school/help-page-quote';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

export function createHelpClarkCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & HelpQuotePricing>(
    HELP_SCHOOL_CODE, createDefaultHelpContentConfig(), cloneHelpContentConfig, base => base);
  const school = new PhCompareSchool<HelpPageStudent>({
    id: 'help-clark',
    tag: 'HELP Clark',
    name: '菲律宾克拉克 HELP English 克拉克校区',
    city: '克拉克',
    location: '克拉克自由港区',
    pagePath: '/philippines-study/clark/help-english-clark',
    pricing,
    createStudent: () => new HelpPageStudent(pricing),
    createQuote: () => new HelpQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['esl', 'esl-intensive'] },
      speaking: { ids: ['esl-intensive', 'esl'] },
      ielts: { ids: ['ielts-basic', 'ielts-advanced'] },
      // No guarantee course; the IELTS courses are the nearest.
      'ielts-guarantee': { ids: ['ielts-basic', 'ielts-advanced'], closest: true },
      toeic: { ids: ['toeic-basic', 'toeic-advanced'] },
      business: { ids: ['business'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾克拉克HELP English语言学校', applyPublished };
}

// CIP (Clark) as a cross-school comparison entry: the same pricing object the CIP page builds (content document only;
// the page ignores database prices) priced by the page's own CipPageStudent.
// Keep this file free of Angular, DOM and storage access.
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneCipContentConfig, createDefaultCipContentConfig } from '../../philippines/cip-school/cip-content-config';
import { CipPageStudent, CipQuote, type CipQuotePricing } from '../../philippines/cip-school/cip-page-quote';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

export function createCipCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & CipQuotePricing>(
    'CIP', createDefaultCipContentConfig(), cloneCipContentConfig, base => base);
  const school = new PhCompareSchool<CipPageStudent>({
    id: 'cip',
    tag: 'CIP',
    name: '菲律宾克拉克 CIP 语言学校',
    city: '克拉克',
    location: '克拉克（安吉利斯市）',
    pagePath: '/philippines-study/clark/cip-english-kepos',
    pricing,
    createStudent: () => new CipPageStudent(pricing),
    createQuote: () => new CipQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
      // CIP's quote has no pickup choice; pickup is a reference line outside the local-fee total.
    },
    goals: {
      general: { ids: ['regular-esl', 'power-esl', 'native-esl', 'intensive-esl', 'light-esl'] },
      speaking: { ids: ['speaking-master', 'native-master', 'power-esl', 'speak-up'] },
      ielts: { ids: ['ielts-basic', 'ielts-intensive', 'ielts-native'] },
      'ielts-guarantee': { ids: ['ielts-guarantee'] },
      toeic: { ids: ['toeic-regular'] },
      business: { ids: ['advanced-business'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾克拉克 CIP语言学校', applyPublished };
}

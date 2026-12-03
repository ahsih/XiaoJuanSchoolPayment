// B'Cebu as a cross-school comparison entry: the same pricing object the B'Cebu page builds from its content
// document (the page's database 4-week prices are overwritten by the published document, so they are not read here)
// priced by the page's own BCebuPageStudent.
// Keep this file free of Angular, DOM and storage access.
import { cloneBCebuContentConfig, createDefaultBCebuContentConfig } from '../../philippines/bcebu-school/bcebu-content-config';
import { BCebuPageStudent, BCebuQuote, type BCebuQuotePricing } from '../../philippines/bcebu-school/bcebu-page-quote';
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

export function createBCebuCompareSource(): CompareSchoolSource {
  const defaults = createDefaultBCebuContentConfig().quoteSettings;
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & BCebuQuotePricing>(
    'BCEBU', createDefaultBCebuContentConfig(), cloneBCebuContentConfig,
    base => Object.assign(base, {
      minorFeeHighSchoolPerWeek: defaults.minorManagementFeeAge15To17PerWeek ?? 50,
      minorFeeJuniorPerWeek: defaults.minorManagementFeeUnder15PerWeek ?? 100,
    }) as CiaQuotePricing & BCebuQuotePricing,
    // The page's afterContentApplied: unaccompanied-minor fees from the document's quote settings.
    (target, content) => {
      const settings = content.quoteSettings;
      target.minorFeeHighSchoolPerWeek = settings.minorManagementFeeAge15To17PerWeek ?? target.minorFeeHighSchoolPerWeek;
      target.minorFeeJuniorPerWeek = settings.minorManagementFeeUnder15PerWeek ?? target.minorFeeJuniorPerWeek;
    });
  const school = new PhCompareSchool<BCebuPageStudent>({
    id: 'bcebu',
    tag: "B'Cebu",
    name: "菲律宾宿务 B'Cebu 语言学校",
    city: '宿务',
    location: '宿务麦克坦岛',
    pagePath: '/philippines-study/cebu/bcebu',
    pricing,
    createStudent: () => new BCebuPageStudent(pricing),
    createQuote: () => new BCebuQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['speed-esl', 'intensive-esl', 'b-sparta', 'lite-esl4'] },
      // No speaking-only course; Intensive ESL and B'Sparta carry the most one-to-one classes.
      speaking: { ids: ['intensive-esl', 'b-sparta'], closest: true },
      ielts: { ids: ['ielts', 'ielts-sparta'] },
      'ielts-guarantee': { ids: ['ielts-guarantee'] },
      // No TOEIC course; IELTS is the school's exam course.
      toeic: { ids: ['ielts'], closest: true },
      business: { ids: ['business-english'] },
    },
  });
  return { school, pricingSchoolName: "菲律宾宿务B'Cebu语言学校", applyPublished };
}

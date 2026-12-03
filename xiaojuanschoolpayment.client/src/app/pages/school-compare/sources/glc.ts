// GLC (Global Language Cebu) as a cross-school comparison entry: the same pricing object the GLC page builds
// (content document only; the page ignores database prices) priced by the page's own GlcPageStudent.
// Keep this file free of Angular, DOM and storage access.
import { cloneGlcContentConfig, createDefaultGlcContentConfig, glcCourseFacts } from '../../philippines/glc-school/glc-content-config';
import { GlcPageStudent, GlcQuote, type GlcQuotePricing } from '../../philippines/glc-school/glc-page-quote';
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

export function createGlcCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & GlcQuotePricing>(
    'GLC', createDefaultGlcContentConfig(), cloneGlcContentConfig, base => base,
    // Like the page's own plan comparison: one student's plans, so the whole-family packages are left out.
    target => { target.courseFees = target.courseFees.filter(course => glcCourseFacts(course.id).kind !== 'family'); });
  const school = new PhCompareSchool<GlcPageStudent>({
    id: 'glc',
    tag: 'GLC',
    name: '菲律宾宿务 GLC 语言学校',
    city: '宿务',
    location: '宿务市区',
    pagePath: '/philippines-study/cebu/global-language-cebu',
    pricing,
    createStudent: () => new GlcPageStudent(pricing),
    createQuote: () => new GlcQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
      // The comparison's local fees leave pickup out at every school.
      student.pickupOption = 'none';
    },
    goals: {
      // GLC's courses are all speaking-based; Power Speaking is the standard one (the page's default).
      general: { ids: ['power-speaking', 'light-power-speaking', 'intensive-power-speaking', 'ultra-sparta-esl'] },
      speaking: { ids: ['power-speaking', 'intensive-power-speaking', 'light-power-speaking', 'ultra7-power-speaking'] },
      ielts: { ids: ['general-ielts', 'intensive-ielts'] },
      // No guarantee course; General IELTS is the nearest.
      'ielts-guarantee': { ids: ['general-ielts', 'intensive-ielts'], closest: true },
      toeic: { ids: ['general-toeic', 'intensive-toeic'] },
      business: { ids: ['business-course', 'ultra7-business'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾宿务Global Language Cebu', applyPublished };
}

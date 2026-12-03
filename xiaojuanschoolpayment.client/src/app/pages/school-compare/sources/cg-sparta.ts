// CG Sparta in the cross-school comparison: the same pricing object and student class as its page.
// Keep this file free of Angular, DOM and storage access.
import { CgPageStudent, type CgQuotePricing } from '../../philippines/cg-page-quote';
import { CgSpartaQuote } from '../../philippines/cg-sparta-school/cg-sparta-page-quote';
import { cloneCgSpartaContentConfig, createDefaultCgSpartaContentConfig } from '../../philippines/cg-sparta-school/cg-sparta-content-config';
import { CG_SPARTA_RULES } from '../../philippines/cg-sparta-school/cg-sparta-page-quote';
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { contentPricingFor } from './sparta-smeag-lamer-pricing';

export function createCgSpartaCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = contentPricingFor<CiaQuotePricing & CgQuotePricing>(
    'CG-SPARTA', createDefaultCgSpartaContentConfig(), cloneCgSpartaContentConfig, base => base);
  const school = new PhCompareSchool<CgPageStudent>({
    id: 'cg-sparta',
    tag: 'CG Sparta',
    name: '菲律宾宿务 CG Academy Sparta 校区',
    city: '宿务',
    location: '宿务塔里赛市',
    pagePath: '/philippines-study/cebu/cg-academy-sparta-campus',
    pricing,
    createStudent: () => new CgPageStudent(pricing, CG_SPARTA_RULES),
    createQuote: () => new CgSpartaQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['sparta', 'premier-sparta'] },
      // No speaking-only course; Premier Sparta has the most one-to-one classes (5 a day; Booster is only 1-2 weeks).
      speaking: { ids: ['premier-sparta'], closest: true },
      ielts: { ids: ['ielts-basic', 'ielts-intensive'] },
      'ielts-guarantee': { ids: ['ielts-guarantee'] },
      toeic: { ids: ['toeic-sparta', 'toeic-premier'] },
      business: { ids: ['business-english'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾宿务CG Academy（Sparta Campus）', applyPublished };
}

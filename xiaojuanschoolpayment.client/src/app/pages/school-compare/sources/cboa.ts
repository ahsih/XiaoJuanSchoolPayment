// Cebu Blue Ocean Academy (蓝海CBOA) as a cross-school comparison entry: the same pricing object the CBOA page
// builds (its dated content document, priced by registration date) priced by the page's own CboaPageStudent.
// Keep this file free of Angular, DOM and storage access.
import { cloneBlueOceanContentConfig, createDefaultBlueOceanContentConfig } from '../../philippines/cebu-blue-ocean-school/cboa-content-config';
import { CboaPageStudent, CboaQuote, type CboaQuotePricing } from '../../philippines/cebu-blue-ocean-school/cboa-page-quote';
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

export function createCboaCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & CboaQuotePricing>(
    'BLUE-OCEAN', createDefaultBlueOceanContentConfig(), cloneBlueOceanContentConfig,
    (base, content) => Object.defineProperty(base, 'cboaContent', { get: content, enumerable: true }) as CiaQuotePricing & CboaQuotePricing);
  const school = new PhCompareSchool<CboaPageStudent>({
    id: 'cboa',
    tag: '蓝海CBOA',
    name: '菲律宾宿务蓝海语言学校 CBOA',
    city: '宿务',
    location: '宿务麦克坦岛',
    pagePath: '/philippines-study/cebu/cebu-blue-ocean-academy',
    pricing,
    createStudent: () => new CboaPageStudent(pricing),
    createQuote: () => new CboaQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
    },
    goals: {
      // Survival ESL (max 4 weeks), Senior and the family courses are left out of the general list.
      general: { ids: ['light-esl', 'intensive-esl', 'power-esl-5', 'power-esl-7'] },
      speaking: { ids: ['intensive-esl', 'power-esl-7', 'power-esl-5'] },
      ielts: { ids: ['ielts'] },
      // No guarantee course; IELTS is the nearest.
      'ielts-guarantee': { ids: ['ielts'], closest: true },
      toeic: { ids: ['toeic'] },
      business: { ids: ['business', 'ebe'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾宿务Cebu Blue Ocean Academy', applyPublished };
}

// Genius English Academy as a cross-school comparison entry: the same pricing object the Genius page builds
// (content document only) priced by the page's own GeniusPageStudent, set up like the page's plan comparison
// (one regular-course student, no family program).
// Keep this file free of Angular, DOM and storage access.
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { cloneGeniusContentConfig, createDefaultGeniusContentConfig, GENIUS_FAMILY_IDS } from '../../philippines/genius-school/genius-content-config';
import { GeniusPageStudent, GeniusQuote, type GeniusQuotePricing } from '../../philippines/genius-school/genius-page-quote';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

export function createGeniusCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & GeniusQuotePricing>(
    'GENIUS', createDefaultGeniusContentConfig(), cloneGeniusContentConfig, base => base,
    // The family program is priced per family and is not compared (the page's plan comparison leaves it out too).
    target => { target.courseFees = target.courseFees.filter(course => !GENIUS_FAMILY_IDS.includes(course.id)); });
  const school = new PhCompareSchool<GeniusPageStudent>({
    id: 'genius',
    tag: 'GENIUS',
    name: '菲律宾宿务 Genius English Academy 语言学校',
    city: '宿务',
    location: '宿务麦克坦岛',
    pagePath: '/philippines-study/cebu/genius-english-academy',
    pricing,
    createStudent: () => new GeniusPageStudent(pricing, () => 1, false),
    createQuote: () => new GeniusQuote(pricing),
    // Dollar-priced local fees (materials, maintenance, laundry, water) are converted to pesos with live rates.
    ratesInPricing: true,
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      // One course family 一般英语／强化口语 (A–D); the student picks general or speaking at registration.
      general: { ids: ['ge-a', 'ge-b', 'ge-c', 'ge-d'] },
      speaking: { ids: ['ge-a', 'ge-b', 'ge-c', 'ge-d'] },
      ielts: { ids: ['exam-a', 'exam-b'] },
      // No guarantee course; the exam course (商务／托业／托福／雅思) is the nearest.
      'ielts-guarantee': { ids: ['exam-a', 'exam-b'], closest: true },
      toeic: { ids: ['exam-a', 'exam-b'] },
      business: { ids: ['exam-a', 'exam-b'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾宿务Genius English Academy语言学校', applyPublished };
}

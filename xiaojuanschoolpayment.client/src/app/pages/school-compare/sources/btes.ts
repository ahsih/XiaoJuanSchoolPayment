// BTES English Academy as a cross-school comparison entry: the same pricing object the BTES page builds (content
// document only, ended packages left out) priced by the page's own BtesPageStudent.
// Keep this file free of Angular, DOM and storage access.
import { btesQuoteExtension, cloneBtesContentConfig, createDefaultBtesContentConfig } from '../../philippines/btes-school/btes-content-config';
import { btesCourseOffered } from '../../philippines/btes-school/btes-page-profile';
import { BtesPageStudent, BtesQuote, type BtesQuotePricing } from '../../philippines/btes-school/btes-page-quote';
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

export function createBtesCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & BtesQuotePricing>(
    'BTES', createDefaultBtesContentConfig(), cloneBtesContentConfig,
    (base, content) => {
      // BTES-only settings of the applied document, read through the same function the page uses.
      let source: CiaContentConfig = content();
      let extension = btesQuoteExtension(source);
      return Object.defineProperty(base, 'btes', {
        get: () => {
          if (source !== content()) { source = content(); extension = btesQuoteExtension(source); }
          return extension;
        },
        enumerable: true,
      }) as CiaQuotePricing & BtesQuotePricing;
    },
    // Ended packages leave the course list and the quote, as on the page.
    target => { target.courseFees = target.courseFees.filter(course => btesCourseOffered(course.id)); });
  const school = new PhCompareSchool<BtesPageStudent>({
    id: 'btes',
    tag: 'BTES',
    name: '菲律宾宿务 BTES English Academy',
    city: '宿务',
    location: '宿务市区',
    pagePath: '/philippines-study/cebu/btes-english-academy',
    pricing,
    createStudent: () => new BtesPageStudent(pricing),
    createQuote: () => new BtesQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['speak-up', 'chill', 'speak-more', 'talkative'] },
      // No speaking-only course; Talkative is all one-to-one and Speak More has the most one-to-one after it.
      speaking: { ids: ['talkative', 'speak-more'], closest: true },
      ielts: { ids: ['ielts', 'pre-ielts'] },
      // No guarantee course; the IELTS regular class is the nearest.
      'ielts-guarantee': { ids: ['ielts'], closest: true },
      toeic: { ids: ['toeic', 'pre-toeic'] },
      business: { ids: ['business'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾宿务BTES English Academy', applyPublished };
}

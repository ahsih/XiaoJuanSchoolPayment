// The two Winning English Academy campuses in the cross-school comparison. Both campuses share one school record and one
// content document; each campus prices its own courses and rooms through the page's own student class (WinningPageStudent).
// Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import { winningCampusContent } from '../../philippines/winning-school/winning-content-config';
import { WINNING_SCHOOL_NAME, winningCampusDefaults } from '../../philippines/winning-school/winning-page-profile';
import { WinningPageStudent, WinningQuote, type WinningQuotePricing } from '../../philippines/winning-school/winning-page-quote';
import type { WinningCampus } from '../../philippines/winning-school/winning-pricing';
import { PhCompareSchool, type PhCompareSchoolOptions } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

const isWinningContent = (value: unknown): value is CiaContentConfig => {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && (content.schoolCode as string) === 'WINNING';
};

function createWinningCampusSource(
  campus: WinningCampus,
  info: { id: string; tag: string; name: string; location: string; pagePath: string },
  goals: PhCompareSchoolOptions<WinningPageStudent>['goals'],
): CompareSchoolSource {
  // Same mapping as the page: the campus part of the document, then applyCiaQuoteContent.
  const applied = syncSingleCoursePrices(winningCampusDefaults(campus));
  const pricing = createCiaQuotePricing(applied) as CiaQuotePricing & WinningQuotePricing;
  applyCiaQuoteContent(pricing, applied);
  const school = new PhCompareSchool<WinningPageStudent>({
    ...info,
    city: '宿务',
    pricing,
    createStudent: () => new WinningPageStudent(pricing, campus),
    createQuote: () => new WinningQuote(pricing, campus),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      // Only the Ayala student has a registration date (its opening offer needs registration within 2026).
      if (student.selectedRegistrationDate !== undefined) student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
    },
    goals,
  });
  return {
    school,
    pricingSchoolName: WINNING_SCHOOL_NAME,
    applyPublished: value => {
      if (!isWinningContent(value)) return;
      applyCiaQuoteContent(pricing, syncSingleCoursePrices(winningCampusContent(value, campus)));
    },
  };
}

export function createWinningAyalaCompareSource(): CompareSchoolSource {
  return createWinningCampusSource('ayala', {
    id: 'winning-ayala', tag: 'Winning Ayala', name: '菲律宾宿务 Winning 新城市Ayala校区',
    location: '宿务市区 Ayala', pagePath: '/philippines-study/cebu/winning-ayala-campus',
  }, {
    general: { ids: ['esl4', 'esl2'] },
    speaking: { ids: ['ps6', 'sf8'] },
    ielts: { ids: ['ielts', 'pre-ielts'] },
    // No guarantee course at Winning; IELTS Intensive is the school's exam course.
    'ielts-guarantee': { ids: ['ielts'], closest: true },
    toeic: { ids: ['toeic', 'pre-toeic'] },
    business: { ids: ['business'] },
  });
}

export function createWinningOceanCompareSource(): CompareSchoolSource {
  return createWinningCampusSource('ocean', {
    id: 'winning-ocean', tag: 'Winning Ocean', name: '菲律宾宿务 Winning Ocean海滨校区',
    location: '麦克坦岛', pagePath: '/philippines-study/cebu/winning-ocean-campus',
  }, {
    general: { ids: ['esl4', 'esl2'] },
    speaking: { ids: ['ps6', 'sf8'] },
    // Ocean offers no IELTS, TOEIC, business or guarantee courses: Cambridge ESL4 is the nearest general course
    // (Travel English for business).
    ielts: { ids: ['esl4'], closest: true },
    'ielts-guarantee': { ids: ['esl4'], closest: true },
    toeic: { ids: ['esl4'], closest: true },
    business: { ids: ['travel', 'esl4'], closest: true },
  });
}

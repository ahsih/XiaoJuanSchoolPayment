// GITC Cebu campus as a comparison entry. GITC keeps both campuses in one content document ('GITC'); the Cebu page
// shows and quotes only its own campus (gitcCampusContent), so this mirrors GitcSchoolPageComponent for 'cebu':
// applyCiaQuoteContent on the campus part of the document after syncSingleCoursePrices, plus gitcCourses and
// gitcRooms (enabled rows in order). Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { GITC_SCHOOL_CODE, gitcCampusContent, type GitcCourseContent, type GitcRoomContent } from '../../philippines/gitc-school/gitc-content-config';
import { GitcPageStudent, GitcQuote, type GitcQuotePricing } from '../../philippines/gitc-school/gitc-page-quote';
import { GITC_SCHOOL_NAMES, gitcCampusDefaults } from '../../philippines/gitc-school/gitc-page-profile';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

const enabledInOrder = <T extends { enabled: boolean; sortOrder: number }>(items: T[]): T[] =>
  items.filter(item => item.enabled).sort((a, b) => a.sortOrder - b.sortOrder);

const isGitcContent = (value: unknown): value is CiaContentConfig => {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === GITC_SCHOOL_CODE
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions) && !!content.quoteImageSettings;
};

export function createGitcCebuCompareSource(): CompareSchoolSource {
  let applied = gitcCampusDefaults('cebu');
  const base = createCiaQuotePricing(applied);
  const pricing = Object.defineProperties(base, {
    gitcCourses: { get: () => enabledInOrder(applied.courses as GitcCourseContent[]), enumerable: true },
    gitcRooms: { get: () => enabledInOrder(applied.rooms as GitcRoomContent[]), enumerable: true },
  }) as CiaQuotePricing & GitcQuotePricing;
  applyCiaQuoteContent(pricing, applied);
  const school = new PhCompareSchool<GitcPageStudent>({
    id: 'gitc-cebu',
    tag: 'GITC宿务校区',
    name: '菲律宾宿务 GITC College 语言学校 Cebu 校区',
    city: '宿务',
    location: '宿务麦克坦（拉普拉普市）',
    pagePath: '/philippines-study/cebu/gitc-cebu-campus',
    pricing,
    createStudent: () => new GitcPageStudent(pricing, 'cebu'),
    createQuote: () => new GitcQuote(pricing, 'cebu'),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
      // The comparison's local fees leave airport pickup out at every school.
      student.pickup = 'none';
    },
    goals: {
      general: { ids: ['cb-regular', 'cb-basic'] },
      speaking: { ids: ['cb-power'] },
      // Pre-IELTS is the school's non-guarantee IELTS course.
      ielts: { ids: ['cb-pre-ielts'] },
      'ielts-guarantee': { ids: ['cb-ielts-guarantee'] },
      toeic: { ids: ['cb-pre-toeic', 'cb-toeic-guarantee'] },
      // GITC Cebu has no business course; Regular ESL is the nearest general course.
      business: { ids: ['cb-regular'], closest: true },
    },
  });
  return {
    school,
    pricingSchoolName: GITC_SCHOOL_NAMES[0],
    applyPublished: value => {
      if (!isGitcContent(value)) return;
      applied = syncSingleCoursePrices(gitcCampusContent(value, 'cebu'));
      applyCiaQuoteContent(pricing, applied);
    },
  };
}

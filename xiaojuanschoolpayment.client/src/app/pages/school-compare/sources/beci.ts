// The three BECI campuses (EOP, Sparta, City) as comparison sources. All campuses share one school record and one
// content document; each page keeps its own campus's courses and rooms (beciCampusContent) and prices a student
// through BeciPageStudent. The comparison prices one person, so the two-person pair rooms are left out, as on the
// page's plan comparison. Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { beciCampusContent, type BeciCampus, type BeciCourseContent, type BeciRoomContent } from '../../philippines/beci-school/beci-content-config';
import { BECI_SCHOOL_NAMES, beciCampusDefaults } from '../../philippines/beci-school/beci-page-profile';
import { BeciPageStudent, BeciQuote, type BeciQuotePricing } from '../../philippines/beci-school/beci-page-quote';
import { isContentFor } from './cebu-content-pricing';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import { PhCompareSchool, type PhCompareSchoolOptions } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

const enabledInOrder = <T extends { enabled: boolean; sortOrder: number }>(items: T[]): T[] =>
  items.filter(item => item.enabled).sort((a, b) => a.sortOrder - b.sortOrder);

function beciPricing(campus: BeciCampus): { pricing: BeciQuotePricing; applyPublished(value: unknown): void } {
  const defaults = beciCampusDefaults(campus);
  let courses: BeciCourseContent[] = enabledInOrder(defaults.courses as BeciCourseContent[]);
  let rooms: BeciRoomContent[] = enabledInOrder(defaults.rooms as BeciRoomContent[]);
  const base: CiaQuotePricing = createCiaQuotePricing(defaults);
  const pairIds = () => new Set(rooms.filter(room => room.pairRoom).map(room => room.id));
  // The student reads the page's lists; the comparison offers single-person rooms only.
  const pricing = new Proxy(base as unknown as BeciQuotePricing, {
    get: (target, key) => key === 'beciCourses' ? courses
      : key === 'beciRooms' ? rooms
      : key === 'roomFees' ? target.roomFees.filter(room => !pairIds().has(room.id))
      : Reflect.get(target, key),
  });
  return {
    pricing,
    applyPublished: value => {
      if (!isContentFor('BECI', value)) return;
      const content: CiaContentConfig = syncSingleCoursePrices(beciCampusContent(value, campus));
      applyCiaQuoteContent(base, content);
      courses = enabledInOrder(content.courses as BeciCourseContent[]);
      rooms = enabledInOrder(content.rooms as BeciRoomContent[]);
    },
  };
}

function createBeciSource(
  campus: BeciCampus,
  identity: { id: string; tag: string; name: string; location: string; pagePath: string },
  goals: PhCompareSchoolOptions<BeciPageStudent>['goals'],
): CompareSchoolSource {
  const { pricing, applyPublished } = beciPricing(campus);
  const school = new PhCompareSchool<BeciPageStudent>({
    ...identity,
    city: '碧瑶',
    pricing,
    createStudent: () => new BeciPageStudent(pricing, campus),
    createQuote: () => new BeciQuote(pricing, campus),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
      student.pickup = false;
    },
    goals,
  });
  return { school, pricingSchoolName: BECI_SCHOOL_NAMES[0], applyPublished };
}

export function createBeciEopCompareSource(): CompareSchoolSource {
  return createBeciSource('eop', {
    id: 'beci-eop',
    tag: 'BECI EOP',
    name: '菲律宾碧瑶 BECI EOP 校区',
    location: '碧瑶市区',
    pagePath: '/philippines-study/baguio/beci-eop-campus',
  }, {
    general: { ids: ['eop-speed-esl', 'eop-lite-esl'] },
    // No course is sold as speaking-only; Speed ESL and Sparta ESL are the one-to-one heavy ones.
    speaking: { ids: ['eop-speed-esl', 'eop-sparta-esl'], closest: true },
    ielts: { ids: ['eop-ielts'] },
    // EOP has no IELTS guarantee course (only the Sparta campus does).
    'ielts-guarantee': { ids: ['eop-ielts'], closest: true },
    toeic: { ids: ['eop-toeic'] },
    // No business course at EOP; Speed ESL is the general course closest to it.
    business: { ids: ['eop-speed-esl'], closest: true },
  });
}

export function createBeciSpartaCompareSource(): CompareSchoolSource {
  return createBeciSource('sparta', {
    id: 'beci-sparta',
    tag: 'BECI Sparta',
    name: '菲律宾碧瑶 BECI Sparta 校区',
    location: '碧瑶市区',
    pagePath: '/philippines-study/baguio/beci-sparta-campus',
  }, {
    general: { ids: ['sparta-24-esl'] },
    // The only ESL course is the Sparta 24 ESL course, with one-to-one classes and SP speaking classes.
    speaking: { ids: ['sparta-24-esl'], closest: true },
    ielts: { ids: ['sparta-ielts'] },
    'ielts-guarantee': { ids: ['sparta-ielts-guarantee'] },
    toeic: { ids: ['sparta-toeic'] },
    // No business course at Sparta.
    business: { ids: ['sparta-24-esl'], closest: true },
  });
}

export function createBeciCityCompareSource(): CompareSchoolSource {
  return createBeciSource('city', {
    id: 'beci-city',
    tag: 'BECI City',
    name: '菲律宾碧瑶 BECI City 校区',
    location: '碧瑶市区',
    pagePath: '/philippines-study/baguio/api-beci-city-campus',
  }, {
    general: { ids: ['city-lite-esl', 'city-native-esl'] },
    // City sells no speaking, exam or business course of its own; Unlimited ESL lets the student pick one-to-one subjects.
    speaking: { ids: ['city-native-esl', 'city-unlimited-esl'], closest: true },
    ielts: { ids: ['city-unlimited-esl'], closest: true },
    'ielts-guarantee': { ids: ['city-unlimited-esl'], closest: true },
    toeic: { ids: ['city-unlimited-esl'], closest: true },
    business: { ids: ['city-unlimited-esl'], closest: true },
  });
}

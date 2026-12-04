// SMEAG Encanto in the cross-school comparison: the same pricing object and student class as its page. The
// comparison lists only the adult courses and rooms, as the page's own 方案对比 does (a family course is one
// whole-family price with its own family room). Keep this file free of Angular, DOM and storage access.
import type { CiaQuotePricing, CiaQuoteCourse, CiaQuoteRoom } from '../../philippines/cia-school/cia-quote-engine';
import { cloneEncantoContentConfig, createDefaultEncantoContentConfig, ENCANTO_FAMILY_ROOM_ID, ENCANTO_SCHOOL_CODE } from '../../philippines/smeag-encanto-school/smeag-encanto-content-config';
import { EncantoPageStudent, EncantoQuote, isEncantoFamilyCourse, type EncantoQuotePricing } from '../../philippines/smeag-encanto-school/smeag-encanto-page-quote';
import { ENCANTO_SCHOOL_NAME } from '../../philippines/smeag-encanto-school/smeag-encanto-pricing';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { contentPricingFor } from './sparta-smeag-lamer-pricing';

/** The pricing with only the adult courses and rooms (filtered again whenever a revision replaces the lists). */
function adultView<P extends CiaQuotePricing>(source: P): P {
  let courseSource: CiaQuoteCourse[] | undefined;
  let roomSource: CiaQuoteRoom[] | undefined;
  let courses: CiaQuoteCourse[] = [];
  let rooms: CiaQuoteRoom[] = [];
  return Object.create(source, {
    courseFees: {
      enumerable: true,
      get: () => {
        if (courseSource !== source.courseFees) {
          courseSource = source.courseFees;
          courses = source.courseFees.filter(course => !isEncantoFamilyCourse(course.id));
        }
        return courses;
      },
    },
    roomFees: {
      enumerable: true,
      get: () => {
        if (roomSource !== source.roomFees) {
          roomSource = source.roomFees;
          rooms = source.roomFees.filter(room => room.id !== ENCANTO_FAMILY_ROOM_ID);
        }
        return rooms;
      },
    },
  }) as P;
}

export function createSmeagEncantoCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = contentPricingFor<CiaQuotePricing & EncantoQuotePricing>(
    ENCANTO_SCHOOL_CODE, createDefaultEncantoContentConfig(), cloneEncantoContentConfig, base => base);
  const school = new PhCompareSchool<EncantoPageStudent>({
    id: 'smeag-encanto',
    tag: 'SMEAG Encanto',
    name: '菲律宾宿务 SMEAG Encanto 海滨校区',
    city: '宿务',
    location: '麦克坦岛 Maribago',
    pagePath: '/philippines-study/cebu/smeag-encanto',
    pricing: adultView(pricing),
    // The student class is built by the page's own quote; the comparison never touches family courses.
    createStudent: () => new EncantoQuote(pricing).students[0],
    createQuote: () => new EncantoQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
      student.selectedRegistrationDate = conditions.registrationDate;
    },
    goals: {
      general: { ids: ['esl', 'esl2'] },
      // Encanto sells only adult ESL and ESL2 (ESL2 adds one-to-one speaking evenings): no speaking, exam or business course.
      speaking: { ids: ['esl2'], closest: true },
      ielts: { ids: ['esl'], closest: true },
      'ielts-guarantee': { ids: ['esl'], closest: true },
      toeic: { ids: ['esl'], closest: true },
      business: { ids: ['esl'], closest: true },
    },
  });
  return { school, pricingSchoolName: ENCANTO_SCHOOL_NAME, applyPublished };
}

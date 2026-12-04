// Philinter as a comparison entry. Mirrors PhilinterSchoolPageComponent: prices come only from the content document
// (applyCiaQuoteContent after syncSingleCoursePrices), plus the 2027 room prices, the 2027 registration fee and the
// 2027 registration start the page reads from the applied document; each student's registration date is the
// comparison's. Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import {
  clonePhilinterContentConfig,
  createDefaultPhilinterContentConfig,
  isPhilinterContentConfig,
  type PhilinterQuoteSettings,
} from '../../philippines/philinter-school/philinter-content-config';
import { PhilinterPageStudent, PhilinterQuote, type PhilinterQuotePricing } from '../../philippines/philinter-school/philinter-page-quote';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';
import { chinaToday } from '../../../../services/exchange-rate-rules';
import { PhCompareSchool } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';

export function createPhilinterCompareSource(): CompareSchoolSource {
  // Philinter is a one-price school, so syncing the defaults changes nothing.
  let applied: CiaContentConfig = syncSingleCoursePrices(createDefaultPhilinterContentConfig());
  const settings = (): PhilinterQuoteSettings => applied.quoteSettings as PhilinterQuoteSettings;
  const base = createCiaQuotePricing(applied);
  const pricing = Object.defineProperties(base, {
    roomFees2027: {
      get: () => Object.fromEntries(applied.rooms
        .filter(room => room.enabled && typeof room.fee2027 === 'number' && room.fee2027 > 0)
        .map(room => [room.id, room.fee2027 as number])),
      enumerable: true,
    },
    registrationFee2027: { get: () => settings().registrationFee2027 ?? base.registrationFee, enumerable: true },
    priceSwitchArrival: { get: () => settings().priceSwitchArrival ?? '', enumerable: true },
    priceRegistrationStart: { get: () => settings().futurePriceRegistrationStart ?? '', enumerable: true },
    registrationDate: { value: () => chinaToday(), enumerable: true },
  }) as CiaQuotePricing & PhilinterQuotePricing;
  applyCiaQuoteContent(pricing, applied);
  const school = new PhCompareSchool<PhilinterPageStudent>({
    id: 'philinter',
    tag: 'PHILINTER',
    name: '菲律宾宿务 Philinter 语言学校',
    city: '宿务',
    location: '宿务麦克坦（拉普拉普市）',
    pagePath: '/philippines-study/cebu/philinter-academy',
    pricing,
    createStudent: () => new PhilinterPageStudent(pricing),
    createQuote: () => new PhilinterQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['general-esl', 'intensive-esl', 'light-esl'] },
      speaking: { ids: ['intensive-power-speaking', 'speaking'] },
      ielts: { ids: ['ielts-intensive'] },
      'ielts-guarantee': { ids: ['ielts-guarantee-12-weeks', 'ielts-guarantee-8-weeks'] },
      toeic: { ids: ['toeic-regular', 'toeic-guarantee-12-weeks'] },
      business: { ids: ['basic-business', 'advanced-business'] },
    },
  });
  return {
    school,
    pricingSchoolName: '菲律宾宿务Philinter语言学校',
    applyPublished: value => {
      if (!isPhilinterContentConfig(value)) return;
      applied = syncSingleCoursePrices(clonePhilinterContentConfig(value));
      applyCiaQuoteContent(pricing, applied);
    },
  };
}

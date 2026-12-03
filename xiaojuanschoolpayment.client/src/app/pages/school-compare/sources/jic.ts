// The two JIC campuses (Challenger and Premium) as comparison sources. Both campuses share one school record and one
// content document; each source builds the pricing its campus page builds (jicCampusContent, then the shared content
// mapping) and prices a student through the page's own JicQuote. Keep this file free of Angular, DOM and storage access.
import type { CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { createDefaultJicContentConfig, jicCampusContent } from '../../philippines/jic-school/jic-content-config';
import { JicQuote, type JicPageStudent, type JicQuotePricing } from '../../philippines/jic-school/jic-page-quote';
import { JIC_SCHOOL_NAME } from '../../philippines/jic-school/jic-page-profile';
import type { JicCampus } from '../../philippines/jic-school/jic-pricing';
import { PhCompareSchool, type PhCompareSchoolOptions } from '../ph-compare-school';
import type { CompareSchoolSource } from '../school-compare';
import { cebuContentPricing } from './cebu-content-pricing';

function createJicSource(
  campus: JicCampus,
  identity: { id: string; tag: string; name: string; location: string; pagePath: string },
  goals: PhCompareSchoolOptions<JicPageStudent>['goals'],
): CompareSchoolSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing & JicQuotePricing>(
    'JIC', jicCampusContent(createDefaultJicContentConfig(), campus), value => jicCampusContent(value, campus), base => base);
  const school = new PhCompareSchool<JicPageStudent>({
    ...identity,
    city: '碧瑶',
    pricing,
    // The page's own student factory (it holds the catalog view of the page's prices).
    createStudent: () => new JicQuote(pricing, campus).students[0],
    createQuote: () => new JicQuote(pricing, campus),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
      // The comparison's local fees leave pickup out at every school.
      student.quote.airportPickup = 'none';
    },
    goals,
  });
  return { school, pricingSchoolName: JIC_SCHOOL_NAME, applyPublished };
}

export function createJicChallengerCompareSource(): CompareSchoolSource {
  return createJicSource('challenger', {
    id: 'jic-challenger',
    tag: 'JIC Challenger',
    name: '菲律宾碧瑶 JIC Challenger 挑战校区',
    location: '碧瑶',
    pagePath: '/philippines-study/baguio/baguio-jic-challenger',
  }, {
    general: { ids: ['challenger-esl-lite', 'challenger-esl-core', 'challenger-esl-standard'] },
    // No speaking-only course; ESL Standard is the most intensive general course.
    speaking: { ids: ['challenger-esl-standard'], closest: true },
    ielts: { ids: ['challenger-ielts-lite', 'challenger-ielts-core', 'challenger-ielts-standard'] },
    'ielts-guarantee': { ids: ['challenger-ielts-guarantee'] },
    // No TOEIC or business course at Challenger; IELTS and ESL are its exam and general courses.
    toeic: { ids: ['challenger-ielts-lite'], closest: true },
    business: { ids: ['challenger-esl-standard'], closest: true },
  });
}

export function createJicPremiumCompareSource(): CompareSchoolSource {
  return createJicSource('premium', {
    id: 'jic-premium',
    tag: 'JIC Premium',
    name: '菲律宾碧瑶 JIC Premium 高级校区',
    location: '碧瑶',
    pagePath: '/philippines-study/baguio/baguio-jic-premium',
  }, {
    general: { ids: ['premium-tep-8', 'premium-tep-9', 'premium-tep-10'] },
    speaking: { ids: ['premium-speaking-starter-7', 'premium-speaking-pro-8', 'premium-speaking-master-8'] },
    // No IELTS course at Premium; Speaking Pro is the nearest exam-style speaking course.
    ielts: { ids: ['premium-speaking-pro-8'], closest: true },
    'ielts-guarantee': { ids: ['premium-speaking-pro-8'], closest: true },
    toeic: { ids: ['premium-toeic'] },
    business: { ids: ['premium-business-master-8'] },
  });
}

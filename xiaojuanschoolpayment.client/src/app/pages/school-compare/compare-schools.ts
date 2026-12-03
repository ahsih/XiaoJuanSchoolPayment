// The schools a student can compare. Each entry wraps the school's own calculator and starts from
// the same defaults its page uses; a published employee revision replaces them, exactly as on the
// school page (the website applies it after the database lookup, the mini program the same way).
// To add a school: give it an adapter here (for a school on the shared Philippine template, a
// PhCompareSchool with its goal map) and append it to createCompareSchools().
// Keep this file free of Angular, DOM and storage access.
import { cloneCgBaniladContentConfig, createDefaultCgBaniladContentConfig } from '../philippines/cg-banilad-school/cg-banilad-content-config';
import { CG_BANILAD_RULES } from '../philippines/cg-banilad-school/cg-banilad-page-quote';
import { CgPageStudent, type CgQuotePricing } from '../philippines/cg-page-quote';
import { CgBaniladQuote } from '../philippines/cg-banilad-school/cg-banilad-page-quote';
import { cloneCiaContentConfig, createDefaultCiaContentConfig, type CiaContentConfig } from '../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, CiaQuote, createCiaQuotePricing, isCiaContentConfig, type CiaQuotePricing } from '../philippines/cia-school/cia-quote-engine';
import { CiaStudentQuote } from '../philippines/cia-school/cia-student-quote';
import { cloneCpiContentConfig, createDefaultCpiContentConfig, CPI_IELTS_GUARANTEE_ID } from '../philippines/cpi-school/cpi-content-config';
import { CpiPageStudent, CpiQuote } from '../philippines/cpi-school/cpi-page-quote';
import { cloneCpilsContentConfig, createDefaultCpilsContentConfig } from '../philippines/cpils-school/cpils-content-config';
import { CpilsPageStudent, CpilsQuote, type CpilsQuotePricing } from '../philippines/cpils-school/cpils-page-quote';
import { cpilsRooms2027, cpilsVisibleCourses } from '../philippines/cpils-school/cpils-pricing';
import { cloneEvContentConfig, createDefaultEvContentConfig, EV_IELTS_GUARANTEE_ID } from '../philippines/ev-school/ev-content-config';
import { cloneIbreezeContentConfig, createDefaultIbreezeContentConfig } from '../philippines/ibreeze-school/ibreeze-content-config';
import { IbreezePageStudent, IbreezePricesView, IbreezeQuote, type IbreezeQuotePricing } from '../philippines/ibreeze-school/ibreeze-page-quote';
import { cloneMonolContentConfig, createDefaultMonolContentConfig } from '../philippines/monol-school/monol-content-config';
import { MonolPageStudent, MonolQuote, monolRoomFees2027, type MonolQuotePricing } from '../philippines/monol-school/monol-page-quote';
import { clonePinesContentConfig, createDefaultPinesContentConfig } from '../philippines/pines-school/pines-content-config';
import { PinesPageStudent, PinesQuote, type PinesQuotePricing } from '../philippines/pines-school/pines-page-quote';
import { syncSingleCoursePrices } from '../philippines/school-page/course-price-years';
import { EvPageStudent, EvQuote, type EvQuotePricing } from '../philippines/ev-school/ev-page-quote';
import { PhCompareSchool } from './ph-compare-school';
import type { CompareSchoolSource } from './school-compare';
import { createAnjCompareSource } from './sources/anj';
import { createBCebuCompareSource } from './sources/bcebu';
import { createBeciCityCompareSource, createBeciEopCompareSource, createBeciSpartaCompareSource } from './sources/beci';
import { createBtesCompareSource } from './sources/btes';
import { createCboaCompareSource } from './sources/cboa';
import { createCellaPremiumCompareSource, createCellaUniCompareSource } from './sources/cella';
import { createCgSpartaCompareSource } from './sources/cg-sparta';
import { createCipCompareSource } from './sources/cip';
import { createHanaCompareSource } from './sources/hana';
import { createHelpClarkCompareSource } from './sources/help-clark';
import { createWeCompareSource } from './sources/we';
import { createElsaCompareSource } from './sources/elsa';
import { createFellaFirstCompareSource, createFellaSecondCompareSource } from './sources/fella';
import { createGeniusCompareSource } from './sources/genius';
import { createGitcCebuCompareSource } from './sources/gitc-cebu';
import { createGlcCompareSource } from './sources/glc';
import { createImsCompareSource } from './sources/ims';
import { createJicChallengerCompareSource, createJicPremiumCompareSource } from './sources/jic';
import { createIclCompareSource, createIuCompareSource } from './sources/iu-icl';
import { createLaMerCompareSource } from './sources/la-mer';
import { createMonolSpartaCompareSource } from './sources/monol-sparta';
import { createPhilinterCompareSource } from './sources/philinter';
import { createQqBeachFrontCompareSource, createQqItParkCompareSource } from './sources/qq';
import { createSmeagCapitalCompareSource } from './sources/smeag-capital';
import { createSmeagEncantoCompareSource } from './sources/smeag-encanto';
import { createTargetCompareSource } from './sources/target';
import { createWinningAyalaCompareSource, createWinningOceanCompareSource } from './sources/winning';

export type { CompareSchoolSource } from './school-compare';

const isContentFor = (code: string, value: unknown): value is CiaContentConfig => {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === code
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions) && !!content.quoteImageSettings;
};

export function createCiaCompareSource(): CompareSchoolSource {
  const pricing = createCiaQuotePricing(cloneCiaContentConfig(createDefaultCiaContentConfig()));
  const school = new PhCompareSchool<CiaStudentQuote>({
    id: 'cia',
    tag: 'CIA',
    name: '菲律宾宿务 CIA 语言学校',
    city: '宿务',
    location: '宿务麦克坦（拉普拉普市）',
    pagePath: '/philippines-study/cebu/cia-cebu-international-academy',
    pricing,
    createStudent: () => new CiaStudentQuote(pricing),
    createQuote: () => new CiaQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['regular-esl', 'intensive-esl', 'power-intensive', 'callan-esl'] },
      // CIA has no speaking-only course; Power Intensive has the most one-to-one classes.
      speaking: { ids: ['power-intensive'], closest: true },
      ielts: { ids: ['ielts-regular', 'pre-ielts'] },
      'ielts-guarantee': { ids: ['ielts-guarantee'] },
      toeic: { ids: ['toeic-regular', 'pre-toeic'] },
      business: { ids: ['business'] },
    },
  });
  return {
    school,
    pricingSchoolName: 'CIA Cebu International Academy',
    applyPublished: content => {
      if (isCiaContentConfig(content)) applyCiaQuoteContent(pricing, cloneCiaContentConfig(content));
    },
  };
}

export function createEvCompareSource(): CompareSchoolSource {
  const defaults = cloneEvContentConfig(createDefaultEvContentConfig());
  const pricing: CiaQuotePricing & EvQuotePricing = {
    ...createCiaQuotePricing(defaults),
    minorManagementFeePerPeriod: defaults.quoteSettings.minorManagementFeePerPeriod ?? 100,
  };
  const school = new PhCompareSchool<EvPageStudent>({
    id: 'ev',
    tag: 'EV主校区',
    name: '菲律宾宿务 EV 语言学校',
    city: '宿务',
    location: '宿务市区 Talamban',
    pagePath: '/philippines-study/cebu/ev-academy',
    pricing,
    createStudent: () => new EvPageStudent(pricing),
    createQuote: () => new EvQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['semi-sparta-esl', 'sparta-intensive-esl'] },
      speaking: { ids: ['semi-sparta-power-speaking-6', 'semi-sparta-power-speaking-8', 'sparta-power-speaking-6', 'sparta-power-speaking-8'] },
      ielts: { ids: ['sparta-ielts-regular'] },
      'ielts-guarantee': { ids: [EV_IELTS_GUARANTEE_ID] },
      toeic: { ids: ['semi-sparta-toeic', 'sparta-toeic'] },
      business: { ids: ['semi-sparta-business', 'sparta-business'] },
    },
  });
  return {
    school,
    pricingSchoolName: 'EV Academy',
    applyPublished: value => {
      if (!isContentFor('EV', value)) return;
      const content = syncSingleCoursePrices(cloneEvContentConfig(value));
      applyCiaQuoteContent(pricing, content);
      pricing.minorManagementFeePerPeriod = content.quoteSettings.minorManagementFeePerPeriod ?? 100;
    },
  };
}

export function createCpilsCompareSource(): CompareSchoolSource {
  const pricing: CiaQuotePricing & { cpilsContent: CiaContentConfig } = {
    ...createCiaQuotePricing(createDefaultCpilsContentConfig()),
    cpilsContent: createDefaultCpilsContentConfig(),
  };
  // Same course and room lists as the CPILS page: priced 2027 courses (no add-ons) and 2027 room prices.
  const applyContent = (content: CiaContentConfig) => {
    applyCiaQuoteContent(pricing, content);
    pricing.cpilsContent = content;
    pricing.courseFees = cpilsVisibleCourses(content, pricing.courseFees);
    pricing.roomFees = cpilsRooms2027(content, pricing.roomFees);
  };
  applyContent(pricing.cpilsContent);
  const cpilsPricing: CpilsQuotePricing = pricing;
  const school = new PhCompareSchool<CpilsPageStudent>({
    id: 'cpils',
    tag: 'CPILS',
    name: '菲律宾宿务 CPILS 语言学校',
    city: '宿务',
    location: '宿务市区老城区',
    pagePath: '/philippines-study/cebu/cpils',
    pricing,
    createStudent: () => new CpilsPageStudent(cpilsPricing),
    createQuote: () => new CpilsQuote(cpilsPricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['general-esl', 'general-esl-plus', 'esl-premium', 'premier-sparta'] },
      // CPILS has no speaking-only course; ESL Premium has the most one-to-one classes.
      speaking: { ids: ['esl-premium'], closest: true },
      ielts: { ids: ['ielts-course', 'pre-ielts-course'] },
      'ielts-guarantee': { ids: ['ielts-guarantee-12-weeks', 'ielts-guarantee-8-weeks'] },
      toeic: { ids: ['toeic-course'] },
      business: { ids: ['business-english'] },
    },
  });
  return {
    school,
    pricingSchoolName: 'CPILS',
    applyPublished: value => {
      if (isContentFor('CPILS', value)) applyContent(cloneCpilsContentConfig(value));
    },
  };
}

export function createCpiCompareSource(): CompareSchoolSource {
  const pricing = createCiaQuotePricing(cloneCpiContentConfig(createDefaultCpiContentConfig()));
  const school = new PhCompareSchool<CpiPageStudent>({
    id: 'cpi',
    tag: 'CPI',
    name: '菲律宾宿务 CPI 语言学校',
    city: '宿务',
    location: '宿务市区 Lahug',
    pagePath: '/philippines-study/cebu/cpi-cebu-pelis-institute',
    pricing,
    createStudent: () => new CpiPageStudent(pricing),
    createQuote: () => new CpiQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['esl-general-15', 'esl-intensive'] },
      // CPI has no speaking-only course; ESL Intensive has the most one-to-one classes.
      speaking: { ids: ['esl-intensive'], closest: true },
      ielts: { ids: ['ielts-general', 'ielts-intensive', 'ielts-preparatory'] },
      'ielts-guarantee': { ids: [CPI_IELTS_GUARANTEE_ID] },
      toeic: { ids: ['toeic-general', 'toeic-intensive', 'toeic-preparatory'] },
      business: { ids: ['esp-general', 'esp-bridge'] },
    },
  });
  return {
    school,
    pricingSchoolName: '菲律宾宿务CPI语言学校',
    applyPublished: value => {
      if (isContentFor('CPI', value)) applyCiaQuoteContent(pricing, syncSingleCoursePrices(cloneCpiContentConfig(value)));
    },
  };
}

/**
 * A school on the shared template whose page takes its prices only from its content document: the same
 * mapping the page uses (applyCiaQuoteContent after syncSingleCoursePrices), kept in one pricing object.
 */
function contentPricing<P extends CiaQuotePricing>(
  code: string,
  defaults: CiaContentConfig,
  clone: (value: CiaContentConfig) => CiaContentConfig,
  extend: (pricing: CiaQuotePricing, content: () => CiaContentConfig) => P,
): { pricing: P; applyPublished(value: unknown): void } {
  let applied = syncSingleCoursePrices(clone(defaults));
  const pricing = extend(createCiaQuotePricing(applied), () => applied);
  applyCiaQuoteContent(pricing, applied);
  return {
    pricing,
    applyPublished: value => {
      if (!isContentFor(code, value)) return;
      applied = syncSingleCoursePrices(clone(value));
      applyCiaQuoteContent(pricing, applied);
    },
  };
}

export function createCgBaniladCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = contentPricing<CiaQuotePricing & CgQuotePricing>(
    'CG-BANILAD', createDefaultCgBaniladContentConfig(), cloneCgBaniladContentConfig, base => base);
  const school = new PhCompareSchool<CgPageStudent>({
    id: 'cg-banilad',
    tag: 'CG Banilad',
    name: '菲律宾宿务 CG Academy Banilad 校区',
    city: '宿务',
    location: '宿务市区 Banilad',
    pagePath: '/philippines-study/cebu/cg-academy-banilad-campus',
    pricing,
    createStudent: () => new CgPageStudent(pricing, CG_BANILAD_RULES),
    createQuote: () => new CgBaniladQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['general-esl', 'intensive-esl', 'semi-sparta', 'premier-semi-sparta', 'light-esl'] },
      // No speaking-only course; Power ESL has the most one-to-one classes (6 a day).
      speaking: { ids: ['power-esl', 'intensive-esl'], closest: true },
      ielts: { ids: ['ielts-basic'] },
      // No guarantee course at Banilad.
      'ielts-guarantee': { ids: ['ielts-basic'], closest: true },
      toeic: { ids: ['toeic'] },
      business: { ids: ['business'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾宿务CG Academy（Banilad Campus）', applyPublished };
}

export function createIbreezeCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = contentPricing<CiaQuotePricing & IbreezeQuotePricing>(
    'IBREEZE', createDefaultIbreezeContentConfig(), cloneIbreezeContentConfig,
    (base, content) => Object.defineProperty(base, 'ibreezeContent', { get: content, enumerable: true }) as CiaQuotePricing & IbreezeQuotePricing);
  const prices = new IbreezePricesView(pricing);
  const school = new PhCompareSchool<IbreezePageStudent>({
    id: 'ibreeze',
    tag: 'I.BREEZE',
    name: '菲律宾宿务 I.BREEZE 语言学校',
    city: '宿务',
    location: '宿务市区',
    pagePath: '/philippines-study/cebu/ibreeze',
    pricing,
    createStudent: () => new IbreezePageStudent(prices),
    createQuote: () => new IbreezeQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
    },
    goals: {
      general: { ids: ['light-esl', 'power-esl', 'intensive-beginner'] },
      speaking: { ids: ['intensive-speaking', 'power-esl'] },
      ielts: { ids: ['ielts-target', 'ielts-starter'] },
      // No guarantee course; IELTS Target is the school's exam course.
      'ielts-guarantee': { ids: ['ielts-target'], closest: true },
      toeic: { ids: ['toeic-target'] },
      business: { ids: ['general-business-and-bec'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾宿务I.BREEZE语言学校', applyPublished };
}

export function createPinesCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = contentPricing<CiaQuotePricing & PinesQuotePricing>(
    'PINES', createDefaultPinesContentConfig(), clonePinesContentConfig,
    (base, content) => Object.defineProperties(base, {
      pinesCourses: { get: () => content().courses, enumerable: true },
      pinesRooms: { get: () => content().rooms, enumerable: true },
    }) as CiaQuotePricing & PinesQuotePricing);
  const school = new PhCompareSchool<PinesPageStudent>({
    id: 'pines',
    tag: 'PINES',
    name: '菲律宾碧瑶 PINES 语言学校',
    city: '碧瑶',
    location: '碧瑶',
    pagePath: '/philippines-study/baguio/pines-international-academy',
    pricing,
    createStudent: () => new PinesPageStudent(pricing),
    createQuote: () => new PinesQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
    },
    goals: {
      // Intensive ESL is PINES's general English course; Light ESL 4 and Power ESL 5/7 follow.
      general: { ids: ['intensive-esl', 'light-esl-4', 'power-esl-5', 'power-esl-7'] },
      speaking: { ids: ['power-speaking'] },
      ielts: { ids: ['ielts-regular', 'pre-ielts', 'ielts-intensive'] },
      'ielts-guarantee': {
        ids: ['ielts-guarantee-8-weeks-5-5-6-0', 'ielts-guarantee-12-weeks-5-5-6-0', 'ielts-guarantee-8-weeks-6-5-7-0', 'ielts-guarantee-12-weeks-6-5-7-0'],
      },
      toeic: { ids: ['toeic-toeic-speaking'] },
      business: { ids: ['business-english-practical', 'business-english-executive'] },
    },
  });
  return { school, pricingSchoolName: '菲律宾碧瑶PINES语言学校', applyPublished };
}

export function createMonolCompareSource(): CompareSchoolSource {
  const { pricing, applyPublished } = contentPricing<CiaQuotePricing & MonolQuotePricing>(
    'MONOL', createDefaultMonolContentConfig(), cloneMonolContentConfig,
    (base, content) => Object.defineProperty(base, 'roomFees2027', {
      get: () => monolRoomFees2027(content().rooms), enumerable: true,
    }) as CiaQuotePricing & MonolQuotePricing);
  const school = new PhCompareSchool<MonolPageStudent>({
    id: 'monol',
    tag: 'MONOL主校区',
    name: '菲律宾碧瑶 MONOL 主校区',
    city: '碧瑶',
    location: '碧瑶',
    pagePath: '/philippines-study/baguio/monol',
    pricing,
    createStudent: () => new MonolPageStudent(pricing),
    createQuote: () => new MonolQuote(pricing),
    applyConditions: (student, conditions) => {
      student.selectedAgeGroup = conditions.ageGroup;
      student.visaType = conditions.visaType;
      student.selectedRegistrationDate = conditions.registrationDate;
      student.returningStudent = false;
      // The comparison's local fees leave pickup out at every school.
      student.pickup = 'none';
    },
    goals: {
      general: { ids: ['general-esl', 'esl-4'] },
      // MONOL has no separate speaking, guarantee, TOEIC or business course: General ESL has the most
      // one-to-one classes at the base price, and LEAP lets the student pick TOEIC or business subjects.
      speaking: { ids: ['general-esl'], closest: true },
      ielts: { ids: ['ielts'] },
      'ielts-guarantee': { ids: ['ielts'], closest: true },
      toeic: { ids: ['leap-english'], closest: true },
      business: { ids: ['leap-english'], closest: true },
    },
  });
  return { school, pricingSchoolName: '菲律宾碧瑶MONOL主校区', applyPublished };
}

/**
 * Every school that can be compared, in the order the page lists them (grouped by country, then city, each city
 * in first-appearance order). Schools added later keep their own source file in sources/.
 * CIEC is left out: it is a junior and family school, and the comparison's goals are adult courses.
 */
export function createCompareSchools(): CompareSchoolSource[] {
  return [
    createCiaCompareSource(),
    createEvCompareSource(),
    createCpilsCompareSource(),
    createCpiCompareSource(),
    createCgBaniladCompareSource(),
    createIbreezeCompareSource(),
    createPinesCompareSource(),
    createMonolCompareSource(),
    // Cebu, added 2026-11-30.
    createLaMerCompareSource(),
    createCgSpartaCompareSource(),
    createBCebuCompareSource(),
    createBtesCompareSource(),
    createCboaCompareSource(),
    createCellaUniCompareSource(),
    createCellaPremiumCompareSource(),
    createElsaCompareSource(),
    createFellaFirstCompareSource(),
    createFellaSecondCompareSource(),
    createGeniusCompareSource(),
    createGitcCebuCompareSource(),
    createGlcCompareSource(),
    createIclCompareSource(),
    createImsCompareSource(),
    createIuCompareSource(),
    createPhilinterCompareSource(),
    createQqItParkCompareSource(),
    createQqBeachFrontCompareSource(),
    createSmeagCapitalCompareSource(),
    createSmeagEncantoCompareSource(),
    createTargetCompareSource(),
    createWinningAyalaCompareSource(),
    createWinningOceanCompareSource(),
    // Baguio, added 2026-12-01.
    createMonolSpartaCompareSource(),
    createAnjCompareSource(),
    createBeciEopCompareSource(),
    createBeciSpartaCompareSource(),
    createBeciCityCompareSource(),
    createJicChallengerCompareSource(),
    createJicPremiumCompareSource(),
    // Clark, added 2026-12-01.
    createCipCompareSource(),
    createHelpClarkCompareSource(),
    createHanaCompareSource(),
    createWeCompareSource(),
  ];
}

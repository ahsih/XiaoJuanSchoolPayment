// The calculators the order form's 系统报价 can use (user request 2026-12-02): every school of the price comparison, plus
// template schools the comparison leaves out (CIEC, MK, English MINT, WE Iloilo, WALES Baguio and New Clark, GITC Iloilo).
// The extra schools are priced through their page's own group quote (the same classes, pricing and published revision as
// the school page), so a family priced together (CIEC) gives the page's amounts. The page's other choices (pickup, MK TESOL)
// keep its defaults: the order form asks nothing beyond school, course, room, dates and the students (user decision
// 2026-12-02). They are not added to the public comparison page. Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../philippines/cia-school/cia-quote-engine';
import { CIEC_GUARDIAN_COURSE_IDS, CIEC_NO_CLASS_ID } from '../philippines/ciec-school/ciec-content-config';
import { CIEC_PAGE_PROFILE } from '../philippines/ciec-school/ciec-page-profile';
import { CIEC_NO_CLASS_NAME, CiecPageStudent, CiecQuote, type CiecChildAge, type CiecQuotePricing } from '../philippines/ciec-school/ciec-page-quote';
import { MINT_PAGE_PROFILE } from '../philippines/english-mint-school/mint-page-profile';
import { MintPageStudent, MintQuote, type MintQuotePricing } from '../philippines/english-mint-school/mint-page-quote';
import { GITC_SCHOOL_CODE, gitcCampusContent, type GitcCourseContent, type GitcRoomContent } from '../philippines/gitc-school/gitc-content-config';
import { GitcPageStudent, GitcQuote, type GitcQuotePricing } from '../philippines/gitc-school/gitc-page-quote';
import { GITC_SCHOOL_NAMES, gitcCampusDefaults } from '../philippines/gitc-school/gitc-page-profile';
import { WE_ILOILO_PAGE_PROFILE, WE_ILOILO_SCHOOL_NAMES } from '../philippines/iloilo-we-school/we-iloilo-page-profile';
import { WeIloiloPageStudent, WeIloiloQuote, type WeIloiloQuotePricing } from '../philippines/iloilo-we-school/we-iloilo-page-quote';
import { MK_PAGE_PROFILE, MK_SCHOOL_NAMES } from '../philippines/mk-school/mk-page-profile';
import { MkPageStudent, MkQuote, type MkQuotePricing } from '../philippines/mk-school/mk-page-quote';
import { syncSingleCoursePrices } from '../philippines/school-page/course-price-years';
import type { PhPageStudent, PhSchoolProfile } from '../philippines/school-page/ph-school-profile';
import { WALES_NEW_CLARK_PAGE_PROFILE, WALES_NEW_CLARK_SCHOOL_NAME } from '../philippines/wales-school/wales-new-clark-page-profile';
import { WalesNewClarkQuote, WalesNewClarkStudent, type WalesNewClarkPricing } from '../philippines/wales-school/wales-new-clark-page-quote';
import { WALES_BAGUIO_SCHOOL_NAME, WALES_PAGE_PROFILE } from '../philippines/wales-school/wales-page-profile';
import { WalesPageStudent, WalesQuote, type WalesQuotePricing } from '../philippines/wales-school/wales-page-quote';
import { createCompareSchools } from '../school-compare/compare-schools';
import { PhCompareSchool, type PhCompareSchoolOptions } from '../school-compare/ph-compare-school';
import type { CompareConditions, CompareCourseOption, CompareSchoolResult } from '../school-compare/school-compare';
import { cebuContentPricing } from '../school-compare/sources/cebu-content-pricing';
import type { OrderGroupMember, OrderQuoteSchool, OrderQuoteSource } from './order-quote';

export function createOrderQuoteSchools(): OrderQuoteSource[] {
  return [
    ...createCompareSchools(),
    profileSource(CIEC_PAGE_PROFILE, '菲律宾宿务CIEC', {
      id: 'ciec', tag: 'CIEC', name: '菲律宾宿务 CIEC 语言学校', city: '宿务',
      createQuote: (pricing) => new CiecQuote(pricing as CiaQuotePricing & CiecQuotePricing),
      // A parent who only accompanies takes 不上课, as on the page.
      extraCourses: [{ id: CIEC_NO_CLASS_ID, name: CIEC_NO_CLASS_NAME, schedule: '' }],
      applyConditions: (student: CiecPageStudent, conditions) => { student.visaType = conditions.visaType; },
      prepareMembers: ciecRolesAndAges,
    }),
    profileSource(MK_PAGE_PROFILE, MK_SCHOOL_NAMES[0], {
      id: 'mk', tag: 'MK', name: '菲律宾怡朗 MK Language Training Center', city: '怡朗',
      createQuote: (pricing) => new MkQuote(pricing as CiaQuotePricing & MkQuotePricing),
      applyConditions: (student: MkPageStudent, conditions) => ageAndVisa(student, conditions),
    }),
    profileSource(MINT_PAGE_PROFILE, '菲律宾薄荷岛English MINT International Academy', {
      id: 'mint', tag: 'MINT', name: '菲律宾薄荷岛 English MINT 语言学校', city: '薄荷岛',
      createQuote: (pricing) => new MintQuote(pricing as CiaQuotePricing & MintQuotePricing),
      applyConditions: (student: MintPageStudent, conditions) => ageAndVisa(student, conditions),
    }),
    profileSource(WE_ILOILO_PAGE_PROFILE, WE_ILOILO_SCHOOL_NAMES[0], {
      id: 'we-iloilo', tag: 'WE怡朗', name: '菲律宾怡朗 WE Academy 语言学校', city: '怡朗',
      createQuote: (pricing) => new WeIloiloQuote(pricing as CiaQuotePricing & WeIloiloQuotePricing),
      applyConditions: (student: WeIloiloPageStudent, conditions) => ageAndVisa(student, conditions),
    }),
    profileSource(WALES_PAGE_PROFILE, WALES_BAGUIO_SCHOOL_NAME, {
      id: 'wales', tag: 'WALES碧瑶', name: '菲律宾碧瑶 WALES 语言学校', city: '碧瑶',
      createQuote: (pricing) => new WalesQuote(pricing as CiaQuotePricing & WalesQuotePricing),
      applyConditions: (student: WalesPageStudent, conditions) => ageAndVisa(student, conditions),
    }),
    {
      // New Clark has no database record of its own, so a WALES order may pick it as its campus.
      ...profileSource(WALES_NEW_CLARK_PAGE_PROFILE, WALES_NEW_CLARK_SCHOOL_NAME, {
        id: 'wales-new-clark', tag: 'WALES New Clark', name: '菲律宾克拉克 WALES New Clark 校区', city: '克拉克',
        createQuote: (pricing) => new WalesNewClarkQuote(pricing as CiaQuotePricing & WalesNewClarkPricing),
        applyConditions: (student: WalesNewClarkStudent, conditions) => ageAndVisa(student, conditions),
      }),
      alsoFor: [WALES_BAGUIO_SCHOOL_NAME],
    },
    gitcIloiloSource(),
  ];
}

interface GroupQuote<S> {
  readonly students: S[];
  studentCount: number;
  setQuoteMode(mode: 'single' | 'group'): void;
  readonly activeStudents: S[];
}

interface OrderSchoolOptions<S extends PhPageStudent> {
  id: string;
  tag: string;
  name: string;
  city: string;
  createQuote(pricing: CiaQuotePricing): GroupQuote<S>;
  applyConditions(student: S, conditions: CompareConditions): void;
  /** Sets what the page asks beyond age and visa from the order (CIEC role and age); returns what is missing per student. */
  prepareMembers?(students: readonly S[], members: readonly OrderGroupMember[]): string[];
  /** Choices the page's course select offers beyond the price list (CIEC 不上课). */
  extraCourses?: readonly CompareCourseOption[];
}

function ageAndVisa(student: PhPageStudent, conditions: CompareConditions): void {
  student.selectedAgeGroup = conditions.ageGroup;
  student.visaType = conditions.visaType;
}

/** A template school whose page takes its prices only from its content document (its applyPricingData is empty). */
function profileSource<S extends PhPageStudent>(
  profile: PhSchoolProfile,
  databaseName: string,
  options: OrderSchoolOptions<S>,
): OrderQuoteSource {
  const { pricing, applyPublished } = cebuContentPricing<CiaQuotePricing>(
    profile.code, profile.defaultContent(), (value) => profile.cloneContent(value), (base) => base);
  return { school: new PhOrderSchool<S>(pricing, options), pricingSchoolName: databaseName, applyPublished };
}

/** GITC keeps both campuses in one content document; the Iloilo page quotes its own campus (as gitc-cebu.ts does for Cebu). */
function gitcIloiloSource(): OrderQuoteSource {
  const enabledInOrder = <T extends { enabled: boolean; sortOrder: number }>(items: T[]): T[] =>
    items.filter((item) => item.enabled).sort((a, b) => a.sortOrder - b.sortOrder);
  let applied = gitcCampusDefaults('iloilo');
  const pricing = Object.defineProperties(createCiaQuotePricing(applied), {
    gitcCourses: { get: () => enabledInOrder(applied.courses as GitcCourseContent[]), enumerable: true },
    gitcRooms: { get: () => enabledInOrder(applied.rooms as GitcRoomContent[]), enumerable: true },
  }) as CiaQuotePricing & GitcQuotePricing;
  applyCiaQuoteContent(pricing, applied);
  const school = new PhOrderSchool<GitcPageStudent>(pricing, {
    id: 'gitc-iloilo', tag: 'GITC怡朗校区', name: '菲律宾怡朗 GITC College 语言学校 Iloilo 校区', city: '怡朗',
    createQuote: () => new GitcQuote(pricing, 'iloilo'),
    applyConditions: (student, conditions) => ageAndVisa(student, conditions),
  });
  return {
    school,
    pricingSchoolName: GITC_SCHOOL_NAMES[0],
    applyPublished: (value) => {
      const content = value as Partial<CiaContentConfig> | null;
      if (content?.schemaVersion !== 1 || content.schoolCode !== GITC_SCHOOL_CODE || !Array.isArray(content.courses)) return;
      applied = syncSingleCoursePrices(gitcCampusContent(value as CiaContentConfig, 'iloilo'));
      applyCiaQuoteContent(pricing, applied);
    },
  };
}

/** The comparison adapter's course and room lists, plus pricing through the page's own group quote. */
class PhOrderSchool<S extends PhPageStudent> extends PhCompareSchool<S> implements OrderQuoteSchool {
  constructor(private readonly quotePricing: CiaQuotePricing, private readonly order: OrderSchoolOptions<S>) {
    super({
      id: order.id,
      tag: order.tag,
      name: order.name,
      city: order.city,
      location: order.city,
      pagePath: '',
      pricing: quotePricing,
      createStudent: () => order.createQuote(quotePricing).students[0],
      applyConditions: order.applyConditions,
      goals: {},
    } satisfies PhCompareSchoolOptions<S>);
  }

  override get courses(): CompareCourseOption[] {
    const listed = super.courses;
    return this.order.extraCourses?.length ? [...listed, ...this.order.extraCourses] : listed;
  }

  priceGroup(members: readonly OrderGroupMember[]): Array<{ result: CompareSchoolResult; error?: string }> {
    const quote = this.order.createQuote(this.quotePricing);
    if (members.length > 1) {
      quote.studentCount = members.length;
      quote.setQuoteMode('group');
    }
    const students = quote.activeStudents;
    // Role and age first: a CIEC role or age refits the student's course, which the order's own course then replaces.
    const missing = this.order.prepareMembers?.(students, members) ?? [];
    members.forEach((member, index) => {
      const student = students[index];
      const { weeks, startDate } = member.conditions;
      student.quotePlan.courses = [{ id: 1, optionId: member.courseId, weeks, startDate }];
      student.quotePlan.rooms = [{ id: 2, optionId: member.roomId, weeks, startDate }];
      this.order.applyConditions(student, member.conditions);
      student.returningStudent = member.returning;
    });
    return students.map((student, index) => ({ result: this.read(student), error: missing[index] || undefined }));
  }

  private read(student: S): CompareSchoolResult {
    const plan = student.quotePlan;
    const course = this.courses.find((item) => item.id === plan.courses[0]?.optionId);
    const room = this.quotePricing.roomFees.find((item) => item.id === plan.rooms[0]?.optionId);
    const extra = student.extraPaymentNote ?? '';
    return {
      courseName: course?.name ?? '',
      courseSchedule: course?.schedule ?? '',
      roomName: room?.name ?? '',
      error: student.quoteError,
      tuition: student.tuition,
      accommodation: student.accommodation,
      registration: student.registration,
      discount: student.promotionDiscountTotal,
      discountNames: student.discountNames,
      surcharge: student.seasonalSurcharge,
      schoolTotal: student.quoteUsd,
      localTotal: student.localFees.reduce((sum, fee) => sum + fee.total, 0),
      notes: extra ? [extra] : [],
    };
  }
}

/**
 * CIEC asks each person's role and a child's age (its page's 身份 and 孩子抵达时年龄); the order answers them: a parent course,
 * or 不上课 for an adult, is a 家长; everyone else is a child, unaccompanied when the order has no 家长; a child's age at
 * arrival comes from the birth date (student profile or 同行人), without which CIEC cannot be priced.
 */
function ciecRolesAndAges(students: readonly CiecPageStudent[], members: readonly OrderGroupMember[]): string[] {
  const guardian = members.map((member) => CIEC_GUARDIAN_COURSE_IDS.includes(member.courseId)
    || (member.courseId === CIEC_NO_CLASS_ID && member.conditions.ageGroup === 'adult'));
  const accompanied = guardian.some(Boolean);
  return members.map((member, index) => {
    const student = students[index];
    if (guardian[index]) {
      student.role = 'guardian';
      return '';
    }
    student.role = accompanied ? 'child' : 'solo';
    const age = ciecChildAge(member.birthDate, member.conditions.startDate);
    if (age == null) return 'CIEC 按孩子到校时的年龄算价：请填这位学生的出生日期（主学生在学生档案里填，同行人在同行人一栏填）。';
    student.childAge = age;
    return '';
  });
}

function ciecChildAge(birthDate: string | undefined, startDate: string): CiecChildAge | null {
  const birth = birthDate ? new Date(`${birthDate.slice(0, 10)}T00:00:00`) : null;
  const start = new Date(`${startDate}T00:00:00`);
  if (!birth || Number.isNaN(birth.getTime()) || Number.isNaN(start.getTime()) || birth > start) return null;
  let months = (start.getFullYear() - birth.getFullYear()) * 12 + start.getMonth() - birth.getMonth();
  if (start.getDate() < birth.getDate()) months -= 1;
  if (months <= 24) return 'm24';
  if (months <= 47) return 'm47';
  return Math.min(17, Math.max(4, Math.floor(months / 12)));
}

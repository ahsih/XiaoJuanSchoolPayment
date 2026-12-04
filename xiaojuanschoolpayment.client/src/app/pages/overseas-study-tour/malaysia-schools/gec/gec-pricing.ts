// GEC (Global English Centre, Kota Kinabalu, Malaysia) prices, copied line by line from the school's
// "GEC Price List.pdf" (agent marketing pack, file dated 2026-04-30) and the school's course-offer notice to agents
// (forwarded by the user on 2026-11-30). Price details follow the school's files (user rule 2026-11-30); only where the
// school's list has no price, the user's rules apply (stay lengths of 5, 7, 9, 11 and 13–23 weeks, 6-year-olds). Every
// amount is in US dollars. Source record: docs/gec-source-2026-11-30.md.
// Pure data module (mini program compatible): no Angular, DOM, storage or regex lookbehind.

/** The week columns of the school's price list. Other durations are not on the list. */
export const GEC_PRICE_WEEKS = [1, 2, 3, 4, 6, 8, 10, 12, 24] as const;

export type GecCourseId = 'iep' | 'ielts' | 'toefl' | 'children' | 'young-learners' | 'volunteer' | 'internship';

export interface GecCourse {
  id: GecCourseId;
  name: string;
  shortName: string;
  englishName: string;
  /** Registration and enrolment fee (one-time). */
  registration: number;
  /** Price per week; the price list is this rate times the weeks for every listed column. */
  weekly: number;
  /** The price list row, one amount per GEC_PRICE_WEEKS column. */
  listed: number[];
  /** Weekly class hours from the school's course sheet (Monday to Friday). */
  hoursPerWeek: number;
  /** Who the course is for, as the school's materials say. */
  who: string;
}

function row(weekly: number): number[] {
  return GEC_PRICE_WEEKS.map(weeks => weekly * weeks);
}

export const GEC_COURSES: GecCourse[] = [
  {
    id: 'iep', name: '国际英语课程（IEP）', shortName: 'IEP', englishName: 'International English Program',
    registration: 300, weekly: 280, listed: row(280), hoursPerWeek: 25, who: '13岁以上，零基础到高级',
  },
  {
    id: 'ielts', name: '雅思备考', shortName: '雅思', englishName: 'IELTS Preparation',
    registration: 300, weekly: 310, listed: row(310), hoursPerWeek: 30, who: '建议中高级以上',
  },
  {
    id: 'toefl', name: '托福备考', shortName: '托福', englishName: 'TOEFL Preparation',
    registration: 300, weekly: 310, listed: row(310), hoursPerWeek: 30, who: '建议中高级以上',
  },
  {
    id: 'children', name: '儿童英语', shortName: '儿童英语', englishName: 'English for Children',
    registration: 300, weekly: 280, listed: row(280), hoursPerWeek: 25, who: '7–12岁（6岁也可以读）',
  },
  {
    id: 'young-learners', name: '幼儿英语（Young Learners）', shortName: '幼儿英语', englishName: 'Young Learners',
    registration: 250, weekly: 150, listed: row(150), hoursPerWeek: 25, who: '2–5岁（6岁也可以读）',
  },
  {
    // English classes Monday to Friday, 25 hours a week, Beginner to Advanced, plus volunteer activities the school
    // organises (the school's website page "English and Volunteer", read 2026-12-04). Usually 18 and over; 15–17 only
    // after a consultant asks the school (user, 2026-12-04). Usually 18 and over for the internship too, which 15–17
    // may apply for through a consultant (user, 2026-12-04).
    id: 'volunteer', name: '英语＋志愿者', shortName: '英语＋志愿者', englishName: 'English and Volunteer',
    registration: 300, weekly: 280, listed: row(280), hoursPerWeek: 25, who: '一般18岁以上，零基础到高级',
  },
  {
    // Booked only together with an English course, with no second registration fee (the price list's own 300 is not
    // charged); usually after the course (4 weeks of classes, then 4 of internship), sometimes on weekends during it
    // (school, WeChat 2026-12-04). The 50 a week is the school's list and its WeChat answer, but the fee depends on the
    // type of work and may be charged by the week, the weekend or otherwise (user, 2026-12-04): the page shows no
    // amount, and the quote takes the whole fee a signed-in consultant confirmed with the school, without the 15%.
    id: 'internship', name: '实习／工作体验', shortName: '实习', englishName: 'Work Experience / Internship',
    registration: 300, weekly: 50, listed: row(50), hoursPerWeek: 0, who: '和英语课同时报',
  },
];

/** Longest course the price list prices. */
export const GEC_MAX_COURSE_WEEKS = 24;

export type GecStayId = 'gec-hotel' | 'tune' | 'courtyard' | 'homestay' | 'bay-studio' | 'bay-2br' | 'jq';

export interface GecStay {
  id: GecStayId;
  name: string;
  englishName: string;
  /** Deposit collected in cash at check-in, refundable when the key is returned and the room is in order. */
  deposit: number;
  /**
   * The same deposit in ringgit where a school file gives it: 150 for the 50-dollar stays (pre-departure booklet,
   * 2025-08-15) and 400 for JQ Apartments (a 2026-11 invoice). K Avenue and Courtyard have no ringgit amount.
   */
  depositRinggit?: number;
  /** One amount per GEC_PRICE_WEEKS column; null where the price list shows "-". */
  listed: Array<number | null>;
}

export const GEC_STAYS: GecStay[] = [
  { id: 'gec-hotel', name: 'GEC学生酒店', englishName: 'GEC Hotel', deposit: 50, depositRinggit: 150, listed: [150, 280, 410, 350, 610, 700, 960, 1050, 2100] },
  { id: 'tune', name: 'Tune酒店', englishName: 'Tune Hotel', deposit: 50, depositRinggit: 150, listed: [170, 320, 470, 450, 770, 900, 1220, 1350, 2700] },
  { id: 'courtyard', name: 'Courtyard酒店', englishName: 'Courtyard Hotel', deposit: 100, listed: [null, null, null, 700, null, 1400, null, 2100, 4200] },
  { id: 'homestay', name: '寄宿家庭', englishName: 'Homestay', deposit: 50, depositRinggit: 150, listed: [190, 370, 550, 500, 860, 1000, 1360, 1500, 3000] },
  { id: 'bay-studio', name: 'K Avenue一居室公寓', englishName: 'Bay Suite Studio Apartment (1 Bedroom)', deposit: 100, listed: [250, 500, 750, 950, 1450, 1900, 2400, 2850, 5700] },
  { id: 'bay-2br', name: 'K Avenue两居室公寓', englishName: 'Bay Suite 2 Bedroom Apartment (2 Bedrooms)', deposit: 100, listed: [350, 700, 1050, 1200, 1900, 2400, 3100, 3600, 7200] },
  { id: 'jq', name: 'JQ两居室公寓', englishName: 'JQ Apartments (2 Bedrooms)', deposit: 100, depositRinggit: 400, listed: [450, 900, 1350, 1500, 2400, 3000, 3900, 4500, 9000] },
];

/** Longest stay the calculator prices (the price list's last column). */
export const GEC_MAX_STAY_WEEKS = 24;

/** The 4-week price of a stay (every stay has one). */
export function gecStayFourWeeks(stay: GecStay): number {
  return stay.listed[(GEC_PRICE_WEEKS as readonly number[]).indexOf(4)]!;
}

/**
 * How a stay length is priced: 'listed' when the price list has the column; 'average' for a length the list has no
 * column for (5, 7, 9, 11, 13–23 weeks), at the 4-week price's weekly average times the weeks (user rule 2026-11-30;
 * the listed 8, 12 and 24-week prices follow exactly this rate); null when it cannot be booked. A stay the list marks
 * "-" in some columns (Courtyard Hotel: only 4, 8, 12 and 24 weeks) is booked only for its listed lengths.
 */
export function gecStayBasis(stay: GecStay, weeks: number): 'listed' | 'average' | null {
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > GEC_MAX_STAY_WEEKS) return null;
  const index = (GEC_PRICE_WEEKS as readonly number[]).indexOf(weeks);
  if (index >= 0) return stay.listed[index] === null ? null : 'listed';
  if (stay.listed.some(value => value === null)) return null;
  return weeks > 4 ? 'average' : null;
}

/** Price of a stay in whole US dollars (a 4-week average is rounded to the dollar), or null when it cannot be booked. */
export function gecStayPrice(stay: GecStay, weeks: number): number | null {
  const basis = gecStayBasis(stay, weeks);
  if (basis === 'listed') return stay.listed[(GEC_PRICE_WEEKS as readonly number[]).indexOf(weeks)];
  if (basis === 'average') return Math.round(gecStayFourWeeks(stay) / 4 * weeks);
  return null;
}

/** Every stay length (in weeks) that can be booked. */
export function gecStayWeeks(stay: GecStay): number[] {
  return Array.from({ length: GEC_MAX_STAY_WEEKS }, (_, index) => index + 1).filter(weeks => gecStayBasis(stay, weeks) !== null);
}

export const GEC_FEES = {
  /** Standard fees. */
  textbooks: 75,
  airportTransfer: 75,
  /** Additional fees. */
  extraTextbooks: 30,
  toursMin: 5,
  toursMax: 150,
  lunchWeekly: 30,
  /** Lunch is compulsory under this age. */
  lunchCompulsoryUnder: 17,
  /**
   * GEC bus to school and back, per week (Monday to Friday), from the Jesselton Quay or the K Avenue
   * pick-up point. User decision 2026-12-02: follow the Chinese price table (Jesselton Quay 50, K Avenue 100) and offer
   * the bus as an optional weekly fee to JQ and K Avenue residents and to students in their own accommodation. The
   * school's English list says 50 for both routes and that JQ prices include the bus; see docs/gec-source-2026-11-30.md.
   * Tune Hotel's price still includes the daily transport.
   */
  shuttleJesseltonQuayWeekly: 50,
  shuttleBaySuitesWeekly: 100,
  /**
   * Airport transfer (arrival and departure): "Airport Transfers (Family / Group)" 75 dollars for 1–4 people, then
   * 20 dollars for each additional family member. Offered only with GEC-arranged accommodation (pre-departure booklet:
   * students are taken to the accommodation provided by GEC; user 2026-11-30).
   */
  transferIncludedPeople: 4,
  transferExtraPerson: 20,
  /** Largest party the calculator offers. */
  transferMaxParty: 8,
  /** Extra accommodation nights. */
  extraNight: 75,
  /** Courtyard Hotel tourism tax per night, in ringgit, paid by the student at the hotel. */
  courtyardTaxRinggit: 10,
} as const;

export const GEC_VISA_FEES = {
  application3: 250,
  application6: 450,
  medicalExam: 80,
  medicalInsurance: 100,
  extension: 200,
  renewal: 90,
} as const;

/**
 * Course-fee discount from the school's notice "课程优惠价更新" to agents (forwarded 2026-11-30), shown as the
 * 思达启航 discount: 15% off the course fee of every course for students who start on or after 2026-12-01, from
 * 1 week (user confirmed every course, 2026-11-30). No end date was given.
 */
export const GEC_DISCOUNT: { rate: number; startFrom: string; courses: GecCourseId[] } = {
  rate: 0.15,
  startFrom: '2026-12-01',
  // Every course from one week; not the internship, whose fee the consultant confirms (user, 2026-12-04).
  courses: GEC_COURSES.filter(course => course.id !== 'internship').map(course => course.id),
};

/** The discount on a course fee, rounded to the dollar (odd weeks of 310, 150 or 50 a week end in 50 cents). */
export function gecDiscountAmount(tuition: number): number {
  return Math.round(tuition * GEC_DISCOUNT.rate);
}

/**
 * Ages the calculator asks about. Lunch is compulsory under 17 (price list); the course list follows the school's age
 * groups, and a 6-year-old may take English for Children or Young Learners (user decision 2026-11-30).
 */
export type GecAge = 'adult' | 'seventeen' | 'fifteen' | 'teen' | 'child' | 'six' | 'young';

/**
 * English and Volunteer and the internship are usually for students of 18 and over (school). English and Volunteer: a
 * student of 15–17 asks a consultant, who checks with the school, so the calculator offers it only to 'adult'. The
 * internship: 15 and over may apply, a consultant confirms it with the school (user, 2026-12-04), so 15–16 is its own
 * group ('teen' is 13–14).
 */
export const GEC_AGES: Array<{ id: GecAge; name: string; courses: GecCourseId[]; lunchRequired: boolean }> = [
  { id: 'adult', name: '18岁及以上', courses: ['iep', 'ielts', 'toefl', 'volunteer'], lunchRequired: false },
  { id: 'seventeen', name: '17岁', courses: ['iep', 'ielts', 'toefl'], lunchRequired: false },
  { id: 'fifteen', name: '15–16岁', courses: ['iep', 'ielts', 'toefl'], lunchRequired: true },
  { id: 'teen', name: '13–14岁', courses: ['iep', 'ielts', 'toefl'], lunchRequired: true },
  { id: 'child', name: '7–12岁', courses: ['children'], lunchRequired: true },
  { id: 'six', name: '6岁', courses: ['children', 'young-learners'], lunchRequired: true },
  { id: 'young', name: '2–5岁', courses: ['young-learners'], lunchRequired: true },
];

/** Stays where accompanying family members who do not study may stay at no charge (user rule 2026-11-30). */
export const GEC_FAMILY_STAYS: GecStayId[] = ['gec-hotel', 'tune', 'courtyard', 'bay-studio', 'bay-2br', 'jq'];

/** Airport transfer fee for a party travelling together (student included). */
export function gecTransferFee(party: number): number {
  const people = Math.max(1, Math.floor(party));
  return GEC_FEES.airportTransfer + Math.max(0, people - GEC_FEES.transferIncludedPeople) * GEC_FEES.transferExtraPerson;
}

/** Longest internship the calculator prices (the price list's last column). */
export const GEC_MAX_INTERNSHIP_WEEKS = 24;

/** English courses the internship may be added to (user, 2026-12-04). */
export const GEC_INTERNSHIP_COURSES: GecCourseId[] = ['iep', 'ielts', 'toefl'];

/**
 * Ages that may add the internship: 15 and over (user, 2026-12-04: "15岁以上可以申请去实习…需要顾问找学校确认…备注常规
 * 18以上"); under 18 the quote says so.
 */
export const GEC_INTERNSHIP_AGES: GecAge[] = ['adult', 'seventeen', 'fifteen'];

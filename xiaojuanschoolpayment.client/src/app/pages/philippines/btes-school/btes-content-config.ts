// BTES English Academy (宿务): the versioned employee content document. The public page (btes-school.component.ts),
// its quote (btes-page-quote.ts), the local-fee table and the quote image all read the published version of this
// document. Keep it pure data (no Angular, DOM or storage), so the WeChat mini program can bundle it later.
// Sources (school's agency folder, received 2026-11-30; see docs/btes-source-2026-11-30.md): the 2026 price list and
// walk-in price list, the 2026 low-season poster, the 2026 ALL IN ONE poster (updated 2026-10-28), the 2027 ESL
// 全方位课程 poster (2027-CN-1250, 2026-11-01), the extra-night sheet, the 2025 brochure and the 2026 orientation guide.
// Never add the school's address, phone, e-mail, social accounts, bank account or any agency term.
//
// Prices: the 2026 list is the school's latest; no 2027 list has been published, and the 2027 poster's upgrade prices
// equal the 2026 list's differences, so 2027 stays are priced from the 2026 list (the page says so). 1/2/3 weeks are
// 0.40/0.65/0.85 of the four-week price, rounded to whole dollars as on the price list; longer stays are ÷ 4 × weeks.
import type {
  CiaContentConfig,
  CiaCourseContent,
  CiaLocalFeeRule,
  CiaPromotionRule,
  CiaQuoteSettings,
  CiaRoomContent,
} from '../cia-school/cia-content-config';
import { ASSOCIATION_PEAK_POLICY_VERSION, CALA_PEAK_RANGE_2027 } from '../association-peak-surcharge';

/** Deep copy of plain content data. Not structuredClone, which the WeChat mini program runtime lacks. */
const copyJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const BTES_SCHOOL_CODE: CiaContentConfig['schoolCode'] = 'BTES';

/**
 * Raised when saved documents must take a school notice once (cloneBtesContentConfig):
 * 1 = the shared-template catalogue: course schedules by class counts, the 2027 ESL package, walk-in weekly prices,
 * room-type electricity rows and the package periods (2026-11-30).
 */
export const BTES_POLICY_VERSION = 1;

/** A study period as two dates (Sunday arrival, Saturday departure), both inclusive. */
export interface BtesPeriod {
  label: string;
  start: string;
  end: string;
}

/** BTES-only settings the shared quote mapping does not carry; stored in the document's quote settings. */
export interface BtesQuoteExtension {
  policyVersion: number;
  /** Walk-in (走读) course price per week, by course id. */
  walkInWeekly: Record<string, number>;
  /** Course ids that allow only these total weeks (the packages: 4). */
  allowedWeeks: Record<string, number[]>;
  /** The school's low-season study periods: courses and rooms must start and end inside one of them. */
  lowSeasonPeriods: BtesPeriod[];
  /** 3 weeks 25%, 4 weeks and more 30%, three or more students with the same dates 40% (never added together). */
  lowSeasonRates: { threeWeeks: number; fourWeeksPlus: number; group: number; groupMinimum: number };
  /** The 2026 ALL IN ONE: fixed four weeks in a quad room, whole stay inside this period. */
  allInOnePeriod: BtesPeriod;
  /** The 2027 ESL package: four weeks, whole stay inside one of these periods. */
  package2027Periods: BtesPeriod[];
  /** The 2027 package's room upgrades per four weeks; a room not listed cannot be booked with the package. */
  package2027RoomSupplements: Record<string, number>;
  /** Unaccompanied students aged 8–17: dollars per started four course weeks. */
  minorCareFeePer4Weeks: number;
}

export type BtesQuoteSettings = CiaQuoteSettings & { btes?: BtesQuoteExtension };

export const BTES_SIDA_RULE_ID = 'sida-95';
export const BTES_LOW_SEASON_RULE_ID = 'btes-low-season';
export const BTES_GROUP_RULE_ID = 'btes-low-season-group';
export const BTES_ALL_IN_ONE_RULE_ID = 'btes-all-in-one-2026';
export const BTES_PACKAGE_2027_RULE_ID = 'btes-esl-2027';
export const BTES_RETURNING_RULE_ID = 'btes-returning-registration';

export const BTES_WALK_IN_ROOM_ID = 'walk-in';
export const BTES_DORM_ROOM_IDS: readonly string[] = ['single', 'double', 'triple', 'quad'];
export const BTES_ALL_IN_ONE_COURSE_ID = 'all-in-one-2026';
export const BTES_PACKAGE_2027_COURSE_IDS: readonly string[] = ['esl-2027', 'esl-2027-speak-more', 'esl-2027-talkative', 'esl-2027-ielts'];
export const BTES_PACKAGE_COURSE_IDS: readonly string[] = [BTES_ALL_IN_ONE_COURSE_ID, ...BTES_PACKAGE_2027_COURSE_IDS];
export const BTES_JUNIOR_COURSE_IDS: readonly string[] = ['junior-5-9', 'junior-10-14'];
export const BTES_PARENT_COURSE_ID = 'parents';
/** Courses the price list offers without a single room (N/A on the list). */
export const BTES_NO_SINGLE_COURSE_IDS: readonly string[] = ['junior-5-9', BTES_PARENT_COURSE_ID];
export const BTES_IELTS_COURSE_IDS: readonly string[] = ['pre-ielts', 'ielts', 'esl-2027-ielts'];
export const BTES_TOEIC_COURSE_IDS: readonly string[] = ['pre-toeic', 'toeic'];

/** Room-type electricity rows of the local-fee list, by room id. */
export const BTES_ELECTRICITY_FEE_IDS: Readonly<Record<string, string>> = {
  single: 'electricity-single', double: 'electricity-double', triple: 'electricity-triple', quad: 'electricity-quad',
};

/** First-four-week textbook budget per course type: 1 week 1,000, 2 weeks 1,400, 3 weeks 1,700, 4 weeks and more 2,000. */
export const BTES_TEXTBOOK_STEPS: readonly number[] = [1000, 1400, 1700, 2000];

const course = (
  id: string, name: string, tuition: number, schedule: string, suitable: string, note: string, sortOrder: number,
  minimumWeeks?: number,
): CiaCourseContent => ({
  id, name, tuition, tuition2027: tuition, schedule, suitable, note, enabled: true, sortOrder,
  ...(minimumWeeks ? { minimumWeeks } : {}),
});

const room = (
  id: string, name: string, label: string, group: string, fee: number, note: string, sortOrder: number,
  location: CiaRoomContent['location'] = '校内',
): CiaRoomContent => ({ id, name, label, code: id.toUpperCase(), location, group, fee, note, enabled: true, sortOrder });

const fee = (value: Omit<CiaLocalFeeRule, 'currency' | 'enabled'>): CiaLocalFeeRule => ({
  ...value, currency: 'PHP', enabled: true,
});

const promotion = (value: Partial<CiaPromotionRule> & Pick<CiaPromotionRule, 'id' | 'name' | 'description' | 'sortOrder'>): CiaPromotionRule => ({
  enabled: true,
  priority: (value.sortOrder + 1) * 10,
  stackable: false,
  newStudentsOnly: false,
  discountType: 'none',
  discountValue: 0,
  appliesTo: 'tuition-and-accommodation',
  waiveRegistration: false,
  minimumCourseWeeks: 0,
  minimumAccommodationWeeks: 0,
  coverageTarget: 'none',
  ...value,
});

const PACKAGE_2027_NOTE = '2027/02/07–06/12或2027/08/29–2028/01/15期间完整就学4周；含四人房住宿、三餐、注册费和学杂费。';

// Class counts per day only (user rule 2026-11-21): the school sets subjects and teachers after the level test.
// One-to-one and group counts from the 2025 brochure; every class is 45 minutes.
const createCourses = (): CiaCourseContent[] => [
  course('chill', 'Chill 轻松英语', 740, '每天4节一对一', '想留出较多自由时间、远程工作或陪孩子来的成人', '课少、自由时间多。', 0),
  course('speak-up', 'Speak Up 标准英语', 800, '每天4节一对一 + 4节小组课', '第一次来菲律宾、想兼顾一对一和小组课的学生', '一对一和小组课兼顾的标准课程。', 1),
  course('speak-more', 'Speak More 加强英语', 900, '每天6节一对一 + 2节小组课', '想多上一对一的学生', '比Speak Up每天多2节一对一。', 2),
  course('talkative', 'Talkative 全一对一', 1000, '每天8节一对一', '想短期集中提高、全部上一对一的成人', '一对一最多的课程。', 3),
  course('junior-10-14', 'Junior 青少年英语（10–14岁）', 900, '每天4节一对一 + 4节小组课', '10–14岁的学生', '按年龄分班，课堂以互动为主。', 4),
  course('junior-5-9', 'Junior 儿童英语（5–9岁）', 900, '每天4节一对一 + 4节小组课', '5–9岁的孩子', '不能住单人房；5–7岁须由家长或监护人同行。', 5),
  course(BTES_PARENT_COURSE_ID, 'Parents 家长英语', 740, '每天4节一对一', '陪孩子来读书、自己也想上课的家长', '仅限陪读家长；不能住单人房。', 6),
  course('pre-toeic', 'Pre-TOEIC 托业预备班', 980, '每天4节托业一对一 + 4节ESL小组课', '托业成绩还没达到正规班要求的学生', '先补基础，再进入托业正规班。', 7),
  course('toeic', 'TOEIC 托业正规班', 980, '每天4节托业一对一 + 2节大班课 + 2节考题讲解课', '准备托业考试、已有一定基础的学生', '入学门槛托业500分；须报4周以上。', 8, 4),
  course('pre-ielts', 'Pre-IELTS 雅思预备班', 980, '每天4节雅思一对一 + 4节ESL小组课', '雅思基础还不够正规班要求的学生', '先补基础，再进入雅思正规班。', 9),
  course('ielts', 'IELTS 雅思正规班', 980, '每天4节雅思一对一 + 2节小组课 + 2节考题讲解课', '准备雅思考试、已有一定基础的学生', '入学门槛雅思4.0；须报4周以上。', 10, 4),
  course('business', 'Business 商务英语', 980, '每天5节一对一 + 3节小组课', '工作中要用英语沟通的成人', '须报4周以上。', 11, 4),
  course(BTES_ALL_IN_ONE_COURSE_ID, 'ALL IN ONE 四周全包套餐（2026）', 1000, '每天4节一对一 + 2节小组课', '2027/01/16前完整就学4周、住四人房的学生', '2026/08/23–2027/01/16期间完整就学4周；含四人房住宿、注册费和SSP等学杂费，电费另付。', 12, 4),
  course('esl-2027', 'ESL 全方位课程（2027套餐）', 1250, '每天4节一对一 + 2节小组课', '2027年淡季来读4周、住四人房的学生', PACKAGE_2027_NOTE, 13, 4),
  course('esl-2027-speak-more', 'ESL 全方位课程·升级Speak More（2027套餐）', 1410, '每天6节一对一 + 2节小组课', '2027年淡季来读4周、想多上一对一的学生', `升级每4周加160美元。${PACKAGE_2027_NOTE}`, 14, 4),
  course('esl-2027-talkative', 'ESL 全方位课程·升级Talkative（2027套餐）', 1510, '每天8节一对一', '2027年淡季来读4周、想全部上一对一的学生', `升级每4周加260美元。${PACKAGE_2027_NOTE}`, 15, 4),
  course('esl-2027-ielts', 'ESL 全方位课程·升级IELTS（2027套餐）', 1490, '每天4节雅思一对一 + 2节小组课 + 2节考题讲解课', '2027年淡季来读4周、准备雅思的学生', `升级每4周加240美元；雅思课程的入学要求按学校规定。${PACKAGE_2027_NOTE}`, 16, 4),
];

const createRooms = (): CiaRoomContent[] => [
  room('single', '单人房', '单人房', '校内宿舍', 1000, '一人一间。', 0),
  room('double', '双人房', '双人房', '校内宿舍', 800, '两人一间。', 1),
  room('triple', '三人房', '三人房', '校内宿舍', 750, '三人一间，房内有一张上下铺。', 2),
  room('quad', '四人房', '四人房', '校内宿舍', 650, '四人一间，两张上下铺；费用最低。', 3),
  room(BTES_WALK_IN_ROOM_ID, '走读（不住宿）', '走读', '走读', 0, '只到学校上课，不住学校宿舍；课程按走读每周学费计算。', 4, '校外'),
];

const WALK_IN_WEEKLY: Record<string, number> = {
  chill: 230, 'speak-up': 250, 'speak-more': 280, talkative: 315, 'junior-10-14': 280, 'junior-5-9': 280, parents: 230,
  'pre-toeic': 310, toeic: 310, 'pre-ielts': 310, ielts: 310, business: 310,
};

const createLocalFees = (): CiaLocalFeeRule[] => [
  fee({
    id: 'visa', name: '签证续签', amount: 5130, rates: [5130, 6400, 4430],
    billingRule: 'visa-extension-schedule', waiveForLongTermVisa: true, includeInTotal: true,
    note: '学校表：第一次续签5,130比索，第二次6,400比索，之后每次4,430比索；按每位学生的签证和停留时间预估，以实际办理为准。',
    sortOrder: 0,
  }),
  fee({ id: 'ssp', name: 'SSP特殊学习许可', amount: 7800, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '每6个月一次；停留超过6个月要再办一次。换学校通常要重新办理。', sortOrder: 1 }),
  fee({ id: 'ssp-e-card', name: 'SSP E-CARD', amount: 4500, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '与SSP一起办理，只收一次。', sortOrder: 2 }),
  fee({ id: 'acr', name: 'ACR I-CARD 外国人身份证', amount: 4000, billingRule: 'first-visa-extension', waiveForLongTermVisa: true, includeInTotal: true, note: '第一次签证续签时办理一次（30天签证第5周起，59天签证第9周起）。', sortOrder: 3 }),
  fee({ id: 'student-id', name: '学生证', amount: 300, billingRule: 'once', includeInTotal: true, note: '一次性费用。', sortOrder: 4 }),
  fee({ id: 'books', name: '教材费', amount: 2000, billingRule: 'per-course-period', includeInTotal: true, note: '每种课程前4周的教材：1周1,000、2周1,400、3周1,700、4周2,000比索；第5周起按实际购买，每本约250–500比索。', sortOrder: 5 }),
  fee({ id: 'water', name: '水费', amount: 300, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: '住校期间每周收取；走读不收。', sortOrder: 6 }),
  fee({ id: 'maintenance', name: '宿舍管理费', amount: 500, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: '住校期间每周收取；走读不收。', sortOrder: 7 }),
  fee({ id: 'electricity-single', name: '电费（单人房）', amount: 500, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: '每周基本电费；每周用电超过20度的部分每度另收25比索。', sortOrder: 8 }),
  fee({ id: 'electricity-double', name: '电费（双人房）', amount: 400, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: '每周基本电费；每周用电超过20度的部分每度另收25比索。', sortOrder: 9 }),
  fee({ id: 'electricity-triple', name: '电费（三人房）', amount: 300, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: '每周基本电费；每周用电超过20度的部分每度另收25比索。', sortOrder: 10 }),
  fee({ id: 'electricity-quad', name: '电费（四人房）', amount: 200, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: '每周基本电费；每周用电超过20度的部分每度另收25比索。', sortOrder: 11 }),
  fee({ id: 'ecc', name: '离境清关（ECC）', amount: 700, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '在菲律宾停留超过6个月时办理。', sortOrder: 12 }),
  fee({ id: 'deposit', name: '押金（可退）', amount: 2000, billingRule: 'optional', includeInTotal: false, multiplyByStudents: true, note: '入学时缴纳，扣除超额电费或损坏赔偿后在毕业前退还。', sortOrder: 13 }),
  fee({ id: 'pickup', name: '宿务机场接机', amount: 1200, secondaryAmount: 1500, secondaryLabel: '平日', billingRule: 'optional', includeInTotal: false, multiplyByStudents: true, note: '每人：周末1,200比索，平日1,500比索。', sortOrder: 14 }),
  fee({ id: 'send-off', name: '送机', amount: 1500, billingRule: 'optional', includeInTotal: false, multiplyByStudents: true, note: '每人1,500比索。', sortOrder: 15 }),
];

const createPromotions = (): CiaPromotionRule[] => [
  promotion({
    id: BTES_LOW_SEASON_RULE_ID, name: 'BTES淡季优惠', sortOrder: 0, discountType: 'percentage', discountValue: 30, ruleKind: 'btes-low-season',
    description: '课程和住宿都在2026/08/23–2027/01/16之间：个人3周课程费和住宿费减25%，4周以上减30%；套餐不参加',
    coverageStart: '2026-08-23', coverageEnd: '2027-01-16',
  }),
  promotion({
    id: BTES_GROUP_RULE_ID, name: 'BTES淡季团体优惠', sortOrder: 1, discountType: 'percentage', discountValue: 40, ruleKind: 'btes-low-season-group',
    description: '3人以上一起报名、同一天入学并同一天结业，课程和住宿都在淡季期间：课程费和住宿费减40%；不和个人淡季优惠叠加',
    coverageStart: '2026-08-23', coverageEnd: '2027-01-16',
  }),
  promotion({
    id: BTES_SIDA_RULE_ID, name: '思达启航95折', sortOrder: 2, discountType: 'percentage', discountValue: 5, ruleKind: 'btes-sida-95',
    description: '课程费和住宿费减去学校优惠后再打95折；注册费、未成年人管理费、旺季附加费和比索学杂费不打折；套餐不打折',
  }),
  promotion({
    id: BTES_ALL_IN_ONE_RULE_ID, name: 'ALL IN ONE四周全包套餐（2026）', sortOrder: 3, ruleKind: 'btes-all-in-one',
    description: '4周1,000美元：每天4节一对一 + 2节小组课、四人房、注册费和SSP、SSP E-CARD、学生证、宿舍管理费、水费、4周教材；电费另付',
    coverageStart: '2026-08-23', coverageEnd: '2027-01-16',
  }),
  promotion({
    id: BTES_PACKAGE_2027_RULE_ID, name: 'ESL全方位课程（2027套餐）', sortOrder: 4, ruleKind: 'btes-package-2027',
    description: '4周1,250美元：每天4节一对一 + 2节小组课、四人房、三餐（每周两次打扫和洗衣）、注册费和学杂费；签证续签、ACR I-CARD、超额电费和接机另付',
    coverageStart: '2027-02-07', coverageEnd: '2028-01-15',
  }),
  promotion({
    id: BTES_RETURNING_RULE_ID, name: '老学员免注册费', sortOrder: 5, appliesTo: 'school-total', waiveRegistration: true,
    description: '老学员返校免收注册费。',
  }),
];

const LOCAL_FEE_INTRO = '以下费用到校后用比索现金缴纳，仅供准备现金参考。签证按每位学生选择的签证和停留时间预估；水费、宿舍管理费和电费按住宿周数收取，走读不收；教材按每种课程的周数预估。押金、接送机另付，不计入合计。';

/** The company's own lines on the quote image, the same for every school (CIA's wording). */
const ALUMNI_BENEFIT_TEXT = '老学员结业后可享线上一对一英语课程专属优惠，留学爱尔兰及欧美英语学校专属奖学金和优惠。';

export const createBtesQuoteExtension = (): BtesQuoteExtension => ({
  policyVersion: BTES_POLICY_VERSION,
  walkInWeekly: { ...WALK_IN_WEEKLY },
  // Business has no maximum (user decision 2026-11-30: the brochure sets none), only its 4-week minimum.
  allowedWeeks: Object.fromEntries(BTES_PACKAGE_COURSE_IDS.map(id => [id, [4]])),
  lowSeasonPeriods: [
    { label: '2026年第一段淡季', start: '2026-01-30', end: '2026-06-13' },
    { label: '2026–2027年淡季', start: '2026-08-23', end: '2027-01-16' },
  ],
  lowSeasonRates: { threeWeeks: 25, fourWeeksPlus: 30, group: 40, groupMinimum: 3 },
  allInOnePeriod: { label: 'ALL IN ONE就学期间', start: '2026-08-23', end: '2027-01-16' },
  package2027Periods: [
    { label: '2027年第一段淡季', start: '2027-02-07', end: '2027-06-12' },
    { label: '2027–2028年淡季', start: '2027-08-29', end: '2028-01-15' },
  ],
  package2027RoomSupplements: { quad: 0, double: 150, single: 350 },
  minorCareFeePer4Weeks: 100,
});

export const createDefaultBtesContentConfig = (): CiaContentConfig => ({
  schemaVersion: 1,
  schoolCode: BTES_SCHOOL_CODE,
  courses: createCourses(),
  rooms: createRooms(),
  localFees: createLocalFees(),
  quoteSettings: {
    registrationFee: 100,
    futurePriceRegistrationStart: '', futurePriceArrivalStart: '',
    shortStayRatios: { '1': 0.4, '2': 0.65, '3': 0.85 },
    peakSeasonFeePerWeek: 60,
    peakSeasonRanges: [{ id: 'btes-peak-2027', label: '2027暑期旺季', start: CALA_PEAK_RANGE_2027.start, end: CALA_PEAK_RANGE_2027.end, enabled: true }],
    peakSeasonPolicyVersion: ASSOCIATION_PEAK_POLICY_VERSION,
    promotions: createPromotions(),
    localFeeIntro: LOCAL_FEE_INTRO,
    courseTableTitle: 'BTES 4周课程费',
    courseTableNote: '2026年价目表（学校尚未公布2027年价目表，2027年入学暂按此价格计算，以学校确认为准）。课程费按4周计算，不含住宿；1–3周按4周价的40%／65%／85%，4周以上按4周价÷4×周数。走读按走读每周学费计算。',
    groupClassNote: '每节课45分钟；小组课的人数和老师由学校安排。',
    roomTableTitle: 'BTES 4周住宿费',
    roomTableNote: '每人价格，含三餐；全部是校内宿舍，周日入住、周六退房。',
    stayPolicyTitle: 'BTES 入住与退房',
    stayPolicies: [
      { label: '入住', value: '周日14:00后', note: '周一上午分级测试和新生说明会。' },
      { label: '退房', value: '周六12:00前', note: '订机票前请先确认日期。' },
      { label: '提前入住或延住', value: '按晚另付，视空房而定', note: '见下方额外住宿费用；含餐、宿舍管理费和电费。' },
    ],
    extraNightRates: [
      { label: '单人房', amount: 2000 },
      { label: '双人房', amount: 1800 },
      { label: '三人房', amount: 1500 },
      { label: '四人房', amount: 1500 },
    ],
    btes: createBtesQuoteExtension(),
  } as BtesQuoteSettings,
  quoteImageSettings: {
    paymentSectionTitle: '学校费用明细',
    paymentNotes: { registration: '一次性费用，老学员返校免费', course: '', accommodation: '', promotion: '' },
    localFeeSectionTitle: '到校后学杂费明细',
    localFeeIntro: LOCAL_FEE_INTRO,
    localFeeNotes: {},
    serviceSectionTitle: '为什么选择思达启航？',
    benefits: [
      { title: '0中介费', text: '学校合作价格，不额外加收服务费' },
      { title: '价格保护', text: '同条件可比价，核实更低价退差价' },
      { title: '全程报名协助', text: '选校、签证、付款及行前指导' },
      { title: '海外驻点售后', text: '学习期间持续跟进，问题有人协助' },
    ],
    serviceLocations: ['深圳总部', '菲律宾驻点', '欧洲驻点'],
    alumniBenefitTitle: '老学员专属优惠',
    alumniBenefitText: ALUMNI_BENEFIT_TEXT,
    noteSectionTitle: '报价说明',
    footerNotes: ['到校费用、签证与教材按实际发生和学校最新政策确认。', '最终以学校价格、空房及优惠确认为准。'],
  },
  media: [],
});

/** A BTES content document (default or published revision). */
export function isBtesContentConfig(value: unknown): value is CiaContentConfig {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === BTES_SCHOOL_CODE
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions)
    && !!content.quoteImageSettings;
}

/**
 * Version 1: the older BTES document (remaining-content-config) carried subject-by-subject course text, one
 * electricity row and no 2027 package, so the catalogue, local fees and quote settings are replaced once. Media and
 * edited image lines stay.
 */
function upgradeToVersion1(clone: CiaContentConfig, defaults: CiaContentConfig): void {
  clone.courses = copyJson(defaults.courses);
  clone.rooms = copyJson(defaults.rooms);
  clone.localFees = copyJson(defaults.localFees);
  const saved = clone.quoteSettings;
  clone.quoteSettings = copyJson(defaults.quoteSettings);
  // Keep the registration fee only if someone set a different one on purpose.
  if (typeof saved?.registrationFee === 'number' && saved.registrationFee !== 100) clone.quoteSettings.registrationFee = saved.registrationFee;
  const image = clone.quoteImageSettings;
  if (image) {
    image.localFeeIntro = defaults.quoteImageSettings.localFeeIntro;
    image.paymentNotes = copyJson(defaults.quoteImageSettings.paymentNotes);
    image.localFeeNotes = {};
    // The offer lines carry their own dynamic notes (dates, weeks, rates); a saved empty note would hide them.
    image.promotionNotes = {};
    image.supplementalFeeNotes = {};
    image.footerNotes = copyJson(defaults.quoteImageSettings.footerNotes);
  }
}

/** Fills a saved or previewed document up to the current schema; returns a copy. */
export const cloneBtesContentConfig = (value: CiaContentConfig): CiaContentConfig => {
  const defaults = createDefaultBtesContentConfig();
  const clone = copyJson(value);
  clone.quoteImageSettings ??= copyJson(defaults.quoteImageSettings);
  if (!clone.quoteSettings || ((clone.quoteSettings as BtesQuoteSettings).btes?.policyVersion ?? 0) < BTES_POLICY_VERSION) {
    upgradeToVersion1(clone, defaults);
  }
  clone.courses ??= copyJson(defaults.courses);
  clone.rooms ??= copyJson(defaults.rooms);
  clone.localFees ??= copyJson(defaults.localFees);
  const settings = clone.quoteSettings as BtesQuoteSettings;
  const extension = defaults.quoteSettings as BtesQuoteSettings;
  settings.shortStayRatios ??= { ...defaults.quoteSettings.shortStayRatios };
  settings.peakSeasonRanges ??= copyJson(defaults.quoteSettings.peakSeasonRanges);
  settings.promotions ??= copyJson(defaults.quoteSettings.promotions);
  settings.stayPolicies ??= copyJson(defaults.quoteSettings.stayPolicies);
  settings.extraNightRates ??= copyJson(defaults.quoteSettings.extraNightRates);
  // A saved document keeps its own BTES settings; missing keys come from the defaults.
  settings.btes = { ...copyJson(extension.btes as BtesQuoteExtension), ...(settings.btes ?? {}), policyVersion: BTES_POLICY_VERSION };
  const image = clone.quoteImageSettings;
  image.paymentNotes ??= copyJson(defaults.quoteImageSettings.paymentNotes);
  image.localFeeNotes ??= {};
  image.benefits ??= copyJson(defaults.quoteImageSettings.benefits);
  image.footerNotes ??= copyJson(defaults.quoteImageSettings.footerNotes);
  clone.media ??= [];
  return clone;
};

/** The BTES settings of a cloned document. */
export const btesQuoteExtension = (content: CiaContentConfig): BtesQuoteExtension =>
  (content.quoteSettings as BtesQuoteSettings).btes ?? createBtesQuoteExtension();

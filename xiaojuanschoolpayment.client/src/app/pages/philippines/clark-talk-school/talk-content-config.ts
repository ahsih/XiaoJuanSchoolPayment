// Clark TALK Academy's versioned content document: courses, rooms, local fees and quote-image copy. The public page
// (talk-school-page.component.ts), its calculator (talk-page-quote.ts), the local-fee table and the quote image all
// read the published version of this document. Keep it pure data (no Angular, DOM or storage).
// Source: the school's price list "Updated 2026 Sep" (school Drive, received 2026-12-03) and the school's own website
// for course contents and rules; see docs/talk-sources-2026-12-03.md.
import {
  CiaContentConfig,
  CiaCourseContent,
  CiaLocalFeeRule,
  CiaPromotionRule,
  CiaRoomContent,
} from '../cia-school/cia-content-config';

/** Deep copy of plain content data. Not structuredClone, which the WeChat mini program runtime lacks. */
const copyJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const TALK_RETURNING_RULE_ID = 'talk-returning-registration';
/** Courses the price list sells only as 8 weeks. */
export const TALK_EIGHT_WEEK_COURSE_IDS: readonly string[] = ['internship', 'barista'];
/** Courses without a 1-week price (the price list shows “-”). */
export const TALK_NO_ONE_WEEK_COURSE_IDS: readonly string[] = ['one-group', 'talk4-hybrid', 'talk6-hybrid', 'ielts', 'internship', 'barista'];
/** Courses whose students pay the higher deposit. */
export const TALK_EXAM_COURSE_IDS: readonly string[] = ['ielts', 'toeic'];
/** Family rooms are priced per room; the number is how many more family members can share the room. */
export const TALK_FAMILY_ROOM_EXTRA_BEDS: Readonly<Record<string, number>> = { family2: 1, family3: 2, family4: 3 };
export const TALK_FAMILY_SHARE_ROOM_ID = 'family-share';
export const TALK_WALK_IN_ROOM_ID = 'walk-in';
/**
 * The school's website (the newest source) says family rooms include weekday meals only from this Sunday; the
 * 2026-09 price list says every room includes them. User decision 2026-12-03: follow the website, so family-room
 * nights before this date have no meals (the room price stays the same).
 */
export const TALK_FAMILY_MEALS_FROM = '2027-01-03';
/** The school's 2026下半年優惠: half-price tuition (needs the school's fortnightly social-media promotion). */
export const TALK_HALF_PRICE_RULE_ID = 'talk-half-price-2026';
/** The school's 2026聖誕節優惠: one free week of course and room for courses starting 2026-12-21–2027-01-01. */
export const TALK_CHRISTMAS_RULE_ID = 'talk-christmas-2026';

export const TALK_GOLDEN_TREE_GROUP = '金树宿舍（学校对面）';
export const TALK_MAIN_DORM_GROUP = '学校主楼宿舍';
export const TALK_NO_ROOM_GROUP = '家庭同住或走读';

const course = (
  id: string, name: string, tuition: number, schedule: string, suitable: string, note: string, sortOrder: number,
): CiaCourseContent => ({ id, name, tuition, tuition2027: tuition, schedule, suitable, note, enabled: true, sortOrder });

const room = (
  id: string, name: string, fee: number, note: string, sortOrder: number, group: string, location: '校内' | '校外',
): CiaRoomContent => ({ id, name, label: name, code: id.toUpperCase(), location, group, fee, note, enabled: true, sortOrder });

const fee = (value: Omit<CiaLocalFeeRule, 'currency' | 'enabled'>): CiaLocalFeeRule => ({
  ...value, currency: 'PHP', enabled: true,
});

const promotion = (value: Partial<CiaPromotionRule> & Pick<CiaPromotionRule, 'id' | 'name' | 'description' | 'sortOrder'>): CiaPromotionRule => ({
  enabled: true,
  priority: (value.sortOrder + 1) * 10,
  stackable: true,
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

const NOT_ONE_WEEK = '不能只报1周。';

/** Tuition per 4 weeks; every course is priced in proportion to its weeks (the 1-week column is a quarter). */
const createCourses = (): CiaCourseContent[] => [
  course('talk4', 'TALK4 一对一课程', 680, '4节一对一', '想以一对一为主、每天留出自习时间的学生', '每节课40分钟。', 0),
  course('talk6', 'TALK6 一对一课程', 1020, '6节一对一', '想多上一对一、集中提升口语的学生', '每节课40分钟。', 1),
  course('talk4-hybrid', 'TALK4 Hybrid A/J 混合课程', 850, '4节一对一 + 2节小组课', '想在一对一之外练习讨论和表达的学生',
    `A为成人小组，J为7–15岁青少年小组，按年龄分组；小组课一般最多8人。${NOT_ONE_WEEK}`, 2),
  course('talk6-hybrid', 'TALK6 Hybrid A/J 混合课程', 1190, '6节一对一 + 2节小组课', '想多上课、一对一和小组课都要的学生',
    `A为成人小组，J为7–15岁青少年小组，按年龄分组；小组课一般最多8人。${NOT_ONE_WEEK}`, 3),
  course('senior', 'TALK SENIOR 熟龄课程', 720, '4节一对一', '想按自己节奏学习的熟龄学员', '学校为熟龄学员开设的课程。', 4),
  course('business', 'BUSINESS 商务英语', 1020, '6节一对一', '工作中要用英语沟通的学生', '入学分级测试后按水平安排。', 5),
  course('toeic', 'TOEIC 托业课程', 1220, '6节一对一 + 1节小组课', '准备托业考试的学生', '入学分级测试后按水平安排。', 6),
  course('ielts', 'IELTS 雅思课程', 1320, '6节一对一 + 1节小组课', '准备雅思考试的学生', `入学分级测试后按水平安排。${NOT_ONE_WEEK}`, 7),
  course('golf', 'TALK GOLF 高尔夫英语', 340, '2节一对一', '想边学英语边打高尔夫的成人', '高尔夫教学、球场和租杆等费用另付，到校后自付。', 8),
  course('internship', 'TALK INTERNSHIP 实习课程', 1325, '5节一对一 + 3小时在职实习（OJT）', '想在工作环境里用英语的成人',
    '只开8周：8周学费2,650美元。实习安排以学校实际安排为准。', 9),
  course('barista', 'BARISTA 咖啡师课程', 1450, '5节一对一 + 3小时在职实习（OJT）', '想学咖啡制作、在咖啡店环境里用英语的成人',
    '只开8周：8周学费2,900美元。实习安排以学校实际安排为准。', 10),
  course('one-class', '1 Class 一对一课程', 170, '1节一对一', '每天只想上1节一对一的学生', '每节课40分钟。', 11),
  course('one-group', '1 Group 小组课', 85, '1节小组课', '每天只想上1节小组课的学生', `小组课一般最多8人。${NOT_ONE_WEEK}`, 12),
];

/** Per person per 4 weeks; family rooms are the price of the whole room. 1–3 weeks are 45/65/85% of 4 weeks. */
const createRooms = (): CiaRoomContent[] => [
  room('single', '单人房', 1350, '一人一间。', 0, TALK_GOLDEN_TREE_GROUP, '校外'),
  room('double', '双人房', 1000, '两人一间，每人价格。', 1, TALK_GOLDEN_TREE_GROUP, '校外'),
  room('family2', '双人家庭房（整间）', 1900, '一家两人住一间，价格是整间。', 2, TALK_GOLDEN_TREE_GROUP, '校外'),
  room('family3', '三人家庭房（整间）', 2600, '一家三人住一间，价格是整间。', 3, TALK_GOLDEN_TREE_GROUP, '校外'),
  room('family4', '四人家庭房（整间）', 3200, '一家四人住一间，价格是整间。', 4, TALK_GOLDEN_TREE_GROUP, '校外'),
  room('triple-teacher', '三人间 + 1名老师', 750, '三名学生和一位菲律宾老师同住，每人价格。', 5, TALK_MAIN_DORM_GROUP, '校内'),
  room('quad', '四人间', 600, '四人一间，每人价格。', 6, TALK_MAIN_DORM_GROUP, '校内'),
  room(TALK_FAMILY_SHARE_ROOM_ID, '家庭房同住家人', 0, '和订整间家庭房的家人同住；房费已含在整间价里。', 7, TALK_NO_ROOM_GROUP, '校外'),
  room(TALK_WALK_IN_ROOM_ID, '走读（不住宿）', 0, '不住学校宿舍，只到学校上课。', 8, TALK_NO_ROOM_GROUP, '校外'),
];

const UTILITIES_NOTE = '宿舍维护及水电杂费，每人按住宿周数计算；走读不收。';
const VISA_NOTE = '30天免签入境累计：5–8周5,130比索，9–12周11,540比索，13–16周16,080比索，17–20周20,620比索，21–24周26,600比索；59天签证入境从第9周起按同一表格顺延计算。';

const createLocalFees = (): CiaLocalFeeRule[] => [
  fee({ id: 'ssp', name: 'SSP特殊学习许可', amount: 7800, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '移民局收取的学习许可，24周以内收一次。', sortOrder: 0 }),
  fee({ id: 'acr-i-card', name: 'ACR I-CARD 外国人身份证', amount: 4500, billingRule: 'first-visa-extension', waiveForLongTermVisa: true, includeInTotal: true, note: '第一次续签时办理，只收一次。', sortOrder: 1 }),
  fee({
    id: 'visa-extension', name: '签证续签', amount: 5130, rates: [5130, 6410, 4540, 4540, 5980], tourist59Rates: [6410, 4540, 4540, 5980],
    billingRule: 'visa-extension-schedule', waiveForLongTermVisa: true, includeInTotal: true, note: VISA_NOTE, sortOrder: 2,
  }),
  fee({ id: 'utilities-single-family', name: '维护及水电杂费（单人房、家庭房）', amount: 1375, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: UTILITIES_NOTE, sortOrder: 3 }),
  fee({ id: 'utilities-double', name: '维护及水电杂费（双人房）', amount: 1250, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: UTILITIES_NOTE, sortOrder: 4 }),
  fee({ id: 'utilities-triple-teacher', name: '维护及水电杂费（三人间 + 1名老师）', amount: 1125, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: UTILITIES_NOTE, sortOrder: 5 }),
  fee({ id: 'utilities-quad', name: '维护及水电杂费（四人间）', amount: 1000, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: UTILITIES_NOTE, sortOrder: 6 }),
  fee({ id: 'deposit', name: '押金（走读、个人）', amount: 5000, billingRule: 'once', includeInTotal: true, note: '教材费从押金中扣除，余额按学校规定结算。', sortOrder: 7 }),
  fee({ id: 'deposit-family-exam', name: '押金（家庭、雅思、托业）', amount: 10000, billingRule: 'once', includeInTotal: true, note: '住家庭房或读雅思、托业的学生；教材费从押金中扣除，余额按学校规定结算。', sortOrder: 8 }),
  fee({ id: 'student-id', name: '学生证', amount: 500, billingRule: 'once', includeInTotal: true, note: '一次性费用，老学员免收。', sortOrder: 9 }),
  fee({ id: 'pickup-clark', name: '克拉克机场接机', amount: 1000, secondaryAmount: 500, secondaryLabel: '家庭每人', billingRule: 'optional', includeInTotal: false, note: '单人1,000比索，家庭每人500比索；住学校宿舍的学生可申请。', sortOrder: 10 }),
  fee({ id: 'pickup-manila', name: '马尼拉机场接机', amount: 5500, secondaryAmount: 7000, secondaryLabel: '家庭一共', billingRule: 'optional', includeInTotal: false, note: '单人5,500比索，家庭一共7,000比索；住学校宿舍的学生可申请。', sortOrder: 11 }),
  fee({ id: 'books', name: '教材费', amount: 170, secondaryAmount: 500, secondaryLabel: '每本最高', billingRule: 'optional', includeInTotal: false, note: '每本约170–500比索，按实际用书从押金中扣除。', sortOrder: 12 }),
];

const createPromotions = (): CiaPromotionRule[] => [
  promotion({ id: TALK_RETURNING_RULE_ID, name: '老学员返校', description: '老学员返校免收一次性注册费。', sortOrder: 0, appliesTo: 'school-total', waiveRegistration: true }),
  // Offers run until the end of 2026, counted by the course start (user decision 2026-12-04): the quote applies them
  // only to courses starting on the Sundays below. A student who meets both may use both (user decision 2026-12-04).
  promotion({
    id: TALK_HALF_PRICE_RULE_ID, name: '2026下半年学费半价',
    description: '至少4周课程并住学校宿舍，在校期间配合学校每两周一次的社群推广；只减学费，住宿不打折',
    sortOrder: 1, stackable: true, discountType: 'percentage', discountValue: 50, appliesTo: 'tuition',
    minimumCourseWeeks: 4, arrivalEnd: '2026-12-27',
  }),
  promotion({
    id: TALK_CHRISTMAS_RULE_ID, name: '圣诞节多送1周',
    description: '2026/12/21–2027/01/01期间开课，报名至少2周，多送1周课程和住宿；免费那周照常交到校学杂费',
    sortOrder: 2, stackable: true, ruleKind: 'free-week', minimumCourseWeeks: 3,
    arrivalStart: '2026-12-20', arrivalEnd: '2026-12-27',
  }),
];

const LOCAL_FEE_INTRO = '以下费用由学校和移民局收取，到校后用比索现金缴纳，仅供准备现金参考。签证费用按每位学生选择的签证类型和停留时间预估；维护及水电杂费按房型和住宿周数计算。接机和教材按实际发生，不计入合计。';

/**
 * TALK is not in the employee editors yet, so its code is not in `CiaContentConfig`'s school-code list. That list
 * lives in the locked CIA folder, so the code is cast here instead.
 */
const TALK_SCHOOL_CODE = 'TALK' as string as CiaContentConfig['schoolCode'];

const ALUMNI_BENEFIT_TEXT = '老学员结业后可享线上一对一英语课程专属优惠，留学爱尔兰及欧美英语学校专属奖学金和优惠。';

export const createDefaultTalkContentConfig = (): CiaContentConfig => ({
  schemaVersion: 1,
  schoolCode: TALK_SCHOOL_CODE,
  courses: createCourses(),
  rooms: createRooms(),
  localFees: createLocalFees(),
  quoteSettings: {
    registrationFee: 100,
    futurePriceRegistrationStart: '', futurePriceArrivalStart: '',
    shortStayRatios: { '1': 0.45, '2': 0.65, '3': 0.85 },
    peakSeasonFeePerWeek: 0,
    peakSeasonRanges: [],
    promotions: createPromotions(),
    localFeeIntro: LOCAL_FEE_INTRO,
    courseTableTitle: 'TALK 4周课程费',
    courseTableNote: '学校2026年9月更新的价格表；课程费按周数等比例计算。每节课40分钟，小组课一般最多8人。2027年如有调价，以学校通知为准。',
    groupClassNote: '小组课一般最多8人；Hybrid课程按年龄分成人（A）和7–15岁青少年（J）小组，以学校实际安排为准。',
    roomTableTitle: 'TALK 4周住宿费',
    roomTableNote: '单人房到四人间是每人价格，家庭房是整间价格；1–3周按4周价的45%／65%／85%计算。含工作日三餐（家庭房2027年1月3日起），周末和公众假期不供餐。',
    stayPolicyTitle: 'TALK 入住与离校提醒',
    stayPolicies: [
      { label: '入住日期', value: '周日入住', note: '周一上午分级测试、下午说明会，周二开始正式上课。' },
      { label: '离校日期', value: '课程结束的周六', note: '提前到或延住的费用请先向顾问确认。' },
    ],
    extraNightRates: [],
  },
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
    footerNotes: [
      '按学校2026年9月更新的价格表计算。',
      '到校费用、签证与教材按实际发生和学校最新政策确认。',
      '最终以学校价格、空房及优惠确认为准。',
    ],
  },
  media: [],
});

/** A TALK content document (default or published revision). */
export function isTalkContentConfig(value: unknown): value is CiaContentConfig {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === TALK_SCHOOL_CODE
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions)
    && !!content.quoteImageSettings;
}

export const cloneTalkContentConfig = (value: CiaContentConfig): CiaContentConfig => {
  const defaults = createDefaultTalkContentConfig();
  const clone = copyJson(value);
  clone.courses ??= copyJson(defaults.courses);
  clone.rooms ??= copyJson(defaults.rooms);
  clone.localFees ??= copyJson(defaults.localFees);
  clone.quoteSettings ??= copyJson(defaults.quoteSettings);
  clone.quoteSettings.shortStayRatios ??= { ...defaults.quoteSettings.shortStayRatios };
  clone.quoteSettings.peakSeasonRanges ??= copyJson(defaults.quoteSettings.peakSeasonRanges);
  clone.quoteSettings.promotions ??= copyJson(defaults.quoteSettings.promotions);
  clone.quoteSettings.stayPolicies ??= copyJson(defaults.quoteSettings.stayPolicies);
  clone.quoteSettings.extraNightRates ??= copyJson(defaults.quoteSettings.extraNightRates);
  clone.quoteImageSettings ??= copyJson(defaults.quoteImageSettings);
  clone.quoteImageSettings.paymentNotes ??= copyJson(defaults.quoteImageSettings.paymentNotes);
  clone.quoteImageSettings.localFeeNotes ??= {};
  clone.quoteImageSettings.benefits ??= copyJson(defaults.quoteImageSettings.benefits);
  clone.quoteImageSettings.footerNotes ??= copyJson(defaults.quoteImageSettings.footerNotes);
  clone.quoteImageSettings.footerNotes = clone.quoteImageSettings.footerNotes.map(note => note.replace(/思达游学/g, '思达启航'));
  clone.media ??= [];
  return clone;
};

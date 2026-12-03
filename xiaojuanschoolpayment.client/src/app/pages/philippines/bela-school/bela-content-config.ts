// BELA E4U Academy's (Clark) versioned content document: courses, rooms, local fees and quote-image copy. The public
// page (bela-school-page.component.ts), its calculator (bela-page-quote.ts), the local-fee table and the quote image
// all read this document. Keep it pure data (no Angular, DOM or storage), so the WeChat mini program can bundle it.
// Sources (school's Drive folder, downloaded 2026-11-30; see docs/bela-source-2026-11-30.md): the price list
// "PRICELIST BREAKDOWN (UPDATED)" of 2026-10-22, the 2026 adult, family and junior brochures and the student guide.
// The price list names no year; the page calls it the school's 2026 price list (updated 2026-10-22), and 2027 arrivals
// keep these prices (user decision 2026-11-30).
import {
  CiaContentConfig,
  CiaCourseContent,
  CiaLocalFeeRule,
  CiaPromotionRule,
  CiaRoomContent,
} from '../cia-school/cia-content-config';

/** Deep copy of plain content data. Not structuredClone, which the WeChat mini program runtime lacks. */
const copyJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** Kids and teens courses of the family programme; a parent comes along (unaccompanied children join the camp). */
export const BELA_JUNIOR_COURSE_IDS: readonly string[] = ['esl-junior', 'toefl-junior', 'international-school'];
/** A parent who only accompanies a child: no tuition and no SSP (school's family example, “若父母未上課”). */
export const BELA_NO_CLASS_COURSE_ID = 'parent-no-class';
export const BELA_SPARTA_COURSE_ID = 'esl-sparta';
export const BELA_RETURNING_RULE_ID = 'bela-returning-registration';
export const BELA_OFF_SEASON_RULE_ID = 'bela-off-season-room';

/**
 * BELA's off-season room offer names no dates. User decision 2026-11-30: BELA's peak season is EV's peak-surcharge
 * dates (CALA 2027 summer), every other week is 淡季. A week (Sunday–Saturday) touching a range is a peak week.
 */
export const BELA_PEAK_SEASONS: ReadonlyArray<{ start: string; end: string; label: string }> = [
  { start: '2027-07-04', end: '2027-08-28', label: '2027暑期旺季' },
];
/** No peak dates are known after 2027, so weeks from this Sunday on get no off-season discount (conservative). */
export const BELA_OFF_SEASON_UNTIL = '2028-01-02';
/** The offer's discount per person per four weeks, by room (school image: 1,000→850, 700→500, 630→380, 580→280). */
export const BELA_OFF_SEASON_DISCOUNTS: Readonly<Record<string, number>> = { 'room-1': 150, 'room-2': 200, 'room-3': 250, 'room-4': 300 };

/** People in each dormitory room; electricity and the utility fee are charged per person by this number. */
export const BELA_ROOM_OCCUPANCY: Readonly<Record<string, number>> = {
  'room-1': 1,
  'room-2': 2,
  'room-3': 3,
  'room-4': 4,
};

const course = (
  id: string, name: string, tuition: number, schedule: string, suitable: string, note: string, sortOrder: number,
): CiaCourseContent => ({ id, name, tuition, tuition2027: tuition, schedule, suitable, note, enabled: true, sortOrder });

const room = (
  id: string, name: string, fee: number, note: string, sortOrder: number,
): CiaRoomContent => ({ id, name, label: name, code: id.toUpperCase(), location: '校内', group: '校内宿舍', fee, note, enabled: true, sortOrder });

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
  appliesTo: 'school-total',
  waiveRegistration: false,
  minimumCourseWeeks: 0,
  minimumAccommodationWeeks: 0,
  coverageTarget: 'none',
  ...value,
});

const EXAM = '2节ESL一对一 + 1节小组课 + 4节考试一对一';
const EXAM_NOTE = '入学分级测试后按程度安排；考试课和ESL课同时上。';

/** Classes per day (Monday–Friday); each class is 45 minutes. Subjects are set by the school after the level test. */
const createCourses = (): CiaCourseContent[] => [
  course('esl-flexible', '弹性英语 ESL FLEXIBLE', 550, '3节一对一', '想少上几节、留时间休息或陪孩子的成人', '课时最少，按需求和目标安排上课内容；适合18岁以上。', 0),
  course('esl-standard', '标准英语 ESL STANDARD', 700, '4节一对一 + 1节小组课', '想全面提升英语的成人', '一对一和小组课结合；适合18岁以上。', 1),
  course('esl-intensive', '密集英语 ESL INTENSIVE', 850, '5节一对一 + 1节小组课 + 2节晚间课／自习', '想多上一对一、进步更快的成人', '比标准课程每天多1节一对一；适合18岁以上。', 2),
  course(BELA_SPARTA_COURSE_ID, '斯巴达英语 ESL SPARTA', 950, '6节一对一 + 2节小组课 + 2节晚间课／自习', '需要学校严格管理、帮自己自律的学生', '课时最多；平日强制自习到22:00、上课前交手机、平日不能外出（见斯巴达规定）。；适合18岁以上。', 3),
  course('business', '商务英语 BUSINESS ENGLISH', 850, '4节一对一 + 2节小组课 + 1节晚间课／自习', '工作中需要用英语沟通的成人', '练习会议、邮件和简报等商务场景的英语；适合18岁以上。', 4),
  course('ielts', '雅思 IELTS', 1150, EXAM, '准备雅思考试的成人和青少年', EXAM_NOTE, 5),
  course('toefl-ibt', '托福 TOEFL iBT', 1150, EXAM, '准备托福考试的成人和青少年', EXAM_NOTE, 6),
  course('toeic-a', '托业 TOEIC A', 1150, EXAM, '准备托业考试、听说读写都要练的学生', '覆盖托业听力、阅读、口语和写作；入学分级测试后按程度安排。', 7),
  course('toeic-b', '托业 TOEIC B', 1150, EXAM, '只准备托业阅读和听力的学生', '专注托业阅读和听力两项；入学分级测试后按程度安排。', 8),
  course('pte', 'PTE', 1150, EXAM, '准备PTE考试的成人和青少年', EXAM_NOTE, 9),
  course('esl-junior', '青少年英语 ESL JUNIOR', 900, '5节一对一 + 2节小组课', '和家长一起来的孩子', '小组课一般5人；须由家长陪同。', 10),
  course('toefl-junior', '青少年托福 TOEFL JUNIOR', 1000, '3节ESL一对一 + 1节小组课 + 3节托福一对一', '准备TOEFL Junior的11–15岁孩子', '课程开始前和结束后各做一次模拟测试；须由家长陪同。', 11),
  course('international-school', '国际学校课程 INTERNATIONAL SCHOOL', 1000, '1节ESL一对一 + 3节学科一对一 + 2节托福一对一', '准备进入国际学校的孩子', '学科一对一的科目按孩子需要和学校安排；须由家长陪同。', 12),
  course(BELA_NO_CLASS_COURSE_ID, '家长只陪读不上课', 0, '不上课', '陪孩子来、自己不上课的家长', '不收学费，也不用办SSP学习许可；注册费、住宿费和其他到校费用照常。', 13),
];

/** Per person for four weeks, with weekday meals, weekend breakfast and room cleaning three times a week. */
const createRooms = (): CiaRoomContent[] => [
  room('room-1', '宿舍单人间', 1000, '一人一间，房内有独立卫浴。', 0),
  room('room-2', '宿舍双人间', 700, '两人一间，房内有独立卫浴。', 1),
  room('room-3', '宿舍三人间', 630, '三人一间，房内有独立卫浴。', 2),
  room('room-4', '宿舍四人间', 580, '四人一间，房内有独立卫浴，费用最低。', 3),
];

/** Steps of the school's visa table for a 30-day entry: 8 weeks 4,830, 12 weeks 10,830, 16 weeks 15,360, 20 weeks 19,890. */
export const BELA_VISA_STEPS_30: readonly number[] = [4830, 6000, 4530, 4530];

const createLocalFees = (): CiaLocalFeeRule[] => [
  fee({ id: 'ssp', name: 'SSP特殊学习许可', amount: 7800, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '移民局学习许可，最长6个月；延长学习须重新办理。只陪读不上课的家长不用办。', sortOrder: 0 }),
  fee({ id: 'e-card', name: 'E-CARD', amount: 4000, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '移民局用途，有效期1年；延长学习不用重办。不上课的家长也须办理。', sortOrder: 1 }),
  fee({ id: 'acr-i-card', name: 'ACR I-CARD', amount: 4500, billingRule: 'first-visa-extension', waiveForLongTermVisa: true, includeInTotal: true, note: '需要续签时办理一次。', sortOrder: 2 }),
  fee({
    id: 'visa-extension', name: '签证续签', amount: 4830, rates: [...BELA_VISA_STEPS_30], tourist59Rates: BELA_VISA_STEPS_30.slice(1),
    billingRule: 'visa-extension-schedule', waiveForLongTermVisa: true, includeInTotal: true,
    note: '学校价目表按总停留周数：8周4,830、12周10,830、16周15,360、20周19,890比索（30天入境）；20周以上按每次约4,530比索预估；以移民局实际收费为准。', sortOrder: 3,
  }),
  fee({ id: 'student-id', name: '学生证', amount: 600, billingRule: 'once', includeInTotal: true, note: '一次性费用，进出校园须佩戴；不上课的家长也须办理。', sortOrder: 4 }),
  fee({
    id: 'electricity', name: '电费', amount: 3500, rates: [3500, 2500, 1800, 1400], billingRule: 'per-accommodation-period', periodWeeks: 4,
    includeInTotal: true, note: '每人每4周：单人间3,500、双人间2,500、三人间1,800、四人间1,400比索；不足4周按周折算预估。', sortOrder: 5,
  }),
  fee({
    id: 'utility', name: '综合设施管理费', amount: 4100, rates: [4100, 2900, 2500, 2300], billingRule: 'per-accommodation-period', periodWeeks: 4,
    includeInTotal: true, note: '每人每4周：单人间4,100、双人间2,900、三人间2,500、四人间2,300比索；不足4周按周折算预估。', sortOrder: 6,
  }),
  fee({ id: 'deposit', name: '押金', amount: 3000, billingRule: 'optional', includeInTotal: false, note: '每人3,000比索，一家人同住一间房时按学校示例只收一次；退房检查房间后退还，可能扣除周末餐费、钥匙遗失或损坏费用。', sortOrder: 7 }),
  fee({ id: 'books', name: '教材费', amount: 300, secondaryAmount: 450, secondaryLabel: '每本最高', billingRule: 'optional', includeInTotal: false, note: '每本300–450比索，分级测试后按程度选定，另行收取。', sortOrder: 8 }),
  fee({ id: 'pickup-clark', name: '克拉克机场接机／送机', amount: 1500, secondaryAmount: 2500, secondaryLabel: '最高', billingRule: 'optional', includeInTotal: false, note: '每趟1,500–2,500比索；学校通常每周五10:30另有一班机场接驳车（1,000比索），须提前告诉经理，以学校安排为准。', sortOrder: 9 }),
  fee({ id: 'pickup-manila', name: '马尼拉机场接机／送机', amount: 8000, billingRule: 'optional', includeInTotal: false, note: '每趟8,000比索；车程约1小时40分钟到2小时以上。', sortOrder: 10 }),
];

/** The returning-student waiver (user rule, every school) and the off-season room offer (dates: user decision). */
const createPromotions = (): CiaPromotionRule[] => [
  promotion({ id: BELA_RETURNING_RULE_ID, name: '老学员返校', description: '老学员返校免收一次性注册费。', sortOrder: 0, waiveRegistration: true }),
  promotion({
    id: BELA_OFF_SEASON_RULE_ID, name: '淡季住宿优惠', sortOrder: 1, discountType: 'fixed', appliesTo: 'accommodation',
    description: '淡季每人每4周：单人间减150、双人间减200、三人间减250、四人间减300美元；旺季2027/07/04–08/28除外；家长不上课时只有孩子享受；名额有限，以学校确认为准',
    discountTiers: { ...BELA_OFF_SEASON_DISCOUNTS },
  }),
];

const LOCAL_FEE_INTRO = '以下费用到校后用比索缴纳（分级测试后一起交），仅供准备现金参考；签证费用按每位学生选择的签证类型和停留时间预估，电费和综合设施管理费按房型和住宿周数预估。学校提示当地费用会随菲律宾生活成本调整，以到校时实际收费为准。证件照可在学校拍，每次100比索。';

/**
 * BELA is not in the employee editors, so its code is not in `CiaContentConfig`'s school-code list. That list lives in
 * the locked CIA folder, so the code is cast here instead (as for Clark WE).
 */
export const BELA_SCHOOL_CODE = 'BELA' as string as CiaContentConfig['schoolCode'];

const ALUMNI_BENEFIT_TEXT = '老学员结业后可享线上一对一英语课程专属优惠，留学爱尔兰及欧美英语学校专属奖学金和优惠。';

export const createDefaultBelaContentConfig = (): CiaContentConfig => ({
  schemaVersion: 1,
  schoolCode: BELA_SCHOOL_CODE,
  courses: createCourses(),
  rooms: createRooms(),
  localFees: createLocalFees(),
  quoteSettings: {
    registrationFee: 100,
    futurePriceRegistrationStart: '', futurePriceArrivalStart: '',
    // The price list gives these for tuition (3週 → 4週學費的80%…); rooms use the same ratios as an estimate (user decision
    // 2026-11-30), since the school names no 1–3 week room price.
    shortStayRatios: { '1': 0.35, '2': 0.6, '3': 0.8 },
    peakSeasonFeePerWeek: 0, peakSeasonRanges: [],
    promotions: createPromotions(),
    localFeeIntro: LOCAL_FEE_INTRO,
    courseTableTitle: 'BELA 4周课程费',
    courseTableNote: '学校2026年价目（2026/10/22更新），2027年入学沿用。以下为周一至周五每天的课时，每节课45分钟，课间休息10分钟；课程费按4周计算，满4周后按周折算，1–3周按4周价的35%／60%／80%。',
    groupClassNote: '小组课成人一般5–6人、青少年一般5人；晚间课／自习按学校安排。',
    roomTableTitle: 'BELA 4周住宿费',
    roomTableNote: '学校2026年价目（2026/10/22更新），2027年入学沿用；每人价格，含平日三餐、周末早餐和每周3次房间打扫，学校每周另安排3次洗衣；周末午餐和晚餐每餐200比索，须提前预订。每间房都有独立卫浴。',
    stayPolicyTitle: 'BELA 入住与管理提醒',
    stayPolicies: [
      { label: '入住与退房', value: '按周日入住、周六退房报价', note: '具体入住和退房时间以学校安排为准；第一天的分级测试和说明会计入上课天数。' },
      { label: '管理模式', value: '斯巴达课程严格，其他课程按宿舍规定', note: '斯巴达课程平日强制自习到22:00、平日不能外出；其他学生须遵守宿舍门禁、外出和外宿规定。' },
      { label: '打扫和洗衣', value: '各每周3次', note: '单数房号周一、三、五，双数房号周二、四、六（学校时间表）。' },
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
    footerNotes: ['到校费用、签证与教材按实际发生和学校最新政策确认。', '最终以学校价格、空房及优惠确认为准。'],
  },
  media: [],
});

/** A BELA content document (default or published revision). */
export function isBelaContentConfig(value: unknown): value is CiaContentConfig {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === BELA_SCHOOL_CODE
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions)
    && !!content.quoteImageSettings;
}

export const cloneBelaContentConfig = (value: CiaContentConfig): CiaContentConfig => {
  const defaults = createDefaultBelaContentConfig();
  const clone = copyJson(value);
  clone.courses ??= copyJson(defaults.courses);
  clone.rooms ??= copyJson(defaults.rooms);
  clone.localFees ??= copyJson(defaults.localFees);
  clone.quoteSettings ??= copyJson(defaults.quoteSettings);
  clone.quoteSettings.shortStayRatios ??= { ...defaults.quoteSettings.shortStayRatios };
  clone.quoteSettings.peakSeasonRanges ??= [];
  clone.quoteSettings.promotions ??= copyJson(defaults.quoteSettings.promotions);
  clone.quoteSettings.stayPolicies ??= copyJson(defaults.quoteSettings.stayPolicies);
  clone.quoteSettings.extraNightRates ??= [];
  clone.quoteImageSettings ??= copyJson(defaults.quoteImageSettings);
  clone.quoteImageSettings.paymentNotes ??= copyJson(defaults.quoteImageSettings.paymentNotes);
  clone.quoteImageSettings.localFeeNotes ??= {};
  clone.quoteImageSettings.benefits ??= copyJson(defaults.quoteImageSettings.benefits);
  clone.quoteImageSettings.footerNotes ??= copyJson(defaults.quoteImageSettings.footerNotes);
  clone.media ??= [];
  return clone;
};

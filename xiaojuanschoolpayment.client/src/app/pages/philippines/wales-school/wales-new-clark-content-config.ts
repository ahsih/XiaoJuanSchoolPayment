// WALES New Clark Academy's content document for the shared Philippine school page: courses, rooms, local fees, offers
// and quote-image copy. Prices: the school's 2026 New Clark price table (tuition, NCA dormitory, miscellaneous fees; sent
// by the user and identical in the agent portal's quote tool, read 2026-12-02). Offers: the agent portal's promotions for
// 思达启航 (Beta 40%, Open 30%, summer 10%). Sports has no price yet (价格待学校确认, not in the quote); Family Camp is
// priced per family package (wales-new-clark-page-content.ts). Sources: docs/wales-source-2026-12-02.md.
// Keep it pure data (no Angular, DOM or storage).
import type { CiaContentConfig, CiaCourseContent, CiaLocalFeeRule, CiaPromotionRule, CiaRoomContent } from '../cia-school/cia-content-config';
import { createDefaultWalesContentConfig } from './wales-content-config';

const copyJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/**
 * Not in the employee editors (no database record yet), so the code is not in CiaContentConfig's school-code list; that
 * list lives in the locked CIA folder, so the code is cast here instead.
 */
export const WALES_NEW_CLARK_SCHOOL_CODE = 'WALES-NCA' as string as CiaContentConfig['schoolCode'];
/** Courses shown in the list but not priced by the quote: Sports (no price yet) and the family package child course. */
export const WALES_NCA_SPORTS_COURSE_ID = 'sports';
export const WALES_NCA_FAMILY_COURSE_ID = 'family-camp-child';
export const WALES_NCA_FAMILY_ROOM_ID = 'family-triple';
export const WALES_NCA_UNQUOTED_COURSE_IDS: readonly string[] = [WALES_NCA_SPORTS_COURSE_ID, WALES_NCA_FAMILY_COURSE_ID];
/** Textbooks: 2,000 pesos per four course weeks for these courses, 2,500 for Infinity Standard, Intensive and TOEIC. */
export const WALES_NCA_LIGHT_TEXTBOOK_COURSE_IDS: readonly string[] = ['eep-lite', 'eep', 'infinity-lite'];

export const WALES_NCA_BETA_RULE_ID = 'wales-nca-beta';
export const WALES_NCA_OPEN_RULE_ID = 'wales-nca-open-2027';
export const WALES_NCA_PEAK_RULE_ID = 'wales-nca-peak-2027';
const SUMMER_2027 = { start: '2027-06-27', end: '2027-08-21' } as const;
/** Beta: 40% of the weeks starting 2026/11/29–2027/01/02 (registration by 2027/01/02); never with the Open offer. */
export const WALES_NCA_BETA_OFFER = { id: WALES_NCA_BETA_RULE_ID, percent: 40, weeks: { start: '2026-11-29', end: '2027-01-02' } } as const;
/** Open: 30% of the weeks starting 2027/01/03–2027/12/31, stays of 2+ weeks; none when the stay touches the summer. */
export const WALES_NCA_OPEN_OFFER = {
  id: WALES_NCA_OPEN_RULE_ID, percent: 30, weeks: { start: '2027-01-03', end: '2027-12-31' }, noneIfOverlap: SUMMER_2027, minWeeks: 2,
} as const;
/** Summer: 10% of the weeks after 2027/08/20 for a stay starting 2027/06/27–08/21; not with other offers. */
export const WALES_NCA_PEAK_OFFER = {
  id: WALES_NCA_PEAK_RULE_ID, percent: 10, weeks: { start: '2027-06-27', end: '2028-12-31' },
  starts: SUMMER_2027, excludeWeeks: { start: '2027-06-27', end: '2027-08-20' },
} as const;

const course = (id: string, name: string, tuition: number, schedule: string, suitable: string, note: string, sortOrder: number): CiaCourseContent =>
  ({ id, name, tuition, tuition2027: tuition, schedule, suitable, note, enabled: true, sortOrder });

const room = (id: string, label: string, fee: number, note: string, sortOrder: number): CiaRoomContent =>
  ({ id, name: label, label, code: id, location: '校内', group: '宿舍', fee, note, enabled: true, sortOrder });

const fee = (value: Omit<CiaLocalFeeRule, 'currency' | 'enabled'>): CiaLocalFeeRule => ({ ...value, currency: 'PHP', enabled: true });

const promotion = (value: Partial<CiaPromotionRule> & Pick<CiaPromotionRule, 'id' | 'name' | 'description' | 'sortOrder'>): CiaPromotionRule => ({
  enabled: true, priority: value.sortOrder * 10, stackable: false, newStudentsOnly: false,
  discountType: 'percentage', discountValue: 0, appliesTo: 'tuition-and-accommodation', waiveRegistration: false,
  minimumCourseWeeks: 0, minimumAccommodationWeeks: 0, coverageTarget: 'none', ...value,
});

const WORKSHOP = '小组课可换成工作坊（运动、音乐、美术手工、健身等）';

const createCourses = (): CiaCourseContent[] => [
  course('infinity-lite', 'Infinity Lite 综合英语', 750, `3节一对一 + 1节小组课（${WORKSHOP}）`, '想每天少上几节、下午留时间运动或自习的人', '18周岁起，零基础（CEFR A0）可读；每周一开课。', 0),
  course('infinity-standard', 'Infinity Standard 综合英语', 880, `4节一对一 + 2节小组课（${WORKSHOP}）`, '大学生、职场新人、求职者和留学准备', '18周岁起，零基础（CEFR A0）可读；每周一开课。', 1),
  course('infinity-intensive', 'Infinity Intensive 综合英语（强化）', 1000, `5节一对一 + 3节小组课（${WORKSHOP}）`, '想每天多上课、进步更快的人', '学校核心课程，课上到晚上；18周岁起，零基础（CEFR A0）可读。', 2),
  course('eep-lite', 'EEP Lite 生活口语（轻量）', 650, '3节一对一', '旅行者、陪读家长和学习时间有限的人', '以口语和生活场景为主，语法和阅读较少；18周岁起，零基础可读。', 3),
  course('eep', 'EEP 生活口语', 800, '4节一对一 + 1节小组课（可选讨论课或工作坊）', '想尽快掌握旅行和日常英语的人', '以口语和生活场景为主；18周岁起，零基础可读。', 4),
  course('toeic', 'TOEIC 托业备考', 850, '3节一对一 + 3节小组课', '大学生、求职者和需要职场英语的在职人士', '新开课程，学校按4、8、12周设计学习阶段；18周岁起，CEFR A2–C1。', 5),
  course(WALES_NCA_SPORTS_COURSE_ID, 'Sports 运动英语', 0, '3节一对一 + 1节小组课；下午另有教练带的运动训练（另计费用）', '喜欢运动、坐不住一整天的人', '只在新克拉克开设；下午可选瑜伽、普拉提、拳击或游泳课，教练全程用英语；18周岁起。学校价目表还没有这门课的价格。', 6),
  course(WALES_NCA_FAMILY_COURSE_ID, 'Family Camp 家庭营（孩子课程）', 0, '4节一对一 + 2节小组课 + 2节拓展课（运动、音乐和美术）', '7–17周岁、和父母一起来的孩子', '按家庭套餐计价（见下方家庭营价格），任意周一开营，1–24周；家长可只陪同，也可另付常规课程学费上课。', 7),
];

const ROOM_NOTE = '每人4周价格，含餐（平日三餐，周末和假日两餐）和每周两次客房清洁，洗衣另付；按性别分配宿舍。';

const createRooms = (): CiaRoomContent[] => [
  room('single', '单人间', 1300, ROOM_NOTE, 0),
  room('twin', '双人间', 900, ROOM_NOTE, 1),
  room(WALES_NCA_FAMILY_ROOM_ID, '三人间（家庭专用）', 0, '只随家庭营套餐入住，房费含在家庭套餐价内。', 2),
];

const createLocalFees = (): CiaLocalFeeRule[] => [
  fee({ id: 'ssp', name: 'SSP特别学习许可', amount: 7800, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '由学校向移民局申请；有效期约6个月。', sortOrder: 0 }),
  fee({ id: 'ssp-card', name: 'SSP I-CARD', amount: 4500, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '与SSP一起办理，只收一次。', sortOrder: 1 }),
  fee({ id: 'visa', name: '签证续签', amount: 6410, rates: [6410, 4440], tourist59Rates: [6410, 4440], billingRule: 'visa-extension-schedule', waiveForLongTermVisa: true, includeInTotal: true, note: '首次6,410比索，之后每次4,440比索（每次约30天）；以实际获准停留期限为准。', sortOrder: 2 }),
  fee({ id: 'acr', name: 'ACR I-CARD 外国人登记证', amount: 4000, billingRule: 'first-visa-extension', waiveForLongTermVisa: true, includeInTotal: true, note: '首次续签时办理，只收一次。', sortOrder: 3 }),
  fee({ id: 'management', name: '管理费', amount: 1000, billingRule: 'per-accommodation-period', periodWeeks: 4, includeInTotal: true, note: '每4个住宿周1,000比索，按住宿周数比例计算。', sortOrder: 4 }),
  fee({ id: 'utilities', name: '水电费', amount: 3500, billingRule: 'per-accommodation-period', periodWeeks: 4, includeInTotal: true, note: '每4个住宿周3,500比索，按住宿周数比例计算。', sortOrder: 5 }),
  fee({ id: 'student-id', name: '学生证', amount: 500, billingRule: 'once', includeInTotal: true, note: '一次性费用。', sortOrder: 6 }),
  fee({ id: 'deposit', name: '宿舍押金', amount: 5000, billingRule: 'once', includeInTotal: true, note: '退宿时无损坏按学校规定退还。', sortOrder: 7 }),
  fee({ id: 'textbook', name: '教材费', amount: 2500, secondaryAmount: 2000, secondaryLabel: 'EEP Lite／EEP／Infinity Lite', billingRule: 'per-course-period', periodWeeks: 4, includeInTotal: true, note: '每4个课程周2,500比索；EEP Lite、EEP和Infinity Lite为2,000比索。', sortOrder: 8 }),
  fee({ id: 'pickup-manila-group', name: '马尼拉机场团体接机', amount: 3000, billingRule: 'once', includeInTotal: true, note: '每周日团体接机；回国送机只送到克拉克机场，去马尼拉机场须自行乘大巴。', sortOrder: 9 }),
  fee({ id: 'pickup-clark-group', name: '克拉克机场团体接机', amount: 2000, billingRule: 'once', includeInTotal: true, note: '每周日团体接机，回国当天送到克拉克机场。', sortOrder: 10 }),
  fee({ id: 'pickup-private-manila', name: '马尼拉机场专车接机', amount: 8000, billingRule: 'once', includeInTotal: true, note: '按车计费；同行可合乘。', sortOrder: 11 }),
  fee({ id: 'pickup-private-clark', name: '克拉克机场专车接机', amount: 4000, billingRule: 'once', includeInTotal: true, note: '按车计费；同行可合乘。', sortOrder: 12 }),
  fee({ id: 'extra-one-to-one', name: '加一对一课（EEP／Infinity）', amount: 7000, secondaryLabel: '每4周', billingRule: 'optional', includeInTotal: false, note: '按需申请，是否有空位以学校安排为准。', sortOrder: 13 }),
  fee({ id: 'extra-group', name: '加小组课（EEP／Infinity）', amount: 5000, secondaryLabel: '每4周', billingRule: 'optional', includeInTotal: false, note: '按需申请，是否开班以学校安排为准。', sortOrder: 14 }),
  fee({ id: 'extra-night', name: '提前入住／延住', amount: 1500, secondaryAmount: 2500, secondaryLabel: '单人间', billingRule: 'optional', includeInTotal: false, note: '双人间每晚1,500比索，单人间每晚2,500比索，含餐；须先确认空房。', sortOrder: 15 }),
];

const createPromotions = (): CiaPromotionRule[] => [
  promotion({
    id: WALES_NCA_BETA_RULE_ID, name: '2026年底开学6折', sortOrder: 0, discountValue: 40,
    description: '2027/01/02前报名，2026/11/29–2027/01/02期间的学习周学费和住宿费6折；与2027全年7折按学习周分别计算，不重复享受。',
  }),
  promotion({
    id: WALES_NCA_OPEN_RULE_ID, name: '2027学费住宿7折', sortOrder: 1, discountValue: 30,
    description: '2027/01/03–2027/12/31期间的学习周学费和住宿费7折，至少读2周；学习期间与2027/06/27–08/21有重叠则不享。',
  }),
  promotion({
    id: WALES_NCA_PEAK_RULE_ID, name: '2027暑期开学优惠', sortOrder: 2, discountValue: 10,
    description: '2027/06/27–08/21期间开学，暑期旺季以外的学习周学费和住宿费9折；不与其他优惠叠加。',
  }),
];

const LOCAL_FEE_INTRO = '以下费用到校后用比索交给学校，金额按每位学生的签证、周数、课程、住宿和接机预估。';

export const createDefaultWalesNewClarkContentConfig = (): CiaContentConfig => {
  const shared = createDefaultWalesContentConfig();
  const image = copyJson(shared.quoteImageSettings);
  image.localFeeIntro = LOCAL_FEE_INTRO;
  image.promotionNotes = {
    [WALES_NCA_BETA_RULE_ID]: '按学习周计算。',
    [WALES_NCA_OPEN_RULE_ID]: '按学习周计算；与2027暑期重叠则不享。',
    [WALES_NCA_PEAK_RULE_ID]: '只计暑期旺季以外的学习周。',
  };
  return {
    schemaVersion: 1,
    schoolCode: WALES_NEW_CLARK_SCHOOL_CODE,
    courses: createCourses(),
    rooms: createRooms(),
    localFees: createLocalFees(),
    quoteSettings: {
      registrationFee: 100,
      futurePriceRegistrationStart: '', futurePriceArrivalStart: '',
      shortStayRatios: { '1': 0.4, '2': 0.65, '3': 0.85 },
      peakSeasonFeePerWeek: 0, peakSeasonRanges: [],
      promotions: createPromotions(),
      localFeeIntro: LOCAL_FEE_INTRO,
      courseTableTitle: 'WALES 新克拉克校区 4周课程费',
      courseTableNote: '以下为每天的课时，课程费按4周计算（2026年价目表）；可报1–24周：1、2、3周分别按4周价格的40%、65%、85%，4周以上按周数比例。',
      groupClassNote: '小组课和一对一的具体科目在分级测试后由学校安排。',
      roomTableTitle: 'WALES 新克拉克校区 4周住宿费',
      roomTableNote: '每人4周价格，含餐和每周两次客房清洁；宿舍楼与教学楼分开，每间客房都有独立卫生间，空房须先确认。',
      stayPolicyTitle: 'WALES 新克拉克入住与管理提醒',
      stayPolicies: [
        { label: '入住日期', value: '周日入住，周一分级测试后开课', note: '每周日在克拉克机场和马尼拉机场有团体接机。' },
        { label: '门禁', value: '上课日前一晚22:00；休息日前一晚24:00', note: '整个校园只有一个出入口，访客须登记。' },
        { label: '年龄', value: '常规课程18周岁起', note: '17周岁及以下须由家长陪同报家庭营，或在固定日期参加少儿营。' },
      ],
      extraNightRates: [
        { label: '双人间（含餐）', amount: 1500 },
        { label: '单人间（含餐）', amount: 2500 },
      ],
    },
    quoteImageSettings: image,
    media: [],
  };
};

export const cloneWalesNewClarkContentConfig = (value: CiaContentConfig): CiaContentConfig => {
  const defaults = createDefaultWalesNewClarkContentConfig();
  if (value?.schemaVersion !== 1 || value.schoolCode !== WALES_NEW_CLARK_SCHOOL_CODE) return defaults;
  const clone = copyJson(value);
  clone.courses ??= defaults.courses;
  clone.rooms ??= defaults.rooms;
  clone.localFees ??= defaults.localFees;
  clone.quoteSettings = { ...defaults.quoteSettings, ...(clone.quoteSettings ?? {}) };
  clone.quoteSettings.promotions ??= defaults.quoteSettings.promotions;
  clone.quoteSettings.peakSeasonRanges ??= [];
  clone.quoteImageSettings = { ...defaults.quoteImageSettings, ...(clone.quoteImageSettings ?? {}) };
  clone.media ??= [];
  return clone;
};

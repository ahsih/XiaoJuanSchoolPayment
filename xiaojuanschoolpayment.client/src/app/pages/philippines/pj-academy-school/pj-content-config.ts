// PJ Academy Cebu (Mactan Newtown campus): the versioned content document behind the page's adult ESL calculator.
// The public page (pj-school-page.component.ts), its calculator (pj-page-quote.ts), the local-fee table and the quote
// image read the published version of this document. Keep it pure data (no Angular, DOM or storage).
// Source: the school's "SY2027 PJ Academy Walk-in and Adult ESL Program Fees" (Drive file "SY2026 PJ Academy Adult ESL
// Programs and Fees.pdf", updated 2026-11-13) and the "2027 PJ Academy Adult ESL Brochure" (2026-11-09), which give the
// same package prices; see docs/pj-academy-source-2026-12-04.md. The family and junior camps are cards on the page
// (pj-page-content.ts), not part of this calculator.
import {
  CiaContentConfig,
  CiaCourseContent,
  CiaLocalFeeRule,
  CiaPromotionRule,
  CiaRoomContent,
} from '../cia-school/cia-content-config';

/** Deep copy of plain content data. Not structuredClone, which the WeChat mini program runtime lacks. */
const copyJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** The only package lengths the 2027 price list sells (minimum stay 3 weeks). */
export const PJ_PACKAGE_WEEKS: readonly number[] = [3, 4, 8, 12, 16];

export const PJ_TWIN_ROOM_ID = 'twin-residence';
export const PJ_SINGLE_ROOM_ID = 'single-residence';
export const PJ_HOTEL_ROOM_ID = 'hotel-single';
/** Rooms in a Newtown residence: they pay the weekly utilities and the residence deposit; the hotel does not. */
export const PJ_RESIDENCE_ROOM_IDS: readonly string[] = [PJ_TWIN_ROOM_ID, PJ_SINGLE_ROOM_ID];

export const PJ_RESIDENCE_GROUP = 'Newtown 公寓';
export const PJ_HOTEL_GROUP = 'Mercure 酒店';

const weeks = (w3: number, w4: number, w8: number, w12: number, w16: number): Record<string, number> => ({
  '3': w3, '4': w4, '8': w8, '12': w12, '16': w16,
});

const course = (
  id: string, name: string, fees: Record<string, number>, schedule: string, suitable: string, note: string,
  group: string, sortOrder: number,
): CiaCourseContent => ({
  id, name, tuition: fees['4'], tuition2027: fees['4'], feeByWeeks: fees, allowedWeeks: [...PJ_PACKAGE_WEEKS],
  schedule, suitable, note, group, enabled: true, sortOrder,
});

const room = (
  id: string, name: string, fee: number, note: string, sortOrder: number, group: string,
): CiaRoomContent => ({ id, name, label: name, code: id.toUpperCase(), location: '校外', group, fee, note, enabled: true, sortOrder });

const fee = (value: Omit<CiaLocalFeeRule, 'currency' | 'enabled'>): CiaLocalFeeRule => ({
  ...value, currency: 'PHP', enabled: true,
});

const PACKAGE_NOTE = '套餐价含双人间公寓住宿；只有3、4、8、12、16周的价格。';

/** Whole-package prices per student (2027 list), twin residence included. `tuition` is the 4-week package. */
const createCourses = (): CiaCourseContent[] => [
  course('basic-esl', 'Basic ESL 基础英语', weeks(1320, 1670, 3310, 4830, 5610), '5节一对一',
    '想以一对一练日常会话、词汇和写作的成人', PACKAGE_NOTE, 'general', 0),
  course('intermediate-esl', 'Intermediate ESL 一对一加小组', weeks(1400, 1770, 3410, 4930, 5810), '5节一对一 + 2节小组课',
    '想在一对一之外练小组讨论的成人', PACKAGE_NOTE, 'general', 1),
  course('one-on-one-esl', '1:1 ESL 全一对一', weeks(1500, 1870, 3610, 5190, 6010), '7节一对一',
    '想全部上一对一、按自己需要练的成人', PACKAGE_NOTE, 'general', 2),
  course('sparta-esl', 'Sparta ESL 斯巴达', weeks(1600, 2020, 3850, 5490, 6270), '5节一对一 + 2节小组课 + 1节词汇课 + 晚自习',
    '想按固定作息、多做语法和作文练习的成人', PACKAGE_NOTE, 'general', 3),
  course('ielts-foundation', 'Pre-IELTS / TOEFL Foundation 雅思托福基础', weeks(2020, 2470, 4750, 7030, 9310),
    '6节一对一 + 2节技能课', '准备雅思或托福、先打基础的成人', PACKAGE_NOTE, 'exam', 4),
  course('ielts-regular', 'IELTS / TOEFL Regular 雅思托福常规', weeks(2090, 2620, 5050, 7430, 9810),
    '在基础课的组合上加针对练习、写作或模考反馈', '准备雅思或托福考试的成人',
    `具体课时以学校安排为准。${PACKAGE_NOTE}`, 'exam', 5),
  course('ielts-advanced', 'IELTS Intensive / TOEFL Advanced 雅思托福强化', weeks(2220, 2770, 5350, 7830, 10310),
    '在基础课的组合上加针对练习、写作或模考反馈', '有一定基础、冲刺雅思或托福的成人',
    `学校的宣传册写作IELTS Review / TOEFL Advanced；具体课时以学校安排为准。${PACKAGE_NOTE}`, 'exam', 6),
  course('business-english', 'Business English 商务英语', weeks(1600, 2020, 3900, 5730, 7410),
    '6节一对一 + 1节技能课', '工作中要用英语沟通的成人', PACKAGE_NOTE, 'business', 7),
  course('esl-toeic', 'ESL TOEIC 托业', weeks(1600, 2020, 3900, 5730, 7410),
    '托业备考，每天课时以学校安排为准', '准备托业考试的成人', PACKAGE_NOTE, 'business', 8),
  course('toeic-intensive', 'TOEIC Intensive 托业强化', weeks(1740, 2220, 4300, 6330, 8210),
    '6节托业课，另有作文反馈和词汇练习', '想集中备考托业的成人', PACKAGE_NOTE, 'business', 9),
];

/** Supplements per student per 4 weeks on top of the package (the list gives them per week: 70 and 195 dollars). */
const createRooms = (): CiaRoomContent[] => [
  room(PJ_TWIN_ROOM_ID, '双人间（公寓）', 0, '两人一间、两张床，已含在套餐价里。', 0, PJ_RESIDENCE_GROUP),
  room(PJ_SINGLE_ROOM_ID, '单人间（公寓）', 280, '一人一间，每周加70美元。', 1, PJ_RESIDENCE_GROUP),
  room(PJ_HOTEL_ROOM_ID, 'Mercure 酒店单人入住', 780, '一人一间酒店客房，每周加195美元。', 2, PJ_HOTEL_GROUP),
];

const VISA_NOTE = '第一次续签4,900比索，第二次7,800比索，第三次约4,440比索（预估）；59天签证入境从第二次续签的金额算起，以学校到校实际收取为准。';

const createLocalFees = (): CiaLocalFeeRule[] => [
  fee({ id: 'ssp-ecard', name: 'SSP学习许可 + E-Card', amount: 11800, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '每位学生一次。', sortOrder: 0 }),
  fee({ id: 'acr-i-card', name: 'ACR I-CARD 外国人身份证', amount: 4000, billingRule: 'first-visa-extension', waiveForLongTermVisa: true, includeInTotal: true, note: '第一次续签时办理，只收一次。', sortOrder: 1 }),
  fee({
    id: 'visa-extension', name: '签证续签', amount: 4900, rates: [4900, 7800, 4440], tourist59Rates: [7800, 4440],
    billingRule: 'visa-extension-schedule', waiveForLongTermVisa: true, includeInTotal: true, note: VISA_NOTE, sortOrder: 2,
  }),
  fee({ id: 'utilities', name: '公寓水电费', amount: 1500, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: '住公寓每人每周1,500比索，超出部分另收；酒店已含水电。', sortOrder: 3 }),
  fee({ id: 'deposit', name: '公寓押金', amount: 5000, billingRule: 'once', includeInTotal: true, note: '住公寓的学生交，扣除损耗后退还；酒店押金按酒店规定。', sortOrder: 4 }),
  fee({ id: 'shuttle', name: '班车（可选）', amount: 500, billingRule: 'optional', includeInTotal: false, note: '每人每周500比索，自愿选择。', sortOrder: 5 }),
];

/** The 2027 winter sheet's December offer; the user decided on 2026-12-04 that it halves the whole package price. */
export const PJ_DECEMBER_OFFER_ID = 'december-2026-half';
const PJ_DECEMBER_OFFER: CiaPromotionRule = {
  id: PJ_DECEMBER_OFFER_ID, name: '12月7日开课套餐5折',
  description: '2026年12月6日（周日）到校、7日开课，套餐价（课程和住宿）5折；需在学校指定平台写2次评价，并拍至少1个采访视频。到校学杂费不打折。',
  enabled: true, sortOrder: 0, priority: 0, stackable: false, newStudentsOnly: false,
  discountType: 'percentage', discountValue: 50, appliesTo: 'tuition-and-accommodation', waiveRegistration: false,
  minimumCourseWeeks: 0, minimumAccommodationWeeks: 0,
  arrivalStart: '2026-12-06', arrivalEnd: '2026-12-06', coverageTarget: 'none',
};

const LOCAL_FEE_INTRO = '以下费用到校后用比索缴纳，仅供准备现金参考。签证费用按每位学生的签证类型和停留时间预估；公寓水电费和押金只向住公寓的学生收取，酒店已含水电。班车自愿选择，不计入合计。';

/**
 * PJ is not in the employee editors yet, so its code is not in `CiaContentConfig`'s school-code list. That list lives
 * in the locked CIA folder, so the code is cast here instead (as TALK does).
 */
const PJ_SCHOOL_CODE = 'PJ' as string as CiaContentConfig['schoolCode'];

const ALUMNI_BENEFIT_TEXT = '老学员结业后可享线上一对一英语课程专属优惠，留学爱尔兰及欧美英语学校专属奖学金和优惠。';

export const createDefaultPjContentConfig = (): CiaContentConfig => ({
  schemaVersion: 1,
  schoolCode: PJ_SCHOOL_CODE,
  courses: createCourses(),
  rooms: createRooms(),
  localFees: createLocalFees(),
  quoteSettings: {
    registrationFee: 0,
    futurePriceRegistrationStart: '', futurePriceArrivalStart: '',
    shortStayRatios: {},
    peakSeasonFeePerWeek: 0,
    peakSeasonRanges: [],
    promotions: [PJ_DECEMBER_OFFER],
    localFeeIntro: LOCAL_FEE_INTRO,
    courseTableTitle: 'PJ 成人ESL套餐价（2027年）',
    courseTableNote: '每位学生的套餐价，已含双人间公寓住宿和学校餐厅用餐（以学校安排为准）。最少3周，只有3、4、8、12、16周的价格。',
    groupClassNote: '同一水平的小组开不成时，学校改为一对一授课。',
    roomTableTitle: 'PJ 住宿加价（每4周）',
    roomTableNote: '套餐价已含双人间公寓；单人间每人每周加70美元，Mercure酒店单人入住每人每周加195美元。楼栋、楼层和室友由学校安排。',
    stayPolicyTitle: 'PJ 入住与离校提醒',
    stayPolicies: [
      { label: '入住', value: '公寓下午3点后入住', note: '酒店下午2点后入住；午夜后抵达的，住宿从前一天算起。' },
      { label: '离校', value: '公寓中午12点前退房', note: '酒店不能延迟退房；需要多住的请先向顾问确认费用和空房。' },
    ],
    extraNightRates: [],
  },
  quoteImageSettings: {
    paymentSectionTitle: '学校费用明细',
    paymentNotes: { registration: '套餐价已含注册费', course: '套餐价，已含双人间公寓住宿', accommodation: '套餐外的住宿加价，双人间为0', promotion: '' },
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
      '按学校2027年成人ESL套餐价计算，套餐含双人间公寓住宿。',
      '到校费用、签证按实际发生和学校最新政策确认。',
      '最终以学校价格、空房及开课日期确认为准。',
    ],
  },
  media: [],
});

/** A PJ content document (default or published revision). */
export function isPjContentConfig(value: unknown): value is CiaContentConfig {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === PJ_SCHOOL_CODE
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions)
    && !!content.quoteImageSettings;
}

export const clonePjContentConfig = (value: CiaContentConfig): CiaContentConfig => {
  const defaults = createDefaultPjContentConfig();
  const clone = copyJson(value);
  clone.courses ??= copyJson(defaults.courses);
  clone.rooms ??= copyJson(defaults.rooms);
  clone.localFees ??= copyJson(defaults.localFees);
  clone.quoteSettings ??= copyJson(defaults.quoteSettings);
  clone.quoteSettings.shortStayRatios ??= {};
  clone.quoteSettings.peakSeasonRanges ??= [];
  clone.quoteSettings.promotions ??= [];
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

// CWA's (Curious World Academy, Cebu) versioned content document: courses, rooms, local fees, the long-term
// discount and quote-image copy. The public page (cwa-school-page.component.ts), its calculator (cwa-page-quote.ts),
// the local-fee table and the quote image all read the published version of this document. Keep it pure data.
// Sources: the school's 2027 price list (registrations from 2027-01-01) and 2027 local fee list (from 2027-01-03),
// the 2026 price list (same course and room prices; 2026 local fees for arrivals before 2027-01-03),
// the 2026-11-30 partner notice, and the school's own course and campus texts; see docs/cwa-source-2026-11-30.md.
import {
  CiaContentConfig,
  CiaCourseContent,
  CiaLocalFeeRule,
  CiaPromotionRule,
  CiaRoomContent,
} from '../cia-school/cia-content-config';
import { CALA_PEAK_RANGE_2027 } from '../association-peak-surcharge';

/** Deep copy of plain content data. Not structuredClone, which the WeChat mini program runtime lacks. */
const copyJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const CWA_WORKCATION_COURSE_ID = 'workcation';
/** Workcation Light runs only in the low season: April–June and September–January (2027 price list). */
export const CWA_WORKCATION_MONTHS: readonly number[] = [1, 4, 5, 6, 9, 10, 11, 12];
export const CWA_LONG_TERM_RULE_ID = 'cwa-long-term';
export const CWA_RETURNING_RULE_ID = 'cwa-returning-registration';
export const CWA_LONG_TERM_RULE_KIND = 'cwa-long-term-discount';
/**
 * The school's off-season offer (its 全年度淡季优惠 flyer; user decision 2026-12-03: it stacks with the long-term
 * discount and runs through 2027). No offer for arrivals in the peak, which follows CPILS's 2027 offer blackout
 * (classes starting 2027-05-31 to 08-29, i.e. Sunday arrivals 2027-05-30 to 08-22), so it is two arrival windows.
 */
export const CWA_OFF_SEASON_RULE_KIND = 'cwa-off-season';
export const CWA_OFF_SEASON_RULE_IDS = ['cwa-off-season-spring-2027', 'cwa-off-season-autumn-2027'] as const;
/** The off-season offer also waives registration from this many course weeks. */
export const CWA_OFF_SEASON_FREE_REGISTRATION_WEEKS = 8;
const CWA_OFF_SEASON_TIERS = { '4': 300, '8': 650, '12': 1000, '16': 1350, '20': 1700, '24': 2050 };
/** Visa extensions on a 59-day entry (school's 2027 local fee list), one every 4 weeks from week 9. */
export const CWA_VISA_RATES_59: readonly number[] = [5130, 6400, 5430, 4430];
/**
 * A 30-day entry first extends to 59 days at the usual Cebu fee of about 5,130 pesos, then follows the 59-day steps
 * (cross-school rule, user decision 2026-12-03; the school gives no 30-day list).
 */
export const CWA_VISA_RATES_30: readonly number[] = [5130, ...CWA_VISA_RATES_59];
/**
 * Arrivals from this Sunday pay the 2027 local fees (electricity, water, cleaning, pickup); earlier arrivals pay the
 * 2026 list's amounts. Course and room prices are the same in both lists.
 */
export const CWA_2027_LOCAL_FEE_START = '2027-01-03';

const course = (
  id: string, name: string, tuition: number, schedule: string, suitable: string, note: string, sortOrder: number,
): CiaCourseContent => ({ id, name, tuition, tuition2027: tuition, schedule, suitable, note, enabled: true, sortOrder });

const room = (id: string, name: string, fee: number, note: string, sortOrder: number): CiaRoomContent => ({
  id, name, label: name, code: id.toUpperCase(), location: '校内', group: '校内宿舍', fee, note, enabled: true, sortOrder,
});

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

const OPTION = '选修课（自愿）';
const STANDARD = `4节一对一 + 2节小组课 + ${OPTION}`;
const INTENSIVE = `6节一对一 + 1节小组课 + ${OPTION}`;
const SUPER = `7节一对一 + ${OPTION}`;

/** Every subject has the same three intensities; the 2027 list adds 200 (Intensive) or 300 (Super Intensive) dollars per 4 weeks. */
const subject = (
  prefix: string, title: string, base: number, suitable: string, note: string, sortOrder: number,
): CiaCourseContent[] => [
  course(`${prefix}-standard`, `${title} 标准课程`, base, STANDARD, suitable, note, sortOrder),
  course(`${prefix}-intensive`, `${title} 进阶课程`, base + 200, INTENSIVE, `${suitable}，想多上一对一`, note, sortOrder + 1),
  course(`${prefix}-super-intensive`, `${title} 密集课程`, base + 300, SUPER, `${suitable}，想全部上一对一`, note, sortOrder + 2),
];

const createCourses = (): CiaCourseContent[] => [
  ...subject('esl', '一般英语 ESL', 700, '想全面提升日常英语的学生', '入学分级测试后按水平分班。', 0),
  ...subject('test', '考试英语 TEST', 800, '准备雅思、托福或托业考试的学生', '报名时在雅思、托福、托业中选一项。', 3),
  ...subject('business', '商务英语 BUSINESS', 800, '工作中需要用英语沟通的学生', '入学分级测试后按水平安排。', 6),
  ...subject('working-holiday', '打工度假英语 WORKING HOLIDAY', 800, '准备去海外打工度假的学生', '入学分级测试后按水平安排。', 9),
  course(CWA_WORKCATION_COURSE_ID, '轻工作度假 Workcation Light', 500, '3节一对一', '边工作边学英语的成人',
    '一般英语内容；仅在淡季开课（4–6月、9月–次年1月），整段课程都须在淡季内。', 12),
];

const createRooms = (): CiaRoomContent[] => [
  room('single', '单人间', 1400, '一人一间。', 0),
  room('twin', '双人间', 900, '两人一间。', 1),
  room('triple', '三人间', 800, '三人一间。', 2),
  room('quad', '四人间', 700, '四人一间，上下铺，费用最低。', 3),
];

const createLocalFees = (): CiaLocalFeeRule[] => [
  fee({ id: 'ssp', name: 'SSP特殊学习许可', amount: 7800, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '移民局收取的学习许可，一次性。', sortOrder: 0 }),
  fee({ id: 'ssp-e-card', name: 'SSP E-CARD', amount: 4500, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '与SSP一起办理，只收一次。', sortOrder: 1 }),
  fee({ id: 'acr-i-card', name: 'ACR I-CARD 外国人身份证', amount: 4500, billingRule: 'first-visa-extension', waiveForLongTermVisa: true, includeInTotal: true, note: '第一次续签时办理，只收一次。', sortOrder: 2 }),
  fee({
    id: 'visa-extension', name: '签证续签', amount: 5130, rates: [...CWA_VISA_RATES_30], tourist59Rates: [...CWA_VISA_RATES_59],
    billingRule: 'visa-extension-schedule', waiveForLongTermVisa: true, includeInTotal: true,
    note: '59天签证入境：9–12周共5,130比索，13–16周共11,530比索，17–20周共16,960比索，21–24周共21,390比索。30天签证入境第5周先续签到59天，约5,130比索，之后同59天签证。以实际办理为准。', sortOrder: 3,
  }),
  fee({ id: 'student-id', name: '学生证', amount: 500, billingRule: 'once', includeInTotal: true, note: '一次性费用。', sortOrder: 4 }),
  fee({ id: 'electricity', name: '电费', amount: 800, futureEffectiveStart: CWA_2027_LOCAL_FEE_START, futureAmount: 900, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: '2027年1月3日起入学每周900比索（此前入学每周800比索），按住宿周数计算。', sortOrder: 5 }),
  fee({ id: 'water', name: '水费', amount: 300, futureEffectiveStart: CWA_2027_LOCAL_FEE_START, futureAmount: 400, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: '2027年1月3日起入学每周400比索（此前入学每周300比索），按住宿周数计算。', sortOrder: 6 }),
  fee({ id: 'cleaning', name: '清洁管理费', amount: 600, futureEffectiveStart: CWA_2027_LOCAL_FEE_START, futureAmount: 700, billingRule: 'per-accommodation-period', periodWeeks: 1, includeInTotal: true, note: '2027年1月3日起入学每周700比索（此前入学每周600比索），按住宿周数计算。', sortOrder: 7 }),
  fee({ id: 'pickup', name: '机场接机', amount: 1500, futureEffectiveStart: CWA_2027_LOCAL_FEE_START, futureAmount: 1600, billingRule: 'once', includeInTotal: true, note: '宿务麦克坦机场接机，一次性；2027年1月3日起入学1,600比索（此前入学1,500比索）。', sortOrder: 8 }),
  fee({ id: 'deposit', name: '押金', amount: 1500, billingRule: 'once', includeInTotal: true, note: '学校收取的押金，按学校规定结算。', sortOrder: 9 }),
  fee({ id: 'books', name: '教材费', amount: 1000, secondaryAmount: 1800, secondaryLabel: '每本最高', billingRule: 'optional', includeInTotal: false, note: '入学时学校免费提供一本教材；之后换书或加购每本约1,000–1,800比索，按教材不同。', sortOrder: 10 }),
  fee({ id: 'course-change', name: '到校后换课', amount: 1000, billingRule: 'optional', includeInTotal: false, note: '到校后申请更换课程时收取。', sortOrder: 11 }),
];

const createPromotions = (): CiaPromotionRule[] => [
  promotion({
    id: CWA_LONG_TERM_RULE_ID, name: '长期报名折扣', sortOrder: 0, ruleKind: CWA_LONG_TERM_RULE_KIND, discountType: 'fixed',
    description: '学校2027年价格表：课程报满8周减20美元，12周减40美元，16周减60美元，20周减80美元，24周减100美元',
    discountTiers: { '8': 20, '12': 40, '16': 60, '20': 80, '24': 100 },
  }),
  promotion({ id: CWA_RETURNING_RULE_ID, name: '老学员返校', description: '老学员返校免收一次性注册费。', sortOrder: 1, appliesTo: 'school-total', waiveRegistration: true }),
  promotion({
    id: CWA_OFF_SEASON_RULE_IDS[0], name: '学校淡季优惠', sortOrder: 2, ruleKind: CWA_OFF_SEASON_RULE_KIND, discountType: 'fixed',
    description: '2027/05/29前入学：课程报满4周减300美元，8周650，12周1,000，16周1,350，20周1,700，24周2,050美元；报满8周免注册费；可与长期报名折扣叠加',
    discountTiers: { ...CWA_OFF_SEASON_TIERS }, waiveRegistration: true, minimumCourseWeeks: 4, arrivalEnd: '2027-05-29',
  }),
  promotion({
    id: CWA_OFF_SEASON_RULE_IDS[1], name: '学校淡季优惠', sortOrder: 3, ruleKind: CWA_OFF_SEASON_RULE_KIND, discountType: 'fixed',
    description: '2027/08/29–12/31入学：课程报满4周减300美元，8周650，12周1,000，16周1,350，20周1,700，24周2,050美元；报满8周免注册费；可与长期报名折扣叠加',
    discountTiers: { ...CWA_OFF_SEASON_TIERS }, waiveRegistration: true, minimumCourseWeeks: 4, arrivalStart: '2027-08-29', arrivalEnd: '2027-12-31',
  }),
];

const LOCAL_FEE_INTRO = '以下费用由学校、移民局及相关部门收取，入学说明会时用比索缴纳，仅供准备现金参考。签证费用按每位学生选择的签证类型和停留时间预估；电费、水费和清洁管理费按住宿周数计算。';

/**
 * CWA is not in the employee editors yet, so its code is not in `CiaContentConfig`'s school-code list. That list
 * lives in the locked CIA folder, so the code is cast here instead.
 */
const CWA_SCHOOL_CODE = 'CWA' as string as CiaContentConfig['schoolCode'];

const ALUMNI_BENEFIT_TEXT = '老学员结业后可享线上一对一英语课程专属优惠，留学爱尔兰及欧美英语学校专属奖学金和优惠。';

export const createDefaultCwaContentConfig = (): CiaContentConfig => ({
  schemaVersion: 1,
  schoolCode: CWA_SCHOOL_CODE,
  courses: createCourses(),
  rooms: createRooms(),
  localFees: createLocalFees(),
  quoteSettings: {
    registrationFee: 150,
    futurePriceRegistrationStart: '', futurePriceArrivalStart: '',
    shortStayRatios: { '1': 0.45, '2': 0.65, '3': 0.85 },
    peakSeasonFeePerWeek: 60,
    peakSeasonRanges: [{ id: 'cala-2027', label: '2027暑期旺季', start: CALA_PEAK_RANGE_2027.start, end: CALA_PEAK_RANGE_2027.end, enabled: true }],
    promotions: createPromotions(),
    localFeeIntro: LOCAL_FEE_INTRO,
    courseTableTitle: 'CWA 2027年4周课程费',
    courseTableNote: '学校2026年与2027年价格表的课程和住宿价格相同。每节课50分钟，小组课一般最多8人。',
    groupClassNote: '小组课一般最多8人；选修课一般在周二至周四17:00–17:45，当天16:00前登记，以学校实际安排为准。',
    roomTableTitle: 'CWA 2027年4周住宿费',
    roomTableNote: '每人价格，含每天三餐（周一至周日，含节假日）和增值税。',
    stayPolicyTitle: 'CWA 入住与管理提醒',
    stayPolicies: [
      { label: '入住日期', value: '周日入住', note: '周一08:00在一楼大厅集合，第一天是说明会和分级测试，不上正式课程。' },
      { label: '退房日期', value: '课程结束的周六', note: '提前到或延住每晚2,000比索，视空房而定。' },
      { label: '管理模式', value: '有门禁', note: '成人次日有课22:00前回校，次日无课24:00前；未成年人须由成人陪同外出，20:00前回校。' },
    ],
    extraNightRates: [{ label: '每晚（入学前一晚或课程结束后）', amount: 2000 }],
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
      '按学校2026、2027年价格表计算（两年课程和住宿价格相同）。',
      '到校费用、签证与教材按实际发生和学校最新政策确认。',
      '最终以学校价格、空房及优惠确认为准。',
    ],
  },
  media: [],
});

/** A CWA content document (default or published revision). */
export function isCwaContentConfig(value: unknown): value is CiaContentConfig {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === CWA_SCHOOL_CODE
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions)
    && !!content.quoteImageSettings;
}

export const cloneCwaContentConfig = (value: CiaContentConfig): CiaContentConfig => {
  const defaults = createDefaultCwaContentConfig();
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

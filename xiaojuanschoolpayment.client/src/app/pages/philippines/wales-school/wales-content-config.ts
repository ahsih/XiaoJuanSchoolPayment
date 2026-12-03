// WALES Baguio City Academy's versioned employee content document: courses, rooms, local fees, offers and quote-image
// copy. The public page (wales-school-page.component.ts), its calculator (wales-page-quote.ts), the local-fee table and
// the quote image all read the published version of this document. Keep it pure data (no Angular, DOM or storage).
// Prices and rules: the school's 2026 price sheet (11 courses, 16 rooms, local fees), the agent portal's notices and
// offers for 思达启航 (read 2026-12-02: utilities 4,000 pesos, 2027 summer minimum, short-stay ratios) and the BESA 2027 peak. Course and room descriptions follow the school's website
// (walesph.com/zh/bca, read 2026-12-02). Sources and open questions: docs/wales-source-2026-12-02.md.
// The ids are the ones the employee editor already used (remaining-content-config.ts before 2026-12-02), so a
// published revision keeps matching.
import type {
  CiaContentConfig,
  CiaCourseContent,
  CiaLocalFeeRule,
  CiaPromotionRule,
  CiaRoomContent,
} from '../cia-school/cia-content-config';
import { ASSOCIATION_PEAK_POLICY_VERSION } from '../association-peak-surcharge';

/** Deep copy of plain content data. Not structuredClone, which the WeChat mini program runtime lacks. */
const copyJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const WALES_SCHOOL_CODE = 'WALES' as const;
export const WALES_PTE_COURSE_ID = 'pte';
export const WALES_GUARANTEE_COURSE_ID = 'ielts-guarantee';
export const WALES_JUNIOR_COURSE_IDS: readonly string[] = ['junior-esl', 'junior-ielts'];
/** Textbooks: 1,500 pesos per four course weeks for these courses, 2,000 for every other course (price sheet). */
export const WALES_LIGHT_TEXTBOOK_COURSE_IDS: readonly string[] = ['eep-lite', 'eep', 'infinity-lite'];
export const WALES_PTE_WEEKS: readonly number[] = [4, 8, 12];
export const WALES_GUARANTEE_WEEKS: readonly number[] = [8, 12, 16, 20, 24];
/** Portal notice: a stay starting 2027/06/20–08/08 must book at least six weeks. */
export const WALES_SUMMER_MINIMUM = { start: '2027-06-20', end: '2027-08-08', weeks: 6 } as const;

// Offers the school's agent portal lists for 思达启航 (read 2026-12-02); the school deducts them on its invoice.
export const WALES_GENERAL_RULE_ID = 'wales-general-2027';
export const WALES_LONG_TERM_RULE_ID = 'wales-long-term';
export const WALES_PEAK_OFFER_RULE_ID = 'wales-peak-offer-2027';
/** 2027 summer weeks: an overlapping stay loses the general offer; the summer offer skips these weeks. */
export const WALES_SUMMER_2027 = { start: '2027-06-27', end: '2027-08-21' } as const;
/** General offer: 20% of tuition and room for weeks starting 2026/11/29–2027/12/31, dormitory students. */
export const WALES_GENERAL_OFFER = {
  id: WALES_GENERAL_RULE_ID, percent: 20, weeks: { start: '2026-11-29', end: '2027-12-31' }, noneIfOverlap: WALES_SUMMER_2027,
} as const;
/** Summer offer: 10% of the weeks after the summer peak for a stay of 8+ weeks starting 2027/06/27–08/20. */
export const WALES_PEAK_OFFER = {
  id: WALES_PEAK_OFFER_RULE_ID, percent: 10, weeks: { start: '2027-06-27', end: '2028-12-31' },
  starts: { start: '2027-06-27', end: '2027-08-20' }, excludeWeeks: { start: '2027-06-27', end: '2027-08-20' }, minWeeks: 8,
} as const;
/** Long-term offer: dollars off at 12/16/20/24 course weeks; not for stays starting in a summer peak. */
export const WALES_LONG_TERM_TIERS: ReadonlyArray<{ weeks: number; amount: number }> = [
  { weeks: 24, amount: 300 }, { weeks: 20, amount: 200 }, { weeks: 16, amount: 150 }, { weeks: 12, amount: 100 },
];
export const WALES_LONG_TERM_STARTS = { start: '2026-06-28', end: '2028-12-30' } as const;
export const WALES_LONG_TERM_BLOCKED_STARTS: ReadonlyArray<{ start: string; end: string }> = [
  { start: '2026-06-28', end: '2026-08-08' }, { start: '2027-06-27', end: '2027-08-21' },
];

const course = (
  id: string, name: string, tuition: number, schedule: string, suitable: string, note: string, sortOrder: number,
): CiaCourseContent => ({ id, name, tuition, tuition2027: tuition, schedule, suitable, note, enabled: true, sortOrder });

const room = (
  id: string, label: string, group: string, fee: number, note: string, sortOrder: number,
): CiaRoomContent => ({ id, name: `${group}｜${label}`, label, code: id, location: '校内', group, fee, note, enabled: true, sortOrder });

const fee = (value: Omit<CiaLocalFeeRule, 'currency' | 'enabled'>): CiaLocalFeeRule => ({
  ...value, currency: 'PHP', enabled: true,
});

const promotion = (value: Partial<CiaPromotionRule> & Pick<CiaPromotionRule, 'id' | 'name' | 'description' | 'sortOrder'>): CiaPromotionRule => ({
  enabled: true, priority: value.sortOrder * 10, stackable: false, newStudentsOnly: false,
  discountType: 'fixed', discountValue: 0, appliesTo: 'school-total', waiveRegistration: false,
  minimumCourseWeeks: 0, minimumAccommodationWeeks: 0, coverageTarget: 'none', ...value,
});

const createCourses = (): CiaCourseContent[] => [
  course('eep-lite', 'EEP Lite 生活口语（轻量）', 650, '3节一对一', '旅行、打工度假、陪读家长和学习时间有限的人', '以口语和生活场景为主，语法和阅读较少；零基础（CEFR A0）可报，15周岁起。', 0),
  course('eep', 'EEP 生活口语', 800, '4节一对一 + 1节小组课', '想尽快掌握旅行和日常英语的人', '以口语和生活场景为主，语法和阅读较少；零基础（CEFR A0）可报，15周岁起。', 1),
  course('infinity-lite', 'Infinity Lite 综合英语', 750, '3节一对一 + 1节小组课', '想每天少上几节课、下午留时间自习的人', '听说读写均衡的综合英语（ESL）；CEFR A1起，15周岁起。', 2),
  course('infinity-standard', 'Infinity Standard 综合英语', 880, '4节一对一 + 2节小组课', '高中生、大学生、求职者和留学准备', '听说读写均衡的综合英语（ESL）；CEFR A1起，15周岁起。', 3),
  course('infinity-intensive', 'Infinity Intensive 综合英语（强化）', 1000, '5节一对一 + 3节小组课 + 夜间课程（周二至周四19:00–20:30）', '想每天多上课、进步更快的人', '学校核心课程，每天上到晚上；夜间课程已含在内。CEFR A1起，15周岁起。', 4),
  course('infinity-pro', 'Infinity PRO 职场英语', 1200, '4节一对一 + 3节小组课', '大学生、研究生和职场人士', '侧重职场口语、写作和演讲；建议CEFR B1以上，18周岁起。', 5),
  course(WALES_PTE_COURSE_ID, 'PTE 备考', 1200, '5节一对一 + 2节小组课', '准备澳大利亚、新西兰签证或升学的人', '只开4、8、12周；PTE 39分起（不到39分先上Infinity Intensive），15周岁起；须自备笔记本电脑或平板和带麦克风的耳机。到校另付PTE模考及当地费用。', 6),
  course('ielts', 'IELTS 雅思常规班', 1200, '5节一对一 + 2节小组课', '准备升学、移民或打工度假的人', '雅思3.0分起可报，低于3.5分建议先读Infinity Intensive；15周岁起。', 7),
  course(WALES_GUARANTEE_COURSE_ID, 'IELTS Guarantee 雅思保分班', 1300, '6节一对一 + 2节小组课 + 晚间督导自习（19:00–21:00）', '有时间限制、要在约定期限内拿到目标分的人', '8周起报；入学前须做30–35分钟在线评估，保分只在满足学校全部保分条件时有效。到校另付雅思考试及当地费用。', 8),
  course('junior-esl', 'Junior ESL 青少年英语', 1300, '5节一对一 + 3节小组课', '7–14周岁的孩子', '未满15周岁须有监护人同行（家长也须报名课程）；校内全英语政策。', 9),
  course('junior-ielts', 'Junior IELTS 青少年雅思', 1400, '5节一对一 + 2节小组课', '12–14周岁、雅思约4.0的孩子', '未满15周岁须有监护人同行（家长也须报名课程）；校内全英语政策。', 10),
];

const STUDIO_NOTE = '每人4周价格；独立卫浴，房内一般有冰箱、电热水壶、微波炉和保险箱，不能做饭。';
const PREMIUM_NOTE = '每人4周价格；一房一厅，一般配简易厨房（电磁炉）、冰箱、微波炉和电视。';
const CONDO_NOTE = '每人4周价格；公寓式房型，一般有厨房和客厅；具体房间由学校安排。';
const SHARE_NOTE = '每人4周价格；顶层共享住宅，卧室独立，共用卫浴、客厅和厨房。';

const createRooms = (): CiaRoomContent[] => [
  room('lower-studio-single', 'Lower Studio 单人', 'Studio单间', 1200, STUDIO_NOTE, 0),
  room('lower-studio-family-2', 'Lower Studio 家庭2人', 'Studio单间', 900, STUDIO_NOTE, 1),
  room('upper-studio-single', 'Upper Studio 单人', 'Studio单间', 1300, STUDIO_NOTE, 2),
  room('upper-studio-family-2', 'Upper Studio 家庭2人', 'Studio单间', 1000, STUDIO_NOTE, 3),
  room('lower-premium-studio-single', 'Lower Premium 单人', 'Premium高级单间', 1600, PREMIUM_NOTE, 4),
  room('lower-premium-studio-double', 'Lower Premium 双人', 'Premium高级单间', 1100, PREMIUM_NOTE, 5),
  room('lower-premium-studio-family-3', 'Lower Premium 家庭3人', 'Premium高级单间', 930, PREMIUM_NOTE, 6),
  room('upper-premium-studio-single', 'Upper Premium 单人', 'Premium高级单间', 1700, PREMIUM_NOTE, 7),
  room('upper-premium-studio-double', 'Upper Premium 双人', 'Premium高级单间', 1200, PREMIUM_NOTE, 8),
  room('upper-premium-studio-family-3', 'Upper Premium 家庭3人', 'Premium高级单间', 1030, PREMIUM_NOTE, 9),
  room('condo-type-semi-single', 'Condo 半单人', 'Condo公寓', 1400, CONDO_NOTE, 10),
  room('condo-type-family-3', 'Condo 家庭3人', 'Condo公寓', 1080, CONDO_NOTE, 11),
  room('condo-type-family-4', 'Condo 家庭4人', 'Condo公寓', 1075, CONDO_NOTE, 12),
  room('share-type-single-veranda', 'Share 单人（带露台）', 'Share共享', 1150, SHARE_NOTE, 13),
  room('share-type-single', 'Share 单人', 'Share共享', 1050, SHARE_NOTE, 14),
  room('share-type-double', 'Share 双人', 'Share共享', 950, SHARE_NOTE, 15),
];

const createLocalFees = (): CiaLocalFeeRule[] => [
  fee({ id: 'ssp', name: 'SSP特别学习许可', amount: 7800, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '由学校向移民局申请；有效期约6个月，超过6个月须重新办理。', sortOrder: 0 }),
  fee({ id: 'ssp-card', name: 'SSP I-CARD', amount: 4500, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '与SSP一起办理，只收一次。', sortOrder: 1 }),
  fee({ id: 'visa', name: '签证续签', amount: 6410, rates: [6410, 4440], tourist59Rates: [6410, 4440], billingRule: 'visa-extension-schedule', waiveForLongTermVisa: true, includeInTotal: true, note: '首次6,410比索，之后每次4,440比索（每次约30天）；以实际获准停留期限为准。', sortOrder: 2 }),
  fee({ id: 'acr', name: 'ACR I-CARD 外国人登记证', amount: 4000, billingRule: 'first-visa-extension', waiveForLongTermVisa: true, includeInTotal: true, note: '首次续签时办理，只收一次。', sortOrder: 3 }),
  fee({ id: 'management', name: '管理费', amount: 1000, billingRule: 'per-accommodation-period', periodWeeks: 4, includeInTotal: true, note: '每4个住宿周1,000比索，按住宿周数比例计算。', sortOrder: 4 }),
  fee({ id: 'utilities', name: '水电费', amount: 4000, billingRule: 'per-accommodation-period', periodWeeks: 4, includeInTotal: true, note: '每4个住宿周4,000比索（2026/10/01起报名适用），按住宿周数比例计算。', sortOrder: 5 }),
  fee({ id: 'student-id', name: '学生证', amount: 300, billingRule: 'once', includeInTotal: true, note: '一次性费用。', sortOrder: 6 }),
  fee({ id: 'deposit', name: '宿舍押金', amount: 5000, billingRule: 'once', includeInTotal: true, note: '退宿时按学校规定退还。', sortOrder: 7 }),
  fee({ id: 'textbook', name: '教材费', amount: 2000, secondaryAmount: 1500, secondaryLabel: 'EEP Lite／EEP／Infinity Lite', billingRule: 'per-course-period', periodWeeks: 4, includeInTotal: true, note: '每4个课程周2,000比索；EEP Lite、EEP和Infinity Lite为1,500比索。', sortOrder: 8 }),
  fee({ id: 'pte-fee', name: 'PTE模考及当地费用', amount: 8000, rates: [8000, 9000, 11000], billingRule: 'once', includeInTotal: true, note: '仅PTE课程：4／8／12周分别为8,000／9,000／11,000比索。', sortOrder: 9 }),
  fee({ id: 'ielts-guarantee-fee', name: 'IELTS Guarantee考试及当地费用', amount: 18000, billingRule: 'once', includeInTotal: true, note: '仅雅思保分班，每期18,000比索。', sortOrder: 10 }),
  fee({ id: 'pickup-group', name: '团体接机（马尼拉或克拉克）', amount: 3000, billingRule: 'once', includeInTotal: true, note: '学校指定周日安排；具体日期报名时确认。', sortOrder: 11 }),
  fee({ id: 'pickup-private-manila', name: '马尼拉机场专车接机', amount: 12000, billingRule: 'once', includeInTotal: true, note: '按车计费，每车最多6人，同行可合乘。', sortOrder: 12 }),
  fee({ id: 'pickup-private-clark', name: '克拉克机场专车接机', amount: 8000, billingRule: 'once', includeInTotal: true, note: '按车计费，每车最多6人，同行可合乘。', sortOrder: 13 }),
  fee({ id: 'extra-one-to-one', name: '加一对一课（EEP／Infinity）', amount: 7000, secondaryLabel: '每4周', billingRule: 'optional', includeInTotal: false, note: '按需申请，是否有空位以学校安排为准；雅思课程8,000比索，青少年课程9,000比索。', sortOrder: 14 }),
  fee({ id: 'extra-group', name: '加小组课（EEP／Infinity）', amount: 5000, secondaryLabel: '每4周', billingRule: 'optional', includeInTotal: false, note: '按需申请，是否开班以学校安排为准。', sortOrder: 15 }),
  fee({ id: 'extra-night', name: '提前入住／延住', amount: 1000, secondaryAmount: 2000, secondaryLabel: '其他房型', billingRule: 'optional', includeInTotal: false, note: 'Share房型每晚1,000比索，其他房型每晚2,000比索，不含餐；须先确认空房。', sortOrder: 16 }),
];

const createPromotions = (): CiaPromotionRule[] => [
  promotion({
    id: WALES_GENERAL_RULE_ID, name: '2027学费住宿8折', sortOrder: 0, ruleKind: 'wales-general', stackable: true,
    description: '2026/11/29–2027/12/31期间的学习周，学费和住宿费8折（住校学生）；学习期间与2027/06/27–08/21有重叠则不享此优惠。',
    discountType: 'percentage', discountValue: 20, appliesTo: 'tuition-and-accommodation',
  }),
  promotion({
    id: WALES_LONG_TERM_RULE_ID, name: '长期就读优惠', sortOrder: 1, ruleKind: 'wales-long-term', stackable: true,
    description: '课程满12／16／20／24周分别减100／150／200／300美元；2027/06/27–08/21期间开学的不享此优惠。',
  }),
  promotion({
    id: WALES_PEAK_OFFER_RULE_ID, name: '2027暑期开学优惠', sortOrder: 2, ruleKind: 'wales-peak-offer', stackable: true,
    description: '2027/06/27–08/20期间开学且读满8周，暑期旺季以外的学习周学费和住宿费9折。',
    discountType: 'percentage', discountValue: 10, appliesTo: 'tuition-and-accommodation',
  }),
];

const LOCAL_FEE_INTRO = '以下费用到校后用比索交给学校，金额按每位学生的签证、周数、课程、住宿和接机预估；延长学习时只补交延长部分，押金、学生证和I-CARD不重复收取。';

const ALUMNI_BENEFIT_TEXT = '老学员结业后可享线上一对一英语课程专属优惠，留学爱尔兰及欧美英语学校专属奖学金和优惠。';

export const createDefaultWalesContentConfig = (): CiaContentConfig => ({
  schemaVersion: 1,
  schoolCode: WALES_SCHOOL_CODE,
  courses: createCourses(),
  rooms: createRooms(),
  localFees: createLocalFees(),
  quoteSettings: {
    registrationFee: 100,
    futurePriceRegistrationStart: '', futurePriceArrivalStart: '',
    shortStayRatios: { '1': 0.4, '2': 0.65, '3': 0.85 },
    peakSeasonFeePerWeek: 60,
    peakSeasonRanges: [{ id: 'wales-peak-2027', label: '2027暑期旺季', start: '2027-06-27', end: '2027-08-22', enabled: true }],
    peakSeasonPolicyVersion: ASSOCIATION_PEAK_POLICY_VERSION,
    promotions: createPromotions(),
    localFeeIntro: LOCAL_FEE_INTRO,
    courseTableTitle: 'WALES 碧瑶校区 4周课程费',
    courseTableNote: '以下为每天的课时，课程费按4周计算（2026年价目表）；可报1–24周：1、2、3周分别按4周价格的40%、65%、85%，4周以上按周数比例。',
    groupClassNote: '小组课一般约7人一班；具体科目在周一分级测试后由学校安排。',
    roomTableTitle: 'WALES 碧瑶校区 4周住宿费',
    roomTableNote: '每人4周价格，含餐（平日三餐，周末和假日两餐），提供清真餐和素食；家庭房和多人房也按每人计价，空房须先确认。',
    stayPolicyTitle: 'WALES 入住与管理提醒',
    stayPolicies: [
      { label: '入住日期', value: '周日入住，周一分级测试后开课', note: '课程和住宿都按周日至周六为一周计算；结课当周的课上到周五。' },
      { label: '门禁', value: '平日22:00；周五、周六晚和公众假日前一晚到次日凌晨2:00', note: '未满15周岁须有监护人同行。' },
      { label: '管理模式', value: '小校，非斯巴达', note: '夜间课程只有Infinity Intensive自动包含，其他课程可另付费申请（雅思保分班除外）。' },
      { label: '2027暑期', value: '2027/06/20–08/08期间开学至少报6周', note: '短期就读请选这段时间以外的开学日期。' },
    ],
    extraNightRates: [
      { label: 'Share房型', amount: 1000 },
      { label: '其他房型', amount: 2000 },
    ],
  },
  quoteImageSettings: {
    paymentSectionTitle: '学校费用明细',
    paymentNotes: { registration: '一次性费用，新学员和返校老学员都收取', course: '', accommodation: '', promotion: '' },
    promotionNotes: {
      [WALES_GENERAL_RULE_ID]: '按学习周计算；与2027暑期重叠则不享。',
      [WALES_LONG_TERM_RULE_ID]: '按课程总周数分档。',
      [WALES_PEAK_OFFER_RULE_ID]: '只计暑期旺季以外的学习周。',
    },
    localFeeSectionTitle: '到校后学杂费明细',
    localFeeIntro: LOCAL_FEE_INTRO,
    localFeeNotes: {},
    supplementalFeeNotes: {},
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
    footerNotes: ['价格、优惠名额、房型空位和当地费用以WALES正式账单为准。', '到校费用、签证与教材按实际发生和学校最新政策确认。'],
  },
  media: [],
});

/**
 * Fills a saved or previewed document up to the current schema; returns a copy. Fee and offer rules the calculator needs
 * that an older published revision lacks (教材费, 接机 …) are added from the defaults by id.
 */
export const cloneWalesContentConfig = (value: CiaContentConfig): CiaContentConfig => {
  const defaults = createDefaultWalesContentConfig();
  if (value?.schemaVersion !== 1 || value.schoolCode !== WALES_SCHOOL_CODE) return defaults;
  const clone = copyJson(value);
  clone.courses ??= copyJson(defaults.courses);
  clone.rooms ??= copyJson(defaults.rooms);
  clone.localFees ??= [];
  for (const rule of defaults.localFees) {
    if (!clone.localFees.some(item => item.id === rule.id)) clone.localFees.push(copyJson(rule));
  }
  clone.quoteSettings = { ...copyJson(defaults.quoteSettings), ...(clone.quoteSettings ?? {}) };
  clone.quoteSettings.peakSeasonRanges ??= copyJson(defaults.quoteSettings.peakSeasonRanges);
  // A revision saved before the joint BESA notice took effect gets the confirmed 2027 range and rate (as before 2026-12-02).
  if ((clone.quoteSettings.peakSeasonPolicyVersion ?? 0) < ASSOCIATION_PEAK_POLICY_VERSION) {
    const confirmed = defaults.quoteSettings.peakSeasonRanges[0];
    const saved = clone.quoteSettings.peakSeasonRanges.find(range => range.id === confirmed.id || range.label === confirmed.label);
    if (saved) Object.assign(saved, confirmed); else clone.quoteSettings.peakSeasonRanges.push(copyJson(confirmed));
    clone.quoteSettings.peakSeasonFeePerWeek = 60;
    clone.quoteSettings.peakSeasonPolicyVersion = ASSOCIATION_PEAK_POLICY_VERSION;
  }
  clone.quoteSettings.promotions ??= [];
  for (const rule of defaults.quoteSettings.promotions) {
    if (!clone.quoteSettings.promotions.some(item => item.id === rule.id)) clone.quoteSettings.promotions.push(copyJson(rule));
  }
  clone.quoteSettings.stayPolicies ??= copyJson(defaults.quoteSettings.stayPolicies);
  clone.quoteSettings.extraNightRates ??= copyJson(defaults.quoteSettings.extraNightRates);
  clone.quoteImageSettings = { ...copyJson(defaults.quoteImageSettings), ...(clone.quoteImageSettings ?? {}) };
  clone.quoteImageSettings.paymentNotes = { ...defaults.quoteImageSettings.paymentNotes, ...(clone.quoteImageSettings.paymentNotes ?? {}) };
  clone.quoteImageSettings.promotionNotes = { ...defaults.quoteImageSettings.promotionNotes, ...(clone.quoteImageSettings.promotionNotes ?? {}) };
  clone.quoteImageSettings.localFeeNotes ??= {};
  clone.quoteImageSettings.supplementalFeeNotes ??= {};
  clone.quoteImageSettings.footerNotes = (clone.quoteImageSettings.footerNotes ?? []).map(note => note.replace(/思达游学/g, '思达启航'));
  clone.media ??= [];
  return clone;
};

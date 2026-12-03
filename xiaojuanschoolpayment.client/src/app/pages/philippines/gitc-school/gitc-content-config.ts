// GITC College's versioned content documents, one per campus page (Iloilo and Cebu): courses, rooms, local fees and
// quote-image copy. The pages (gitc-school-page.component.ts), the calculator (gitc-page-quote.ts), the local-fee
// table and the quote image all read these documents. Keep this file pure data (no Angular, DOM or storage), so the
// WeChat mini program can bundle it later.
// Sources (school's own Google Drive folder, read 2026-11-30; see docs/gitc-source-2026-11-30.md): the English
// brochure of 2026-11-11 and the Chinese manual, both filed under "From 15 Feb 2027" (the price list from that date);
// the Chinese manual of 2026-09-03 (the current price list); the 2026 local-fee sheet of 2026-09-16; the Iloilo
// IELTS & TOEIC Score Guarantee sheets (CN/EN, 2026-11-26) and the campus orientation and rules files.
import type {
  CiaContentConfig,
  CiaCourseContent,
  CiaLocalFeeRule,
  CiaPromotionRule,
  CiaQuoteSettings,
  CiaRoomContent,
} from '../cia-school/cia-content-config';

/** Deep copy of plain content data. Not structuredClone, which the WeChat mini program runtime lacks. */
const copyJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export type GitcCampus = 'iloilo' | 'cebu';

export const GITC_ILOILO_CODE = 'GITC-ILOILO';
export const GITC_CEBU_CODE = 'GITC-CEBU';
export const gitcSchoolCode = (campus: GitcCampus): string => (campus === 'iloilo' ? GITC_ILOILO_CODE : GITC_CEBU_CODE);

/**
 * GITC's new price list applies from 15 February 2027 (a Monday), so from the Sunday arrival of 14 February 2027.
 * An earlier first arrival keeps the current list for the whole stay. Both lists are in the documents: `tuition` and
 * room `fee` hold the list from 2027-02-15, `tuitionBefore2027` and `feeBefore2027` the current one.
 */
export const GITC_2027_PRICE_ARRIVAL = '2027-02-14';
/** The course list and room cards show the current prices before this local date, then only the 2027 ones. */
export const GITC_CURRENT_PRICES_UNTIL = GITC_2027_PRICE_ARRIVAL;

/** The score-guarantee courses: 12 to 24 weeks in steps of 4 (the school's terms and the Iloilo program sheet). */
export const GITC_GUARANTEE_COURSE_IDS: readonly string[] = ['ielts-guarantee', 'toeic-guarantee'];
export const GITC_GUARANTEE_WEEKS: readonly number[] = [12, 16, 20, 24];

/** Extra one-to-one class: 150 dollars per class a day for 4 weeks (both price lists). */
export const GITC_EXTRA_ONE_TO_ONE_FEE = 150;
export const GITC_RETURNING_RULE_ID = 'gitc-returning-registration';

/** GITC-only course fields: the current list's tuition and daily classes, where they differ from the 2027 list. */
export type GitcCourseContent = CiaCourseContent & { tuitionBefore2027?: number; scheduleBefore2027?: string };
/** GITC-only room field: the current list's price per 4 weeks. */
export type GitcRoomContent = CiaRoomContent & { feeBefore2027?: number };

const course = (
  id: string, name: string, tuition: number, tuitionBefore2027: number, schedule: string, suitable: string, note: string,
  sortOrder: number, extra: Partial<GitcCourseContent> = {},
): GitcCourseContent => ({
  id, name, tuition, tuition2027: tuition, tuitionBefore2027, schedule, suitable, note, enabled: true, sortOrder, ...extra,
});

const room = (
  id: string, name: string, group: string, location: '校内' | '校外', fee: number, feeBefore2027: number, note: string,
  sortOrder: number,
): GitcRoomContent => ({ id, name, label: name, code: '', location, group, fee, feeBefore2027, note, enabled: true, sortOrder });

const fee = (value: Omit<CiaLocalFeeRule, 'currency' | 'enabled'>): CiaLocalFeeRule => ({ ...value, currency: 'PHP', enabled: true });

const SELF_STUDY_OPTIONAL = '周日至周四19:00–21:00晚自习可自选';
const GUARANTEE_NOTE = '至少12周（12／16／20／24周）；入学分数、目标分数和保分条件见课程说明。';

const createCourses = (campus: GitcCampus): GitcCourseContent[] => {
  const guaranteeSchedule = campus === 'iloilo'
    ? '4节一对一 + 4节小组课 + 每天18:30–22:30必修晚自习（老师在场）'
    : '4节一对一 + 4节小组课 + 必修晚自习';
  const guaranteeSuitable = campus === 'iloilo'
    ? '有明确目标分、能保证全勤和每天4小时晚自习的学生'
    : '有明确目标分、能保证全勤和晚自习的学生';
  return [
    course('esl-basic', '综合英语基础 ESL BASIC', 700, 700, `3节一对一 + 2节小组课；${SELF_STUDY_OPTIONAL}`,
      '零基础、想轻松打基础，或想边学英语边打高尔夫、旅行的学生', '每节45分钟。', 0),
    course('esl-regular', '综合英语常规 ESL REGULAR', 850, 800, `4节一对一 + 3节小组课；${SELF_STUDY_OPTIONAL}`,
      '想系统提高听说读写、以后准备考试的学生', '每节45分钟。', 1),
    course('power-speaking', '口语强化 POWER SPEAKING', 1000, 900, `7节一对一；${SELF_STUDY_OPTIONAL}`,
      '不想上小组课、想全部一对一练口语的学生', '每节45分钟。', 2),
    course('pre-exam', '托业／雅思基础 PRE TOEIC·IELTS', 1200, 800, `3节一对一 + 4节小组课；${SELF_STUDY_OPTIONAL}`,
      '准备托业或雅思、需要先打好英语基础的学生', '每周模考和每月模考。', 3),
    course('ielts-guarantee', '雅思保分班 IELTS SCORE GUARANTEE', 1300, 900, guaranteeSchedule, guaranteeSuitable,
      GUARANTEE_NOTE, 4, { minimumWeeks: 12, scheduleBefore2027: '3节一对一 + 4节小组课 + 必修晚自习' }),
    course('toeic-guarantee', '托业保分班 TOEIC SCORE GUARANTEE', 1300, 900, guaranteeSchedule, guaranteeSuitable,
      GUARANTEE_NOTE, 5, { minimumWeeks: 12, scheduleBefore2027: '3节一对一 + 4节小组课 + 必修晚自习' }),
  ];
};

const ILOILO_CONDO = '含一日三餐（周末也有）和到学校的免费接驳车（约10分钟）；水电按实际用量另付，可免费使用公寓泳池和健身房。';
const CEBU_CAMPUS_ROOM = '校内宿舍是胶囊式宿舍，胶囊沿走廊上下排列；淋浴间、洗手台和储物柜共用，含一日三餐。';
const CEBU_CONDO = '含一日三餐和校车接送（约10分钟）；水电按实际用量另付。';

const createRooms = (campus: GitcCampus): GitcRoomContent[] => campus === 'iloilo'
  ? [
    room('os-single-a', 'One Spatial 单人间A（独立套房）', 'One Spatial 公寓', '校外', 750, 610, `一人住一间Studio套房。${ILOILO_CONDO}`, 0),
    room('os-single-b', 'One Spatial 单人间B（两房公寓）', 'One Spatial 公寓', '校外', 600, 510, `两房公寓里一人一间卧室，和另一位住户共用厨房和卫生间。${ILOILO_CONDO}`, 1),
    room('os-twin', 'One Spatial 双人间', 'One Spatial 公寓', '校外', 530, 430, `两人同住一间Studio套房，适合家人或朋友同行；价格为每人。${ILOILO_CONDO}`, 2),
    room('avida-single', 'Avida 单人间（独立套房）', 'Avida 公寓', '校外', 800, 650, `一人住一间Studio套房。${ILOILO_CONDO}`, 3),
    room('avida-twin', 'Avida 双人间', 'Avida 公寓', '校外', 580, 450, `两人同住一间Studio套房，适合家人或朋友同行；价格为每人。${ILOILO_CONDO}`, 4),
  ]
  : [
    room('campus-regular', '校内单人胶囊（标准）', '校内胶囊宿舍', '校内', 450, 300, `每人一个标准尺寸的独立胶囊床位。${CEBU_CAMPUS_ROOM}`, 0),
    room('campus-big', '校内单人胶囊（加大）', '校内胶囊宿舍', '校内', 550, 320, `每人一个比标准尺寸大的独立胶囊床位。${CEBU_CAMPUS_ROOM}`, 1),
    room('condo-single', '校外公寓单人间', '校外公寓', '校外', 980, 850, `一人一间。${CEBU_CONDO}`, 2),
    room('condo-twin', '校外公寓双人间', '校外公寓', '校外', 750, 600, `两人一间，价格为每人。${CEBU_CONDO}`, 3),
  ];

/** Cebu on-campus rooms, the only rooms with a fixed water and electricity fee. */
export const GITC_CEBU_CAMPUS_ROOM_IDS: readonly string[] = ['campus-regular', 'campus-big'];

/**
 * Visa extensions in GITC's tables: after the visa-free 30 days 4,170, then 5,410, then 3,440 for each further month
 * (the seventh month 4,850). A 59-day entry visa starts at the second step.
 */
const VISA_RATES = [4170, 5410, 3440, 3440, 3440, 4850, 3440];

const createLocalFees = (campus: GitcCampus): CiaLocalFeeRule[] => [
  fee({
    id: 'pickup', name: '机场接机', amount: 1000,
    ...(campus === 'iloilo' ? { secondaryAmount: 5000, secondaryLabel: '卡利博机场' } : {}),
    billingRule: 'once', includeInTotal: true,
    note: campus === 'iloilo' ? '伊洛伊洛机场到住处；从卡利博机场接机5,000比索。' : '麦克坦宿务国际机场到学校。',
    sortOrder: 0,
  }),
  fee({
    id: 'facility', name: '设施费', amount: 5000, billingRule: 'per-accommodation-period', periodWeeks: 4,
    rounding: 'proportional', includeInTotal: true, note: '每4周5,000比索。', sortOrder: 1,
  }),
  ...(campus === 'cebu' ? [fee({
    id: 'campus-utilities', name: '校内宿舍水电费', amount: 7000, billingRule: 'per-accommodation-period', periodWeeks: 4,
    rounding: 'proportional', includeInTotal: true,
    note: '住校内宿舍按学校学杂费表每4周7,000比索估算（待学校确认）；住校外公寓的水电按实际用量另付，未计入。', sortOrder: 2,
  })] : []),
  fee({ id: 'ssp', name: 'SSP特殊学习许可', amount: 7500, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '移民局收取，有效6个月。', sortOrder: 3 }),
  fee({ id: 'ssp-i-card', name: 'SSP I-CARD', amount: 4000, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '办好SSP后办理。', sortOrder: 4 }),
  fee({
    id: 'acr-i-card', name: 'ACR I-CARD 外国人登记卡', amount: 4000, billingRule: 'first-visa-extension',
    waiveForLongTermVisa: true, includeInTotal: true, note: '第一次续签时办理一次。', sortOrder: 5,
  }),
  fee({
    id: 'visa-extension', name: '签证续签', amount: VISA_RATES[0], rates: VISA_RATES, tourist59Rates: VISA_RATES.slice(1),
    billingRule: 'visa-extension-schedule', waiveForLongTermVisa: true, includeInTotal: true,
    note: '每30天续签一次：30天签证依次约4,170／5,410比索，之后每次约3,440比索；59天签证从5,410比索起。按学生最初的签证情况可能不同。',
    sortOrder: 6,
  }),
  fee({ id: 'student-id', name: '学生证', amount: 500, billingRule: 'once', includeInTotal: true, note: '一次性费用，凭证可享GITC和合作商家折扣。', sortOrder: 7 }),
  fee({ id: 'books', name: '教材费', amount: 500, billingRule: 'optional', includeInTotal: false, note: '每本约500比索，按实际需要购买。', sortOrder: 8 }),
  fee({
    id: 'deposit', name: '押金', amount: 5000, billingRule: 'optional', includeInTotal: false,
    note: '遵守规定、物品无损坏的，结业时退还；2027/02/14前入学按学校现行表2,000比索。', sortOrder: 9,
  }),
];

const LOCAL_FEE_INTRO: Record<GitcCampus, string> = {
  iloilo: '以下费用到校后用比索缴纳，仅供准备现金参考，实际以学校收取为准。签证费用按每位学生选择的签证类型和停留时间预估。公寓水电费按实际用量另付，未计入合计。在菲律宾停留超过6个月的，离境前还要办理ECC（约1,000比索）。',
  cebu: '以下费用到校后用比索缴纳，仅供准备现金参考，实际以学校收取为准。签证费用按每位学生选择的签证类型和停留时间预估。校外公寓水电费按实际用量另付，未计入合计。在菲律宾停留超过6个月的，离境前还要办理ECC（约1,000比索）。',
};

const COURSE_TABLE_NOTE = '每节课45分钟，课程费按4周计算。2027/02/14前入学按学校现行价格（整段学习都按现行价格），2027/02/14起入学按2027/02/15起的新价格。学费1–3周按4周价格的40%／75%／90%计；1–3周的住宿价格待学校确认，短期请联系顾问报价。';

const createQuoteSettings = (campus: GitcCampus): CiaQuoteSettings => ({
  registrationFee: 100,
  futurePriceRegistrationStart: '', futurePriceArrivalStart: '',
  // 1–3 week stays are not quoted: the school gives short-stay ratios for tuition only (see COURSE_TABLE_NOTE).
  shortStayRatios: {},
  peakSeasonFeePerWeek: 0, peakSeasonRanges: [],
  promotions: createPromotions(),
  localFeeIntro: LOCAL_FEE_INTRO[campus],
  courseTableTitle: `GITC ${campus === 'iloilo' ? '伊洛伊洛' : '宿务'}4周课程费`,
  courseTableNote: COURSE_TABLE_NOTE,
  groupClassNote: '',
  roomTableTitle: `GITC ${campus === 'iloilo' ? '伊洛伊洛' : '宿务'}4周住宿费`,
  roomTableNote: campus === 'iloilo'
    ? '伊洛伊洛校区不设校内宿舍，学生住学校安排的公寓，价格只含实际房租和一日三餐，每人每4周计。SMDC、Mega World等其他公寓须由学校查询后报价。'
    : '校内宿舍是胶囊式宿舍：每人一个独立胶囊床位（标准或加大），不是独立房间，淋浴间、洗手台和储物柜共用。校外公寓在Newtown一带，学校安排校车接送。价格每人每4周计，含一日三餐。',
  stayPolicyTitle: `GITC ${campus === 'iloilo' ? '伊洛伊洛' : '宿务'}校区入住与退房`,
  stayPolicies: [
    { label: '入住', value: '周日入住', note: '课程从周一开始；课程与住宿按周日至周六的完整周计算。' },
    { label: '退房', value: '课程结束后的周六', note: '提前入住或延住须先由顾问向学校确认。' },
  ],
  extraNightRates: [],
});

const createPromotions = (): CiaPromotionRule[] => [{
  id: GITC_RETURNING_RULE_ID, name: '老学员返校', description: '老学员返校免收一次性注册费。',
  enabled: true, sortOrder: 0, priority: 10, stackable: true, newStudentsOnly: false,
  discountType: 'none', discountValue: 0, appliesTo: 'school-total', waiveRegistration: true,
  minimumCourseWeeks: 0, minimumAccommodationWeeks: 0, coverageTarget: 'none',
}];

export const createDefaultGitcContentConfig = (campus: GitcCampus): CiaContentConfig => ({
  schemaVersion: 1,
  // The shared schoolCode list lives in the locked CIA folder; the pages only compare the code with their own.
  schoolCode: gitcSchoolCode(campus) as CiaContentConfig['schoolCode'],
  courses: createCourses(campus),
  rooms: createRooms(campus),
  localFees: createLocalFees(campus),
  quoteSettings: createQuoteSettings(campus),
  quoteImageSettings: {
    paymentSectionTitle: '学校费用明细',
    paymentNotes: { registration: '一次性费用，老学员返校免费', course: '', accommodation: '含一日三餐', promotion: '' },
    localFeeSectionTitle: '到校后学杂费明细',
    localFeeIntro: LOCAL_FEE_INTRO[campus],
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
    alumniBenefitText: '老学员结业后可享线上一对一英语课程专属优惠，留学爱尔兰及欧美英语学校专属奖学金和优惠。',
    noteSectionTitle: '报价说明',
    footerNotes: [
      '2027/02/14前入学按学校现行价格，2027/02/14起入学按2027/02/15起的新价格。',
      '到校费用、签证与教材按实际发生和学校最新政策确认；最终以学校价格和空房确认为准。',
    ],
  },
  media: [],
});

/** A GITC content document of this campus (default or published revision). */
export function isGitcContentConfig(value: unknown, campus: GitcCampus): value is CiaContentConfig {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && (content.schoolCode as string) === gitcSchoolCode(campus)
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions)
    && !!content.quoteImageSettings;
}

export const cloneGitcContentConfig = (value: CiaContentConfig, campus: GitcCampus): CiaContentConfig => {
  const defaults = createDefaultGitcContentConfig(campus);
  const clone = copyJson(value);
  clone.courses ??= copyJson(defaults.courses);
  clone.rooms ??= copyJson(defaults.rooms);
  clone.localFees ??= copyJson(defaults.localFees);
  clone.quoteSettings ??= copyJson(defaults.quoteSettings);
  clone.quoteSettings.shortStayRatios ??= {};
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

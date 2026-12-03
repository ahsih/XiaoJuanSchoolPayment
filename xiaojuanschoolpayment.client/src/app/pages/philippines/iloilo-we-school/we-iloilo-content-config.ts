// WE Academy Iloilo's versioned content document: courses, rooms, local fees and quote-image copy. The page
// (iloilo-we-school.component.ts), its calculator (we-iloilo-page-quote.ts), the local-fee table and the quote image all
// read this document (or a published revision of it). Sources: the school's 2026~2027 price list with its 1–3 week
// sheet, the 2026 regulations and the new Chinese brochure (received 2026-12-01; see docs/we-iloilo-source-2026-12-01.md).
// Not the separate Clark WE Academy (we-school/). Keep it pure data.
import {
  CiaContentConfig,
  CiaCourseContent,
  CiaLocalFeeRule,
  CiaPromotionRule,
  CiaQuoteSettings,
  CiaRoomContent,
} from '../cia-school/cia-content-config';

/** Deep copy of plain content data. Not structuredClone, which the WeChat mini program runtime lacks. */
const copyJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const WE_ILOILO_SCHOOL_CODE = 'WE-ILOILO';
export const WE_ILOILO_RETURNING_RULE_ID = 'we-iloilo-returning-registration';
export const WE_ILOILO_IELTS_ID = 'ielts';
export const WE_ILOILO_GUARDIAN_ID = 'guardian';
/** The price list prices the guardian course with a double or triple room; the family room (per person) too, user 2026-12-02. */
export const WE_ILOILO_GUARDIAN_ROOM_IDS: readonly string[] = ['double', 'triple', 'family'];
/** IELTS: one official IELTS test for every 8 study weeks (price list: 8 weeks once, 16 weeks twice; brochure: 24 weeks 3). */
export const WE_ILOILO_IELTS_TEST_WEEKS = 8;
/**
 * Course-only students (不住宿舍): a calculator option only; the page's room price list leaves it out
 * (user decision 2026-12-02). Price list: 如果您僅選擇課程，則額外收取學費中25％費用.
 */
export const WE_ILOILO_NO_DORM_ID = 'no-dorm';
export const WE_ILOILO_NO_DORM_SURCHARGE_RATE = 0.25;
/** 思达启航 10% (school contract: up to 10% from 4 weeks); on course and room, stacking with the school offer (user 2026-12-02). */
export const WE_ILOILO_SIDA_RULE_ID = 'we-iloilo-sida';
/** Rule kind of the school's seasonal offers: an amount per study week inside the rule's coverage dates. */
export const WE_ILOILO_SEASON_RULE_KIND = 'we-season';
/** Courses the school's seasonal offers cover: every course except ESL A and Guardian (both price lists). */
export const WE_ILOILO_SEASON_COURSE_IDS: readonly string[] = ['esl-b', 'esl-c', 'esl-d', 'toeic', 'business', 'ielts', 'junior'];

const course = (
  id: string, name: string, tuition: number, schedule: string, suitable: string, note: string, sortOrder: number,
  extra: Partial<CiaCourseContent> = {},
): CiaCourseContent => ({
  id, name, tuition, tuition2027: tuition, schedule, suitable, note, enabled: true, sortOrder, ...extra,
});

const room = (id: string, name: string, code: string, fee: number, note: string, sortOrder: number): CiaRoomContent => ({
  id, name, label: name, code, location: '校内', group: '校内宿舍', fee, note, enabled: true, sortOrder,
});

const fee = (value: Omit<CiaLocalFeeRule, 'currency' | 'enabled'>): CiaLocalFeeRule => ({
  ...value, currency: 'PHP', enabled: true,
});

const EVENING = '2节免费晚间课（周一至周四）';

const createCourses = (): CiaCourseContent[] => [
  course('esl-a', '综合英语 ESL A', 570, `3节一对一 + 2节小组课 + ${EVENING}`, '第一次游学、想慢一点适应的学生', '每天共7节课，听说读写全面练习。', 0),
  course('esl-b', '综合英语 ESL B', 660, `4节一对一 + 1节小组课 + ${EVENING}`, '想多上一对一、少一点小组课的学生', '每天共7节课，听说读写全面练习。', 1),
  course('esl-c', '综合英语 ESL C', 710, `4节一对一 + 2节小组课 + ${EVENING}`, '想一对一和小组课都兼顾的成人', '每天共8节课，听说读写全面练习。', 2),
  course('esl-d', '综合英语 ESL D', 860, `5节一对一 + 2节小组课 + ${EVENING}`, '想把每天课时排满、密集提升的学生', '每天共9节课，听说读写全面练习。', 3),
  course('toeic', '托业 TOEIC', 820, `4节一对一 + 2节小组课 + ${EVENING}`, '求职、升学需要托业成绩的学生', '每天共8节课。', 4),
  course('business', '商务英语 BUSINESS', 820, `4节一对一 + 2节小组课 + ${EVENING}`, '工作中要用英语开会、写邮件、做简报的成人', '每天共8节课；每月2次简报练习（周五）。', 5),
  course(WE_ILOILO_IELTS_ID, '雅思 IELTS', 980, `4节一对一 + 2节小组课 + ${EVENING}`, '准备雅思考试的学生', '每天共8节课；至少报4周，每读满8周含1次官方雅思考试。', 6, { minimumWeeks: 4 }),
  course('junior', '青少年 JUNIOR', 840, '6节一对一', '跟家长来学习的孩子（成人也可报名）', '全部一对一课。', 7),
  course(WE_ILOILO_GUARDIAN_ID, '陪读家长 GUARDIAN', 460, '3节一对一', '陪孩子来、自己也想学一点的家长', '全部一对一课；可搭配双人间、三人间或家庭房。', 8),
];

const ROOM_NOTE = '含一日三餐；水电费和洗衣另付。';
const createRooms = (): CiaRoomContent[] => [
  room('single', '单人间', 'WE-1', 820, `一人一间。${ROOM_NOTE}`, 0),
  room('double', '双人间', 'WE-2', 580, `两人一间。${ROOM_NOTE}`, 1),
  room('triple', '三人间', 'WE-3', 530, `三人一间。${ROOM_NOTE}`, 2),
  room('family', '家庭房', 'WE-F', 580, `供一家人同住，按入住人数每人收费；空房须先向学校确认。${ROOM_NOTE}`, 3),
  {
    id: WE_ILOILO_NO_DORM_ID, name: '不住宿舍（只报课程）', label: '不住宿舍（只报课程）', code: 'WE-0',
    // No room, so no 校内／校外 badge (the location union lives in the locked CIA files).
    location: '' as CiaRoomContent['location'], group: '不住宿舍', fee: 0, accommodation: false,
    note: '只报课程、不住学校宿舍时，学校另收课程费的25%；不含三餐。', enabled: true, sortOrder: 4,
  },
];

const FOUR_WEEKS = '学校每4周收取一次。';
const createLocalFees = (): CiaLocalFeeRule[] => [
  fee({ id: 'ssp', name: 'SSP特殊学习许可', amount: 7500, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '移民局收取，有效6个月；学校通知2026年9月1日起为7,500比索。', sortOrder: 0 }),
  fee({ id: 'e-card', name: 'E-CARD', amount: 4500, billingRule: 'once', waiveForLongTermVisa: true, includeInTotal: true, note: '与SSP一起办理，有效1年。', sortOrder: 1 }),
  fee({ id: 'visa-extension', name: '签证续签', amount: 5130, rates: [5130, 6300, 4400], tourist59Rates: [6300, 4400], billingRule: 'visa-extension-schedule', waiveForLongTermVisa: true, includeInTotal: true, note: '30天免签入境依次约5,130／6,300比索，之后每次4,400比索；59天签证从6,300比索起。金额可能因办理地点而不同，以实际办理为准。', sortOrder: 2 }),
  fee({ id: 'maintenance', name: '维护费', amount: 1000, billingRule: 'per-accommodation-period', periodWeeks: 4, rounding: 'ceil', includeInTotal: true, note: `每4周1,000比索，到校一次付清。`, sortOrder: 3 }),
  fee({ id: 'electricity', name: '电费', amount: 1500, billingRule: 'per-accommodation-period', periodWeeks: 4, rounding: 'ceil', includeInTotal: true, note: `基本费500比索，另按电表每度22比索，每4周约1,000–1,500比索，这里按1,500比索预估；${FOUR_WEEKS}`, sortOrder: 4 }),
  fee({ id: 'water', name: '水费', amount: 500, billingRule: 'per-accommodation-period', periodWeeks: 4, rounding: 'ceil', includeInTotal: true, note: '每4周500比索，含5立方米；超出部分每立方米120比索。', sortOrder: 5 }),
  fee({ id: 'books', name: '教材费', amount: 450, billingRule: 'optional', includeInTotal: false, note: '每本约180–450比索，按所上课程实际购买。', sortOrder: 6 }),
  fee({ id: 'deposit', name: '宿舍押金', amount: 2000, billingRule: 'optional', includeInTotal: false, multiplyByStudents: true, note: '退房检查后退还。', sortOrder: 7 }),
  fee({ id: 'add-one-to-one', name: '加一节一对一', amount: 7000, billingRule: 'optional', includeInTotal: false, note: '每天多上一节一对一，每4周7,000比索。', sortOrder: 8 }),
  fee({ id: 'add-group', name: '加一节小组课', amount: 5000, billingRule: 'optional', includeInTotal: false, note: '每天多上一节小组课，每4周5,000比索。', sortOrder: 9 }),
  fee({ id: 'group-to-one-to-one', name: '一节小组课改成一对一', amount: 5000, billingRule: 'optional', includeInTotal: false, note: '每4周5,000比索；一对一改成小组课不收费。', sortOrder: 10 }),
];

/**
 * The school's 2026–2027 offers per 4 study weeks (partner chat 2026-07-22 and the school's 2026-10-22 poster), counted per
 * study week (user 2026-12-02): a stay that is not whole 4-week blocks gets the weekly average, e.g. 6 weeks × 62.5 dollars.
 * Courses under 4 weeks get none (繁體 price list). The 2026 off-season offer has no end date from the school; it covers
 * study weeks until the poster's first peak takes over on 2026-12-28. The first peak's 30 places: the user disables the
 * rule when the school says they are gone.
 */
const slash = (day: string): string => day.replace(/-/g, '/');
const season = (
  id: string, name: string, perFourWeeks: number, start: string, end: string, dates: string, extra: string, sortOrder: number,
): CiaPromotionRule => ({
  id, name, enabled: true, sortOrder, priority: 20, stackable: true, newStudentsOnly: false,
  description: `${dates}的上课周每4周减${perFourWeeks}美元${extra}；课程4周及以上，ESL A 和陪读家长课程除外；可与思达启航折扣叠加。`,
  discountType: 'per-course-week', discountValue: perFourWeeks / 4, appliesTo: 'school-total', waiveRegistration: false,
  minimumCourseWeeks: 4, minimumAccommodationWeeks: 0, ruleKind: WE_ILOILO_SEASON_RULE_KIND,
  eligibleCourseIds: [...WE_ILOILO_SEASON_COURSE_IDS], coverageStart: start, coverageEnd: end, coverageTarget: 'course',
});

const createPromotions = (): CiaPromotionRule[] => [{
  id: WE_ILOILO_SIDA_RULE_ID,
  name: '思达启航折扣',
  description: '课程4周及以上，课程费和住宿费享9折；可与学校优惠叠加。',
  enabled: true,
  sortOrder: 1,
  priority: 10,
  stackable: true,
  newStudentsOnly: false,
  discountType: 'percentage',
  discountValue: 10,
  appliesTo: 'tuition-and-accommodation',
  waiveRegistration: false,
  minimumCourseWeeks: 4,
  minimumAccommodationWeeks: 0,
  coverageTarget: 'none',
},
season('we-iloilo-off-season-2026', '学校2026淡季优惠', 250, '2026-08-23', '2026-12-27', '2026/08/23起', '（2026/12/28起按第一旺季优惠计）', 2),
season('we-iloilo-first-peak-2027', '学校第一旺季优惠', 200, '2026-12-28', '2027-02-21', `${slash('2026-12-28')}–${slash('2027-02-21')}`, '，限30名，名额满即止', 3),
season('we-iloilo-off-season-2027', '学校2027淡季优惠', 250, '2027-02-22', '2027-06-20', `${slash('2027-02-22')}–${slash('2027-06-20')}`, '', 4),
season('we-iloilo-second-peak-2027', '学校第二旺季优惠', 150, '2027-06-21', '2027-08-22', `${slash('2027-06-21')}–${slash('2027-08-22')}`, '', 5),
{
  id: WE_ILOILO_RETURNING_RULE_ID,
  name: '老学员返校',
  description: '一年内重新报名免收注册费。',
  enabled: true,
  priority: 10,
  stackable: false,
  newStudentsOnly: false,
  discountType: 'none',
  discountValue: 0,
  appliesTo: 'school-total',
  waiveRegistration: true,
  minimumCourseWeeks: 0,
  minimumAccommodationWeeks: 0,
  coverageTarget: 'none',
  sortOrder: 0,
}];

const LOCAL_FEE_INTRO = '以下费用到校后用比索缴纳，仅供准备现金参考。签证费用按每位学生选择的签证类型和停留时间预估；按菲律宾移民局规定，中国大陆、中国台湾和中国香港学员的签证相关费用可能不同。维护费、电费和水费按住宿周数每4周收取。';

export const createDefaultWeIloiloContentConfig = (): CiaContentConfig => ({
  schemaVersion: 1,
  // The shared schoolCode list lives in the locked CIA folder; the page only compares the code with its own.
  schoolCode: WE_ILOILO_SCHOOL_CODE as CiaContentConfig['schoolCode'],
  courses: createCourses(),
  rooms: createRooms(),
  localFees: createLocalFees(),
  quoteSettings: {
    registrationFee: 100,
    futurePriceRegistrationStart: '', futurePriceArrivalStart: '',
    shortStayRatios: { '1': 0.4, '2': 0.65, '3': 0.9 },
    peakSeasonFeePerWeek: 0, peakSeasonRanges: [],
    promotions: createPromotions(),
    localFeeIntro: LOCAL_FEE_INTRO,
    courseTableTitle: 'WE 2026–2027年4周课程费',
    courseTableNote: '每节课50分钟、课间休息10分钟；课程费按4周计算，4周及以上按每周均价计，1–3周按4周价格的40%／65%／90%计。雅思至少报4周。',
    groupClassNote: '',
    roomTableTitle: 'WE 2026–2027年4周住宿费',
    roomTableNote: '住宿费按每人4周计，含一日三餐；水电费和洗衣另付。家庭房按入住人数每人收费，例如2人同住付2人的住宿费。陪读家长课程可搭配双人间、三人间或家庭房。',
    stayPolicyTitle: 'WE 入住与退房提醒',
    stayPolicies: [
      { label: '入住日期', value: '周日入住', note: '课程与住宿按周日至周六的完整周计算；周六提前到校可提前一晚入住，每晚1,000比索。' },
      { label: '退房日期', value: '课程结束后的周六', note: '提前结业须至少提前2周告诉学校；需要学校安排送机时，提前1周告知日期和时间。' },
    ],
    extraNightRates: [],
  } as CiaQuoteSettings,
  quoteImageSettings: {
    paymentSectionTitle: '学校费用明细',
    paymentNotes: { registration: '一次性费用，一年内返校免费', course: '', accommodation: '', promotion: '' },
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
    alumniBenefitText: '老学员结业后可享线上一对一英语课程专属优惠，留学爱尔兰及欧美英语学校专属奖学金和优惠。',
    noteSectionTitle: '报价说明',
    footerNotes: ['到校费用、签证与教材按实际发生和学校最新政策确认。', '最终以学校价格、空房确认为准。'],
  },
  media: [],
});

/** A WE Iloilo content document (default or published revision). */
export function isWeIloiloContentConfig(value: unknown): value is CiaContentConfig {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && (content.schoolCode as string) === WE_ILOILO_SCHOOL_CODE
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions)
    && !!content.quoteImageSettings;
}

export const cloneWeIloiloContentConfig = (value: CiaContentConfig): CiaContentConfig => {
  const defaults = createDefaultWeIloiloContentConfig();
  const clone = copyJson(value);
  clone.courses ??= copyJson(defaults.courses);
  clone.rooms ??= copyJson(defaults.rooms);
  clone.localFees ??= copyJson(defaults.localFees);
  clone.quoteSettings ??= copyJson(defaults.quoteSettings);
  clone.quoteSettings.shortStayRatios ??= { ...defaults.quoteSettings.shortStayRatios };
  clone.quoteSettings.peakSeasonRanges ??= [];
  clone.quoteSettings.promotions ??= copyJson(defaults.quoteSettings.promotions);
  clone.quoteSettings.stayPolicies ??= copyJson(defaults.quoteSettings.stayPolicies);
  clone.quoteSettings.extraNightRates ??= copyJson(defaults.quoteSettings.extraNightRates);
  clone.quoteImageSettings ??= copyJson(defaults.quoteImageSettings);
  clone.quoteImageSettings.paymentNotes ??= copyJson(defaults.quoteImageSettings.paymentNotes);
  clone.quoteImageSettings.localFeeNotes ??= {};
  clone.quoteImageSettings.benefits ??= copyJson(defaults.quoteImageSettings.benefits);
  clone.quoteImageSettings.footerNotes ??= copyJson(defaults.quoteImageSettings.footerNotes);
  clone.media ??= [];
  return clone;
};

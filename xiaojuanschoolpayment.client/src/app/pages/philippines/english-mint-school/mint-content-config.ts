import { CiaContentConfig, CiaLocalFeeRule, CiaPromotionRule, CiaQuoteImageSettings } from '../cia-school/cia-content-config';
import {
  MINT_2027H1_BASE_TIERS,
  MINT_2027H1_OFFER,
  MINT_2027H1_TWIN_TIERS,
  MINT_COURSES,
  MINT_SIDA_DISCOUNT,
  MINT_FAMILY_COMBINATIONS,
  MINT_FAMILY_PRICES,
  MINT_LOCAL_FEES,
  MINT_REGISTRATION_FEE,
  MINT_ROOMS,
  isMintFamilyCourse,
  mintFamilyCourseId,
} from './mint-pricing';
import { upgradeAcrNotes } from '../acr-first-extension';

/** The 2027 first-half offer as two editable rules; the MINT quote reads their tiers, dates, courses and room. */
const offerRule = (id: string, name: string, description: string, tiers: Record<string, number>, sortOrder: number, roomIds?: string[]): CiaPromotionRule => ({
  id, name, description, enabled: true, sortOrder, priority: sortOrder, stackable: true, newStudentsOnly: false,
  discountType: 'fixed', discountValue: 0, appliesTo: 'tuition-and-accommodation', waiveRegistration: false,
  minimumCourseWeeks: 4, minimumAccommodationWeeks: 0, discountTiers: { ...tiers }, ruleKind: 'mint-2027h1',
  eligibleCourseIds: [...MINT_2027H1_OFFER.courseIds], ...(roomIds ? { eligibleRoomIds: roomIds } : {}),
  arrivalStart: MINT_2027H1_OFFER.arrivalStart, arrivalEnd: MINT_2027H1_OFFER.arrivalEnd, coverageTarget: 'none',
});

const sidaRule = (): CiaPromotionRule => ({
  id: MINT_SIDA_DISCOUNT.id, name: '思达启航折扣', description: '2026年12月31日前报名，课程费和住宿费9折',
  enabled: true, sortOrder: 0, priority: 0, stackable: true, newStudentsOnly: false,
  discountType: 'percentage', discountValue: MINT_SIDA_DISCOUNT.percent, appliesTo: 'tuition-and-accommodation',
  waiveRegistration: false, minimumCourseWeeks: 0, minimumAccommodationWeeks: 0, ruleKind: 'mint-sida',
  eligibleCourseIds: [...MINT_SIDA_DISCOUNT.courseIds], registrationEnd: MINT_SIDA_DISCOUNT.registrationEnd, coverageTarget: 'none',
});

const defaultPromotions = (): CiaPromotionRule[] => [
  sidaRule(),
  offerRule(MINT_2027H1_OFFER.baseId, '2027上半年优惠', '2027/01/04–06/18入学的Adult ESL、Speaking Master、Lite ESL按报名周数减免学费和住宿费', MINT_2027H1_BASE_TIERS, 1),
  offerRule(MINT_2027H1_OFFER.twinId, '标准双人间额外减免', '同一优惠下按住标准双人间（Deluxe Twin）的周数再减；混住时只算双人间的周数', MINT_2027H1_TWIN_TIERS, 2, [MINT_2027H1_OFFER.roomId]),
];

const imageSettings = (): CiaQuoteImageSettings => ({
  paymentSectionTitle: '学校费用明细',
  paymentNotes: {
    registration: '常规课程一次性100美元／人；全包项目按项目列明的人数计算。',
    course: '课程、日期、周数和金额按当前选择自动计算。',
    accommodation: '住宿、日期、周数和金额按当前选择自动计算；房型空位须确认。',
    promotion: '',
  },
  promotionNotes: {},
  localFeeSectionTitle: '到校后学杂费明细',
  localFeeIntro: '学杂费直接引用学校4、8、12、16、20、24周对应表格；促销权益另列，不改写学校参考总额。',
  localFeeNotes: Object.fromEntries(MINT_LOCAL_FEES.map(row => [row.id, row.note])),
  supplementalFeeNotes: {
    'optional:教材费': '普通课程教材费未列入学校当地费表，按实际购买结算。',
    'optional:离校送机或码头送站': '薄荷岛机场500比索／人，塔比拉兰码头1,200比索／人。',
  },
  serviceSectionTitle: '为什么选择思达启航？',
  benefits: [
    { title: '0中介费', text: '学校合作价格，不额外加收服务费' },
    { title: '价格保护', text: '同条件可比价，核实更低价退差价' },
    { title: '全程报名协助', text: '选校、签证、付款及行前指导' },
    { title: '海外驻点售后', text: '学习期间持续跟进，问题有人协助' },
  ],
  serviceLocations: ['深圳总部', '菲律宾驻点', '欧洲驻点'],
  alumniBenefitTitle: '老学员专属优惠',
  alumniBenefitText: '老学员结业后可享线上课程及后续留学服务相关优惠。',
  noteSectionTitle: '报价说明',
  footerNotes: [
    '课程、住宿、全包项目和优惠按English MINT当前公布的价格和条件计算。',
    '当地费用、签证、教材、房型和优惠资格最终以学校正式账单确认为准。',
  ],
});

export const createDefaultMintContentConfig = (): CiaContentConfig => ({
  schemaVersion: 1,
  schoolCode: 'MINT',
  courses: MINT_COURSES.map((item, sortOrder) => ({
    id: item.id, name: `${item.name}｜${item.chineseName}`, tuition: item.prices[4], tuition2027: item.prices[4],
    feeByWeeks: Object.fromEntries(Object.entries(item.prices).map(([weeks, amount]) => [weeks, amount])),
    allowedWeeks: Object.keys(item.prices).map(Number), schedule: item.schedule, suitable: item.suitable,
    note: item.suitable, enabled: true, sortOrder,
  })).concat(MINT_FAMILY_COMBINATIONS.map((item, index) => ({
    // A family group is one whole-family package (school guide 2026-11-25), quoted as one "course" with its own room.
    id: mintFamilyCourseId(item.id), name: `冬季家庭项目｜${item.label}`,
    tuition: MINT_FAMILY_PRICES[item.id][4], tuition2027: MINT_FAMILY_PRICES[item.id][4],
    feeByWeeks: { ...MINT_FAMILY_PRICES[item.id] }, allowedWeeks: Object.keys(MINT_FAMILY_PRICES[item.id]).map(Number),
    schedule: '家长每天4节一对一；孩子每天4节一对一＋2节1:2＋2节1:8，另有2节选修课',
    suitable: `${item.room}${item.roomNote ? `；${item.roomNote}` : ''}`,
    note: '家庭套餐总价，含每个家庭500美元预订定金；2026/12/01–2027/02/28期间入住。',
    enabled: true, sortOrder: MINT_COURSES.length + index,
  }))),
  rooms: MINT_ROOMS.map((item, sortOrder) => ({
    id: item.id, name: item.name, label: item.name, code: item.id, location: '校内', group: '校内住宿',
    fee: item.prices[4], feeByWeeks: Object.fromEntries(Object.entries(item.prices).map(([weeks, amount]) => [weeks, amount])),
    allowedWeeks: Object.keys(item.prices).map(Number), note: item.description, enabled: true, sortOrder,
  })),
  localFees: MINT_LOCAL_FEES.map((row, sortOrder): CiaLocalFeeRule => ({
    id: row.id, name: row.name, currency: 'PHP', amount: row.amounts[4], billingRule: 'once',
    includeInTotal: true, note: row.note, enabled: true, sortOrder,
  })),
  quoteSettings: {
    registrationFee: MINT_REGISTRATION_FEE,
    futurePriceRegistrationStart: '', futurePriceArrivalStart: '', shortStayRatios: {},
    peakSeasonFeePerWeek: 0, peakSeasonRanges: [],
    // The 2026 low-season offer (cash discount, SSP or OW choice) was removed on 2026-11-26.
    promotions: defaultPromotions(),
    localFeeIntro: '学校公布了4、8、12、16、20、24周的完整当地费用；教材费和超额用电另结。',
    courseTableTitle: 'English MINT课程费用', courseTableNote: '1/2/3/4/8/12/16/24周采用学校原价；20周按已确认的4周平均价计算。',
    groupClassNote: '实际分班、教师和团体人数按学校测评及当期安排。',
    roomTableTitle: 'English MINT住宿费用', roomTableNote: '住宿按人计价；实际房型、室友和空房须确认。',
    stayPolicyTitle: '入住与离校提醒', stayPolicies: [
      { label: '入住日期', value: '周日入住', note: '报价按周日作为入学及入住日期。' },
      { label: '退房日期', value: '周六12:00前', note: '报价按周六作为结业及退房日期。' },
    ], extraNightRates: [{ label: '额外住宿一晚', amount: 1000 }],
  },
  quoteImageSettings: imageSettings(),
  media: [],
});

const MINT_RETIRED_PROMOTIONS = ['mint-low-season', 'mint-ssp-benefit'];
const MINT_OLD_NO_OFFER_NOTE = '学校当前没有另行公布的优惠。';

export const cloneMintContentConfig = (value: CiaContentConfig): CiaContentConfig => {
  const defaults = createDefaultMintContentConfig();
  if (value?.schemaVersion !== 1 || value.schoolCode !== 'MINT') return defaults;
  const result = structuredClone(value);
  result.courses ??= structuredClone(defaults.courses);
  // Documents saved before the family program became courses (2026-11-30) get the family groups appended.
  for (const course of defaults.courses) {
    if (isMintFamilyCourse(course.id) && !result.courses.some(item => item.id === course.id)) result.courses.push(structuredClone(course));
  }
  result.rooms ??= structuredClone(defaults.rooms);
  result.localFees ??= structuredClone(defaults.localFees);
  result.media ??= [];
  result.quoteSettings = { ...defaults.quoteSettings, ...(result.quoteSettings ?? {}) };
  result.quoteSettings.promotions = (result.quoteSettings.promotions ?? structuredClone(defaults.quoteSettings.promotions))
    .filter(item => !MINT_RETIRED_PROMOTIONS.includes(item.id));
  // Documents saved before the 2027 first-half offer and the 思达启航 discount (2026-12-04) get those rules appended.
  for (const rule of defaults.quoteSettings.promotions) {
    if (!result.quoteSettings.promotions.some(item => item.id === rule.id)) result.quoteSettings.promotions.push(structuredClone(rule));
  }
  result.quoteImageSettings = { ...structuredClone(defaults.quoteImageSettings), ...(result.quoteImageSettings ?? {}) };
  result.quoteImageSettings.paymentNotes = { ...defaults.quoteImageSettings.paymentNotes, ...(result.quoteImageSettings.paymentNotes ?? {}) };
  // The old "no offer" line would sit under every discount row of the quote image.
  if (result.quoteImageSettings.paymentNotes.promotion === MINT_OLD_NO_OFFER_NOTE) result.quoteImageSettings.paymentNotes.promotion = '';
  result.quoteImageSettings.promotionNotes = { ...defaults.quoteImageSettings.promotionNotes, ...(result.quoteImageSettings.promotionNotes ?? {}) };
  result.quoteImageSettings.localFeeNotes = { ...defaults.quoteImageSettings.localFeeNotes, ...(result.quoteImageSettings.localFeeNotes ?? {}) };
  result.quoteImageSettings.supplementalFeeNotes = { ...defaults.quoteImageSettings.supplementalFeeNotes, ...(result.quoteImageSettings.supplementalFeeNotes ?? {}) };
  upgradeAcrNotes(result, defaults, { acr: ['12周及以上按学校表格计入。'] });
  return result;
};

// PJ Academy Alabang (Metro Manila campus): the content document behind the page's course list and room cards.
// The school has published no 2027 dollar prices for its Alabang camps (the 2027 Alabang brochure gives the junior camp
// in Korean won only and asks families to contact the school for the family program), so the user decided on
// 2026-12-05 (先不写营价，待学校确认) that the page shows no camp prices and no calculator: every amount here is 0 and
// the profile's `pricesPending` notice replaces the quote. Sources: docs/pj-academy-source-2026-12-04.md (Alabang
// section). Keep it pure data (no Angular, DOM or storage).
import { CiaContentConfig, CiaCourseContent, CiaRoomContent } from '../cia-school/cia-content-config';

/** Deep copy of plain content data. Not structuredClone, which the WeChat mini program runtime lacks. */
const copyJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const PJA_HOMESTAY_ROOM_ID = 'homestay';
export const PJA_HOTEL_ROOM_ID = 'hotel-family';
export const PJA_HOMESTAY_GROUP = 'Alabang Hills 寄宿';
export const PJA_HOTEL_GROUP = 'Azumi 酒店';

const PENDING_NOTE = '营费是整包价，2027年价格待学校确认。';

const course = (
  id: string, name: string, schedule: string, suitable: string, note: string, group: string, sortOrder: number,
): CiaCourseContent => ({ id, name, tuition: 0, tuition2027: 0, schedule, suitable, note, group, enabled: true, sortOrder });

/** Daily class counts as the 2027 Alabang brochure gives them (hours for the camps and the parents' course). */
const createCourses = (): CiaCourseContent[] => [
  course('junior-camp', 'Junior English Camp 青少年英语营', '每天4小时一对一 + 2小时小组课，另有晚自习',
    '小学一年级及以上、独自参加营队的孩子', PENDING_NOTE, 'camp', 0),
  course('family-child', 'Family Study 亲子营孩子课程', '跟青少年营同一套课程；晚上6点后的活动自愿参加',
    '由家长陪同的孩子，学龄前的孩子也可以参加', PENDING_NOTE, 'camp', 1),
  course('ket-pet', 'KET / PET 剑桥英语备考', '每天4节一对一 + 3节小组课；周一做模拟测试和反馈',
    '准备剑桥A2 Key或B1 Preliminary的孩子', '学校的模拟测试不提供正式考试成绩；价格待学校确认。', 'exam', 2),
  course('ielts', 'IELTS 雅思备考', '每天4节一对一 + 3节小组课；周一做模拟测试和反馈',
    '准备雅思考试的学生', '学校的模拟测试不提供正式考试成绩；价格待学校确认。', 'exam', 3),
  course('parent-esl', "Parent's Book Course 家长英语课", '每天2小时一对一 + 1小时小组课',
    '陪孩子参加亲子营、自己也想上课的家长', '不含在亲子营费用里，价格待学校确认。', 'parent', 4),
];

const room = (id: string, name: string, note: string, sortOrder: number, group: string): CiaRoomContent => ({
  id, name, label: name, code: id.toUpperCase(), location: '校外', group, fee: 0, note, enabled: true, sortOrder,
});

const createRooms = (): CiaRoomContent[] => [
  room(PJA_HOMESTAY_ROOM_ID, 'Alabang Hills 寄宿', '青少年营和长期留学的学生住；房间和室友由学校安排。', 0, PJA_HOMESTAY_GROUP),
  room(PJA_HOTEL_ROOM_ID, 'Azumi 精品酒店（亲子营）', '亲子营每个家庭一间房，房型由酒店分配。', 1, PJA_HOTEL_GROUP),
];

/**
 * PJ Alabang is not in the employee editors, so its code is not in `CiaContentConfig`'s school-code list. That list
 * lives in the locked CIA folder, so the code is cast here instead (as PJ Cebu and TALK do).
 */
const PJA_SCHOOL_CODE = 'PJA' as string as CiaContentConfig['schoolCode'];

export const createDefaultPjAlabangContentConfig = (): CiaContentConfig => ({
  schemaVersion: 1,
  schoolCode: PJA_SCHOOL_CODE,
  courses: createCourses(),
  rooms: createRooms(),
  localFees: [],
  quoteSettings: {
    registrationFee: 0,
    futurePriceRegistrationStart: '', futurePriceArrivalStart: '',
    shortStayRatios: {},
    peakSeasonFeePerWeek: 0,
    peakSeasonRanges: [],
    promotions: [],
    localFeeIntro: '',
    courseTableTitle: 'PJ Alabang 营队课程',
    courseTableNote: '营费是整包价，2027年价格待学校确认。',
    groupClassNote: '',
    roomTableTitle: 'PJ Alabang 住宿',
    roomTableNote: '住宿含在营费里；房间和室友由学校安排。',
    stayPolicyTitle: '',
    stayPolicies: [],
    extraNightRates: [],
  },
  quoteImageSettings: {
    paymentSectionTitle: '学校费用明细',
    paymentNotes: { registration: '', course: '', accommodation: '', promotion: '' },
    localFeeSectionTitle: '到校后学杂费明细',
    localFeeIntro: '',
    localFeeNotes: {},
    serviceSectionTitle: '为什么选择思达启航？',
    benefits: [],
    serviceLocations: [],
    alumniBenefitTitle: '',
    alumniBenefitText: '',
    noteSectionTitle: '报价说明',
    footerNotes: [],
  },
  media: [],
});

export const clonePjAlabangContentConfig = (value: CiaContentConfig): CiaContentConfig => {
  const defaults = createDefaultPjAlabangContentConfig();
  const clone = copyJson(value);
  clone.courses ??= copyJson(defaults.courses);
  clone.rooms ??= copyJson(defaults.rooms);
  clone.localFees ??= [];
  clone.quoteSettings ??= copyJson(defaults.quoteSettings);
  clone.quoteSettings.shortStayRatios ??= {};
  clone.quoteSettings.peakSeasonRanges ??= [];
  clone.quoteSettings.promotions ??= [];
  clone.quoteSettings.stayPolicies ??= [];
  clone.quoteSettings.extraNightRates ??= [];
  clone.quoteImageSettings ??= copyJson(defaults.quoteImageSettings);
  clone.media ??= [];
  return clone;
};

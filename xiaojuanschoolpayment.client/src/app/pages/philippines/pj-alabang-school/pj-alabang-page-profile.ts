// PJ Academy Alabang (Metro Manila) content for the shared Philippine school page (school-page/ph-school-page.component.*).
// Text and data come from pj-alabang-page-content.ts; courses and rooms from pj-alabang-content-config.ts. The school has
// no published 2027 dollar camp prices, so `pricesPending` replaces the quote. Keep it pure data (no Angular, DOM or
// storage), like the modules it reads.
import { createCiaQuotePricing } from '../cia-school/cia-quote-engine';
import {
  CIA_CTA_CONSULTANTS,
  CIA_GALLERY_CATEGORIES,
  CIA_PAGE_COPY,
  CIA_SIDA_REASONS,
  CIA_SIDA_TRUST_BADGES,
  type RoomRateGroup,
} from '../cia-school/cia-page-content';
import { PJ_HOLIDAY_CALENDARS, PJ_HOLIDAY_FOOTNOTE } from '../pj-academy-school/pj-page-content';
import type { PhPageCopy, PhSchoolProfile } from '../school-page/ph-school-profile';
import {
  clonePjAlabangContentConfig,
  createDefaultPjAlabangContentConfig,
  PJA_HOMESTAY_GROUP,
  PJA_HOTEL_GROUP,
} from './pj-alabang-content-config';
import {
  PJA_ALBUM_DESCRIPTIONS,
  PJA_BASIC_INFO,
  PJA_CAMPS,
  PJA_CAMPUS_BUILDINGS,
  PJA_COURSE_DETAIL_GUIDES,
  PJA_COURSE_GROUP_IDS,
  PJA_DORM_RULES,
  PJA_FAQS,
  PJA_FINAL_CTA_BADGES,
  PJA_GALLERY_IMAGES,
  PJA_NOT_SUITABLE_FOR,
  PJA_OVERVIEW_FACTS,
  PJA_PAGE_TEXT,
  PJA_PRACTICAL_GUIDES,
  PJA_PRICES_PENDING,
  PJA_QUICK_INFO,
  PJA_REFERENCE_NOTE,
  PJA_ROOM_PROFILES,
  PJA_SCHEDULE,
  PJA_SUITABLE_FOR,
} from './pj-alabang-page-content';

const defaults = createDefaultPjAlabangContentConfig();
const AFTERNOON_START = PJA_SCHEDULE.findIndex(row => row.time.startsWith('12:50'));
const initialPricing = createCiaQuotePricing(defaults);
const brandPj = (text: string) => text.replace(/CIA/g, 'PJ');

const PJA_COPY: PhPageCopy = {
  swipeHint: CIA_PAGE_COPY.swipeHint,
  referenceNote: PJA_REFERENCE_NOTE,
  hero: {
    breadcrumb: '菲律宾游学 / 马尼拉学校 / PJ Academy Alabang',
    title: '马尼拉 PJ Academy Alabang 校区',
    lead: PJA_PAGE_TEXT.heroLead,
    tags: [
      { icon: 'location_on', text: '马尼拉南部Alabang' },
      { icon: 'child_care', text: '青少年营' },
      { icon: 'family_restroom', text: '亲子营' },
      { icon: 'school', text: '长期留学' },
    ],
    quoteLabel: '咨询 PJ Alabang 营费',
  },
  overview: { title: '30 秒看懂 PJ Alabang' },
  advisorReview: {
    title: '顾问怎么看 PJ Alabang',
    text: PJA_PAGE_TEXT.advisorText,
    suitableTitle: '适合谁',
    notSuitableTitle: '报名前想清楚',
  },
  campus: {
    eyebrow: 'CAMPUS AT A GLANCE',
    title: 'PJ Alabang 校区与住宿',
    intro: PJA_PAGE_TEXT.campusIntro,
  },
  gallery: {
    title: '按区域查看 PJ Alabang',
    intro: PJA_PAGE_TEXT.galleryIntro,
    photoNote: CIA_PAGE_COPY.gallery.photoNote,
    roomComparisonTitle: '住宿对比',
    roomDisclaimer: PJA_REFERENCE_NOTE,
  },
  courses: {
    title: 'PJ Alabang 营队课程怎么选？',
    intro: PJA_PAGE_TEXT.coursesIntro,
    priceUnit: '',
    fitLabel: '适合人群',
    noteLabel: '课程说明',
    detailSummaryTitle: '查看课程细节与每日作息',
    detailSummaryHint: '分级、晚自习、选修课和家长英语课',
    guideTitle: '报名前值得确认的课程细节',
  },
  schedule: {
    eyebrow: 'DAILY TIMETABLE',
    title: 'PJ Alabang 每日课程表参考（周一至周五）',
    intro: '学校宣传册里的营队参考课表，每节课50分钟；课程和顺序按所选课程调整，以学校实际安排为准。',
    badge: '入营分级测试后排课',
  },
  planning: {
    summaryTitle: '2027年学校假期',
    summaryHint: '哪些平日停课',
  },
  calendar: {
    eyebrow: 'ACADEMIC CALENDAR',
    title: 'PJ 2027年假期',
    intro: '以下是PJ学校公布的2027年假日；落在周一至周五的停课，表里没有的平日照常上课。',
    footnote: PJ_HOLIDAY_FOOTNOTE,
    peakEyebrow: 'PEAK SEASON',
    peakTitle: '旺季',
    peakIntro: '学校2027年的旺季从7月5日和12月20日开始；寒假营在1–2月。',
    peakNote: '',
  },
  videos: {
    eyebrow: 'SCHOOL VIDEOS',
    title: '用视频看看 PJ Alabang',
    intro: '',
    badge: 'PJ 学校视频',
  },
  rooms: {
    photoTitle: '住宿实景',
    photoIntro: PJA_PAGE_TEXT.roomsPhotoIntro,
    rulesTitle: '住宿与用餐说明',
    rulesHint: '用餐、打扫洗衣和房间安排',
    dormRulesTitle: '住宿说明',
  },
  quote: CIA_PAGE_COPY.quote,
  fees: CIA_PAGE_COPY.fees,
  camps: {
    eyebrow: 'CAMPS & STUDY ABROAD',
    title: 'PJ Alabang 营队和长期留学',
    intro: '营队是整包价，2027年营费待学校确认；长期留学按学校2027年留学资料的价格。',
    note: '营期、空位和最终价格以学校确认为准；请先把孩子年龄、同行大人人数和想参加的周数告诉顾问。',
  },
  practicalGuide: {
    summaryTitle: '到校须知与学校服务',
    summaryHint: '接送机、用餐、外出和家长联系',
    intro: '出发前和到校后最常问到的安排。',
  },
  sida: {
    ...CIA_PAGE_COPY.sida,
    title: brandPj(CIA_PAGE_COPY.sida.title),
    photoAlt: brandPj(CIA_PAGE_COPY.sida.photoAlt),
    photoCaption: brandPj(CIA_PAGE_COPY.sida.photoCaption),
  },
  faq: CIA_PAGE_COPY.faq,
  finalCta: {
    title: PJA_PAGE_TEXT.finalCtaTitle,
    text: PJA_PAGE_TEXT.finalCtaText,
    primaryLabel: '咨询 PJ Alabang 营费',
    secondaryLabel: '咨询营期和空位',
  },
};

const PJA_INITIAL_ROOM_RATE_GROUPS: RoomRateGroup[] = [...new Set(defaults.rooms.map(room => room.group))].map(title => ({
  title,
  rooms: defaults.rooms
    .filter(room => room.enabled && room.group === title)
    .map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
}));

export const PJ_ALABANG_PAGE_PROFILE: PhSchoolProfile = {
  code: 'PJA',
  name: 'PJ Alabang',
  previewPrefix: 'pj-alabang',
  pricingSchoolName: '菲律宾马尼拉PJ Academy Alabang校区',
  copy: PJA_COPY,
  compactLayout: true,
  overviewFacts: PJA_OVERVIEW_FACTS,
  gallery: {
    categories: CIA_GALLERY_CATEGORIES.filter(category => category !== '教室'),
    albumCategories: ['校园', '住宿', '餐厅', '设施'],
    images: PJA_GALLERY_IMAGES,
    heroCategories: ['住宿', '设施', '校园'],
    albumDescriptions: PJA_ALBUM_DESCRIPTIONS,
    uploadedPhotoTitle: 'PJ Alabang 学校媒体',
    uploadedPhotoDescription: 'PJ Alabang 学校实景内容',
    uploadedVideoTitle: 'PJ Alabang 学校视频',
  },
  snapshotCards: PJA_QUICK_INFO,
  basicInfo: PJA_BASIC_INFO,
  suitableFor: PJA_SUITABLE_FOR.map(title => ({ title, text: '' })),
  notSuitableFor: PJA_NOT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  campusBuildings: PJA_CAMPUS_BUILDINGS,
  videoTabs: [],
  videoCards: [],
  campusLifeVideos: [],
  interviewVideos: [],
  courseGroups: [
    { icon: 'child_care', title: '营队课程', text: '孩子独自参加，或由家长陪同', courseIds: [...PJA_COURSE_GROUP_IDS.camp] },
    { icon: 'fact_check', title: '考试备考', text: 'KET/PET和雅思', courseIds: [...PJA_COURSE_GROUP_IDS.exam] },
    { icon: 'person', title: '家长英语课', text: '亲子营家长自愿报名', courseIds: [...PJA_COURSE_GROUP_IDS.parent] },
  ],
  studyModes: [],
  courseDetailGuides: PJA_COURSE_DETAIL_GUIDES,
  scheduleColumns: [
    { code: 'MORNING', title: '上午', rows: PJA_SCHEDULE.slice(0, AFTERNOON_START) },
    { code: 'AFTERNOON', title: '下午到晚上', rows: PJA_SCHEDULE.slice(AFTERNOON_START) },
  ],
  initialCourseFees: initialPricing.courseFees,
  initialRoomFees: initialPricing.roomFees,
  initialRoomRateGroups: PJA_INITIAL_ROOM_RATE_GROUPS,
  roomGroupNotes: {
    [PJA_HOMESTAY_GROUP]: '青少年营和长期留学的住宿，含在营费里；房间和室友由学校安排。',
    [PJA_HOTEL_GROUP]: '亲子营的住宿，含在营费里；每个家庭一间房，酒店早餐不含。',
  },
  showRoomCodes: false,
  dormRules: PJA_DORM_RULES,
  camps: PJA_CAMPS,
  pricesPending: PJA_PRICES_PENDING,
  roomProfiles: PJA_ROOM_PROFILES,
  ieltsResults: [],
  studentReviews: [],
  reviewPath: '',
  holidayCalendars: PJ_HOLIDAY_CALENDARS,
  ieltsComputerExamDates2027: [],
  studentCareServices: [],
  campusPracticalGuides: PJA_PRACTICAL_GUIDES,
  studentTracks: [],
  sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandPj(reason.alt) })),
  sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
  ctaBadges: PJA_FINAL_CTA_BADGES,
  ctaConsultants: CIA_CTA_CONSULTANTS,
  mobileAnchors: [
    { label: '相册', target: 'gallery', icon: 'photo_library' },
    { label: '概览', target: 'overview', icon: 'dashboard' },
    { label: '课程', target: 'courses', icon: 'menu_book' },
    { label: '住宿', target: 'rooms', icon: 'bed' },
    { label: '营队', target: 'camps', icon: 'child_care' },
    { label: 'FAQ', target: 'faq', icon: 'help' },
  ],
  faqs: () => PJA_FAQS.map(item => ({ ...item })),
  shows2026Prices: () => false,
  defaultContent: createDefaultPjAlabangContentConfig,
  cloneContent: clonePjAlabangContentConfig,
};

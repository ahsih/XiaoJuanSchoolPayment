// WALES New Clark Academy content for the shared Philippine school page (school-page/ph-school-page.component.*).
// Text and data come from wales-new-clark-page-content.ts; the price-free document from wales-new-clark-content-config.ts.
// Prices: the school's 2026 New Clark price table and the agent portal's offers for 思达启航 (user decision 2026-12-02).
// Keep it pure data (no Angular, DOM or storage), like the modules it reads.
import { createCiaQuotePricing } from '../cia-school/cia-quote-engine';
import {
  CIA_CTA_CONSULTANTS,
  CIA_GALLERY_CATEGORIES,
  CIA_PAGE_COPY,
  CIA_SIDA_REASONS,
  CIA_SIDA_TRUST_BADGES,
  type RoomRateGroup,
} from '../cia-school/cia-page-content';
import type { PhPageCopy, PhSchoolProfile } from '../school-page/ph-school-profile';
import { SCHOOL_REFERENCE_NOTE } from '../school-page/school-reference-note';
import {
  cloneWalesNewClarkContentConfig,
  createDefaultWalesNewClarkContentConfig,
  WALES_NEW_CLARK_SCHOOL_CODE,
} from './wales-new-clark-content-config';
import {
  walesNewClarkCamps,
  walesNewClarkFamilyPackages,
  WALES_NEW_CLARK_AGENCY_CERTIFICATE,
  WALES_NEW_CLARK_OFFERS,
  WALES_NEW_CLARK_ALBUM_DESCRIPTIONS,
  WALES_NEW_CLARK_BASIC_INFO,
  WALES_NEW_CLARK_CAMPUS_BUILDINGS,
  WALES_NEW_CLARK_COURSE_DETAIL_GUIDES,
  WALES_NEW_CLARK_DORM_RULES,
  WALES_NEW_CLARK_FAQS,
  WALES_NEW_CLARK_FINAL_CTA_BADGES,
  WALES_NEW_CLARK_GALLERY_IMAGES,
  WALES_NEW_CLARK_HOLIDAY_CALENDARS,
  WALES_NEW_CLARK_NOT_SUITABLE_FOR,
  WALES_NEW_CLARK_OVERVIEW_FACTS,
  WALES_NEW_CLARK_PAGE_TEXT,
  WALES_NEW_CLARK_PRACTICAL_GUIDES,
  WALES_NEW_CLARK_QUICK_INFO,
  WALES_NEW_CLARK_ROOM_PROFILES,
  WALES_NEW_CLARK_SCHEDULE,
  WALES_NEW_CLARK_SUITABLE_FOR,
  WALES_NEW_CLARK_VIDEO_TABS,
} from './wales-new-clark-page-content';
import { WALES_HOLIDAY_FOOTNOTE } from './wales-page-content';

/** No database record yet; the name only keeps the template's lookups from matching the Baguio school. */
export const WALES_NEW_CLARK_SCHOOL_NAME = 'WALES New Clark Academy';

const defaults = createDefaultWalesNewClarkContentConfig();
const AFTERNOON_START = WALES_NEW_CLARK_SCHEDULE.findIndex(row => row.time.startsWith('12:00'));
const initialPricing = createCiaQuotePricing(defaults);
const brandWales = (text: string) => text.replace(/CIA/g, 'WALES');

const COPY: PhPageCopy = {
  swipeHint: CIA_PAGE_COPY.swipeHint,
  referenceNote: SCHOOL_REFERENCE_NOTE,
  hero: {
    breadcrumb: '菲律宾游学 / 克拉克学校 / WALES 新克拉克校区',
    title: '菲律宾克拉克 WALES 新克拉克校区',
    lead: WALES_NEW_CLARK_PAGE_TEXT.heroLead,
    tags: [
      { icon: 'flight_land', text: '距克拉克机场约20分钟' },
      { icon: 'pool', text: '泳池与田径场在园区' },
      { icon: 'family_restroom', text: '家庭营' },
      { icon: 'event', text: '2026年11月开学' },
    ],
    quoteLabel: '获取 WALES 新克拉克报价',
  },
  overview: { title: '30 秒看懂 WALES 新克拉克校区' },
  advisorReview: {
    title: '顾问怎么看新克拉克校区',
    text: WALES_NEW_CLARK_PAGE_TEXT.advisorText,
    suitableTitle: '适合谁',
    notSuitableTitle: '报名前想清楚',
  },
  campus: {
    eyebrow: 'CAMPUS AT A GLANCE',
    title: '新克拉克校园介绍',
    intro: WALES_NEW_CLARK_PAGE_TEXT.campusIntro,
  },
  gallery: {
    title: '按区域查看新克拉克校区',
    intro: WALES_NEW_CLARK_PAGE_TEXT.galleryIntro,
    photoNote: CIA_PAGE_COPY.gallery.photoNote,
    roomComparisonTitle: '房型对比',
    roomDisclaimer: SCHOOL_REFERENCE_NOTE,
  },
  courses: {
    title: '新克拉克校区课程怎么选？',
    intro: WALES_NEW_CLARK_PAGE_TEXT.coursesIntro,
    priceUnit: '/4周',
    fitLabel: '适合人群',
    noteLabel: '课程说明',
    detailSummaryTitle: '查看课程细节与每日课程表参考',
    detailSummaryHint: 'Infinity强度和工作坊、EEP、托业、运动英语和家庭营',
    guideTitle: '报名前值得确认的课程细节',
  },
  schedule: {
    eyebrow: 'DAILY TIMETABLE',
    title: '每日课程表参考',
    intro: '学校网站给出的一天示例；实际科目和时间在周一分级测试后由学校安排，以学校实际安排为准。',
    badge: '晚上自习自愿参加',
  },
  videos: {
    eyebrow: 'SCHOOL VIDEOS',
    title: '用视频了解新克拉克校区',
    intro: '视频都来自WALES学校，可以看到校园、宿舍和运动设施。',
    badge: 'WALES 学校视频',
  },
  rooms: {
    photoTitle: '房型实景',
    photoIntro: WALES_NEW_CLARK_PAGE_TEXT.roomsPhotoIntro,
    rulesTitle: '入住、门禁与宿舍规定',
    rulesHint: '入住日期、门禁、访客、清洁和洗衣',
    dormRulesTitle: '宿舍规定',
  },
  quote: {
    ...CIA_PAGE_COPY.quote,
    compareShortcuts: [
      { focus: 'room', label: '比房型', hint: '单人间和双人间' },
      { focus: 'course', label: '比同类课程', hint: '如Infinity Lite、Standard和Intensive' },
      { focus: 'weeks', label: '比周数', hint: '如4周、8周、12周' },
    ],
  },
  offers: {
    eyebrow: 'CURRENT OFFERS',
    title: 'WALES 新克拉克当前优惠',
    intro: '经思达启航报名可享的学校优惠，按学习周计算，报价器会按开学日期和周数自动计算；最终以学校确认为准。',
    note: '优惠到期后自动从页面和报价中消失。家庭营套餐不参加这些优惠。',
  },
  fees: CIA_PAGE_COPY.fees,
  camps: {
    eyebrow: 'FAMILY & SUMMER CAMPS',
    title: 'WALES 新克拉克 家庭营与2027夏令营',
    intro: '家庭营按家庭套餐计价，任意周日入住；夏令营固定日期统一入营、统一返程。少儿营列出的是学校为中国出发安排的营期，Pre-IELTS夏令营不限国家和地区。这些价格都不在上方报价器里计算。',
    note: '早鸟价按报名日期计算；名额、航班和包含项目请先让顾问向学校确认。',
  },
  planning: {
    summaryTitle: '2027年学校假期',
    summaryHint: '哪些平日节日停课',
  },
  calendar: {
    eyebrow: 'ACADEMIC CALENDAR',
    title: 'WALES 新克拉克 2027年日历',
    intro: '2027年学校假期一表看完：表里的节日学校停课，其他工作日照常上课。',
    peakEyebrow: 'PEAK SEASON',
    peakTitle: '旺季',
    peakIntro: '',
    peakNote: '入学按周日、离校按周六。',
    footnote: WALES_HOLIDAY_FOOTNOTE,
  },
  practicalGuide: {
    summaryTitle: '到校须知与生活',
    summaryHint: '接机、免费班车、设施开放时间和宿舍生活',
    intro: '出发前和到校后最常问到的安排。',
  },
  sida: {
    ...CIA_PAGE_COPY.sida,
    title: brandWales(CIA_PAGE_COPY.sida.title),
    photoAlt: brandWales(CIA_PAGE_COPY.sida.photoAlt),
    photoCaption: brandWales(CIA_PAGE_COPY.sida.photoCaption),
  },
  faq: CIA_PAGE_COPY.faq,
  finalCta: {
    title: WALES_NEW_CLARK_PAGE_TEXT.finalCtaTitle,
    text: WALES_NEW_CLARK_PAGE_TEXT.finalCtaText,
    primaryLabel: '获取 WALES 新克拉克完整报价单',
    secondaryLabel: '咨询营期名额',
  },
};

const ROOM_RATE_GROUPS: RoomRateGroup[] = [{
  title: '宿舍',
  rooms: defaults.rooms.map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
}];

export const WALES_NEW_CLARK_PAGE_PROFILE: PhSchoolProfile = {
  code: WALES_NEW_CLARK_SCHOOL_CODE,
  name: 'WALES 新克拉克',
  previewPrefix: 'wales-nca',
  pricingSchoolName: WALES_NEW_CLARK_SCHOOL_NAME,
  copy: COPY,
  compactLayout: true,
  overviewFacts: WALES_NEW_CLARK_OVERVIEW_FACTS,
  videoTabs: WALES_NEW_CLARK_VIDEO_TABS,
  gallery: {
    categories: CIA_GALLERY_CATEGORIES,
    albumCategories: ['校园', '教室', '住宿', '餐厅', '设施'],
    images: WALES_NEW_CLARK_GALLERY_IMAGES,
    heroCategories: ['校园', '设施', '教室'],
    albumDescriptions: WALES_NEW_CLARK_ALBUM_DESCRIPTIONS,
    uploadedPhotoTitle: 'WALES 新克拉克学校媒体',
    uploadedPhotoDescription: 'WALES 新克拉克实景内容',
    uploadedVideoTitle: 'WALES 新克拉克学校视频',
  },
  snapshotCards: WALES_NEW_CLARK_QUICK_INFO,
  basicInfo: WALES_NEW_CLARK_BASIC_INFO,
  suitableFor: WALES_NEW_CLARK_SUITABLE_FOR.map(title => ({ title, text: '' })),
  notSuitableFor: WALES_NEW_CLARK_NOT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  campusBuildings: WALES_NEW_CLARK_CAMPUS_BUILDINGS,
  videoCards: [],
  campusLifeVideos: [],
  interviewVideos: [],
  courseGroups: [
    { icon: 'menu_book', title: '综合英语 Infinity', text: '学校核心课程，三种强度', courseIds: ['infinity-lite', 'infinity-standard', 'infinity-intensive'] },
    { icon: 'forum', title: '生活口语 EEP', text: '以口语和生活场景为主，零基础可读', courseIds: ['eep-lite', 'eep'] },
    { icon: 'work', title: '托业与运动英语', text: '新开托业课程；运动英语只在新克拉克开设', courseIds: ['toeic', 'sports'] },
    { icon: 'family_restroom', title: '家庭营', text: '孩子7–17岁，家长可陪读或上课', courseIds: ['family-camp-child'] },
  ],
  studyModes: [],
  courseDetailGuides: WALES_NEW_CLARK_COURSE_DETAIL_GUIDES,
  scheduleColumns: [
    { code: 'MORNING', title: '上午', rows: WALES_NEW_CLARK_SCHEDULE.slice(0, AFTERNOON_START) },
    { code: 'AFTERNOON', title: '中午到晚上', rows: WALES_NEW_CLARK_SCHEDULE.slice(AFTERNOON_START) },
  ],
  initialCourseFees: initialPricing.courseFees,
  initialRoomFees: initialPricing.roomFees,
  initialRoomRateGroups: ROOM_RATE_GROUPS,
  showRoomCodes: false,
  dormRules: WALES_NEW_CLARK_DORM_RULES,
  roomProfiles: WALES_NEW_CLARK_ROOM_PROFILES,
  ieltsResults: [],
  studentReviews: [],
  reviewPath: '',
  schoolCompareId: undefined,
  offers: WALES_NEW_CLARK_OFFERS,
  camps: [...walesNewClarkFamilyPackages(), ...walesNewClarkCamps()],
  agencyCertificate: WALES_NEW_CLARK_AGENCY_CERTIFICATE,
  holidayCalendars: WALES_NEW_CLARK_HOLIDAY_CALENDARS,
  ieltsComputerExamDates2027: [],
  studentCareServices: [],
  campusPracticalGuides: WALES_NEW_CLARK_PRACTICAL_GUIDES,
  studentTracks: [],
  sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandWales(reason.alt) })),
  sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
  ctaBadges: WALES_NEW_CLARK_FINAL_CTA_BADGES,
  ctaConsultants: CIA_CTA_CONSULTANTS,
  mobileAnchors: [
    { label: '视频', target: 'gallery', icon: 'smart_display' },
    { label: '概览', target: 'overview', icon: 'dashboard' },
    { label: '课程', target: 'courses', icon: 'menu_book' },
    { label: '住宿', target: 'rooms', icon: 'bed' },
    { label: '报价', target: 'quote', icon: 'calculate' },
    { label: 'FAQ', target: 'faq', icon: 'help' },
  ],
  faqs: () => WALES_NEW_CLARK_FAQS.map(item => ({ ...item })),
  shows2026Prices: () => false,
  defaultContent: createDefaultWalesNewClarkContentConfig,
  cloneContent: cloneWalesNewClarkContentConfig,
};

// WALES Baguio City Academy content for the shared Philippine school page (school-page/ph-school-page.component.*).
// Text and data come from wales-page-content.ts; prices and rules from wales-content-config.ts.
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
import { cloneWalesContentConfig, createDefaultWalesContentConfig, WALES_GUARANTEE_COURSE_ID, WALES_PTE_COURSE_ID } from './wales-content-config';
import {
  WALES_AGENCY_CERTIFICATE,
  WALES_ALBUM_DESCRIPTIONS,
  WALES_BASIC_INFO,
  WALES_CAMPS,
  WALES_CAMPUS_BUILDINGS,
  WALES_COURSE_DETAIL_GUIDES,
  WALES_DORM_RULES,
  WALES_FAQS,
  WALES_HOLIDAY_CALENDARS,
  WALES_HOLIDAY_FOOTNOTE,
  WALES_FINAL_CTA_BADGES,
  WALES_GALLERY_IMAGES,
  WALES_NOT_SUITABLE_FOR,
  WALES_OFFERS,
  WALES_OVERVIEW_FACTS,
  WALES_PAGE_TEXT,
  WALES_PRACTICAL_GUIDES,
  WALES_QUICK_INFO,
  WALES_REFERENCE_NOTE,
  WALES_ROOM_PROFILES,
  WALES_SCHEDULE,
  WALES_SUITABLE_FOR,
  WALES_VIDEO_TABS,
} from './wales-page-content';

/** The database school the employee tools edit and publish for this page (seeded by SeedWalesPricingAsync). */
export const WALES_BAGUIO_SCHOOL_NAME = '菲律宾碧瑶WALES语言学校';

const defaults = createDefaultWalesContentConfig();
const AFTERNOON_START = WALES_SCHEDULE.findIndex(row => row.time.startsWith('12:00'));
const initialPricing = createCiaQuotePricing(defaults);
const brandWales = (text: string) => text.replace(/CIA/g, 'WALES');

const WALES_COPY: PhPageCopy = {
  swipeHint: CIA_PAGE_COPY.swipeHint,
  referenceNote: WALES_REFERENCE_NOTE,
  hero: {
    breadcrumb: '菲律宾游学 / 碧瑶学校 / WALES',
    title: '菲律宾碧瑶 WALES 语言学校',
    lead: WALES_PAGE_TEXT.heroLead,
    tags: [
      { icon: 'location_on', text: '碧瑶市中心' },
      { icon: 'apartment', text: '一栋楼的小校' },
      { icon: 'record_voice_over', text: '每天最多6节一对一' },
      { icon: 'fact_check', text: '雅思／PTE机房' },
    ],
    quoteLabel: '获取 WALES 碧瑶校区报价',
  },
  overview: { title: '30 秒看懂 WALES 碧瑶校区' },
  advisorReview: {
    title: '顾问怎么看 WALES',
    text: WALES_PAGE_TEXT.advisorText,
    suitableTitle: '适合谁',
    notSuitableTitle: '报名前想清楚',
  },
  campus: {
    eyebrow: 'CAMPUS AT A GLANCE',
    title: 'WALES 校舍介绍',
    intro: WALES_PAGE_TEXT.campusIntro,
  },
  gallery: {
    title: '按区域查看 WALES 环境',
    intro: WALES_PAGE_TEXT.galleryIntro,
    photoNote: CIA_PAGE_COPY.gallery.photoNote,
    roomComparisonTitle: '房型对比',
    roomDisclaimer: WALES_REFERENCE_NOTE,
  },
  courses: {
    title: 'WALES 课程怎么选？',
    intro: WALES_PAGE_TEXT.coursesIntro,
    priceUnit: '/4周',
    fitLabel: '适合人群',
    noteLabel: '课程说明',
    detailSummaryTitle: '查看课程细节与每日课程表参考',
    detailSummaryHint: 'Infinity强度、职场英语、雅思保分条件、PTE和青少年课程',
    guideTitle: '报名前值得确认的课程细节',
  },
  schedule: {
    eyebrow: 'DAILY TIMETABLE',
    title: '每日课程表参考（Infinity Intensive）',
    intro: '学校网站给出的一天示例；实际科目和时间在周一分级测试后由学校安排，以学校实际安排为准。',
    badge: '周二至周四有夜间课',
  },
  videos: {
    eyebrow: 'SCHOOL VIDEOS',
    title: '用视频了解 WALES',
    intro: '视频都来自WALES学校，可以看到校园、宿舍、课堂和学员生活。',
    badge: 'WALES 学校视频',
  },
  rooms: {
    photoTitle: '房型实景',
    photoIntro: WALES_PAGE_TEXT.roomsPhotoIntro,
    rulesTitle: '入住离校、延住费用与宿舍规定',
    rulesHint: '入住日期、门禁、提前入住或延住费用和宿舍规定',
    dormRulesTitle: '宿舍与校规',
  },
  quote: {
    ...CIA_PAGE_COPY.quote,
    compareShortcuts: [
      { focus: 'room', label: '比房型', hint: '如Studio、Premium和Share' },
      { focus: 'course', label: '比同类课程', hint: '如Infinity Lite、Standard和Intensive' },
      { focus: 'weeks', label: '比周数', hint: '如4周、8周、12周' },
    ],
  },
  fees: CIA_PAGE_COPY.fees,
  offers: {
    eyebrow: 'CURRENT OFFERS',
    title: 'WALES 当前优惠',
    intro: '经思达启航报名可享的学校优惠，报价器会按开学日期和周数自动计算；最终以学校确认为准。',
    note: '优惠到期后自动从页面和报价中消失。',
  },
  camps: {
    eyebrow: 'SUMMER CAMP 2027',
    title: 'WALES 碧瑶 IELTS 夏令营',
    intro: '为15–17周岁、准备雅思的学生开设的四周营；固定日期统一入营、统一返程，不在上方报价器里计算。',
    note: '学校还没有公布营费；想报名请先让顾问向学校确认营费、名额和包含项目。',
  },
  planning: {
    summaryTitle: '2027年学校假期与旺季',
    summaryHint: '平日停课的节日和暑期旺季附加费',
  },
  calendar: {
    eyebrow: 'ACADEMIC CALENDAR',
    title: 'WALES 碧瑶 2027年日历',
    intro: '学校假期和旺季一表看完：表里的节日学校停课，其他工作日照常上课。',
    peakEyebrow: '2027 PEAK SEASON',
    peakTitle: '2027年暑期旺季',
    peakIntro: '课程或住宿计划覆盖以下学习周时，每名学生按实际重叠周数计收旺季附加费。',
    peakNote: '入学按周日、离校按周六；同一周只计一次，旺季附加费不参与任何优惠。',
    footnote: WALES_HOLIDAY_FOOTNOTE,
  },
  practicalGuide: {
    summaryTitle: '到校须知与生活',
    summaryHint: '抵达与接机、签证与SSP、用餐与生活',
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
    title: WALES_PAGE_TEXT.finalCtaTitle,
    text: WALES_PAGE_TEXT.finalCtaText,
    primaryLabel: '获取 WALES 完整报价单',
    secondaryLabel: '咨询当前空房',
  },
};

const WALES_INITIAL_ROOM_RATE_GROUPS: RoomRateGroup[] = [...new Set(defaults.rooms.map(room => room.group))].map(title => ({
  title,
  rooms: defaults.rooms
    .filter(room => room.enabled && room.group === title)
    .map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
}));

export const WALES_PAGE_PROFILE: PhSchoolProfile = {
  code: 'WALES',
  name: 'WALES',
  previewPrefix: 'wales',
  pricingSchoolName: WALES_BAGUIO_SCHOOL_NAME,
  copy: WALES_COPY,
  compactLayout: true,
  overviewFacts: WALES_OVERVIEW_FACTS,
  videoTabs: WALES_VIDEO_TABS,
  gallery: {
    categories: CIA_GALLERY_CATEGORIES,
    albumCategories: ['校园', '教室', '住宿', '餐厅', '设施'],
    images: WALES_GALLERY_IMAGES,
    heroCategories: ['校园', '教室', '餐厅'],
    albumDescriptions: WALES_ALBUM_DESCRIPTIONS,
    uploadedPhotoTitle: 'WALES 学校媒体',
    uploadedPhotoDescription: 'WALES 学校实景内容',
    uploadedVideoTitle: 'WALES 学校视频',
  },
  snapshotCards: WALES_QUICK_INFO,
  basicInfo: WALES_BASIC_INFO,
  suitableFor: WALES_SUITABLE_FOR.map(title => ({ title, text: '' })),
  notSuitableFor: WALES_NOT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  campusBuildings: WALES_CAMPUS_BUILDINGS,
  videoCards: [],
  campusLifeVideos: [],
  interviewVideos: [],
  courseGroups: [
    { icon: 'forum', title: '生活口语 EEP', text: '以口语和生活场景为主，零基础可读', courseIds: ['eep-lite', 'eep'] },
    {
      icon: 'menu_book', title: '综合英语 Infinity', text: '学校核心课程，三种强度和职场英语PRO',
      courseIds: ['infinity-lite', 'infinity-standard', 'infinity-intensive', 'infinity-pro'],
    },
    { icon: 'fact_check', title: '考试课程', text: '雅思常规班、雅思保分班和PTE', courseIds: ['ielts', WALES_GUARANTEE_COURSE_ID, WALES_PTE_COURSE_ID] },
    { icon: 'child_care', title: '青少年课程', text: '7–14周岁，须有监护人同行', courseIds: ['junior-esl', 'junior-ielts'] },
  ],
  studyModes: [],
  courseDetailGuides: WALES_COURSE_DETAIL_GUIDES,
  scheduleColumns: [
    { code: 'MORNING', title: '上午', rows: WALES_SCHEDULE.slice(0, AFTERNOON_START) },
    { code: 'AFTERNOON', title: '中午到晚上', rows: WALES_SCHEDULE.slice(AFTERNOON_START) },
  ],
  initialCourseFees: initialPricing.courseFees,
  initialRoomFees: initialPricing.roomFees,
  initialRoomRateGroups: WALES_INITIAL_ROOM_RATE_GROUPS,
  roomGroupNotes: {
    'Studio单间': 'Lower Studio在LG5，Upper Studio在LG3–4；不能做饭。',
    'Premium高级单间': '一房一厅，带简易厨房。',
    'Share共享': '顶层共享住宅，共用卫浴、客厅和厨房。',
  },
  showRoomCodes: false,
  dormRules: WALES_DORM_RULES,
  roomProfiles: WALES_ROOM_PROFILES,
  ieltsResults: [],
  studentReviews: [],
  reviewPath: '',
  schoolCompareId: undefined,
  offers: WALES_OFFERS,
  camps: WALES_CAMPS,
  agencyCertificate: WALES_AGENCY_CERTIFICATE,
  holidayCalendars: WALES_HOLIDAY_CALENDARS,
  ieltsComputerExamDates2027: [],
  studentCareServices: [],
  campusPracticalGuides: WALES_PRACTICAL_GUIDES,
  studentTracks: [],
  sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandWales(reason.alt) })),
  sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
  ctaBadges: WALES_FINAL_CTA_BADGES,
  ctaConsultants: CIA_CTA_CONSULTANTS,
  mobileAnchors: [
    { label: '照片', target: 'gallery', icon: 'photo_library' },
    { label: '概览', target: 'overview', icon: 'dashboard' },
    { label: '课程', target: 'courses', icon: 'menu_book' },
    { label: '住宿', target: 'rooms', icon: 'bed' },
    { label: '报价', target: 'quote', icon: 'calculate' },
    { label: 'FAQ', target: 'faq', icon: 'help' },
  ],
  faqs: () => WALES_FAQS.map(item => ({ ...item })),
  shows2026Prices: () => false,
  defaultContent: createDefaultWalesContentConfig,
  cloneContent: cloneWalesContentConfig,
};

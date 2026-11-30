// BTES English Academy (宿务) content for the shared Philippine school page (school-page/ph-school-page.component.*).
// Text and data come from btes-page-content.ts; prices and rules from btes-content-config.ts.
// Keep it pure data (no Angular, DOM or storage), like the modules it reads.
import { createCiaQuotePricing } from '../cia-school/cia-quote-engine';
import {
  CIA_CTA_CONSULTANTS,
  CIA_GALLERY_CATEGORIES,
  CIA_PAGE_COPY,
  CIA_SIDA_REASONS,
  CIA_SIDA_TRUST_BADGES,
  type CiaVideoCard,
  type RoomRateGroup,
} from '../cia-school/cia-page-content';
import type { PhPageCopy, PhSchoolProfile, PhVideoItem, PhVideoTab } from '../school-page/ph-school-profile';
import {
  BTES_ALL_IN_ONE_COURSE_ID,
  BTES_DORM_ROOM_IDS,
  BTES_JUNIOR_COURSE_IDS,
  BTES_PACKAGE_2027_COURSE_IDS,
  BTES_PARENT_COURSE_ID,
  cloneBtesContentConfig,
  createDefaultBtesContentConfig,
} from './btes-content-config';
import {
  BTES_ALBUM_DESCRIPTIONS,
  BTES_BASIC_INFO,
  BTES_CAMPS,
  BTES_CAMPUS_BUILDINGS,
  BTES_COURSE_DETAIL_GUIDES,
  BTES_DORM_RULES,
  BTES_FAQS,
  BTES_FINAL_CTA_BADGES,
  BTES_GALLERY_IMAGES,
  BTES_HOLIDAY_CALENDARS,
  BTES_HOLIDAY_FOOTNOTE,
  BTES_NOT_SUITABLE_FOR,
  BTES_OFFERS,
  BTES_OVERVIEW_FACTS,
  BTES_PACKAGE_HIDE_FROM,
  BTES_PAGE_TEXT,
  BTES_PRACTICAL_GUIDES,
  BTES_QUICK_INFO,
  BTES_REFERENCE_NOTE,
  BTES_ROOM_PROFILES,
  BTES_SCHEDULE,
  BTES_SUITABLE_FOR,
  BTES_VIDEOS,
  btesVideoPoster,
  btesVideoSrc,
  type BtesVideo,
} from './btes-page-content';

const localToday = (): string => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

/** A package course leaves the course list and the quote once its last arrival has passed (rule 10: offers end on their date). */
export const btesCourseOffered = (courseId: string, today = localToday()): boolean => {
  const hideFrom = BTES_PACKAGE_HIDE_FROM[courseId];
  return !hideFrom || today < hideFrom;
};

const defaults = createDefaultBtesContentConfig();
const AFTERNOON_START = BTES_SCHEDULE.findIndex(row => row.time.startsWith('12:25'));
const initialPricing = createCiaQuotePricing(defaults);
const brandBtes = (text: string) => text.replace(/CIA/g, 'BTES');

const BTES_COPY: PhPageCopy = {
  swipeHint: CIA_PAGE_COPY.swipeHint,
  referenceNote: BTES_REFERENCE_NOTE,
  hero: {
    breadcrumb: '菲律宾游学 / 宿务学校 / BTES',
    title: '宿务 BTES 语言学校',
    lead: BTES_PAGE_TEXT.heroLead,
    tags: [
      { icon: 'location_on', text: '宿务市区' },
      { icon: 'verified', text: '有门禁的自由型' },
      { icon: 'family_restroom', text: '5岁起亲子游学' },
      { icon: 'pool', text: '校内室内泳池' },
    ],
  },
  overview: { title: '30 秒看懂 BTES' },
  advisorReview: {
    title: '顾问怎么看 BTES',
    text: BTES_PAGE_TEXT.advisorText,
    suitableTitle: '适合谁',
    notSuitableTitle: '报名前想清楚',
  },
  campus: {
    eyebrow: 'CAMPUS AT A GLANCE',
    title: 'BTES 校园介绍',
    intro: BTES_PAGE_TEXT.campusIntro,
  },
  gallery: {
    title: '按区域查看 BTES 环境',
    intro: BTES_PAGE_TEXT.galleryIntro,
    photoNote: CIA_PAGE_COPY.gallery.photoNote,
    roomComparisonTitle: '房型对比',
    roomDisclaimer: BTES_REFERENCE_NOTE,
  },
  courses: {
    title: 'BTES 课程怎么选？',
    intro: BTES_PAGE_TEXT.coursesIntro,
    priceUnit: '/4周',
    fitLabel: '适合人群',
    noteLabel: '课程说明',
    detailSummaryTitle: '查看课程细节与每日作息',
    detailSummaryHint: 'ESL、考试课、Junior和家长课程、商务英语和上课规定',
    guideTitle: '报名前值得确认的课程细节',
  },
  schedule: {
    eyebrow: 'DAILY TIMETABLE',
    title: 'BTES 每日作息（周一至周五）',
    intro: '每节课45分钟，最多9节；实际课表按所选课程和分班安排，课少的时段是自由时间。',
    badge: '每日课程表参考',
    note: '以上为学校平日作息参考，以学校实际安排为准。',
  },
  planning: {
    summaryTitle: '学校假期',
    summaryHint: '哪些节日停课',
  },
  calendar: {
    eyebrow: 'ACADEMIC CALENDAR',
    title: 'BTES 学校假期',
    intro: '以下是平日的停课日；表里没有的日子照常上课。',
    footnote: BTES_HOLIDAY_FOOTNOTE,
    peakEyebrow: 'PEAK SEASON',
    peakTitle: '2027暑期旺季',
    peakIntro: '2027/07/04–08/28的学习周，每名学生每周加收60美元旺季附加费。',
    peakNote: '入学按周日、离校按周六；课程和住宿在同一周只算一次，旺季附加费不打折。',
  },
  videos: {
    eyebrow: 'SCHOOL VIDEOS',
    title: '用视频了解 BTES',
    intro: '视频都来自BTES学校，可以看到校园、课堂、宿舍和设施。',
    badge: 'BTES 学校视频',
  },
  rooms: {
    photoTitle: '房型实景',
    photoIntro: BTES_PAGE_TEXT.roomsPhotoIntro,
    rulesTitle: '短期费率、入住离校与宿舍规定',
    rulesHint: '1–3周住宿费比例、入住离校、额外住宿费、门禁与宿舍规定',
    dormRulesTitle: '宿舍规定',
  },
  quote: {
    ...CIA_PAGE_COPY.quote,
    compareShortcuts: [
      { focus: 'room', label: '比房型', hint: '如四人房、双人房和单人房' },
      { focus: 'course', label: '比同类课程', hint: '如Speak Up、Speak More和Talkative' },
      { focus: 'weeks', label: '比周数', hint: '如4周、8周、12周' },
    ],
  },
  fees: CIA_PAGE_COPY.fees,
  practicalGuide: {
    summaryTitle: '到校须知与学校服务',
    summaryHint: '第一天安排、用餐与开放时间、清洁洗衣和出发前准备',
    intro: '出发前和到校后最常问到的安排。',
  },
  offers: {
    eyebrow: 'CURRENT OFFERS',
    title: 'BTES 当前优惠',
    intro: '学校的淡季优惠和套餐，每项都写明了日期和条件；结束后会自动从页面撤下。',
    note: '报价器会按你选的日期自动判断能否参加；名额和空房以学校确认为准。',
  },
  camps: {
    eyebrow: 'GROUP CAMPS',
    title: 'BTES 冬令营和夏令营',
    intro: '学校每年办的青少年营队，日期和价格固定，含课程、住宿和活动；营队不在上方报价器里计算。',
    note: '团体航班、随团老师和接送机按学校安排；从中国大陆出发的接送、名额、订金和取消规定，报名前请顾问向学校确认。',
  },
  sida: {
    ...CIA_PAGE_COPY.sida,
    title: brandBtes(CIA_PAGE_COPY.sida.title),
    photoAlt: brandBtes(CIA_PAGE_COPY.sida.photoAlt),
    photoCaption: brandBtes(CIA_PAGE_COPY.sida.photoCaption),
  },
  faq: CIA_PAGE_COPY.faq,
  finalCta: {
    title: BTES_PAGE_TEXT.finalCtaTitle,
    text: BTES_PAGE_TEXT.finalCtaText,
    primaryLabel: '获取 BTES 完整报价单',
    secondaryLabel: '咨询当前空房',
  },
};

/** Room price cards: the four campus room types; walk-in is chosen in the quote and priced by the course. */
export const btesRoomRateGroups = (rooms: ReadonlyArray<{ id: string; label: string; code: string; location: '校内' | '校外'; group: string; enabled: boolean }>): RoomRateGroup[] => {
  const shown = rooms.filter(room => room.enabled && BTES_DORM_ROOM_IDS.includes(room.id));
  return [...new Set(shown.map(room => room.group))].map(title => ({
    title,
    rooms: shown.filter(room => room.group === title).map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
  }));
};

const video = (name: string): BtesVideo => BTES_VIDEOS.find(item => item.name === name) as BtesVideo;
const videoCard = (item: BtesVideo): CiaVideoCard => ({
  code: 'BTES',
  label: item.label,
  title: item.title,
  text: item.description,
  poster: btesVideoPoster(item),
  videoSrc: btesVideoSrc(item),
  contentType: 'video/mp4',
  details: [...item.details, `时长 ${item.duration}`],
});
const albumVideo = (name: string): PhVideoItem => {
  const item = video(name);
  return { title: item.title, text: item.description, src: btesVideoSrc(item), poster: btesVideoPoster(item), duration: item.duration, shape: 'wide' };
};

/**
 * Videos in the hero album. The 2026 clip opens it, so the cover is its school-gate frame (user request 2026-11-30);
 * the campus tour follows.
 */
const BTES_VIDEO_TABS: PhVideoTab[] = [
  { label: '校园视频', icon: 'videocam', items: ['cebu-campus-2026', 'campus-tour'].map(albumVideo) },
];

export const BTES_PAGE_PROFILE: PhSchoolProfile = {
  code: 'BTES',
  name: 'BTES',
  previewPrefix: 'btes',
  pricingSchoolName: '菲律宾宿务BTES English Academy',
  copy: BTES_COPY,
  compactLayout: true,
  overviewFacts: BTES_OVERVIEW_FACTS,
  videoTabs: BTES_VIDEO_TABS,
  gallery: {
    categories: CIA_GALLERY_CATEGORIES,
    albumCategories: ['校园', '教室', '住宿', '餐厅', '设施'],
    images: BTES_GALLERY_IMAGES,
    heroCategories: ['校园', '设施', '住宿'],
    albumDescriptions: BTES_ALBUM_DESCRIPTIONS,
    uploadedPhotoTitle: 'BTES 学校媒体',
    uploadedPhotoDescription: 'BTES 学校实景内容',
    uploadedVideoTitle: 'BTES 学校视频',
  },
  snapshotCards: BTES_QUICK_INFO,
  basicInfo: BTES_BASIC_INFO,
  suitableFor: BTES_SUITABLE_FOR.map(title => ({ title, text: '' })),
  notSuitableFor: BTES_NOT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  campusBuildings: BTES_CAMPUS_BUILDINGS,
  videoCards: BTES_VIDEOS.map(videoCard),
  campusLifeVideos: [],
  interviewVideos: [],
  courseGroups: [
    { icon: 'record_voice_over', title: '一般英语 ESL', text: '每天4节到8节，按想要的一对一课量选', courseIds: ['chill', 'speak-up', 'speak-more', 'talkative'] },
    { icon: 'fact_check', title: '雅思和托业', text: '正规班和预备班，正规班须报4周以上', courseIds: ['pre-ielts', 'ielts', 'pre-toeic', 'toeic'] },
    { icon: 'business_center', title: '商务英语', text: '每天5节一对一 + 3节小组课', courseIds: ['business'] },
    { icon: 'family_restroom', title: '儿童与家长', text: '5–9岁、10–14岁Junior课程和家长课程', courseIds: [...BTES_JUNIOR_COURSE_IDS, BTES_PARENT_COURSE_ID] },
    { icon: 'inventory_2', title: '限时套餐', text: '4周固定套餐，含四人房住宿', courseIds: [BTES_ALL_IN_ONE_COURSE_ID, ...BTES_PACKAGE_2027_COURSE_IDS] },
  ],
  studyModes: [],
  courseDetailGuides: BTES_COURSE_DETAIL_GUIDES,
  scheduleColumns: [
    { code: 'MORNING', title: '上午', rows: BTES_SCHEDULE.slice(0, AFTERNOON_START) },
    { code: 'AFTERNOON', title: '中午到晚上', rows: BTES_SCHEDULE.slice(AFTERNOON_START) },
  ],
  initialCourseFees: initialPricing.courseFees.filter(course => btesCourseOffered(course.id)),
  initialRoomFees: initialPricing.roomFees,
  initialRoomRateGroups: btesRoomRateGroups(defaults.rooms),
  roomGroupNotes: {
    '校内宿舍': '每人价格，含三餐；全部房间带独立卫浴。不住宿舍时可在报价器里选“走读”。',
  },
  showRoomCodes: false,
  dormRules: BTES_DORM_RULES,
  roomProfiles: BTES_ROOM_PROFILES,
  ieltsResults: [],
  studentReviews: [],
  reviewPath: '',
  schoolCompareId: undefined,
  offers: BTES_OFFERS,
  camps: BTES_CAMPS,
  holidayCalendars: BTES_HOLIDAY_CALENDARS,
  ieltsComputerExamDates2027: [],
  studentCareServices: [],
  campusPracticalGuides: BTES_PRACTICAL_GUIDES,
  studentTracks: [],
  sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandBtes(reason.alt) })),
  sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
  ctaBadges: BTES_FINAL_CTA_BADGES,
  ctaConsultants: CIA_CTA_CONSULTANTS,
  mobileAnchors: [
    { label: '视频', target: 'gallery', icon: 'smart_display' },
    { label: '概览', target: 'overview', icon: 'dashboard' },
    { label: '课程', target: 'courses', icon: 'menu_book' },
    { label: '住宿', target: 'rooms', icon: 'bed' },
    { label: '报价', target: 'quote', icon: 'calculate' },
    { label: 'FAQ', target: 'faq', icon: 'help' },
  ],
  faqs: () => {
    const today = localToday();
    return BTES_FAQS.filter(item => !item.until || today < item.until).map(item => ({ ...item }));
  },
  shows2026Prices: () => false,
  defaultContent: createDefaultBtesContentConfig,
  cloneContent: cloneBtesContentConfig,
};

// BELA E4U Academy (Clark) content for the shared Philippine school page (school-page/ph-school-page.component.*).
// Text and data come from bela-page-content.ts; prices and rules from bela-content-config.ts.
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
  BELA_NO_CLASS_COURSE_ID,
  BELA_PEAK_SEASONS,
  BELA_SCHOOL_CODE,
  cloneBelaContentConfig,
  createDefaultBelaContentConfig,
} from './bela-content-config';
import {
  BELA_ALBUM_DESCRIPTIONS,
  BELA_BASIC_INFO,
  BELA_CAMPUS_BUILDINGS,
  BELA_COURSE_DETAIL_GUIDES,
  BELA_DORM_RULES,
  BELA_FAQS,
  BELA_FINAL_CTA_BADGES,
  BELA_GALLERY_IMAGES,
  BELA_HOLIDAY_CALENDARS,
  BELA_HOLIDAY_FOOTNOTE,
  BELA_NOT_SUITABLE_FOR,
  BELA_OFFERS,
  BELA_OVERVIEW_FACTS,
  BELA_PAGE_TEXT,
  BELA_PRACTICAL_GUIDES,
  BELA_QUICK_INFO,
  BELA_REFERENCE_NOTE,
  BELA_ROOM_PROFILES,
  BELA_SCHEDULE,
  BELA_SUITABLE_FOR,
  BELA_VIDEOS,
  belaVideoPoster,
  belaVideoSrc,
  type BelaVideo,
} from './bela-page-content';
import { BELA_SCHOOL_NAME } from './bela-page-quote';

const defaults = createDefaultBelaContentConfig();
const AFTERNOON_START = BELA_SCHEDULE.findIndex(row => row.time.startsWith('11:30'));
const initialPricing = createCiaQuotePricing(defaults);
const brandBela = (text: string) => text.replace(/CIA/g, 'BELA');

const BELA_COPY: PhPageCopy = {
  swipeHint: CIA_PAGE_COPY.swipeHint,
  referenceNote: BELA_REFERENCE_NOTE,
  hero: {
    breadcrumb: '菲律宾游学 / 克拉克学校 / BELA',
    title: '克拉克 BELA 语言学校',
    lead: BELA_PAGE_TEXT.heroLead,
    tags: [
      { icon: 'location_on', text: '克拉克' },
      { icon: 'person', text: '一对一为主' },
      { icon: 'gavel', text: '可选斯巴达' },
      { icon: 'family_restroom', text: '亲子研修' },
    ],
  },
  overview: { title: '30 秒看懂 BELA' },
  advisorReview: {
    title: '顾问怎么看 BELA',
    text: BELA_PAGE_TEXT.advisorText,
    suitableTitle: '适合谁',
    notSuitableTitle: '报名前想清楚',
  },
  campus: {
    eyebrow: 'CAMPUS AT A GLANCE',
    title: 'BELA 校园介绍',
    intro: BELA_PAGE_TEXT.campusIntro,
  },
  gallery: {
    title: '按区域查看 BELA 环境',
    intro: BELA_PAGE_TEXT.galleryIntro,
    photoNote: CIA_PAGE_COPY.gallery.photoNote,
    roomComparisonTitle: '房型对比',
    roomDisclaimer: BELA_REFERENCE_NOTE,
  },
  courses: {
    title: 'BELA 课程怎么选？',
    intro: BELA_PAGE_TEXT.coursesIntro,
    priceUnit: '/4周',
    fitLabel: '适合人群',
    noteLabel: '课程说明',
    detailSummaryTitle: '查看课程细节与每日作息',
    detailSummaryHint: '斯巴达规定、考试课、亲子研修、青少年营和上课规定',
    guideTitle: '报名前值得确认的课程细节',
  },
  schedule: {
    eyebrow: 'DAILY TIMETABLE',
    title: 'BELA 每日作息参考（周一至周五）',
    intro: '学校手册里的示例课表，每节课45分钟、课间休息10分钟；实际课表按所选课程和分级测试结果安排，以学校实际安排为准。',
    badge: '斯巴达学生晚上自习到22:00',
  },
  planning: {
    summaryTitle: '2027年学校假期',
    summaryHint: '哪些节日停课、哪些照常上课',
  },
  calendar: {
    eyebrow: 'ACADEMIC CALENDAR',
    title: 'BELA 2027年日历',
    intro: '学校假期和旺季一表看完：标停课的平日节日不上课，其他照常上课；旺季不加价，但不享淡季住宿优惠。',
    footnote: BELA_HOLIDAY_FOOTNOTE,
    peakEyebrow: 'PEAK SEASON',
    peakTitle: '旺季',
    peakIntro: '学校价目表没有旺季附加费。',
    peakNote: '入学按周日、离校按周六。',
  },
  videos: {
    eyebrow: 'SCHOOL VIDEOS',
    title: '用视频了解 BELA',
    intro: '视频来自BELA学校，可以看到教室、宿舍、卫浴、泳池、餐厅和周末出游。',
    badge: 'BELA 学校视频',
  },
  rooms: {
    photoTitle: '房型实景',
    photoIntro: BELA_PAGE_TEXT.roomsPhotoIntro,
    rulesTitle: '短期住宿、入住与宿舍规定',
    rulesHint: '1–3周、入住退房、管理模式、打扫与宿舍规定',
    dormRulesTitle: '宿舍规定',
  },
  quote: {
    ...CIA_PAGE_COPY.quote,
    compareShortcuts: [
      { focus: 'room', label: '比房型', hint: '如单人间、双人间和四人间' },
      { focus: 'course', label: '比同类课程', hint: '如标准、密集和斯巴达' },
      { focus: 'weeks', label: '比周数', hint: '如4周、8周、12周' },
    ],
  },
  fees: CIA_PAGE_COPY.fees,
  offers: {
    eyebrow: 'OFFERS',
    title: 'BELA 学校优惠',
    intro: '淡季住宿优惠已在报价器里自动计算；赢回学费和分享奖励由学校在到校后按规则发放，不计入报价。',
  },
  practicalGuide: {
    summaryTitle: '到校须知与学校服务',
    summaryHint: '用餐时间、设施开放时间、打扫租借、接驳车和周边',
    intro: '出发前和到校后最常问到的安排；都是学校的日常安排，以学校实际为准。',
  },
  sida: {
    ...CIA_PAGE_COPY.sida,
    title: brandBela(CIA_PAGE_COPY.sida.title),
    photoAlt: brandBela(CIA_PAGE_COPY.sida.photoAlt),
    photoCaption: brandBela(CIA_PAGE_COPY.sida.photoCaption),
  },
  faq: CIA_PAGE_COPY.faq,
  finalCta: {
    title: BELA_PAGE_TEXT.finalCtaTitle,
    text: BELA_PAGE_TEXT.finalCtaText,
    primaryLabel: '获取 BELA 完整报价单',
    secondaryLabel: '咨询当前空房',
  },
};

const BELA_INITIAL_ROOM_RATE_GROUPS: RoomRateGroup[] = [...new Set(defaults.rooms.map(room => room.group))].map(title => ({
  title,
  rooms: defaults.rooms
    .filter(room => room.enabled && room.group === title)
    .map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
}));

const video = (name: string): BelaVideo => BELA_VIDEOS.find(item => item.name === name) as BelaVideo;
const videoCard = (item: BelaVideo): CiaVideoCard => ({
  code: 'BELA',
  label: item.label,
  title: item.title,
  text: item.description,
  poster: belaVideoPoster(item),
  videoSrc: belaVideoSrc(item),
  contentType: 'video/mp4',
  details: [...item.details, `时长 ${item.duration}`],
});
const albumVideo = (name: string): PhVideoItem => {
  const item = video(name);
  return { title: item.title, text: item.description, src: belaVideoSrc(item), poster: belaVideoPoster(item), duration: item.duration, shape: 'wide' };
};

/** Videos in the hero album; the school film opens the album. */
const BELA_VIDEO_TABS: PhVideoTab[] = [
  { label: '校园视频', icon: 'videocam', items: ['campus-film'].map(albumVideo) },
];

export const BELA_PAGE_PROFILE: PhSchoolProfile = {
  code: BELA_SCHOOL_CODE,
  name: 'BELA',
  previewPrefix: 'bela',
  pricingSchoolName: BELA_SCHOOL_NAME,
  copy: BELA_COPY,
  compactLayout: true,
  overviewFacts: BELA_OVERVIEW_FACTS,
  videoTabs: BELA_VIDEO_TABS,
  gallery: {
    categories: CIA_GALLERY_CATEGORIES,
    albumCategories: ['校园', '教室', '住宿', '餐厅', '设施'],
    images: BELA_GALLERY_IMAGES,
    heroCategories: ['校园', '设施', '住宿'],
    albumDescriptions: BELA_ALBUM_DESCRIPTIONS,
    uploadedPhotoTitle: 'BELA 学校媒体',
    uploadedPhotoDescription: 'BELA 学校实景内容',
    uploadedVideoTitle: 'BELA 学校视频',
  },
  snapshotCards: BELA_QUICK_INFO,
  basicInfo: BELA_BASIC_INFO,
  suitableFor: BELA_SUITABLE_FOR.map(title => ({ title, text: '' })),
  notSuitableFor: BELA_NOT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  campusBuildings: BELA_CAMPUS_BUILDINGS,
  videoCards: BELA_VIDEOS.map(videoCard),
  campusLifeVideos: [],
  offers: BELA_OFFERS,
  interviewVideos: [],
  // BELA charges no peak surcharge; peak weeks only lose the off-season room offer (dates: user decision 2026-11-30).
  peakSeasonsWithoutSurcharge: { title: '旺季（不享淡季住宿优惠，不加价）', ranges: BELA_PEAK_SEASONS },
  shortStayRows: [
    { label: '1–3周课程', text: '学校按4周课程费的35%／60%／80%收（1／2／3周）' },
    { label: '1–3周住宿', text: '学校价目表没有列出，按同样比例预估，以学校确认为准' },
  ],
  courseGroups: [
    { icon: 'forum', title: '一般英语 ESL', text: '适合18岁以上；每天3–6节一对一，斯巴达课程严格管理', courseIds: ['esl-flexible', 'esl-standard', 'esl-intensive', 'esl-sparta'] },
    { icon: 'business_center', title: '商务英语', text: '适合18岁以上；会议、邮件和简报等商务场景', courseIds: ['business'] },
    { icon: 'fact_check', title: '考试课程', text: '每天4节考试一对一，加ESL课', courseIds: ['ielts', 'toefl-ibt', 'toeic-a', 'toeic-b', 'pte'] },
    {
      icon: 'family_restroom', title: '亲子研修', text: '孩子上课，家长陪读或一起上课',
      courseIds: ['esl-junior', 'toefl-junior', 'international-school', BELA_NO_CLASS_COURSE_ID],
    },
  ],
  studyModes: [],
  courseDetailGuides: BELA_COURSE_DETAIL_GUIDES,
  scheduleColumns: [
    { code: 'MORNING', title: '上午', rows: BELA_SCHEDULE.slice(0, AFTERNOON_START) },
    { code: 'AFTERNOON', title: '下午和晚上', rows: BELA_SCHEDULE.slice(AFTERNOON_START) },
  ],
  initialCourseFees: initialPricing.courseFees,
  initialRoomFees: initialPricing.roomFees,
  initialRoomRateGroups: BELA_INITIAL_ROOM_RATE_GROUPS,
  roomGroupNotes: {
    '校内宿舍': '亲子研修的家长和孩子同住双人间、三人间或四人间。',
  },
  showRoomCodes: false,
  dormRules: BELA_DORM_RULES,
  roomProfiles: BELA_ROOM_PROFILES,
  ieltsResults: [],
  studentReviews: [],
  reviewPath: '',
  schoolCompareId: undefined,
  holidayCalendars: BELA_HOLIDAY_CALENDARS,
  ieltsComputerExamDates2027: [],
  studentCareServices: [],
  campusPracticalGuides: BELA_PRACTICAL_GUIDES,
  studentTracks: [],
  sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandBela(reason.alt) })),
  sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
  ctaBadges: BELA_FINAL_CTA_BADGES,
  ctaConsultants: CIA_CTA_CONSULTANTS,
  mobileAnchors: [
    { label: '视频', target: 'gallery', icon: 'smart_display' },
    { label: '概览', target: 'overview', icon: 'dashboard' },
    { label: '课程', target: 'courses', icon: 'menu_book' },
    { label: '住宿', target: 'rooms', icon: 'bed' },
    { label: '报价', target: 'quote', icon: 'calculate' },
    { label: 'FAQ', target: 'faq', icon: 'help' },
  ],
  faqs: () => BELA_FAQS.map(item => ({ ...item })),
  shows2026Prices: () => false,
  defaultContent: createDefaultBelaContentConfig,
  cloneContent: cloneBelaContentConfig,
};

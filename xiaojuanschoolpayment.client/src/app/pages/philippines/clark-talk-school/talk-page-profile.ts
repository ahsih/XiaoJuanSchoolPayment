// Clark TALK Academy content for the shared Philippine school page (school-page/ph-school-page.component.*).
// Text and data come from talk-page-content.ts; prices and rules from talk-content-config.ts.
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
import type { PhPageCopy, PhSchoolProfile, PhVideoItem, PhVideoTab } from '../school-page/ph-school-profile';
import { cloneTalkContentConfig, createDefaultTalkContentConfig, TALK_GOLDEN_TREE_GROUP, TALK_MAIN_DORM_GROUP, TALK_NO_ROOM_GROUP } from './talk-content-config';
import {
  TALK_ALBUM_DESCRIPTIONS,
  TALK_BASIC_INFO,
  TALK_CAMPUS_BUILDINGS,
  TALK_COURSE_DETAIL_GUIDES,
  TALK_COURSE_GROUP_IDS,
  TALK_DORM_RULES,
  TALK_FAQS,
  TALK_FINAL_CTA_BADGES,
  TALK_GALLERY_IMAGES,
  TALK_HOLIDAY_CALENDARS,
  TALK_HOLIDAY_FOOTNOTE,
  TALK_NOT_SUITABLE_FOR,
  TALK_OFFERS,
  TALK_OVERVIEW_FACTS,
  TALK_PAGE_TEXT,
  TALK_PRACTICAL_GUIDES,
  TALK_QUICK_INFO,
  TALK_REFERENCE_NOTE,
  TALK_ROOM_PROFILES,
  TALK_SCHEDULE,
  TALK_SUITABLE_FOR,
} from './talk-page-content';

const defaults = createDefaultTalkContentConfig();
const AFTERNOON_START = TALK_SCHEDULE.findIndex(row => row.time.startsWith('12:00'));
const initialPricing = createCiaQuotePricing(defaults);
const brandTalk = (text: string) => text.replace(/CIA/g, 'TALK');

const TALK_COPY: PhPageCopy = {
  swipeHint: CIA_PAGE_COPY.swipeHint,
  referenceNote: TALK_REFERENCE_NOTE,
  hero: {
    breadcrumb: '菲律宾游学 / 克拉克学校 / TALK',
    title: '克拉克 TALK 语言学校',
    lead: TALK_PAGE_TEXT.heroLead,
    tags: [
      { icon: 'location_on', text: '克拉克经济特区' },
      { icon: 'flight_land', text: '离机场约10–15分钟' },
      { icon: 'record_voice_over', text: '一对一为主' },
      { icon: 'family_restroom', text: '家庭房整间计价' },
    ],
  },
  overview: { title: '30 秒看懂 TALK' },
  advisorReview: {
    title: '顾问怎么看 TALK',
    text: TALK_PAGE_TEXT.advisorText,
    suitableTitle: '适合谁',
    notSuitableTitle: '报名前想清楚',
  },
  campus: {
    eyebrow: 'CAMPUS AT A GLANCE',
    title: 'TALK 校园介绍',
    intro: TALK_PAGE_TEXT.campusIntro,
  },
  gallery: {
    title: '按区域查看 TALK 环境',
    intro: TALK_PAGE_TEXT.galleryIntro,
    photoNote: CIA_PAGE_COPY.gallery.photoNote,
    roomComparisonTitle: '房型对比',
    roomDisclaimer: TALK_REFERENCE_NOTE,
  },
  courses: {
    title: 'TALK 课程怎么选？',
    intro: TALK_PAGE_TEXT.coursesIntro,
    priceUnit: '/4周',
    fitLabel: '适合人群',
    noteLabel: '课程说明',
    detailSummaryTitle: '查看课程细节与每日作息',
    detailSummaryHint: 'Hybrid分组、托业雅思、高尔夫、实习、孩子与家庭和上课规定',
    guideTitle: '报名前值得确认的课程细节',
  },
  schedule: {
    eyebrow: 'DAILY TIMETABLE',
    title: 'TALK 每日课程表参考（周一至周五）',
    intro: '学校的参考课表，每节课40分钟；按所选课程每天上1–8节，空出的时段是自由时间。实际课表以学校安排为准。',
    badge: '第一天分级测试后排课',
  },
  planning: {
    summaryTitle: '2027年学校假期',
    summaryHint: '哪些平日停课',
  },
  calendar: {
    eyebrow: 'ACADEMIC CALENDAR',
    title: 'TALK 2027年假期',
    intro: '以下是学校公布的2027年假日；落在周一至周五的停课，表里没有的平日照常上课。',
    footnote: TALK_HOLIDAY_FOOTNOTE,
    peakEyebrow: 'PEAK SEASON',
    peakTitle: '旺季',
    peakIntro: 'TALK的价格表没有旺季附加费。',
    peakNote: '',
  },
  videos: {
    eyebrow: 'SCHOOL VIDEOS',
    title: '用视频看看 TALK',
    intro: '视频来自TALK学校。',
    badge: 'TALK 学校视频',
  },
  rooms: {
    photoTitle: '宿舍实景',
    photoIntro: TALK_PAGE_TEXT.roomsPhotoIntro,
    rulesTitle: '短期费率、入住离校与宿舍说明',
    rulesHint: '1–3周住宿费比例、入住离校、用餐和宿舍费用',
    dormRulesTitle: '宿舍说明',
  },
  quote: {
    ...CIA_PAGE_COPY.quote,
    compareShortcuts: [
      { focus: 'room', label: '比房型', hint: '如双人房、单人房和三人间+1名老师' },
      { focus: 'course', label: '比同类课程', hint: '如TALK4、TALK6和SENIOR' },
      { focus: 'weeks', label: '比周数', hint: '如4周、8周、12周' },
    ],
  },
  fees: CIA_PAGE_COPY.fees,
  offers: {
    eyebrow: 'OFFERS',
    title: 'TALK 学校优惠',
    intro: '学校的两项2026年优惠，报价时选其中一项计算；条件写在卡片上。',
    note: '在报价器“学生情况”里选“学校优惠”就能算出优惠后的价格；最终以学校确认为准。',
  },
  practicalGuide: {
    summaryTitle: '到校须知与学校服务',
    summaryHint: '第一天安排、用餐、看病购物和其他收费',
    intro: '出发前和到校后最常问到的安排。',
  },
  sida: {
    ...CIA_PAGE_COPY.sida,
    title: brandTalk(CIA_PAGE_COPY.sida.title),
    photoAlt: brandTalk(CIA_PAGE_COPY.sida.photoAlt),
    photoCaption: brandTalk(CIA_PAGE_COPY.sida.photoCaption),
  },
  faq: CIA_PAGE_COPY.faq,
  finalCta: {
    title: TALK_PAGE_TEXT.finalCtaTitle,
    text: TALK_PAGE_TEXT.finalCtaText,
    primaryLabel: '获取 TALK 完整报价单',
    secondaryLabel: '咨询当前空房',
  },
};

/**
 * Videos (2026-12-03): four clips cut from the school's Mandarin interviews with its Chinese-speaking manager,
 * keeping their sound with burned-in Chinese subtitles (retakes, off-camera prompts and claims left out), and the
 * school's silent walk-through of the new main-building rooms, muted. Subtitles: docs/agents/subtitles/talk/.
 */
const talkVideo = (name: string, title: string, text: string, duration: string): PhVideoItem => ({
  title, text, duration, shape: 'tall',
  src: `/assets/talk/videos/${name}.mp4`, poster: `/assets/talk/videos/poster-${name}.jpg`,
});
const TALK_MAIN_DORM_VIDEO = talkVideo('main-dorm-walk', '主楼三人间+1名老师和四人间', '学校拍的主楼新宿舍实景，无声。', '1:56');
const TALK_VIDEO_TABS: PhVideoTab[] = [
  {
    label: '学校视频', icon: 'videocam', items: [
      talkVideo('new-campus', '新校区设施', '中文经理介绍2026年1月启用的新校区和一对一教室。', '0:27'),
      talkVideo('courses', '课程介绍', '一般ESL之外的托业、雅思、高尔夫、银发族和商务英语课程。', '0:33'),
      talkVideo('library', '图书专区', '桌游和英文、韩文书籍，下课后的休闲角落。', '0:15'),
      talkVideo('safety-golf', '校园安全和高尔夫', '进校要经过几道关卡；学校附近有高尔夫球场。', '0:45'),
    ],
  },
  { label: '宿舍视频', icon: 'bed', items: [TALK_MAIN_DORM_VIDEO] },
];

const TALK_INITIAL_ROOM_RATE_GROUPS: RoomRateGroup[] = [...new Set(defaults.rooms.map(room => room.group))].map(title => ({
  title,
  rooms: defaults.rooms
    .filter(room => room.enabled && room.group === title)
    .map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
}));

export const TALK_PAGE_PROFILE: PhSchoolProfile = {
  code: 'TALK',
  name: 'TALK',
  previewPrefix: 'talk',
  pricingSchoolName: '菲律宾克拉克TALK Academy语言学校',
  copy: TALK_COPY,
  compactLayout: true,
  overviewFacts: TALK_OVERVIEW_FACTS,
  gallery: {
    categories: CIA_GALLERY_CATEGORIES,
    albumCategories: ['校园', '教室', '住宿', '餐厅', '设施'],
    images: TALK_GALLERY_IMAGES,
    heroCategories: ['校园', '教室', '住宿'],
    albumDescriptions: TALK_ALBUM_DESCRIPTIONS,
    uploadedPhotoTitle: 'TALK 学校媒体',
    uploadedPhotoDescription: 'TALK 学校实景内容',
    uploadedVideoTitle: 'TALK 学校视频',
  },
  snapshotCards: TALK_QUICK_INFO,
  basicInfo: TALK_BASIC_INFO,
  suitableFor: TALK_SUITABLE_FOR.map(title => ({ title, text: '' })),
  notSuitableFor: TALK_NOT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  campusBuildings: TALK_CAMPUS_BUILDINGS,
  videoTabs: TALK_VIDEO_TABS,
  roomVideos: { 'main-dorm': TALK_MAIN_DORM_VIDEO },
  videoCards: [],
  campusLifeVideos: [],
  interviewVideos: [],
  courseGroups: [
    { icon: 'record_voice_over', title: '一对一课程', text: '每天1–6节一对一', courseIds: [...TALK_COURSE_GROUP_IDS.oneOnOne] },
    { icon: 'groups', title: '一对一加小组课 Hybrid A/J', text: '小组课按成人和7–15岁青少年分组', courseIds: [...TALK_COURSE_GROUP_IDS.hybrid] },
    { icon: 'fact_check', title: '考试与商务', text: '托业、雅思和商务英语', courseIds: [...TALK_COURSE_GROUP_IDS.examBusiness] },
    { icon: 'sports_golf', title: '特色课程', text: '高尔夫、实习和咖啡师', courseIds: [...TALK_COURSE_GROUP_IDS.special] },
  ],
  studyModes: [],
  courseDetailGuides: TALK_COURSE_DETAIL_GUIDES,
  scheduleColumns: [
    { code: 'MORNING', title: '上午', rows: TALK_SCHEDULE.slice(0, AFTERNOON_START) },
    { code: 'AFTERNOON', title: '中午到傍晚', rows: TALK_SCHEDULE.slice(AFTERNOON_START) },
  ],
  initialCourseFees: initialPricing.courseFees,
  initialRoomFees: initialPricing.roomFees,
  initialRoomRateGroups: TALK_INITIAL_ROOM_RATE_GROUPS,
  roomGroupNotes: {
    [TALK_GOLDEN_TREE_GROUP]: '单人房和双人房是每人价格，含工作日三餐；家庭房是整间价格，2027年1月3日前不含餐，从1月3日起含工作日三餐。',
    [TALK_MAIN_DORM_GROUP]: '每人价格，含工作日三餐。三人间+1名老师是三名学生和一位菲律宾老师同住。',
    [TALK_NO_ROOM_GROUP]: '家庭房同住家人的房费已含在整间价里；走读不住学校宿舍。两种都在报价器里选。',
  },
  showRoomCodes: false,
  dormRules: TALK_DORM_RULES,
  offers: TALK_OFFERS,
  roomProfiles: TALK_ROOM_PROFILES,
  ieltsResults: [],
  studentReviews: [],
  reviewPath: '',
  holidayCalendars: TALK_HOLIDAY_CALENDARS,
  ieltsComputerExamDates2027: [],
  studentCareServices: [],
  campusPracticalGuides: TALK_PRACTICAL_GUIDES,
  studentTracks: [],
  sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandTalk(reason.alt) })),
  sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
  ctaBadges: TALK_FINAL_CTA_BADGES,
  ctaConsultants: CIA_CTA_CONSULTANTS,
  mobileAnchors: [
    { label: '相册', target: 'gallery', icon: 'photo_library' },
    { label: '概览', target: 'overview', icon: 'dashboard' },
    { label: '课程', target: 'courses', icon: 'menu_book' },
    { label: '住宿', target: 'rooms', icon: 'bed' },
    { label: '报价', target: 'quote', icon: 'calculate' },
    { label: 'FAQ', target: 'faq', icon: 'help' },
  ],
  faqs: () => TALK_FAQS.map(item => ({ ...item })),
  shows2026Prices: () => false,
  defaultContent: createDefaultTalkContentConfig,
  cloneContent: cloneTalkContentConfig,
};

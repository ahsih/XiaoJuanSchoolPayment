// PJ Academy Cebu content for the shared Philippine school page (school-page/ph-school-page.component.*).
// Text and data come from pj-page-content.ts; prices and rules from pj-content-config.ts.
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
import { clonePjContentConfig, createDefaultPjContentConfig, PJ_HOTEL_GROUP, PJ_RESIDENCE_GROUP } from './pj-content-config';
import {
  PJ_ALBUM_DESCRIPTIONS,
  PJ_BASIC_INFO,
  PJ_CAMPS,
  PJ_CAMPUS_BUILDINGS,
  PJ_COURSE_DETAIL_GUIDES,
  PJ_COURSE_GROUP_IDS,
  PJ_DORM_RULES,
  PJ_FAQS,
  PJ_FINAL_CTA_BADGES,
  PJ_GALLERY_IMAGES,
  PJ_HOLIDAY_CALENDARS,
  PJ_HOLIDAY_FOOTNOTE,
  PJ_NOT_SUITABLE_FOR,
  PJ_OFFERS,
  PJ_OVERVIEW_FACTS,
  PJ_VIDEO_TABS,
  PJ_PAGE_TEXT,
  PJ_PRACTICAL_GUIDES,
  PJ_QUICK_INFO,
  PJ_REFERENCE_NOTE,
  PJ_ROOM_PROFILES,
  PJ_SCHEDULE,
  PJ_SUITABLE_FOR,
} from './pj-page-content';

const defaults = createDefaultPjContentConfig();
const AFTERNOON_START = PJ_SCHEDULE.findIndex(row => row.time.startsWith('12:50'));
const initialPricing = createCiaQuotePricing(defaults);
const brandPj = (text: string) => text.replace(/CIA/g, 'PJ');

const PJ_COPY: PhPageCopy = {
  swipeHint: CIA_PAGE_COPY.swipeHint,
  referenceNote: PJ_REFERENCE_NOTE,
  hero: {
    breadcrumb: '菲律宾游学 / 宿务学校 / PJ Academy',
    title: '宿务 PJ Academy 语言学校',
    lead: PJ_PAGE_TEXT.heroLead,
    tags: [
      { icon: 'location_on', text: '麦克坦岛Mactan Newtown' },
      { icon: 'record_voice_over', text: '一对一为主' },
      { icon: 'inventory_2', text: '整段套餐价' },
      { icon: 'family_restroom', text: '亲子营和青少年营' },
    ],
    quoteLabel: '获取 PJ 最新报价',
  },
  overview: { title: '30 秒看懂 PJ Academy' },
  advisorReview: {
    title: '顾问怎么看 PJ Academy',
    text: PJ_PAGE_TEXT.advisorText,
    suitableTitle: '适合谁',
    notSuitableTitle: '报名前想清楚',
  },
  campus: {
    eyebrow: 'CAMPUS AT A GLANCE',
    title: 'PJ 校园与新城区',
    intro: PJ_PAGE_TEXT.campusIntro,
  },
  gallery: {
    title: '按区域查看 PJ 环境',
    intro: PJ_PAGE_TEXT.galleryIntro,
    photoNote: CIA_PAGE_COPY.gallery.photoNote,
    roomComparisonTitle: '住宿对比',
    roomDisclaimer: PJ_REFERENCE_NOTE,
  },
  courses: {
    title: 'PJ 成人课程怎么选？',
    intro: PJ_PAGE_TEXT.coursesIntro,
    priceUnit: '/4周套餐',
    fitLabel: '适合人群',
    noteLabel: '课程说明',
    detailSummaryTitle: '查看课程细节与每日作息',
    detailSummaryHint: '分级、套餐周数、雅思托福、商务和托业',
    guideTitle: '报名前值得确认的课程细节',
  },
  schedule: {
    eyebrow: 'DAILY TIMETABLE',
    title: 'PJ 每日课程表参考（周一至周五）',
    intro: '学校宣传册里的参考课表，每节课50分钟；按所选课程每天上5–8节，空出的时段是自由时间。实际课表以学校安排为准。',
    badge: '到校分级测试后排课',
  },
  planning: {
    summaryTitle: '2027年学校假期',
    summaryHint: '哪些平日停课',
  },
  calendar: {
    eyebrow: 'ACADEMIC CALENDAR',
    title: 'PJ 2027年假期',
    intro: '以下是学校公布的2027年假日；落在周一至周五的停课，表里没有的平日照常上课。',
    footnote: PJ_HOLIDAY_FOOTNOTE,
    peakEyebrow: 'PEAK SEASON',
    peakTitle: '旺季',
    peakIntro: '学校2027年的旺季从7月5日和12月20日开始；成人套餐价表没有列旺季附加费，亲子营按旺季营期另有价格。',
    peakNote: '',
  },
  videos: {
    eyebrow: 'SCHOOL VIDEOS',
    title: '用视频看看 PJ',
    intro: '视频来自PJ学校。',
    badge: 'PJ 学校视频',
  },
  rooms: {
    photoTitle: '住宿实景',
    photoIntro: PJ_PAGE_TEXT.roomsPhotoIntro,
    rulesTitle: '入住离校与住宿说明',
    rulesHint: '入住离校时间、公寓水电和押金、酒店规定',
    dormRulesTitle: '住宿说明',
  },
  quote: {
    ...CIA_PAGE_COPY.quote,
    compareShortcuts: [
      { focus: 'room', label: '比住宿', hint: '如公寓双人间、单人间和酒店' },
      { focus: 'course', label: '比同类课程', hint: '如基础英语、全一对一和斯巴达' },
      { focus: 'weeks', label: '比周数', hint: '如4周、8周、12周' },
    ],
  },
  fees: CIA_PAGE_COPY.fees,
  offers: {
    eyebrow: 'OFFERS',
    title: 'PJ 学校优惠',
    intro: '学校的12月开课优惠，条件写在卡片上。',
    note: '评价和采访视频的要求以学校为准；到校学杂费不打折。',
  },
  camps: {
    eyebrow: 'FAMILY & JUNIOR CAMPS',
    title: 'PJ 亲子营和青少年营',
    intro: '营期是整包价，不在上方报价器里计算；价格按学校2027年寒假营资料、青少年营宣传册和2026年淡季价目。',
    note: '营期、空位和最终价格以学校确认为准；带孩子的家庭请先把孩子年龄和同行大人人数告诉顾问。',
  },
  practicalGuide: {
    summaryTitle: '到校须知与学校服务',
    summaryHint: '入住离校、接送机、用餐和周边',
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
    title: PJ_PAGE_TEXT.finalCtaTitle,
    text: PJ_PAGE_TEXT.finalCtaText,
    primaryLabel: '获取 PJ 完整报价单',
    secondaryLabel: '咨询营期和空位',
  },
};

const PJ_INITIAL_ROOM_RATE_GROUPS: RoomRateGroup[] = [...new Set(defaults.rooms.map(room => room.group))].map(title => ({
  title,
  rooms: defaults.rooms
    .filter(room => room.enabled && room.group === title)
    .map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
}));

export const PJ_PAGE_PROFILE: PhSchoolProfile = {
  code: 'PJ',
  name: 'PJ',
  previewPrefix: 'pj',
  pricingSchoolName: '菲律宾宿务PJ Academy语言学校',
  copy: PJ_COPY,
  compactLayout: true,
  overviewFacts: PJ_OVERVIEW_FACTS,
  gallery: {
    categories: CIA_GALLERY_CATEGORIES,
    albumCategories: ['校园', '教室', '住宿', '餐厅', '设施'],
    images: PJ_GALLERY_IMAGES,
    heroCategories: ['校园', '教室', '住宿'],
    albumDescriptions: PJ_ALBUM_DESCRIPTIONS,
    uploadedPhotoTitle: 'PJ 学校媒体',
    uploadedPhotoDescription: 'PJ 学校实景内容',
    uploadedVideoTitle: 'PJ 学校视频',
  },
  snapshotCards: PJ_QUICK_INFO,
  basicInfo: PJ_BASIC_INFO,
  suitableFor: PJ_SUITABLE_FOR.map(title => ({ title, text: '' })),
  notSuitableFor: PJ_NOT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  campusBuildings: PJ_CAMPUS_BUILDINGS,
  videoTabs: PJ_VIDEO_TABS,
  videoCards: [],
  campusLifeVideos: [],
  interviewVideos: [],
  courseGroups: [
    { icon: 'record_voice_over', title: '一对一课程', text: '每天5节或7节一对一', courseIds: [...PJ_COURSE_GROUP_IDS.oneOnOne] },
    { icon: 'groups', title: '一对一加小组课', text: '5节一对一加小组课，斯巴达另有词汇课和晚自习', courseIds: [...PJ_COURSE_GROUP_IDS.hybrid] },
    { icon: 'fact_check', title: '雅思和托福', text: '基础、常规和强化', courseIds: [...PJ_COURSE_GROUP_IDS.exam] },
    { icon: 'work', title: '商务英语和托业', text: '工作用英语和托业备考', courseIds: [...PJ_COURSE_GROUP_IDS.business] },
  ],
  studyModes: [],
  courseDetailGuides: PJ_COURSE_DETAIL_GUIDES,
  scheduleColumns: [
    { code: 'MORNING', title: '上午', rows: PJ_SCHEDULE.slice(0, AFTERNOON_START) },
    { code: 'AFTERNOON', title: '下午到晚上', rows: PJ_SCHEDULE.slice(AFTERNOON_START) },
  ],
  initialCourseFees: initialPricing.courseFees,
  initialRoomFees: initialPricing.roomFees,
  initialRoomRateGroups: PJ_INITIAL_ROOM_RATE_GROUPS,
  roomGroupNotes: {
    [PJ_RESIDENCE_GROUP]: '每人每4周的加价；双人间已含在套餐价里。住公寓的到校另交水电费和押金。',
    [PJ_HOTEL_GROUP]: '每人每4周的加价（每周195美元）；水电已含，押金按酒店规定。',
  },
  showRoomCodes: false,
  dormRules: PJ_DORM_RULES,
  offers: PJ_OFFERS,
  camps: PJ_CAMPS,
  roomProfiles: PJ_ROOM_PROFILES,
  ieltsResults: [],
  studentReviews: [],
  reviewPath: '',
  holidayCalendars: PJ_HOLIDAY_CALENDARS,
  ieltsComputerExamDates2027: [],
  studentCareServices: [],
  campusPracticalGuides: PJ_PRACTICAL_GUIDES,
  studentTracks: [],
  sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandPj(reason.alt) })),
  sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
  ctaBadges: PJ_FINAL_CTA_BADGES,
  ctaConsultants: CIA_CTA_CONSULTANTS,
  mobileAnchors: [
    { label: '相册', target: 'gallery', icon: 'photo_library' },
    { label: '概览', target: 'overview', icon: 'dashboard' },
    { label: '课程', target: 'courses', icon: 'menu_book' },
    { label: '住宿', target: 'rooms', icon: 'bed' },
    { label: '报价', target: 'quote', icon: 'calculate' },
    { label: 'FAQ', target: 'faq', icon: 'help' },
  ],
  faqs: () => PJ_FAQS.map(item => ({ ...item })),
  shows2026Prices: () => false,
  defaultContent: createDefaultPjContentConfig,
  cloneContent: clonePjContentConfig,
};

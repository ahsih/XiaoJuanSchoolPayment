// English MINT content for the shared Philippine school page (school-page/ph-school-page.component.*).
// Text and data come from mint-page-content.ts; prices and rules from mint-content-config.ts.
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
import { cloneMintContentConfig, createDefaultMintContentConfig } from './mint-content-config';
import {
  MINT_ALBUM_DESCRIPTIONS,
  MINT_BASIC_INFO,
  MINT_CAMPUS_BUILDINGS,
  MINT_COURSE_DETAIL_GUIDES,
  MINT_DORM_RULES,
  MINT_FAMILY_CHILD_SCHEDULE,
  MINT_FAQS,
  MINT_FINAL_CTA_BADGES,
  MINT_GALLERY_IMAGES,
  MINT_NOT_SUITABLE_FOR,
  MINT_OFFERS,
  MINT_OVERVIEW_FACTS,
  MINT_PAGE_TEXT,
  MINT_PRACTICAL_GUIDES,
  MINT_QUICK_INFO,
  MINT_REFERENCE_NOTE,
  MINT_ROOM_PROFILES,
  MINT_ROOM_VIDEOS,
  MINT_SCHEDULE,
  MINT_SCHOOL_VIDEO,
  MINT_SUITABLE_FOR,
} from './mint-page-content';

const defaults = createDefaultMintContentConfig();
const initialPricing = createCiaQuotePricing(defaults);
/** Local date YYYY-MM-DD; FAQ entries about an ended offer hide from their `until` date. */
const localIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const brandMint = (text: string) => text.replace(/CIA/g, 'English MINT');

const MINT_COPY: PhPageCopy = {
  swipeHint: CIA_PAGE_COPY.swipeHint,
  referenceNote: MINT_REFERENCE_NOTE,
  hero: {
    breadcrumb: '菲律宾游学 / 薄荷岛学校 / English MINT',
    title: '菲律宾薄荷岛 English MINT International Academy',
    lead: MINT_PAGE_TEXT.heroLead,
    tags: [
      { icon: 'location_on', text: '薄荷岛邦劳' },
      { icon: 'record_voice_over', text: '每天4节一对一起' },
      { icon: 'family_restroom', text: '冬季家庭项目' },
      { icon: 'pool', text: '校内泳池' },
    ],
    quoteLabel: '获取 MINT 最新报价',
  },
  overview: { title: '30 秒看懂 English MINT' },
  advisorReview: {
    title: '顾问怎么看 English MINT',
    text: MINT_PAGE_TEXT.advisorText,
    suitableTitle: '适合谁',
    notSuitableTitle: '报名前想清楚',
  },
  campus: {
    eyebrow: 'CAMPUS AT A GLANCE',
    title: 'English MINT 校园介绍',
    intro: MINT_PAGE_TEXT.campusIntro,
  },
  gallery: {
    title: '按区域查看 English MINT 环境',
    intro: MINT_PAGE_TEXT.galleryIntro,
    photoNote: CIA_PAGE_COPY.gallery.photoNote,
    roomComparisonTitle: '房型对比',
    roomDisclaimer: MINT_REFERENCE_NOTE,
  },
  courses: {
    title: 'English MINT 课程怎么选？',
    intro: MINT_PAGE_TEXT.coursesIntro,
    priceUnit: '/4周',
    fitLabel: '适合人群',
    noteLabel: '课程说明',
    detailSummaryTitle: '查看课程细节与每日作息',
    detailSummaryHint: '常规课程、冬季家庭项目、每日课程表',
    guideTitle: '报名前值得确认的课程细节',
  },
  schedule: {
    eyebrow: 'DAILY TIMETABLE',
    title: 'English MINT 每日课程表参考（周一至周五）',
    intro: '每节课45分钟、课间5分钟；一对一和团体课按所选课程排进当天课表，具体科目和老师由学校在入学测试后安排。',
    badge: '以学校实际安排为准',
  },
  videos: {
    eyebrow: 'SCHOOL VIDEOS',
    title: '用视频了解 English MINT',
    intro: '学校拍的介绍视频和标准房实景。',
    badge: 'English MINT 学校视频',
  },
  offers: {
    eyebrow: 'PROGRAMS',
    title: 'English MINT 家庭项目与限时套餐',
    intro: '冬季家庭项目可以直接在下方报价器选择家庭组合；2周全包项目请联系顾问报价。',
    note: '项目名额和房间以学校确认为准。',
  },
  rooms: {
    photoTitle: '宿舍实景',
    photoIntro: MINT_PAGE_TEXT.roomsPhotoIntro,
    rulesTitle: '入住离校与宿舍规定',
    rulesHint: '入住退房、门禁、清洁洗衣和访客',
    dormRulesTitle: '宿舍规定',
  },
  quote: {
    ...CIA_PAGE_COPY.quote,
    compareShortcuts: [
      { focus: 'room', label: '比房型', hint: '如标准房和高级房' },
      { focus: 'course', label: '比同类课程', hint: '如Adult ESL和Lite ESL' },
      { focus: 'weeks', label: '比周数', hint: '如4周、8周、12周' },
    ],
  },
  fees: CIA_PAGE_COPY.fees,
  practicalGuide: {
    summaryTitle: '到校须知与学校服务',
    summaryHint: '用餐和洗衣、签证和学杂费、抵达和接送',
    intro: '出发前和到校后最常问到的安排。',
  },
  sida: {
    ...CIA_PAGE_COPY.sida,
    title: brandMint(CIA_PAGE_COPY.sida.title),
    photoAlt: brandMint(CIA_PAGE_COPY.sida.photoAlt),
    photoCaption: brandMint(CIA_PAGE_COPY.sida.photoCaption),
  },
  faq: CIA_PAGE_COPY.faq,
  finalCta: {
    title: MINT_PAGE_TEXT.finalCtaTitle,
    text: MINT_PAGE_TEXT.finalCtaText,
    primaryLabel: '获取 English MINT 完整报价单',
    secondaryLabel: '咨询空房和家庭名额',
  },
};

const MINT_INITIAL_ROOM_RATE_GROUPS: RoomRateGroup[] = [...new Set(defaults.rooms.map(room => room.group))].map(title => ({
  title,
  rooms: defaults.rooms
    .filter(room => room.enabled && room.group === title)
    .map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
}));

export const MINT_PAGE_PROFILE: PhSchoolProfile = {
  code: 'MINT',
  name: 'English MINT',
  previewPrefix: 'mint',
  pricingSchoolName: 'English MINT',
  copy: MINT_COPY,
  compactLayout: true,
  overviewFacts: MINT_OVERVIEW_FACTS,
  videoTabs: [{ label: '学校视频', icon: 'videocam', items: [MINT_SCHOOL_VIDEO] }],
  roomVideos: MINT_ROOM_VIDEOS,
  gallery: {
    categories: CIA_GALLERY_CATEGORIES,
    albumCategories: ['校园', '教室', '住宿', '餐厅', '设施'],
    images: MINT_GALLERY_IMAGES,
    heroCategories: ['校园', '教室', '设施'],
    albumDescriptions: MINT_ALBUM_DESCRIPTIONS,
    uploadedPhotoTitle: 'English MINT 学校媒体',
    uploadedPhotoDescription: 'English MINT 学校实景内容',
    uploadedVideoTitle: 'English MINT 学校视频',
  },
  snapshotCards: MINT_QUICK_INFO,
  basicInfo: MINT_BASIC_INFO,
  suitableFor: MINT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  notSuitableFor: MINT_NOT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  campusBuildings: MINT_CAMPUS_BUILDINGS,
  videoCards: [],
  campusLifeVideos: [],
  interviewVideos: [],
  courseGroups: [
    { icon: 'forum', title: '成人课程', text: '每天4节一对一起，按团体课多少分三门', courseIds: ['adult-esl', 'speaking-master', 'lite-esl'] },
    { icon: 'child_care', title: '青少年课程', text: 'Pre-A1至B1，按年龄和英语水平分班', courseIds: ['junior-esl'] },
    {
      icon: 'family_restroom', title: '冬季家庭项目（2026/12/01–2027/02/28）', text: '整个家庭的套餐总价，含住宿、三餐和当地费用',
      courseIds: ['family-one-one', 'family-one-two', 'family-two-one', 'family-two-two'],
    },
  ],
  studyModes: [],
  courseDetailGuides: MINT_COURSE_DETAIL_GUIDES,
  scheduleColumns: [
    { code: 'DAY', title: '常规课程平日作息', rows: MINT_SCHEDULE },
    { code: 'FAMILY', title: '家庭项目孩子的一天', rows: MINT_FAMILY_CHILD_SCHEDULE },
  ],
  initialCourseFees: initialPricing.courseFees,
  initialRoomFees: initialPricing.roomFees,
  initialRoomRateGroups: MINT_INITIAL_ROOM_RATE_GROUPS,
  showRoomCodes: false,
  dormRules: MINT_DORM_RULES,
  roomProfiles: MINT_ROOM_PROFILES,
  ieltsResults: [],
  studentReviews: [],
  reviewPath: '',
  offers: MINT_OFFERS,
  holidayCalendars: [],
  ieltsComputerExamDates2027: [],
  studentCareServices: [],
  campusPracticalGuides: MINT_PRACTICAL_GUIDES,
  studentTracks: [],
  sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandMint(reason.alt) })),
  sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
  ctaBadges: MINT_FINAL_CTA_BADGES,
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
    const today = localIsoDate(new Date());
    return MINT_FAQS.filter(item => !item.until || today < item.until).map(item => ({ ...item }));
  },
  shows2026Prices: () => false,
  defaultContent: createDefaultMintContentConfig,
  cloneContent: cloneMintContentConfig,
};

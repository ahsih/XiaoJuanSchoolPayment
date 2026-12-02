// WE Academy Iloilo content for the shared Philippine school page (school-page/ph-school-page.component.*).
// Text and data come from we-iloilo-page-content.ts; prices and rules from we-iloilo-content-config.ts.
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
import type { CiaRoomContent } from '../cia-school/cia-content-config';
import {
  cloneWeIloiloContentConfig, createDefaultWeIloiloContentConfig, WE_ILOILO_IELTS_ID, WE_ILOILO_NO_DORM_ID,
} from './we-iloilo-content-config';
import {
  WE_ILOILO_ALBUM_DESCRIPTIONS,
  WE_ILOILO_BASIC_INFO,
  WE_ILOILO_CAMPUS_BUILDINGS,
  WE_ILOILO_COURSE_DETAIL_GUIDES,
  WE_ILOILO_FAQS,
  WE_ILOILO_FINAL_CTA_BADGES,
  WE_ILOILO_GALLERY_IMAGES,
  WE_ILOILO_HOLIDAY_CALENDARS,
  WE_ILOILO_HOLIDAY_FOOTNOTE,
  WE_ILOILO_NOT_SUITABLE_FOR,
  WE_ILOILO_OFFERS,
  WE_ILOILO_OVERVIEW_FACTS,
  WE_ILOILO_PAGE_TEXT,
  WE_ILOILO_PRACTICAL_GUIDES,
  WE_ILOILO_QUICK_INFO,
  WE_ILOILO_REFERENCE_NOTE,
  WE_ILOILO_ROOM_PROFILES,
  WE_ILOILO_SCHEDULE_FRIDAY,
  WE_ILOILO_SCHEDULE_WEEKDAY,
  WE_ILOILO_SUITABLE_FOR,
  WE_ILOILO_VIDEOS,
  weIloiloVideoPoster,
  weIloiloVideoSrc,
  type WeIloiloVideo,
} from './we-iloilo-page-content';

/** Database school names, the current one first (the regional seed and its legacy alias). */
export const WE_ILOILO_SCHOOL_NAMES: readonly string[] = ['菲律宾伊洛伊洛WE Academy', 'WE Academy Iloilo'];

const defaults = createDefaultWeIloiloContentConfig();
const initialPricing = createCiaQuotePricing(defaults);
const brandWe = (text: string) => text.replace(/CIA/g, 'WE');

const WE_ILOILO_COPY: PhPageCopy = {
  swipeHint: CIA_PAGE_COPY.swipeHint,
  referenceNote: WE_ILOILO_REFERENCE_NOTE,
  hero: {
    breadcrumb: '菲律宾游学 / 伊洛伊洛学校 / WE',
    title: '菲律宾伊洛伊洛 WE Academy',
    lead: WE_ILOILO_PAGE_TEXT.heroLead,
    tags: [
      { icon: 'location_on', text: '伊洛伊洛市' },
      { icon: 'history_edu', text: '2003年成立' },
      { icon: 'workspace_premium', text: '旁边有雅思考点' },
      { icon: 'pool', text: '室内泳池' },
    ],
  },
  overview: { title: '30 秒看懂 WE' },
  advisorReview: {
    title: '顾问怎么看 WE',
    text: WE_ILOILO_PAGE_TEXT.advisorText,
    suitableTitle: '适合谁',
    notSuitableTitle: '报名前想清楚',
  },
  authorization: {
    title: '思达启航是 WE 官方合作招生机构',
    text: 'WE Academy 校方向思达启航颁发了招生合作证书（Certificate of Partnership），双方自2026年7月25日起合作招生，学生可以通过思达启航直接向学校报名。',
    image: '/assets/we-iloilo/sida-partnership-certificate.jpg',
    alt: 'WE Academy 颁发给思达启航的招生合作证书',
  },
  campus: {
    eyebrow: 'CAMPUS AT A GLANCE',
    title: 'WE 校园介绍',
    intro: WE_ILOILO_PAGE_TEXT.campusIntro,
  },
  gallery: {
    title: '按区域查看 WE 环境',
    intro: WE_ILOILO_PAGE_TEXT.galleryIntro,
    photoNote: CIA_PAGE_COPY.gallery.photoNote,
    roomComparisonTitle: '房型对比',
    roomDisclaimer: WE_ILOILO_REFERENCE_NOTE,
  },
  courses: {
    title: 'WE 课程怎么选？',
    intro: WE_ILOILO_PAGE_TEXT.coursesIntro,
    priceUnit: '/4周',
    fitLabel: '适合人群',
    noteLabel: '课程说明',
    detailSummaryTitle: '查看课程细节',
    detailSummaryHint: '雅思官方考点、托业与商务、亲子课程、加课与换课',
    guideTitle: '报名前值得确认的课程细节',
  },
  schedule: {
    eyebrow: 'DAILY TIMETABLE',
    title: 'WE 每日课程表参考',
    intro: '每节课50分钟、课间休息10分钟；科目只是举例，实际课表在入学分级测试后按所选课程安排，以学校实际安排为准。',
    badge: '晚间课周一至周四',
  },
  planning: {
    summaryTitle: '2027年学校假期',
    summaryHint: '公共假期停课和周六补课日，规划入学日期时查看',
  },
  calendar: {
    eyebrow: 'ACADEMIC CALENDAR',
    title: 'WE 2027年日历',
    intro: '学校2027年的公共假期和周六补课日一表看完，用于规划入学日期和周数。',
    footnote: WE_ILOILO_HOLIDAY_FOOTNOTE,
    peakEyebrow: '2027 PEAK SEASON',
    peakTitle: '2027年旺季',
    peakIntro: '',
    peakNote: '',
  },
  videos: {
    eyebrow: 'SCHOOL VIDEOS',
    title: '用视频了解 WE',
    intro: '校园、课堂和学校活动；标题里写明拍摄年份。',
    badge: 'WE 视频',
  },
  rooms: {
    photoTitle: '房型实景',
    photoIntro: WE_ILOILO_PAGE_TEXT.roomsPhotoIntro,
    rulesTitle: '短期费率与入住离校',
    rulesHint: '1–3周价格比例、入住离校时间',
  },
  offers: {
    eyebrow: 'OFFERS',
    title: 'WE 报名优惠',
    intro: '学校优惠按每个上课周所在的时段计算：课程4周及以上才有，ESL A 和陪读家长课程除外；不满4周的部分按每周均价计，例如6周按250 ÷ 4 × 6 = 375美元。学校优惠可以和思达启航折扣叠加。',
    note: '报价器会按每个上课周的日期自动算出优惠；名额和最终优惠以学校确认为准。',
  },
  quote: {
    ...CIA_PAGE_COPY.quote,
    compareShortcuts: [
      { focus: 'room', label: '比房型', hint: '如单人间、双人间和三人间' },
      { focus: 'course', label: '比同类课程', hint: '如 ESL A、B、C、D' },
      { focus: 'weeks', label: '比周数', hint: '如4周、8周、12周' },
    ],
  },
  fees: CIA_PAGE_COPY.fees,
  practicalGuide: {
    summaryTitle: '到校须知与校规',
    summaryHint: '抵达与离校、用餐与宿舍、校规要点、周边与周末',
    intro: '出发前和到校后最常问到的安排。',
  },
  sida: {
    ...CIA_PAGE_COPY.sida,
    title: brandWe(CIA_PAGE_COPY.sida.title),
    photoAlt: brandWe(CIA_PAGE_COPY.sida.photoAlt),
    photoCaption: brandWe(CIA_PAGE_COPY.sida.photoCaption),
  },
  faq: CIA_PAGE_COPY.faq,
  finalCta: {
    title: WE_ILOILO_PAGE_TEXT.finalCtaTitle,
    text: WE_ILOILO_PAGE_TEXT.finalCtaText,
    primaryLabel: '获取 WE 完整报价单',
    secondaryLabel: '咨询当前空房',
  },
};

/** The page's room price list: every enabled room except 不住宿舍, which only the calculator offers (user 2026-12-02). */
export const weIloiloRoomRateGroups = (rooms: readonly CiaRoomContent[]): RoomRateGroup[] => {
  const listed = rooms
    .filter(room => room.enabled && room.id !== WE_ILOILO_NO_DORM_ID)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  return [...new Set(listed.map(room => room.group))].map(title => ({
    title,
    rooms: listed
      .filter(room => room.group === title)
      .map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
  }));
};

const WE_ILOILO_INITIAL_ROOM_RATE_GROUPS = weIloiloRoomRateGroups(defaults.rooms);

const albumVideo = (item: WeIloiloVideo): PhVideoItem => ({
  title: item.title,
  text: item.description,
  src: weIloiloVideoSrc(item),
  poster: weIloiloVideoPoster(item),
  duration: item.duration,
  shape: item.orientation === 'landscape' ? 'wide' : 'tall',
});

const WE_ILOILO_VIDEO_TOPICS: ReadonlyArray<WeIloiloVideo['topic']> = ['校园', '活动', '抵达'];
const WE_ILOILO_VIDEO_TABS: PhVideoTab[] = WE_ILOILO_VIDEO_TOPICS
  .map(topic => ({
    label: `${topic}视频`,
    icon: 'videocam',
    items: WE_ILOILO_VIDEOS.filter(item => item.topic === topic).map(albumVideo),
  }))
  .filter(tab => tab.items.length);

export const WE_ILOILO_PAGE_PROFILE: PhSchoolProfile = {
  code: 'WE-ILOILO',
  name: 'WE',
  previewPrefix: 'we-iloilo',
  pricingSchoolName: WE_ILOILO_SCHOOL_NAMES[0],
  copy: WE_ILOILO_COPY,
  compactLayout: true,
  overviewFacts: WE_ILOILO_OVERVIEW_FACTS,
  videoTabs: WE_ILOILO_VIDEO_TABS,
  courseHighlights: {
    [WE_ILOILO_IELTS_ID]: {
      badge: '每读满8周含1次官方雅思考试',
      label: '考试安排',
      text: '学校旁边就有雅思官方机考考点；官方考试在学生报名的考点参加，日期按考点安排。',
    },
  },
  gallery: {
    categories: CIA_GALLERY_CATEGORIES,
    albumCategories: ['校园', '教室', '住宿', '餐厅', '设施'],
    images: WE_ILOILO_GALLERY_IMAGES,
    heroCategories: ['校园', '设施', '住宿'],
    albumDescriptions: WE_ILOILO_ALBUM_DESCRIPTIONS,
    uploadedPhotoTitle: 'WE 学校媒体',
    uploadedPhotoDescription: 'WE 学校实景内容',
    uploadedVideoTitle: 'WE 学校视频',
  },
  snapshotCards: WE_ILOILO_QUICK_INFO,
  basicInfo: WE_ILOILO_BASIC_INFO,
  suitableFor: WE_ILOILO_SUITABLE_FOR.map(title => ({ title, text: '' })),
  notSuitableFor: WE_ILOILO_NOT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  campusBuildings: WE_ILOILO_CAMPUS_BUILDINGS,
  // The compact layout shows the videos in the hero album (videoTabs).
  videoCards: [],
  campusLifeVideos: [],
  interviewVideos: [],
  courseGroups: [
    { icon: 'forum', title: '综合英语 ESL', text: 'A、B、C、D 四档，按每天一对一和小组课节数选', courseIds: ['esl-a', 'esl-b', 'esl-c', 'esl-d'] },
    { icon: 'workspace_premium', title: '考试与商务', text: '雅思、托业和商务英语', courseIds: [WE_ILOILO_IELTS_ID, 'toeic', 'business'] },
    { icon: 'family_restroom', title: '青少年与家长', text: '孩子和陪读家长', courseIds: ['junior', 'guardian'] },
  ],
  studyModes: [],
  courseDetailGuides: WE_ILOILO_COURSE_DETAIL_GUIDES,
  scheduleColumns: [
    { code: 'MON-THU', title: '周一至周四', rows: WE_ILOILO_SCHEDULE_WEEKDAY },
    { code: 'FRI', title: '周五', rows: WE_ILOILO_SCHEDULE_FRIDAY },
  ],
  initialCourseFees: initialPricing.courseFees,
  initialRoomFees: initialPricing.roomFees,
  initialRoomRateGroups: WE_ILOILO_INITIAL_ROOM_RATE_GROUPS,
  showRoomCodes: false,
  dormRules: [],
  roomProfiles: WE_ILOILO_ROOM_PROFILES,
  ieltsResults: [],
  studentReviews: [],
  reviewPath: '',
  holidayCalendars: WE_ILOILO_HOLIDAY_CALENDARS,
  offers: WE_ILOILO_OFFERS,
  ieltsComputerExamDates2027: [],
  studentCareServices: [],
  campusPracticalGuides: WE_ILOILO_PRACTICAL_GUIDES,
  studentTracks: [],
  sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandWe(reason.alt) })),
  sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
  ctaBadges: WE_ILOILO_FINAL_CTA_BADGES,
  ctaConsultants: CIA_CTA_CONSULTANTS,
  mobileAnchors: [
    { label: '相册', target: 'gallery', icon: 'photo_library' },
    { label: '概览', target: 'overview', icon: 'dashboard' },
    { label: '课程', target: 'courses', icon: 'menu_book' },
    { label: '住宿', target: 'rooms', icon: 'bed' },
    { label: '优惠', target: 'offers', icon: 'local_offer' },
    { label: '报价', target: 'quote', icon: 'calculate' },
    { label: 'FAQ', target: 'faq', icon: 'help' },
  ],
  faqs: () => WE_ILOILO_FAQS.map(item => ({ ...item })),
  shows2026Prices: () => false,
  defaultContent: createDefaultWeIloiloContentConfig,
  cloneContent: cloneWeIloiloContentConfig,
};

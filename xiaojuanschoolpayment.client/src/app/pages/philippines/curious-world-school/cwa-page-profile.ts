// CWA (Curious World Academy, Cebu) content for the shared Philippine school page (school-page/ph-school-page.component.*).
// Text and data come from cwa-page-content.ts; prices and rules from cwa-content-config.ts.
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
import { CWA_WORKCATION_COURSE_ID, cloneCwaContentConfig, createDefaultCwaContentConfig } from './cwa-content-config';
import {
  CWA_ALBUM_DESCRIPTIONS,
  CWA_BASIC_INFO,
  CWA_CAMPUS_BUILDINGS,
  CWA_COURSE_DETAIL_GUIDES,
  CWA_COURSE_GROUP_IDS,
  CWA_DORM_RULES,
  CWA_FAQS,
  CWA_FINAL_CTA_BADGES,
  CWA_GALLERY_IMAGES,
  CWA_HOLIDAY_CALENDARS,
  CWA_HOLIDAY_FOOTNOTE,
  CWA_NOT_SUITABLE_FOR,
  CWA_OFFERS,
  CWA_OVERVIEW_FACTS,
  CWA_PAGE_TEXT,
  CWA_PRACTICAL_GUIDES,
  CWA_QUICK_INFO,
  CWA_REFERENCE_NOTE,
  CWA_ROOM_PROFILES,
  CWA_SCHEDULE,
  CWA_SUITABLE_FOR,
  CWA_CAMPUS_TOUR,
  CWA_OFFICIAL_VIDEOS,
  CWA_VIDEOS,
  cwaVideoPoster,
  cwaVideoSrc,
  cwaOfficialVideoPoster,
  cwaOfficialVideoSrc,
  type CwaOfficialVideoCategory,
  type CwaVideo,
} from './cwa-page-content';

const defaults = createDefaultCwaContentConfig();
const AFTERNOON_START = CWA_SCHEDULE.findIndex(row => row.time.startsWith('13:00'));
const initialPricing = createCiaQuotePricing(defaults);
const brandCwa = (text: string) => text.replace(/CIA/g, 'CWA');

const CWA_COPY: PhPageCopy = {
  swipeHint: CIA_PAGE_COPY.swipeHint,
  referenceNote: CWA_REFERENCE_NOTE,
  hero: {
    breadcrumb: '菲律宾游学 / 宿务学校 / CWA',
    title: '宿务 CWA 语言学校',
    lead: CWA_PAGE_TEXT.heroLead,
    tags: [
      { icon: 'location_on', text: '宿务市区' },
      { icon: 'apartment', text: '日资学校' },
      { icon: 'record_voice_over', text: '每天4–7节一对一' },
      { icon: 'storefront', text: '步行到SM商场' },
    ],
  },
  overview: { title: '30 秒看懂 CWA' },
  advisorReview: {
    title: '顾问怎么看 CWA',
    text: CWA_PAGE_TEXT.advisorText,
    suitableTitle: '适合谁',
    notSuitableTitle: '报名前想清楚',
  },
  campus: {
    eyebrow: 'CAMPUS AT A GLANCE',
    title: 'CWA 校园介绍',
    intro: CWA_PAGE_TEXT.campusIntro,
  },
  gallery: {
    title: '按区域查看 CWA 环境',
    intro: CWA_PAGE_TEXT.galleryIntro,
    photoNote: CIA_PAGE_COPY.gallery.photoNote,
    roomComparisonTitle: '房型对比',
    roomDisclaimer: CWA_REFERENCE_NOTE,
  },
  courses: {
    title: 'CWA 课程怎么选？',
    intro: CWA_PAGE_TEXT.coursesIntro,
    priceUnit: '/4周',
    fitLabel: '适合人群',
    noteLabel: '课程说明',
    detailSummaryTitle: '查看课程细节与每日作息',
    detailSummaryHint: '课程强度、考试安排、Workcation、孩子与家长和上课规定',
    guideTitle: '报名前值得确认的课程细节',
  },
  schedule: {
    eyebrow: 'DAILY TIMETABLE',
    title: 'CWA 每日课程表参考（周一至周五）',
    intro: '学校的参考课表，每节课50分钟；按所选课程每天上4–8节，空出的时段是自由时间。实际课表以学校安排为准。',
    badge: '选修课和课后活动自愿参加',
  },
  planning: {
    summaryTitle: '2027年学校假期',
    summaryHint: '哪些平日停课',
  },
  calendar: {
    eyebrow: 'ACADEMIC CALENDAR',
    title: 'CWA 2027年假期',
    intro: '以下按学校2027年假期日历列出。',
    footnote: CWA_HOLIDAY_FOOTNOTE,
    peakEyebrow: 'PEAK SEASON',
    peakTitle: '暑期旺季',
    peakIntro: '2027/07/04–08/28的学习周每周加收60美元。',
    peakNote: '课程和住宿重叠的周只收一次，不参与折扣。',
  },
  videos: {
    eyebrow: 'ROOM VIDEOS',
    title: '用视频看看 CWA 宿舍',
    intro: '视频都来自CWA学校，每段只拍一种房型。',
    badge: 'CWA 学校视频',
  },
  rooms: {
    photoTitle: '房型实景',
    photoIntro: CWA_PAGE_TEXT.roomsPhotoIntro,
    rulesTitle: '短期费率、入住离校与宿舍规定',
    rulesHint: '1–3周住宿费比例、入住离校、额外住宿费、门禁与宿舍规定',
    dormRulesTitle: '门禁与宿舍规定',
  },
  quote: {
    ...CIA_PAGE_COPY.quote,
    compareShortcuts: [
      { focus: 'room', label: '比房型', hint: '如单人间、双人间和四人间' },
      { focus: 'course', label: '比同类课程', hint: '如标准、进阶和密集课程' },
      { focus: 'weeks', label: '比周数', hint: '如4周、8周、12周' },
    ],
  },
  fees: CIA_PAGE_COPY.fees,
  practicalGuide: {
    summaryTitle: '到校须知与学校服务',
    summaryHint: '第一天安排、用餐与开放时间、清洁洗衣、看病和其他收费',
    intro: '出发前和到校后最常问到的安排。',
  },
  sida: {
    ...CIA_PAGE_COPY.sida,
    title: brandCwa(CIA_PAGE_COPY.sida.title),
    photoAlt: brandCwa(CIA_PAGE_COPY.sida.photoAlt),
    photoCaption: brandCwa(CIA_PAGE_COPY.sida.photoCaption),
  },
  offers: {
    eyebrow: 'OFFERS',
    title: 'CWA 报名优惠',
    intro: '两项学校优惠可以叠加，报价器按入学日期和课程周数自动计算。',
    note: '学校可能提前结束淡季优惠，以报名时学校确认为准。',
  },
  faq: CIA_PAGE_COPY.faq,
  finalCta: {
    title: CWA_PAGE_TEXT.finalCtaTitle,
    text: CWA_PAGE_TEXT.finalCtaText,
    primaryLabel: '获取 CWA 完整报价单',
    secondaryLabel: '咨询当前空房',
  },
};

const CWA_INITIAL_ROOM_RATE_GROUPS: RoomRateGroup[] = [...new Set(defaults.rooms.map(room => room.group))].map(title => ({
  title,
  rooms: defaults.rooms
    .filter(room => room.enabled && room.group === title)
    .map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
}));

const videoCard = (item: CwaVideo): CiaVideoCard => ({
  code: 'CWA',
  label: item.label,
  title: item.title,
  text: item.description,
  poster: cwaVideoPoster(item),
  videoSrc: cwaVideoSrc(item),
  contentType: 'video/mp4',
  details: [...item.details, `时长 ${item.duration}`],
});
const albumVideo = (item: CwaVideo): PhVideoItem => ({
  title: item.title, text: item.description, src: cwaVideoSrc(item), poster: cwaVideoPoster(item), duration: item.duration, shape: 'wide',
});

const officialVideos = (category: CwaOfficialVideoCategory): PhVideoItem[] => CWA_OFFICIAL_VIDEOS
  .filter(video => video.category === category)
  .map(video => ({
    title: video.title, text: video.text, src: cwaOfficialVideoSrc(video), poster: cwaOfficialVideoPoster(video),
    duration: video.duration, shape: video.shape,
  }));

/** The campus tour and the school's other campus films, the room videos (each also opens its own room's album), then
 * the school's class, interview and activity videos. */
const CWA_ALL_VIDEO_TABS: PhVideoTab[] = [
  {
    label: '校园视频', icon: 'school',
    items: [{ ...CWA_CAMPUS_TOUR, text: CWA_CAMPUS_TOUR.description, shape: 'wide' }, ...officialVideos('campus')],
  },
  { label: '宿舍视频', icon: 'videocam', items: CWA_VIDEOS.map(albumVideo) },
  { label: '课程视频', icon: 'menu_book', items: officialVideos('class') },
  { label: '访谈视频', icon: 'record_voice_over', items: officialVideos('interview') },
  { label: '活动视频', icon: 'celebration', items: officialVideos('activity') },
];
const CWA_VIDEO_TABS = CWA_ALL_VIDEO_TABS.filter(tab => tab.items.length > 0);

export const CWA_PAGE_PROFILE: PhSchoolProfile = {
  code: 'CWA',
  name: 'CWA',
  previewPrefix: 'cwa',
  pricingSchoolName: '菲律宾宿务Curious World Academy',
  copy: CWA_COPY,
  compactLayout: true,
  overviewFacts: CWA_OVERVIEW_FACTS,
  videoTabs: CWA_VIDEO_TABS,
  // Each room video shows exactly that room type, so it opens its room's album.
  roomVideos: Object.fromEntries(CWA_VIDEOS.map(item => [item.roomId, albumVideo(item)])),
  gallery: {
    categories: CIA_GALLERY_CATEGORIES,
    albumCategories: ['校园', '教室', '住宿', '餐厅', '设施'],
    images: CWA_GALLERY_IMAGES,
    heroCategories: ['校园', '住宿', '设施'],
    albumDescriptions: CWA_ALBUM_DESCRIPTIONS,
    uploadedPhotoTitle: 'CWA 学校媒体',
    uploadedPhotoDescription: 'CWA 学校实景内容',
    uploadedVideoTitle: 'CWA 学校视频',
  },
  snapshotCards: CWA_QUICK_INFO,
  basicInfo: CWA_BASIC_INFO,
  suitableFor: CWA_SUITABLE_FOR.map(title => ({ title, text: '' })),
  notSuitableFor: CWA_NOT_SUITABLE_FOR.map(title => ({ title, text: '' })),
  campusBuildings: CWA_CAMPUS_BUILDINGS,
  videoCards: CWA_VIDEOS.map(videoCard),
  campusLifeVideos: [],
  interviewVideos: [],
  courseGroups: [
    { icon: 'forum', title: '一般英语 ESL', text: '日常英语听说读写；Workcation Light 只在淡季开课', courseIds: [...CWA_COURSE_GROUP_IDS.esl, CWA_WORKCATION_COURSE_ID] },
    { icon: 'fact_check', title: '考试英语 TEST', text: '雅思、托福、托业', courseIds: CWA_COURSE_GROUP_IDS.test },
    { icon: 'business_center', title: '商务英语 BUSINESS', text: '工作中的英语沟通', courseIds: CWA_COURSE_GROUP_IDS.business },
    { icon: 'flight_takeoff', title: '打工度假英语', text: '为海外打工度假做准备', courseIds: CWA_COURSE_GROUP_IDS.workingHoliday },
  ],
  studyModes: [],
  courseDetailGuides: CWA_COURSE_DETAIL_GUIDES,
  scheduleColumns: [
    { code: 'MORNING', title: '上午', rows: CWA_SCHEDULE.slice(0, AFTERNOON_START) },
    { code: 'AFTERNOON', title: '下午和晚上', rows: CWA_SCHEDULE.slice(AFTERNOON_START) },
  ],
  initialCourseFees: initialPricing.courseFees,
  initialRoomFees: initialPricing.roomFees,
  initialRoomRateGroups: CWA_INITIAL_ROOM_RATE_GROUPS,
  roomGroupNotes: {
    '校内宿舍': '含每天三餐（周一至周日）。陪读家长可只住宿，同样含三餐，请联系顾问报价。',
  },
  showRoomCodes: false,
  dormRules: CWA_DORM_RULES,
  roomProfiles: CWA_ROOM_PROFILES,
  ieltsResults: [],
  studentReviews: [],
  reviewPath: '',
  holidayCalendars: CWA_HOLIDAY_CALENDARS,
  offers: CWA_OFFERS,
  ieltsComputerExamDates2027: [],
  studentCareServices: [],
  campusPracticalGuides: CWA_PRACTICAL_GUIDES,
  studentTracks: [],
  sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandCwa(reason.alt) })),
  sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
  ctaBadges: CWA_FINAL_CTA_BADGES,
  ctaConsultants: CIA_CTA_CONSULTANTS,
  mobileAnchors: [
    { label: '视频', target: 'gallery', icon: 'smart_display' },
    { label: '概览', target: 'overview', icon: 'dashboard' },
    { label: '课程', target: 'courses', icon: 'menu_book' },
    { label: '住宿', target: 'rooms', icon: 'bed' },
    { label: '报价', target: 'quote', icon: 'calculate' },
    { label: 'FAQ', target: 'faq', icon: 'help' },
  ],
  faqs: () => CWA_FAQS.map(item => ({ ...item })),
  shows2026Prices: () => false,
  defaultContent: createDefaultCwaContentConfig,
  cloneContent: cloneCwaContentConfig,
};

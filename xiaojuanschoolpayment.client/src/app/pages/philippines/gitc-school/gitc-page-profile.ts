// GITC College content for the shared Philippine school page (school-page/ph-school-page.component.*), one profile per
// campus page. Text and data come from gitc-page-content.ts, photos and videos from gitc-media.ts, prices and rules
// from gitc-content-config.ts. Keep it pure data (no Angular, DOM or storage), like the modules it reads.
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
import {
  cloneGitcContentConfig,
  createDefaultGitcContentConfig,
  GITC_CURRENT_PRICES_UNTIL,
  gitcSchoolCode,
  type GitcCampus,
} from './gitc-content-config';
import {
  GITC_ALBUM_DESCRIPTIONS,
  GITC_GALLERY_IMAGES,
  GITC_HERO_CATEGORIES,
  GITC_ROOM_PROFILES,
  GITC_ROOM_VIDEOS,
  GITC_VIDEO_TOPICS,
  GITC_VIDEOS,
  gitcVideoPoster,
  gitcVideoSrc,
  type GitcVideo,
} from './gitc-media';
import {
  GITC_BASIC_INFO,
  GITC_CAMPUS_BUILDINGS,
  GITC_COURSE_DETAIL_GUIDES,
  GITC_FAQS,
  GITC_FINAL_CTA_BADGES,
  GITC_LICENSE,
  GITC_NOT_SUITABLE_FOR,
  GITC_OVERVIEW_FACTS,
  GITC_PAGE_TEXT,
  GITC_PRACTICAL_GUIDES,
  GITC_QUICK_INFO,
  GITC_REFERENCE_NOTE,
  GITC_SCHEDULE,
  GITC_SCHEDULE_AFTERNOON_START,
  GITC_SUITABLE_FOR,
} from './gitc-page-content';

/** Database name of the Iloilo campus (the regional seed); the Cebu campus has no database record yet. */
export const GITC_ILOILO_SCHOOL_NAME = '菲律宾怡朗GITC College International Language Center';
export const GITC_CEBU_SCHOOL_NAME = 'GITC College Cebu Campus';

const pad = (value: number): string => String(value).padStart(2, '0');
const localIsoDate = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Whether the course list and room cards still show the current price list (before the 2027 list takes over). */
export const gitcListsCurrentPrices = (today = new Date()): boolean => localIsoDate(today) < GITC_CURRENT_PRICES_UNTIL;

const brandGitc = (text: string): string => text.replace(/CIA/g, 'GITC');

const CAMPUS_LABEL: Readonly<Record<GitcCampus, string>> = { iloilo: '伊洛伊洛', cebu: '宿务' };

function gitcCopy(campus: GitcCampus): PhPageCopy {
  const text = GITC_PAGE_TEXT[campus];
  const city = CAMPUS_LABEL[campus];
  return {
    swipeHint: CIA_PAGE_COPY.swipeHint,
    referenceNote: GITC_REFERENCE_NOTE,
    hero: {
      breadcrumb: `菲律宾游学 / ${city}学校 / GITC`,
      title: campus === 'iloilo' ? '菲律宾伊洛伊洛 GITC College 语言学校' : '菲律宾宿务 GITC College 宿务校区',
      lead: text.heroLead,
      tags: campus === 'iloilo'
        ? [
          { icon: 'location_on', text: '伊洛伊洛市' },
          { icon: 'account_balance', text: '四年制学院' },
          { icon: 'fact_check', text: '雅思机考考点' },
          { icon: 'workspace_premium', text: '雅思／托业保分班' },
        ]
        : [
          { icon: 'location_on', text: '宿务麦克坦岛' },
          { icon: 'bed', text: '单人胶囊床位' },
          { icon: 'restaurant', text: '含一日三餐' },
          { icon: 'menu_book', text: 'ESL／托业／雅思' },
        ],
      quoteLabel: `获取 GITC ${city} 最新报价`,
    },
    overview: { title: `30 秒看懂 GITC ${city}校区` },
    advisorReview: {
      title: `顾问怎么看 GITC ${city}校区`,
      text: text.advisorText,
      suitableTitle: '适合谁',
      notSuitableTitle: '报名前想清楚',
    },
    license: GITC_LICENSE[campus],
    campus: {
      eyebrow: 'CAMPUS AT A GLANCE',
      title: `GITC ${city}校区介绍`,
      intro: text.campusIntro,
    },
    gallery: {
      title: `按区域查看 GITC ${city}校区`,
      intro: text.galleryIntro,
      photoNote: CIA_PAGE_COPY.gallery.photoNote,
      roomComparisonTitle: '房型对比',
      roomDisclaimer: GITC_REFERENCE_NOTE,
    },
    courses: {
      title: `GITC ${city}校区课程怎么选？`,
      intro: text.coursesIntro,
      priceUnit: '/4周',
      oldPriceLabel: '2027/02/14前入学',
      fitLabel: '适合人群',
      noteLabel: '课程说明',
      detailSummaryTitle: '查看课程细节与每日作息',
      detailSummaryHint: campus === 'iloilo'
        ? '保分班目标分数、规定、现金奖励和TESOL'
        : '保分班目标分数、规定和TESOL',
      guideTitle: '报名前值得确认的课程细节',
    },
    schedule: {
      eyebrow: 'DAILY TIMETABLE',
      title: `GITC ${city}校区每日作息（参考）`,
      intro: '每节课45分钟；实际课表按所选课程和分班安排，没有课的时段是自由时间。以学校实际安排为准。',
      badge: '周日至周四晚上有晚自习',
    },
    videos: {
      eyebrow: 'SCHOOL VIDEOS',
      title: `用视频了解 GITC ${city}校区`,
      intro: '校园、课堂和住宿的视频来自学校自己的资料。',
      badge: 'GITC 视频',
    },
    rooms: {
      photoTitle: campus === 'iloilo' ? '公寓实景' : '房型实景',
      photoIntro: text.roomsPhotoIntro,
      rulesTitle: '入住与退房',
      rulesHint: '入住离校时间和住宿说明',
    },
    quote: {
      ...CIA_PAGE_COPY.quote,
      compareShortcuts: campus === 'iloilo'
        ? [
          { focus: 'room', label: '比房型', hint: '如One Spatial单人间A、单人间B和双人间' },
          { focus: 'course', label: '比同类课程', hint: '如综合英语三档，或雅思、托业保分班' },
          { focus: 'weeks', label: '比周数', hint: '如12周、16周、20周' },
        ]
        : [
          { focus: 'room', label: '比房型', hint: '如校内胶囊和校外公寓' },
          { focus: 'course', label: '比同类课程', hint: '如综合英语三档' },
          { focus: 'weeks', label: '比周数', hint: '如4周、8周、12周' },
        ],
    },
    fees: CIA_PAGE_COPY.fees,
    practicalGuide: {
      summaryTitle: '到校须知与学校服务',
      summaryHint: campus === 'iloilo' ? '抵达与接机、公寓生活、作息规定、课外活动' : '抵达与接机、用餐与宿舍、作息规定、课外活动',
      intro: '出发前和到校后最常问到的安排。',
    },
    sida: {
      ...CIA_PAGE_COPY.sida,
      title: brandGitc(CIA_PAGE_COPY.sida.title),
      photoAlt: brandGitc(CIA_PAGE_COPY.sida.photoAlt),
      photoCaption: brandGitc(CIA_PAGE_COPY.sida.photoCaption),
    },
    faq: CIA_PAGE_COPY.faq,
    finalCta: {
      title: text.finalCtaTitle,
      text: text.finalCtaText,
      primaryLabel: `获取 GITC ${city} 完整报价单`,
      secondaryLabel: campus === 'iloilo' ? '咨询保分班名额' : '咨询当前空房',
    },
  };
}

const albumVideo = (campus: GitcCampus, item: GitcVideo): PhVideoItem => ({
  title: item.title,
  text: item.description,
  src: gitcVideoSrc(campus, item),
  poster: gitcVideoPoster(campus, item),
  duration: item.duration,
  shape: item.orientation === 'landscape' ? 'wide' : 'tall',
});

function videoTabs(campus: GitcCampus): PhVideoTab[] {
  return GITC_VIDEO_TOPICS[campus]
    .map(topic => ({
      label: `${topic}视频`,
      icon: 'videocam',
      items: GITC_VIDEOS[campus].filter(item => item.topic === topic).map(item => albumVideo(campus, item)),
    }))
    .filter(tab => tab.items.length > 0);
}

function roomRateGroups(campus: GitcCampus): RoomRateGroup[] {
  const rooms = createDefaultGitcContentConfig(campus).rooms;
  return [...new Set(rooms.map(room => room.group))].map(title => ({
    title,
    rooms: rooms
      .filter(room => room.enabled && room.group === title)
      .map(room => ({ id: room.id, label: room.label, code: room.code, location: room.location })),
  }));
}

/** The profile of one GITC campus page. */
export function gitcPageProfile(campus: GitcCampus): PhSchoolProfile {
  const defaults = createDefaultGitcContentConfig(campus);
  const initialPricing = createCiaQuotePricing(defaults);
  const city = CAMPUS_LABEL[campus];
  return {
    code: gitcSchoolCode(campus),
    name: `GITC ${city}`,
    previewPrefix: `gitc-${campus}`,
    pricingSchoolName: campus === 'iloilo' ? GITC_ILOILO_SCHOOL_NAME : GITC_CEBU_SCHOOL_NAME,
    copy: gitcCopy(campus),
    compactLayout: true,
    overviewFacts: GITC_OVERVIEW_FACTS[campus],
    videoTabs: videoTabs(campus),
    roomVideos: Object.fromEntries(Object.entries(GITC_ROOM_VIDEOS[campus]).map(([id, video]) => [id, albumVideo(campus, video)])),
    courseHighlights: campus === 'iloilo'
      ? {
        'ielts-guarantee': { badge: '达标有现金奖励', icon: 'paid', label: '现金奖励', text: '2027/02/15起开课的保分班，达到目标分数可领现金奖励，条件见下方课程细节。' },
        'toeic-guarantee': { badge: '达标有现金奖励', icon: 'paid', label: '现金奖励', text: '2027/02/15起开课的保分班，达到目标分数可领现金奖励，条件见下方课程细节。' },
      }
      : {},
    gallery: {
      categories: CIA_GALLERY_CATEGORIES,
      albumCategories: ['校园', '教室', '住宿', '餐厅', '设施'].filter(category =>
        GITC_GALLERY_IMAGES[campus].some(image => image.category === category)) as PhSchoolProfile['gallery']['albumCategories'],
      images: GITC_GALLERY_IMAGES[campus],
      heroCategories: GITC_HERO_CATEGORIES[campus],
      albumDescriptions: GITC_ALBUM_DESCRIPTIONS[campus],
      uploadedPhotoTitle: `GITC ${city}校区媒体`,
      uploadedPhotoDescription: `GITC ${city}校区实景内容`,
      uploadedVideoTitle: `GITC ${city}校区视频`,
    },
    snapshotCards: GITC_QUICK_INFO[campus],
    basicInfo: GITC_BASIC_INFO[campus],
    suitableFor: GITC_SUITABLE_FOR[campus].map(title => ({ title, text: '' })),
    notSuitableFor: GITC_NOT_SUITABLE_FOR[campus].map(title => ({ title, text: '' })),
    campusBuildings: GITC_CAMPUS_BUILDINGS[campus],
    // The compact layout shows the videos in the hero album (videoTabs).
    videoCards: [],
    campusLifeVideos: [],
    interviewVideos: [],
    courseGroups: [
      { icon: 'forum', title: '综合英语 ESL', text: '基础、常规和全一对一口语强化', courseIds: ['esl-basic', 'esl-regular', 'power-speaking'] },
      {
        icon: 'workspace_premium', title: '托业与雅思', text: campus === 'iloilo' ? '基础课和保分班；校内是雅思机考考点' : '基础课和保分班',
        courseIds: ['pre-exam', 'ielts-guarantee', 'toeic-guarantee'],
      },
    ],
    studyModes: [],
    courseDetailGuides: GITC_COURSE_DETAIL_GUIDES[campus],
    scheduleColumns: [
      { code: 'MORNING', title: '上午', rows: GITC_SCHEDULE.slice(0, GITC_SCHEDULE_AFTERNOON_START) },
      { code: 'AFTERNOON', title: '下午和晚上', rows: GITC_SCHEDULE.slice(GITC_SCHEDULE_AFTERNOON_START) },
    ],
    initialCourseFees: initialPricing.courseFees,
    initialRoomFees: initialPricing.roomFees,
    initialRoomRateGroups: roomRateGroups(campus),
    showRoomCodes: false,
    dormRules: [],
    roomProfiles: GITC_ROOM_PROFILES[campus],
    ieltsResults: [],
    studentReviews: [],
    reviewPath: '',
    holidayCalendars: [],
    ieltsComputerExamDates2027: [],
    studentCareServices: [],
    campusPracticalGuides: GITC_PRACTICAL_GUIDES[campus],
    studentTracks: [],
    sidaReasons: CIA_SIDA_REASONS.map(reason => ({ ...reason, alt: brandGitc(reason.alt) })),
    sidaTrustBadges: CIA_SIDA_TRUST_BADGES,
    ctaBadges: GITC_FINAL_CTA_BADGES[campus],
    ctaConsultants: CIA_CTA_CONSULTANTS,
    mobileAnchors: [
      { label: '视频', target: 'gallery', icon: 'smart_display' },
      { label: '概览', target: 'overview', icon: 'dashboard' },
      { label: '课程', target: 'courses', icon: 'menu_book' },
      { label: '住宿', target: 'rooms', icon: 'bed' },
      { label: '报价', target: 'quote', icon: 'calculate' },
      { label: 'FAQ', target: 'faq', icon: 'help' },
    ],
    faqs: () => GITC_FAQS[campus].map(item => ({ ...item })),
    shows2026Prices: () => gitcListsCurrentPrices(),
    defaultContent: () => createDefaultGitcContentConfig(campus),
    cloneContent: value => cloneGitcContentConfig(value, campus),
  };
}

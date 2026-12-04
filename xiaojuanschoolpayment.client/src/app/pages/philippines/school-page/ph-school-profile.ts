/**
 * What one Philippine school fills into the shared school page (ph-school-page.component.*).
 * The layout and design belong to the template; a school only supplies text, data and its quote.
 * A section whose data is missing (an empty list or an absent copy block) is left out of the page.
 * Keep this file free of Angular, DOM and storage access, like the content modules it describes.
 */
import type { CiaContentConfig } from '../cia-school/cia-content-config';
import type {
  BasicInfoRow,
  CampusBuildingCard,
  CampusPracticalGuide,
  CIA_PAGE_COPY,
  CiaShortVideo,
  CiaVideoCard,
  CourseDetailGuide,
  CourseFee,
  CtaConsultant,
  DailyScheduleRow,
  FaqItem,
  FitItem,
  GalleryCategory,
  GalleryImage,
  HolidayCalendar,
  RoomComparisonProfile,
  RoomFee,
  RoomRateGroup,
  SidaCiaReason,
  SidaCiaTrustBadge,
  SideNavItem,
  StudentCareService,
} from '../cia-school/cia-page-content';
import type { CiaStudentReview } from '../cia-school/cia-student-reviews.data';
import type { PhCompareStudent } from './ph-plan-compare';

type CiaCopy = typeof CIA_PAGE_COPY;
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

/** Page text. Optional blocks hide their section when a school leaves them out. */
export interface PhPageCopy {
  swipeHint: string;
  /** A school-only line closing each content section, e.g. EV: 仅供参考，实际以学校为准. CIA leaves it out (styles: ph-school-page-options.css). */
  referenceNote?: string;
  /** quoteLabel: a shorter hero quote button for a long name (CELLA Premium); default 获取 <name> 最新报价. */
  hero: CiaCopy['hero'] & { quoteLabel?: string };
  overview: CiaCopy['overview'];
  advisorReview: CiaCopy['advisorReview'];
  license?: CiaCopy['license'];
  /** A school's certificate naming 思达启航 its official representative, shown under the advisor review. CIA leaves it out (styles: ph-school-page-options.css). */
  authorization?: { title: string; text: string; image: string; alt: string };
  campus?: Optional<CiaCopy['campus'], 'studentCapacity' | 'teacherCount' | 'ruleTitle' | 'ruleText'>;
  gallery: CiaCopy['gallery'];
  courses: Optional<
    CiaCopy['courses'],
    'oldPriceLabel' | 'guideEyebrow' | 'guideTitle' | 'guideIntro' | 'ruleNoteTitle' | 'ruleNoteText'
  > & {
    /** Fact cards above the course notes; CIA dropped them (2026-11-20). */
    facts?: ReadonlyArray<{ icon: string; title: string; text: string }>;
    /** Caption of a course note's level table (guide.levels). */
    levelTableCaption?: string;
  };
  /** A school-only block between the course list and the course details (EV: 斯巴达 / 半斯巴达). */
  studyModes?: { title: string; intro: string; note?: string };
  schedule?: Optional<Pick<CiaCopy['schedule'], 'eyebrow' | 'title' | 'intro' | 'badge' | 'note'>, 'note'>;
  planning?: CiaCopy['planning'];
  calendar?: Optional<CiaCopy['calendar'], 'badge' | 'provisionalLabel' | 'footnote'>;
  ielts?: CiaCopy['ielts'];
  videos: Optional<CiaCopy['videos'], 'lifeTitle' | 'interviewTitle'>;
  rooms: Optional<CiaCopy['rooms'], 'videoLink' | 'dormRulesTitle' | 'dormRulesNote' | 'tableHint'> & {
    /**
     * A school whose course price already holds a base room (ELSA: course + five-person room + meals): room cards then
     * show each room's extra charge as “+50 美元”, and a room without one shows this label instead of a price.
     */
    supplementBaseLabel?: string;
  };
  /** The step and summary labels are read only by the compact layout's quote (CIA). */
  quote: Optional<CiaCopy['quote'], 'conditionsStepTitle' | 'conditionsStepHint' | 'summaryTitle' | 'localFeeLinkLabel'> & {
    /** The quote summary's 课程费 and 住宿费 labels, for a school that prices them differently (ELSA). */
    courseFeeLabel?: string;
    roomFeeLabel?: string;
  };
  fees: CiaCopy['fees'];
  refund?: CiaCopy['refund'];
  studentCare?: CiaCopy['studentCare'];
  practicalGuide?: CiaCopy['practicalGuide'];
  studentTracks?: CiaCopy['studentTracks'];
  reviews?: Optional<CiaCopy['reviews'], 'scoresTitle' | 'scoresIntro' | 'scoresNote' | 'linkLabel'> & {
    /** Line under the short text reviews (textReviews); HANA. */
    textNote?: string;
  };
  /** School-only: heading of the offers section above the quote (profile.offers; CPILS). */
  offers?: { eyebrow: string; title: string; intro: string; note?: string };
  /** School-only: heading of the group camps section after the quote (profile.camps; BTES). */
  camps?: { eyebrow: string; title: string; intro: string; note?: string };
  sida: CiaCopy['sida'];
  faq: CiaCopy['faq'];
  finalCta: CiaCopy['finalCta'];
}

/**
 * One card of the optional offers section above the quote (CPILS). It hides itself from `until`, or when
 * none of its `promotionIds` is enabled in the applied content document, so an ended offer leaves the page.
 */
export interface PhOfferCard {
  icon: string;
  title: string;
  /** The headline amount, e.g. 立减75美元. */
  amount: string;
  /** Who qualifies and when, one short line. */
  text: string;
  /** An optional second line, e.g. the week tiers. */
  detail?: string;
  /** Local date (YYYY-MM-DD) from which the card is hidden. */
  until?: string;
  promotionIds?: readonly string[];
}

/**
 * One group camp of the optional camps section after the quote (BTES's winter and summer camps, user decision
 * 2026-11-30): fixed dates and an all-in price the quote does not calculate. It hides itself from `until`.
 */
export interface PhCampCard {
  title: string;
  /** A short tag beside the title, e.g. 10–17岁. */
  badge?: string;
  dates: string;
  price: string;
  /** Classes, inclusions, exclusions …, one short line each. */
  facts: ReadonlyArray<{ label: string; value: string }>;
  image?: string;
  imageAlt?: string;
  /** Local date (YYYY-MM-DD) from which the card is hidden. */
  until?: string;
}

/** 思达启航's authorized-agency certificate for one school (profile.agencyCertificate). */
export interface PhAgencyCertificate {
  eyebrow: string;
  title: string;
  text: string;
  /** The certificate image with the school's QR code and website covered. */
  image: string;
  imageAlt: string;
  facts: ReadonlyArray<{ label: string; value: string }>;
  note?: string;
  /** Local date (YYYY-MM-DD) from which the block is hidden (the day after the certificate expires). */
  until?: string;
}

/** What a school without published regular prices shows instead of amounts and the quote (profile.pricesPending). */
export interface PhPricesPending {
  /** Shown in place of a course line's price, e.g. 价格待学校确认. */
  courseLabel: string;
  /** Shown in place of a room card's price. */
  roomLabel: string;
  eyebrow: string;
  title: string;
  intro: string;
  /** One card each: what the adviser confirms, what is already known (camp fees …). */
  cards: ReadonlyArray<{ icon: string; title: string; text: string }>;
  /** Label of the phone bottom bar's quote link, e.g. 咨询价格. */
  mobileLabel: string;
}

/** One column of the daily timetable, e.g. 周一至周四 / 周五, or 半斯巴达 / 斯巴达. */
export interface PhScheduleColumn {
  code: string;
  title: string;
  rows: readonly DailyScheduleRow[];
}

/** A study-management mode (斯巴达 / 半斯巴达) with its fixed study times and going-out hours. */
export interface PhStudyMode {
  code: string;
  name: string;
  title: string;
  contrastTitle: string;
  timeBlocks: ReadonlyArray<{ label: string; time: string; text: string; icon: string; type: 'required' | 'flexible' }>;
  curfew: ReadonlyArray<{ day: string; time: string }>;
}

/**
 * Room photos and facts; schools without measured sizes or booking codes leave those out.
 * A price card opens the profile whose bookingCode lists the card's code (CIA's P-1 …), or, for a school
 * without booking codes, the profile whose rateIds list the card's room id (EV).
 */
export type PhRoomProfile = Optional<
  RoomComparisonProfile,
  'englishName' | 'bookingCode' | 'size' | 'view' | 'bed' | 'service' | 'highlights'
> & { rateIds?: readonly string[] };

export type PhAlbumCategory = Exclude<GalleryCategory, '全部'>;

/** A short written review; `who` describes the reviewer without a name (e.g. 带孩子来读的家长). */
export interface PhTextReview {
  who: string;
  text: string;
}

/** One video of the compact layout's hero album; 'tall' is a vertical phone clip. */
export interface PhVideoItem {
  title: string;
  text: string;
  src: string;
  poster?: string;
  duration?: string;
  shape: 'wide' | 'tall' | 'square';
}

/** A video group (one chip) of the hero album, e.g. 宿舍视频 or 课程视频. */
export interface PhVideoTab {
  label: string;
  icon: string;
  items: readonly PhVideoItem[];
}

export interface PhSchoolProfile {
  /**
   * The shorter layout first made for CIA (user request 2026-11-20): one album in the hero holding every
   * video and photo instead of separate gallery and video sections, one merged overview, course notes inside
   * each course, room photos under the room price list and a one-table 2027 calendar. It is the fixed layout
   * for every Philippine school (user decision 2026-11-21; CIA, EV, CPI and CPILS so far). Its styles are
   * ph-school-page-compact.css and ph-school-page-compact-tools.css, which each such school lists.
   */
  compactLayout?: boolean;
  /**
   * Compact layout: end the overview (key facts, building list and advisor review) with `copy.referenceNote`
   * too (PINES, user request 2026-11-24: every detail is for reference only). Off by default, so CIA is unchanged.
   */
  overviewReferenceNote?: boolean;
  /** Compact layout: the overview's key facts (location, size, management, courses …). */
  overviewFacts?: ReadonlyArray<{ icon: string; label: string; value: string }>;
  /** Compact layout: video groups, shown first in the hero album (the first video opens it). */
  videoTabs?: readonly PhVideoTab[];
  /**
   * Compact layout: a tag beside a course name, e.g. 读满12周送1次官方考试, and a line in its details when it has
   * `text`. The tag shows a gift icon unless it names another one (CIA's College Immersion uses flight_takeoff).
   */
  courseHighlights?: Readonly<Record<string, { badge: string; icon?: string; label?: string; text?: string }>>;
  /**
   * Compact layout: the first item of a room's photo album, keyed by room profile id. Only a video of exactly that room
   * type (user rule 2026-11-21); a video showing several room types stays in the hero album only.
   */
  roomVideos?: Readonly<Record<string, PhVideoItem>>;
  /**
   * Compact layout: vertical videos in the hero album and room albums are shown whole (never cropped), centred over a
   * blurred copy of their own poster; on phones the hero frame for them is 4:3 like the photos. User decision
   * 2026-11-24 (tried on IU, then approved for every school): on by default for every school except CIA, whose locked
   * page keeps cropping them (`TALL_VIDEO_CROPPED_SCHOOLS`). false crops vertical clips to fill the frame (whole in
   * fullscreen).
   */
  tallVideoBackdrop?: boolean;
  /**
   * School-only: peak seasons without a surcharge (HANA), marked on the calendar with `title` (e.g. 旺季不加价)
   * instead of the surcharge line. CIA leaves it out and charges its surcharge from the content document.
   */
  peakSeasonsWithoutSurcharge?: { title: string; ranges: ReadonlyArray<{ start: string; end: string; label: string }> };
  /**
   * School-only (PINES, CBOA): the school's fixed intake dates (ISO, from its own portal or notices), listed by month
   * in the compact calendar section from today on, with `note` on starting between them. CIA leaves it out.
   */
  intakeDates?: { title: string; dates: readonly string[]; note: string };
  /**
   * School-only: lines shown instead of the 1/2/3-week price ratios in the room rules' short-stay block, for a school
   * whose short stays are priced by the week plus a separate charge (GLC: 每周60美元短期附加费). CIA leaves it out.
   */
  shortStayRows?: ReadonlyArray<{ label: string; text: string }>;
  /**
   * School-only: short written reviews without the reviewers' names, shown as cards in the reviews section
   * (HANA; styles in ph-school-page-options.css). CIA uses studentReviews instead.
   */
  textReviews?: readonly PhTextReview[];
  /** schoolCode of the content document, e.g. 'CIA'. */
  code: string;
  /** Short school name in headings, labels and the comparison image, e.g. 'CIA'. */
  name: string;
  /** Editor preview messages are '<prefix>-content-ready', '-preview', '-select' and '-located'. */
  previewPrefix: string;
  /** Database school name for prices, photos and the published content revision. */
  pricingSchoolName: string;
  /**
   * The school's id in the cross-school comparison (pages/school-compare/compare-schools.ts). When set,
   * the quote area links to /price-compare with the current plan; CIA leaves it out while locked.
   */
  schoolCompareId?: string;
  copy: PhPageCopy;
  gallery: {
    categories: GalleryCategory[];
    albumCategories: PhAlbumCategory[];
    images: GalleryImage[];
    heroCategories: readonly PhAlbumCategory[];
    albumDescriptions: Record<PhAlbumCategory, string>;
    uploadedPhotoTitle: string;
    uploadedPhotoDescription: string;
    uploadedVideoTitle: string;
  };
  snapshotCards: ReadonlyArray<{ icon: string; title: string; text: string }>;
  basicInfo: readonly BasicInfoRow[];
  suitableFor: readonly FitItem[];
  notSuitableFor: readonly FitItem[];
  campusBuildings: readonly CampusBuildingCard[];
  videoCards: readonly CiaVideoCard[];
  campusLifeVideos: readonly CiaShortVideo[];
  interviewVideos: readonly CiaShortVideo[];
  courseGroups: ReadonlyArray<{ icon: string; title: string; text: string; courseIds: readonly string[] }>;
  /**
   * School-only: list the courses in one colour-coded zone per study mode (EV: 半斯巴达 / 斯巴达), each
   * holding the course groups in order; courses match by id prefix and drop a trailing “（mode title）”.
   * Styles are in ph-school-page-options.css. CIA leaves it out.
   */
  courseModes?: ReadonlyArray<{ title: string; hint: string; idPrefix: string; strict?: boolean }>;
  studyModes: readonly PhStudyMode[];
  courseDetailGuides: readonly CourseDetailGuide[];
  scheduleColumns: readonly PhScheduleColumn[];
  /** Prices shown before the database and the published revision load. */
  initialCourseFees: CourseFee[];
  initialRoomFees: RoomFee[];
  initialRoomRateGroups: RoomRateGroup[];
  /** Optional short note under a room price group's cards, keyed by group title; a line break (\n) starts a new line (CPI: when Premium is open). */
  roomGroupNotes?: Readonly<Record<string, string>>;
  /** Show room codes (CIA's P-1, D-4 …) in the room price list. */
  showRoomCodes: boolean;
  dormRules: ReadonlyArray<{ title: string; text: string }>;
  roomProfiles: readonly PhRoomProfile[];
  /**
   * Score reports. CIA's are official IELTS results (入学 X → 官方雅思 Y). A school with its own internal test reports
   * sets `summary` (the caption line instead of 入学 → 官方雅思) and `kind` (what the image is, for its alt text).
   */
  ieltsResults: ReadonlyArray<{ image: string; title: string; entrance: string; overall: string; detail: string; summary?: string; kind?: string }>;
  studentReviews: readonly CiaStudentReview[];
  /** Route of the full student stories; each review's slug is appended. */
  reviewPath: string;
  /** School-only: current offers shown above the quote with copy.offers (CPILS; styles in ph-school-page-options.css). CIA leaves it out. */
  offers?: readonly PhOfferCard[];
  /** School-only: group camps shown after the quote with copy.camps (BTES; styles in ph-school-page-options.css). CIA leaves it out. */
  camps?: readonly PhCampCard[];
  /**
   * School-only: the school has not published its regular prices yet (first built for WALES New Clark on 2026-12-02,
   * which got its price list the same day).
   * Course lines and room cards show the pending labels instead of amounts, and a notice with these cards replaces
   * the quote and the local-fee table (it keeps the #quote anchor). Every other school leaves it out and is unchanged.
   */
  pricesPending?: PhPricesPending;
  /**
   * Optional: 思达启航's authorized-agency certificate from this school (user decision 2026-12-02: a block every school
   * may use; WALES first). Shown before the why-Sida section; it hides itself from `until`. The school's QR code and
   * website on the certificate are covered (rule 2). Every school without one leaves it out and renders unchanged.
   */
  agencyCertificate?: PhAgencyCertificate;
  holidayCalendars: readonly HolidayCalendar[];
  ieltsComputerExamDates2027: ReadonlyArray<{ month: number; days: number[] }>;
  studentCareServices: readonly StudentCareService[];
  campusPracticalGuides: readonly CampusPracticalGuide[];
  studentTracks: ReadonlyArray<{ icon: string; title: string; text: string }>;
  sidaReasons: readonly SidaCiaReason[];
  sidaTrustBadges: readonly SidaCiaTrustBadge[];
  ctaBadges: readonly string[];
  ctaConsultants: readonly CtaConsultant[];
  mobileAnchors: readonly SideNavItem[];
  faqs(): FaqItem[];
  /** Whether the course list still shows a 2026 price beside the 2027 one. */
  shows2026Prices(): boolean;
  defaultContent(): CiaContentConfig;
  /** Fills a saved or previewed document up to the current schema; returns a copy. */
  cloneContent(value: CiaContentConfig): CiaContentConfig;
}

/**
 * A school-only choice under 学生情况 that changes the price (CELLA: the 6+2／9+3 offer and the minor management fee).
 * The array and its items must stay the same objects between checks; a choice may hide itself and show a note.
 */
export interface PhExtraChoice {
  readonly label: string;
  readonly options: ReadonlyArray<{ value: unknown; label: string }>;
  readonly visible: boolean;
  readonly note: string;
  /** false: left out of 方案对比, whose plans compare standard prices (CELLA's 6+2 offer fixes the weeks). */
  readonly inComparison?: boolean;
  value: unknown;
}

/** The quote student the page template binds: conditions, course-length warning and plan. */
export interface PhPageStudent extends PhCompareStudent {
  readonly courseLengthError?: string;
  readonly visaOptions: ReadonlyArray<{ value: string; label: string }>;
  visaType: string;
  readonly visaLabel: string;
  selectedAgeGroup: 'adult' | 'minor';
  /** Hides the 抵达时年龄段 select and its minor note (CIEC asks for a role and the child's age in extraChoices). */
  readonly hideAgeGroup?: boolean;
  /** Only schools whose prices or offers depend on it ask for the registration date. */
  selectedRegistrationDate?: string;
  /** Shown under the conditions when the student is under 18. */
  readonly minorNote: string;
  /** School-only choices after the standard conditions; CIA, EV and CPI have none. */
  readonly extraChoices?: readonly PhExtraChoice[];
  /** Called after a course or room is picked in the quote form (CELLA: a family package brings its own family room). */
  planOptionChanged?(): void;
}

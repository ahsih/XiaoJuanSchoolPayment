// Text and data of the PJ Academy Alabang page (Metro Manila campus), from the school's own files (school Drive,
// downloaded 2026-12-04): the "2027 Alabang English Camp & Study Abroad" brochure, the 2027 Study Abroad brochure,
// the 2027 holiday calendar and the "Alabang(Manila) Facilities" photo folder. Sources and open questions:
// docs/pj-academy-source-2026-12-04.md (Alabang section). The shared Philippine school template reads it through
// pj-alabang-page-profile.ts. Keep it pure data (no Angular, DOM or storage), so the WeChat mini program can reuse it.
// Never add the school's phone, address, website, social accounts or map link, and no camp photos showing children.
import type {
  BasicInfoRow,
  CampusBuildingCard,
  CampusPracticalGuide,
  CourseDetailGuide,
  DailyScheduleRow,
  FaqItem,
  GalleryImage,
} from '../cia-school/cia-page-content';
import type { PhCampCard, PhPricesPending, PhRoomProfile } from '../school-page/ph-school-profile';
import { SCHOOL_REFERENCE_NOTE } from '../school-page/school-reference-note';
import { PJA_HOMESTAY_ROOM_ID, PJA_HOTEL_ROOM_ID } from './pj-alabang-content-config';

/** Closes every content section once; the same line as on every Philippine school page. */
export const PJA_REFERENCE_NOTE = SCHOOL_REFERENCE_NOTE;

export const PJA_PAGE_TEXT = {
  heroLead: '马尼拉南部Alabang的PJ校区，以孩子的英语营为主：独自参加的青少年营住学校在Alabang Hills Village里的寄宿，家长陪同的亲子营住附近的Azumi精品酒店，每天4小时一对一为主；也有长期留学。',
  advisorText: 'PJ Academy从2014年开始在马尼拉办英语营。Alabang校区在马尼拉大都会南部的住宅区，学校资料：离马尼拉机场车程约30分钟。这里以孩子的营队为主：孩子独自参加的青少年营住PJ在Alabang Hills Village里的寄宿，由家长陪同的亲子营住附近的Azumi精品酒店。营队每天4小时一对一加2小时小组课，晚上有晚自习，周末有学校安排的外出活动。学校2027年的马尼拉营费还没有美元价格，报名前由顾问向学校确认；想读成人课程或住海边的，可以看PJ宿务校区。',
  campusIntro: '校区、Azumi酒店和Alabang Hills Village都在Alabang。学校资料：校区离酒店和学生住处走路约1分钟，离购物中心走路约5分钟；Alabang的封闭式住宅区有24小时保安。',
  galleryIntro: '按区域查看校区前台、寄宿、酒店、用餐和村内设施；相册内用左右箭头或缩略图切换，点击主图可放大。',
  coursesIntro: '营队课程按孩子的情况分组，每门课下面是每天的课量；营费是整包价，2027年价格待学校确认。',
  roomsPhotoIntro: '点选住宿查看实景；住宿含在营费里，房间由学校和酒店分配。',
  finalCtaTitle: '想确认 PJ Alabang 的营期和营费？',
  finalCtaText: '告诉顾问孩子的年龄、想参加的营期或周数，以及是否有家长同行，我们向学校确认空位和营费。',
} as const;

export const PJA_QUICK_INFO = [
  { icon: 'location_on', title: '马尼拉南部Alabang', text: '学校资料：离马尼拉机场车程约30分钟' },
  { icon: 'record_voice_over', title: '一对一为主', text: '营队每天4小时一对一 + 2小时小组课' },
  { icon: 'child_care', title: '青少年营', text: '小学一年级及以上，孩子独自参加' },
  { icon: 'family_restroom', title: '亲子营', text: '1位家长带1–3个孩子，2–12周' },
  { icon: 'school', title: '长期留学', text: '住PJ寄宿，在当地学校上学' },
  { icon: 'payments', title: '营费待学校确认', text: '2027年价格由顾问向学校确认' },
];

/** Key facts under the hero title (compact layout); what each area has is in PJA_CAMPUS_BUILDINGS. */
export const PJA_OVERVIEW_FACTS: ReadonlyArray<{ icon: string; label: string; value: string }> = [
  { icon: 'location_on', label: '位置', value: '菲律宾马尼拉大都会南部Alabang，学校资料：离马尼拉机场车程约30分钟' },
  { icon: 'menu_book', label: '项目', value: '青少年营、亲子营（家长陪同）、KET/PET和雅思备考、家长英语课、长期留学' },
  { icon: 'event', label: '营期', value: '2027年寒假青少年营4、6、8周；亲子营可选2、3、4、6、8、12周' },
  { icon: 'bed', label: '住宿', value: '青少年营和长期留学住Alabang Hills寄宿；亲子营住Azumi精品酒店' },
  { icon: 'restaurant', label: '用餐', value: '学校安排韩式家常餐和水果；亲子营不含酒店早餐' },
  { icon: 'forum', label: '家长', value: '学校每天发上课和生活照片，孩子每天可以和家里通话' },
];

export const PJA_BASIC_INFO: BasicInfoRow[] = [
  { label: '学校', value: 'PJ Academy Alabang校区（马尼拉）' },
  { label: '位置', value: '菲律宾马尼拉大都会南部Alabang' },
  { label: '办学', value: '2014年起在马尼拉办英语营' },
  { label: '项目', value: '青少年营、亲子营、长期留学' },
  { label: '住宿', value: 'Alabang Hills寄宿、Azumi精品酒店（校外）' },
  { label: '其他校区', value: 'PJ在宿务Mactan Newtown另有校区，有成人课程' },
];

export const PJA_SUITABLE_FOR = [
  '寒假想参加4–8周英语营的小学生和中学生',
  '一位家长带1–3个孩子一起来学英语的家庭',
  '想在住宅区安静学习、一对一为主的孩子',
  '想在菲律宾长期上学的孩子',
];

export const PJA_NOT_SUITABLE_FOR = [
  '想读成人英语课程的学员（学校资料里的成人课程在宿务校区）',
  '想住海边的家庭（Alabang是住宅区）',
  '想随时开营的孩子（青少年营按学校的营期开营）',
];

export const PJA_CAMPUS_BUILDINGS: CampusBuildingCard[] = [
  { code: 'STUDY', title: '校区', icon: 'school', facilities: ['一对一教室（学校资料：约20间）', '小组教室和讲堂', '前台和咨询室'] },
  { code: 'STAY', title: '住宿', icon: 'bed', facilities: ['Alabang Hills寄宿（带泳池）', 'Azumi精品酒店（亲子营）'] },
  { code: 'VILLAGE', title: '村内设施', icon: 'sports_basketball', facilities: ['室内篮球场、网球场、台球和健身房', '运动场、足球场和泳池'] },
  { code: 'AROUND', title: '周边', icon: 'storefront', facilities: ['购物中心和银行在附近', '学校资料：离马尼拉机场车程约30分钟'] },
];

const asset = (path: string) => `assets/pj-academy-alabang/${path}.jpg`;

/**
 * Photos come only from PJ's own "Alabang(Manila) Facilities" folder and the 2027 Alabang brochure (the reception on its
 * cover), and match the labelled place. The brochure's homestay photos are marked as 2019 archive pictures, so the
 * page uses the folder's 2025 photos of the current homestay. No camp photos showing children.
 */
export const PJA_GALLERY_IMAGES: GalleryImage[] = [
  { category: '校园', title: '前台', description: 'PJ Alabang校区的前台。', src: asset('campus/reception') },
  { category: '住宿', title: '寄宿外观', description: 'PJ在Alabang Hills Village里的寄宿。', src: asset('homestay/exterior') },
  { category: '住宿', title: '寄宿正门', description: '寄宿的房子。', src: asset('homestay/front') },
  { category: '住宿', title: '寄宿泳池', description: '寄宿院子里的泳池。', src: asset('homestay/pool') },
  { category: '住宿', title: '寄宿客厅', description: '寄宿的客厅。', src: asset('homestay/living') },
  { category: '住宿', title: '寄宿客厅', description: '客厅和书架。', src: asset('homestay/living-02') },
  { category: '住宿', title: '寄宿餐桌', description: '用餐和写作业的长桌。', src: asset('homestay/study-area') },
  { category: '住宿', title: '寄宿房间', description: '寄宿房间示例，床位和室友由学校安排。', src: asset('homestay/room-01') },
  { category: '住宿', title: '寄宿房间', description: '寄宿房间示例，床位和室友由学校安排。', src: asset('homestay/room-02') },
  { category: '住宿', title: '寄宿卫浴', description: '寄宿的卫浴。', src: asset('homestay/bath') },
  { category: '住宿', title: '寄宿淋浴间', description: '寄宿的淋浴间。', src: asset('homestay/shower') },
  { category: '住宿', title: 'Azumi酒店屋顶', description: '亲子营住的Azumi精品酒店屋顶泳池区。', src: asset('hotel/rooftop') },
  { category: '餐厅', title: '寄宿用餐', description: '学校安排的餐食，菜色以学校安排为准。', src: asset('dining/buffet-01') },
  { category: '餐厅', title: '寄宿用餐', description: '学校安排的餐食。', src: asset('dining/buffet-02') },
  { category: '设施', title: '村内篮球场', description: 'Alabang Hills Village的室内篮球场，使用按村内规定。', src: asset('village/basketball') },
  { category: '设施', title: '村内网球场', description: 'Alabang Hills Village的室内网球场。', src: asset('village/courts') },
  { category: '设施', title: '村内台球和健身区', description: 'Alabang Hills Village的台球和健身区。', src: asset('village/billiards') },
  { category: '设施', title: '村内泳池', description: 'Alabang Hills Village的泳池，使用按村内规定。', src: asset('village/pool') },
];

/** 教室 has no album: the folder's classroom photos all show children. */
export const PJA_ALBUM_DESCRIPTIONS = {
  校园: '校区前台',
  教室: '',
  住宿: 'Alabang Hills寄宿和Azumi酒店',
  餐厅: '寄宿用餐',
  设施: 'Alabang Hills Village的运动设施',
} as const;

/**
 * The homestay photos are the school's 2025 photos of the current house; the hotel has only its rooftop (the same deck
 * as the brochure's "Rooftop infinity pool"), so the page shows no hotel room photo.
 */
export const PJA_ROOM_PROFILES: PhRoomProfile[] = [
  {
    id: 'homestay', label: 'Alabang Hills 寄宿（青少年营、长期留学）', location: '校外',
    suitable: '独自参加青少年营或长期留学的孩子',
    note: '在Alabang Hills Village里，房子带泳池；学校资料：共7个房间，每间有独立卫浴。房间人数和室友由学校安排。',
    highlights: ['住宿含在营费里', '三餐由学校安排'],
    rateIds: [PJA_HOMESTAY_ROOM_ID],
    image: asset('homestay/room-01'),
    gallery: ['room-01', 'room-02', 'living', 'living-02', 'study-area', 'bath', 'shower', 'pool', 'exterior', 'front'].map(file => asset(`homestay/${file}`)),
    imageAlt: 'PJ Alabang寄宿实景',
  },
  {
    id: 'hotel', label: 'Azumi 精品酒店（亲子营）', location: '校外',
    suitable: '家长陪同参加亲子营的家庭',
    note: '学校资料：三星级酒店，在Alabang商业区，离Alabang Hills Village门口开车约1分钟，有屋顶无边泳池。每个家庭一间房，房型由酒店分配；页面只有酒店屋顶的照片。',
    highlights: ['住宿含在亲子营营费里', '酒店早餐不含'],
    rateIds: [PJA_HOTEL_ROOM_ID],
    image: asset('hotel/rooftop'),
    gallery: [asset('hotel/rooftop')],
    imageAlt: 'PJ亲子营Azumi酒店屋顶',
  },
];

export const PJA_DORM_RULES = [
  { title: '用餐', text: '青少年营和长期留学三餐由学校安排；亲子营学校安排午餐和晚餐，酒店早餐不含。菜色以学校安排为准。' },
  { title: '打扫和洗衣', text: '学校资料：青少年营每天打扫和洗衣；亲子营每天打扫，洗衣另付。' },
  { title: '房间', text: '寄宿的房间和室友由学校安排；亲子营每个家庭一间酒店客房，房型由酒店分配。' },
];

/** The 2027 Alabang brochure's sample timetable: 50-minute periods; classes and their order vary by programme. */
export const PJA_SCHEDULE: DailyScheduleRow[] = [
  { time: '07:30–08:55', activity: '起床、早餐和准备', kind: 'meal' },
  { time: '09:00–09:50', activity: '第1节 一对一（综合英语）', kind: 'class' },
  { time: '10:00–10:50', activity: '第2节 一对一（阅读）', kind: 'class' },
  { time: '11:00–11:50', activity: '第3节 小组口语', kind: 'class' },
  { time: '12:00–12:50', activity: '第4节 词汇和表达', kind: 'class' },
  { time: '12:50–14:00', activity: '午餐和休息', kind: 'meal' },
  { time: '14:00–14:50', activity: '第5节 一对一（口语）', kind: 'class' },
  { time: '15:00–15:50', activity: '第6节 一对一（口语）', kind: 'class' },
  { time: '16:00–16:50', activity: '第7节 小组辩论', kind: 'class' },
  { time: '17:00–17:50', activity: '第8节（学校示例为韩国课程数学）', kind: 'class' },
  { time: '18:00–19:00', activity: '下课和晚餐', kind: 'meal' },
  { time: '19:00–20:50', activity: '晚自习：单词测试、英语日记和作业（亲子营可选）', kind: 'class' },
  { time: '20:50–22:00', activity: '休息和给家里打电话', kind: 'meal' },
];

export const PJA_COURSE_GROUP_IDS = {
  camp: ['junior-camp', 'family-child'],
  exam: ['ket-pet', 'ielts'],
  parent: ['parent-esl'],
} as const;

export const PJA_COURSE_DETAIL_GUIDES: CourseDetailGuide[] = [
  {
    icon: 'tune',
    title: 'PJ营队怎么上课',
    subtitle: '一对一为主',
    courseIds: [...PJA_COURSE_GROUP_IDS.camp, ...PJA_COURSE_GROUP_IDS.exam],
    facts: [
      { label: '分级', value: '入营先做分级测试，结业再测一次，学校给家长报告' },
      { label: '晚自习', value: '单词测试、英语日记和作业；亲子营自愿参加' },
      { label: '周五', value: '学校安排英语活动，如演讲、辩论和戏剧' },
      { label: '考试备考', value: 'KET/PET和雅思每天4节一对一 + 3节小组课，周一模拟测试' },
    ],
    points: ['课本和上课内容按分级结果和所选课程安排，以学校实际安排为准。学校的模拟测试不提供正式考试成绩。'],
  },
  {
    icon: 'interests',
    title: '选修课',
    subtitle: '按年龄',
    courseIds: [...PJA_COURSE_GROUP_IDS.camp],
    facts: [
      { label: '7岁及以下', value: '每天最多3小时游戏式英语活动，学校资料写免费、自愿参加' },
      { label: '8岁以上', value: '游泳每周3次，英语戏剧或音乐剧每周2次' },
    ],
    points: ['选修课是否开班和具体安排以学校为准。'],
  },
  {
    icon: 'person',
    title: '家长英语课',
    subtitle: '亲子营家长自愿',
    courseIds: [...PJA_COURSE_GROUP_IDS.parent],
    facts: [
      { label: '课量', value: '每天2小时一对一 + 1小时小组课' },
      { label: '分级', value: '先做分级，再按水平安排课程' },
      { label: '费用', value: '不含在亲子营费用里，价格待学校确认' },
    ],
    points: [],
  },
];

export const PJA_PRACTICAL_GUIDES: CampusPracticalGuide[] = [
  {
    icon: 'flight_land',
    eyebrow: 'ARRIVAL',
    title: '到校与接送',
    facts: [
      { label: '机场', value: '学校资料：离马尼拉机场车程约30分钟' },
      { label: '接送机', value: '亲子营营费含接送机；青少年营学校按营期团体护送' },
      { label: '孩子独自入境', value: '学校协助办理需要公证的文件；机场另收3,620比索' },
    ],
    note: '学校的护送和接机按营期安排；从中国出发的航班和到校日期请先向顾问确认。',
  },
  {
    icon: 'forum',
    eyebrow: 'DAILY LIFE',
    title: '生活与家长联系',
    facts: [
      { label: '用餐', value: '学校厨师做韩式家常菜，配新鲜水果' },
      { label: '外出', value: '每周学校安排外出活动，如八打雁跳岛、主题乐园和王城区；目的地按营期安排' },
      { label: '家长', value: '学校每天发上课、生活、外出和用餐照片；孩子每天可以用自己的手机和家里通话' },
    ],
    note: '以上是学校的一般安排，可能调整，以学校通知为准。',
  },
];

/** What replaces the quote: the school has published no 2027 dollar prices for its Alabang camps. */
export const PJA_PRICES_PENDING: PhPricesPending = {
  courseLabel: '价格待学校确认',
  roomLabel: '含在营费里',
  eyebrow: 'PRICES',
  title: 'PJ Alabang 营费',
  intro: '学校2027年马尼拉营队的美元价格还没有公布，所以这里暂时没有报价器；顾问向学校确认后给你完整报价。',
  cards: [
    { icon: 'edit_note', title: '先告诉顾问', text: '孩子的年龄和英语水平、想参加的营期或周数，以及是否有家长同行。' },
    { icon: 'payments', title: '营费由顾问向学校确认', text: '营费是整包价，住宿和课程已含在里面；用餐和另付的项目见下方营队卡片。' },
    { icon: 'school', title: '长期留学有价格', text: '每人每3个月6,692美元起（2027年），学校学费另付，见下方卡片。' },
  ],
  mobileLabel: '咨询价格',
};

/**
 * Camps and study abroad after the notice. Junior winter camp: the 2027 Alabang brochure's schedule (the school lists the
 * group's Incheon departure and Manila return days). Family programme: the same brochure (family sizes, lengths, hotel,
 * inclusions). Study abroad: the 2027 Study Abroad brochure's Alabang fees, the newest dollar prices for Alabang.
 */
export const PJA_CAMPS: PhCampCard[] = [
  {
    title: '2027寒假青少年营（孩子独自参加）',
    badge: '小学一年级及以上',
    dates: '4周第1期1/3–1/31、8周1/2–2/28、6周1/16–2/28、4周第2期1/31–2/28（学校按韩国团的出发和返回日期排营期）',
    price: '营费待学校确认',
    facts: [
      { label: '课程', value: '每天4小时一对一 + 2小时小组课，另有晚自习和周五英语活动' },
      { label: '食宿', value: 'Alabang Hills寄宿，学校安排三餐' },
      { label: '营费已含', value: '住宿、三餐、课程，以及注册费、SSP等学校列出的到校费用' },
      { label: '另付', value: '机票、保险、孩子独自入境时机场收的3,620比索和个人花费' },
      { label: '中国出发', value: '到校日期和接机请先向顾问确认' },
    ],
    image: asset('homestay/exterior'),
    imageAlt: 'PJ Alabang寄宿',
    until: '2027-01-31',
  },
  {
    title: '亲子营（家长陪同）',
    badge: '2–12周',
    dates: '可选2、3、4、6、8或12周；日期请向顾问确认',
    price: '营费待学校确认',
    facts: [
      { label: '家庭', value: '1大1小、1大2小或1大3小，每个家庭一间房' },
      { label: '孩子的课', value: '跟青少年营同一套课程；晚上6点后的活动自愿参加' },
      { label: '食宿', value: 'Azumi精品酒店（三星级）；学校安排午餐和晚餐，酒店早餐不含' },
      { label: '另付', value: '机票、保险、签证续签费、洗衣、家长上课和个人花费' },
    ],
    image: asset('hotel/rooftop'),
    imageAlt: 'PJ亲子营Azumi酒店屋顶',
  },
  {
    title: '长期留学（住PJ寄宿）',
    badge: '2027年价格',
    dates: '孩子住PJ在Alabang的寄宿，在当地私立学校或国际学校上学；可选学校和学费请向顾问了解',
    price: '每人每3个月 6,692美元起',
    facts: [
      { label: '每人', value: '每3个月6,692、每6个月12,308、每年24,538美元' },
      { label: '已含', value: '寄宿和三餐、入学准备和每天课业辅导、学校监护和签证续签费（学校2027年留学资料）' },
      { label: '另付', value: '学校学费和杂费、机票、国际学生保险和零用钱；海外旅行另付' },
    ],
    image: asset('homestay/study-area'),
    imageAlt: 'PJ Alabang寄宿的餐桌',
  },
];

export const PJA_FAQS: FaqItem[] = [
  { question: '马尼拉校区为什么没有报价器？', answer: '学校2027年马尼拉营队的美元价格还没有公布。请把孩子年龄、想参加的营期或周数和同行大人人数告诉顾问，由顾问向学校确认营费和空位。' },
  { question: '孩子多大可以参加？', answer: '学校资料：Alabang青少年营小学一年级及以上可以参加；亲子营学龄前的孩子也可以参加，跟青少年营同一套课程。' },
  { question: '2027年寒假营的日期怎么排？', answer: '学校按韩国团的出发和返回日期排营期：4周第1期1月3日–31日、8周1月2日–2月28日、6周1月16日–2月28日、4周第2期1月31日–2月28日。从中国出发的到校日期请向顾问确认。' },
  { question: '家长可以一起上课吗？', answer: '可以报家长英语课，每天2小时一对一 + 1小时小组课；不含在亲子营费用里，价格请向顾问确认。' },
  { question: '宿务校区和马尼拉校区有什么不同？', answer: '学校说明：宿务校区在海边的Mactan Newtown新城区，Alabang在马尼拉的住宅区，营队体验不同。学校资料里的成人课程在宿务校区。' },
  { question: '思达启航会协助签证和入境吗？', answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续；孩子独自入境需要的文件，顾问会和学校一起指引你准备。' },
];

export const PJA_FINAL_CTA_BADGES = ['免费选校建议', '确认营期和营费', '签证与入境协助'];

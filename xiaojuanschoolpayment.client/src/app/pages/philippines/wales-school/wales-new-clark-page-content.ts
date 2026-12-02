// Text and data of the WALES New Clark Academy page, from the school's own website (walesph.com/zh/nca, read
// 2026-12-02). The shared Philippine school template reads it through wales-new-clark-page-profile.ts. Keep it pure
// data (no Angular, DOM or storage), so the WeChat mini program can reuse it.
// Never add the school's phone, e-mail, address, website, social accounts or map, and no outside links (rule 2).
// Left out on purpose: photos that look AI-generated or AI-edited (garbled signs in the library, lobby, reception and
// study lab; the sunset cycling picture the school marks as AI), golf-club and Wikimedia photos, the dining clip with
// a team banner, the end card of the campus film (it shows the school's website), and Vietnam-only camp sessions.
import type {
  BasicInfoRow,
  CampusBuildingCard,
  CampusPracticalGuide,
  CourseDetailGuide,
  DailyScheduleRow,
  FaqItem,
  GalleryImage,
  HolidayCalendar,
} from '../cia-school/cia-page-content';
import type { PhAgencyCertificate, PhCampCard, PhOfferCard, PhRoomProfile, PhVideoItem, PhVideoTab } from '../school-page/ph-school-profile';
import { WALES_NCA_BETA_RULE_ID, WALES_NCA_OPEN_RULE_ID, WALES_NCA_PEAK_RULE_ID } from './wales-new-clark-content-config';

export const WALES_NEW_CLARK_PAGE_TEXT = {
  heroLead: 'WALES 2026年11月开学的新校区，在为2019年东南亚运动会建设的新克拉克城，距克拉克国际机场约20分钟车程；教学楼和宿舍楼分开，泳池、田径场和健身中心步行就到，有成人课程、家庭营和固定日期的少儿营。',
  advisorText: '新克拉克校区是碧瑶WALES的姐妹校区，课程体系和教学方式与碧瑶相同（Infinity综合英语、EEP生活口语），另有新开的托业课程和只在这里开的运动英语。最大的特点是校园大、运动设施多：东南亚运动会的田径场、跑道和泳池就在园区里，下课走路就能去。适合想边学英语边运动的成人，以及带7–17岁孩子来的家庭（家长可以不上课）；孩子想单独来，只能在固定日期参加少儿营。新校区刚开学，经思达启航报名有开学优惠：2026年底开学的学习周6折，2027年全年7折（暑期除外）。',
  campusIntro: '园区里教学楼和宿舍楼分开建，中间是中庭、球场和泳池；下课步行回房间，傍晚可以顺路运动。',
  galleryIntro: '按区域查看校园、教室、宿舍、餐厅和运动设施；照片和视频都来自WALES学校，新校区的小组教室照片学校还在补拍。',
  coursesIntro: '按学习目标分组，每门课下面是每天的课时；点开可看适合人群和说明。常规课程18周岁起，每周一开课。',
  roomsPhotoIntro: '点选房型查看学校提供的实景照片；每间客房都有独立卫生间。',
  finalCtaTitle: '想确认 WALES 新克拉克校区的空房、优惠和营期名额？',
  finalCtaText: '告诉顾问想读的课程或营期、周数、入学日期和同行人数，我们向学校确认空房、优惠和名额后给你完整方案。',
} as const;

export const WALES_NEW_CLARK_QUICK_INFO = [
  { icon: 'flight_land', title: '离克拉克机场近', text: '约20分钟车程，马尼拉约2小时' },
  { icon: 'pool', title: '运动设施在园区', text: '泳池、田径场、跑道、健身中心和球场' },
  { icon: 'apartment', title: '教学楼与宿舍分开', text: '一至三人间，每间有独立卫生间' },
  { icon: 'family_restroom', title: '家庭营', text: '孩子7–17岁，任意周一开营，家长可不上课' },
  { icon: 'child_care', title: '少儿营', text: '2027暑期固定日期，有带队老师' },
  { icon: 'event_available', title: '每周一开课', text: '常规课程18周岁起，周数自由选择' },
];

export const WALES_NEW_CLARK_OVERVIEW_FACTS: ReadonlyArray<{ icon: string; label: string; value: string }> = [
  { icon: 'location_on', label: '位置', value: '菲律宾新克拉克城（打拉省卡帕斯），距克拉克国际机场约20分钟车程，距马尼拉约2小时' },
  { icon: 'event', label: '开学', value: '2026年11月开学；常规课程每周一开课' },
  { icon: 'menu_book', label: '课程', value: 'Infinity综合英语、EEP生活口语、TOEIC托业、Sports运动英语；家庭营；2027暑期少儿营和Pre-IELTS夏令营' },
  { icon: 'bed', label: '住宿', value: '单人间、双人间、三人间（家庭专用），含餐，每周两次客房清洁' },
  { icon: 'rule', label: '门禁', value: '上课日前一晚22:00，休息日前一晚24:00；校园只有一个出入口，访客登记' },
  { icon: 'verified', label: '资质', value: 'ESL课程在TESDA注册（初、中、高三个阶段），持菲律宾经济区管理局（PEZA）入驻许可' },
];

export const WALES_NEW_CLARK_BASIC_INFO: BasicInfoRow[] = [
  { label: '学校', value: 'WALES New Clark Academy（新克拉克校区）' },
  { label: '位置', value: '菲律宾新克拉克城（打拉省卡帕斯）' },
  { label: '姐妹校区', value: 'WALES Baguio City Academy（碧瑶校区）' },
  { label: '开学', value: '2026年11月' },
  { label: '课程', value: 'Infinity、EEP、TOEIC、Sports、Family Camp；2027暑期Junior Camp和Pre-IELTS夏令营' },
  { label: '住宿', value: '单人间、双人间、三人间（家庭专用）' },
  { label: '入学', value: '周日入住，周一分级测试后开课' },
];

export const WALES_NEW_CLARK_SUITABLE_FOR = [
  '想边学英语边运动、喜欢大园区的成人',
  '带7–17岁孩子一起来、家长想陪读或自己也上课的家庭',
  '想在暑假让孩子参加有带队老师的固定日期营队',
  '想离克拉克机场近、少花路上时间的学生',
];

export const WALES_NEW_CLARK_NOT_SUITABLE_FOR = [
  '想住在热闹市中心、下课就逛街的学生（市区靠学校班车或打车）',
  '需要雅思或PTE专项课程的学生（目前在碧瑶校区）',
  '17周岁及以下想在营期以外单独来读',
];

export const WALES_NEW_CLARK_CAMPUS_BUILDINGS: CampusBuildingCard[] = [
  { code: 'CLASS', title: '教学楼', icon: 'school', facilities: ['一对一小教室（带门，门上有小窗）', '图书室、自习室（带隔板和耳机的座位）', '前台、大堂休息区'] },
  { code: 'DORM', title: '宿舍楼', icon: 'bed', facilities: ['单人间、双人间、三人间（家庭专用）', '每间有独立卫生间', '宿舍前有球场和室外泳池'] },
  { code: 'LIFE', title: '餐饮与生活', icon: 'restaurant', facilities: ['餐厅：平日三餐，周末和假日两餐', '餐饮店和便利店', '访客登记处（校园只有一个出入口）'] },
  { code: 'SPORTS', title: '运动设施', icon: 'pool', facilities: ['室内泳池、室外泳池', '东南亚运动会田径场和跑道（步行可达）', '健身中心、室外球场'] },
];

const asset = (file: string) => `assets/wales-new-clark/${file}.jpg`;

/** Photos come only from the school's own website and match their labels; see public/assets/wales-new-clark. */
export const WALES_NEW_CLARK_GALLERY_IMAGES: GalleryImage[] = [
  { category: '校园', title: '校区建筑', description: '新克拉克校区的教学楼。', src: asset('building') },
  { category: '校园', title: '校园全景', description: '田径场和宿舍楼在同一片园区里。', src: asset('landing') },
  { category: '校园', title: '中庭', description: '楼与楼之间的中庭。', src: asset('courtyard') },
  { category: '校园', title: '宿舍楼', description: '宿舍楼和教学楼分开，下课步行回房间。', src: asset('dorm-exterior') },
  { category: '校园', title: '校园步道', description: '环绕校区的绿地和步道。', src: asset('park') },
  { category: '校园', title: '访客登记', description: '校园只有一个出入口，访客都在这里登记。', src: asset('security') },
  { category: '教室', title: '一对一上课', description: '一对一课在带门的小教室里进行。', src: asset('class-lesson') },
  { category: '教室', title: '一对一教室', description: '每间两张书桌、两把椅子。', src: asset('class-room') },
  { category: '教室', title: '一对一教室', description: '门上有小窗，从走廊能看到教室里。', src: asset('class-room-door') },
  { category: '教室', title: '在一对一教室学习', description: '课间也可以在教室里学习。', src: asset('class-study') },
  { category: '教室', title: '教室书桌', description: '并排摆放的两张书桌。', src: asset('class-desks') },
  { category: '教室', title: '教学楼走廊', description: '橙色门和薄荷色门的一对一教室。', src: asset('class-corridor') },
  { category: '教室', title: '教学楼走廊', description: '走廊尽头有大窗。', src: asset('class-corridor-window') },
  { category: '教室', title: '教室门', description: '装有橙色门的教室。', src: asset('class-doors') },
  { category: '住宿', title: '单人间', description: '床、书桌、衣柜和冰箱都在房内。', src: asset('room-single') },
  { category: '住宿', title: '双人间', description: '两张床，床之间留有空间。', src: asset('room-twin') },
  { category: '住宿', title: '三人间（家庭专用）', description: '三张单人床，给一家三口。', src: asset('room-family') },
  { category: '住宿', title: '客房卫生间', description: '每间客房都有独立卫生间。', src: asset('room-bath') },
  { category: '住宿', title: '客房空调', description: '客房一般配空调、冰箱、吹风机和电热水壶。', src: asset('room-kit') },
  { category: '餐厅', title: '餐厅', description: '长桌沿窗排开；平日三餐，周末和假日两餐。', src: asset('dining') },
  { category: '餐厅', title: '餐饮与商店', description: '点心和饮料在楼内就能买到。', src: asset('store') },
  { category: '餐厅', title: '便利店', description: '日用品和零食不用特地外出采买。', src: asset('convenience') },
  { category: '设施', title: '室内泳池', description: '有标准泳道的室内泳池。', src: asset('pool') },
  { category: '设施', title: '室外泳池', description: '宿舍旁的室外泳池，下课后常有学生来。', src: asset('pool-outdoor') },
  { category: '设施', title: '田径场', description: '2019年东南亚运动会的主场馆，从校区走路就到。', src: asset('stadium') },
  { category: '设施', title: '跑道与看台', description: '清晨和傍晚可以跑步、散步。', src: asset('track') },
  { category: '设施', title: '健身中心', description: '力量训练区和室内跑道。', src: asset('fitness') },
  { category: '设施', title: '力量训练室', description: '自由重量和器械训练。', src: asset('gym') },
  { category: '设施', title: '有氧区', description: '跑步机和动感单车，雨天也能运动。', src: asset('gym-cardio') },
  { category: '设施', title: '室外球场', description: '可打篮球、网球和匹克球。', src: asset('basketball') },
  { category: '设施', title: '宿舍前球场', description: '走出宿舍就是球场。', src: asset('court') },
];

export const WALES_NEW_CLARK_ALBUM_DESCRIPTIONS = {
  校园: '校区建筑、全景、中庭和步道',
  教室: '一对一教室和教学楼走廊',
  住宿: '单人间、双人间和家庭三人间',
  餐厅: '餐厅、餐饮店和便利店',
  设施: '泳池、田径场、健身中心和球场',
} as const;

const videoSrc = (name: string) => `/assets/wales-new-clark/videos/${name}.mp4`;
const videoPoster = (name: string) => `/assets/wales-new-clark/videos/poster-${name}.jpg`;
const clip = (name: string, title: string, text: string, duration: string, shape: PhVideoItem['shape'] = 'tall'): PhVideoItem =>
  ({ title, text, src: videoSrc(name), poster: videoPoster(name), duration, shape });

/**
 * Clips from the school's own website (checked frame by frame 2026-12-02). The campus film is cut before its end card,
 * which shows the school's website. No clip is tied to one room type, so none opens a room album.
 */
export const WALES_NEW_CLARK_VIDEO_TABS: PhVideoTab[] = [
  {
    label: '校园视频', icon: 'videocam', items: [
      clip('campus-film', '新克拉克校区宣传片', '航拍新克拉克城和校园：宿舍、教室、运动设施和周边环境。', '1:09', 'wide'),
      clip('building', '教学楼', '新克拉克校区的教学楼外观。', '0:09'),
      clip('between', '楼与楼之间', '从步道走到中庭、泳池和球场。', '0:08'),
      clip('dorm-building', '宿舍楼', '宿舍楼和楼前的球场。', '0:07'),
      clip('walkway', '校园步道', '环绕校区的绿地和步道。', '0:10'),
    ],
  },
  {
    label: '宿舍视频', icon: 'videocam', items: [
      clip('dorm-room', '宿舍房间', '宿舍走廊和客房。', '0:09'),
      clip('dorm-beds', '宿舍床铺', '客房里的床铺。', '0:05'),
      clip('dorm-bath', '客房卫生间', '每间客房的独立卫生间。', '0:04'),
    ],
  },
  {
    label: '运动设施视频', icon: 'videocam', items: [
      clip('stadium', '田径场', '东南亚运动会的田径场，从校区走路就到。', '0:12'),
      clip('track', '跑道', '园区里的跑道。', '0:07'),
      clip('aquatics', '水上运动中心', '园区里的水上运动中心外观。', '0:11'),
      clip('pool-outdoor', '室外泳池', '宿舍旁的室外泳池。', '0:08'),
      clip('gym', '健身房', '健身中心的器械区。', '0:07'),
    ],
  },
];

const ROOM_SHARED = [asset('room-bath'), asset('room-kit')];
const ROOM_HIGHLIGHTS = ['独立卫生间', '一般配空调、遮光窗帘、冰箱、吹风机、Wi-Fi和电热水壶', '每周两次客房清洁'];
const ROOM_NOTE = '楼层、朝向和室友由学校安排，以实际入住为准。';

export const WALES_NEW_CLARK_ROOM_PROFILES: PhRoomProfile[] = [
  {
    id: 'single', label: '单人间', englishName: 'SINGLE ROOM', location: '校内', bed: '一张床',
    suitable: '想安静生活和学习的成人', note: `一人一间，床、书桌、衣柜和冰箱都在房内。${ROOM_NOTE}`,
    highlights: ROOM_HIGHLIGHTS, rateIds: ['single'],
    image: asset('room-single'), gallery: [asset('room-single'), ...ROOM_SHARED], imageAlt: 'WALES新克拉克校区单人间实景',
  },
  {
    id: 'twin', label: '双人间', englishName: 'TWIN ROOM', location: '校内', bed: '两张床',
    suitable: '朋友同行，或一位家长带一个孩子', note: `两张床和一张可两人并排坐的书桌。少儿营同一国家和地区的两名营员同住一间双人间。${ROOM_NOTE}`,
    highlights: ROOM_HIGHLIGHTS, rateIds: ['twin'],
    image: asset('room-twin'), gallery: [asset('room-twin'), ...ROOM_SHARED], imageAlt: 'WALES新克拉克校区双人间实景',
  },
  {
    id: 'family-triple', label: '三人间（家庭专用）', englishName: 'FAMILY ROOM', location: '校内', bed: '三张单人床',
    suitable: '一家三口的亲子游学', note: `家庭专用，三张单人床。${ROOM_NOTE}`,
    highlights: ROOM_HIGHLIGHTS, rateIds: ['family-triple'],
    image: asset('room-family'), gallery: [asset('room-family'), ...ROOM_SHARED], imageAlt: 'WALES新克拉克校区家庭三人间实景',
  },
];

export const WALES_NEW_CLARK_DORM_RULES = [
  { title: '门禁', text: '上课日前一晚22:00、休息日前一晚24:00前回宿舍。' },
  { title: '出入与访客', text: '整个校园只有一个出入口，访客都要登记。' },
  { title: '全英语', text: '整个校园是English Zone，课外也用英语；家庭营的孩子须遵守全英语政策，家长不受此限。' },
  { title: '清洁与洗衣', text: '每周两次客房清洁（含卫生间）；洗衣另付费用，少儿营营费已含每周两次洗衣。' },
];

/** A reference day from the school's website; real timetables follow the level test (以学校实际安排为准). */
export const WALES_NEW_CLARK_SCHEDULE: DailyScheduleRow[] = [
  { time: '08:00', activity: '一对一（例：口语）', kind: 'class' },
  { time: '09:00', activity: '小组课（例：听力）', kind: 'class' },
  { time: '10:00', activity: '一对一（例：阅读）', kind: 'class' },
  { time: '12:00', activity: '午餐（平日三餐，周末和假日两餐）', kind: 'meal' },
  { time: '14:00', activity: '下午课程（一对一和小组课）', kind: 'class' },
  { time: '18:00', activity: '晚餐、自由时间（健身房、泳池或外出）', kind: 'free' },
  { time: '20:00', activity: '自习（自愿参加）', kind: 'activity' },
];

export const WALES_NEW_CLARK_COURSE_DETAIL_GUIDES: CourseDetailGuide[] = [
  {
    icon: 'tune',
    title: 'Infinity 三种强度与工作坊',
    subtitle: '按一天能上几节课来选',
    courseIds: ['infinity-lite', 'infinity-standard', 'infinity-intensive'],
    facts: [
      { label: 'Lite', value: '每天4节，下午可空出来' },
      { label: 'Standard', value: '每天6节' },
      { label: 'Intensive', value: '每天8节，课上到晚上' },
      { label: '工作坊', value: 'Intensive最多3节、Standard最多2节、Lite最多1节小组课可换成工作坊' },
    ],
    points: [
      '工作坊也是英语课：运动、音乐、美术手工、健身、表演和游戏，设施齐备后还会开烹饪与生活技能；具体项目以学校当期安排为准。',
      '早晚另有自选课（如尊巴、瑜伽）和晚间Night Enrichment，部分免费、部分另付费用。',
      '不能把小组课全部去掉只上一对一。',
    ],
  },
  {
    icon: 'forum',
    title: 'EEP 生活口语',
    subtitle: '旅行、用餐、问路用得上的英语',
    courseIds: ['eep-lite', 'eep'],
    facts: [
      { label: 'EEP', value: '每天4节一对一 + 1节小组课' },
      { label: 'EEP Lite', value: '每天3节一对一，不含小组课' },
      { label: '小组课', value: '新克拉克可选讨论课或工作坊（与碧瑶不同）' },
    ],
    points: ['零基础（CEFR A0）可读；只读2周也可以，周数自由选择。'],
  },
  {
    icon: 'work',
    title: 'TOEIC 托业备考',
    subtitle: '托业分数与职场英语',
    courseIds: ['toeic'],
    facts: [
      { label: '4周', value: '熟悉考试形式、打语法和词汇基础' },
      { label: '8周', value: '补短板，定期实战练习提高速度和准确度' },
      { label: '12周', value: '进阶策略和定期模考' },
      { label: '入学', value: '18周岁起，CEFR A2–C1' },
    ],
    points: ['分数提高因人而异，学校不承诺分数。'],
  },
  {
    icon: 'sports_gymnastics',
    title: 'Sports 运动英语',
    subtitle: '上午学英语，下午跟教练运动',
    courseIds: ['sports'],
    facts: [
      { label: '英语课', value: '每天3节一对一 + 1节小组课' },
      { label: '训练', value: '瑜伽、普拉提、拳击、游泳课和私教课，下午时段另计费用' },
      { label: '教练', value: '专业教练全程用英语指导，初学者从基础教起' },
    ],
    points: ['体育馆、跑道和泳池在园区里，下课换好运动服就能去。'],
  },
  {
    icon: 'family_restroom',
    title: 'Family Camp 家庭营',
    subtitle: '孩子7–17岁，任意周一开营，一周起报',
    courseIds: ['family-camp-child'],
    facts: [
      { label: '孩子课程', value: '每天4节一对一 + 2节小组课（一般4–6人）+ 2节拓展课（运动、音乐和美术）' },
      { label: '价格', value: '按家庭套餐计价，含孩子学费、家庭三人间、餐食和全部到校杂费；各家庭组合的价格见下方家庭营价格' },
      { label: '家长', value: '可不上课，也可从EEP Lite、EEP或Infinity三种强度中选一门，按常规课程学费另付' },
      { label: '接机', value: '套餐含周日克拉克机场团体接机；从马尼拉机场入境每人补1,000比索' },
      { label: '周数', value: '可报1–24周' },
    ],
    points: [
      '每周六可参加家庭旅行（皮纳图博火山、水上乐园、野生动物园、苏比克湾等），费用另计，到校后在校内旅行柜台报名。',
      '须准备能证明家长与孩子关系的英文文件，顾问会告诉你具体要哪一份。',
    ],
  },
];

const ARRIVAL = [
  { label: '抵达', value: '周日入住，周一早上分级测试后上课' },
  { label: '接机', value: '每周日在克拉克机场（CRK）和马尼拉机场（NAIA）安排团体接机' },
  { label: '车程', value: '克拉克机场约20分钟，马尼拉约2小时' },
  { label: '回国', value: '回国当天送到克拉克机场' },
];

export const WALES_NEW_CLARK_PRACTICAL_GUIDES: CampusPracticalGuide[] = [
  { icon: 'flight_land', eyebrow: 'ARRIVAL', title: '抵达与接机', facts: ARRIVAL, note: '订好机票后把航班信息交给顾问，由顾问转给学校安排接机；入境和签证材料由思达启航顾问逐项帮你核对。' },
  {
    icon: 'directions_bus',
    eyebrow: 'SHUTTLE',
    title: '学校免费班车（去克拉克市区）',
    facts: [
      { label: '平日发车', value: '校区10:00、13:00、16:00、19:00；回程12:00、15:00、18:00、21:00' },
      { label: '周末发车', value: '校区08:00、11:00、14:00、17:00、20:00；回程10:00、13:00、16:00、19:00、23:00' },
      { label: '路线', value: '途经克拉克阅兵广场和SM City Clark（只下车），终点为克拉克环球城的合作酒店；回校只在终点上车' },
    ],
    note: '班车时间是学校的一般安排，可能调整，以学校当期通知为准。',
  },
  {
    icon: 'schedule',
    eyebrow: 'OPENING HOURS',
    title: '运动设施开放时间',
    facts: [
      { label: '健身中心', value: '06:00–22:00（宿舍楼，免费）' },
      { label: '宿舍泳池', value: '06:00–21:00（免费）' },
      { label: '篮球场', value: '10:00–20:00（免费）' },
      { label: '园区公园／跑道', value: '05:00–18:00／05:00–22:00（免费）' },
      { label: '水上运动中心', value: '08:00–17:00，自由游泳按小时收费；匹克球按小时预约收费' },
    ],
    note: '开放时间可能视情况调整；车程约10分钟有高尔夫球场。',
  },
  {
    icon: 'restaurant',
    eyebrow: 'DAILY LIFE',
    title: '用餐与宿舍生活',
    facts: [
      { label: '用餐', value: '平日三餐，周末和假日两餐；有清真餐和素食' },
      { label: '清洁', value: '每周两次客房清洁' },
      { label: '洗衣', value: '另付费用（少儿营已含）' },
      { label: '门禁', value: '上课日前一晚22:00，休息日前一晚24:00' },
    ],
    note: '用餐时间、清洁和洗衣安排以学校当期安排为准。',
  },
];

const pad = (value: number): string => String(value).padStart(2, '0');
const localIsoDate = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
/** Early-bird camp prices apply to registrations from 2026/10/27 through 2027/03/31 (school website). */
export const WALES_CAMP_EARLY_BIRD_UNTIL = '2027-03-31';

const JUNIOR_FACTS = [
  { label: '年龄', value: '按开营首日9–17周岁，孩子单独参加，带队老师从出发到回国全程随行' },
  { label: '课时', value: '周一、二、四、五、六每天8节：4节一对一 + 2节小组课（一般4–6人）+ 2节拓展课；平日晚上19:00–20:30督导晚自习' },
  { label: '活动', value: '周三不上课安排校园活动，周日外出研学（如苏比克湾、水上乐园、海洋公园）' },
  { label: '包含', value: '课程、体育活动、宿舍、点心、每周两次洗衣和清洁、SSP、克拉克机场往返接送' },
  { label: '不含', value: '机票、入境签证、旅行保险（必须，出发前一周提交）、未满15周岁的WEG入境手续费（3,660比索现金）及公证费、零用钱' },
];

const PRE_IELTS_FACTS = [
  { label: '年龄', value: '按开营首日12–16周岁，正在打基础、开始准备雅思的学生' },
  { label: '课时', value: '周一、二、四、五每天4节一对一 + 2节小组课；平日晚上19:00–20:30督导自习' },
  { label: '活动', value: '周三不上课安排校园活动，周末到新克拉克和克拉克一带研学' },
  { label: '不含', value: '旅行保险（必须）、未满15周岁的WEG入境手续费（3,660比索现金）及公证费' },
];

/** The 2027 summer camps the school lists for China departures (Junior Camp) and all countries (Pre-IELTS). */
export function walesNewClarkCamps(today = new Date()): PhCampCard[] {
  const early = localIsoDate(today) <= WALES_CAMP_EARLY_BIRD_UNTIL;
  const price = (earlyBird: number, regular: number) => early
    ? `早鸟价 ${earlyBird.toLocaleString('en-US')} 美元（2027/03/31前报名）；之后 ${regular.toLocaleString('en-US')} 美元`
    : `${regular.toLocaleString('en-US')} 美元`;
  return [
    {
      title: 'Junior Camp 少儿营 · 4周', badge: '9–17周岁 · 中国出发', dates: '2027/07/07（周三）出发 – 08/03返程',
      price: price(2700, 2900), facts: JUNIOR_FACTS, image: asset('pool-outdoor'), imageAlt: 'WALES新克拉克校区室外泳池', until: '2027-07-07',
    },
    {
      title: 'Junior Camp 少儿营 · 6周', badge: '9–17周岁 · 中国出发', dates: '2027/07/07（周三）出发 – 08/17返程',
      price: price(3800, 4100), facts: JUNIOR_FACTS, image: asset('stadium'), imageAlt: 'WALES新克拉克校区旁的田径场', until: '2027-07-07',
    },
    {
      title: 'Junior Camp 少儿营 · 4周', badge: '9–17周岁 · 中国出发', dates: '2027/07/21（周三）出发 – 08/17返程',
      price: price(2700, 2900), facts: JUNIOR_FACTS, image: asset('room-twin'), imageAlt: 'WALES新克拉克校区双人间', until: '2027-07-21',
    },
    {
      title: 'Pre-IELTS 夏令营 · 4周', badge: '12–16周岁', dates: '2027/06/02（周三）出发 – 06/29返程',
      price: price(2800, 3000), facts: PRE_IELTS_FACTS, image: asset('class-lesson'), imageAlt: 'WALES新克拉克校区一对一教室', until: '2027-06-02',
    },
    {
      title: 'Pre-IELTS 夏令营 · 4周', badge: '12–16周岁', dates: '2027/07/07（周三）出发 – 08/03返程',
      price: price(2800, 3000), facts: PRE_IELTS_FACTS, image: asset('class-room'), imageAlt: 'WALES新克拉克校区一对一教室', until: '2027-07-07',
    },
  ];
}


/**
 * WALES New Clark's 2027 holidays from the school calendar in its agent portal (校历, read 2026-12-02): weekday holidays
 * only, all without classes. Weekend holidays (Chinese New Year 2/6, Black Saturday 3/27, Labor Day 5/1, Independence Day
 * 6/12, Ninoy Aquino Day 8/21, Christmas 12/25) have no class anyway. Unlike Baguio there is no Cordillera Day or Baguio Day.
 */
export const WALES_NEW_CLARK_HOLIDAY_CALENDARS: HolidayCalendar[] = [
  {
    year: 2027,
    label: '规划2027年入学时优先查看',
    months: [
      { month: 1, holidays: [{ day: '1日', name: '元旦' }] },
      { month: 3, holidays: [{ day: '25日', name: '濯足节' }, { day: '26日', name: '耶稣受难日' }] },
      { month: 4, holidays: [{ day: '9日', name: '勇士日' }] },
      { month: 8, holidays: [{ day: '30日', name: '国家英雄日' }] },
      { month: 11, holidays: [{ day: '1日', name: '万圣节' }, { day: '2日', name: '万灵节' }, { day: '30日', name: '博尼法西奥日' }] },
      {
        month: 12,
        holidays: [
          { day: '8日', name: '圣母无原罪瞻礼' },
          { day: '24日', name: '平安夜' },
          { day: '30日', name: '黎刹日' },
          { day: '31日', name: '除夕' },
        ],
      },
    ],
  },
];

export const WALES_NEW_CLARK_FAQS: FaqItem[] = [
  { question: '新克拉克校区和碧瑶校区有什么不同？', answer: '两个校区的课程体系和教学方式相同。碧瑶校区在市中心，一栋楼的小校，有雅思、PTE和职场英语；新克拉克校区是2026年11月开学的大园区，离克拉克机场约20分钟，运动设施多，有托业、运动英语、家庭营和暑期营队。' },
  { question: '新克拉克校区要多少钱？', answer: '注册费100美元；课程4周650–1,000美元，住宿单人间1,300、双人间900美元（每人4周，含餐）；到校另付SSP、签证、水电等比索杂费。经思达启航报名，2026年底开学的学习周6折，2027年全年7折（学习期间与2027/06/27–08/21重叠的除外）。报价器会按日期自动计算。运动英语的价格学校还没有公布。' },
  { question: '家庭营怎么收费？', answer: '按家庭套餐计价：价格已含孩子学费、家庭三人间、餐食、全部到校杂费和周日克拉克机场团体接机，例如1名家长＋1名孩子4周4,250美元；另付每人100美元注册费。家长上课按常规课程学费另付。各组合和周数的价格见页面上的家庭营价格。' },
  { question: '孩子可以自己去吗？', answer: '常规课程18周岁起。17周岁及以下想单独参加，只能在固定日期报少儿营（按开营首日9–17周岁，有带队老师）或Pre-IELTS夏令营（12–16周岁）；其他时间须由家长陪同报家庭营。' },
  { question: '家庭营家长一定要上课吗？', answer: '不用。家长可以只陪同不上课；想上课的，可以从EEP Lite、EEP或Infinity三种强度中选一门，学费另付。' },
  { question: '从机场怎么去学校？', answer: '每周日在克拉克机场和马尼拉机场有团体接机，克拉克机场到校约20分钟。回国当天学校送到克拉克机场。' },
  { question: '周末去哪里玩？', answer: '学校有免费班车去克拉克市区（SM City Clark等）；校内旅行柜台可报周末旅行，如皮纳图博火山、苏比克湾和水上乐园，费用另计、自愿参加。' },
  { question: '思达启航会协助签证和入境吗？', answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续，你只需要按顾问指引准备个人资料。' },
];

export const WALES_NEW_CLARK_FINAL_CTA_BADGES = ['免费选校建议', '确认价格和名额', '签证与入境协助'];

/**
 * Offers the school's agent portal lists for 思达启航 (read 2026-12-02), deducted by the school on its invoice and counted
 * per study week; each card hides itself after its last start Sunday (user decision 2026-12-02: quote with them).
 */
export const WALES_NEW_CLARK_OFFERS: PhOfferCard[] = [
  {
    icon: 'celebration', title: '2026年底开学6折', amount: '学费和住宿费6折',
    text: '2027/01/02前报名，2026/11/29–2027/01/02期间的学习周学费和住宿费6折。',
    detail: '跨到2027年的学习周按2027全年7折计算，两项优惠不重复享受。',
    until: '2026-12-28', promotionIds: [WALES_NCA_BETA_RULE_ID],
  },
  {
    icon: 'savings', title: '2027学费住宿7折', amount: '学费和住宿费7折',
    text: '2027/01/03–2027/12/31期间的学习周学费和住宿费7折，至少读2周。',
    detail: '学习期间与2027/06/27–08/21有任何重叠则不享此优惠。',
    until: '2027-12-27', promotionIds: [WALES_NCA_OPEN_RULE_ID],
  },
  {
    icon: 'wb_sunny', title: '2027暑期开学优惠', amount: '旺季后学习周9折',
    text: '2027/06/27–08/21期间开学，暑期旺季（08/20前）以外的学习周学费和住宿费9折。',
    detail: '不与其他优惠叠加。',
    until: '2027-08-16', promotionIds: [WALES_NCA_PEAK_RULE_ID],
  },
];

/** Family Camp packages from the agent portal's quote tool (read 2026-12-02), USD per family, guardian without classes. */
const FAMILY_PACKAGES: ReadonlyArray<{ title: string; badge: string; prices: Readonly<Record<number, number>> }> = [
  { title: '家庭营 · 1名家长＋1名孩子', badge: '孩子7–17周岁', prices: { 1: 2270, 2: 3100, 3: 3760, 4: 4250, 6: 6150, 8: 7800, 12: 11750, 16: 15450, 20: 19150, 24: 22850 } },
  { title: '家庭营 · 1名家长＋2名孩子', badge: '孩子7–17周岁', prices: { 1: 3460, 2: 4760, 3: 5800, 4: 6580, 6: 9580, 8: 12180, 12: 18280, 16: 24100, 20: 29900, 24: 35730 } },
  { title: '家庭营 · 2名家长＋1名孩子', badge: '孩子7–17周岁', prices: { 1: 2910, 2: 3890, 3: 4670, 4: 5250, 6: 7600, 8: 9550, 12: 14350, 16: 18870, 20: 23370, 24: 27900 } },
];
/** Guardian class offer: 80 dollars off per two weeks, registration by 2027/01/31, start by 2027/06/26. */
export const WALES_GUARDIAN_OFFER_UNTIL = '2027-01-31';

const usd = (value: number): string => value.toLocaleString('en-US');
const weekList = (prices: Readonly<Record<number, number>>, weeks: number[]): string =>
  weeks.map(week => `${week}周 ${usd(prices[week])}`).join('／');

/** The family packages as cards in the camps section; the guardian class offer line disappears after its deadline. */
export function walesNewClarkFamilyPackages(today = new Date()): PhCampCard[] {
  const guardianOffer = localIsoDate(today) <= WALES_GUARDIAN_OFFER_UNTIL
    ? '；2027/01/31前报名、2027/06/26前开学的家长课程每2周减80美元' : '';
  const images = ['room-family', 'pool-outdoor', 'dining'];
  return FAMILY_PACKAGES.map((item, index) => ({
    title: item.title,
    badge: item.badge,
    dates: '任意周日入住、周一开营，可报1–24周',
    price: `4周 ${usd(item.prices[4])} 美元（含到校杂费）`,
    facts: [
      { label: '1–3周', value: `${weekList(item.prices, [1, 2, 3])} 美元` },
      { label: '4–8周', value: `${weekList(item.prices, [4, 6, 8])} 美元` },
      { label: '12–24周', value: `${weekList(item.prices, [12, 16, 20, 24])} 美元` },
      { label: '包含', value: '孩子学费、家庭三人间、餐食、全部到校杂费（SSP、签证、学生证、押金、水电、教材）和周日克拉克机场团体接机' },
      { label: '另付', value: `每人100美元注册费；马尼拉机场接机每人补1,000比索；家长上课按常规课程学费另付${guardianOffer}` },
    ],
    image: asset(images[index]),
    imageAlt: ['WALES新克拉克校区家庭三人间', 'WALES新克拉克校区室外泳池', 'WALES新克拉克校区餐厅'][index],
  }));
}

/** 思达启航's authorized-agency certificate from WALES New Clark; the QR code and website on it are covered (rule 2). */
export const WALES_NEW_CLARK_AGENCY_CERTIFICATE: PhAgencyCertificate = {
  eyebrow: 'OFFICIAL AUTHORIZATION',
  title: '思达启航是 WALES 新克拉克校区授权代理',
  text: 'WALES New Clark Academy（New Clark Academy, Inc.）与思达启航签订合作协议，并签发授权代理证书，确认思达启航可推广新克拉克校区课程、为学生办理报名。',
  image: 'assets/wales-new-clark/sida-agency-certificate.jpg',
  imageAlt: 'WALES新克拉克校区给思达启航的授权代理证书',
  facts: [
    { label: '证书编号', value: 'NCA-AG-2026-0079' },
    { label: '签发日期', value: '2026/11/25' },
    { label: '有效期至', value: '2027/11/25' },
  ],
  note: '证书原件可向思达启航顾问索取核验。',
  until: '2027-11-26',
};

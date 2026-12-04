// Text and data of the English MINT page on the shared Philippine school template, moved from the older
// english-mint-school.component (2026-11-30) and the school's family program guide and PPT of 2026-11-25.
// The template reads this module through mint-page-profile.ts. Keep it pure data (no Angular, DOM or storage), so the
// WeChat mini program can reuse it. Never add the school's address, phone, website, WeChat or other contact channels,
// or any agency term (the guide's commission section stays off the page). Sources: docs/mint-family-source-2026-11-26.md.
import type {
  BasicInfoRow,
  CampusBuildingCard,
  CampusPracticalGuide,
  CourseDetailGuide,
  DailyScheduleRow,
  FaqItem,
  GalleryImage,
} from '../cia-school/cia-page-content';
import type { PhOfferCard, PhRoomProfile, PhVideoItem } from '../school-page/ph-school-profile';
import { SCHOOL_REFERENCE_NOTE } from '../school-page/school-reference-note';
import { MINT_2027H1_OFFER, MINT_SIDA_DISCOUNT, MINT_FAMILY_COMBINATIONS, MINT_FAMILY_PRICES, MINT_FAMILY_WEEKS, mintFamilyCourseId } from './mint-pricing';

export const MINT_REFERENCE_NOTE = SCHOOL_REFERENCE_NOTE;

export const MINT_PAGE_TEXT = {
  heroLead: 'English MINT 在薄荷岛邦劳，教室、宿舍、餐厅和泳池都在同一个校园里。课程以每天4节一对一为基础，分成人综合英语、口语强化、轻量英语和青少年英语；2026年12月至2027年2月另有带孩子同来的冬季家庭项目。',
  advisorText: 'English MINT 是一所小而新的海岛学校：校园约2,200平方米，72间一对一教室和60间宿舍都在校内，离邦劳机场和阿罗娜海滩约10分钟车程。每门课都以一对一为主，成人可按想要的课量在四门课里选；学校也收青少年，冬季有家长和孩子一起读的家庭项目。学校目前没有雅思、托业等考试保分课程，想冲考试分数的学生建议再比较其他学校。',
  campusIntro: '教学楼、宿舍、餐厅和泳池都在校内：一对一教室、团体课教室、视听室和图书馆自习区，咖啡区和公共学习空间，标准房、高级房和家庭三人房。',
  galleryIntro: '按区域查看校园、教室、住宿、餐食和公共设施；相册内用左右箭头或缩略图切换，点击主图可放大。',
  coursesIntro: '课程和住宿分开计价，均按人计算。常规课程报4、8、12、16、20或24周；冬季家庭项目是整个家庭的套餐总价，含课程、住宿、三餐和当地费用。每节课45分钟。',
  roomsPhotoIntro: '照片按房型分：标准房（Deluxe）、高级单人间、高级双人间和家庭项目用的三人房。同一房型的房间朝向和楼层可能不同，具体房间由学校安排。',
  finalCtaTitle: '想确认 English MINT 的空房、课程和家庭项目？',
  finalCtaText: '告诉顾问入学日期、周数、同行人数和想读的课程，我们帮你向学校确认名额和房型，并做一份完整报价。',
} as const;

export const MINT_QUICK_INFO = [
  { icon: 'location_on', title: '薄荷岛邦劳', text: '离邦劳国际机场、阿罗娜海滩约10分钟车程' },
  { icon: 'apartment', title: '约2,200平方米', text: '72间一对一教室、60间宿舍都在校内' },
  { icon: 'record_voice_over', title: '每天4节一对一', text: '四门常规课程都以每天4节一对一为基础' },
  { icon: 'family_restroom', title: '冬季家庭项目', text: '2026/12/01–2027/02/28，家长和孩子一起读' },
  { icon: 'restaurant', title: '校内三餐', text: '餐厅提供一日三餐，菜单按学校当期安排' },
  { icon: 'pool', title: '校内泳池', text: '泳池、图书馆自习区和咖啡区' },
];

export const MINT_OVERVIEW_FACTS: ReadonlyArray<{ icon: string; label: string; value: string }> = [
  { icon: 'location_on', label: '位置', value: '菲律宾薄荷岛邦劳；离邦劳国际机场、阿罗娜海滩和多尔霍海滩约10分钟车程，离塔比拉兰码头约30分钟' },
  { icon: 'apartment', label: '校园', value: '约2,200平方米；72间一对一教室、60间宿舍' },
  { icon: 'verified', label: '认证', value: 'TESDA、菲律宾旅游部和移民局相关认证' },
  { icon: 'menu_book', label: '课程', value: 'Adult ESL、Speaking Master、Lite ESL、Junior ESL，以及冬季家庭项目' },
  { icon: 'hotel', label: '住宿', value: '校内标准房和高级房，单人或双人入住；家庭项目另有三人房' },
  { icon: 'bedtime', label: '门禁', value: '成人23:00；未成年人22:00，18:00后外出须有成年人同行' },
];

export const MINT_BASIC_INFO: BasicInfoRow[] = [
  { label: '学校', value: 'English MINT International Academy（薄荷岛）' },
  { label: '位置', value: '菲律宾薄荷岛邦劳' },
  { label: '课程', value: 'Adult ESL、Speaking Master、Lite ESL、Junior ESL、冬季家庭项目' },
  { label: '住宿', value: '校内标准房和高级房；家庭项目三人房' },
  { label: '设施', value: '泳池、图书馆自习区、餐厅、咖啡区、洗衣和客房清洁、Wi-Fi' },
  { label: '入学', value: '周日入住，周六离校' },
];

export const MINT_SUITABLE_FOR = [
  '想在海岛环境里集中学习、不想每天通勤的学生',
  '想以一对一为主、按课量选择课程的成人',
  '想兼顾口语输出和自由时间的学生（Speaking Master、Lite ESL）',
  '带6至14岁孩子一起来读的家长（冬季家庭项目）',
];

export const MINT_NOT_SUITABLE_FOR = [
  '只想读雅思、托业等考试保分班的学生',
  '不接受门禁（成人23:00、未成年人22:00）的学生',
  '想住在城市、下课后天天逛商场的学生',
];

export const MINT_CAMPUS_BUILDINGS: CampusBuildingCard[] = [
  { code: 'CLASS', title: '教学区', icon: 'school', facilities: ['72间一对一教室', '团体课教室', '视听室和图书馆'] },
  { code: 'DORM', title: '宿舍', icon: 'bed', facilities: ['标准房（Deluxe）', '高级房（Premium）', '家庭三人房'] },
  { code: 'LIFE', title: '生活区', icon: 'restaurant', facilities: ['学生餐厅', '咖啡区', '洗衣和客房清洁'] },
  { code: 'OUT', title: '户外', icon: 'pool', facilities: ['校内泳池', '户外座位'] },
];

const gallery = (prefix: string, index: number) => `assets/english-mint/gallery/${prefix}-${String(index).padStart(2, '0')}.webp`;
const series = (category: GalleryImage['category'], prefix: string, count: number, title: string, description: string): GalleryImage[] =>
  Array.from({ length: count }, (_, index) => ({ category, title, description, src: gallery(prefix, index + 1) }));
const sources = (prefix: string, count: number) => Array.from({ length: count }, (_, index) => gallery(prefix, index + 1));

export const MINT_QUOTE_IMAGE_HERO = '/assets/english-mint/campus-building.webp';

/**
 * The school's own photos only. The school's promotional posters and its AI-processed promotional images are left out
 * (rule 7: never shown as real photos); the family and low-season posters are no longer current.
 */
export const MINT_GALLERY_IMAGES: GalleryImage[] = [
  ...series('校园', 'campus', 10, 'English MINT 校园', '邦劳校园实景；教学、住宿和生活区域都在校内。'),
  ...series('教室', 'classroom', 7, '教室', '一对一、团体、视听和MTM教室实景。'),
  ...series('住宿', 'room-deluxe', 6, '标准房（Deluxe）', '标准房实景；房间由学校安排。'),
  ...series('住宿', 'room-deluxe-bathroom', 4, '标准房浴室', '标准房浴室实景。'),
  ...series('住宿', 'room-deluxe-balcony', 4, '标准房阳台', '标准房住宿楼的阳台和户外空间。'),
  ...series('住宿', 'room-premium-single', 17, '高级单人间（Premium Single）', '高级单人间实景；房间由学校安排。'),
  ...series('住宿', 'room-premium-twin', 9, '高级双人间（Premium Twin）', '高级双人间实景；房间由学校安排。'),
  ...series('住宿', 'room-triple', 3, '三人房（Triple）', '家庭项目2位家长＋1位孩子使用的三人房实景。'),
  ...series('餐厅', 'meal-overview', 1, '学校餐食', '五款套餐合照；菜单按学校当期安排。'),
  ...series('餐厅', 'meal-western-breakfast', 2, '西式早餐', '校内餐食实拍；菜单按学校当期安排。'),
  ...series('餐厅', 'meal-curry-beef', 2, '咖喱牛肉饭', '校内餐食实拍；菜单按学校当期安排。'),
  ...series('餐厅', 'meal-pork-cutlet', 2, '炸猪排', '校内餐食实拍；菜单按学校当期安排。'),
  ...series('餐厅', 'meal-chicken', 3, '酱汁鸡腿', '校内餐食实拍；菜单按学校当期安排。'),
  ...series('餐厅', 'meal-seafood', 3, '蟹虾海鲜', '校内餐食实拍；菜单按学校当期安排。'),
  ...series('餐厅', 'meal-korean-bbq', 2, '韩式烤肉', '校内餐食实拍；菜单按学校当期安排。'),
  ...series('餐厅', 'meal-tofu-beef-soup', 3, '豆腐牛肉汤', '校内餐食实拍；菜单按学校当期安排。'),
  ...series('餐厅', 'meal-boiled-pork', 3, '白切肉和肉饼', '校内餐食实拍；菜单按学校当期安排。'),
  ...series('餐厅', 'meal-sweet-sour-ribs', 3, '甜辣排骨', '校内餐食实拍；菜单按学校当期安排。'),
  ...series('餐厅', 'meal-seafood-noodles', 3, '香辣海鲜炒面', '校内餐食实拍；菜单按学校当期安排。'),
  ...series('设施', 'public-area', 4, '公共区域', '咖啡区、走廊和公共学习空间。'),
];

export const MINT_ALBUM_DESCRIPTIONS = {
  校园: '邦劳校园、泳池和教学楼',
  教室: '一对一教室、团体课教室、视听室',
  住宿: '标准房、高级单人间、高级双人间和三人房',
  餐厅: '校内三餐实拍',
  设施: '咖啡区、走廊和公共学习空间',
} as const;

/** The school's two vertical videos (720×1280, H.264). */
export const MINT_SCHOOL_VIDEO: PhVideoItem = {
  title: 'English MINT 学校介绍', text: '学校拍的竖版介绍视频：校园、教室、宿舍和项目。',
  src: '/assets/english-mint/introduction.mp4', poster: '/assets/english-mint/campus-building.webp', duration: '2:42', shape: 'tall',
};
export const MINT_DELUXE_VIDEO: PhVideoItem = {
  title: '标准房（Deluxe）视频', text: '学校拍的标准双人间实景；具体房间由学校安排。',
  src: '/assets/english-mint/deluxe-room-tour.mp4', poster: '/assets/english-mint/deluxe-twin.webp', duration: '0:52', shape: 'tall',
};

export const MINT_ROOM_VIDEOS: Readonly<Record<string, PhVideoItem>> = { deluxe: MINT_DELUXE_VIDEO };

export const MINT_ROOM_PROFILES: PhRoomProfile[] = [
  {
    id: 'deluxe', rateIds: ['deluxe-twin', 'deluxe-single'], label: '标准房（Deluxe）', location: '校内', bed: '两张单人床',
    suitable: '预算优先、和朋友或家人同住的学生', note: '双人入住（Deluxe Twin）或一人入住（Deluxe Single）；室友和房间由学校安排。',
    image: gallery('room-deluxe', 1), gallery: [...sources('room-deluxe', 6), ...sources('room-deluxe-bathroom', 4), ...sources('room-deluxe-balcony', 4)],
    imageAlt: 'English MINT 标准房实景',
  },
  {
    id: 'premium-single', rateIds: ['premium-single'], label: '高级单人间（Premium Single）', location: '校内', bed: '单人床',
    suitable: '想要自己的空间、作息安静的学生', note: '一人住一间；房间由学校安排。',
    image: gallery('room-premium-single', 1), gallery: sources('room-premium-single', 17), imageAlt: 'English MINT 高级单人间实景',
  },
  {
    id: 'premium-twin', rateIds: ['premium-twin'], label: '高级双人间（Premium Twin）', location: '校内', bed: '两张单人床',
    suitable: '想住高级房、和同伴同住的学生', note: '两人入住；室友和房间由学校安排。',
    image: gallery('room-premium-twin', 1), gallery: sources('room-premium-twin', 9), imageAlt: 'English MINT 高级双人间实景',
  },
  {
    id: 'triple', rateIds: [], label: '三人房（Triple）', location: '校内', bed: '一张单人床和一组上下铺',
    suitable: '冬季家庭项目的2位家长＋1位孩子', note: '只用于家庭项目，价格含在家庭套餐里；房间由学校安排。',
    image: gallery('room-triple', 1), gallery: sources('room-triple', 3), imageAlt: 'English MINT 三人房实景',
  },
];

export const MINT_DORM_RULES = [
  { title: '入住和离校', text: '周日入住，周六12:00前离校；提前入住或延住每晚1,000比索。' },
  { title: '门禁', text: '成人23:00；未成年人22:00，未成年人18:00后外出须有成年人同行。' },
  { title: '清洁和洗衣', text: '客房清洁每间每周最多2次，床品每周更换；洗衣150比索／5公斤，超出每公斤10比索，约1至3天取回。' },
  { title: '访客', text: '未登记为住宿学员的访客进入校园须提前获批；需要过夜的访客须自行安排校外住宿。' },
  { title: '房间', text: '只能选房型，不能指定房间；楼层、朝向和室友由学校安排，满房时学校可能安排其他房型。' },
];

/** Weekday reference timetable from the school's schedule; subjects follow the level test. */
export const MINT_SCHEDULE: DailyScheduleRow[] = [
  { time: '07:45–09:00', activity: '早餐', kind: 'meal' },
  { time: '08:45–12:00', activity: '第1–4节（每节45分钟，课间5分钟）', kind: 'class' },
  { time: '12:00–13:00', activity: '午餐', kind: 'meal' },
  { time: '13:05–16:20', activity: '第5–8节（一对一或团体课，按所选课程排）', kind: 'class' },
  { time: '16:25–18:00', activity: '第9–10节特别课程或自习', kind: 'activity' },
  { time: '17:45–19:00', activity: '晚餐', kind: 'meal' },
  { time: '22:00／23:00', activity: '门禁：未成年人22:00，成人23:00', kind: 'free' },
];

/** The children's day of the family program (PPT slide 13); a reference, the school sets the timetable. */
export const MINT_FAMILY_CHILD_SCHEDULE: DailyScheduleRow[] = [
  { time: '08:45–12:00', activity: '第1–4节：一对一（例如听力、口语、阅读、写作和语法）', kind: 'class' },
  { time: '12:00–13:00', activity: '午餐', kind: 'meal' },
  { time: '13:05–14:40', activity: '第5–6节：1:2 Speak-Up Duo', kind: 'class' },
  { time: '14:45–16:20', activity: '第7–8节：1:8 Debate & Roundtable', kind: 'class' },
  { time: '16:25–18:00', activity: '第9–10节：选修课（视听课和英语图书馆课，A2及以上自愿参加）', kind: 'activity' },
  { time: '18:30–21:00', activity: '晚间活动：自习室、电影视听室和桌游区（学校通常安排）', kind: 'activity' },
];

const familyPriceLine = (id: typeof MINT_FAMILY_COMBINATIONS[number]['id']): string =>
  MINT_FAMILY_WEEKS.map(weeks => `${weeks}周${MINT_FAMILY_PRICES[id][weeks] ? MINT_FAMILY_PRICES[id][weeks].toLocaleString('en-US') : '待学校确认'}`).join('／');

export const MINT_COURSE_DETAIL_GUIDES: CourseDetailGuide[] = [
  {
    icon: 'forum',
    title: '常规课程：以每天4节一对一为基础',
    subtitle: 'Adult ESL、Speaking Master、Lite ESL 和 Junior ESL',
    courseIds: ['adult-esl', 'speaking-master', 'lite-esl', 'junior-esl'],
    facts: [
      { label: '一节课', value: '45分钟，课间5分钟；正式课程08:45开始' },
      { label: '级别', value: '成人A1–C2，青少年Pre-A1–B1；入学测试后分班' },
      { label: '可报周数', value: '4、8、12、16、20、24周；读更短或更长请联系顾问' },
      { label: '上课天数', value: '学校规定19个教学日；节假日影响教学日时，学校可能安排3小时补课' },
      { label: '教材', value: '普通课程的教材费不在学校学杂费表里，按实际购买结算' },
    ],
    points: ['具体上哪些科目、用哪本教材和哪位老师，由学校在入学测试后安排。'],
  },
  {
    icon: 'family_restroom',
    title: '冬季家庭项目（2026/12/01–2027/02/28）',
    subtitle: '家长和6至14岁的孩子一起读；价格为每个家庭的套餐总价（美元）',
    courseIds: MINT_FAMILY_COMBINATIONS.map(item => mintFamilyCourseId(item.id)),
    facts: [
      ...MINT_FAMILY_COMBINATIONS.map(item => ({ label: `${item.shortLabel}（${item.room}）`, value: familyPriceLine(item.id) })),
      { label: '家长课程', value: '每天4节一对一（每节45分钟），上午Session A或下午Session B二选一，以学校安排为准；不能转给孩子或其他家庭成员' },
      { label: '孩子课程', value: '6至14周岁（含）；每天4节一对一＋2节1:2 Speak-Up Duo＋2节1:8 Debate & Roundtable，按英语水平和学校课表分班' },
      { label: '选修课', value: '视听课和英语图书馆课各1节，只对A2及以上、自愿参加的孩子开放，不另收费，开课以学校安排为准' },
      { label: '套餐包含', value: '课程、住宿、三餐、定期清洁洗衣、教材、宿舍管理和水电、SSP及相关证件（含SSP E-Card，如适用）、签证延期和ACR I-Card（如适用）、薄荷-邦劳国际机场接机，以及每满4周1次免费家庭活动' },
      { label: '不包含', value: '机票、旅游保险、个人消费、另行报名的校外活动，以及因学生原因造成的损坏或遗失' },
      { label: '预订定金', value: '每个家庭500美元，已含在套餐总价内，从尾款中扣除；房间获批且学校收到定金后报名确认，取消和退款按学校退款政策' },
      { label: '家长不上课', value: '每位不上课的家长减免：2–3周150、4–6周250、8–10周350、12周及以上500美元；须报名时确定，之后不能恢复、追加、变更或转让课程' },
      { label: '晚间活动', value: '学校通常安排孩子的Library自习室、电影视听室和桌游区，1至2月另有家长垫上普拉提（参考每人300比索）；开放时间、名额和收费以学校确认为准' },
    ],
    points: [
      '1位家长＋2位孩子共住一间双床房，空间相对紧凑；2位家长＋2位孩子报名时须直接申请两间房。',
      '2位家长＋1位孩子的6–12周价格学校还没有公布（待学校确认），需要时请顾问向学校询价。',
      '校外活动可能因天气、人数和当地情况调整。',
    ],
  },
];

export const MINT_PRACTICAL_GUIDES: CampusPracticalGuide[] = [
  {
    icon: 'restaurant',
    eyebrow: 'MEALS',
    title: '用餐与校内服务',
    facts: [
      { label: '用餐', value: '早餐07:45–09:00，午餐12:00–13:00，晚餐17:45–19:00' },
      { label: '清洁', value: '客房清洁每间每周最多2次，床品每周更换' },
      { label: '洗衣', value: '150比索／5公斤，超出每公斤10比索，约1至3天取回' },
      { label: '设施', value: '泳池、图书馆自习区、咖啡区和Wi-Fi' },
    ],
    note: '用餐、开放时间和服务以学校当时的安排为准。',
  },
  {
    icon: 'badge',
    eyebrow: 'VISA & FEES',
    title: '签证与到校学杂费',
    facts: [
      { label: 'SSP', value: '新生入学时由学校代办SSP和SSP E-Card' },
      { label: '续签', value: '超过30天入境签证要在当地续签，学校代办；第一次续签时办ACR I-Card' },
      { label: '学杂费', value: '学校公布了4、8、12、16、20、24周的完整学杂费表，报价器按你的周数直接引用' },
      { label: '押金', value: '房间押金3,000比索，无损坏、无欠费时按学校规定退还' },
    ],
    note: '学杂费用比索现金在到校后交，金额以学校实收为准。',
  },
  {
    icon: 'flight',
    eyebrow: 'ARRIVAL',
    title: '抵达与接送',
    facts: [
      { label: '接机', value: '薄荷-邦劳国际机场接机500比索（已列在学杂费表里）' },
      { label: '离校送机', value: '机场500比索／人，塔比拉兰码头1,200比索／人，按实际选择另付' },
      { label: '入住', value: '周日入住，周六12:00前离校' },
    ],
    note: '航班确定后请告诉顾问，由顾问转告学校安排接机。',
  },
];

export const MINT_FAQS: FaqItem[] = [
  { question: 'English MINT 的价格包含什么？', answer: '常规课程的课程费和住宿费分开计价，另交一次性注册费100美元（复课生免收）。到校后的SSP、签证延期、管理费和水电等学杂费用比索现金另付，学校公布了4至24周的完整金额，报价器会按你的周数算出明细。' },
  { question: '家庭项目怎么收费？', answer: '家庭项目是整个家庭的套餐总价，已含课程、住宿、三餐、教材、SSP和签证相关费用、机场接机和每满4周1次家庭活动，也已含每个家庭500美元的预订定金，不另收学杂费。机票、保险、个人消费和自选校外活动另付。' },
  { question: '家庭项目的孩子要多大？', answer: '孩子须为6至14周岁（含）。孩子每天4节一对一、2节1:2和2节1:8课程，按英语水平分班；家长每天4节一对一，可选上午或下午。' },
  { question: '家长可以不上课吗？', answer: '可以。报名时确定不上课的家长，每位按周数减免：2–3周150、4–6周250、8–10周350、12周及以上500美元。确定后不能再恢复、追加、变更或转让课程。' },
  { question: '2位家长＋1位孩子能读6周以上吗？', answer: '学校目前只公布了这个组合2至4周的价格；6至12周请顾问向学校询价。' },
  { question: '2周全包项目还能报吗？', answer: '学校的2周成人全包（1,050美元／人）和亲子全包（1位家长＋1位10岁以上孩子1,850美元）须在2026年12月7日前入学，另收注册费100美元／人，名额有限。需要请直接联系顾问报价。', until: '2026-12-08' },
  {
    question: '2027年上半年有什么优惠？',
    answer: '2027年1月4日至6月18日入学（周日入住、周一开课）的Adult ESL、Speaking Master和Lite ESL，按报名周数减免学费和住宿费：4–7周300、8–11周600、12–15周900、16–19周1,200、20–23周1,500、24周及以上1,800美元。住标准双人间（Deluxe Twin）的周数再按同样的档位减100至600美元，混住时只算双人间的周数（例如12周里住4周双人间，再减100美元），其他房型只享基础减免。可以和学校其他优惠叠加；注册费和到校学杂费不减，Junior ESL和家庭项目不参加。报价器选好日期、课程和房型后会自动算出。',
    until: MINT_2027H1_OFFER.until,
  },
  { question: '学校有考试保分班吗？', answer: '没有。English MINT 的课程以综合英语和口语为主，目前没有雅思、托业等考试保分课程。' },
  { question: '思达启航会协助签证和入境吗？', answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续，你只需要按顾问指引准备个人资料。' },
];

export const MINT_FINAL_CTA_BADGES = ['免费选校建议', '确认空房和家庭名额', '签证与入境协助'];

/** Offer cards above the quote; each dated card hides from the day after its last entry date. */
export const MINT_OFFERS: PhOfferCard[] = [
  {
    icon: 'percent', title: '思达启航折扣', amount: '课程费和住宿费9折',
    text: '2026年12月31日前通过思达启航报名English MINT常规课程（Adult ESL、Speaking Master、Lite ESL、Junior ESL），课程费和住宿费打9折。',
    detail: '注册费、到校学杂费和家庭项目套餐不打折；可以和2027上半年成人课程优惠同时享受，先按原价打9折，再减学校优惠。',
    until: MINT_SIDA_DISCOUNT.until,
    promotionIds: [MINT_SIDA_DISCOUNT.id],
  },
  {
    icon: 'sell', title: '2027上半年成人课程优惠', amount: '按周数减300–1,800美元',
    text: '2027/01/04–06/18入学的Adult ESL、Speaking Master、Lite ESL，学费和住宿费减免：4–7周300、8–11周600、12–15周900、16–19周1,200、20–23周1,500、24周起1,800美元。',
    detail: '住标准双人间（Deluxe Twin）的周数按同档再减100–600美元，混住只算双人间周数；可与学校其他优惠叠加，注册费和学杂费不减，Junior ESL和家庭项目不参加。',
    until: MINT_2027H1_OFFER.until,
    promotionIds: [MINT_2027H1_OFFER.baseId],
  },
  {
    icon: 'family_restroom', title: '冬季家庭项目', amount: '2周3,000美元起（每个家庭）',
    text: '2026/12/01–2027/02/28入住，2至12周；家长每天4节一对一，6至14岁孩子每天8节课；含住宿三餐、SSP签证费用和机场接机。',
    detail: '家长不上课每位可减150–500美元；2位家长＋1位孩子目前只有2至4周价格。',
  },
  {
    icon: 'event_available', title: '2周全包项目（学校限时）', amount: '成人1,050美元／亲子1,850美元',
    text: '2周课程、标准双人间、三餐、当地费用和机场接机；亲子组合为1位家长＋1位10岁以上孩子。',
    detail: '最晚2026年12月7日入学，另收注册费100美元／人，名额有限；请联系顾问报价。',
    until: '2026-12-08',
  },
];

// Text and data of the WALES Baguio City Academy page, from the school's own website (walesph.com/zh/bca, read
// 2026-12-02) and its September 2026 price sheet. The shared Philippine school template reads it through
// wales-page-profile.ts. Keep it pure data (no Angular, DOM or storage), so the WeChat mini program can reuse it.
// Never add the school's phone, e-mail, address, website, social accounts or map, and no outside links (rule 2).
// Left out on purpose: claims we cannot prove or that promise results (teacher score percentages, average score
// gains, “保证达标”), student reviews with names, and the Wikimedia photos of weekend trips. The videos are the school's own
// YouTube clips, screened frame by frame (docs/wales-source-2026-12-02.md lists the ones left out and why).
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
import type {
  PhAgencyCertificate,
  PhCampCard,
  PhOfferCard,
  PhRoomProfile,
  PhVideoItem,
  PhVideoTab,
} from '../school-page/ph-school-profile';
import { SCHOOL_REFERENCE_NOTE } from '../school-page/school-reference-note';
import {
  WALES_GENERAL_RULE_ID,
  WALES_GUARANTEE_COURSE_ID,
  WALES_JUNIOR_COURSE_IDS,
  WALES_LONG_TERM_RULE_ID,
  WALES_PEAK_OFFER_RULE_ID,
  WALES_PTE_COURSE_ID,
} from './wales-content-config';

/** Closes every content section once; the same line as on every Philippine school page. */
export const WALES_REFERENCE_NOTE = SCHOOL_REFERENCE_NOTE;

export const WALES_PAGE_TEXT = {
  heroLead: '碧瑶市中心伯纳姆公园旁的小型语言学校，教室、宿舍和餐厅都在同一栋楼里；以一对一为主，有综合英语、职场英语、雅思、PTE和7–14岁青少年课程。',
  advisorText: 'WALES是碧瑶市中心的小校：教室、宿舍、餐厅都在一栋楼里，下楼就能上课，步行几分钟就到伯纳姆公园、银行和超市。课程以一对一为主，从每天3节的EEP Lite到每天8节加夜间课的Infinity Intensive都有，另有职场英语Infinity PRO、雅思、雅思保分班和PTE。管理是非斯巴达的小校模式，平日22:00门禁；适合想在凉爽的碧瑶认真学英语、又不想被高压制度推着走的成人和家庭。未满15周岁只能读青少年课程，须有监护人同行。',
  campusIntro: '一栋11层的楼：楼上是宿舍，楼下是教室、餐厅、前台和公共空间，学习和生活都不用出楼。',
  galleryIntro: '按区域查看校舍、教室、住宿、餐厅和设施；照片都来自WALES学校。',
  coursesIntro: '按学习目标分组，每门课下面是每天的课时；点开可看适合人群和说明。每周一开课，新生周一早上做分级测试后分班。',
  roomsPhotoIntro: '点选房型查看学校提供的实景照片；各房型价格见上方住宿费表。',
  finalCtaTitle: '想确认 WALES 碧瑶校区的空房和优惠？',
  finalCtaText: '告诉顾问入学日期、周数、英语基础、想读的课程和房型，我们帮你向学校确认房间和优惠，做一份完整报价。',
} as const;

export const WALES_QUICK_INFO = [
  { icon: 'location_on', title: '碧瑶市中心', text: '伯纳姆公园与雷加尔达商圈之间，银行、超市、药店步行几分钟' },
  { icon: 'apartment', title: '一栋楼的小校', text: '教室、宿舍、餐厅都在同一栋11层楼里' },
  { icon: 'record_voice_over', title: '一对一为主', text: '每天3–8节课，最多6节一对一' },
  { icon: 'fact_check', title: '雅思与PTE', text: '雅思常规班、雅思保分班，PTE有专用机房' },
  { icon: 'family_restroom', title: '亲子可读', text: '7–14岁青少年课程，须有监护人同行' },
  { icon: 'event_available', title: '每周一开课', text: '周日入住，周一分级测试后上课' },
];

/** Key facts under the hero title (compact layout); what each floor has is in WALES_CAMPUS_BUILDINGS. */
export const WALES_OVERVIEW_FACTS: ReadonlyArray<{ icon: string; label: string; value: string }> = [
  { icon: 'location_on', label: '位置', value: '菲律宾碧瑶市中心，伯纳姆公园与雷加尔达商圈之间' },
  { icon: 'rule', label: '管理', value: '非斯巴达小校：平日22:00门禁，周五、周六晚和假日前一晚到凌晨2:00' },
  { icon: 'menu_book', label: '课程', value: 'EEP生活口语、Infinity综合英语、Infinity PRO职场英语、雅思、雅思保分班、PTE，7–14岁青少年课程' },
  { icon: 'event', label: '入学', value: '每周日入住，周一分级测试后开课；可报4–24周' },
  { icon: 'bed', label: '住宿', value: 'Studio单间、Premium高级单间、Condo公寓、Share共享四种房型；含餐' },
  { icon: 'verified', label: '资质', value: '菲律宾移民局外国学生招收许可、碧瑶市营业许可，ESL课程在TESDA注册' },
];

export const WALES_BASIC_INFO: BasicInfoRow[] = [
  { label: '学校', value: 'WALES Baguio City Academy（Widest Asian Learners English School, Inc.）' },
  { label: '位置', value: '菲律宾碧瑶市中心（伯纳姆公园与雷加尔达商圈之间）' },
  { label: '姐妹校区', value: 'WALES New Clark Academy（新克拉克城，2026年11月开学）' },
  { label: '管理方式', value: '非斯巴达小校，平日22:00门禁' },
  { label: '课程', value: 'EEP、Infinity、Infinity PRO、IELTS、IELTS Guarantee、PTE、Junior ESL、Junior IELTS' },
  { label: '住宿', value: 'Studio单间、Premium高级单间、Condo公寓、Share共享' },
  { label: '入学', value: '每周日入住，周一分级测试后开课' },
  { label: '资质', value: '移民局外国学生招收许可（2007年起）、碧瑶市营业许可（每年更新）、TESDA注册ESL课程' },
];

export const WALES_SUITABLE_FOR = [
  '想在凉爽的碧瑶认真学英语，但不想读严格斯巴达的成人',
  '想要一对一多、能按目标挑科目的学生',
  '准备雅思或PTE、需要模考和机房练习的学生',
  '带7–14岁孩子、家长也想一起上课的家庭',
];

export const WALES_NOT_SUITABLE_FOR = [
  '需要强制晚自习和严格管理推着学的学生',
  '想要大校园、泳池和很多校内活动的学生',
  '未满15周岁想独自来读（须有监护人同行）',
];

export const WALES_CAMPUS_BUILDINGS: CampusBuildingCard[] = [
  { code: 'DORM', title: '宿舍楼层（6F–2F、LG1）', icon: 'bed', facilities: ['6F：Share共享型', '5F–2F：Condo公寓型', 'LG1：Premium高级单间'] },
  { code: 'COMMON', title: 'LG3 公共楼层', icon: 'restaurant', facilities: ['前台、行政办公室', '学校餐厅、洗衣房', 'PTE机房、雅思机房、多功能厅、商务休息厅'] },
  { code: 'CLASS', title: 'LG4 教室楼层', icon: 'school', facilities: ['一对一教室（透明隔断）', '小组课教室', '迷你休息区；Upper Studio单间'] },
  { code: 'LOUNGE', title: 'LG5 休息楼层', icon: 'local_florist', facilities: ['学生休息区', '迷你花园', 'Lower Studio单间'] },
];

const asset = (file: string) => `assets/wales-baguio/${file}.jpg`;

/** Photos come only from the school's own website and match their labels; see public/assets/wales-baguio. */
export const WALES_GALLERY_IMAGES: GalleryImage[] = [
  { category: '校园', title: 'WALES校舍', description: '碧瑶市中心的11层校舍，教室、宿舍和餐厅都在楼里。', src: asset('building') },
  { category: '校园', title: '前台', description: '到校后先到前台办理入学，日常问题也在这里问。', src: asset('reception') },
  { category: '校园', title: 'WALES老师', description: '学校的菲律宾老师团队。', src: asset('staff') },
  { category: '校园', title: '学生休息区', description: '课后同学们用英语聊天的地方。', src: asset('stulounge') },
  { category: '校园', title: '迷你花园', description: '读书间隙可以出来歇一歇。', src: asset('garden') },
  { category: '教室', title: '一对一教室', description: '一位老师、一位学生，透明隔断。', src: asset('oneone') },
  { category: '教室', title: '小组课', description: '小班上课，每个人都有开口的机会。', src: asset('group') },
  { category: '教室', title: '课堂', description: '一对一课上的练习。', src: asset('classlife') },
  { category: '教室', title: 'PTE机房', description: '带隔板的电脑座位和耳机，每周一次PTE模考。', src: asset('ptelab') },
  { category: '教室', title: 'PTE机房上课', description: 'PTE老师在机房上课。', src: asset('pte-lab-teachers') },
  { category: '教室', title: '雅思机房', description: '雅思机考练习用的电脑座位，需提前预约。', src: asset('conf') },
  { category: '教室', title: '多功能厅', description: '新生说明会、考试和校内活动在这里进行。', src: asset('hall') },
  { category: '住宿', title: 'Studio单间', description: '学校提供的Studio房型照片。', src: asset('studio') },
  { category: '住宿', title: 'Premium高级单间', description: '一房一厅，带简易厨房。', src: asset('premium') },
  { category: '住宿', title: 'Condo公寓', description: '公寓式房型的客厅。', src: asset('condo') },
  { category: '住宿', title: 'Share共享', description: '共享型房间。', src: asset('shared') },
  { category: '餐厅', title: '学校餐厅', description: '平日三餐，周末和假日两餐；有清真餐和素食。', src: asset('cafeteria') },
  { category: '餐厅', title: '取餐台', description: '餐厅的取餐台。', src: asset('meal-buffet') },
  { category: '餐厅', title: '餐食', description: '学校餐厅的一餐。', src: asset('meal-tray-01') },
  { category: '餐厅', title: '餐食', description: '学校餐厅的一餐。', src: asset('meal-tray-02') },
  { category: '餐厅', title: '餐食', description: '学校餐厅的一餐。', src: asset('meal-tray-03') },
  { category: '餐厅', title: '餐食', description: '学校餐厅的一餐。', src: asset('meal-tray-04') },
  { category: '餐厅', title: '加餐烤肉', description: '学校不定期安排的加餐。', src: asset('meal-bbq') },
  { category: '设施', title: '商务休息厅', description: '安静的学习和交谈空间。', src: asset('lounge') },
  { category: '设施', title: '洗衣房', description: '学生把衣物交给洗衣房，由学校清洗、烘干和折叠。', src: asset('laundry') },
  { category: '设施', title: '周末：百岛国家公园', description: 'WALES学生的周末出游。周末活动自愿参加，费用自理。', src: asset('island') },
  { category: '设施', title: '周末：乌拉普山徒步', description: 'WALES学生的周末徒步。', src: asset('ulap') },
  { category: '设施', title: '周末：度假村', description: 'WALES学生的周末出游。', src: asset('pugad') },
];

export const WALES_ALBUM_DESCRIPTIONS = {
  校园: '校舍、前台、老师和休息区',
  教室: '一对一、小组课、PTE和雅思机房',
  住宿: 'Studio、Premium、Condo和Share',
  餐厅: '学校餐厅和每天的餐食',
  设施: '休息厅、洗衣房和周末出游',
} as const;

const videoSrc = (name: string) => `/assets/wales-baguio/videos/${name}.mp4`;
const videoPoster = (name: string) => `/assets/wales-baguio/videos/poster-${name}.jpg`;
const clip = (name: string, title: string, text: string, duration: string, shape: PhVideoItem['shape'] = 'wide'): PhVideoItem =>
  ({ title, text, src: videoSrc(name), poster: videoPoster(name), duration, shape });

/**
 * The school's own YouTube clips (downloaded and checked frame by frame 2026-12-02). The aerial clip keeps only its opening
 * and the Burnham Park part: its middle and end label shops and a mall by name. The dorm clips show several room types or
 * one room whose type the school does not name, so none opens a room album (user rule 2026-11-21).
 */
export const WALES_VIDEO_TABS: PhVideoTab[] = [
  {
    label: '校园视频', icon: 'videocam', items: [
      clip('campus-tour', '校园一览', '20秒看完教室、餐厅、洗衣房和休息区。', '0:22'),
      clip('facility-tour', '跟着学校走一圈', '学校工作人员带你看前台、行政办公室、商务休息区、多功能厅、教室和学生休息室（英文讲解）。', '2:44'),
      clip('aerial', '航拍学校和伯纳姆公园', '从学校上空飞到市中心的伯纳姆公园：玫瑰园、伯纳姆湖和碧瑶市区。', '0:51', 'tall'),
    ],
  },
  {
    label: '宿舍视频', icon: 'videocam', items: [
      clip('dorm-tour', '几种房型一览', '宿舍楼外观和几种房型的卧室、厨房和客厅；入住的房间以预订房型和学校分配为准。', '0:23'),
      clip('dorm-room', '一间宿舍房实拍', '一间宿舍房的卧室、小厨房和卫生间；学校没有标明这是哪种房型。', '1:36'),
    ],
  },
  {
    label: '课堂视频', icon: 'videocam', items: [
      clip('classes', '课堂片段', '老师和学员在课上的互动。', '0:32'),
      clip('night-class', '夜间课片段', '晚上的小组课：猜词游戏和口语练习；夜间课的内容和时间以学校安排为准。', '0:48'),
      clip('teachers', '认识几位老师', '几位WALES老师的课堂片段；任课老师由学校在分级测试后安排。', '0:30'),
      clip('teaching', '老师谈怎么上课', '两位老师讲第一次上课怎么了解学生、怎么选教材和练习（英文访谈）。', '3:57'),
    ],
  },
  {
    label: '学员生活', icon: 'videocam', items: [
      clip('student-day', '学员的一天', '跟着一位学员过一天：上课、自习、吃饭和回宿舍。', '0:23'),
      clip('autumn-party', '秋季活动', '学校秋季活动上老师和学员一起表演、跳舞；活动以学校当期安排为准。', '0:30'),
      clip('family-interview', '一家三口的游学', '来自俄罗斯的爸爸和两个儿子讲为什么选碧瑶、上课和生活的感受（英文访谈）。', '4:41'),
    ],
  },
];

const STUDIO_GALLERY = ['studio', 'studio-1', 'studio-2', 'studio-3', 'studio-4'].map(asset);
const ROOM_NOTE = '房内设备、楼层和室友由学校安排，以实际入住为准。';

/** Each profile holds only the school's photos of that room type (website labels); all occupancies share them. */
export const WALES_ROOM_PROFILES: PhRoomProfile[] = [
  {
    id: 'studio', label: 'Studio单间', englishName: 'STUDIO', location: '校内', bed: 'Single／两人同住',
    suitable: '重视安静和隐私、想专心读书的学生', note: `Lower Studio在LG5，Upper Studio在LG3–4；不能做饭。${ROOM_NOTE}`,
    highlights: ['独立卫浴', '一般配冰箱、电热水壶、微波炉、吹风机和保险箱'],
    rateIds: ['lower-studio-single', 'lower-studio-family-2', 'upper-studio-single', 'upper-studio-family-2'],
    image: STUDIO_GALLERY[0], gallery: STUDIO_GALLERY, imageAlt: 'WALES碧瑶校区Studio单间实景',
  },
  {
    id: 'premium', label: 'Premium高级单间', englishName: 'PREMIUM STUDIO', location: '校内', bed: 'Single／双人／家庭3人',
    suitable: '想要一房一厅、能简单做饭的成人或家庭', note: `一房一厅，在LG1。${ROOM_NOTE}`,
    highlights: ['简易厨房（电磁炉）', '一般配冰箱、微波炉、电视、除湿机和保险箱'],
    rateIds: ['lower-premium-studio-single', 'lower-premium-studio-double', 'lower-premium-studio-family-3', 'upper-premium-studio-single', 'upper-premium-studio-double', 'upper-premium-studio-family-3'],
    image: asset('premium'), gallery: [asset('premium')], imageAlt: 'WALES碧瑶校区Premium高级单间实景',
  },
  {
    id: 'condo', label: 'Condo公寓', englishName: 'CONDO', location: '校内', bed: '半单人／家庭3–4人',
    suitable: '家庭同行，或想要独立卧室加共用客厅的学生', note: `公寓式房型，在2F–5F；半单人房为独立卧室加共用客厅。${ROOM_NOTE}`,
    highlights: ['厨房（燃气灶、电饭煲）和客厅', '一般配冰箱、微波炉、电视和保险箱'],
    rateIds: ['condo-type-semi-single', 'condo-type-family-3', 'condo-type-family-4'],
    image: asset('condo'), gallery: [asset('condo')], imageAlt: 'WALES碧瑶校区Condo公寓实景',
  },
  {
    id: 'share', label: 'Share共享', englishName: 'SHARED', location: '校内', bed: '单人／双人',
    suitable: '预算优先、想和室友多交流的学生', note: `在顶层6F，卧室独立，共用卫浴、客厅和厨房；单人房有一间带露台。${ROOM_NOTE}`,
    highlights: ['共用厨房（燃气灶、电饭煲）和客厅', '一般配冰箱、微波炉和电视'],
    rateIds: ['share-type-single-veranda', 'share-type-single', 'share-type-double'],
    image: asset('shared'), gallery: [asset('shared')], imageAlt: 'WALES碧瑶校区Share共享房实景',
  },
];

export const WALES_DORM_RULES = [
  { title: '门禁', text: '平日22:00前回宿舍；周五、周六晚和公众假日前一晚到次日凌晨2:00。' },
  { title: '未成年人', text: '未满15周岁不能单独报名，须有监护人同行，监护人也须报名课程，不能只住宿不上课。' },
  { title: '青少年全英语', text: '青少年学生在校内和课堂上全程说英语，违反的要在机房完成1–2小时额外作业。' },
  { title: '出勤', text: '夜间课程无故旷课两次按退课处理、不退费；迟到超过3分钟三次算旷课一次。' },
  { title: '换班', text: '新生分班后周三17:00前可换一次小组班；在校生在每期第四周周二申请。' },
];

/** A reference day of Infinity Intensive from the school's website; real timetables follow the level test. */
export const WALES_SCHEDULE: DailyScheduleRow[] = [
  { time: '08:00', activity: '一对一（例：口语）', kind: 'class' },
  { time: '09:00', activity: '一对一（例：阅读）', kind: 'class' },
  { time: '10:00', activity: '小组课（例：听力）', kind: 'class' },
  { time: '11:00', activity: '一对一（例：语法）', kind: 'class' },
  { time: '12:00', activity: '午餐（普通餐、清真餐和素食）', kind: 'meal' },
  { time: '13:00', activity: '一对一（例：词汇）', kind: 'class' },
  { time: '14:00', activity: '小组课（例：讨论）', kind: 'class' },
  { time: '15:00', activity: '一对一（例：写作）', kind: 'class' },
  { time: '16:00', activity: '小组课（例：发音）', kind: 'class' },
  { time: '19:00', activity: '夜间课程（周二至周四90分钟，Intensive已含）', kind: 'activity' },
];

export const WALES_COURSE_DETAIL_GUIDES: CourseDetailGuide[] = [
  {
    icon: 'tune',
    title: 'Infinity 三种强度怎么选',
    subtitle: '按一天能上几节课来选',
    courseIds: ['infinity-lite', 'infinity-standard', 'infinity-intensive'],
    facts: [
      { label: 'Lite', value: '每天4节，下午可空出来自习或外出' },
      { label: 'Standard', value: '每天6节' },
      { label: 'Intensive', value: '每天8节，周二至周四另有90分钟夜间课' },
      { label: '入学', value: 'CEFR A1起，15周岁起' },
    ],
    points: ['一对一科目由学校在分级测试后安排，Standard和Lite可按目标和老师商量侧重；到校后也可以和学校商量调整强度。'],
  },
  {
    icon: 'work',
    title: 'Infinity PRO 职场英语',
    subtitle: '面试、会议、演讲和写作',
    courseIds: ['infinity-pro'],
    facts: [
      { label: '对象', value: '大学生、研究生和职场人士' },
      { label: '入学', value: '建议CEFR B1以上，18周岁起' },
      { label: '课时', value: '每天4节一对一 + 3节小组课' },
    ],
    points: ['课上会有演示、模拟面试和商务写作练习；有面试、升职或留学申请等具体目标，报名时告诉顾问。'],
  },
  {
    icon: 'workspace_premium',
    title: '雅思保分班的学校条件',
    subtitle: '保分只在满足学校全部条件时有效',
    courseIds: [WALES_GUARANTEE_COURSE_ID, 'ielts'],
    facts: [
      { label: '入学评估', value: '报名前30–35分钟在线评估，或一年内的正式雅思成绩' },
      { label: '目标分', value: '按入学评估分数和8周／12周设定，由学校书面确认' },
      { label: '晚间督导', value: '19:00–21:00 Twilight督导自习，计入出勤' },
      { label: '模考', value: '每2周一次机考模拟考' },
    ],
    points: [
      '学校的保分条件：出勤率95%以上（含晚间督导）、作业全部完成、参加全部模考和督导自习、每四周模考提高0.5分以上、校规警告不超过一次、模考中至少一次达到目标分、不更换老师和课表。',
      '8周课程在第7–8周、12周课程在第11–12周参加正式雅思考试；雅思考试费另付。',
      '低于3.5分建议先读Infinity Intensive或雅思常规班，到4.0分再进入保分班。',
    ],
    notice: '保分条件和结果以学校书面规定为准，思达启航不另作分数承诺。',
  },
  {
    icon: 'computer',
    title: 'PTE 备考',
    subtitle: 'Pearson官方教材和模考',
    courseIds: [WALES_PTE_COURSE_ID],
    facts: [
      { label: '周数', value: '只开4、8、12周' },
      { label: '入学', value: 'PTE 39分起；到校首次模考不到39分，先以两周为一段上Infinity Intensive' },
      { label: '设备', value: '须自备带键盘的笔记本电脑或平板和带麦克风的耳机，学校不出借' },
      { label: '模考', value: '每周一次在校内PTE机房进行' },
    ],
    points: ['WALES是Pearson的PTE Partner和报名中心；正式考试的考试费交给Pearson，与学费无关。'],
  },
  {
    icon: 'child_care',
    title: '青少年与亲子',
    subtitle: '7–14周岁，须有监护人同行',
    courseIds: [...WALES_JUNIOR_COURSE_IDS],
    facts: [
      { label: 'Junior ESL', value: '7–14周岁，不限级别' },
      { label: 'Junior IELTS', value: '12–14周岁，雅思约4.0' },
      { label: '监护人', value: '须同行并报名一门课程（如EEP），不能只住宿不上课' },
      { label: '校外活动', value: '每两周一次全校文化体验，家人同行可能须另行申请和付费' },
    ],
    points: ['未满15周岁只能报青少年课程；满15周岁可报成人课程，也可以独自前来。'],
  },
];

const ARRIVAL = [
  { label: '抵达', value: '周日入住宿舍，周一早上分级测试后上课' },
  { label: '机场', value: '马尼拉（NAIA）或克拉克（CRK）' },
  { label: '车程', value: '克拉克机场约2小时30分钟，马尼拉机场约4小时' },
  { label: '接机', value: '团体接机（学校指定周日）、专车接机或自行到校，报名时选' },
];

export const WALES_PRACTICAL_GUIDES: CampusPracticalGuide[] = [
  { icon: 'flight_land', eyebrow: 'ARRIVAL', title: '抵达与接机', facts: ARRIVAL, note: '订好机票后把航班信息交给顾问，至少在入学前一周转给学校安排接机；入境和签证材料由思达启航顾问逐项帮你核对。' },
  {
    icon: 'badge',
    eyebrow: 'VISA & SSP',
    title: '签证与SSP',
    facts: [
      { label: '签证', value: '中国护照须在出发前办好菲律宾旅游签证' },
      { label: 'SSP', value: '入境后由学校向移民局申请，约6个月有效' },
      { label: '续签', value: '停留超过签证期限要续签，费用到校交给学校' },
      { label: 'ACR I-CARD', value: '首次续签时办理' },
    ],
    note: '不需要另办学生签证；入境规定可能调整，出发前以菲律宾驻华使领馆的最新说明为准。',
  },
  {
    icon: 'restaurant',
    eyebrow: 'DAILY LIFE',
    title: '用餐与生活',
    facts: [
      { label: '用餐', value: '平日三餐，周末和假日两餐；有普通餐、清真餐和素食' },
      { label: '洗衣', value: '交给洗衣房清洗、烘干和折叠' },
      { label: '周边', value: '银行、超市、药店步行几分钟' },
      { label: '周末', value: '伯纳姆公园、SM碧瑶和夜市都在市区，学校也有周末出游可自愿参加' },
    ],
    note: '用餐时间、洗衣安排和周末活动以学校当期安排为准。',
  },
];

/**
 * Offers the school's agent portal lists for 思达启航 (read 2026-12-02), deducted by the school on its invoice; each card
 * hides itself after its last start Sunday. They are shown as offers for students who enrol through 思达启航 (user decision
 * 2026-12-02), never as agency terms.
 */
export const WALES_OFFERS: PhOfferCard[] = [
  {
    icon: 'savings', title: '2027学费住宿8折', amount: '学费和住宿费8折',
    text: '2026/11/29–2027/12/31期间的学习周，学费和住宿费8折（住校学生）。',
    detail: '学习期间与2027/06/27–08/21有任何重叠则不享此优惠；可与长期就读优惠同享。',
    until: '2027-12-27', promotionIds: [WALES_GENERAL_RULE_ID],
  },
  {
    icon: 'event_repeat', title: '长期就读优惠', amount: '最多减300美元',
    text: '课程满12／16／20／24周分别再减100／150／200／300美元。',
    detail: '2027/06/27–08/21期间开学的不享此优惠；可与8折优惠同享。',
    until: '2028-12-31', promotionIds: [WALES_LONG_TERM_RULE_ID],
  },
  {
    icon: 'wb_sunny', title: '2027暑期开学优惠', amount: '旺季后学习周9折',
    text: '2027/06/27–08/20期间开学且读满8周，暑期旺季以外的学习周学费和住宿费9折。',
    detail: '旺季内的学习周不打折，另按每周60美元收旺季附加费。',
    until: '2027-08-16', promotionIds: [WALES_PEAK_OFFER_RULE_ID],
  },
];

/** The 2027 IELTS summer camp; the school has not published its fee, so the card says so. */
export const WALES_CAMPS: PhCampCard[] = [
  {
    title: 'IELTS 夏令营（第一期）', badge: '15–17周岁', dates: '2027/05/30（周日）入营 – 06/26返程，4周',
    price: '营费待学校确认',
    facts: [
      { label: '课时', value: '每天4节一对一 + 3节小组课，平日晚上19:00–20:30督导自习' },
      { label: '周末', value: '学校安排碧瑶市区和周边文化活动，视年龄、安全和天气调整' },
      { label: '报名', value: '固定日期统一入营、统一返程，名额先由顾问向学校确认' },
    ],
    until: '2027-05-30',
  },
  {
    title: 'IELTS 夏令营（第二期）', badge: '15–17周岁', dates: '2027/06/27（周日）入营 – 07/24返程，4周',
    price: '营费待学校确认',
    facts: [
      { label: '课时', value: '每天4节一对一 + 3节小组课，平日晚上19:00–20:30督导自习' },
      { label: '周末', value: '学校安排碧瑶市区和周边文化活动，视年龄、安全和天气调整' },
      { label: '报名', value: '固定日期统一入营、统一返程，名额先由顾问向学校确认' },
    ],
    until: '2027-06-27',
  },
];

/**
 * WALES Baguio's 2027 holidays from the school calendar in its agent portal (校历, read 2026-12-02): weekday holidays only,
 * all without classes. Weekend holidays (Chinese New Year 2/6, Labor Day 5/1, Independence Day 6/12, Ninoy Aquino Day
 * 8/21, Christmas 12/25) have no class anyway. The portal marks 8/31 as a second National Heroes Day off.
 */
export const WALES_HOLIDAY_CALENDARS: HolidayCalendar[] = [
  {
    year: 2027,
    label: '规划2027年入学时优先查看',
    months: [
      { month: 1, holidays: [{ day: '1日', name: '元旦' }] },
      { month: 3, holidays: [{ day: '25日', name: '濯足节' }, { day: '26日', name: '耶稣受难日' }] },
      { month: 4, holidays: [{ day: '9日', name: '勇士日' }] },
      { month: 7, holidays: [{ day: '15日', name: '科迪勒拉日' }] },
      { month: 8, holidays: [{ day: '30–31日', name: '国家英雄日' }] },
      { month: 9, holidays: [{ day: '1日', name: '碧瑶建市纪念日' }] },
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

export const WALES_HOLIDAY_FOOTNOTE =
  '表里只列平日的节日；周末的节日本来就不上课。开斋节、宰牲节的日期由菲律宾政府每年另行公布，政府也可能临时宣布假期（包括台风停课），以学校通知为准。';

export const WALES_FAQS: FaqItem[] = [
  { question: 'WALES是斯巴达学校吗？', answer: '不是。WALES是非斯巴达的小校，平日22:00门禁，周五、周六晚和假日前一晚到凌晨2:00；晚上没有强制自习（雅思保分班的晚间督导除外）。想要严格管理的学生，可以让顾问一起比较碧瑶的斯巴达学校。' },
  { question: '英语零基础能读吗？', answer: '可以。EEP和EEP Lite从CEFR A0（完全零基础）起就能报名；Infinity从A1起。周一分级测试后学校按水平分班和安排教材。' },
  { question: 'Infinity和EEP有什么不同？', answer: 'Infinity是听说读写均衡的综合英语，适合升学、考试和打基础；EEP以口语和生活场景为主，适合旅行、打工度假和短期学习。' },
  { question: '孩子可以一个人去读吗？', answer: '碧瑶校区不行：未满15周岁须有监护人同行，监护人也要报名一门课程。想让孩子单独参加，可以看新克拉克校区的少儿营（固定日期，有带队老师）。' },
  { question: '注册费老学员也要交吗？', answer: '要。WALES的100美元注册费新学员和返校老学员都收取，报价器已按此计算。' },
  { question: '现在报名有什么优惠？', answer: '2026/11/29–2027/12/31期间的学习周学费和住宿费8折（学习期间与2027/06/27–08/21重叠则不享），课程满12／16／20／24周再减100／150／200／300美元；2027暑期开学读满8周，旺季以外的学习周9折。报价器会按日期和周数自动计算，最终以学校确认为准。' },
  { question: '页面上的报价包含全部费用吗？', answer: '学校费用包含注册费、课程费和住宿费（含餐），并按条件自动计入优惠和2027暑期旺季附加费；到校学杂费单独列出，包括SSP、签证续签、管理费、水电费、教材、所选接机、PTE或雅思保分班的课程专属费用和可退押金。' },
  { question: '2027年暑假去要加钱吗？', answer: '要。2027/06/27–08/22按碧瑶语言学校协会（BESA）规定每周加收60美元，同一周课程和住宿只计一次，不参与优惠；2027/06/20–08/08期间开学至少报6周。' },
  { question: '思达启航会协助签证和入境吗？', answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续，你只需要按顾问指引准备个人资料。' },
];

export const WALES_FINAL_CTA_BADGES = ['免费选校建议', '确认空房和优惠', '签证与入境协助'];

/** 思达启航's authorized-agency certificate from WALES Baguio; the QR code and website on it are covered (rule 2). */
export const WALES_AGENCY_CERTIFICATE: PhAgencyCertificate = {
  eyebrow: 'OFFICIAL AUTHORIZATION',
  title: '思达启航是 WALES 碧瑶校区授权代理',
  text: 'WALES Baguio City Academy（Widest Asian Learners English School, Inc.）为思达启航签发授权代理证书，确认思达启航按碧瑶语言学校协会（BESA）的代理条款推广WALES课程、为学生办理报名。',
  image: 'assets/wales-baguio/sida-agency-certificate.jpg',
  imageAlt: 'WALES碧瑶校区给思达启航的授权代理证书',
  facts: [
    { label: '证书编号', value: 'BCA-AG-2026-0024' },
    { label: '签发日期', value: '2026/11/03' },
    { label: '有效期至', value: '2027/11/03' },
  ],
  note: '证书原件可向思达启航顾问索取核验。',
  until: '2027-11-04',
};

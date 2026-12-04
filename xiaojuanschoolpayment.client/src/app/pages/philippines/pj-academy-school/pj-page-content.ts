// Text and data of the PJ Academy Cebu page (Mactan Newtown campus), from the school's own files received 2026-12-04:
// the 2027 Adult ESL brochure and fee sheet, the 2027 Junior Camp brochure, the "2027 Winter Camp Program" sheet
// (WeChat), the SY2026 program and fee list, the 2027 holiday calendar and the school's photo folders (school Drive).
// Sources and open questions: docs/pj-academy-source-2026-12-04.md. The shared Philippine school template reads it
// through pj-page-profile.ts. Keep it pure data (no Angular, DOM or storage), so the WeChat mini program can reuse it.
// Never add the school's phone, address, website, social accounts or map link.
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
import type { PhCampCard, PhOfferCard, PhRoomProfile, PhVideoItem, PhVideoTab } from '../school-page/ph-school-profile';
import { SCHOOL_REFERENCE_NOTE } from '../school-page/school-reference-note';
import { PJ_DECEMBER_OFFER_ID, PJ_HOTEL_ROOM_ID, PJ_SINGLE_ROOM_ID, PJ_TWIN_ROOM_ID } from './pj-content-config';

/** Closes every content section once; the same line as on every Philippine school page. */
export const PJ_REFERENCE_NOTE = SCHOOL_REFERENCE_NOTE;

export const PJ_PAGE_TEXT = {
  heroLead: '宿务麦克坦岛Mactan Newtown里的语言学校，住宿在同一片新城区的公寓或Mercure酒店，走路上课。成人课程按3、4、8、12、16周的套餐报名，每天5–7节一对一为主；也办亲子营和青少年营。',
  advisorText: 'PJ Academy从2014年开始办英语营，宿务校区在麦克坦岛的Mactan Newtown：教室、学校餐厅、公寓和酒店都在同一片新城区，超市、药店和咖啡店走路几分钟。成人课程是整段套餐价，已含双人间公寓住宿，最少3周，只有3、4、8、12、16周的价格；想住单人间或酒店按周加价。课程以一对一为主，从每天5节一对一的基础课到7节的全一对一，也有斯巴达、雅思托福、商务和托业课程。带孩子的家庭可以看亲子营，独自参加的孩子看青少年营。',
  campusIntro: '学校、学校餐厅、公寓和Mercure酒店都在Mactan Newtown这片新城区里，走路可到；新城区有24小时保安（学校资料）。',
  galleryIntro: '按区域查看校园、教室、住宿、餐厅和周边设施；相册内用左右箭头或缩略图切换，点击主图可放大。',
  coursesIntro: '成人课程按学习目标分组，每门课下面是每天的课量；价格是含双人间公寓住宿的套餐价，只有3、4、8、12、16周。',
  roomsPhotoIntro: '点选住宿查看实景；成人套餐已含双人间公寓，单人间和酒店的加价见上方住宿表。La Victoria新公寓是亲子营可选的住宿。',
  finalCtaTitle: '想确认 PJ 的空位和报价？',
  finalCtaText: '告诉顾问入学日期、周数、同行人数和想住的房型；带孩子的家庭请一起告诉我们孩子的年龄，我们向学校确认营期和价格。',
} as const;

export const PJ_QUICK_INFO = [
  { icon: 'location_on', title: '宿务Mactan Newtown', text: '学校、餐厅和住宿在同一片新城区' },
  { icon: 'record_voice_over', title: '一对一为主', text: '成人课程每天5–7节一对一' },
  { icon: 'inventory_2', title: '整段套餐价', text: '3、4、8、12、16周，含双人间公寓' },
  { icon: 'hotel', title: '公寓或酒店', text: '单人间每周加70美元，酒店加195美元' },
  { icon: 'family_restroom', title: '亲子营和青少年营', text: '营期整包价，见报价下方的营期卡片' },
  { icon: 'restaurant', title: '学校餐厅', text: '周末不供早餐（成人套餐）' },
];

/** Key facts under the hero title (compact layout); what each area has is in PJ_CAMPUS_BUILDINGS. */
export const PJ_OVERVIEW_FACTS: ReadonlyArray<{ icon: string; label: string; value: string }> = [
  { icon: 'location_on', label: '位置', value: '菲律宾宿务麦克坦岛Mactan Newtown，学校资料：离宿务机场约15分钟' },
  { icon: 'menu_book', label: '课程', value: '基础英语、一对一加小组、全一对一、斯巴达、雅思托福、商务英语和托业；另有亲子营和青少年营' },
  { icon: 'event', label: '周数', value: '成人套餐最少3周，只有3、4、8、12、16周；到校先做分级测试' },
  { icon: 'bed', label: '住宿', value: 'Newtown公寓双人间（已含在套餐里）、公寓单人间，或Mercure酒店单人入住' },
  { icon: 'restaurant', label: '用餐', value: '在学校餐厅用餐；成人套餐周末不供早餐' },
  { icon: 'storefront', label: '周边', value: '学校资料：超市、药店和咖啡店步行约3分钟，新城区24小时保安' },
];

export const PJ_BASIC_INFO: BasicInfoRow[] = [
  { label: '学校', value: 'PJ Academy 宿务校区（Mactan Newtown）' },
  { label: '位置', value: '菲律宾宿务麦克坦岛' },
  { label: '办学', value: '2014年起在马尼拉办英语营，后开办宿务校区' },
  { label: '课程', value: '成人ESL、雅思托福、商务英语、托业；亲子营、青少年营' },
  { label: '住宿', value: 'Newtown公寓和Mercure酒店（校外，走路上课）' },
  { label: '其他校区', value: 'PJ在马尼拉Alabang另有校区；本页只介绍宿务校区' },
];

export const PJ_SUITABLE_FOR = [
  '想住在海边新城区、走路上课的成人',
  '想以一对一为主、每天5–7节的成人',
  '准备雅思、托福或托业的成人',
  '带孩子一起来学英语的家庭',
];

export const PJ_NOT_SUITABLE_FOR = [
  '只想读1–2周的成人（成人套餐最少3周）',
  '想按任意周数报名的学生（成人套餐只有3、4、8、12、16周）',
  '想住多人间压低预算的成人（成人套餐最低是双人间）',
];

export const PJ_CAMPUS_BUILDINGS: CampusBuildingCard[] = [
  { code: 'STUDY', title: '学校', icon: 'school', facilities: ['一对一教室和小组教室', '自习区和学生休息区', '前台和学生服务'] },
  { code: 'STAY', title: '住宿', icon: 'bed', facilities: ['Newtown公寓（One Pacific、One Manchester）', 'La Victoria新公寓（亲子营可选）', 'Mercure酒店'] },
  { code: 'LIFE', title: '生活', icon: 'restaurant', facilities: ['学校餐厅 Korea on the Plate', '儿童活动区'] },
  { code: 'AROUND', title: '新城区', icon: 'beach_access', facilities: ['超市、药店、咖啡店和餐厅', 'Newtown海滩和泳池区', '24小时保安'] },
];

const asset = (path: string) => `assets/pj-academy/${path}.jpg`;

/** Photos come only from PJ's own photo folders (school Drive) and match the labelled area or stay. */
export const PJ_GALLERY_IMAGES: GalleryImage[] = [
  { category: '校园', title: '学校大楼', description: 'PJ Academy在Mactan Newtown的校舍。', src: asset('campus/building') },
  { category: '校园', title: '前台', description: '学生服务前台。', src: asset('campus/reception') },
  { category: '校园', title: '学生休息区', description: '课间休息和聊天的地方。', src: asset('campus/lounge') },
  { category: '校园', title: '自习区', description: '可以自习和写作业的大厅。', src: asset('campus/study-hall') },
  { category: '校园', title: '窗边自习台', description: '靠窗的自习座位。', src: asset('campus/study-desks') },
  { category: '教室', title: '一对一课', description: '一对一上课。', src: asset('class/one-on-one-01') },
  { category: '教室', title: '一对一课', description: '和老师一对一练习。', src: asset('class/one-on-one-02') },
  { category: '教室', title: '一对一教室', description: '独立的一对一教学隔间。', src: asset('class/booths') },
  { category: '教室', title: '小组教室', description: '小组课教室。', src: asset('class/group-01') },
  { category: '教室', title: '小组教室', description: '小组课教室。', src: asset('class/group-02') },
  { category: '住宿', title: 'Newtown公寓双人间', description: '两张单独的床；楼栋和房间由学校分配。', src: asset('rooms/basic-bedroom') },
  { category: '住宿', title: 'Newtown公寓客厅', description: '公寓带客厅、厨房和卫浴。', src: asset('rooms/basic-living') },
  { category: '住宿', title: 'Newtown公寓厨房', description: '公寓厨房。', src: asset('rooms/basic-kitchen') },
  { category: '住宿', title: 'La Victoria新公寓', description: '亲子营可选的新公寓。', src: asset('rooms/lv-living') },
  { category: '住宿', title: 'Mercure酒店客房', description: '酒店客房示例，床型以酒店分配为准。', src: asset('rooms/hotel-classic-02') },
  { category: '住宿', title: 'Mercure酒店泳池', description: '酒店的户外泳池。', src: asset('rooms/hotel-pool') },
  { category: '餐厅', title: '学校餐厅', description: '学校餐厅Korea on the Plate。', src: asset('dining/restaurant') },
  { category: '餐厅', title: '餐厅', description: '用餐区。', src: asset('dining/hall') },
  { category: '餐厅', title: '自助餐', description: '餐食以自助形式供应，菜色以学校安排为准。', src: asset('dining/buffet-01') },
  { category: '餐厅', title: '自助餐', description: '自助餐台。', src: asset('dining/buffet-02') },
  { category: '餐厅', title: '取餐台', description: '餐厅取餐台。', src: asset('dining/counter') },
  { category: '设施', title: '儿童活动区', description: '学校的儿童活动区。', src: asset('kids/play-area-01') },
  { category: '设施', title: '儿童活动区', description: '学校的儿童活动区。', src: asset('kids/play-area-02') },
  { category: '设施', title: '儿童教室', description: '孩子上课和活动的教室。', src: asset('kids/kids-room') },
  { category: '设施', title: '儿童区', description: '学校的儿童区。', src: asset('kids/kids-zone') },
  { category: '设施', title: 'Newtown海滩', description: 'Mactan Newtown的海滩，进入按管理规定。', src: asset('area/beach') },
  { category: '设施', title: '海滩泳池', description: 'Newtown海滩旁的泳池区，进入按管理规定。', src: asset('area/beach-pool-01') },
  { category: '设施', title: '海滩泳池', description: 'Newtown海滩旁的泳池区。', src: asset('area/beach-pool-02') },
  { category: '设施', title: '海边步道', description: 'Newtown的海边。', src: asset('area/seafront') },
];

export const PJ_ALBUM_DESCRIPTIONS = {
  校园: '校舍、前台、休息区和自习区',
  教室: '一对一教室和小组教室',
  住宿: 'Newtown公寓、La Victoria新公寓和Mercure酒店',
  餐厅: '学校餐厅和自助餐',
  设施: '儿童活动区和Newtown海滩',
} as const;

const room = (file: string) => asset(`rooms/${file}`);

/**
 * The school files its residence photos by building (One Pacific / One Manchester, La Victoria) and the hotel's by
 * room; the adult package uses the Newtown residence or the hotel, La Victoria is a family-camp option without an
 * adult rate. The hotel's room photos show two beds, so they are labelled as examples, not as the single room.
 */
export const PJ_ROOM_PROFILES: PhRoomProfile[] = [
  {
    id: 'residence', label: 'Newtown公寓（双人间、单人间）', location: '校外',
    suitable: '成人套餐默认住这里，想要单人间的可按周加价',
    note: '公寓带客厅、厨房和卫浴；双人间是两人各一张床。楼栋、楼层和室友由学校分配。',
    highlights: ['双人间已含在成人套餐价里', '水电每周1,500比索、押金5,000比索，到校交'],
    rateIds: [PJ_TWIN_ROOM_ID, PJ_SINGLE_ROOM_ID],
    image: room('basic-bedroom'),
    gallery: ['basic-bedroom', 'basic-bedroom-02', 'basic-living', 'basic-living-02', 'basic-kitchen', 'basic-dining', 'basic-bath', 'basic-pool', 'basic-pool-02'].map(room),
    imageAlt: 'PJ Newtown公寓实景',
  },
  {
    id: 'hotel', label: 'Mercure酒店（单人入住）', location: '校外',
    suitable: '想住酒店、一人一间的成人',
    note: '学校资料：酒店走路到学校约1–2分钟。照片是酒店客房示例，床型以酒店分配为准；入住下午2点，不能延迟退房。',
    highlights: ['每人每周比套餐加195美元', '水电已含在房费里，押金按酒店规定'],
    rateIds: [PJ_HOTEL_ROOM_ID],
    image: room('hotel-classic-02'),
    gallery: ['hotel-classic-02', 'hotel-single-01', 'hotel-single-02', 'hotel-single-03', 'hotel-classic-01', 'hotel-pool', 'hotel-gym', 'hotel-beach'].map(room),
    imageAlt: 'PJ Mercure酒店客房示例',
  },
  {
    id: 'la-victoria', label: 'La Victoria新公寓（亲子营可选）', location: '校外',
    suitable: '参加亲子营、想住新公寓的家庭',
    note: '成人套餐没有这个住宿选项；亲子营价格见报价下方的营期卡片。',
    highlights: ['亲子营可选', '楼栋和房间由学校分配'],
    image: room('lv-living'),
    gallery: ['lv-living', 'lv-living-02', 'lv-bedroom', 'lv-bedroom-02', 'lv-kitchen', 'lv-bath', 'lv-lobby', 'lv-pool', 'lv-playground'].map(room),
    imageAlt: 'PJ La Victoria新公寓实景',
  },
];

export const PJ_DORM_RULES = [
  { title: '公寓费用', text: '住公寓的学生到校交水电费（每人每周1,500比索，超出部分另收）和押金5,000比索，退房时扣除损耗后退还。' },
  { title: '酒店', text: 'Mercure酒店的水电已含在房费里，押金按酒店规定；酒店不能延迟退房。' },
  { title: '用餐', text: '在学校餐厅用餐；成人套餐周末不供早餐，以学校安排为准。' },
];

/** The school's sample timetable (2027 Family Camp brochure): 50-minute periods; each course fills some of them. */
export const PJ_SCHEDULE: DailyScheduleRow[] = [
  { time: '07:30–08:55', activity: '早餐', kind: 'meal' },
  { time: '09:00–09:50', activity: '第1节', kind: 'class' },
  { time: '10:00–10:50', activity: '第2节', kind: 'class' },
  { time: '11:00–11:50', activity: '第3节', kind: 'class' },
  { time: '12:00–12:50', activity: '第4节', kind: 'class' },
  { time: '12:50–14:00', activity: '午餐和休息', kind: 'meal' },
  { time: '14:00–14:50', activity: '第5节', kind: 'class' },
  { time: '15:00–15:50', activity: '第6节', kind: 'class' },
  { time: '16:00–16:50', activity: '第7节', kind: 'class' },
  { time: '17:00–17:50', activity: '第8节', kind: 'class' },
  { time: '18:00–19:00', activity: '晚餐', kind: 'meal' },
  { time: '19:00–20:50', activity: '晚自习（可选）', kind: 'class' },
];

export const PJ_COURSE_GROUP_IDS = {
  oneOnOne: ['basic-esl', 'one-on-one-esl'],
  hybrid: ['intermediate-esl', 'sparta-esl'],
  exam: ['ielts-foundation', 'ielts-regular', 'ielts-advanced'],
  business: ['business-english', 'esl-toeic', 'toeic-intensive'],
} as const;

const ALL_COURSE_IDS = Object.values(PJ_COURSE_GROUP_IDS).flat();

export const PJ_COURSE_DETAIL_GUIDES: CourseDetailGuide[] = [
  {
    icon: 'tune',
    title: 'PJ成人课程怎么上',
    subtitle: '一对一为主',
    courseIds: ALL_COURSE_IDS,
    facts: [
      { label: '分级', value: '到校先做分级测试，再由学校安排老师和课表' },
      { label: '套餐周数', value: '3、4、8、12、16周，最少3周' },
      { label: '小组课', value: '同一水平的小组开不成时，学校改为一对一授课' },
      { label: '晚自习', value: '可选，有老师在场' },
    ],
    points: ['课本和上课内容按分级结果和所选课程安排，以学校实际安排为准。'],
  },
  {
    icon: 'fact_check',
    title: '雅思和托福',
    subtitle: '基础、常规、强化',
    courseIds: [...PJ_COURSE_GROUP_IDS.exam],
    facts: [
      { label: '基础', value: '每天6节一对一 + 2节技能课' },
      { label: '常规和强化', value: '在基础课的组合上加针对练习、写作或模考反馈' },
    ],
    points: ['常规和强化课的每天课时，以学校安排为准；考试报名费不含在套餐里。'],
  },
  {
    icon: 'work',
    title: '商务英语和托业',
    subtitle: '工作和考试',
    courseIds: [...PJ_COURSE_GROUP_IDS.business],
    facts: [
      { label: '商务英语', value: '每天6节一对一 + 1节技能课' },
      { label: '托业强化', value: '每天6节托业课，另有作文反馈和词汇练习' },
      { label: 'ESL托业', value: '学校没有列出每天课时，以学校安排为准' },
    ],
    points: ['商务英语和ESL托业是同一个价格。'],
  },
];

export const PJ_PRACTICAL_GUIDES: CampusPracticalGuide[] = [
  {
    icon: 'login',
    eyebrow: 'ARRIVAL',
    title: '入住与离校',
    facts: [
      { label: '公寓', value: '下午3点后入住，中午12点前退房' },
      { label: '酒店', value: '下午2点后入住，不能延迟退房' },
      { label: '午夜后抵达', value: '住宿从前一天算起' },
      { label: '接送机', value: '成人套餐含接机和送机各一次' },
    ],
    note: '需要提前到或晚走的，请先向顾问确认费用和空房。',
  },
  {
    icon: 'storefront',
    eyebrow: 'DAILY LIFE',
    title: '用餐与生活',
    facts: [
      { label: '用餐', value: '学校餐厅Korea on the Plate；成人套餐周末不供早餐' },
      { label: '周边', value: '学校资料：超市、药店、咖啡店和餐厅步行约3分钟' },
      { label: '班车', value: '自愿选择，每人每周500比索' },
    ],
    note: '以上是学校的一般安排，可能调整，以学校通知为准。',
  },
];

/** The school's 2027 holiday calendar, every listed day as written; the template adds each weekday. (C): 待定. */
export const PJ_HOLIDAY_CALENDARS: HolidayCalendar[] = [
  {
    year: 2027,
    label: '规划2027年入学时优先查看',
    months: [
      { month: 1, holidays: [{ day: '1日', name: '元旦' }] },
      {
        month: 3,
        holidays: [
          { day: '10日', name: '开斋节', provisional: true },
          { day: '26日', name: '耶稣受难日' },
        ],
      },
      { month: 4, holidays: [{ day: '9日', name: '勇士日' }] },
      {
        month: 5,
        holidays: [
          { day: '1日', name: '劳动节' },
          { day: '17日', name: '宰牲节', provisional: true },
        ],
      },
      { month: 6, holidays: [{ day: '12日', name: '独立日' }] },
      { month: 8, holidays: [{ day: '30日', name: '国家英雄日' }] },
      { month: 9, holidays: [{ day: '9日', name: '奥斯梅尼亚日' }] },
      {
        month: 11,
        holidays: [
          { day: '1日', name: '万圣节' },
          { day: '30日', name: '博尼法西奥日' },
        ],
      },
      {
        month: 12,
        holidays: [
          { day: '25日', name: '圣诞节' },
          { day: '31日', name: '除夕' },
        ],
      },
    ],
  },
];

export const PJ_HOLIDAY_FOOTNOTE = '开斋节和宰牲节学校标注为待定，以政府公布为准；学校说明假日可能按政府公告或学校决定调整。学校的旺季从7月5日（暑期）和12月20日（寒假）开始。';

/**
 * The school's own videos from its Drive folder (2026-12-04), kept whole with their sound: Chinese subtitles under the
 * school's English captions, shop phone numbers and QR codes along the Newtown walk mosaicked, iPhone HDR clips
 * converted to standard colour. Sources and checks: docs/agents/schools/pj.md.
 */
const pjVideo = (slug: string, shape: PhVideoItem['shape'], duration: string, title: string, text: string): PhVideoItem => ({
  title, text, duration, shape,
  src: `/assets/pj-academy/videos/${slug}.mp4`,
  poster: `/assets/pj-academy/videos/poster-${slug}.jpg`,
});

export const PJ_VIDEO_TABS: PhVideoTab[] = [
  {
    label: '校园视频', icon: 'videocam',
    items: [
      pjVideo('campus-tour', 'tall', '3:26', 'PJ宿务校区参观', '学校老师带你看大厅、We-Kids幼儿英语中心、一对一和小组教室，英语讲解，中文字幕，以学校实际安排为准。'),
      pjVideo('newtown-walk', 'wide', '7:25', 'Mactan Newtown周边步行', '从Newtown正门走到学校、餐厅和学员公寓，沿路有超市、药店、换汇处和海滩，英语讲解，中文字幕，以学校实际安排为准。'),
    ],
  },
  {
    label: '住宿视频', icon: 'videocam',
    items: [pjVideo('residence-tour', 'wide', '3:48', '学员公寓与周边设施', '学员公寓（含La Victoria）、咖啡馆、餐厅、楼内诊所和Newtown海滩，英语讲解，中文字幕，以学校实际安排为准。')],
  },
  {
    label: '幼儿课堂', icon: 'videocam',
    items: [
      pjVideo('kinder-class-1', 'tall', '0:30', 'We-Kids幼儿课堂（一）', 'We-Kids幼儿英语中心的手工、烘焙和字母课，背景音乐，无讲解，以学校实际安排为准。'),
      pjVideo('kinder-class-2', 'tall', '0:51', 'We-Kids幼儿课堂（二）', 'We-Kids幼儿英语中心的上课、练习和美术活动，背景音乐，无讲解，以学校实际安排为准。'),
    ],
  },
];

export const PJ_FAQS: FaqItem[] = [
  { question: '网页报价按哪份价格？', answer: '按学校2027年成人ESL套餐价：只有3、4、8、12、16周，每个周数是整段价格，已含注册费和双人间公寓住宿；单人间每人每周加70美元，Mercure酒店单人入住每人每周加195美元。' },
  { question: '为什么不能选5周或10周？', answer: '学校的成人套餐只公布了3、4、8、12、16周的价格。想读其他周数的，请先联系顾问向学校确认。' },
  { question: '到校要交哪些费用？', answer: 'SSP学习许可和E-Card 11,800比索；住公寓的交水电费每人每周1,500比索（超出另收）和押金5,000比索；按签证需要续签和办ACR I-Card。学校的4周例子：11,800 + 6,000 + 5,000 = 22,800比索。班车自愿，每周500比索。' },
  { question: '亲子营和青少年营怎么报价？', answer: '营期是整包价，见报价下方的营期卡片；网页报价器只算成人课程。请把孩子年龄、同行大人人数、周数和想住的房型告诉顾问，由顾问向学校确认营期和空位。' },
  { question: '页面上的报价包含全部费用吗？', answer: '学校费用（套餐价和住宿加价）与到校学杂费分开列出，不相加。机票、保险、考试报名费、额外课程、活动和个人花费另付。' },
  { question: '思达启航会协助签证和入境吗？', answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续，你只需要按顾问指引准备个人资料。' },
];

export const PJ_FINAL_CTA_BADGES = ['免费选校建议', '确认空位和价格', '签证与入境协助'];

/**
 * The school's December offer ("2027 Winter Camp Program" sheet, received 2026-12-04): a start on 2026-12-07 halves
 * the tuition; the school then confirmed it covers family-camp students too. The sheet gives no tuition share of the
 * packages, so the quote does not calculate it; the card hides itself on the start day.
 */
export const PJ_OFFERS: PhOfferCard[] = [
  {
    icon: 'percent', title: '2026年12月7日开课', amount: '套餐价5折',
    text: '12月6日（周日）到校、7日开课的成人学员和亲子营学员都可以参加；需在学校指定平台写2次评价，并拍至少1个采访视频。',
    detail: '成人按套餐价（课程和住宿）5折，报价器选12月6日到校会自动减去；亲子营按营费5折。到校学杂费不打折。',
    until: '2026-12-07',
    promotionIds: [PJ_DECEMBER_OFFER_ID],
  },
];

const FAMILY_FACTS_COMMON = [
  { label: '孩子的课', value: '每天4小时一对一 + 3小时小组课 + 1小时词汇自习；晚间课可选' },
  { label: '营费已含', value: '住宿、三餐、接送机，以及注册费、SSP等学校列出的到校费用（水电有用量上限）' },
  { label: '另付', value: '机票、保险、活动和额外课程' },
  { label: '加一位大人', value: '每4周加1,500美元（如2大1小 = 1大1小价格 + 1,500美元）' },
];

/**
 * Family and junior camps after the quote: fixed periods and all-in prices the calculator does not work out. Winter
 * family camps: the "2027 Winter Camp Program" sheet (2026-12-04, newer than the family brochure, whose prices differ);
 * junior camp: the 2027 Junior Camp brochure; December family camp: the SY2026 off-season table.
 */
export const PJ_CAMPS: PhCampCard[] = [
  {
    title: '2027寒假亲子营（家长不上课）',
    badge: '1–2月旺季',
    dates: '2周营：1/4–1/15、1/11–1/22、1/24–2/5、2/8–2/19；3周营：1/4–1/22、1/11–2/5、1/24–2/19、2/8–2/28（学校资料原文）；公寓只有4周价格',
    price: '每个家庭 2,900美元起（酒店2周，1大1小）',
    facts: [
      { label: 'Newtown公寓 4周', value: '1大1小4,900、1大2小6,900、1大3小8,900、1大4小10,900美元' },
      { label: 'La Victoria公寓 4周', value: '1大1小5,200、1大2小7,200、1大3小9,200、1大4小11,200美元' },
      { label: 'Mercure酒店 2／3／4周', value: '1大1小2,900／3,900／4,900；1大2小3,900／5,500／6,900；1大3小（两间）4,900／7,000／8,900美元' },
      ...FAMILY_FACTS_COMMON,
    ],
    image: asset('kids/play-area-01'),
    imageAlt: 'PJ儿童活动区',
    until: '2027-02-08',
  },
  {
    title: '2027寒假亲子营（家长一起上课）',
    badge: '1–2月旺季',
    dates: '营期同上；家长每天2小时一对一 + 2小时小组课',
    price: '每个家庭 3,100美元起（酒店2周，1大1小）',
    facts: [
      { label: 'Newtown公寓 4周', value: '1大1小5,300、1大2小7,300、1大3小9,300、1大4小11,300美元' },
      { label: 'La Victoria公寓 4周', value: '1大1小5,600、1大2小7,600、1大3小9,600、1大4小11,600美元' },
      { label: 'Mercure酒店 2／3／4周', value: '1大1小3,100／4,200／5,300；1大2小4,100／5,800／7,300；1大3小（两间）5,100／7,300／9,300美元' },
      { label: '家庭组合', value: '学校说明：1大2小和2大1小同价' },
      ...FAMILY_FACTS_COMMON.filter(fact => fact.label !== '加一位大人'),
    ],
    image: asset('kids/kids-room'),
    imageAlt: 'PJ儿童教室',
    until: '2027-02-08',
  },
  {
    title: '2026年12月淡季亲子营',
    badge: '12月开课',
    dates: '淡季到12月第三周；跨进旺季的日期只能按全包套餐，请先向顾问确认',
    price: '2人2周 1,900美元起',
    facts: [
      { label: '2人（如1大1小）', value: '2周1,900、3周2,400、4周2,900美元' },
      { label: '3人', value: '2周2,900、3周3,400、4周3,900美元' },
      { label: '4人', value: '2周3,900、3周4,400、4周4,900美元' },
      { label: '住宿', value: 'Newtown公寓；换La Victoria新公寓每周加75美元' },
      { label: '孩子的课', value: '每天5–7小时一对一 + 1–2小时小组课 + 1节词汇自习' },
      { label: '另付', value: '到校学杂费、家长上课、机票和保险' },
    ],
    image: asset('kids/play-area-02'),
    imageAlt: 'PJ儿童活动区',
    until: '2026-12-20',
  },
  {
    title: '青少年营（孩子独自参加）',
    badge: '学生独自参加',
    dates: '营期请向顾问确认',
    price: '4周 2,900美元',
    facts: [
      { label: '价格', value: '4周2,900、6周4,100、8周5,000、12周7,100美元' },
      { label: '住宿', value: 'Newtown公寓，4名学生一间，由老师同住照看' },
      { label: '课程', value: '一对一、小组课和晚自习；入营和结业测试并给家长报告' },
      { label: '营费已含', value: '住宿、三餐和点心、接送机，以及注册费、SSP等学校列出的到校费用' },
      { label: '另付', value: '机票、保险、个人花费、WEG费用（孩子独自入境时）、额外活动和课程' },
    ],
    image: asset('kids/kids-zone'),
    imageAlt: 'PJ儿童区',
  },
];

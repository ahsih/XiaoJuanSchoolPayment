// Text and data of the WE Academy Iloilo page, from the school's 2026~2027 price list, its 2026 regulations, the new
// Chinese brochure and its 2027 calendar (received 2026-12-01; see docs/we-iloilo-source-2026-12-01.md). The shared
// Philippine school template reads it through we-iloilo-page-profile.ts. Keep it pure data (no Angular, DOM or
// storage), so the WeChat mini program can reuse it. Never add the school's phone, address, website, social accounts
// or bank details. Not the separate Clark WE Academy (we-school/).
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
import type { PhOfferCard, PhRoomProfile } from '../school-page/ph-school-profile';
import { SCHOOL_REFERENCE_NOTE } from '../school-page/school-reference-note';

/** Closes every content section once; the same line as on every Philippine school page. */
export const WE_ILOILO_REFERENCE_NOTE = SCHOOL_REFERENCE_NOTE;

export const WE_ILOILO_PAGE_TEXT = {
  heroLead: '伊洛伊洛市 Jaro 区的语言学校，2003年成立，学校旁边就有雅思官方机考考点；综合英语、托业、商务、雅思和亲子课程都在一栋教学宿舍楼里。',
  advisorText: 'WE 开设雅思课程，学校旁边就有雅思官方机考考点；雅思课程每读满8周含1次官方考试，官方考试在学生报名的考点参加。综合英语分 A 到 D 四档，按每天一对一和小组课的多少来选；周一至周四晚上另有2节免费晚间课。学校步行几分钟就到商场，生活方便，城市游客少，适合想安心学习、预算有限的学生。',
  campusIntro: '教室、宿舍、餐厅、自习室、健身房和室内泳池都在同一栋楼里。',
  galleryIntro: '按区域查看校园、教室、住宿、餐厅和设施；相册内用左右箭头或缩略图切换，点击主图可放大。',
  coursesIntro: '按学习目标分组，每门课下面是每天的课时；点开可看适合人群和说明。每节课50分钟，课间休息10分钟。',
  roomsPhotoIntro: '点选房型查看实景；各房型价格见上方住宿费表。',
  finalCtaTitle: '想确认 WE 的空房和入学日期？',
  finalCtaText: '告诉顾问你的入学日期、周数和想住的房型，我们帮你确认房间并做一份完整报价。',
} as const;

export const WE_ILOILO_QUICK_INFO = [
  { icon: 'location_on', title: '伊洛伊洛 Jaro 区', text: '步行约3分钟到 Robinsons 商场' },
  { icon: 'history_edu', title: '2003年成立', text: '学校旁边有雅思官方机考考点' },
  { icon: 'school', title: '每节50分钟', text: '一对一和小组课；周一至周四2节免费晚间课' },
  { icon: 'workspace_premium', title: '雅思含官方考试', text: '每读满8周含1次官方雅思考试' },
  { icon: 'bed', title: '单人间到家庭房', text: '含一日三餐' },
  { icon: 'pool', title: '室内泳池和健身房', text: '课后在楼里就能运动' },
];

/** Key facts under the hero title (compact layout); what each area has is in WE_ILOILO_CAMPUS_BUILDINGS. */
export const WE_ILOILO_OVERVIEW_FACTS: ReadonlyArray<{ icon: string; label: string; value: string }> = [
  { icon: 'location_on', label: '位置', value: '菲律宾班乃岛伊洛伊洛市 Jaro 区；步行约3分钟到 Robinsons，约5分钟到 SM Hypermarket，约20分钟到 SM City' },
  { icon: 'history_edu', label: '学校', value: '2003年成立；学校旁边有雅思官方机考考点' },
  { icon: 'menu_book', label: '课程', value: '综合英语 A–D、托业、商务英语、雅思，以及青少年和陪读家长课程' },
  { icon: 'schedule', label: '课时', value: '每节50分钟；周一至周四17:30–19:00另有2节免费晚间课' },
  { icon: 'bed', label: '住宿', value: '校内单人间、双人间、三人间和家庭房，含一日三餐' },
  { icon: 'event', label: '入学', value: '每周日入住，课程结束后的周六退房' },
];

export const WE_ILOILO_BASIC_INFO: BasicInfoRow[] = [
  { label: '学校', value: 'WE Academy（伊洛伊洛）' },
  { label: '位置', value: '菲律宾伊洛伊洛市 Jaro 区' },
  { label: '成立', value: '2003年' },
  { label: '考点', value: '学校旁边有雅思官方机考考点' },
  { label: '课程', value: '综合英语 A–D、托业、商务英语、雅思、青少年和陪读家长课程' },
  { label: '住宿', value: '校内单人间、双人间、三人间和家庭房' },
  { label: '入学', value: '每周日入住' },
];

export const WE_ILOILO_SUITABLE_FOR = [
  '准备雅思考试的学生',
  '想在安静城市专心学英语、控制预算的成人',
  '想按每天一对一课多少灵活选课的学生',
  '带孩子游学、家长也想一起上课的家庭',
];

export const WE_ILOILO_NOT_SUITABLE_FOR = [
  '想住海边或热闹大城市的学生（伊洛伊洛游客较少）',
  '不想守门禁和校内说英语规定的学生：平日门禁22:00，校内8:00–17:00须说英语',
];

export const WE_ILOILO_CAMPUS_BUILDINGS: CampusBuildingCard[] = [
  { code: 'STUDY', title: '教学区', icon: 'school', facilities: ['一对一教室和小组教室', '自习室和图书馆', '可开讲座和活动的大厅'] },
  { code: 'DORM', title: '宿舍', icon: 'bed', facilities: ['单人间、双人间、三人间和家庭房', '含一日三餐'] },
  { code: 'LIFE', title: '运动设施', icon: 'pool', facilities: ['室内泳池', '两间健身房'] },
  { code: 'DINING', title: '餐厅', icon: 'restaurant', facilities: ['学生餐厅，一日三餐', '一楼咖啡厅'] },
];

const media = (file: string) => `assets/we-iloilo/${file}.webp`;

/** WE's own photos only (its website and the brochure); each matches its label. Room photos are from 2020. */
export const WE_ILOILO_GALLERY_IMAGES: GalleryImage[] = [
  { category: '校园', title: 'WE教学宿舍楼', description: '教室、宿舍、餐厅和运动设施都在这栋楼里。', src: media('campus-building-1') },
  { category: '校园', title: '从街上看学校', description: '学校位于伊洛伊洛市 Jaro 区。', src: media('campus-building-2') },
  { category: '校园', title: 'WE老师', description: '老师在学校门口合影。', src: media('teachers') },
  { category: '校园', title: '夏季派对（2025年）', description: '学校在大厅举办的活动。', src: media('party-1') },
  { category: '校园', title: '万圣节派对（2022年）', description: '学校在大厅举办的节日活动。', src: media('party-halloween') },
  { category: '教室', title: '一对一课', description: '老师和学生面对面上课。', src: media('classroom-1to1-1') },
  { category: '教室', title: '一对一课', description: '一对一教室。', src: media('classroom-1to1-2') },
  { category: '教室', title: '小组课', description: '玻璃隔间里的小组课。', src: media('classroom-group-1') },
  { category: '教室', title: '小组课', description: '玻璃隔间里的小组课。', src: media('classroom-group-2') },
  { category: '教室', title: '小组课', description: '小组课堂讨论。', src: media('classroom-small-group-1') },
  { category: '教室', title: '小组课', description: '小组课堂讨论。', src: media('classroom-small-group-2') },
  { category: '教室', title: '大厅里的团体课', description: '在大厅上的团体课。', src: media('classroom-hall-group') },
  { category: '教室', title: '每月测试', description: '学生在大厅参加每月测试。', src: media('monthly-test-hall') },
  { category: '教室', title: '分级测试', description: '在大厅参加分级测试。', src: media('level-test-1') },
  { category: '教室', title: '分级测试', description: '在大厅参加分级测试。', src: media('level-test-2') },
  { category: '教室', title: '口语测试', description: '一对一口语测试。', src: media('level-test-speaking') },
  { category: '住宿', title: '单人间', description: '一人一间。', src: media('room-single-1') },
  { category: '住宿', title: '单人间卫生间和衣柜', description: '单人间房内的淋浴间、卫生间和衣柜。', src: media('room-bathroom') },
  { category: '住宿', title: '双人间', description: '两人一间。', src: media('room-double-1') },
  { category: '住宿', title: '双人间', description: '两人一间。', src: media('room-double-2') },
  { category: '住宿', title: '三人间', description: '三人一间。', src: media('room-triple-1') },
  { category: '住宿', title: '三人间', description: '三人一间。', src: media('room-triple-2') },
  { category: '住宿', title: '三人间', description: '三人一间。', src: media('room-triple-3') },
  { category: '餐厅', title: '学生餐', description: '每天的菜色会更换。', src: media('meal-1') },
  { category: '餐厅', title: '学生餐', description: '每天的菜色会更换。', src: media('meal-2') },
  { category: '餐厅', title: '学生餐', description: '每天的菜色会更换。', src: media('meal-3') },
  { category: '餐厅', title: '活动自助餐', description: '学校活动时的自助餐。', src: media('party-buffet') },
  { category: '设施', title: '教材书架', description: '学校的教材，按课程购买。', src: media('textbook-library') },
  { category: '设施', title: '洗衣房', description: '洗衣机和烘干机，到办公室买洗衣卡使用。', src: media('laundry') },
];

/**
 * Videos from WE's own channels (H.264 with posters in public/assets/we-iloilo/videos/). Each title carries its year.
 */
export interface WeIloiloVideo {
  name: string;
  title: string;
  description: string;
  duration: string;
  orientation: 'landscape' | 'portrait';
  /** Hero album group. */
  topic: '校园' | '活动' | '抵达';
}

export const weIloiloVideoSrc = (video: WeIloiloVideo) => `/assets/we-iloilo/videos/${video.name}.mp4`;
export const weIloiloVideoPoster = (video: WeIloiloVideo) => `/assets/we-iloilo/videos/${video.name}.jpg`;

export const WE_ILOILO_VIDEOS: WeIloiloVideo[] = [
  {
    name: 'campus-tour', title: '学校介绍（2020年）', duration: '3:21', orientation: 'landscape', topic: '校园',
    description: '学校自己拍的介绍片：教学楼、教室、宿舍、餐厅、泳池和健身房；片中的开放时间以学校当期安排为准。',
  },
  {
    name: 'zumba', title: '尊巴舞活动（2023年）', duration: '1:18', orientation: 'landscape', topic: '活动',
    description: '老师和学生一起跳尊巴舞。',
  },
  {
    name: 'spelling-contest-2022', title: '拼字比赛（2022年7月）', duration: '1:50', orientation: 'landscape', topic: '活动',
    description: '老师念出单词释义，各组写下答案举牌，在学校大厅进行。',
  },
  {
    name: 'folk-dance-2020', title: '菲律宾民族舞表演（2020年2月）', duration: '2:11', orientation: 'landscape', topic: '活动',
    description: '拼字比赛当天，在大厅表演的菲律宾传统舞蹈。',
  },
  {
    name: 'christmas-skit-2019', title: '圣诞派对短剧（2019年12月）', duration: '3:18', orientation: 'landscape', topic: '活动',
    description: '学生在圣诞派对上表演的英语短剧和朗诵。',
  },
  {
    name: 'airport-pickup-2022', title: '伊洛伊洛机场接机（2022年）', duration: '1:10', orientation: 'landscape', topic: '抵达',
    description: '伊洛伊洛机场和接机等候区，学校工作人员接到新生；接机安排以学校当期安排为准。',
  },
];

export const WE_ILOILO_ALBUM_DESCRIPTIONS = {
  校园: '教学宿舍楼与大厅',
  教室: '一对一教室与小组教室',
  住宿: '宿舍房间',
  餐厅: '学生餐厅与三餐',
  设施: '泳池、健身房与自习室',
} as const;

const ROOM_SERVICE = '含一日三餐；水电和洗衣另付';
const roomProfile = (id: string, label: string, code: string, files: string[], suitable: string, note: string): PhRoomProfile => ({
  id, label, bookingCode: code, location: '校内', service: ROOM_SERVICE, suitable, note,
  image: media(files[0]), gallery: files.map(media), imageAlt: `WE伊洛伊洛${label}实景`,
});

/** Photos only where WE's own posts name the room type (2020). The family room has no photo. */
export const WE_ILOILO_ROOM_PROFILES: PhRoomProfile[] = [
  roomProfile('single', '单人间', 'WE-1', ['room-single-1', 'room-bathroom'], '重视隐私、长期学习的成人', '一人一间，房内有卫生间。'),
  roomProfile('double', '双人间', 'WE-2', ['room-double-1', 'room-double-2'], '朋友同行或想兼顾预算的学生', '两人一间。'),
  roomProfile('triple', '三人间', 'WE-3', ['room-triple-1', 'room-triple-2', 'room-triple-3'], '预算优先的学生', '三人一间。'),
];

/** A reference day: the school arranges the actual classes after the level test on arrival. */
export const WE_ILOILO_SCHEDULE_WEEKDAY: DailyScheduleRow[] = [
  { time: '07:00–07:50', activity: '早餐', kind: 'meal' },
  { time: '08:00–08:50', activity: '第1节（例如一对一写作）', kind: 'class' },
  { time: '09:00–09:50', activity: '第2节（例如一对一口语）', kind: 'class' },
  { time: '10:00–10:50', activity: '第3节（例如一对一阅读）', kind: 'class' },
  { time: '11:00–11:50', activity: '第4节（例如一对一听力）', kind: 'class' },
  { time: '11:50–13:00', activity: '午餐', kind: 'meal' },
  { time: '13:00–13:50', activity: '第5节（例如小组语法课）', kind: 'class' },
  { time: '14:00–14:50', activity: '第6节（例如小组词汇课）', kind: 'class' },
  { time: '15:00–15:50', activity: '第7节（ESL D）或自习', kind: 'class' },
  { time: '16:50–18:00', activity: '晚餐', kind: 'meal' },
  { time: '17:30–19:00', activity: '免费晚间课2节（每节45分钟），不上课的学生在自习室自习', kind: 'activity' },
];

export const WE_ILOILO_SCHEDULE_FRIDAY: DailyScheduleRow[] = [
  ...WE_ILOILO_SCHEDULE_WEEKDAY.slice(0, 10),
  { time: '17:30起', activity: '周五没有晚间课，自由安排', kind: 'free' },
];

export const WE_ILOILO_COURSE_DETAIL_GUIDES: CourseDetailGuide[] = [
  {
    icon: 'workspace_premium',
    title: '雅思课程与官方考点',
    subtitle: '至少4周 · 每读满8周含1次官方雅思考试',
    courseIds: ['ielts'],
    facts: [
      { label: '考点', value: '学校旁边就有雅思官方机考考点；官方考试在学生报名的考点参加' },
      { label: '官方考试', value: '读8周含1次、16周含2次、24周含3次' },
    ],
    points: ['官方考试的日期、名额和地点按学生报名的考点安排，报名时由顾问确认。'],
  },
  {
    icon: 'business_center',
    title: '托业与商务英语',
    subtitle: '每天4节一对一 + 2节小组课',
    courseIds: ['toeic', 'business'],
    facts: [
      { label: '商务英语', value: '每月2次简报练习（周五）；练习职场沟通、商务写作、简报和面试' },
    ],
    points: [],
  },
  {
    icon: 'family_restroom',
    title: '青少年与陪读家长',
    subtitle: '孩子和家长分别报课',
    courseIds: ['junior', 'guardian'],
    facts: [
      { label: '青少年', value: '每天6节一对一；成人也可报名' },
      { label: '陪读家长', value: '每天3节一对一，可搭配双人间、三人间或家庭房' },
      { label: '晚间课', value: '有家长陪同的孩子可自行决定是否参加晚间课或自习' },
    ],
    points: [],
  },
  {
    icon: 'tune',
    title: '加课与换课',
    subtitle: '所有课程通用',
    facts: [
      { label: '加一节一对一', value: '每4周7,000比索' },
      { label: '加一节小组课', value: '每4周5,000比索' },
      { label: '小组课改一对一', value: '每节每4周5,000比索；一对一改小组课不收费' },
      { label: '换课', value: '每周五13:00起到二楼办公室申请，先申请先安排；可以改课程或减少课时，但不退费' },
    ],
    points: [
      '入学后按分级测试安排老师，2周内不换老师；每月1次分级测试，没参加的4周内不能换课。',
      '因个人原因缺课不补课；病假超过5天可与老师协调补课。迟到超过5分钟按缺席计。',
    ],
  },
];

export const WE_ILOILO_PRACTICAL_GUIDES: CampusPracticalGuide[] = [
  {
    icon: 'flight_land',
    eyebrow: 'ARRIVAL',
    title: '抵达与离校',
    facts: [
      { label: '入住', value: '每周日入住，课程结束后的周六退房' },
      { label: '接机', value: '伊洛伊洛机场接机免费；入学日期和航班确定后，由顾问告诉学校' },
      { label: '卡利博机场', value: '学校接机1人4,000比索；2人每人2,000比索，3人每人1,500比索，4人及以上每人1,000比索' },
      { label: '送机', value: '需要学校安排送机时，提前1周告诉学校日期和时间' },
      { label: '提前结业', value: '至少提前2周告诉学校' },
    ],
    note: '入境和签证材料由思达启航顾问逐项帮你核对；eTravel入境登记也由顾问协助填写。',
  },
  {
    icon: 'restaurant',
    eyebrow: 'MEALS & DORM',
    title: '用餐与宿舍',
    facts: [
      { label: '三餐', value: '早餐07:00–07:50，午餐11:50–13:00，晚餐16:50–18:00（以学校实际安排为准）' },
      { label: '洗衣', value: '每次150比索（5公斤），每多1公斤加30比索；一般每周一、三、四8:00–17:00到办公室买洗衣卡。金额仅供参考，以到校后学校实际收费为准' },
      { label: '水电', value: '电费按电表收取，即使用电少也有基本电费；水费每4周500比索' },
      { label: '其他', value: '能否在房内做饭以学校当期规定为准（可用一楼咖啡厅）；卫生纸、洗发水等个人用品自备；钥匙遗失补办300比索' },
    ],
    note: '贵重物品请自己保管好，可以交管理人员代为保管。',
  },
  {
    icon: 'rule',
    eyebrow: 'SCHOOL RULES',
    title: '校规要点',
    facts: [
      { label: '说英语', value: '平日8:00–17:00校内须说英语，违者每次罚20比索' },
      { label: '门禁', value: '第二天有课：22:00–06:00；第二天没课：00:00–06:00，门禁期间校门上锁' },
      { label: '外出', value: '出校门把学生证放一楼盒子里并签名，回校取回' },
      { label: '吸烟', value: '只能在指定吸烟区，室内吸烟第一次罚3,000比索' },
      { label: '宿舍', value: '晚上9点后不能进入他人房间；禁止进入异性宿舍楼层' },
    ],
    note: '违反门禁、吸烟、饮酒等规定会受处罚甚至被退学（退学不退费）；完整校规报名时顾问会发给你。',
  },
  {
    icon: 'beach_access',
    eyebrow: 'AROUND',
    title: '周边与周末',
    facts: [
      { label: '购物', value: '步行约3分钟到 Robinsons，约5分钟到 SM Hypermarket，约15分钟到 Festive Walk Mall，约20分钟到 SM City' },
      { label: '市区', value: 'Jaro 广场和大教堂、Molo 老街区和教堂，可尝 Pancit Molo 等当地美食' },
      { label: '周末', value: '坐船去吉马拉斯岛（芒果岛）；每年1月有迪纳央节（Dinagyang）' },
    ],
    note: '学校组织的团体出游以外，个人旅行自行负责，因旅行缺的课不补。',
  },
];

/**
 * WE's 2027 calendar: public holidays and the school's Saturday make-up class days. Holidays on a Saturday or Sunday
 * are listed as the school gives them; a substitute holiday may follow.
 */
export const WE_ILOILO_HOLIDAY_CALENDARS: HolidayCalendar[] = [
  {
    year: 2027,
    label: '规划2027年入学时优先查看',
    months: [
      { month: 1, holidays: [{ day: '1日', name: '元旦' }, { day: '9日', name: '周六补课日' }] },
      { month: 2, holidays: [{ day: '6日', name: '春节（周六）' }] },
      {
        month: 3,
        holidays: [
          { day: '10日', name: '开斋节', provisional: true },
          { day: '13日', name: '周六补课日' },
          { day: '25日', name: '濯足节' },
          { day: '26日', name: '耶稣受难日' },
        ],
      },
      { month: 4, holidays: [{ day: '9日', name: '勇士日' }] },
      { month: 5, holidays: [{ day: '1日', name: '劳动节（周六）' }, { day: '16日', name: '宰牲节（周日）', provisional: true }] },
      { month: 6, holidays: [{ day: '12日', name: '独立日（周六）' }] },
      { month: 8, holidays: [{ day: '21日', name: '尼诺伊·阿基诺纪念日（周六）' }, { day: '30日', name: '国家英雄日' }] },
      { month: 11, holidays: [{ day: '1日', name: '诸圣节' }, { day: '30日', name: '博尼法西奥日' }] },
      {
        month: 12,
        holidays: [
          { day: '8日', name: '圣母无染原罪瞻礼' },
          { day: '11日、18日', name: '周六补课日' },
          { day: '24日', name: '平安夜' },
          { day: '30日', name: '黎刹日' },
          { day: '31日', name: '除夕' },
        ],
      },
    ],
  },
];
export const WE_ILOILO_HOLIDAY_FOOTNOTE = '公共假期停课，课时明显不足时学校在周六补课。开斋节、宰牲节日期待官方确认；假期适逢周末时可能另有补假，以学校当期通知为准。每月另有1次分级测试。';

export const WE_ILOILO_FAQS: FaqItem[] = [
  { question: '伊洛伊洛是什么样的城市？', answer: '伊洛伊洛在菲律宾班乃岛，是西米沙鄢地区的老城，2023年加入联合国教科文组织创意城市网络（美食之都）。游客较少、生活节奏慢；WE 在 Jaro 区，步行几分钟就到商场。' },
  { question: 'WE 适合准备雅思吗？', answer: '适合。学校旁边就有雅思官方机考考点；雅思课程每天4节一对一和2节小组课，每读满8周含1次官方雅思考试，官方考试在学生报名的考点参加。雅思课程至少报4周。' },
  { question: 'ESL A、B、C、D 怎么选？', answer: '四档的区别是每天一对一和小组课的节数：A 是3节一对一 + 2节小组课，B 是4 + 1，C 是4 + 2，D 是5 + 2；周一至周四另有2节免费晚间课。想多练口语选一对一多的，预算有限可以选 A。' },
  { question: '可以只读1–3周吗？', answer: '可以，雅思课程除外（至少4周）。1–3周按4周价格的40%／65%／90%计，报价器会自动计算。' },
  { question: '页面上的报价包含全部费用吗？', answer: '学校费用包含注册费、课程费和住宿费；到校学杂费（SSP、E-CARD、签证续签、维护费和水电费）单独列出，押金、教材和洗衣另外准备。两者分开显示，不相加。' },
  { question: '到校后还可以续读吗？', answer: '可以，到校后再决定续读也可以，空房和课程按学校当时安排确认。学校答复续读不需要再交一次SSP和E-CARD；续读期间的签证续签按停留时间另付。' },
  { question: '思达启航会协助签证和入境吗？', answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续，你只需要按顾问指引准备个人资料。' },
];

/**
 * Offers above the quote (user decisions 2026-12-02). Each school card hides itself the day after its last study week;
 * the shared conditions are in the section intro. The 2026 off-season has no end date from the school.
 */
export const WE_ILOILO_OFFERS: PhOfferCard[] = [
  {
    icon: 'percent', title: '思达启航折扣', amount: '课程费和住宿费9折',
    text: '通过思达启航报名、课程4周及以上，课程费和住宿费按原价打9折，可再叠加下面的学校优惠。', promotionIds: ['we-iloilo-sida'],
  },
  {
    icon: 'eco', title: '学校2026淡季优惠', amount: '每4周减250美元', text: '2026/08/23起的上课周；2026/12/28起按第一旺季优惠计。',
    until: '2026-12-28', promotionIds: ['we-iloilo-off-season-2026'],
  },
  {
    icon: 'celebration', title: '学校第一旺季优惠', amount: '每4周减200美元', text: '2026/12/28–2027/02/21的上课周；限30名，名额满即止。',
    until: '2027-02-22', promotionIds: ['we-iloilo-first-peak-2027'],
  },
  {
    icon: 'eco', title: '学校2027淡季优惠', amount: '每4周减250美元', text: '2027/02/22–2027/06/20的上课周。',
    until: '2027-06-21', promotionIds: ['we-iloilo-off-season-2027'],
  },
  {
    icon: 'wb_sunny', title: '学校第二旺季优惠', amount: '每4周减150美元', text: '2027/06/21–2027/08/22的上课周。',
    until: '2027-08-23', promotionIds: ['we-iloilo-second-peak-2027'],
  },
];

export const WE_ILOILO_FINAL_CTA_BADGES = ['免费选校建议', '确认空房和入学日期', '签证与入境协助'];

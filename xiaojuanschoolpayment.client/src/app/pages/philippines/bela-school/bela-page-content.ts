// Text and data of the BELA E4U Academy (Clark) page, from the school's Drive folder (downloaded 2026-11-30): the
// 2026-10-22 price list, the 2026 adult, family and junior brochures, the student guide images, the 2027 holiday
// calendar, the facility and room photos and the school film. Source record: docs/bela-source-2026-11-30.md.
// The shared Philippine school template reads it through bela-page-profile.ts. Keep it pure data (no Angular, DOM
// or storage), so the WeChat mini program can reuse it. Never add the school's phone, email, address, website,
// social accounts or map link, and no partner hotel names.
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
export const BELA_REFERENCE_NOTE = SCHOOL_REFERENCE_NOTE;

export const BELA_PAGE_TEXT = {
  heroLead: '2006年成立的克拉克语言学校，距克拉克国际机场约20–25分钟车程；一对一为主，有斯巴达、考试和亲子课程，每间宿舍都有独立卫浴。',
  advisorText: 'BELA 在安吉利斯市（克拉克地区），校园不大但设施齐全：泳池、健身房、篮球和羽毛球场、乒乓球室、共享厨房和自习区都在校内，每间宿舍都有独立卫浴。课程以一对一为主，从每天3节的弹性英语到每天6节一对一加强制晚自习的斯巴达课程都有，也有雅思、托福、托业和PTE考试课。孩子可以和家长一起读青少年英语、青少年托福或国际学校课程，家长也可以只陪读不上课。学费、住宿和学杂费分开计算；电费和综合设施管理费按房型收取。',
  campusIntro: '教学楼、A／B／C三栋学生宿舍、餐厅和运动设施都在同一个校园里，围着中间的泳池。',
  galleryIntro: '按区域查看校园、教室、住宿、餐厅和设施；相册内用左右箭头或缩略图切换，点击主图可放大。',
  coursesIntro: '按学习目标分组，每门课下面是周一至周五每天的课时；点开可看适合人群和说明。每节课45分钟，课间休息10分钟。',
  roomsPhotoIntro: '点选房型查看实景；各房型价格见上方住宿费表。',
  finalCtaTitle: '想确认 BELA 的空房和最新价格？',
  finalCtaText: '告诉顾问入学日期、周数、同行人数和想住的房型，我们帮你向学校确认房间并做一份完整报价。',
} as const;

export const BELA_QUICK_INFO = [
  { icon: 'location_on', title: '菲律宾克拉克', text: '安吉利斯市，距克拉克国际机场约20–25分钟车程' },
  { icon: 'history_edu', title: '2006年成立', text: '入学先做分级测试和个别面谈，再定课程' },
  { icon: 'person', title: '一对一为主', text: '每天3–6节一对一，另有小组课和晚间课' },
  { icon: 'gavel', title: '可选斯巴达', text: '斯巴达课程平日强制自习到22:00、平日不能外出' },
  { icon: 'family_restroom', title: '亲子研修', text: '青少年英语、青少年托福和国际学校课程' },
  { icon: 'bathtub', title: '房内独立卫浴', text: '单人间到四人间，每间都有冷热水淋浴' },
];

/** Key facts under the hero title (compact layout); what each area has is in BELA_CAMPUS_BUILDINGS. */
export const BELA_OVERVIEW_FACTS: ReadonlyArray<{ icon: string; label: string; value: string }> = [
  { icon: 'location_on', label: '位置', value: '菲律宾克拉克地区（安吉利斯市），距克拉克国际机场约20–25分钟车程，距马尼拉机场约1小时40分钟到2小时以上' },
  { icon: 'rule', label: '管理', value: '斯巴达课程平日强制自习、平日不能外出；其他课程按宿舍门禁和外出规定' },
  { icon: 'menu_book', label: '课程', value: 'ESL（弹性／标准／密集／斯巴达）、商务英语、雅思、托福、托业、PTE；青少年英语、青少年托福和国际学校课程' },
  { icon: 'event', label: '入学', value: '第一天分级测试和说明会，之后按测试结果安排课程和教材' },
  { icon: 'bed', label: '住宿', value: '校内宿舍单人间到四人间，含平日三餐和周末早餐，每间房有独立卫浴' },
  { icon: 'payments', label: '学杂费', value: '到校后用比索缴纳；电费和综合设施管理费按房型、每4周收取' },
];

export const BELA_BASIC_INFO: BasicInfoRow[] = [
  { label: '学校', value: 'BELA E4U Academy（贝拉语言学校）' },
  { label: '位置', value: '菲律宾克拉克地区（安吉利斯市）' },
  { label: '成立', value: '2006年' },
  { label: '课程', value: 'ESL、斯巴达、商务英语、雅思、托福、托业、PTE、青少年和国际学校课程' },
  { label: '住宿', value: '校内宿舍单人间到四人间，房内独立卫浴' },
  { label: '设施', value: '66间一对一教室、6间小组教室、泳池、健身房、篮球／羽毛球场' },
];

export const BELA_SUITABLE_FOR = [
  '想以一对一为主、课时可多可少的成人',
  '需要学校严格管理、帮自己自律的学生（选斯巴达课程）',
  '准备雅思、托福、托业或PTE考试的成人和青少年',
  '带孩子来、想让孩子读青少年或国际学校课程的家庭',
];

export const BELA_NOT_SUITABLE_FOR = [
  '想上外教课的学生（BELA的课程资料里没有外教课程）',
  '需要保分承诺的考试学生（BELA没有保分班）',
  '只读1–3周的学生：短期住宿费学校价目表没有列出，页面按比例预估，报名前须由顾问向学校确认',
];

export const BELA_CAMPUS_BUILDINGS: CampusBuildingCard[] = [
  { code: 'STUDY', title: '教学楼', icon: 'school', facilities: ['66间一对一教室、6间小组教室', 'English Nook自习区、模考室', '大厅和办公室'] },
  { code: 'DORM', title: '学生宿舍', icon: 'bed', facilities: ['A／B／C三栋，共31间房', '单人间到四人间', '每间房有独立卫浴（冷热水淋浴）'] },
  { code: 'DINING', title: '餐厅与厨房', icon: 'restaurant', facilities: ['餐厅、用餐区和咖啡区', '校内小卖部', '学生共享厨房'] },
  { code: 'LIFE', title: '运动与休闲', icon: 'pool', facilities: ['泳池、健身房', '篮球／羽毛球场、乒乓球室、瑜伽室', '2座凉亭，24小时保安和监控'] },
];

const asset = (path: string) => `assets/bela/${path}.jpg`;

/** Photos come only from BELA's own Drive folder and match exactly what they are labelled as (see docs record). */
export const BELA_GALLERY_IMAGES: GalleryImage[] = [
  { category: '校园', title: '校园与泳池', description: '宿舍和教学楼围着中间的泳池。', src: asset('campus/pool-view') },
  { category: '校园', title: '校园傍晚', description: '傍晚的校门和BELA标志。', src: asset('campus/building-dusk') },
  { category: '校园', title: '教学楼', description: 'BELA的教学楼。', src: asset('campus/facade') },
  { category: '校园', title: '大厅', description: '教学楼大厅。', src: asset('campus/lobby') },
  { category: '校园', title: '办公室', description: '学生事务和咨询在这里办理。', src: asset('campus/office') },
  { category: '校园', title: '课后时光', description: '学生晚上在校内凉亭聊天。', src: asset('life/gazebo-evening') },
  { category: '校园', title: '周末活动', description: '学校组织的周末出游（以学校实际安排为准）。', src: asset('life/weekend-viewpoint') },
  { category: '校园', title: '周末活动', description: '海边出游。', src: asset('life/weekend-beach') },
  { category: '校园', title: '克拉克游行广场', description: '傍晚在克拉克的大草坪散步。', src: asset('life/parade-ground') },
  { category: '教室', title: '一对一教室', description: '每节课45分钟。', src: asset('class/one-to-one-room') },
  { category: '教室', title: '一对一课', description: '老师和学生一对一上课。', src: asset('class/one-to-one-01') },
  { category: '教室', title: '一对一课', description: '一对一课堂。', src: asset('class/one-to-one-02') },
  { category: '教室', title: '一对一教室走廊', description: '一对一教室集中在教学楼里。', src: asset('class/classroom-aisle') },
  { category: '教室', title: '小组教室', description: '小组课一般5–6人。', src: asset('class/group-room') },
  { category: '教室', title: '小组课', description: '青少年小组课。', src: asset('class/group-class-01') },
  { category: '教室', title: '小组课', description: '小组课堂。', src: asset('class/group-class-02') },
  { category: '教室', title: 'English Nook自习区', description: '斯巴达学生平日在这里自习到22:00。', src: asset('class/english-nook') },
  { category: '住宿', title: '宿舍单人间', description: '一人一间，房内有独立卫浴。', src: asset('rooms/single-01') },
  { category: '住宿', title: '宿舍双人间', description: '两人一间。', src: asset('rooms/twin-01') },
  { category: '住宿', title: '宿舍三人间', description: '三人一间。', src: asset('rooms/triple-01') },
  { category: '住宿', title: '宿舍四人间', description: '四人一间。', src: asset('rooms/quad-01') },
  { category: '住宿', title: '房内卫浴', description: '每间房都有独立卫浴，冷热水淋浴。', src: asset('rooms/bathroom') },
  { category: '住宿', title: '宿舍学习角', description: '学校宣传册里的宿舍学习角。', src: asset('rooms/study-area') },
  { category: '餐厅', title: '学生餐厅', description: '平日三餐和周末早餐在这里吃。', src: asset('dining/restaurant') },
  { category: '餐厅', title: '用餐区', description: '校内的另一处用餐区。', src: asset('dining/dining-area') },
  { category: '餐厅', title: '咖啡区', description: '课间休息的地方。', src: asset('dining/cafeteria') },
  { category: '餐厅', title: '学生餐', description: '学校餐厅的一餐；菜色以学校实际安排为准。', src: asset('dining/meal-01') },
  { category: '餐厅', title: '学生餐', description: '学校餐厅的一餐。', src: asset('dining/meal-02') },
  { category: '餐厅', title: '学生餐', description: '学校餐厅的一餐。', src: asset('dining/meal-03') },
  { category: '餐厅', title: '学生餐', description: '学校餐厅的一餐。', src: asset('dining/meal-04') },
  { category: '餐厅', title: '共享厨房', description: '经学校认可的学生可以自己做饭。', src: asset('dining/shared-kitchen') },
  { category: '餐厅', title: '校内小卖部', description: '买零食、饮料和日用品。', src: asset('dining/store') },
  { category: '设施', title: '游泳池', description: '通常12:00–21:00开放；未满18岁须有家长在场。', src: asset('facility/pool') },
  { category: '设施', title: '健身房', description: '15岁以上可以使用。', src: asset('facility/gym') },
  { category: '设施', title: '篮球场', description: '也可以打羽毛球。', src: asset('facility/basketball') },
  { category: '设施', title: '乒乓球室', description: '课后运动放松。', src: asset('facility/table-tennis') },
  { category: '设施', title: '凉亭', description: '校园里有2座凉亭。', src: asset('facility/gazebo') },
];

export const BELA_ALBUM_DESCRIPTIONS = {
  校园: '校园、教学楼、办公室和课后生活',
  教室: '一对一、小组课和自习区',
  住宿: '单人间到四人间和房内卫浴',
  餐厅: '餐厅、学生餐、共享厨房和小卖部',
  设施: '泳池、健身房、球场和凉亭',
} as const;

/**
 * A video from BELA's own Drive folder (received 2026-11-30), never from an agency. Transcoded to H.264 in
 * public/assets/bela/videos/. The school film is cut to 0:04–1:40 of the original: its ending shows another
 * institution's name and a graduation stage. The activity clips (resort life jackets, a trampoline park), the teacher
 * interviews and the student score video were left out; check every frame of a new clip before adding it.
 */
export interface BelaVideo {
  name: string;
  title: string;
  description: string;
  duration: string;
  label: string;
  details: string[];
}

export const belaVideoSrc = (video: BelaVideo) => `/assets/bela/videos/${video.name}.mp4`;
export const belaVideoPoster = (video: BelaVideo) => `/assets/bela/videos/poster-${video.name}.jpg`;

export const BELA_VIDEOS: BelaVideo[] = [
  {
    name: 'campus-film', title: 'BELA 学校宣传片', duration: '1:36', label: 'SCHOOL FILM',
    description: '学校拍的校园片：教室、宿舍、卫浴、泳池、健身房、餐厅和周末出游。',
    details: ['校园与设施', '宿舍与周末活动'],
  },
];

const room = (file: string) => asset(`rooms/${file}`);
const DORM_SERVICE = '含平日三餐、周末早餐；打扫和洗衣各每周3次';
const DORM_HIGHLIGHTS = ['房内独立卫浴，冷热水淋浴', '免费Wi-Fi（信号以当地网络为准）', '房间和室友由学校分配'];
const SHARED = [room('bathroom')];

const dormRoom = (id: string, label: string, gallery: string[], suitable: string, note: string): PhRoomProfile => ({
  id, label, location: '校内', service: DORM_SERVICE, suitable, note, highlights: DORM_HIGHLIGHTS, rateIds: [id],
  image: gallery[0], gallery, imageAlt: `BELA${label}实景`,
});

/** Photos come only from BELA's own photo pack and match the labelled room type (see the source record). */
export const BELA_ROOM_PROFILES: PhRoomProfile[] = [
  dormRoom('room-1', '宿舍单人间', [room('single-01'), ...SHARED], '重视隐私的成人', '一人一间。'),
  dormRoom('room-2', '宿舍双人间', [room('twin-01'), ...SHARED], '朋友同行、一位家长带一个孩子', '两人一间。'),
  dormRoom('room-3', '宿舍三人间', [room('triple-01'), ...SHARED], '想控制预算的学生或三人家庭', '三人一间。'),
  dormRoom('room-4', '宿舍四人间', [room('quad-01'), room('quad-02'), room('quad-03'), room('bathroom')], '预算优先的学生或四人家庭', '四人一间，费用最低；照片里有两种布置的四人间，具体房间由学校分配。'),
];

export const BELA_DORM_RULES = [
  { title: '门禁与外出', text: '须遵守宿舍门禁、外出和外宿规定；斯巴达学生平日不能外出，22:00门禁。' },
  { title: '学生证', text: '进校园须佩戴学生证。' },
  { title: '饮酒', text: '校内允许适量饮酒（斯巴达学生平日禁酒）；过量饮酒造成骚扰、擅自外出或缺课会被开除。' },
  { title: '吸烟', text: '只能在指定区域吸烟；宿舍房间和室内禁止吸烟（含电子烟），违者开除。' },
  { title: '房间', text: '未经学校同意不能换房或搬动家具；不能进其他学生房间（3次开除），禁止进异性房间（立即开除）；不能带宠物或未经许可的访客。' },
  { title: '用餐', text: '只能在指定餐区吃饭；把餐具或餐点带进宿舍3次会被开除。' },
  { title: '拍照', text: '未经允许不能拍摄或录制其他学生、员工和设施，也不能发到社交媒体。' },
];

/** One weekday of the school's sample timetables (2026 brochures); subjects are examples, set by the school. */
export const BELA_SCHEDULE: DailyScheduleRow[] = [
  { time: '07:30–08:00', activity: '早餐', kind: 'meal' },
  { time: '08:00–08:45', activity: '第1节（课程开始时间可能是8:00或8:55）', kind: 'class' },
  { time: '08:55–09:40', activity: '第2节', kind: 'class' },
  { time: '09:50–10:35', activity: '第3节', kind: 'class' },
  { time: '10:45–11:30', activity: '第4节', kind: 'class' },
  { time: '11:30–12:30', activity: '午餐', kind: 'meal' },
  { time: '12:35–13:20', activity: '第5节', kind: 'class' },
  { time: '13:30–14:15', activity: '第6节', kind: 'class' },
  { time: '14:25–15:10', activity: '第7节（如时事英语小组课）', kind: 'class' },
  { time: '15:20–16:05', activity: '第8节（如英语表达小组课）', kind: 'class' },
  { time: '17:00–18:00', activity: '晚餐', kind: 'meal' },
  { time: '18:00–19:20', activity: '晚间课：单词课和会话小组课（斯巴达等课程）', kind: 'activity' },
  { time: '19:20–22:00', activity: '自习（斯巴达学生在English Nook强制自习）', kind: 'free' },
];

export const BELA_COURSE_DETAIL_GUIDES: CourseDetailGuide[] = [
  {
    icon: 'gavel',
    title: '斯巴达课程规定',
    subtitle: 'ESL SPARTA',
    courseIds: ['esl-sparta'],
    facts: [
      { label: '上课', value: '须参加所有一对一和小组课，除生病外不能缺课' },
      { label: '自习', value: '平日在English Nook强制自习到22:00：复习、作业和背单词' },
      { label: '测验', value: '单词测验必考，不及格要补习或补考；每周有评估测验' },
      { label: '手机', value: '上课前交给办公室，午餐和晚餐时间可用，22:00自习结束后领回' },
      { label: '外出与饮酒', value: '平日不能外出、不能饮酒，22:00门禁' },
    ],
    points: ['违反规定会受到纪律警告，严重时退学。'],
  },
  {
    icon: 'fact_check',
    title: '考试课程',
    subtitle: '雅思、托福、托业A／B、PTE',
    courseIds: ['ielts', 'toefl-ibt', 'toeic-a', 'toeic-b', 'pte'],
    facts: [
      { label: '每天', value: '2节ESL一对一 + 1节小组课 + 4节考试一对一' },
      { label: '安排', value: '入学分级测试后按程度安排；考试课和ESL课同时上' },
      { label: '托业A', value: '听力、阅读、口语和写作都练' },
      { label: '托业B', value: '专注阅读和听力两项' },
    ],
    points: ['课上会练单词、真题和答题时间。BELA没有保分班，学校不承诺分数。'],
  },
  {
    icon: 'family_restroom',
    title: '亲子研修',
    subtitle: '孩子上课，家长陪读或一起上课',
    courseIds: ['esl-junior', 'toefl-junior', 'international-school', 'parent-no-class'],
    facts: [
      { label: '孩子的课程', value: '青少年英语、青少年托福、国际学校课程，也可选考试课' },
      { label: '家长', value: '可以报成人课程，也可以只陪读不上课' },
      { label: '只陪读', value: '不收学费，不用办SSP；注册费、住宿费和其他到校费用照常' },
      { label: '房型', value: '家庭可选双人间、三人间或四人间，按人数收住宿费' },
    ],
    points: ['未满18岁用泳池须有家长在场，健身房15岁以上才能用。没有家长陪同的孩子请看下面的青少年营。'],
  },
  {
    icon: 'groups',
    title: '青少年营（没有家长陪同）',
    subtitle: '小学三年级到十年级',
    courseIds: ['esl-junior', 'toefl-junior', 'international-school'],
    facts: [
      { label: '营期', value: '2周、4周或6周；开营日期待学校公布，本页报价器不计算营队' },
      { label: '营费（学校2026年版手册）', value: 'ESL营 2周1,700／4周2,800／6周3,900美元；考试营 1,800／3,000／4,200美元' },
      { label: '营费包含', value: '报名费、学费、住宿、三餐、平日晚间点心、洗衣打扫、周末活动、SSP、E-CARD、按停留时间需要的续签和ACR I-CARD、团体接送机、结业证书' },
      { label: '营费不含', value: '往返机票、未成年人入境豁免（WEG）、航空公司无人陪伴儿童服务（UM）、机场离境相关费用、旅游保险、零用钱和自选过夜旅行' },
      { label: '和家长联系', value: '每周三或周四可和家长私人通话5分钟，周六晚上可用手机2–3小时；学校在私密群组分享孩子的照片' },
    ],
    points: ['每个营一般收40–50名学生，按性别、年级安排房间。未满15岁单独往返须使用航空公司UM服务；单独抵达或离开的接送不含在营费里。营期和最新营费请顾问向学校确认。'],
  },
  {
    icon: 'rule',
    title: '上课规定与学习管理',
    subtitle: '所有课程',
    facts: [
      { label: '每节课', value: '45分钟，课间休息10分钟' },
      { label: '迟到与缺课', value: '迟到超过10分钟记缺席；因个人原因同一节课缺3次以上，剩余期间这节课会被取消' },
      { label: '课表', value: '到校后课表不能更改；加课须先咨询，旺季可能无法加课' },
      { label: '加课价格', value: '每天加1节，每4周：菲教一对一8,000比索、菲教小组课6,000比索、托福／雅思一对一12,000比索；青少年课后课程20,000比索' },
      { label: '学习管理', value: '分级测试后班主任反馈并一起选教材；每本教材学完有小测，每周五有评估测验，结业时有前后对比报告' },
    ],
    points: ['学校保证的最低上课天数（含第一天的分级测试和说明会）：2周9天、3周13天、4周18天、5周22天、6周27天、7周31天、8周36天、9周40天、10周45天。作业3次没完成，老师可以拒绝上课。'],
  },
];

export const BELA_PRACTICAL_GUIDES: CampusPracticalGuide[] = [
  {
    icon: 'restaurant',
    eyebrow: 'MEALS',
    title: '用餐时间',
    facts: [
      { label: '平日', value: '早餐7:30–8:00，午餐11:30–12:30，晚餐17:00–18:00' },
      { label: '周末和假日', value: '早餐8:00–9:00；午餐12:00–13:00、晚餐17:00–18:00须提前预订' },
      { label: '周末餐费', value: '住宿费只含周末早餐，周末午餐和晚餐每餐200比索，每周五收取' },
    ],
    note: '请在用餐时间开始后10分钟内到餐厅；不能把餐具或食物带出餐厅。',
  },
  {
    icon: 'schedule',
    eyebrow: 'OPENING HOURS',
    title: '设施开放时间',
    facts: [
      { label: '泳池和篮球场', value: '通常12:00–21:00；未满18岁须有家长在场' },
      { label: '健身房', value: '8:30–13:00、13:30–21:00（8:00–8:30和13:00–13:30打扫）；15岁以上' },
      { label: '小卖部', value: '11:30–21:30（13:00–14:00休息）' },
      { label: '办公室', value: '8:00–17:00' },
    ],
    note: '开放时间是学校的日常安排，可能调整，以学校通知为准。',
  },
  {
    icon: 'cleaning_services',
    eyebrow: 'SCHOOL SERVICES',
    title: '打扫、Wi-Fi与租借',
    facts: [
      { label: '打扫和洗衣', value: '各每周3次：单数房号周一、三、五，双数房号周二、四、六' },
      { label: 'Wi-Fi', value: '免费，信号可能因当地网络不稳定' },
      { label: '租借物品', value: '吹风机、电风扇、台灯、电热水壶，每件每4周100比索（另收押金，归还后退）' },
      { label: '共享厨房', value: '经学校认可的学生可以使用，用后保持干净' },
    ],
    note: '退房前请关空调和灯、清空冰箱、把钥匙放回桌上。',
  },
  {
    icon: 'directions_bus',
    eyebrow: 'GETTING AROUND',
    title: '接驳车与周边',
    facts: [
      { label: '商场接驳车', value: '通常周一、三、五12:30出发（周一、五去NEPO商场，周三去SM克拉克），须当天10点前在办公室登记' },
      { label: '接驳规定', value: '只到固定地点；预约后没来会被停约7天' },
      { label: '周边', value: '学校附近有超市、按摩店和健身房，几个大型商场车程都不远' },
      { label: '出行', value: '可用Grab或当地三轮车' },
    ],
    note: '接驳车是学校的日常安排，可能调整或暂停，以学校通知为准。',
  },
];

/** BELA's 2027 holiday list: weekday holidays only (weekend holidays have no class anyway). */
export const BELA_HOLIDAY_CALENDARS: HolidayCalendar[] = [
  {
    year: 2027,
    label: '规划2027年入学时优先查看',
    months: [
      { month: 1, holidays: [{ day: '1日', name: '元旦（停课）' }] },
      { month: 2, holidays: [{ day: '25日', name: 'EDSA人民力量纪念日（照常上课）' }] },
      {
        month: 3,
        holidays: [
          { day: '10日', name: '开斋节（停课）', provisional: true },
          { day: '25日', name: '濯足节（停课，学校之后每天补课）' },
          { day: '26日', name: '耶稣受难日（停课）' },
        ],
      },
      { month: 4, holidays: [{ day: '9日', name: '勇士日（停课）' }] },
      { month: 5, holidays: [{ day: '7日', name: '邦板牙省节日（照常上课）' }, { day: '17日', name: '宰牲节（停课）', provisional: true }] },
      { month: 6, holidays: [{ day: '15日', name: '皮纳图博火山纪念日（照常上课）' }] },
      { month: 8, holidays: [{ day: '30日', name: '国家英雄日（停课）' }] },
      { month: 10, holidays: [{ day: '第2周和最后一周', name: '当地节庆（照常上课，日期未公布）', provisional: true }] },
      {
        month: 11,
        holidays: [
          { day: '1日', name: '万圣节（停课）' },
          { day: '2日', name: '万灵节（照常上课）' },
          { day: '30日', name: '博尼法西奥日（停课）' },
        ],
      },
      {
        month: 12,
        holidays: [
          { day: '8日', name: '圣母无原罪瞻礼（照常上课）' },
          { day: '24日', name: '平安夜（上课到17:00）' },
          { day: '30日', name: '黎刹日（停课）' },
          { day: '31日', name: '除夕（停课）' },
        ],
      },
    ],
  },
];

export const BELA_HOLIDAY_FOOTNOTE = '标“暂定”的日期以菲律宾政府公布为准；台风停课以学校通知为准。周末的节日不影响上课。';

export const BELA_FAQS: FaqItem[] = [
  { question: 'BELA是斯巴达学校吗？', answer: '只有斯巴达课程（ESL SPARTA）是严格管理：平日强制自习到22:00、上课前交手机、平日不能外出和饮酒。其他课程按宿舍的门禁和外出规定管理。' },
  { question: '可以只读1–3周吗？', answer: '可以。学校的短期课程费按4周价的35%、60%、80%计算（1、2、3周）；价目表没有列出1–3周的住宿费，本页报价器按同样比例预估，电费和综合设施管理费按周折算，报名前由顾问向学校确认。' },
  { question: '页面上的报价包含全部费用吗？', answer: '学校费用包含注册费、课程费和住宿费；到校学杂费（SSP、E-CARD、签证、学生证、电费和综合设施管理费等）单独列出，押金、教材和接送机另外准备。两者分开显示，不相加。' },
  { question: '电费为什么按房型收？', answer: '学校按每4周、每人收电费和综合设施管理费：单人间最高，四人间最低。例如单人间4周电费3,500比索、综合设施管理费4,100比索，四人间分别是1,400和2,300比索。' },
  { question: '家长一定要上课吗？', answer: '不用。家长可以报成人课程，也可以只陪读不上课；只陪读的家长不收学费、不用办SSP，但注册费、住宿费、E-CARD、学生证、电费和综合设施管理费照常。' },
  { question: '可以住酒店吗？', answer: '学校可为家庭研修和成人学员安排附近的合作酒店，价格分旺季和淡季；住酒店另付1,500比索校园设施管理费，周末午餐和晚餐每餐200比索。季节日期、空房和价格须由学校确认，本页报价器暂不计算酒店住宿。' },
  { question: '思达启航会协助签证和入境吗？', answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续；eTravel入境登记也由顾问协助填写。' },
];

/**
 * The school's current offers, as written in its promotion images (Drive folder 03, Aug–Oct 2026). The school gives no
 * dates. User decisions 2026-11-30: no end dates for now; the off-season room offer counts every week outside BELA's
 * peak season (BELA_PEAK_SEASONS, taken from EV's peak-surcharge dates) and the quote applies it; the two rewards are
 * paid by the school after arrival and are not in the quote.
 */
export const BELA_OFFERS: PhOfferCard[] = [
  {
    icon: 'savings',
    title: '淡季住宿优惠',
    amount: '每人每4周减150–300美元',
    text: '单人间1,000→850、双人间700→500、三人间630→380、四人间580→280美元（每人每4周）；名额有限，先到先得。',
    detail: '旺季2027/07/04–08/28入住的周数不享受；家长也报课程时全家都享受，家长不上课时只有孩子享受。报价器已自动计算，名额以学校确认为准。',
  },
  {
    icon: 'emoji_events',
    title: '赢回学费',
    amount: '最高省140美元',
    text: '托福、托业、雅思和PTE课程学生，每完成一项要求可得20美元折扣：出勤至少90%；每日单词测验、每周测验和作业各完成至少90%；完成所有规定的模拟考试和一对一课程；在规定时间内参加第一次考试。',
  },
  {
    icon: 'share',
    title: '分享BELA生活奖励',
    amount: '每份内容最高100美元',
    text: '托福、托业、雅思和PTE课程学生在Instagram、Facebook等公开平台分享在BELA的学习和生活，按点赞数获得奖励：50个以上10美元、100个以上20美元、200个以上30美元、300个以上50美元、400个以上80美元、500个以上100美元。',
    detail: '内容须真实并与BELA有关；提交链接和截图，经学校审核后发放；每份内容只奖励一次，每人每月最多100美元。',
  },
];

export const BELA_FINAL_CTA_BADGES = ['免费选校建议', '向学校确认空房和价格', '签证与入境协助'];

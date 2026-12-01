// Text and data of the BTES English Academy (宿务) page, from the school's agency folder received 2026-11-30: the
// 2025 Chinese brochure, the 2026 orientation guide, the 2026 price lists, the extra-night sheet, the 2026 and 2027
// holiday lists, the 2026 low-season and ALL IN ONE posters, the 2027 ESL package poster, the 2027 winter-camp
// brochure and the 2027 summer-camp flyer (see docs/btes-source-2026-11-30.md). The shared Philippine school template
// reads it through btes-page-profile.ts. Keep it pure data (no Angular, DOM or storage), so the WeChat mini program
// can reuse it. Never add the school's phone, address, e-mail, website, social accounts, bank account or map link.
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
import type { PhCampCard, PhOfferCard, PhRoomProfile } from '../school-page/ph-school-profile';
import { SCHOOL_REFERENCE_NOTE } from '../school-page/school-reference-note';
import {
  BTES_ALL_IN_ONE_RULE_ID,
  BTES_GROUP_RULE_ID,
  BTES_LOW_SEASON_RULE_ID,
  BTES_PACKAGE_2027_RULE_ID,
} from './btes-content-config';

/** Closes every content section once; the same line as on every Philippine school page. */
export const BTES_REFERENCE_NOTE = SCHOOL_REFERENCE_NOTE;

export const BTES_QUOTE_IMAGE_HERO = '/assets/btes/campus/building.webp';

/**
 * Last day the course list offers each package: its whole four weeks must fit in the package period, so the card
 * and the course leave the page once no Sunday arrival is left (ALL IN ONE: last arrival 2026/12/20; the 2027
 * package: last arrival 2027/12/19).
 */
export const BTES_PACKAGE_HIDE_FROM: Readonly<Record<string, string>> = {
  'all-in-one-2026': '2026-12-21',
  'esl-2027': '2027-12-20',
  'esl-2027-speak-more': '2027-12-20',
  'esl-2027-talkative': '2027-12-20',
  'esl-2027-ielts': '2027-12-20',
};

export const BTES_PAGE_TEXT = {
  heroLead: '宿务市区的独立校园，教学楼、宿舍、餐厅、泳池和健身房都在校内；课程从每天4节的轻松班到8节全一对一，也有5岁起的儿童课程和家长课程。',
  advisorText: 'BTES 在宿务市区，离机场约12公里，去商场和市中心都方便。校园不大但设施齐：两个室内泳池、健身房、羽毛球场和桌球室都在校内，三餐自助。课程选择多：想轻松的读Chill，想均衡的读Speak Up，想多开口的读Speak More或Talkative，另有雅思、托业、商务英语和Junior儿童课程，家长可以陪孩子一起读。管理是有门禁的自由型：平日23:00、周五周六01:00前回校。淡季有学校优惠，2027年还有4周1,250美元的ESL全方位套餐。',
  campusIntro: '教学区、宿舍、餐厅和运动设施都在同一个校园里，上课和生活不用跨区通勤。',
  galleryIntro: '按区域查看校园、教室、住宿、餐厅和设施；相册内用左右箭头或缩略图切换，点击主图可放大。',
  coursesIntro: '按学习目标分组，每门课下面是每天的课时；点开可看适合人群和说明。每节课45分钟，课间休息10分钟。',
  roomsPhotoIntro: '点选房型查看实景；2楼是西班牙风格、3楼是日式简约风格，房型和床位相同，具体楼层由学校分配。',
  finalCtaTitle: '想确认 BTES 的空房和淡季优惠？',
  finalCtaText: '告诉顾问入学日期、周数、同行人数和想住的房型，我们帮你确认房间并做一份完整报价。',
} as const;

export const BTES_QUICK_INFO = [
  { icon: 'location_on', title: '宿务市区', text: '距宿务机场约12公里，车程约30分钟' },
  { icon: 'apartment', title: '一体化校园', text: '教学、宿舍、餐厅和运动设施都在校内' },
  { icon: 'record_voice_over', title: '每天4–8节', text: '从轻松班到8节全一对一，可按目标选课' },
  { icon: 'family_restroom', title: '5岁起可读', text: '5–9岁、10–14岁儿童课程，家长可一起上课' },
  { icon: 'pool', title: '校内设施', text: '两个室内泳池、健身房、羽毛球和桌球室' },
  { icon: 'sell', title: '淡季优惠', text: '学校淡季优惠和2027年4周1,250美元套餐' },
];

/** Key facts under the hero title (compact layout); what each area has is in BTES_CAMPUS_BUILDINGS. */
export const BTES_OVERVIEW_FACTS: ReadonlyArray<{ icon: string; label: string; value: string }> = [
  { icon: 'location_on', label: '位置', value: '菲律宾宿务市 Kasambagan／Mabolo 一带，距宿务机场约12公里' },
  { icon: 'calendar_month', label: '学校', value: '2022年开办；校园约5,888平方米，可住约220人' },
  { icon: 'meeting_room', label: '教室和宿舍', value: '120间一对一教室、12间小组教室，80间宿舍房间都带独立卫浴' },
  { icon: 'rule', label: '管理', value: '有门禁的自由型：平日和周日23:00，周五、周六和节假日前一天01:00' },
  { icon: 'menu_book', label: '课程', value: 'ESL、雅思、托业、商务英语，5–14岁Junior课程和家长课程' },
  { icon: 'event', label: '入学', value: '周日入住，周一上午分级测试，周六中午前退房' },
];

export const BTES_BASIC_INFO: BasicInfoRow[] = [
  { label: '学校', value: 'BTES English Academy（BTES国际语言学校）' },
  { label: '位置', value: '菲律宾宿务市' },
  { label: '许可', value: 'TESDA注册，另有宿务市营业许可、消防安全检查和卫生许可' },
  { label: '管理方式', value: '有门禁的自由型' },
  { label: '课程', value: 'ESL、雅思、托业、商务英语、Junior儿童课程和家长课程' },
  { label: '住宿', value: '校内单人、双人、三人、四人房；也可以走读' },
];

export const BTES_SUITABLE_FOR = [
  '想住在宿务市区、出门购物和看病都方便的学生',
  '想按自己节奏选课：每天4节到8节一对一都有',
  '带5岁以上孩子的亲子家庭（孩子读Junior，家长读家长课程）',
  '准备雅思、托业或想练商务英语的学生',
];

export const BTES_NOT_SUITABLE_FOR = [
  '想住海边度假村式校园的学生：BTES在市区',
  '需要学校严格管理、晚上必须留校自习的学生：BTES不是斯巴达学校',
  '想读雅思保分班的学生：BTES没有保分课程',
];

export const BTES_CAMPUS_BUILDINGS: CampusBuildingCard[] = [
  { code: 'STUDY', title: '教学区（1楼）', icon: 'school', facilities: ['120间一对一教室、12间小组教室', '教室是实墙隔开，有智能黑板和多媒体设备', '自习室；分级测试和办公室也在1楼'] },
  { code: 'DORM', title: '宿舍（2楼和3楼）', icon: 'bed', facilities: ['单人、双人、三人、四人房，每间都有独立卫浴', '空调、书桌、衣柜、全身镜、冰箱和Wi-Fi', '每周打扫2次、洗衣2次，床单每周换'] },
  { code: 'LIFE', title: '餐厅与运动设施', icon: 'pool', facilities: ['1楼餐厅在泳池旁，三餐自助', '两个室内泳池、健身房、羽毛球场', '桌球、撞球、篮球场、电子琴、放映室'] },
  { code: 'SERVICE', title: '学生服务', icon: 'support_agent', facilities: ['教学区大厅有学生经理服务台', '换课、换老师、住宿问题都可以找经理', '校内小卖部和医务室'] },
];

const asset = (path: string) => `assets/btes/${path}.webp`;

/** Photos come only from BTES's own photo folder and match the labelled area or room type (see public/assets/btes). */
export const BTES_GALLERY_IMAGES: GalleryImage[] = [
  { category: '校园', title: 'BTES 校门', description: '学校在宿务市区，校门有24小时警卫。', src: asset('campus/gate') },
  { category: '校园', title: '主楼', description: '三层主楼，1楼教学区，2楼和3楼是宿舍。', src: asset('campus/building') },
  { category: '校园', title: '1楼大厅', description: '新生报到和学生服务台在这里。', src: asset('campus/lobby') },
  { category: '校园', title: '休息区', description: '课间和课后休息的地方。', src: asset('campus/lounge') },
  { category: '校园', title: '拍照墙', description: '校内的翅膀壁画。', src: asset('campus/photo-wall') },
  { category: '校园', title: '学校职员', description: 'BTES的行政和学生服务团队。', src: asset('campus/staff') },
  { category: '校园', title: '学生和老师合影', description: '在主楼前的合影。', src: asset('campus/group') },
  { category: '教室', title: '一对一上课', description: '一对一教室用实墙隔开。', src: asset('class/one-to-one') },
  { category: '教室', title: '一对一上课', description: '每节课45分钟。', src: asset('class/one-to-one-02') },
  { category: '教室', title: '一对一上课', description: '老师按学生水平安排教材。', src: asset('class/one-to-one-03') },
  { category: '教室', title: '一对一教室', description: '一对一教室走廊。', src: asset('class/one-to-one-rooms') },
  { category: '教室', title: '教学区走廊', description: '小组教室在走廊两侧。', src: asset('class/corridor') },
  { category: '教室', title: '小组教室', description: '小组课的教室。', src: asset('class/group-room') },
  { category: '教室', title: '小组教室', description: '有白板和电视屏幕。', src: asset('class/group-room-02') },
  { category: '教室', title: '小组教室', description: '小组课的教室。', src: asset('class/group-room-03') },
  { category: '教室', title: '小组课', description: '小组课上课情况。', src: asset('class/group-class') },
  { category: '教室', title: '小组课', description: '小组课上课情况。', src: asset('class/group-class-02') },
  { category: '教室', title: '自习室', description: '课后可以在这里自习。', src: asset('class/study-room') },
  { category: '教室', title: '小教室', description: '小班课的教室。', src: asset('class/small-room') },
  { category: '住宿', title: '单人房', description: '一人一间，带独立卫浴。', src: asset('rooms/single-01') },
  { category: '住宿', title: '双人房', description: '两张单人床。', src: asset('rooms/twin-01') },
  { category: '住宿', title: '三人房', description: '一张上下铺加一张单人床。', src: asset('rooms/triple-01') },
  { category: '住宿', title: '四人房', description: '两张上下铺。', src: asset('rooms/quad-01') },
  { category: '住宿', title: '房间卫浴', description: '每间房都有独立卫浴。', src: asset('rooms/bathroom') },
  { category: '住宿', title: '衣柜', description: '每人有衣柜。', src: asset('rooms/wardrobe') },
  { category: '餐厅', title: '自助餐', description: '三餐都是自助，有主食、蔬菜和水果。', src: asset('dining/buffet') },
  { category: '餐厅', title: '自助餐', description: '学生自己取餐。', src: asset('dining/buffet-02') },
  { category: '餐厅', title: '餐食', description: '每周会换菜。', src: asset('dining/chicken') },
  { category: '餐厅', title: '水果', description: '餐厅的水果。', src: asset('dining/fruit') },
  { category: '餐厅', title: '早餐', description: '早餐示例。', src: asset('dining/breakfast') },
  { category: '餐厅', title: '午餐', description: '午餐示例。', src: asset('dining/lunch') },
  { category: '餐厅', title: '餐食', description: '菜色以学校当天安排为准。', src: asset('dining/dish') },
  { category: '设施', title: '室内泳池', description: '校内有两个室内泳池。', src: asset('facility/pool') },
  { category: '设施', title: '健身房', description: '有跑步机和力量器械。', src: asset('facility/gym') },
  { category: '设施', title: '健身房', description: '一般16:30–21:00开放。', src: asset('facility/gym-02') },
  { category: '设施', title: '乒乓球室', description: '球拍在教务柜台借，当天归还。', src: asset('facility/table-tennis') },
  { category: '设施', title: '撞球室', description: '课后可以打撞球。', src: asset('facility/billiards') },
  { category: '设施', title: '放映室', description: '学校活动和看电影的地方。', src: asset('facility/theater') },
  { category: '设施', title: '活动大厅', description: '羽毛球和校内活动在这里。', src: asset('facility/hall') },
  { category: '设施', title: '篮球场', description: '室外篮球场。', src: asset('facility/basketball') },
  { category: '设施', title: '电子琴', description: '校内可以弹琴。', src: asset('facility/piano') },
];

export const BTES_ALBUM_DESCRIPTIONS = {
  校园: '校门、主楼、大厅和学校职员',
  教室: '一对一、小组教室和自习室',
  住宿: '单人、双人、三人、四人房',
  餐厅: '每天三餐自助',
  设施: '泳池、健身房、球类和活动大厅',
} as const;

/**
 * A video from BTES's own video folder, never from an agency. Transcoded to H.264 in public/assets/btes/videos/.
 * campus-tour is the school's 2024 campus film cut before its closing “We are the best!” line and contact card;
 * cebu-campus-2026 is the Cebu part of the school's 2026 introduction film, silent, without the parts about its
 * other offices. Check every frame of a new clip before adding it.
 */
export interface BtesVideo {
  name: string;
  title: string;
  description: string;
  duration: string;
  label: string;
  details: string[];
}

export const btesVideoSrc = (video: BtesVideo) => `/assets/btes/videos/${video.name}.mp4`;
export const btesVideoPoster = (video: BtesVideo) => `/assets/btes/videos/poster-${video.name}.jpg`;

export const BTES_VIDEOS: BtesVideo[] = [
  {
    name: 'campus-tour', title: 'BTES 校园导览', duration: '1:59', label: 'CAMPUS TOUR',
    description: '学校2024年拍的校园导览：图书角、自习室、一对一和小组教室、健身房、泳池、餐厅和四种房型。',
    details: ['教室与设施', '单人到四人房'],
  },
  {
    name: 'cebu-campus-2026', title: '2026年的校园日常', duration: '0:22', label: 'CAMPUS',
    description: '学校2026年拍的校园片段：校门、课堂、宿舍、健身房、泳池和课后活动（无声）。',
    details: ['2026年拍摄'],
  },
];

const room = (file: string) => asset(`rooms/${file}`);
const DORM_SERVICE = '每周打扫2次、洗衣2次，床单每周换';
const DORM_HIGHLIGHTS = ['独立卫浴、空调', '书桌、衣柜、全身镜、冰箱', '三餐自助，Wi-Fi'];
const SHARED_PHOTOS = ['bathroom', 'wardrobe', 'desk'].map(room);

const dormRoom = (id: string, label: string, photos: string[], bed: string, suitable: string, note: string): PhRoomProfile => ({
  id, label, location: '校内', bed, service: DORM_SERVICE, suitable, note, highlights: DORM_HIGHLIGHTS, rateIds: [id],
  image: room(photos[0]), gallery: [...photos.map(room), ...SHARED_PHOTOS], imageAlt: `BTES${label}实景`,
});

/** Photos from the school's dormitory folder; each was matched to the brochure's labelled room photos (2F and 3F). */
export const BTES_ROOM_PROFILES: PhRoomProfile[] = [
  dormRoom('single', '单人房', ['single-01', 'single-02', 'single-03'], '一张大床', '重视隐私的成人', '一人一间；Junior儿童课程（5–9岁）和家长课程不能住单人房。'),
  dormRoom('double', '双人房', ['twin-01', 'twin-02', 'twin-03'], '两张单人床', '朋友同行、一位家长带一个孩子', '两人一间；室友由学校安排。'),
  dormRoom('triple', '三人房', ['triple-01', 'triple-02', 'triple-03', 'triple-04'], '一张上下铺加一张单人床', '想控制预算的学生或三人家庭', '三人一间；室友由学校安排。'),
  dormRoom('quad', '四人房', ['quad-01', 'quad-02', 'quad-03', 'quad-04'], '两张上下铺', '预算优先的学生或四人家庭', '四人一间，费用最低；室友由学校安排。'),
];

export const BTES_DORM_RULES = [
  { title: '门禁', text: '平日和周日23:00前回校，周五、周六和节假日前一天01:00前；未满18岁按家长同意书执行（菲律宾规定未满18岁晚上10点后不能在外）。' },
  { title: '外宿与旅行', text: '周日到周四不能外宿（家长来访除外）；周末外宿要在周五12:00前交申请，住酒店并交订房证明。' },
  { title: '禁止事项', text: '校内禁止喝酒和带危险物品，未满18岁不能喝酒；指定区域外吸烟罚1,000比索；不能进入异性宿舍。' },
  { title: '扣分与开除', text: '违规按次扣分：入学1–3周累计超过3分、4–7周超过4分、8周以上超过5分会被开除且不退费。' },
  { title: '房间', text: '钥匙遗失赔1,000比索，学生证补办300比索；退房时交回钥匙和学生证，核对电费后领回护照。' },
];

/** One weekday; the profile shows the morning and the afternoon side by side. Classes are 45 minutes. */
export const BTES_SCHEDULE: DailyScheduleRow[] = [
  { time: '07:00–08:00', activity: '早餐', kind: 'meal' },
  { time: '08:00–08:45', activity: '第1节', kind: 'class' },
  { time: '08:55–09:40', activity: '第2节', kind: 'class' },
  { time: '09:50–10:35', activity: '第3节', kind: 'class' },
  { time: '10:45–11:30', activity: '第4节', kind: 'class' },
  { time: '11:40–12:25', activity: '第5节', kind: 'class' },
  { time: '12:25–13:10', activity: '午餐', kind: 'meal' },
  { time: '13:20–14:05', activity: '午休', kind: 'free' },
  { time: '14:15–15:00', activity: '第6节', kind: 'class' },
  { time: '15:10–15:55', activity: '第7节', kind: 'class' },
  { time: '16:05–16:50', activity: '第8节', kind: 'class' },
  { time: '17:00–17:45', activity: '第9节', kind: 'class' },
  { time: '18:00–19:00', activity: '晚餐', kind: 'meal' },
  { time: '19:00起', activity: '自由时间（可去自习室）', kind: 'free' },
];

export const BTES_COURSE_DETAIL_GUIDES: CourseDetailGuide[] = [
  {
    icon: 'record_voice_over',
    title: 'ESL课程怎么选',
    subtitle: '每天4节到8节',
    courseIds: ['chill', 'speak-up', 'speak-more', 'talkative'],
    facts: [
      { label: 'Chill', value: '每天4节一对一，自由时间多' },
      { label: 'Speak Up', value: '4节一对一 + 4节小组课，一对一和小组课兼顾' },
      { label: 'Speak More', value: '6节一对一 + 2节小组课' },
      { label: 'Talkative', value: '每天8节，全部一对一' },
    ],
    points: ['每节课的内容和老师由学校在分级测试后安排。'],
  },
  {
    icon: 'fact_check',
    title: '雅思和托业课程',
    subtitle: '正规班和预备班',
    courseIds: ['pre-ielts', 'ielts', 'pre-toeic', 'toeic'],
    facts: [
      { label: '雅思正规班', value: '入学要求雅思4.0；须报4周以上' },
      { label: '雅思预备班', value: '雅思3.5以下的学生先读' },
      { label: '托业正规班', value: '入学要求托业500分；须报4周以上' },
      { label: '托业预备班', value: '托业500分以下的学生先读' },
    ],
    points: ['正规班每天有2节考题讲解课（Clinic），练解题方法。', '入学当天的分级测试决定能否进正规班。'],
  },
  {
    icon: 'family_restroom',
    title: 'Junior和家长课程',
    subtitle: '5岁起的亲子游学',
    courseIds: ['junior-5-9', 'junior-10-14', 'parents'],
    facts: [
      { label: 'Junior（5–9岁）', value: '4节一对一 + 4节小组课；不能住单人房' },
      { label: 'Junior（10–14岁）', value: '4节一对一 + 4节小组课' },
      { label: '家长课程', value: '每天4节一对一；仅限陪读家长，不能住单人房' },
      { label: '未成年人', value: '5–7岁须家长同行；8–17岁独自就读每4周加收100美元管理费' },
    ],
    points: ['未成年学生到校前要交家长同意书，写明外出方式。', '未满15岁且没有父母同行的学生，入境时要按移民局规定办理WEG。'],
  },
  {
    icon: 'business_center',
    title: '商务英语',
    subtitle: '每天5节一对一 + 3节小组课',
    courseIds: ['business'],
    facts: [
      { label: '内容', value: '商务沟通、国际营销和商务场合用语' },
      { label: '周数', value: '须报4周以上' },
    ],
    points: ['小组课的主题按学校安排。'],
  },
  {
    icon: 'rule',
    title: '上课、换课和出勤',
    subtitle: '所有课程',
    facts: [
      { label: '每节课', value: '45分钟，课间休息10分钟' },
      { label: '换老师', value: '周三交表给经理，下周生效' },
      { label: '迟到缺课', value: '迟到超过15分钟算缺课，不补课；出勤低于80%不发结业证书' },
      { label: '假日', value: '菲律宾国定假日停课，不补课' },
    ],
    points: ['一般每4周有一次程度测试；加课按学校价格另付，要先问经理能否排课。'],
  },
];

const FIRST_DAY = [
  { label: '07:00–08:00', value: '早餐（1楼餐厅）' },
  { label: '08:00–12:00', value: '分级测试（自带文具）' },
  { label: '13:20–14:00', value: '新生说明会和校园导览（带护照）' },
  { label: '14:15–16:30', value: '去商场换钱、买手机卡和日用品' },
  { label: '16:40–17:00', value: '在1楼办公室缴纳到校费用' },
];

export const BTES_PRACTICAL_GUIDES: CampusPracticalGuide[] = [
  { icon: 'event', eyebrow: 'FIRST DAY', title: '到校第一天（周一）', facts: FIRST_DAY, note: '第二天07:50在1楼大厅领分级成绩和课表。入境和签证材料由思达启航顾问逐项帮你核对；eTravel入境登记也由顾问协助填写。' },
  {
    icon: 'restaurant',
    eyebrow: 'MEALS & HOURS',
    title: '用餐与开放时间',
    facts: [
      { label: '平日三餐', value: '07:00–08:00 / 12:00–13:20 / 18:00–19:00' },
      { label: '周末和假日', value: '三餐照常：08:00–09:00 / 12:00–13:20 / 18:00–19:00' },
      { label: '健身房', value: '一般16:30–21:00' },
      { label: '泳池', value: '平日一般16:30–21:00，周末和假日08:00–17:00' },
    ],
    note: '每餐结束前10分钟停止取餐；开放时间以学校公告为准。',
  },
  {
    icon: 'cleaning_services',
    eyebrow: 'SCHOOL SERVICES',
    title: '清洁、洗衣与电费',
    facts: [
      { label: '打扫', value: '每周2次，床单每周换1次；衣柜和书桌不在打扫范围' },
      { label: '洗衣', value: '每周2次，早上9点前把写好房号的洗衣篮放到1楼大厅' },
      { label: '电费', value: '按房型每周收基本电费；每周超过20度每度另收25比索' },
      { label: '报修', value: '在1楼柜台填表' },
    ],
    note: '衣物褪色、缩水或遗失学校不负责，贵重衣物请自己洗。',
  },
  {
    icon: 'luggage',
    eyebrow: 'BEFORE YOU GO',
    title: '出发前准备',
    facts: [
      { label: '护照', value: '有效期6个月以上' },
      { label: '机票', value: '入境时要出示回程或离境机票' },
      { label: '电器', value: '220V，两孔扁插头与中国大陆相同；不能用延长线' },
      { label: '换钱', value: '可以带美元，到宿务后换成比索' },
    ],
    note: '每位学生须买海外旅行保险。宿务和北京时间相同，没有时差。',
  },
];

/** The school's holiday lists: weekday holidays without class; weekend holidays do not change the timetable. */
export const BTES_HOLIDAY_CALENDARS: HolidayCalendar[] = [
  {
    year: 2026,
    label: '2026年剩余假期',
    months: [
      {
        month: 12,
        holidays: [
          { day: '8日', name: '圣母无原罪瞻礼（停课）' },
          { day: '24日', name: '平安夜（停课）' },
          { day: '25日', name: '圣诞节（停课）' },
          { day: '30日', name: '黎刹日（停课）' },
          { day: '31日', name: '除夕（停课）' },
        ],
      },
    ],
  },
  {
    year: 2027,
    label: '规划2027年入学时优先查看',
    months: [
      { month: 1, holidays: [{ day: '1日', name: '元旦（停课）' }] },
      { month: 2, holidays: [{ day: '24日', name: '宿务市建市日（停课）' }] },
      {
        month: 3,
        holidays: [
          { day: '10日', name: '开斋节（停课）', provisional: true },
          { day: '25日', name: '濯足节（停课）' },
          { day: '26日', name: '耶稣受难日（停课）' },
        ],
      },
      { month: 4, holidays: [{ day: '9日', name: '勇士日（停课）' }] },
      { month: 5, holidays: [{ day: '17日', name: '宰牲节（停课）', provisional: true }] },
      {
        month: 8,
        holidays: [
          { day: '6日', name: '宿务省建省日（停课）' },
          { day: '30日', name: '国家英雄日（停课）' },
        ],
      },
      { month: 9, holidays: [{ day: '9日', name: '奥斯梅纳日（停课）' }] },
      {
        month: 11,
        holidays: [
          { day: '1日', name: '万圣节（停课）' },
          { day: '2日', name: '万灵节（停课）' },
          { day: '30日', name: '博尼法西奥日（停课）' },
        ],
      },
      {
        month: 12,
        holidays: [
          { day: '8日', name: '圣母无原罪瞻礼（停课）' },
          { day: '24日', name: '平安夜（停课）' },
          { day: '30日', name: '黎刹日（停课）' },
          { day: '31日', name: '除夕（停课）' },
        ],
      },
    ],
  },
];

export const BTES_HOLIDAY_FOOTNOTE = '2027年春节（2/6）、复活节前的周六（3/27）、劳动节（5/1）、独立日（6/12）、尼诺·阿基诺日（8/21）和圣诞节（12/25）是周六，不影响上课。标“暂定”的日期以政府公布为准；政府也可能把周末的节日调到平日或临时宣布停课，以学校通知为准。假日停课不补课。';

/** Offers above the quote; each card leaves the page when its last arrival has passed or its rule is turned off. */
export const BTES_OFFERS: PhOfferCard[] = [
  {
    icon: 'sell', title: '2026淡季优惠', amount: '课程费和住宿费减25%–40%',
    text: '课程和住宿都在2026/08/23–2027/01/16之间：个人读3周减25%，读4周以上减30%；3人以上同一天入学、同一天结业减40%。三档不叠加，套餐不参加。',
    detail: '注册费和比索学杂费不打折。报价器按你的日期自动计算。',
    until: '2026-12-28', promotionIds: [BTES_LOW_SEASON_RULE_ID, BTES_GROUP_RULE_ID],
  },
  {
    icon: 'inventory_2', title: 'ALL IN ONE四周全包套餐', amount: '4周1,000美元',
    text: '2026/08/23–2027/01/16期间完整就学4周，住四人房：每天4节一对一 + 2节小组课，含注册费、SSP、SSP E-CARD、学生证、宿舍管理费、水费和4周教材。',
    detail: '电费、签证续签、ACR I-CARD和接机另付；最晚2026/12/20入学。',
    until: BTES_PACKAGE_HIDE_FROM['all-in-one-2026'], promotionIds: [BTES_ALL_IN_ONE_RULE_ID],
  },
  {
    icon: 'workspace_premium', title: '2027 ESL全方位课程', amount: '4周1,250美元',
    text: '2027/02/07–06/12或2027/08/29–2028/01/15期间完整就学4周：每天4节一对一 + 2节小组课，住四人房，三餐，含注册费和学杂费。',
    detail: '每4周升级：Speak More加160、Talkative加260、IELTS加240、双人房加150、单人房加350美元。签证续签、ACR I-CARD、超额电费和接机另付。',
    until: BTES_PACKAGE_HIDE_FROM['esl-2027'], promotionIds: [BTES_PACKAGE_2027_RULE_ID],
  },
];

/** The school's group camps: fixed dates and an all-in price, outside the quote. A camp card hides from its first day. */
export const BTES_CAMPS: PhCampCard[] = [
  {
    title: '2027冬令营·7天', badge: '10–17岁', dates: '2027/01/22（周五）– 01/28（周四）', price: '1,099美元',
    facts: [
      { label: '课程', value: '4个上课日，每天2节一对一 + 1节小组课' },
      { label: '活动', value: '跳岛、城市观光、志工活动、商场体验和结业派对' },
      { label: '包含', value: '学费、四人房、在校餐食、洗衣打扫、注册费、SSP和SSP E-CARD、教材、水电和管理费、平日和周末活动、团服、接驳' },
      { label: '不含', value: '机票、签证和政府文件、保险、部分外出餐食和个人消费' },
    ],
    image: asset('life/island-hopping'), imageAlt: 'BTES冬令营跳岛活动', until: '2027-01-22',
  },
  {
    title: '2027冬令营·14天', badge: '10–17岁', dates: '2027/01/22（周五）– 02/04（周四）', price: '1,799美元（家长同行1,699美元）',
    facts: [
      { label: '课程', value: '每天4节一对一 + 3节主题小组课 + 1节体育课 + 1节课后活动；家长每天4节一对一' },
      { label: '活动', value: '跳岛、城市观光、志工活动、夜市和结业派对' },
      { label: '包含', value: '同7天营：学费、四人房、在校餐食、SSP、教材、活动、团服和接驳等' },
      { label: '房型', value: '可加价升级：三人房+50、双人房+75、单人房+175美元' },
    ],
    image: asset('life/city-tour'), imageAlt: 'BTES营队城市观光', until: '2027-01-22',
  },
  {
    title: '2027夏令营·2周／4周', badge: '10–17岁', dates: '2周：06/15（周二）– 06/28（周一）；4周：07/02 – 07/29 或 07/30 – 08/26（周五到周四）', price: '2周1,399美元；4周2,868美元',
    facts: [
      { label: '课程', value: '一对一4节 + 主题小组课4节 + 夜间课1节' },
      { label: '包含', value: '学费、住宿、餐食、旅游和SSP学习许可' },
      { label: '待确认', value: '房型、接机和不含项目学校还没公布，报名前请顾问确认' },
    ],
    image: asset('life/beach'), imageAlt: 'BTES营队海边活动', until: '2027-06-15',
  },
];

export const BTES_FAQS: FaqItem[] = [
  { question: '走读是什么意思？', answer: '走读就是只到学校上课、不住学校宿舍，按走读每周学费计算（例如Speak Up每周250美元），不收住宿费、水费、宿舍管理费和电费。走读生平日07:00后进校、21:00前离校，假日不能进校。' },
  { question: '读1–3周怎么收费？', answer: '课程费和住宿费分别按4周价格的40%、65%、85%计算；4周以上按4周价格÷4×周数。报价器会按你选的周数自动计算。' },
  { question: '淡季优惠怎么算？', answer: '课程和住宿都在2026/08/23–2027/01/16之间：个人读3周课程费和住宿费减25%，4周以上减30%；3人以上同一天入学、同一天结业减40%。三档不叠加，套餐不参加，注册费和比索学杂费不打折。', until: '2026-12-28' },
  { question: '思达启航95折和学校优惠可以一起用吗？', answer: '可以。普通课程先减学校的淡季优惠，再对剩下的课程费和住宿费打95折；ALL IN ONE和2027套餐本身已是套餐价，不再打折。' },
  { question: '2027年4周1,250美元套餐包含什么？', answer: '2027/02/07–06/12或2027/08/29–2028/01/15期间完整就学4周：每天4节一对一 + 2节小组课，住四人房，三餐（每周两次打扫和洗衣），注册费和学杂费。签证续签、ACR I-CARD、超额电费和接机另付。可以加价升级课程或房型，超过4周请咨询顾问。' },
  { question: '2027年的普通课程价格是多少？', answer: '学校还没有公布2027年价目表，2027年入学暂按2026年价目表计算，以学校最终确认为准；2027/07/04–08/28暑期旺季每周另收60美元附加费。' },
  { question: '孩子可以一个人去吗？', answer: '5–7岁须由家长或监护人同行；8–17岁可以独自就读，每4周另付100美元未成年人管理费，到校前要交家长同意书。未满15岁且没有父母同行的孩子，入境时要按移民局规定办理WEG。' },
  { question: '页面上的报价包含全部费用吗？', answer: '学校费用包含注册费、课程费和住宿费，并自动扣除优惠；到校学杂费单独列出，押金和接送机另外准备。两者分开显示，不相加。' },
  { question: '思达启航会协助签证和入境吗？', answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续，你只需要按顾问指引准备个人资料。' },
];

export const BTES_FINAL_CTA_BADGES = ['免费选校建议', '确认空房和优惠', '签证与入境协助'];

// Text and data of the Clark TALK Academy page, from the school's own files: the price list "Updated 2026 Sep", the
// school's photo folders (school Drive, received 2026-12-03) and the school's own website (courses, timetable, first
// day, meals, golf fees and the 2027 holidays, read 2026-12-03). The shared Philippine school template reads it through
// talk-page-profile.ts. Keep it pure data (no Angular, DOM or storage), so the WeChat mini program can reuse it.
// Never add the school's phone, address, website, social accounts, Wi-Fi details or map link.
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
import { TALK_CHRISTMAS_RULE_ID, TALK_FAMILY_SHARE_ROOM_ID, TALK_HALF_PRICE_RULE_ID } from './talk-content-config';

/** Closes every content section once; the same line as on every Philippine school page. */
export const TALK_REFERENCE_NOTE = SCHOOL_REFERENCE_NOTE;

export const TALK_PAGE_TEXT = {
  heroLead: '克拉克经济特区里的语言学校，离克拉克机场约10–15分钟车程。课程以一对一为主，每节40分钟，按课程每天1–6节；Hybrid课程另加小组课，按成人和7–15岁青少年分组。宿舍可选学校对面的金树宿舍或校内主楼。',
  advisorText: 'TALK 2008年在碧瑶创办，克拉克校区2023年开办，现在用的是新启用的校舍：教室、自习区、餐厅、健身房和主楼宿舍在同一栋楼，单人房、双人房和家庭房在学校对面的金树宿舍。课程从每天4节一对一的TALK4到6节的TALK6，可加小组课（Hybrid A/J），也有托业、雅思、商务和熟龄课程；成人还可以选高尔夫、实习或咖啡师课程。只在工作日供三餐，周末和公众假期要自己安排吃饭。家庭房按整间计价，适合带孩子一起来的家庭。',
  campusIntro: '教室、自习区、餐厅、健身房和主楼宿舍都在同一栋教学楼里；单人房、双人房和家庭房在学校对面的金树宿舍。',
  galleryIntro: '按区域查看校园、教室、住宿、餐厅和设施；相册内用左右箭头或缩略图切换，点击主图可放大。',
  coursesIntro: '按学习目标分组，每门课下面是每天的课时；点开可看适合人群和说明。每节课40分钟，小组课一般最多8人。',
  roomsPhotoIntro: '点选宿舍查看实景；各房型价格见上方住宿费表。学校的房间照片没有分房型，同一栋宿舍的房型共用一组照片。',
  finalCtaTitle: '想确认 TALK 的空房和报价？',
  finalCtaText: '告诉顾问入学日期、周数、同行人数和想住的房型，我们帮你确认房间并做一份完整报价。',
} as const;

export const TALK_QUICK_INFO = [
  { icon: 'location_on', title: '克拉克经济特区', text: '离克拉克机场约10–15分钟车程' },
  { icon: 'record_voice_over', title: '一对一为主', text: '每节40分钟，按课程每天1–6节' },
  { icon: 'groups', title: '成人和青少年', text: 'Hybrid小组课分成人（A）和7–15岁（J）' },
  { icon: 'bed', title: '两处宿舍', text: '学校对面的金树宿舍，或校内主楼' },
  { icon: 'restaurant', title: '工作日三餐', text: '周末和公众假期不供餐' },
  { icon: 'sports_golf', title: '特色课程', text: '高尔夫、实习和咖啡师课程' },
];

/** Key facts under the hero title (compact layout); what each area has is in TALK_CAMPUS_BUILDINGS. */
export const TALK_OVERVIEW_FACTS: ReadonlyArray<{ icon: string; label: string; value: string }> = [
  { icon: 'location_on', label: '位置', value: '菲律宾克拉克经济特区，离克拉克机场约10–15分钟车程，到SM City Clark约15分钟车程' },
  { icon: 'menu_book', label: '课程', value: 'TALK4／TALK6一对一、Hybrid A/J、SENIOR、商务、托业、雅思，以及高尔夫、实习和咖啡师课程' },
  { icon: 'event', label: '入学', value: '周日入住；周一上午分级测试、下午说明会，周二开始正式上课' },
  { icon: 'bed', label: '住宿', value: '金树宿舍（学校对面）：单人房、双人房、家庭房；校内主楼：三人间+1名老师、四人间' },
  { icon: 'restaurant', label: '用餐', value: '含工作日三餐；周末和公众假期不供餐' },
  { icon: 'event_available', label: '上课日', value: '学校规定每4周至少18个上课日（含第一天）；公众假期停课' },
];

export const TALK_BASIC_INFO: BasicInfoRow[] = [
  { label: '学校', value: 'TALK Academy 克拉克校区' },
  { label: '位置', value: '菲律宾克拉克经济特区' },
  { label: '开办', value: 'TALK 2008年在碧瑶创办，克拉克校区2023年开办' },
  { label: '课程', value: '一对一、一对一加小组课、托业、雅思、商务、熟龄、高尔夫、实习、咖啡师' },
  { label: '每节课', value: '40分钟' },
  { label: '住宿', value: '金树宿舍（学校对面）和校内主楼宿舍' },
];

export const TALK_SUITABLE_FOR = [
  '想住在克拉克、离机场近的学生',
  '想以一对一为主、按需要选每天课量的学生',
  '带7–15岁孩子一起学习的家庭',
  '想同时打高尔夫、实习或学咖啡的成人',
];

export const TALK_NOT_SUITABLE_FOR = [
  '希望周末也在学校吃饭的学生（周末和公众假期不供餐）',
  '需要保分班的考试学生（TALK没有保分课程）',
  '想要海边度假环境的学生（TALK在克拉克经济特区）',
];

export const TALK_CAMPUS_BUILDINGS: CampusBuildingCard[] = [
  { code: 'STUDY', title: '教学楼', icon: 'school', facilities: ['一对一教室和小组教室', '自习区、书架和学生休息区', '前台和学生服务'] },
  { code: 'DORM', title: '宿舍', icon: 'bed', facilities: ['校内主楼：三人间+1名老师、四人间', '学校对面的金树宿舍：单人房、双人房、家庭房'] },
  { code: 'LIFE', title: '生活设施', icon: 'fitness_center', facilities: ['学生餐厅：工作日三餐', '健身房、舞蹈室、电影室、乒乓球室', '医务室'] },
  { code: 'AROUND', title: '学校周边', icon: 'storefront', facilities: ['克拉克机场约10–15分钟车程', 'SM City Clark约15分钟车程', '高尔夫球场约5–10分钟车程'] },
];

const asset = (path: string) => `assets/talk/${path}.jpg`;

/** Photos come only from TALK's own photo folders (school Drive) and match the labelled area or dormitory. */
export const TALK_GALLERY_IMAGES: GalleryImage[] = [
  { category: '校园', title: '学校团队', description: 'TALK克拉克校区的老师和员工。', src: asset('campus/team') },
  { category: '校园', title: '学校入口', description: '教学楼入口。', src: asset('campus/entrance') },
  { category: '校园', title: '前台', description: '学生服务前台。', src: asset('campus/front-desk') },
  { category: '校园', title: '走廊', description: '教学楼走廊。', src: asset('campus/hallway-logo') },
  { category: '校园', title: '书架区', description: '走廊里的英文书架。', src: asset('campus/bookshelf') },
  { category: '校园', title: '学生休息区', description: '课间可以坐下来自习或聊天。', src: asset('campus/lounge') },
  { category: '校园', title: '窗边自习台', description: '靠窗的自习座位。', src: asset('campus/study-counter') },
  { category: '校园', title: '教室走廊', description: '一对一教室所在的走廊。', src: asset('campus/hallway') },
  { category: '教室', title: '一对一课', description: '一对一课每节40分钟。', src: asset('class/one-on-one-01') },
  { category: '教室', title: '一对一课', description: '一对一上课。', src: asset('class/one-on-one-02') },
  { category: '教室', title: '一对一课', description: '一对一上课。', src: asset('class/one-on-one-03') },
  { category: '教室', title: '一对一课', description: '一对一上课。', src: asset('class/one-on-one-04') },
  { category: '教室', title: '一对一课', description: '一对一上课。', src: asset('class/one-on-one-05') },
  { category: '教室', title: '一对一课', description: '孩子的一对一课。', src: asset('class/one-on-one-06') },
  { category: '教室', title: '休息区上课', description: '一对一课也会在休息区进行，以学校安排为准。', src: asset('class/lounge-class') },
  { category: '教室', title: '一对一教室', description: '一对一教室内部。', src: asset('class/one-on-one-room') },
  { category: '教室', title: '小组教室', description: '小组课一般最多8人。', src: asset('class/group-01') },
  { category: '教室', title: '小组教室', description: '小组课教室。', src: asset('class/group-02') },
  { category: '教室', title: '自习区', description: '书架旁的自习桌。', src: asset('class/library') },
  { category: '住宿', title: '金树宿舍房间', description: '学校对面的金树宿舍；照片未注明房型。', src: asset('rooms/gt-01') },
  { category: '住宿', title: '金树宿舍房间', description: '学校对面的金树宿舍；照片未注明房型。', src: asset('rooms/gt-03') },
  { category: '住宿', title: '金树宿舍卫浴', description: '金树宿舍的卫浴。', src: asset('rooms/gt-bath') },
  { category: '住宿', title: '主楼宿舍房间', description: '校内主楼的三人间+1名老师和四人间。', src: asset('rooms/main-01') },
  { category: '住宿', title: '主楼宿舍床位', description: '校内主楼宿舍的床位和书桌。', src: asset('rooms/main-03') },
  { category: '住宿', title: '主楼宿舍卫浴', description: '校内主楼宿舍的卫浴。', src: asset('rooms/main-bath') },
  { category: '餐厅', title: '学生餐厅', description: '工作日三餐在这里吃。', src: asset('dining/hall-01') },
  { category: '餐厅', title: '学生餐厅', description: '餐厅一角。', src: asset('dining/hall-02') },
  { category: '餐厅', title: '自助餐', description: '餐食以自助餐形式供应，菜色每天更换。', src: asset('dining/buffet') },
  { category: '餐厅', title: '学生餐', description: '学生餐示例。', src: asset('dining/tray-01') },
  { category: '餐厅', title: '学生餐', description: '学生餐示例。', src: asset('dining/tray-02') },
  { category: '餐厅', title: '早餐', description: '早餐示例。', src: asset('dining/breakfast-01') },
  { category: '餐厅', title: '早餐', description: '早餐示例。', src: asset('dining/breakfast-02') },
  { category: '餐厅', title: '现做煎蛋', description: '早餐时现做煎蛋。', src: asset('dining/egg-station') },
  { category: '设施', title: '舞蹈室', description: '校内舞蹈室。', src: asset('facility/dance') },
  { category: '设施', title: '电影室', description: '校内电影室。', src: asset('facility/movie') },
  { category: '设施', title: '健身房', description: '校内健身房。', src: asset('facility/gym-01') },
  { category: '设施', title: '健身房', description: '健身房器材。', src: asset('facility/gym-02') },
  { category: '设施', title: '乒乓球室', description: '校内乒乓球室。', src: asset('facility/table-tennis') },
];

export const TALK_ALBUM_DESCRIPTIONS = {
  校园: '入口、前台、走廊和休息区',
  教室: '一对一、小组教室和自习区',
  住宿: '金树宿舍和校内主楼宿舍',
  餐厅: '学生餐厅和工作日三餐',
  设施: '舞蹈室、电影室、健身房和乒乓球室',
} as const;

const room = (file: string) => asset(`rooms/${file}`);
const ROOM_HIGHLIGHTS = ['含工作日三餐（周末和公众假期不供餐）', '房内设施以学校分配的房间为准'];

/**
 * The school's room photos are filed by building, not by room type (Golden Tree: single, double and family rooms;
 * main building: 3+1 and quad rooms), so each building's room types share its photos, as CIA's suite does.
 */
export const TALK_ROOM_PROFILES: PhRoomProfile[] = [
  {
    id: 'golden-tree', label: '金树宿舍（单人房、双人房、家庭房）', location: '校外',
    suitable: '想要更多私人空间的成人和亲子家庭',
    note: '在学校对面。学校的房间照片没有注明是哪种房型，床的数量和摆放以入住房型为准。',
    highlights: ROOM_HIGHLIGHTS,
    rateIds: ['single', 'double', 'family2', 'family3', 'family4', TALK_FAMILY_SHARE_ROOM_ID],
    image: room('gt-01'),
    gallery: ['gt-01', 'gt-02', 'gt-03', 'gt-04', 'gt-05', 'gt-bath', 'gt-balcony'].map(room),
    imageAlt: 'TALK金树宿舍房间实景',
  },
  {
    id: 'main-dorm', label: '校内主楼（三人间+1名老师、四人间）', location: '校内',
    suitable: '想下楼就上课、控制预算的学生',
    note: '在教学楼里。三人间+1名老师是三名学生和一位菲律宾老师同住；学校的照片没有区分这两种房型。',
    highlights: ROOM_HIGHLIGHTS,
    rateIds: ['triple-teacher', 'quad'],
    image: room('main-01'),
    gallery: ['main-01', 'main-02', 'main-03', 'main-04', 'main-bath', 'main-sink'].map(room),
    imageAlt: 'TALK校内主楼宿舍实景',
  },
];

export const TALK_DORM_RULES = [
  { title: '用餐', text: '工作日三餐在学校餐厅；周末和公众假期不供餐。家庭房2027年1月3日前不含餐，从1月3日起含工作日三餐。' },
  { title: '电费', text: '单人房每4周用电超过5,000比索的部分，学校可能另外收取。' },
  { title: '宿舍费用', text: '维护及水电杂费只向住学校宿舍的学生收取，走读不收。' },
];

/** The school's reference timetable (website): ten 40-minute periods; each course fills 1–8 of them. */
export const TALK_SCHEDULE: DailyScheduleRow[] = [
  { time: '07:15–08:00', activity: '早餐', kind: 'meal' },
  { time: '08:50–09:30', activity: '第1节', kind: 'class' },
  { time: '09:40–10:20', activity: '第2节', kind: 'class' },
  { time: '10:30–11:10', activity: '第3节', kind: 'class' },
  { time: '11:20–12:00', activity: '第4节', kind: 'class' },
  { time: '12:00–13:00', activity: '午餐', kind: 'meal' },
  { time: '13:00–13:40', activity: '第5节', kind: 'class' },
  { time: '13:50–14:30', activity: '第6节', kind: 'class' },
  { time: '14:40–15:20', activity: '第7节', kind: 'class' },
  { time: '15:30–16:10', activity: '第8节', kind: 'class' },
  { time: '16:20–17:00', activity: '第9节', kind: 'class' },
  { time: '17:10–17:50', activity: '第10节', kind: 'class' },
  { time: '17:50–18:50', activity: '晚餐', kind: 'meal' },
];

export const TALK_COURSE_GROUP_IDS = {
  oneOnOne: ['talk4', 'talk6', 'senior', 'one-class'],
  hybrid: ['talk4-hybrid', 'talk6-hybrid', 'one-group'],
  examBusiness: ['toeic', 'ielts', 'business'],
  special: ['golf', 'internship', 'barista'],
} as const;

const ALL_COURSE_IDS = Object.values(TALK_COURSE_GROUP_IDS).flat();

export const TALK_COURSE_DETAIL_GUIDES: CourseDetailGuide[] = [
  {
    icon: 'tune',
    title: 'TALK课程怎么上',
    subtitle: '一对一为主',
    courseIds: ALL_COURSE_IDS,
    facts: [
      { label: '每节课', value: '40分钟' },
      { label: '一对一', value: '按所选课程每天1–6节' },
      { label: '小组课', value: '一般最多8人' },
      { label: '分级', value: '第一天分级测试后，由学校安排老师和课表' },
    ],
    points: ['到校后换课一般从下一周开始，以学校安排为准。'],
  },
  {
    icon: 'groups',
    title: 'Hybrid A/J 小组课',
    subtitle: '按年龄分组',
    courseIds: ['talk4-hybrid', 'talk6-hybrid'],
    facts: [
      { label: 'A', value: '成人小组' },
      { label: 'J', value: '7–15岁青少年小组' },
      { label: '每天', value: '2节小组课，加4节或6节一对一' },
    ],
    points: ['小组的具体内容由学校按年龄和水平安排。'],
  },
  {
    icon: 'fact_check',
    title: '托业和雅思',
    subtitle: '模拟考按学校安排',
    courseIds: ['toeic', 'ielts'],
    facts: [
      { label: '托业', value: '学校一般每周安排两次模拟考' },
      { label: '雅思', value: '学校一般每两周安排一次模拟考' },
      { label: '学习周数', value: '学校说明：雅思不满8周以打基础为主' },
    ],
    points: ['TALK没有保分课程。'],
  },
  {
    icon: 'sports_golf',
    title: '高尔夫英语',
    subtitle: '每天2节一对一',
    courseIds: ['golf'],
    facts: [
      { label: '练习场教学', value: '学校网站参考价：每小时1,500比索' },
      { label: '下场教学', value: '学校网站参考价：5,000比索' },
      { label: '租杆', value: '学校网站参考价：每天1,500比索；果岭费和球童费另付' },
      { label: '球场', value: '学校附近的球场一般约5–10分钟车程' },
    ],
    points: ['高尔夫费用不含在学费里，到校后自付，以球场和学校当时的价格为准。'],
  },
  {
    icon: 'work',
    title: '实习和咖啡师课程',
    subtitle: '只开8周',
    courseIds: ['internship', 'barista'],
    facts: [
      { label: '每天', value: '5节一对一 + 约3小时在职实习（OJT）' },
      { label: '学费', value: '实习课程8周2,650美元，咖啡师课程8周2,900美元' },
    ],
    points: ['实习地点和内容以学校实际安排为准。'],
  },
  {
    icon: 'family_restroom',
    title: '孩子与家庭',
    subtitle: '家庭房整间计价',
    courseIds: ['talk4-hybrid', 'talk6-hybrid'],
    facts: [
      { label: 'J小组', value: '7–15岁' },
      { label: '家庭房', value: '整间价格：双人1,900、三人2,600、四人3,200美元／4周' },
      { label: '家庭房用餐', value: '2027年1月3日前不含餐，从1月3日起含工作日三餐' },
    ],
    points: ['未成年人的入学和陪同要求，以及家长只陪读不上课的费用，请先向顾问确认。'],
  },
  {
    icon: 'rule',
    title: '上课规定',
    subtitle: '所有课程',
    facts: [
      { label: '上课日', value: '学校规定每4周至少18个上课日（含第一天）' },
      { label: '公众假期', value: '停课，见2027年假期表' },
      { label: '结业', value: '学校提供学习报告' },
    ],
    points: ['周一遇公众假期时，分级测试和说明会顺延到周二。'],
  },
];

const FIRST_DAY = [
  { label: '周一 09:30–12:00', value: '英语分级测试' },
  { label: '周一 15:00–16:30', value: '新生说明会' },
  { label: '周二 08:40', value: '到前台领教材，之后开始正式上课' },
];

export const TALK_PRACTICAL_GUIDES: CampusPracticalGuide[] = [
  { icon: 'event', eyebrow: 'FIRST DAY', title: '到校第一天', facts: FIRST_DAY, note: '周一遇公众假期时顺延到周二。到校学杂费一般在第一天用比索现金缴纳。入境和签证材料由思达启航顾问逐项帮你核对。' },
  {
    icon: 'restaurant',
    eyebrow: 'MEALS',
    title: '用餐',
    facts: [
      { label: '工作日', value: '一般早餐07:15–08:00、午餐12:00–13:00、晚餐17:50–18:50' },
      { label: '周末和假期', value: '学校不供餐，需要自己安排' },
      { label: '家庭房', value: '2027年1月3日前不含餐，从1月3日起含工作日三餐' },
    ],
    note: '以上是学校的一般安排，可能调整，以学校通知为准。',
  },
  {
    icon: 'cleaning_services',
    eyebrow: 'SCHOOL SERVICES',
    title: '看病与购物',
    facts: [
      { label: '看病', value: '校内有医务室，附近有医院' },
      { label: '购物', value: 'SM City Clark约15分钟车程' },
    ],
    note: '学校服务以学校当时安排为准。',
  },
  {
    icon: 'payments',
    eyebrow: 'OTHER FEES',
    title: '其他收费',
    facts: [
      { label: '教材', value: '每本约170–500比索，从押金中扣除' },
      { label: '单人房电费', value: '每4周用电超过5,000比索的部分可能另收' },
      { label: '克拉克机场接机', value: '单人1,000比索，家庭每人500比索' },
      { label: '马尼拉机场接机', value: '单人5,500比索，家庭一共7,000比索' },
    ],
    note: '到校学杂费用比索现金缴纳，请保留收据。',
  },
];

/** The school's 2027 holidays (school website): every listed day; the template adds each weekday. */
export const TALK_HOLIDAY_CALENDARS: HolidayCalendar[] = [
  {
    year: 2027,
    label: '规划2027年入学时优先查看',
    months: [
      { month: 1, holidays: [{ day: '1日', name: '元旦' }] },
      { month: 2, holidays: [{ day: '6日', name: '春节（特别假日）' }] },
      {
        month: 3,
        holidays: [
          { day: '11日', name: '开斋节', provisional: true },
          { day: '25日', name: '濯足节' },
          { day: '26日', name: '耶稣受难日' },
          { day: '27日', name: '复活节前的星期六' },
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
      {
        month: 8,
        holidays: [
          { day: '21日', name: '尼诺·阿基诺纪念日' },
          { day: '30日', name: '国家英雄日' },
        ],
      },
      {
        month: 11,
        holidays: [
          { day: '1日', name: '万圣节' },
          { day: '2日', name: '万灵节' },
          { day: '30日', name: '博尼法西奥日' },
        ],
      },
      {
        month: 12,
        holidays: [
          { day: '8日', name: '圣母无原罪瞻礼' },
          { day: '24日', name: '平安夜' },
          { day: '25日', name: '圣诞节' },
          { day: '30日', name: '黎刹日' },
          { day: '31日', name: '除夕' },
        ],
      },
    ],
  },
];

export const TALK_HOLIDAY_FOOTNOTE = '开斋节和宰牲节的日期待政府公布；学校有时会调整假日，以学校通知为准。周一遇假日时，新生分级测试和说明会顺延到周二。';

export const TALK_FAQS: FaqItem[] = [
  { question: '网页报价按哪份价格？', answer: '按学校2026年9月更新的价格表：课程按周数等比例计算，住宿1–3周按4周价的45%／65%／85%。2027年如有调价，以学校通知为准。' },
  { question: '家庭房怎么报价？', answer: '家庭房是整间价格。请用多人报价：一位家人选整间家庭房，其他家人选“家庭房同住家人”（房费已含在整间价里）；每位家人的课程和到校学杂费各自计算。家庭房2027年1月3日前不含餐，从1月3日起含工作日三餐。' },
  { question: '周末学校供餐吗？', answer: '不供。住宿费含工作日三餐（家庭房2027年1月3日起），周末和公众假期需要自己安排吃饭。' },
  { question: '可以不住学校宿舍吗？', answer: '可以走读：不收住宿费和维护及水电杂费，押金5,000比索（读雅思、托业为10,000比索）。' },
  { question: '三人间+1名老师是什么房型？', answer: '三名学生和一位菲律宾老师同住的房间，在校内主楼，每人每4周750美元。' },
  { question: '页面上的报价包含全部费用吗？', answer: '学校费用包含注册费、课程费和住宿费；到校学杂费单独列出，两者分开显示，不相加。接机、教材和高尔夫费用另付。' },
  { question: '思达启航会协助签证和入境吗？', answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续，你只需要按顾问指引准备个人资料。' },
];

export const TALK_FINAL_CTA_BADGES = ['免费选校建议', '确认空房和价格', '签证与入境协助'];

/**
 * The school's two 2026 offers (posters in the school's Drive, 2026-12-03). The quote applies them to courses
 * starting by 2026-12-27; each card hides itself once no later start can use it.
 */
export const TALK_OFFERS: PhOfferCard[] = [
  {
    icon: 'percent', title: '2026下半年学费半价', amount: '学费5折',
    text: '报名至少4周课程并住学校宿舍，在校期间配合学校每两周一次的社群推广；所有课程都可以参加。',
    detail: '只减学费，住宿不打折；活动到2026年底。两项优惠的条件都符合时可以同时用。',
    until: '2026-12-28', promotionIds: [TALK_HALF_PRICE_RULE_ID],
  },
  {
    icon: 'celebration', title: '圣诞节多送1周', amount: '报2周以上送1周',
    text: '2026/12/21–2027/01/01期间开课（12月20日或27日周日入住），报名至少2周，多送1周课程和住宿。',
    detail: '免费那周照常交到校学杂费；实习和咖啡师课程只开8周，不参加。两项优惠的条件都符合时可以同时用。',
    until: '2026-12-28', promotionIds: [TALK_CHRISTMAS_RULE_ID],
  },
];

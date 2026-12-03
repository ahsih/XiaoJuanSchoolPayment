// Text and data of the two GITC College pages (Iloilo and Cebu campus), from the school's own Google Drive folder
// (read 2026-11-30): the English brochure of 2026-11-11 and Chinese manual filed under "From 15 Feb 2027", the
// Chinese manual of 2026-09-03, the Iloilo IELTS & TOEIC Score Guarantee sheets (CN/EN, 2026-11-26), the 2026 local-fee
// sheet, the campus orientation and rules files and the permit folder. Photos and videos are in gitc-media.ts. The
// shared Philippine school template reads this through gitc-page-profile.ts. Keep it pure data (no Angular, DOM or
// storage). Never add the school's phone, email, website, social accounts, street address or QR codes.
import type {
  BasicInfoRow,
  CampusBuildingCard,
  CampusPracticalGuide,
  CourseDetailGuide,
  DailyScheduleRow,
  FaqItem,
} from '../cia-school/cia-page-content';
import { SCHOOL_REFERENCE_NOTE } from '../school-page/school-reference-note';
import type { GitcCampus } from './gitc-content-config';

/** Closes every content section once; the same line as on every Philippine school page. */
export const GITC_REFERENCE_NOTE = SCHOOL_REFERENCE_NOTE;

export const GITC_ROUTES: Readonly<Record<GitcCampus, string>> = {
  iloilo: '/philippines-study/iloilo/gitc-college-international-language-center',
  cebu: '/philippines-study/cebu/gitc-college-cebu-campus',
};

export const GITC_PAGE_TEXT: Readonly<Record<GitcCampus, {
  heroLead: string; advisorText: string; campusIntro: string; galleryIntro: string; coursesIntro: string;
  roomsPhotoIntro: string; finalCtaTitle: string; finalCtaText: string;
}>> = {
  iloilo: {
    heroLead: 'GITC学院（Green International Technological College）的伊洛伊洛主校区：语言中心设在获菲律宾高等教育委员会认可的四年制学院里，校内是英国文化协会雅思机考考点，开设雅思／托业保分班；学生住学校安排的公寓，每天坐免费接驳车上学。',
    advisorText: 'GITC伊洛伊洛最大的特点是“备考和考试在同一个地方”：雅思保分班每天有分项测验、每周和每月模考，晚上4小时必修晚自习有老师在场，学校本身就是雅思机考考点。2027/02/15起开课的保分班还设了达标现金奖励。住宿是带泳池和健身房的公寓，适合想安静冲分、生活上又想舒服一点的成人。',
    campusIntro: '语言中心在GITC学院的教学楼里，和当地大学生在同一栋楼上课；学生住学校安排的公寓，接驳车约10分钟到校。',
    galleryIntro: '按区域查看学院教学楼、课堂、公寓和课外活动；相册内用左右箭头或缩略图切换，点击主图可放大。',
    coursesIntro: '按学习目标分组，每门课下面是每天的课时；点开可看适合人群和说明。每节课45分钟。',
    roomsPhotoIntro: '点选公寓查看实景；各房型价格见上方住宿费表。',
    finalCtaTitle: '想确认GITC伊洛伊洛的保分班名额和公寓空房？',
    finalCtaText: '告诉顾问你现在的分数、目标分、入学日期和想住的公寓，我们帮你确认名额和房间，并做一份完整报价。',
  },
  cebu: {
    heroLead: 'GITC学院（Green International Technological College）的宿务校区，在麦克坦岛拉普拉普市：校内是胶囊式宿舍，每人一个独立胶囊床位，含一日三餐，老师也住在校内；课程从综合英语到雅思、托业保分班，周末方便出海和去宿务市区。',
    advisorText: 'GITC宿务校区的教学、住宿和餐厅都在同一栋楼里，校内是胶囊式宿舍、每人一个独立胶囊床位，价格不高，适合预算有限、又想要自己独立床位空间的学生。想集中冲雅思、托业高分，学校建议去伊洛伊洛校区：那里的保分课程更专业，校内就是雅思机考考点。',
    campusIntro: '教学区、胶囊宿舍、餐厅和休息区都在同一栋楼里；也可以住Newtown一带的校外公寓，坐校车上学。',
    galleryIntro: '按区域查看校园、教室、宿舍、餐厅和设施；相册内用左右箭头或缩略图切换，点击主图可放大。',
    coursesIntro: '按学习目标分组，每门课下面是每天的课时；点开可看适合人群和说明。每节课45分钟。',
    roomsPhotoIntro: '点选房型查看实景；各房型价格见上方住宿费表。',
    finalCtaTitle: '想确认GITC宿务校区的空房和报价？',
    finalCtaText: '告诉顾问你的入学日期、周数和想住的房型，我们帮你确认房间，并做一份完整报价。',
  },
};

export const GITC_QUICK_INFO: Readonly<Record<GitcCampus, ReadonlyArray<{ icon: string; title: string; text: string }>>> = {
  iloilo: [
    { icon: 'account_balance', title: '四年制学院', text: '语言中心设在获菲律宾高等教育委员会认可的GITC学院里' },
    { icon: 'fact_check', title: '雅思机考考点', text: '英国文化协会雅思机考在校内举行' },
    { icon: 'workspace_premium', title: '雅思／托业保分班', text: '每月第三个周一开课，达标另有现金奖励' },
    { icon: 'schedule', title: '每节45分钟', text: '一对一和小组课；保分班每天18:30–22:30晚自习' },
    { icon: 'apartment', title: '公寓住宿', text: 'One Spatial、Avida等公寓，含三餐和免费接驳车' },
    { icon: 'pool', title: '泳池和健身房', text: '公寓里的泳池和健身房可免费使用' },
  ],
  cebu: [
    { icon: 'location_on', title: '麦克坦岛', text: '宿务拉普拉普市，离机场近，周末方便出海' },
    { icon: 'bed', title: '单人胶囊床位', text: '校内胶囊宿舍每人一个独立胶囊，含一日三餐' },
    { icon: 'menu_book', title: 'ESL到保分班', text: '综合英语、口语强化、托业／雅思基础和保分班' },
    { icon: 'schedule', title: '每节45分钟', text: '一对一和小组课；周日至周四晚上有晚自习' },
    { icon: 'weekend', title: '休息区和餐厅', text: '教学、宿舍、餐厅都在同一栋楼' },
    { icon: 'scuba_diving', title: '海上活动', text: '潜水、跳岛、宿务海洋公园等，费用自付' },
  ],
};

/** Key facts under the hero title (compact layout). */
export const GITC_OVERVIEW_FACTS: Readonly<Record<GitcCampus, ReadonlyArray<{ icon: string; label: string; value: string }>>> = {
  iloilo: [
    { icon: 'location_on', label: '位置', value: '菲律宾班乃岛伊洛伊洛市；学生住的公寓坐学校接驳车约10分钟到校' },
    { icon: 'history_edu', label: '学校', value: '2003年以C&C语言中心起步，2019年升格为GITC学院；学院开设旅游管理学士课程，语言中心和当地大学生在同一栋楼上课' },
    { icon: 'menu_book', label: '课程', value: '综合英语基础／常规、口语强化、托业／雅思基础、雅思保分班和托业保分班' },
    { icon: 'fact_check', label: '考试', value: '校内是英国文化协会（British Council）雅思机考考点；每月最后一个周五有全校月考' },
    { icon: 'apartment', label: '住宿', value: 'One Spatial、Avida等公寓，含一日三餐（周末也有）和免费接驳车；水电按实际用量另付' },
    { icon: 'event', label: '入学', value: '周日入住、周六退房；伊洛伊洛保分班每月第三个周一开课' },
  ],
  cebu: [
    { icon: 'location_on', label: '位置', value: '菲律宾宿务麦克坦岛拉普拉普市，从麦克坦宿务国际机场接机' },
    { icon: 'history_edu', label: '学校', value: 'GITC学院（2003年以C&C语言中心起步）在宿务开设的校区；菲律宾移民局认可接收外国学生' },
    { icon: 'menu_book', label: '课程', value: '综合英语基础／常规、口语强化、托业／雅思基础、雅思保分班和托业保分班' },
    { icon: 'schedule', label: '课时', value: '每节45分钟；周日至周四19:00–21:00晚自习，保分班必修' },
    { icon: 'bed', label: '住宿', value: '校内是胶囊式宿舍，每人一个独立胶囊床位（标准／加大），淋浴和储物柜共用，含一日三餐；也可住Newtown一带的校外公寓，坐校车上学' },
    { icon: 'event', label: '入学', value: '周日入住、周六退房' },
  ],
};

export const GITC_BASIC_INFO: Readonly<Record<GitcCampus, BasicInfoRow[]>> = {
  iloilo: [
    { label: '学校', value: 'GITC College（Green International Technological College）伊洛伊洛校区' },
    { label: '位置', value: '菲律宾伊洛伊洛市' },
    { label: '成立', value: '2003年（C&C语言中心）；2019年升格为GITC学院' },
    { label: '课程', value: '综合英语、口语强化、托业／雅思基础、雅思保分班、托业保分班' },
    { label: '住宿', value: '学校安排的公寓（One Spatial、Avida等），含三餐和免费接驳车' },
    { label: '入学', value: '每周日入住；保分班每月第三个周一开课' },
  ],
  cebu: [
    { label: '学校', value: 'GITC College（Green International Technological College）宿务校区' },
    { label: '位置', value: '菲律宾宿务麦克坦岛拉普拉普市' },
    { label: '课程', value: '综合英语、口语强化、托业／雅思基础、雅思保分班、托业保分班' },
    { label: '住宿', value: '校内单人胶囊床位（标准／加大），或校外公寓单人间／双人间，含三餐' },
    { label: '入学', value: '每周日入住' },
  ],
};

export const GITC_SUITABLE_FOR: Readonly<Record<GitcCampus, string[]>> = {
  iloilo: [
    '有明确雅思或托业目标分、想集中备考的成人',
    '想在学习的地方直接考雅思机考的学生',
    '想住带泳池和健身房的公寓、自己安排生活的学生',
    '想在安静城市学习，周末去长滩岛或吉马拉斯岛的学生',
  ],
  cebu: [
    '预算有限、又想要自己独立床位空间的学生',
    '想把教室、宿舍和餐厅都放在同一栋楼里的学生',
    '想打好英语基础、周末体验海上活动的学生',
  ],
};

export const GITC_NOT_SUITABLE_FOR: Readonly<Record<GitcCampus, string[]>> = {
  iloilo: [
    '想住校内宿舍的学生：伊洛伊洛校区只有校外公寓，每天坐接驳车上学',
    '不能保证全勤和每天4小时晚自习的学生，不适合读保分班',
  ],
  cebu: [
    '想集中冲雅思、托业高分的学生：学校建议去伊洛伊洛校区',
    '想要独立房间和独立卫浴的学生：校内是胶囊床位、淋浴共用，可以改住校外公寓',
  ],
};

export const GITC_CAMPUS_BUILDINGS: Readonly<Record<GitcCampus, CampusBuildingCard[]>> = {
  iloilo: [
    { code: 'COLLEGE', title: 'GITC学院教学楼', icon: 'account_balance', facilities: ['一对一教室和小组教室', '雅思机考考场', '和当地大学生在同一栋楼上课'] },
    { code: 'STUDY', title: '学习', icon: 'menu_book', facilities: ['自习室开放到22:00', '每天分项测验，每周和每月模考', '学期内免费线上英语课（每周2次，每次25分钟）'] },
    { code: 'CONDO', title: '公寓', icon: 'apartment', facilities: ['One Spatial、Avida、SMDC、Mega World', '泳池、健身房，厨房设备齐全', '免费接驳车约10分钟到校'] },
    { code: 'LIFE', title: '生活与活动', icon: 'beach_access', facilities: ['长滩岛、吉马拉斯岛、Gigantes群岛', '高尔夫', '周末可约老师陪同出游练英语'] },
  ],
  cebu: [
    { code: 'STUDY', title: '教学区', icon: 'school', facilities: ['一对一教室和小组教室', '自习室开放到22:00', '每月最后一个周五全校月考'] },
    { code: 'DORM', title: '校内胶囊宿舍', icon: 'bed', facilities: ['每人一个独立的胶囊床位', '标准和加大两种尺寸', '老师也住在校内宿舍'] },
    { code: 'LIFE', title: '餐厅与休闲', icon: 'restaurant', facilities: ['学生餐厅，一日三餐', '休息区和小卖部', '淋浴间、化妆间和储物柜'] },
    { code: 'SEA', title: '周末活动', icon: 'scuba_diving', facilities: ['潜水体验、帆伞、香蕉船', 'Hilutungan跳岛、奥斯洛布', '宿务海洋公园、宿务野生动物园'] },
  ],
};

/** Licence strip: text only; the documents carry addresses and are never published. */
export const GITC_LICENSE: Readonly<Record<GitcCampus, { title: string; items: string[]; note: string }>> = {
  iloilo: {
    title: '办学资质已核验',
    items: [
      '菲律宾高等教育委员会（CHED）政府认可：旅游管理理学学士课程（2025年2月签发，自2025–2026学年起）',
      '菲律宾技术教育与技能发展署（TESDA）英语课程登记（有效至2028年10月3日）',
      '菲律宾移民局外国学生招收资格认可（学生据此办理SSP学习许可）',
      'IDP雅思纸笔考试官方考点认证（2024年5月，有效至2027年6月）',
    ],
    note: '证件可向思达启航顾问索取查看',
  },
  cebu: {
    title: '办学资质已核验',
    items: [
      '菲律宾移民局外国学生招收资格认可：宿务校区（2026年3月批准，有效至2030年10月8日）',
      '菲律宾技术教育与技能发展署（TESDA）英语课程登记：宿务校区（有效至2030年10月8日）',
    ],
    note: '证件可向思达启航顾问索取查看',
  },
};

/** Daily reference timetable from the 2027 brochure and both campuses' orientation files. */
export const GITC_SCHEDULE: DailyScheduleRow[] = [
  { time: '07:00–08:00', activity: '早餐（周末和假日08:00–09:00）', kind: 'meal' },
  { time: '08:00–08:45', activity: '第1节', kind: 'class' },
  { time: '08:55–09:40', activity: '第2节', kind: 'class' },
  { time: '09:50–10:35', activity: '第3节', kind: 'class' },
  { time: '10:45–11:30', activity: '第4节', kind: 'class' },
  { time: '11:40–12:25', activity: '第5节', kind: 'class' },
  { time: '12:25–13:25', activity: '午餐', kind: 'meal' },
  { time: '13:25–14:10', activity: '第6节', kind: 'class' },
  { time: '14:20–15:05', activity: '第7节', kind: 'class' },
  { time: '15:15–16:00', activity: '第8节', kind: 'class' },
  { time: '16:10–16:55', activity: '第9节', kind: 'class' },
  { time: '16:55–18:00', activity: '晚餐和休息', kind: 'meal' },
  { time: '18:00–19:00', activity: '晚间选修课（自选）', kind: 'activity' },
  { time: '19:00–21:00', activity: '晚自习（周日至周四；保分班必修）', kind: 'test' },
  { time: '21:00', activity: '门禁（周日至周四）', kind: 'free' },
];
export const GITC_SCHEDULE_AFTERNOON_START = 7;

const IELTS_TARGETS = [
  { label: '零基础 → 6.0+', value: '24周' },
  { label: '4.0+ → 5.5+', value: '12周' },
  { label: '5.0+ → 6.0+', value: '12周' },
  { label: '5.0+ → 6.5+', value: '20周' },
  { label: '5.0+ → 7.0+', value: '24周' },
];

/** Iloilo program sheet (2026-11-26): LC+RC target and TOEIC Speaking level. */
const TOEIC_TARGETS_ILOILO = [
  { label: '零基础 → 550+（口语IM 1+）', value: '24周' },
  { label: '400+ → 650+（口语IM 2+）', value: '12周' },
  { label: '400+ → 750+（口语IM 3·IH+）', value: '16周' },
  { label: '500+ → 750+（口语IM 3·IH+）', value: '12周' },
  { label: '500+ → 850+（口语AL+）', value: '20周' },
  { label: '500+ → 950+（口语AM·AH+）', value: '24周' },
];

/** 2027 brochure, common program pages. */
const TOEIC_TARGETS_BROCHURE = [
  { label: '零基础 → 550+（口语IL+）', value: '24周' },
  { label: '400+ → 650+（口语IM 1+）', value: '12周' },
  { label: '400+ → 750+（口语IM 3+）', value: '16周' },
  { label: '500+ → 750+（口语IM 3+）', value: '12周' },
  { label: '500+ → 850+（口语AL+）', value: '20周' },
  { label: '500+ → 950+（口语AM+）', value: '24周' },
];

const TESOL_GUIDE: CourseDetailGuide = {
  icon: 'co_present',
  title: '同时读TESOL英语教师课程',
  subtitle: '至少4周 · 西米沙鄢州立大学（WVSU）',
  facts: [
    { label: '形式', value: '线上40节，周末上课；具体时间按WVSU的校历安排' },
    { label: '费用', value: '约12,000比索，以学校通知为准' },
    { label: '搭配', value: '和在GITC读的任一课程同时进行' },
  ],
  points: ['想加报请先告诉顾问，由顾问向学校确认开课时间和费用；报价器不计入这项费用。'],
};

const LEVEL_GUIDE: CourseDetailGuide = {
  icon: 'stairs',
  title: '考试与课时',
  subtitle: '所有课程通用',
  facts: [
    { label: '课时', value: '每节45分钟，课间休息10分钟' },
    { label: '月考', value: '每月最后一个周五全校月考（托业／雅思题型 + 面试 + 写作），不参加不发结业证书' },
    { label: '加购一对一', value: '每天加1节，每4周150美元，可在报价的“学生情况”里选择' },
    { label: '线上课', value: '学习期间免费线上英语课，每周2次，每次25分钟' },
  ],
  points: [],
};

export const GITC_COURSE_DETAIL_GUIDES: Readonly<Record<GitcCampus, CourseDetailGuide[]>> = {
  iloilo: [
    {
      icon: 'workspace_premium',
      title: '雅思保分班（2027/02/15起开课）',
      subtitle: '12／16／20／24周 · 每月第三个周一开课',
      courseIds: ['ielts-guarantee'],
      facts: IELTS_TARGETS,
      points: [
        '出发前参加线上分级测试，确定入学分数和目标分数；按上表选择周数。',
        '每天分项测验并讲解答案，每周和每月模考；官方雅思可在校内的英国文化协会机考考点参加，考试费自付。',
        '每期名额：雅思10人、托业10人，先报先得；现在接受2027/02/15开课的报名。',
        '2027/02/14前开课的保分班按学校现行安排：3节一对一 + 4节小组课，保分条件以报名时学校确认为准。',
      ],
      notice: '保分条件、现金奖励和名额以学校当期规定为准，报名前顾问会和你逐项确认。',
    },
    {
      icon: 'workspace_premium',
      title: '托业保分班（2027/02/15起开课）',
      subtitle: '12／16／20／24周 · 听力+阅读和口语双目标',
      courseIds: ['toeic-guarantee'],
      facts: TOEIC_TARGETS_ILOILO,
      points: [
        '出发前参加线上分级测试，确定入学分数和目标分数；按上表选择周数。',
        '现金奖励只按托业听力+阅读（LC+RC）的分数计算；官方考试费自付。',
        '2027/02/14前开课的保分班按学校现行安排：3节一对一 + 4节小组课，保分条件以报名时学校确认为准。',
      ],
      notice: '保分条件、现金奖励和名额以学校当期规定为准，报名前顾问会和你逐项确认。',
    },
    {
      icon: 'rule',
      title: '保分班规定与未达标续读',
      subtitle: '雅思和托业保分班通用',
      courseIds: ['ielts-guarantee', 'toeic-guarantee'],
      facts: [
        { label: '出勤', value: '全部课程都要上，不得无故缺课；严格遵守校规' },
        { label: '晚自习', value: '每天18:30–22:30必修晚自习（4小时，老师在场）' },
        { label: '模考', value: '所有规定的考试都要参加；模考连续2周以上没有进步的，周末至少自习4小时，直到成绩回升' },
        { label: '未达标', value: '遵守全部规定仍没达到目标分，可免学费继续上课直到达标（只免学费，住宿、餐费和其他费用照付）' },
      ],
      points: [
        '保分班报名后不退费，也不参加学校的其他优惠活动（学校规定）。',
      ],
    },
    {
      icon: 'paid',
      title: '达标现金奖励',
      subtitle: '伊洛伊洛校区2027/02/15起开课的保分班',
      courseIds: ['ielts-guarantee', 'toeic-guarantee'],
      facts: [
        { label: '雅思示例', value: '4.5分 → 7.0分：提高2.5分 × 200 = 500美元' },
        { label: '托业示例', value: '400分 → 900分：提高100分 × 5 = 500美元（只算听力+阅读）' },
        { label: '超过目标', value: '超过目标分数的部分，另有额外奖励' },
      ],
      points: [
        '领取条件：达到目标分数；提交官方成绩单复印件；在个人社交平台发布学习心得（文字至少1页A4纸），并同意学校使用。',
        '违反保分班规定的，即使达到目标分数也不发放现金奖励。',
      ],
      notice: '奖励示例和领取条件按学校2026年11月的保分班资料；以学校当期规定为准。',
    },
    {
      icon: 'support_agent',
      title: '学校的雅思／托业顾问',
      subtitle: 'Ms. Odette',
      courseIds: ['ielts-guarantee', 'toeic-guarantee', 'pre-exam'],
      facts: [
        { label: '学校介绍', value: '专注雅思和托业教学24年，曾在韩国的大学担任特聘讲师' },
      ],
      points: ['具体授课老师由学校按分级结果安排。'],
    },
    LEVEL_GUIDE,
    TESOL_GUIDE,
  ],
  cebu: [
    {
      icon: 'workspace_premium',
      title: '雅思保分班',
      subtitle: '12／16／20／24周',
      courseIds: ['ielts-guarantee'],
      facts: IELTS_TARGETS,
      points: [
        '官方雅思在GITC伊洛伊洛校区的考点举行；在外地考试的交通和住宿自理，考试费自付。',
        '学校建议：想集中冲雅思高分，可优先考虑伊洛伊洛校区的保分班。',
      ],
      notice: '保分条件以学校当期规定为准，报名前顾问会和你逐项确认。',
    },
    {
      icon: 'workspace_premium',
      title: '托业保分班',
      subtitle: '12／16／20／24周 · 听力+阅读和口语双目标',
      courseIds: ['toeic-guarantee'],
      facts: TOEIC_TARGETS_BROCHURE,
      points: ['考试费自付；在外地考试的交通和住宿自理。'],
      notice: '保分条件以学校当期规定为准，报名前顾问会和你逐项确认。',
    },
    {
      icon: 'rule',
      title: '保分班规定与未达标续读',
      subtitle: '雅思和托业保分班通用',
      courseIds: ['ielts-guarantee', 'toeic-guarantee'],
      facts: [
        { label: '出勤', value: '全勤（只接受病假等正当请假）；作业全部按时完成；遵守全部校规' },
        { label: '晚自习', value: '课后必修晚自习（学校规定每天3小时，具体时段按学校安排）' },
        { label: '月考', value: '每月最后一个周五的月考必须参加' },
        { label: '未达标', value: '符合全部条件仍没达到目标分数，可免学费继续上课直到达标' },
      ],
      points: [
        '学校还要求保分班期间不谈恋爱。',
        '回国参加考试、30天内没有回到学校的，保分条件全部失效。',
      ],
    },
    LEVEL_GUIDE,
    TESOL_GUIDE,
  ],
};

export const GITC_PRACTICAL_GUIDES: Readonly<Record<GitcCampus, CampusPracticalGuide[]>> = {
  iloilo: [
    {
      icon: 'flight_land',
      eyebrow: 'ARRIVAL',
      title: '抵达与接机',
      facts: [
        { label: '入住', value: '周日入住、周六退房' },
        { label: '接机', value: '伊洛伊洛机场1,000比索；卡利博机场（长滩岛附近）5,000比索' },
        { label: '上学', value: '每天早上7:00在公寓会所前坐学校接驳车，约10分钟到校' },
      ],
      note: '入境和签证材料由思达启航顾问逐项帮你核对；eTravel入境登记也由顾问协助填写。',
    },
    {
      icon: 'apartment',
      eyebrow: 'CONDO LIFE',
      title: '公寓生活',
      facts: [
        { label: '房租', value: '按公寓实际房租计，含一日三餐（周末也有）' },
        { label: '设施', value: '泳池、健身房可免费使用，厨房设备齐全' },
        { label: '水电', value: '按实际用量另付' },
        { label: '洗衣', value: '外包洗衣服务，每天都可送洗' },
        { label: '家人', value: '家人可以只住不上课' },
      ],
      note: '房间、楼层和同住人由学校按空房安排；满房时学校可能提供其他房型。',
    },
    {
      icon: 'rule',
      eyebrow: 'RULES',
      title: '作息与规定',
      facts: [
        { label: '保险', value: '必须购买保险' },
        { label: '晚自习', value: '周日至周四19:00–21:00；保分班每天18:30–22:30' },
        { label: '门禁', value: '周日至周四21:00，周五、周六24:00' },
        { label: '外宿', value: '周五下课后到周日21:00，须经学校许可' },
        { label: '自习室', value: '开放到22:00；办公室08:00–17:00' },
      ],
      note: '学习期间学校可能请你配合拍一次照片或视频，用于课程记录。',
    },
    {
      icon: 'beach_access',
      eyebrow: 'ACTIVITIES',
      title: '课外与周末活动',
      facts: [
        { label: '周末出游', value: '长滩岛、吉马拉斯岛、Gigantes群岛、迪纳央节等，费用自付' },
        { label: '高尔夫', value: '可安排高尔夫课和下场，费用另计' },
        { label: '老师陪同出游', value: '周末或假日约老师一起逛街、游览，每4小时1,000比索，须通过学校办公室预约付款' },
        { label: '两个校区', value: '在一个校区读满12周，可到另一个校区免费上1周课并住宿（机票自付）；保分班是否适用请先向学校确认' },
      ],
      note: '周末活动自愿参加、费用自付。',
    },
  ],
  cebu: [
    {
      icon: 'flight_land',
      eyebrow: 'ARRIVAL',
      title: '抵达与接机',
      facts: [
        { label: '入住', value: '周日入住、周六退房' },
        { label: '接机', value: '麦克坦宿务国际机场到学校，1,000比索' },
        { label: '校外公寓', value: '住校外公寓的，每天早上7:00坐校车，约10分钟到校' },
      ],
      note: '入境和签证材料由思达启航顾问逐项帮你核对；eTravel入境登记也由顾问协助填写。',
    },
    {
      icon: 'restaurant',
      eyebrow: 'MEALS & DORM',
      title: '用餐与宿舍',
      facts: [
        { label: '三餐', value: '周一至周五早餐07:00–08:00、午餐12:25–13:25、晚餐约17:30–18:30；周末和假日早餐晚1小时' },
        { label: '宿舍', value: '校内是胶囊式宿舍，淋浴和储物柜共用；宿舍内禁止吸烟和饮酒' },
        { label: '损坏', value: '宿舍物品损坏的维修费从押金里扣' },
        { label: '洗衣', value: '外包洗衣服务，每天都可送洗' },
      ],
      note: '房间由学校按空房安排；满房时学校可能提供其他房型。',
    },
    {
      icon: 'rule',
      eyebrow: 'RULES',
      title: '作息与规定',
      facts: [
        { label: '保险', value: '必须购买保险' },
        { label: '外出', value: '平日下课后可外出到21:00；周五、周六可外宿，须先交旅行计划' },
        { label: '上课', value: '迟到超过20分钟算缺课；换课每4周最多2次，周五16:00前申请' },
        { label: '结业', value: '回国前做一次3分钟以上的英文演讲，才能领结业证书' },
        { label: '自习室', value: '开放到22:00；办公室08:00–17:00' },
      ],
      note: '学习期间学校可能请你配合拍一次照片或视频，用于课程记录。',
    },
    {
      icon: 'scuba_diving',
      eyebrow: 'ACTIVITIES',
      title: '课外与周末活动',
      facts: [
        { label: '海上活动', value: '潜水体验、帆伞、水上摩托、香蕉船，凭学校的优惠券可享折扣' },
        { label: '出游', value: 'Hilutungan岛跳岛、奥斯洛布、宿务海洋公园、宿务野生动物园' },
        { label: '老师陪同出游', value: '周末或假日约老师一起逛街、游览，每4小时1,000比索，须通过学校办公室预约付款' },
        { label: '两个校区', value: '在一个校区读满12周，可到伊洛伊洛校区免费上1周课并住宿（机票自付）；保分班是否适用请先向学校确认' },
      ],
      note: '周末活动自愿参加、费用自付。',
    },
  ],
};

export const GITC_FAQS: Readonly<Record<GitcCampus, FaqItem[]>> = {
  iloilo: [
    {
      question: 'GITC伊洛伊洛校区和宿务校区有什么不同？',
      answer: '两个校区开的课程和学费相同，住宿不同。伊洛伊洛校区设在GITC学院里，校内是雅思机考考点，保分课程更专业，学生住校外公寓；宿务校区在麦克坦岛，校内是胶囊式宿舍（每人一个独立胶囊床位），教学、住宿和餐厅在同一栋楼。',
    },
    {
      question: '保分班什么时候开课？要读多久？',
      answer: '2027/02/15起，伊洛伊洛保分班每月第三个周一开课（每月一期），每期雅思、托业各10个名额，先报先得。按入学分数和目标分数读12、16、20或24周。报价器会检查保分班的开始日期。',
    },
    {
      question: '12周雅思保分班一共要多少钱？',
      answer: '2027/02/15起开课：12周学费3,900美元、One Spatial单人间B住宿（含三餐和接驳车）1,800美元，合计5,700美元，另付注册费100美元和到校学杂费。换单人间A或其他公寓按差价计。报价器可以算其他周数和房型。',
    },
    {
      question: '没达到目标分数怎么办？',
      answer: '遵守全部规定（全勤、每天4小时晚自习、参加全部考试等）仍没达到目标分数的，可以免学费继续上课直到达标；住宿、餐费和其他费用照付。具体条件以学校当期规定为准。',
    },
    {
      question: '页面上的报价包含全部费用吗？',
      answer: '学校费用包含注册费、课程费和住宿费（含三餐）；到校学杂费单独列出，教材、押金和公寓水电另外准备。两者分开显示，不相加。',
    },
    {
      question: '思达启航会协助签证和入境吗？',
      answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续，你只需要按顾问指引准备个人资料。',
    },
  ],
  cebu: [
    {
      question: 'GITC宿务校区和伊洛伊洛校区有什么不同？',
      answer: '两个校区开的课程和学费相同，住宿不同。宿务校区在麦克坦岛，校内是胶囊式宿舍（每人一个独立胶囊床位），教学、住宿和餐厅在同一栋楼；伊洛伊洛校区设在GITC学院里，校内是雅思机考考点，保分课程更专业，学生住校外公寓。想集中冲雅思、托业高分，学校建议去伊洛伊洛校区。',
    },
    {
      question: '校内宿舍是什么样的？',
      answer: '校内是胶囊式宿舍：每人一个独立胶囊床位，分标准和加大两种，不是独立房间；淋浴间、洗手台和储物柜共用，含一日三餐，老师也住在校内宿舍。想要独立房间，可以住校外公寓的单人间或双人间，坐校车上学。',
    },
    {
      question: '页面上的报价包含全部费用吗？',
      answer: '学校费用包含注册费、课程费和住宿费（含三餐）；到校学杂费单独列出，教材、押金和校外公寓水电另外准备。两者分开显示，不相加。',
    },
    {
      question: '思达启航会协助签证和入境吗？',
      answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续，你只需要按顾问指引准备个人资料。',
    },
  ],
};

export const GITC_FINAL_CTA_BADGES: Readonly<Record<GitcCampus, string[]>> = {
  iloilo: ['免费选校建议', '确认保分班名额', '签证与入境协助'],
  cebu: ['免费选校建议', '确认空房和报价', '签证与入境协助'],
};

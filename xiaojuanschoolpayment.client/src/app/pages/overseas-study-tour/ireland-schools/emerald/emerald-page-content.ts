// All text and data of the Emerald Cultural Institute page (Dublin, Ireland). Pure data module (mini program
// compatible): no Angular, DOM, storage or regex lookbehind. Prices come from emerald-pricing.ts.
import { BRAND_ADVANTAGES } from '../../../about-sida/about/brand-facts';
import { SCHOOL_REFERENCE_NOTE } from '../../../philippines/school-page/school-reference-note';
import { WestImage, WestSchoolProfile } from '../../west-school-page/west-school-profile';
import {
  EMERALD_CAMBRIDGE_SESSIONS,
  EMERALD_EXAMS,
  EMERALD_FEES,
  EMERALD_HOMESTAY,
  EMERALD_OXFORD_MODULE,
  EMERALD_RESIDENCE,
  EMERALD_TIERS,
  EMERALD_TOEIC_FROM,
  EmeraldCourseId,
  emeraldCourse,
  emeraldTuition,
} from './emerald-pricing';

export const EMERALD_ROUTE = '/overseas-study-tour/ireland/emerald-cultural-institute';

function photo(name: string, alt: string, caption?: string): WestImage {
  return { src: `/assets/emerald/${name}.webp`, alt, caption };
}

function money(value: number): string {
  return value.toLocaleString('en-US');
}

function dateText(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${year}年${month}月${day}日（${weekday}）`;
}

function tierLabel(min: number, max: number): string {
  return `${min}–${max}周`;
}

function yearCourse(id: EmeraldCourseId) {
  return emeraldCourse(id).year!;
}

const LAST_TIER = EMERALD_TIERS[EMERALD_TIERS.length - 1];

export const EMERALD_GALLERY = {
  campus: [
    photo('campus-street', 'Emerald Palmerston Park校区的维多利亚式红砖主楼', 'Palmerston Park校区主楼'),
    photo('campus-front', 'Emerald校区主楼正面和花园', '校区主楼和前花园'),
    photo('campus-reception', 'Emerald校区主楼里的前台和接待大厅', '主楼前台'),
    photo('campus-study-room', 'Emerald学生在校区学习室用电脑学习', '校区学习室'),
    photo('classroom', 'Emerald的小班课堂', '课堂'),
  ],
  life: [
    photo('students-garden', 'Emerald学生坐在花园长椅上聊天', 'Emerald的学生'),
    photo('students-outing', 'Emerald工作人员带学生在都柏林市区参观', '跟学校出去参观'),
    photo('students-chess', 'Emerald学生课后下棋', '课后休息'),
    photo('students-chat', 'Emerald学生课间聊天', '课间交流'),
    photo('students-welcome', 'Emerald的同学见面拥抱', '和同学见面'),
    photo('students-walk', 'Emerald学生在公园树林里散步', '一起出去走走'),
  ],
};

export const EMERALD_PROFILE: WestSchoolProfile = {
  schoolId: 'emerald',
  hero: {
    eyebrow: '爱尔兰 · 都柏林南城 Rathgar',
    title: 'Emerald 爱蒙路学院',
    englishName: 'Emerald Cultural Institute · Dublin',
    subtitle:
      '在都柏林南城一栋维多利亚式宅邸里上课，2026年8月进入爱尔兰首批 TrustEd Ireland 质量标章名单。成人英语课程1周起报、每周一开课；25周以上学年课程可申请学生签证，在读期间按规定打工。',
    image: EMERALD_GALLERY.campus[0],
    photos: [EMERALD_GALLERY.campus[1], EMERALD_GALLERY.campus[3], EMERALD_GALLERY.life[0], EMERALD_GALLERY.life[1]],
    badges: ['TrustEd Ireland 质量标章', '每节课60分钟', '1周起报，每周一开课', '25周学年课程可半工半读'],
    stats: [
      { value: '2026年8月', label: '进入首批TrustEd Ireland名单' },
      { value: '60多个', label: '国家和地区的学生（学校介绍）' },
      { value: '22间', label: '教室，有互动教学设备' },
      { value: '约6站', label: '坐Luas轻轨到都柏林市中心' },
    ],
    price: {
      label: '课程学费低至',
      value: String(LAST_TIER.ie20),
      unit: '欧元／周',
      note: `每周20小时课程报12–24周的价格；1–4周每周${EMERALD_TIERS[0].ie20}欧元`,
    },
  },
  promos: [],
  trust: {
    title: '为什么选 Emerald',
    intro: 'Emerald 在都柏林南城的独立校区上课，课程、住宿和学生服务都由学校自己安排。2026年进入爱尔兰首批 TrustEd Ireland 质量标章名单。',
    badges: ['TrustEd Ireland 质量标章（2026年首批）', '剑桥、TIE、TOEIC、牛津英语测试考场', '雅思、剑桥、OET 备考'],
    items: [
      {
        icon: 'verified',
        title: 'TrustEd Ireland 质量标章',
        text: 'TrustEd Ireland 是爱尔兰质量与资格署（QQI）颁发的国家质量标章，要经过实地考察和财务、法律审查，并加入学习者保护安排。按学校介绍，非欧盟学生申请90天以上学习签证需选有这个标章的学校和课程；以爱尔兰官方最新规定为准。',
      },
      { icon: 'fact_check', title: '开课前分级', text: '报名后做在线口试和笔试，按水平分班；每节课60分钟，学校会发学习进度报告和结业证书。' },
      { icon: 'support_agent', title: '个人导师', text: '学校安排导师面谈，聊学习进度、目标、考试和升学打算；每周测验和出勤由学校跟进，面谈后在App里收到建议。' },
      { icon: 'laptop_mac', title: 'GELnet 在线学习平台', text: '牛津大学出版社内容的在线平台，按学校介绍从到校前4周开通，结课后还能用3个月。' },
      { icon: 'school', title: '下午也能学', text: '下午有免费学习俱乐部，老师在校；还有学校工作人员带的社交和文化活动。' },
      { icon: 'work', title: '生活和求职讲座', text: '在爱尔兰生活和工作、简历和面试、升学选择、都柏林租房和安全等讲座；学校指导办理IRP居留卡和PPS号码。' },
    ],
  },
  campuses: {
    title: '校区：Palmerston Park',
    intro: 'Emerald 只有一个全年校区，在都柏林南城 Rathgar 的安静住宅区，离 Dundrum 购物中心不远。',
    items: [
      {
        id: 'palmerston-park',
        name: 'Palmerston Park 校区',
        englishName: 'Emerald Cultural Institute · Palmerston Park',
        tag: '维多利亚式宅邸 · 带花园',
        image: EMERALD_GALLERY.campus[1],
        photos: EMERALD_GALLERY.campus.filter((_, index) => index !== 1),
        summary: '学校在一栋维多利亚式红砖宅邸里，有私人花园。校区有22间教室、学生餐厅和咖啡厅（有热食）、阅览室和自习区，全校有Wi‑Fi。',
        facts: [
          { label: '位置', value: '都柏林南城 Rathgar，住宅区' },
          { label: '到市中心', value: '坐Luas轻轨约6站' },
          { label: '教室', value: '22间，有互动教学设备' },
          { label: '设施', value: '花园、学生餐厅和咖啡厅、阅览室和自习区、Wi‑Fi' },
        ],
        suits: ['喜欢安静校园、又想离市中心不远的学生', '想在都柏林长期读语言、半工半读的学生', '工作后想短期提升英语的成年人'],
        priceFrom: `20小时课程每周${LAST_TIER.ie20}–${EMERALD_TIERS[0].ie20}欧元`,
      },
    ],
  },
  videos: { title: '', intro: '', items: [], note: SCHOOL_REFERENCE_NOTE },
  courses: {
    title: '课程和学费',
    intro: '每节课60分钟，周一至周五上课，不设零基础班。1–24周的课程按报名总周数定价，周数越多每周越便宜，全部周数按同一档计算；25周以上读学年课程。',
    items: [
      {
        id: 'gen1',
        badge: '适合大多数人',
        name: '综合英语（每周20小时）',
        englishName: 'Integrated English',
        text: '听说读写一起提高的小班课。B1到C1的学生课程里还有工作坊，练演讲、开会、时间管理、团队合作等职场能力。',
        facts: [
          { label: '课时', value: '每周20小时小班课' },
          { label: '周数', value: '1–24周，每周一开课' },
          { label: '级别', value: 'A1–C1（不设零基础班）' },
        ],
        points: ['可以免费转到雅思备考课程'],
        priceFrom: `每周${LAST_TIER.ie20}–${EMERALD_TIERS[0].ie20}欧元`,
      },
      {
        id: 'gen4',
        badge: '口语更多',
        name: '综合英语＋口语（每周26小时）',
        englishName: 'Integrated English Plus Speaking Skills',
        text: '在20小时综合英语之外，每周加6小时小班口语课，适合想多开口、短时间提高交流能力的学生。',
        facts: [
          { label: '课时', value: '每周26小时小班课' },
          { label: '周数', value: '1–24周，每周一开课' },
          { label: '级别', value: 'A2起，开A2、B1、B2三个级别' },
        ],
        points: [],
        priceFrom: `每周${LAST_TIER.ie26}–${EMERALD_TIERS[0].ie26}欧元`,
      },
      {
        id: 'gen2',
        badge: '有一对一',
        name: '综合英语＋一对一（每周20＋5小时）',
        englishName: 'Integrated English Plus Individual Tuition',
        text: '20小时小班课，加每周5小时一对一，一对一可以专攻自己需要的方向，例如口语、写作或工作英语。',
        facts: [
          { label: '课时', value: '每周20小时小班课＋5小时一对一' },
          { label: '周数', value: '1–24周，每周一开课' },
          { label: '级别', value: 'A1–C1（不设零基础班）' },
        ],
        points: [],
        priceFrom: `每周${LAST_TIER.ie25}–${EMERALD_TIERS[0].ie25}欧元`,
      },
      {
        id: 'gen7-gen8',
        badge: 'B2以上',
        name: '综合英语＋商务英语／学术英语（每周26小时）',
        englishName: 'Integrated English Plus Business / EAP',
        text: '20小时综合英语，加6小时商务英语或学术英语小班课，适合准备在英语环境工作或读大学的学生。',
        facts: [
          { label: '课时', value: '每周26小时小班课' },
          { label: '周数', value: '1–24周' },
          { label: '级别', value: '至少B2（中高级）' },
        ],
        points: [],
        priceFrom: `每周${LAST_TIER.ie26}–${EMERALD_TIERS[0].ie26}欧元`,
      },
      {
        id: 'ielts',
        badge: '18岁以上',
        name: '雅思备考（每周20小时或26小时）',
        englishName: 'IELTS Preparation / Integrated English Plus IELTS',
        text: '雅思备考全年开班：20小时为雅思课，26小时为综合英语加雅思课。目标5.5分起，入学需要测试。',
        facts: [
          { label: '课时', value: '每周20小时或26小时小班课' },
          { label: '周数', value: '1–24周' },
          { label: '要求', value: '目标5.5分起，入学测试' },
        ],
        points: [`雅思考试费${EMERALD_EXAMS.find(exam => exam.id === 'ielts')!.price}欧元另付`, '人数不足时可能不开班'],
        priceFrom: `20小时每周${LAST_TIER.ie20}–${EMERALD_TIERS[0].ie20}欧元，26小时每周${LAST_TIER.ie26}–${EMERALD_TIERS[0].ie26}欧元`,
      },
      {
        id: 'cambridge',
        badge: '固定日期开课',
        name: '剑桥 FCE／CAE 备考（12周）',
        englishName: 'Cambridge Preparation (FCE, CAE)',
        text: '一期12周，课程结束后的周六参加剑桥考试。入学需要测试，考试费另付。',
        facts: [
          { label: '开课', value: '2027年3月15日、9月20日（暂定）' },
          { label: '课时', value: '每周20小时小班课' },
          { label: '要求', value: 'FCE约B2、CAE约C1，入学测试' },
        ],
        points: [`考试费：FCE ${EMERALD_EXAMS[0].price}欧元，CAE ${EMERALD_EXAMS[1].price}欧元`, '人数不足可能不开班'],
        priceFrom: `整期${money(emeraldTuition(emeraldCourse('gen5a'), 12)!)}欧元`,
      },
      {
        id: 'year',
        badge: '可以打工',
        name: '学年课程（25–35周）',
        englishName: 'Academic Year Programme 1 / 2 / 3',
        text: '非欧盟学生读学年课程可申请爱尔兰学生签证，在读期间按规定打工。可以把综合英语、雅思、剑桥和26小时课程组合成自己的学习计划。',
        facts: [
          { label: '学年课程1', value: '每周20小时，A1起' },
          { label: '学年课程2', value: '每周26小时（下午上课），A2起' },
          { label: '学年课程3', value: '平均每周23小时，20小时和26小时组合' },
        ],
        points: ['非欧盟学生须报名并参加认可的英语考试，预订时付考试押金'],
        priceFrom: `25周${money(yearCourse('ayp1').weeks25)}欧元起`,
      },
      {
        id: 'executive',
        badge: '21岁以上',
        name: '一对一和高管课程',
        englishName: 'Personal Intensive / Intensive Combined Course',
        text: '一对一课程按需求定制，每周20、25或30小时，零基础也能报；强化组合课程每周20小时小班课加10小时一对一。',
        facts: [
          { label: '一对一', value: '每周20、25或30小时' },
          { label: '组合课程', value: '20小时小班＋10小时一对一' },
          { label: '年龄', value: '21岁以上' },
        ],
        points: [],
        priceFrom: `组合课程每周${money(emeraldCourse('spc3').weekly!)}欧元，一对一每周${money(emeraldCourse('spc1c').weekly!)}欧元起`,
      },
    ],
    priceTitle: '2027年课程学费',
    priceIntro: `例：报12周每周20小时的综合英语，每周${LAST_TIER.ie20}欧元，学费共${money(LAST_TIER.ie20 * 12)}欧元；另付注册费${EMERALD_FEES.registration}欧元、课本费${EMERALD_FEES.textbook}欧元。`,
    priceTables: [
      {
        id: 'general',
        label: '1–24周课程',
        caption: '1–24周课程，单位：欧元／周',
        columns: ['报名总周数', '20小时课程', '26小时课程', '20小时＋5小时一对一'],
        rows: EMERALD_TIERS.map(tier => ({
          label: tierLabel(tier.minWeeks, tier.maxWeeks),
          values: [money(tier.ie20), money(tier.ie26), money(tier.ie25)],
          highlight: tier === LAST_TIER,
        })),
        note: '20小时课程：综合英语、雅思备考、剑桥备考；26小时课程：综合英语加口语、雅思、商务英语或学术英语。每周价格按报名总周数定档，全部周数按同一价格计算。',
      },
      {
        id: 'year',
        label: '学年课程',
        caption: '学年课程，单位：欧元',
        columns: ['课程', '25周', '26–34周（每多1周）', '35周'],
        rows: (['ayp1', 'ayp2', 'ayp3'] as EmeraldCourseId[]).map(id => {
          const course = emeraldCourse(id);
          const year = course.year!;
          const hours = { ayp1: '每周20小时', ayp2: '每周26小时，下午', ayp3: '平均每周23小时' }[id as 'ayp1' | 'ayp2' | 'ayp3'];
          return { label: `${course.shortName}（${hours}）`, values: [money(year.weeks25), `加${year.extra25}`, money(year.weeks35)] };
        }),
        note: '例：学年课程1读30周＝25周价格加5周×每周价格。非欧盟学生另付医疗保险、考试押金和学费保障保险（PEL，金额请咨询顾问）。',
      },
      {
        id: 'executive',
        label: '一对一和高管课程',
        caption: '一对一和高管课程（21岁以上），单位：欧元／周',
        columns: ['课程', '每周课时', '每周学费'],
        rows: (['spc1c', 'spc1b', 'spc1a', 'spc3'] as EmeraldCourseId[]).map(id => {
          const course = emeraldCourse(id);
          return { label: course.code === 'SPC3' ? '强化组合课程' : '个人强化课程', values: [course.hoursText.replace('每周', ''), money(course.weekly!)] };
        }),
        note: `另可单独加购一对一课，每小时${EMERALD_FEES.individualHour}欧元。`,
      },
    ],
    fixed: {
      title: '剑桥 FCE／CAE 备考（固定开课，12周）',
      columns: ['开课日期', '结课日期', '考试日期', '学费'],
      rows: EMERALD_CAMBRIDGE_SESSIONS.map(session => [
        dateText(session.start), dateText(session.end), dateText(session.examDate),
        `${money(emeraldTuition(emeraldCourse('gen5a'), session.weeks)!)}欧元`,
      ]),
      note: '每周20小时；日期为学校公布的暂定日期，人数不足可能不开班。考试费另付。',
    },
  },
  stay: {
    title: '住宿：寄宿家庭或学生宿舍',
    intro: '住宿按每周7晚计。想练口语、体验爱尔兰家庭生活选寄宿家庭；想自己做饭、更独立选学生宿舍。',
    items: [
      {
        id: 'homestay',
        campus: '都柏林',
        icon: 'cottage',
        name: '寄宿家庭',
        photos: [],
        price: `单人间每周${EMERALD_HOMESTAY.single}欧元，两人同住双人间每周${EMERALD_HOMESTAY.twin}欧元`,
        priceNote: '含早餐和晚餐',
        tags: ['周六或周日入住', '可加独立卫浴', '可加特殊饮食'],
        points: [
          '寄宿家庭由学校挑选，学校会定期回访、收集学生反馈',
          `独立卫浴每周加${EMERALD_HOMESTAY.bathroom}欧元，特殊饮食每周加${EMERALD_HOMESTAY.diet}欧元`,
          `学校热午餐券（周一至周五）每周${EMERALD_HOMESTAY.lunch}欧元`,
          '双人间供两人一起预订同住，视房源而定',
        ],
      },
      {
        id: 'residence',
        campus: '都柏林',
        icon: 'apartment',
        name: '学生宿舍（单人间，自己做饭）',
        photos: [],
        price: `每周${EMERALD_RESIDENCE.yearRound}欧元起；6–8月暑期宿舍每周${EMERALD_RESIDENCE.summer}欧元起`,
        priceNote: '不含餐，共用厨房和休息区',
        tags: ['单人间带独立卫浴', '只能周日入住', `押金${EMERALD_RESIDENCE.deposit}欧元`],
        points: [
          '公寓式学生宿舍，单人间带独立卫浴，共用厨房和休息区',
          '全年宿舍1月至6月初、9月至12月开放；暑期另有大学宿舍',
          `入住当天付押金${EMERALD_RESIDENCE.deposit}欧元，交回钥匙、无损坏即退还`,
          '具体宿舍和价格以学校确认的房源为准',
        ],
      },
    ],
    rules: [
      `订学校住宿都要付住宿安排费${EMERALD_FEES.placement}欧元（一次性）。`,
      '住宿按每周7晚计，下午入住，提前入住视房源而定；提前离开不退住宿费。',
      `寄宿家庭加住每晚${EMERALD_HOMESTAY.extraNight}欧元，视房源而定；续住需提前4周付款。`,
      `6–9月订11周以内的寄宿家庭，每周加暑期附加费${EMERALD_HOMESTAY.summer}欧元；圣诞期间（2周）每周加${EMERALD_HOMESTAY.christmas}欧元，房源很少。`,
      `更换寄宿家庭或改住宿舍，收手续费${EMERALD_FEES.accommodationChange}欧元。`,
      '住宿视房源而定，以学校确认的房源为准；学校按报名时的日期和周数安排，改期或延长需重新确认房源。',
    ],
  },
  quote: {
    title: '在线算报价',
    intro: '选课程、周数和住宿，马上看到逐项费用和人民币估算；可以两个方案并排对比，保存成图片发给家人。',
    points: ['按学校2027年价格计算', '每一项费用都列出来', '两个方案并排对比', '一键保存报价图片'],
  },
  fees: {
    title: '其他费用一次说清',
    intro: '除了学费和住宿，下面是可能产生的费用；机票、签证和个人花费另计。',
    rows: [
      { label: '注册费', value: `${EMERALD_FEES.registration}欧元`, note: '一次性' },
      { label: '课本费', value: `每本${EMERALD_FEES.textbook}欧元`, note: '学费含教学讲义，不含课本；换新课本时另购，视个人学习进度而定' },
      { label: '非欧盟银行付款手续费', value: `${EMERALD_FEES.bankNonEu}欧元`, note: '从欧盟以外的银行汇款时收取；信用卡付款另收3%' },
      { label: '住宿安排费', value: `${EMERALD_FEES.placement}欧元`, note: '订学校住宿时付，一次性' },
      { label: '医疗保险', value: `每年${EMERALD_FEES.medical}欧元`, note: '非欧盟学年课程学生学校自动加入；超过12周须持有效医疗保险' },
      { label: '考试押金', value: `${EMERALD_FEES.examDeposit}欧元`, note: '非欧盟学生报学年课程时付' },
      { label: '学费保障保险（PEL）', value: '请咨询顾问', note: '非欧盟学年课程学生必付，按TrustEd规定收取' },
      { label: '爱尔兰居留登记（IRP）', value: `${EMERALD_FEES.immigration}欧元`, note: '课程超过12周的非欧盟学生付给移民局，以移民局最新收费为准' },
      { label: '加购一对一课', value: `每小时${EMERALD_FEES.individualHour}欧元` },
      ...EMERALD_EXAMS.map(exam => ({ label: `${exam.name}考试`, value: `${exam.price}欧元`, note: exam.id === 'oxford' ? `单项每项${EMERALD_OXFORD_MODULE}欧元` : undefined })),
      { label: 'TOEIC考试', value: `${EMERALD_TOEIC_FROM}欧元起` },
      { label: '都柏林机场接机或送机', value: `每程${EMERALD_FEES.transfer}欧元`, note: `一起预订的学生拼车每人每程${EMERALD_FEES.transferShared}欧元` },
    ],
    note: SCHOOL_REFERENCE_NOTE,
  },
  feature: {
    id: 'study-work',
    eyebrow: '非欧盟学生 · 18岁以上',
    title: '学年课程半工半读：边读语言边打工',
    intro: '读25–35周的学年课程，可以申请爱尔兰学生签证（Stamp 2），在读期间按规定打工。按学校介绍，学年课程最多可续读两次，前后共学习两年语言。',
    points: [
      { title: '每周20小时', text: '学期中和学校安排的假期，每周最多可打工的时间' },
      { title: '每周40小时', text: '12月15日–1月15日和6–9月，每周最多可打工的时间' },
      { title: '2次假期', text: '报25周课程最多可请2次假，每次至少2周，须提前安排' },
      { title: '考试', text: '非欧盟学生须报名并参加认可的英语考试' },
    ],
    note: '签证、打工和假期规定以爱尔兰移民局和学校的最新规定为准；签证材料和办理流程，思达启航顾问免费协助。',
    image: EMERALD_GALLERY.life[0],
    link: { label: '了解爱尔兰半工半读', route: '/ireland-study/work-study' },
  },
  life: {
    title: '课外生活和学校服务',
    intro: '下午有学校工作人员带的社交和文化活动，也有免费学习俱乐部和讲座；活动内容以学校当期安排为准，部分活动可能自费。',
    weekly: [
      { label: '下午', title: '社交和文化活动', text: '学校工作人员带队，参观都柏林', image: EMERALD_GALLERY.life[1] },
      { label: '下午', title: '免费学习俱乐部', text: '老师下午在校，可以问问题', icon: 'menu_book' },
      { label: '课间', title: '和各国同学交流', text: '学生来自60多个国家和地区（学校介绍）', image: EMERALD_GALLERY.life[3] },
      { label: '讲座', title: '生活、求职和升学', text: '在爱尔兰生活和工作、简历和面试、升学选择', icon: 'campaign' },
      { label: '讲座', title: '租房和安全', text: '都柏林租房、文化习惯、法律和个人安全', icon: 'home_work' },
      { label: '课后', title: '校园休息', text: '学生餐厅、咖啡厅和花园', image: EMERALD_GALLERY.life[2] },
    ],
    monthly: [],
    note: '以上为学校介绍的常规安排，以学校当期安排为准。',
  },
  calendar: {
    title: '2027年开课和假期',
    intro: '课程每周一开课；周一遇公共假日，改周二开课。公共假日停课，缺课不退费。',
    rows: [
      { date: '1月1日（周五）', name: '元旦', note: '公共假日停课' },
      { date: '1月4日（周一）', name: '2027年开学' },
      { date: '2月1日（周一）', name: '圣布里吉德节', note: '公共假日停课，当周周二开课' },
      { date: '3月15日（周一）', name: '春季剑桥备考开课', note: '12周，6月5日考试' },
      { date: '3月17日（周三）', name: '圣帕特里克节', note: '公共假日停课' },
      { date: '3月29日（周一）', name: '复活节周一', note: '公共假日停课' },
      { date: '5月3日（周一）', name: '五月公共假日' },
      { date: '6月7日（周一）', name: '六月公共假日' },
      { date: '8月2日（周一）', name: '八月公共假日' },
      { date: '9月20日（周一）', name: '秋季剑桥备考开课', note: '12周，12月11日考试' },
      { date: '10月25日（周一）', name: '十月公共假日' },
      { date: '12月19日–2028年1月3日', name: '圣诞假期', note: '学校放假，这两周照常计入课程周数，不顺延、不退费' },
    ],
    note: '剑桥备考日期为暂定，以学校确认为准。',
  },
  fit: {
    title: 'Emerald 适合谁',
    good: [
      '想在都柏林读语言、喜欢安静校园环境的学生',
      '想边读语言边打工的非欧盟学生（25–35周学年课程）',
      '准备雅思、剑桥考试，或出国读书前补英语的学生',
      '工作后想短期提升英语、或需要一对一课程的成年人',
      '想体验欧洲生活、周末去爱尔兰各地走走的学生',
    ],
    consider: [
      '只收18岁以上学生，一对一和高管课程21岁以上',
      '不设零基础班；零基础可以先免费做课前测评，或报一对一课程',
      '公共假日和圣诞假期停课，缺课不退费',
      '都柏林生活成本较高，打工收入能否覆盖生活费因人而异',
      '爱尔兰签证要提前办，长期学习签证需要准备资金证明等材料',
    ],
  },
  why: {
    title: '为什么通过思达启航报名',
    intro: '同样的学校和课程，通过思达启航报名不多花钱，费用逐项说清，有问题随时找顾问。',
    items: BRAND_ADVANTAGES.filter(item => [
      '0 中介服务费', '价格不高于学校官方报价', '全程保价', '费用逐项说明', '付款方式灵活', '免费签证协助', '顾问有当地学习经历', '服务到学生回国为止',
    ].includes(item.title)),
  },
  consultants: {
    title: '找顾问免费咨询',
    intro: '把想读的课程、周数和日期发给顾问，帮你核对价格、名额和签证材料。',
    names: ['Jenny', 'Lemon'],
  },
  faq: [
    {
      q: '零基础可以去吗？',
      a: '学校不开零基础班。不确定自己水平的，可以先免费做课前测评；零基础学生可以报一对一课程。如果测试是零基础水平，学校可能不接受小班课程报名。',
    },
    {
      q: '最短读多久？什么时候开课？',
      a: '1–24周的课程1周起报，每周一开课，周一遇公共假日改周二开课；剑桥备考2027年3月15日和9月20日固定开课；25周以上读学年课程。',
    },
    {
      q: '学费怎么算？',
      a: `1–24周课程是每周价格乘以周数，报名总周数决定价格档，全部周数按同一档计算。另付注册费${EMERALD_FEES.registration}欧元、课本费每本${EMERALD_FEES.textbook}欧元（换新课本另购），从欧盟以外的银行汇款加${EMERALD_FEES.bankNonEu}欧元；订学校住宿另付住宿安排费${EMERALD_FEES.placement}欧元。`,
    },
    {
      q: '可以边读书边打工吗？',
      a: '非欧盟学生读25周以上的学年课程，可申请爱尔兰学生签证（Stamp 2）：上课期间每周最多打工20小时，12月15日–1月15日和6–9月每周最多40小时。以爱尔兰移民局最新规定为准。',
    },
    {
      q: '签证被拒怎么办？',
      a: `按学校条款，凭使馆的书面拒签证明申请，学校在收到申请后20天内退还已付费用，扣除${EMERALD_FEES.visaRefusalAdmin}欧元手续费。签证进度慢的学生可以推迟开课。`,
    },
    {
      q: '报名后可以改开课日期吗？',
      a: `开课前14天以上书面申请，可以免费改期一次；再改每次收${EMERALD_FEES.postponement}欧元，价格按新的开课日期计算。`,
    },
    {
      q: '多大年龄可以报？',
      a: '成人课程18岁以上；个人强化（一对一）课程和强化组合课程21岁以上。',
    },
    {
      q: '通过思达启航报名会更贵吗？',
      a: '不会。思达启航不向学生收中介服务费，价格不高于学校官方报价；报名后同样的条件别人拿到更低价，退还差价。',
    },
  ],
  closing: {
    title: '想知道去 Emerald 一共要花多少钱？',
    text: '用上面的报价工具自己算，或者把课程、周数和日期发给顾问，帮你逐项核对价格和名额。',
  },
  referenceNote: SCHOOL_REFERENCE_NOTE,
  anchors: [
    { id: 'overview', label: '概览', icon: 'home' },
    { id: 'campuses', label: '校区', icon: 'apartment' },
    { id: 'courses', label: '课程学费', icon: 'menu_book' },
    { id: 'stay', label: '住宿', icon: 'bed' },
    { id: 'quote', label: '报价', icon: 'calculate' },
    { id: 'study-work', label: '半工半读', icon: 'work' },
    { id: 'life', label: '活动', icon: 'celebration' },
    { id: 'faq', label: '问答', icon: 'help' },
  ],
};


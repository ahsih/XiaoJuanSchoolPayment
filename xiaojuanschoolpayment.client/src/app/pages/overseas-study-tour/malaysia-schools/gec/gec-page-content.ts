// All text and data of the GEC (Global English Centre, Kota Kinabalu, Malaysia) page. Pure data module (mini program
// compatible): no Angular, DOM, storage or regex lookbehind. Prices come from gec-pricing.ts; sources and open
// questions are recorded in docs/gec-source-2026-11-30.md. Never name or show the school's contacts, website or
// partner companies (the kindergarten next door, the apartment operator) on this page.
import { BRAND_ADVANTAGES } from '../../../about-sida/about/brand-facts';
import { SCHOOL_REFERENCE_NOTE } from '../../../philippines/school-page/school-reference-note';
import { WestImage, WestPriceTable, WestSchoolProfile } from '../../west-school-page/west-school-profile';
import {
  GEC_COURSES,
  GEC_DISCOUNT,
  GEC_FEES,
  GEC_PRICE_WEEKS,
  GEC_STAYS,
  GEC_VISA_FEES,
  GecCourseId,
  GecStayId,
  gecDiscountAmount,
} from './gec-pricing';

export const GEC_ROUTE = '/overseas-study-tour/malaysia/gec-global-english-centre';

function photo(name: string, alt: string, caption?: string): WestImage {
  return { src: `/assets/gec/${name}.jpg`, alt, caption };
}

function money(value: number): string {
  return value.toLocaleString('en-US');
}

function course(id: GecCourseId) {
  return GEC_COURSES.find(item => item.id === id)!;
}

function stay(id: GecStayId) {
  return GEC_STAYS.find(item => item.id === id)!;
}

function stayCell(id: GecStayId, index: number): string {
  const value = stay(id).listed[index];
  return value === null ? '—' : money(value);
}

const DISCOUNTED_IEP = course('iep').weekly - gecDiscountAmount(course('iep').weekly);

/** A course's fee for 4 weeks after the 15% discount (a whole number for every course). */
function discountedFourWeeks(id: GecCourseId): number {
  const tuition = course(id).weekly * 4;
  return tuition - gecDiscountAmount(tuition);
}

function stayTable(id: string, label: string, ids: GecStayId[], note: string): WestPriceTable {
  return {
    id,
    label,
    caption: `${label}住宿价格，单位：美元（整段价格，不是每周价格）`,
    columns: ['住宿周数', ...ids.map(item => stay(item).name)],
    rows: [
      ...GEC_PRICE_WEEKS.map((weeks, index) => ({
        label: `${weeks}周`,
        values: ids.map(item => stayCell(item, index)),
        highlight: weeks === 4 || weeks === 12,
      })),
      { label: '到校押金', values: ids.map(item => `${stay(item).deposit}（可退）`) },
    ],
    note,
  };
}

export const GEC_GALLERY = {
  school: [
    photo('school-reception', 'GEC英语学校的前台', 'GEC学校前台'),
    photo('school-lounge', 'GEC学生休息区和图书角', '学生休息区和图书角'),
    photo('classroom', 'GEC装修后的教室', '教室'),
    photo('classroom-2', 'GEC的另一间教室', '教室'),
    photo('school-hall', 'GEC的大教室', '大教室'),
  ],
  classes: [
    photo('class-whiteboard', 'GEC老师在白板前讲课', '成人课堂'),
    photo('class-discussion', 'GEC学生围坐讨论', '讨论课'),
    photo('class-teens', 'GEC老师和青少年学生互动', '青少年课堂'),
    photo('class-board', 'GEC老师在白板上写单词', '课堂'),
    photo('class-group', 'GEC老师辅导一组学生', '小组练习'),
  ],
  hotel: [
    photo('gec-hotel-room', 'GEC学生酒店的单人间：单人床、书桌和椅子', 'GEC学生酒店单人间'),
    photo('gec-hotel-kitchen', 'GEC学生酒店的共用厨房', '共用厨房'),
    photo('gec-hotel-dining', 'GEC学生酒店共用厨房的长餐桌', '共用餐桌'),
    photo('gec-hotel-reception', 'GEC学生酒店的前台', '酒店前台'),
  ],
  tune: [
    photo('tune-double', 'Tune酒店的大床房', 'Tune酒店大床房'),
    photo('tune-bathroom', 'Tune酒店房间里的独立卫浴', '独立卫浴'),
    photo('tune-entrance', 'Tune酒店门口', '酒店门口'),
    photo('tune-lobby', 'Tune酒店大堂', '酒店大堂'),
  ],
  homestay: [
    photo('homestay-room', '寄宿家庭房间示例：双人床、衣柜和书桌', '寄宿家庭房间（示例）'),
    photo('homestay-living', '寄宿家庭客厅示例', '寄宿家庭客厅（示例）'),
  ],
  bayStudio: [
    photo('bay-studio-bed', 'K Avenue一居室公寓的卧室：一张大床', 'K Avenue一居室：大床'),
    photo('bay-studio-living', 'K Avenue一居室公寓的客厅和小厨房', '客厅和小厨房'),
    photo('bay-studio-kitchen', 'K Avenue一居室公寓的小厨房和吧台', '小厨房和吧台'),
    photo('bay-bathroom', 'K Avenue公寓的卫生间', '卫生间'),
    photo('bay-pool', 'K Avenue公寓楼的无边泳池', '公寓楼泳池'),
    photo('bay-tower', 'K Avenue公寓楼外观', '公寓楼外观'),
  ],
  bay2br: [
    photo('bay-2br-master', 'K Avenue两居室公寓的主卧：一张大床', 'K Avenue两居室：主卧'),
    photo('bay-2br-living', 'K Avenue两居室公寓的客厅', '客厅'),
    photo('bay-2br-dining', 'K Avenue两居室公寓的圆餐桌', '餐桌'),
    photo('bay-2br-kitchen', 'K Avenue两居室公寓的小厨房', '小厨房'),
    photo('bay-pool', 'K Avenue公寓楼的无边泳池', '公寓楼泳池'),
  ],
  jq: [
    photo('jq-bedroom', 'JQ两居室公寓的卧室示例：一张大床，玻璃推拉门隔开', 'JQ公寓卧室（示例）'),
    photo('jq-room-2', 'JQ两居室公寓的第二间卧室示例', '第二间卧室（示例）'),
    photo('jq-living', 'JQ两居室公寓的客厅和餐桌示例', '客厅和餐桌（示例）'),
    photo('jq-bathroom', 'JQ公寓的卫生间示例', '卫生间（示例）'),
    photo('jq-pool', 'JQ公寓楼的泳池', '公寓楼泳池'),
    photo('jq-gym', 'JQ公寓楼的健身房', '公寓楼健身房'),
  ],
};

const HERO = GEC_GALLERY.school[0];

export const GEC_PROFILE: WestSchoolProfile = {
  schoolId: 'gec',
  hero: {
    eyebrow: '马来西亚 · 沙巴州亚庇（Kota Kinabalu）',
    title: 'GEC 英语学校',
    englishName: 'Global English Centre · Kota Kinabalu',
    subtitle:
      '2011年创办，在马来西亚教育部注册的英语学校。成人综合英语（IEP）、雅思和托福备考每周一开课、1周起报，学校本身就是雅思官方机考考点；也有儿童英语和幼儿英语，可以全家一起来读。学校对面就是学校自己的学生酒店。',
    image: HERO,
    photos: [
      GEC_GALLERY.classes[0],
      GEC_GALLERY.hotel[0],
      photo('kids-class', 'GEC儿童英语课上的孩子们', '儿童英语课'),
      photo('weekend-diving', 'GEC学生周末在海岛潜水体验', '周末海岛活动'),
    ],
    badges: ['马来西亚教育部注册', '雅思官方考点', '每周一开课', '1周起报', '学校对面有学生酒店'],
    stats: [
      { value: '2011年', label: '创办' },
      { value: '约10人', label: '一般每班人数，最多约15人（旺季可能约18人）' },
      { value: '每周25小时', label: 'IEP课时，周一至周五' },
      { value: '约15分钟', label: '机场开车到学校' },
    ],
    price: {
      label: 'IEP综合英语学费',
      value: money(DISCOUNTED_IEP),
      unit: '美元／周',
      note: `2026年12月1日起开课减15%后的价格（原价每周${course('iep').weekly}美元）；注册费${course('iep').registration}美元另付`,
    },
  },
  promos: [
    {
      id: 'course-15',
      tag: '思达启航优惠',
      title: '2026年12月1日起开课，所有课程学费减15%',
      text: `IEP、雅思、托福、儿童英语、幼儿英语和英语＋志愿者的学费都减15%，报1周就能享受。在线报价已自动算上。`,
      points: [
        `IEP综合英语：1周${money(DISCOUNTED_IEP)}美元，2周${money(DISCOUNTED_IEP * 2)}美元，3周${money(DISCOUNTED_IEP * 3)}美元，4周${money(DISCOUNTED_IEP * 4)}美元（原价每周${course('iep').weekly}美元）`,
        `减15%后4周：儿童英语${money(discountedFourWeeks('children'))}美元，雅思／托福${money(discountedFourWeeks('ielts'))}美元，幼儿英语${money(discountedFourWeeks('young-learners'))}美元`,
        '按实际开课日期计算：2026年12月1日及以后开课才适用',
        '只减课程学费；注册费、教材、住宿和其他费用按原价',
      ],
      until: '2099-12-31',
      untilText: '截止日期以学校通知为准',
    },
  ],
  trust: {
    title: '为什么选 GEC',
    intro: 'GEC 2011年在沙巴州首府亚庇创办，在马来西亚教育部注册，可以为国际学生代办学生签证。学校在亚庇南边的Kingfisher一带，周围超市、餐厅、诊所都走几步就到。',
    badges: ['马来西亚教育部注册', '雅思官方机考考点', '可代办学生签证', '学校自营学生酒店', '亲子同校同作息'],
    items: [
      { icon: 'verified', title: '学校就是雅思官方考点', text: 'GEC是雅思官方的机考考点，学术类和培训类都可以在学校考。在这里读雅思备考的学生，可以就近在本校参加考试；考期、报名和考试费以雅思官方为准。' },
      { icon: 'groups', title: '一般约10人一班', text: '一般每班约10人、最多约15人，旺季可能最多约18人；儿童班一般不超过10人，以学校实际安排为准。' },
      { icon: 'trending_up', title: '先测试再分班', text: '到校至少2周前做学校的在线分级测试，一般48小时内出结果，学校按成绩分班，分班以学校决定为准；没做在线测试的，第一天上午做笔试和口语测试。成人和儿童各分7个级别。' },
      { icon: 'family_restroom', title: '全家一起学', text: '家长读IEP、7–12岁孩子读儿童英语、2–5岁的孩子在学校隔壁上幼儿课（6岁两种都可以读），上下课时间一致，午饭可以一起吃。' },
      { icon: 'hotel', title: '学校对面就能住', text: '学校自营的GEC学生酒店共28间单人房，走过去约10秒；也有寄宿家庭、市区酒店和公寓可选。' },
      { icon: 'beach_access', title: '海岛和雨林就在身边', text: '亚庇靠海，周末可以去海岛浮潜、白水漂流、看长鼻猴和萤火虫，也能去神山（京那巴鲁山）一带。' },
    ],
  },
  campuses: {
    title: '学校环境',
    intro: '学校在亚庇南边的Kingfisher一带，是住宅和商铺混合的街区；学生酒店就在学校对面。',
    items: [
      {
        id: 'kingfisher',
        name: 'GEC亚庇校区',
        englishName: 'GEC Kota Kinabalu',
        tag: '教室和学生休息区',
        image: GEC_GALLERY.school[1],
        photos: [
          GEC_GALLERY.school[0],
          ...GEC_GALLERY.school.slice(2),
          ...GEC_GALLERY.classes,
          photo('lunch', '学生和老师在学校对面的餐厅吃午餐', '学校午餐（学校对面的餐厅）'),
          photo('airport-arrival', 'GEC学生到达亚庇国际机场', '到达亚庇国际机场'),
        ],
        summary: '教室都有空调，学校有电脑室、学生休息区和图书角、自习室和祈祷室，全楼有Wi-Fi。下课后走几步就有超市、便利店、餐厅、诊所和健身房，医院步行约5分钟。',
        facts: [
          { label: '教室', value: '22间（学校介绍资料）' },
          { label: '班级', value: '一般每班约10人，最多约15人，旺季可能最多约18人' },
          { label: '到机场', value: '车程约15分钟' },
          { label: '住宿', value: '学校对面的学生酒店；寄宿家庭；市区酒店和公寓' },
        ],
        suits: ['想住得离学校近、上学方便的学生', '带孩子来读书的家庭', '喜欢安静街区、生活方便的学生'],
        priceFrom: `IEP每周${course('iep').weekly}美元，2026年12月1日起开课学费减15%`,
      },
    ],
  },
  videos: {
    title: '先看视频，了解学校',
    intro: '学校制作的2026年夏令营回顾（英文原声，中文字幕），学校拍摄的校园、上课和公寓视频（无解说，配轻音乐），以及实拍的住宿和周边视频（有讲解和中文字幕）。',
    items: [
      // Landscape and shown across the whole row (gec-school.component.ts styles the first video), so keep it first.
      {
        src: '/assets/gec/videos/gec-camp.mp4',
        poster: '/assets/gec/videos/gec-camp.jpg',
        title: '2026年夏令营回顾',
        shape: 'wide',
        duration: '12:16',
        text: '学校制作的2026年夏令营回顾，英文原声，配中文字幕：营员上课、出游、运动和结营典礼，还有老师们的自我介绍。',
        note: '视频是2026年夏令营的情况，每年的营期、活动和住宿以学校当年安排为准。',
      },
      {
        src: '/assets/gec/videos/gec-team-greeting.mp4',
        poster: '/assets/gec/videos/gec-team-greeting.jpg',
        title: 'GEC学校团队的问候',
        shape: 'wide',
        duration: '0:05',
        text: '学校为思达启航录制的问候视频，在学校前台拍摄。',
      },
      {
        src: '/assets/gec/videos/gec-school-tour.mp4',
        poster: '/assets/gec/videos/gec-school-tour.jpg',
        title: '学校和学生酒店实景',
        duration: '0:38',
        text: '从学校前台、走廊、教室和上课情况，一直走到学校对面的GEC学生酒店：共用厨房和单人间。',
      },
      {
        src: '/assets/gec/videos/gec-adult-class.mp4',
        poster: '/assets/gec/videos/gec-adult-class.jpg',
        title: '成人和青少年课堂',
        duration: '0:21',
        text: '学校拍摄的上课片段：老师在白板和屏幕前讲解，学生做练习、分组讨论。',
      },
      {
        src: '/assets/gec/videos/gec-kids-class.mp4',
        poster: '/assets/gec/videos/gec-kids-class.jpg',
        title: '儿童英语课堂',
        duration: '0:16',
        text: '学校拍摄的儿童课堂片段：剪纸、画画、上台说英语和课堂游戏。',
      },
      {
        src: '/assets/gec/videos/gec-class-clips.mp4',
        poster: '/assets/gec/videos/gec-class-clips.jpg',
        title: '雅思和通用英语课堂实拍',
        duration: '0:32',
        text: '实拍的上课片段（英文原声）：雅思课堂，以及淡季某一天通用英语课上人很少的情况。',
        note: '班级人数随季节和报名情况变化，以学校实际分班为准。',
      },
      {
        src: '/assets/gec/videos/gec-hotel-walk.mp4',
        poster: '/assets/gec/videos/gec-hotel-walk.jpg',
        title: 'GEC学生酒店（实地讲解）',
        duration: '1:10',
        text: '从学校对面走进学生酒店，看共用厨房、共用洗手间和单人间；单人间没有对外的窗户，衣柜在房间外面。',
        note: '思达启航实地拍摄；房间以学校分配为准。',
      },
      {
        src: '/assets/gec/videos/gec-tune-walk.mp4',
        poster: '/assets/gec/videos/gec-tune-walk.jpg',
        title: 'Tune酒店（实地讲解）',
        duration: '0:33',
        text: '酒店大堂，再到大床房和洗手间。酒店离学校车程约10分钟。',
        note: '思达启航实地拍摄；具体房间以酒店分配为准。',
      },
      {
        src: '/assets/gec/videos/gec-homestay-walk.mp4',
        poster: '/assets/gec/videos/gec-homestay-walk.jpg',
        title: '寄宿家庭（实地讲解）',
        duration: '1:08',
        text: '实地看了两个寄宿家庭：厨房、客厅和学生住的房间。',
        note: '每个家庭的房间、距离和家庭成员都不同，视频只是示例，以学校安排为准。',
      },
      {
        src: '/assets/gec/videos/gec-jq-walk.mp4',
        poster: '/assets/gec/videos/gec-jq-walk.jpg',
        title: 'JQ公寓（实地讲解）',
        duration: '1:46',
        text: '楼下的泳池和儿童游乐区，再看一套两房一厅的次卧、主卧和餐桌；公寓房间里不能抽烟。',
        note: '思达启航实地拍摄的示例单位，不同单位的布置不一样；公共设施开放情况以公寓安排为准。',
      },
      {
        src: '/assets/gec/videos/gec-jq-apartment.mp4',
        poster: '/assets/gec/videos/gec-jq-apartment.jpg',
        title: 'JQ两居室公寓（示例单位）',
        duration: '0:45',
        text: '公寓楼外观、大床卧室、两张单人床的卧室、客厅和厨房，以及楼里的健身房、泳池和儿童游乐场。',
        note: '视频是示例单位，实际单位、房间布置和公共设施开放情况以学校和公寓安排为准。',
      },
      {
        src: '/assets/gec/videos/gec-kavenue-2br.mp4',
        poster: '/assets/gec/videos/gec-kavenue-2br.jpg',
        title: 'K Avenue两居室公寓（实地讲解）',
        duration: '0:46',
        text: '厨房、杂物间、一间可以睡两个人的卧室、一间两张单人床的卧室和房间里的洗手间。',
        note: '思达启航实地拍摄的示例单位；两间卧室的床型以学校安排为准，不同单位的布置不一样。',
      },
      {
        src: '/assets/gec/videos/gec-kavenue-building.mp4',
        poster: '/assets/gec/videos/gec-kavenue-building.jpg',
        title: 'K Avenue公寓楼（实地讲解）',
        duration: '1:32',
        text: '大堂、楼下的泳池、儿童乐园和儿童娱乐区，还有健身房。楼下的商场和超市没有JQ那么方便，环境更安静。',
        note: '思达启航实地拍摄；公共设施的开放时间和使用规则以公寓安排为准。',
      },
      {
        src: '/assets/gec/videos/sabah-durian-street.mp4',
        poster: '/assets/gec/videos/sabah-durian-street.jpg',
        title: '沙巴当地的榴莲街',
        duration: '0:39',
        text: '晚上去逛榴莲街：水果摊一家挨一家，榴莲现挑现开。',
        note: '榴莲有季节性，摊位和品种以当季为准；课余自行前往，不是学校组织的活动。',
      },
    ],
    note: SCHOOL_REFERENCE_NOTE,
  },
  // 转发 on every video (user report 2026-12-05: "gec的视频不能转发给学生"): 「GEC 学校团队的问候」, corner code GEC-02.
  videoShare: { schoolName: 'GEC', shape: 'tall' },
  courses: {
    title: '课程和学费',
    intro: '所有课程都是每周一开课、周一至周五上课，到校至少2周前做在线分级测试。学费按每周价格乘以周数计算，报名周数多少不影响每周价格。',
    items: [
      {
        id: 'iep',
        badge: '基础课程',
        name: '国际英语课程（IEP）',
        englishName: 'International English Program',
        text: '听说读写、语法、词汇和发音一起练，重点是口语和听力，用英语应对日常生活和工作场景。零基础到高级都能报。',
        facts: [
          { label: '课时', value: '每周约25小时，上午和下午都有课' },
          { label: '周数', value: '1周起，每周一开课' },
          { label: '级别', value: '7个级别，从零基础到高级' },
        ],
        points: ['13岁以上可报，没有年龄上限', '2026年12月1日起开课学费减15%'],
        priceFrom: `每周${course('iep').weekly}美元，减15%后${DISCOUNTED_IEP}美元`,
      },
      {
        id: 'ielts',
        badge: '考试备考',
        name: '雅思备考',
        englishName: 'IELTS Preparation',
        text: '讲解听说读写四项的题型和答题技巧，每周做一次模考，老师批改后讲解问题，适合准备出国读书、工作或移民的学生。',
        facts: [
          { label: '课时', value: '每周约30小时' },
          { label: '周数', value: '1周起，每周一开课' },
          { label: '建议水平', value: '中高级以上' },
        ],
        points: ['学校就是雅思官方机考考点，学术类和培训类都可以在本校考', '雅思考试报名费不在学费里', '2026年12月1日起开课学费减15%'],
        priceFrom: `每周${course('ielts').weekly}美元，减15%后4周${money(discountedFourWeeks('ielts'))}美元`,
      },
      {
        id: 'toefl',
        badge: '考试备考',
        name: '托福备考',
        englishName: 'TOEFL Preparation',
        text: '针对托福网考的综合题型练习听说读写，每周做一次模考并讲评，适合准备申请美国等地大学和研究生的学生。',
        facts: [
          { label: '课时', value: '每周约30小时' },
          { label: '周数', value: '1周起，每周一开课' },
          { label: '建议水平', value: '中高级以上' },
        ],
        points: ['托福考试报名费不在学费里', '2026年12月1日起开课学费减15%'],
        priceFrom: `每周${course('toefl').weekly}美元，减15%后4周${money(discountedFourWeeks('toefl'))}美元`,
      },
      {
        id: 'children',
        badge: '7–12岁（6岁可读）',
        name: '儿童英语',
        englishName: 'English for Children',
        text: '用游戏、角色扮演、绘本、儿歌和手工学英语，小班上课，上午有课间点心，学校会定期反馈孩子的学习情况。',
        facts: [
          { label: '课时', value: '每周约25小时' },
          { label: '班级', value: '一般不超过10人' },
          { label: '级别', value: '7个级别：Starter、Level 1到Level 6' },
        ],
        points: [`17岁以下必须订学校午餐（每周${GEC_FEES.lunchWeekly}美元）`, '2026年12月1日起开课学费减15%'],
        priceFrom: `每周${course('children').weekly}美元，减15%后${money(course('children').weekly - gecDiscountAmount(course('children').weekly))}美元`,
      },
      {
        id: 'young-learners',
        badge: '2–5岁（6岁可读）',
        name: '幼儿英语',
        englishName: 'Young Learners',
        text: '在学校隔壁的合作幼儿中心上课，由当地老师带孩子通过涂色、手工、儿歌和游戏接触英语。上下课时间和GEC一致，适合和家长、哥哥姐姐一起来读。',
        facts: [
          { label: '年龄', value: '2–5岁，6岁也可以读' },
          { label: '班级', value: '一般不超过10人' },
          { label: '注册费', value: `${course('young-learners').registration}美元` },
        ],
        points: [`17岁以下必须订学校午餐（每周${GEC_FEES.lunchWeekly}美元）`, '2026年12月1日起开课学费减15%'],
        priceFrom: `每周${course('young-learners').weekly}美元，减15%后4周${money(discountedFourWeeks('young-learners'))}美元`,
      },
      {
        id: 'work',
        badge: '边学边做',
        name: '英语＋志愿者／实习',
        englishName: 'English and Volunteer · Work Experience',
        text: '英语＋志愿者：周一至周五上英语课，每周约25小时，另有学校组织的志愿活动。实习：和英语课一起报，一般在课程结束后实习（例如先上课4周、再实习4周），也可以上课期间周末实习，以学校安排为准；可以到酒店、旅行社、大学、商场、餐厅、诊所等实习，可以填3个意向，学校尽量按意向安排。实习的岗位、时间、年龄要求和费用，每位学生报名前都由顾问向学校确认；费用按工作类型和安排不同，有的按周收、有的按周末或其他方式收。',
        facts: [
          { label: '志愿者', value: `每周${course('volunteer').weekly}美元（含英语课）` },
          { label: '实习', value: '按工作类型收费，请找顾问确认' },
          { label: '注册费', value: '300美元（加实习不另收）' },
        ],
        points: ['常规18岁以上；15岁以上可以申请，需顾问向学校确认', '2026年12月1日起开课学费减15%；实习费由顾问向学校确认后报价'],
      },
    ],
    priceTitle: '课程和住宿价格（学校2026年4月价目表）',
    priceIntro: `例：读4周IEP、住GEC学生酒店，学费${money(course('iep').weekly * 4)}美元（2026年12月1日起开课减15%后${money(DISCOUNTED_IEP * 4)}美元），住宿${money(stay('gec-hotel').listed[3]!)}美元，另付注册费${course('iep').registration}美元、教材${GEC_FEES.textbooks}美元。`,
    priceTables: [
      {
        id: 'courses',
        label: '课程学费',
        caption: '课程学费，单位：美元（整段价格）',
        columns: ['课程周数', 'IEP／儿童英语／志愿者', '雅思／托福', '幼儿英语'],
        rows: [
          ...GEC_PRICE_WEEKS.map((weeks, index) => ({
            label: `${weeks}周`,
            values: [course('iep'), course('ielts'), course('young-learners')].map(item => money(item.listed[index])),
            highlight: weeks === 4 || weeks === 12,
          })),
          { label: '注册费', values: ['300', '300', '250'] },
        ],
        note: '表中是学校原价；课程学费按每周价格乘以周数，其他周数同样计算。实习和英语课一起报，注册费只收英语课的一次；实习费按工作类型和安排不同，请找顾问向学校确认。2026年12月1日起开课的所有课程学费减15%。英语夏令营／游学团的价格按日期、天数和人数另报。',
      },
      stayTable('rooms', '酒店和寄宿家庭', ['gec-hotel', 'tune', 'courtyard', 'homestay'],
        '表中没有列出的周数（如5、7、9、11周），按4周价格的每周均价计算，四舍五入到美元；Courtyard酒店只按4、8、12、24周订。按周订以外多住的晚数每晚75美元。押金入住时付现金，退房后退还。'),
      stayTable('apartments', '公寓', ['bay-studio', 'bay-2br', 'jq'],
        '陪读家人同住公寓不另收住宿费，床位以所订房型为准。表中没有列出的周数按4周价格的每周均价计算。押金入住时付现金，退房后退还。'),
    ],
    fixed: {
      // User, 2026-12-05: tell the 14:00 and 13:00 afternoon starts apart in the timetable itself.
      title: '每日课程表参考（周一至周五）',
      legend: [
        { label: '国际英语课程（IEP）、儿童英语', text: '下午14:00上课' },
        { label: '雅思备考、托福备考', text: '下午13:00上课', accent: true },
      ],
      columns: ['时间', '安排', '时间', '安排'],
      rows: [
        ['9:00–10:30', '上午课', '14:00–15:00', '下午课'],
        ['10:30–10:45', '课间休息', '15:00–15:15', '课间休息'],
        ['10:45–12:00', '上午课', '15:15–16:00', '下午课'],
        ['12:00–14:00', '午休', '16:00以后', '课后自由时间'],
      ],
      marks: [
        ['', '', '', '雅思、托福13:00开始'],
        ['', '', '', ''],
        ['', '', '', ''],
        ['', '雅思、托福午休到13:00', '', ''],
      ],
      note: '上课时间以学校实际安排为准。',
    },
  },
  stay: {
    title: '住宿：学生酒店、寄宿家庭、酒店或公寓',
    intro: '住宿按每周7晚计算，价格是整段价格（4、8、12周比按周加起来更划算）。想离学校最近选GEC学生酒店；想要独立卫浴选Tune或Courtyard酒店；全家一起来可以选公寓。住酒店和公寓，陪读家人同住不另收住宿费。',
    items: [
      {
        id: 'gec-hotel',
        campus: '学校对面',
        name: 'GEC学生酒店（单人间）',
        image: GEC_GALLERY.hotel[0],
        photos: GEC_GALLERY.hotel.slice(1),
        price: `4周${money(stay('gec-hotel').listed[3]!)}美元，12周${money(stay('gec-hotel').listed[7]!)}美元`,
        priceNote: '1周150美元起；不含餐',
        tags: ['步行约10秒', '只住GEC学生', '单人间'],
        points: [
          '学校自营，共28间单人房，有空调；房间有床、书桌、椅子、台灯和储物空间，房门可上锁，用房卡进出',
          '卫浴、厨房和公共休息区和其他学生共用；有洗衣机、电磁炉和厨具，含床单',
          '全楼有Wi-Fi，有酒店管理员可以联系；房间需要自己打扫',
        ],
      },
      {
        id: 'tune',
        campus: '大型商场旁',
        name: 'Tune酒店（大床房）',
        image: GEC_GALLERY.tune[0],
        photos: GEC_GALLERY.tune.slice(1),
        price: `4周${money(stay('tune').listed[3]!)}美元，12周${money(stay('tune').listed[7]!)}美元`,
        priceNote: '1周170美元起；不含餐',
        tags: ['独立卫浴', '含往返学校班车', '车程约10分钟'],
        points: [
          '大床、空调、吊扇和电视，含床单毛巾',
          '住宿价格已含周一至周五往返学校的班车',
          '酒店在大型商场旁边，吃饭、购物、看电影方便',
        ],
      },
      {
        id: 'courtyard',
        campus: '大型商场内',
        name: 'Courtyard酒店',
        icon: 'hotel',
        photos: [],
        price: `4周${money(stay('courtyard').listed[3]!)}美元，12周${money(stay('courtyard').listed[7]!)}美元`,
        priceNote: '只按4、8、12、24周订；不含餐',
        tags: ['独立卫浴', '每周打扫1次', '上下学自己安排'],
        points: [
          '大床，空调、智能电视和Wi-Fi',
          '不含毛巾、洗漱用品、洗衣、咖啡茶水和餐食；上下学交通不含（车程约10分钟）',
          `酒店另收旅游税每晚${GEC_FEES.courtyardTaxRinggit}林吉特，入住时在酒店前台自付`,
          '具体房型以学校确认为准',
        ],
      },
      {
        id: 'homestay',
        campus: '学校附近住宅区',
        name: '寄宿家庭（含早晚餐）',
        image: GEC_GALLERY.homestay[0],
        photos: GEC_GALLERY.homestay.slice(1),
        price: `4周${money(stay('homestay').listed[3]!)}美元，12周${money(stay('homestay').listed[7]!)}美元`,
        priceNote: '1周190美元起；周一至周五早晚餐、周末三餐',
        tags: ['说英语的当地家庭', '含餐', '名额有限'],
        points: [
          '住在讲英语的马来西亚家庭，有自己的带空调房间，房门可上锁',
          '可以用家里的洗衣机和冰箱，和家人一起吃饭、练英语',
          '每个家庭的房间和距离不同，照片只是示例，以学校分配为准',
        ],
      },
      {
        id: 'bay-studio',
        campus: '亚庇市中心',
        name: 'K Avenue一居室公寓',
        image: GEC_GALLERY.bayStudio[0],
        photos: GEC_GALLERY.bayStudio.slice(1),
        price: `4周${money(stay('bay-studio').listed[3]!)}美元，12周${money(stay('bay-studio').listed[7]!)}美元`,
        priceNote: '1周250美元起；不含餐',
        tags: ['一张大床', '带小厨房', `班车每周另付${GEC_FEES.shuttleBaySuitesWeekly}美元`],
        points: [
          '客厅和卧室有空调，有电视和Wi-Fi、冰箱、厨具和餐具，含床单毛巾',
          '每周打扫1次、换床单1次；公寓里没有洗衣机，楼下有自助洗衣店',
          `上下学交通不含：可坐学校班车（周一至周五往返，每周${GEC_FEES.shuttleBaySuitesWeekly}美元）或自己安排，车程约10分钟`,
        ],
      },
      {
        id: 'bay-2br',
        campus: '亚庇市中心',
        name: 'K Avenue两居室公寓',
        image: GEC_GALLERY.bay2br[0],
        photos: GEC_GALLERY.bay2br.slice(1),
        price: `4周${money(stay('bay-2br').listed[3]!)}美元，12周${money(stay('bay-2br').listed[7]!)}美元`,
        priceNote: '1周350美元起；不含餐',
        tags: ['两间卧室', '适合家庭', `班车每周另付${GEC_FEES.shuttleBaySuitesWeekly}美元`],
        points: [
          '一间大床房，另一间是2张单人床或1张大床，以学校安排为准',
          '客厅、餐桌、小厨房和冰箱，含床单毛巾；每周打扫1次、换床单1次',
          `公寓里没有洗衣机；上下学可坐学校班车（周一至周五往返，每周${GEC_FEES.shuttleBaySuitesWeekly}美元）或自己安排`,
        ],
      },
      {
        id: 'jq',
        campus: '亚庇市中心（Jesselton Quay）',
        name: 'JQ两居室公寓',
        image: GEC_GALLERY.jq[0],
        photos: GEC_GALLERY.jq.slice(1),
        price: `4周${money(stay('jq').listed[3]!)}美元，12周${money(stay('jq').listed[7]!)}美元`,
        priceNote: '1周450美元起；不含餐',
        tags: ['两间卧室', `班车每周另付${GEC_FEES.shuttleJesseltonQuayWeekly}美元`, '楼顶健身房'],
        points: [
          '一间大床房，另一间是2张单人床或1张大床，以学校安排为准；照片为示例单位',
          '有厨房、餐桌、空调和电视，含床单毛巾；每周打扫1次、换床单1次；公寓里没有洗衣机',
          `上下学可坐学校班车（周一至周五往返，每周${GEC_FEES.shuttleJesseltonQuayWeekly}美元，一般早上8:30从公寓大堂外出发、16:15从学校返回）或自己安排`,
        ],
      },
    ],
    rules: [
      '住宿按每周7晚计，一般开课前的周六入住、结课后的周六退房；JQ公寓一般下午3点后入住、上午11点前退房，以学校确认为准。按周订以外多住的晚数每晚75美元，视房源而定。',
      '住酒店和公寓，陪读不上课的家人同住不另收住宿费，学校不限制同住人数；床位以所订房型为准。寄宿家庭只按学生本人报价。',
      '入住时用现金付住宿押金：学生酒店、Tune酒店和寄宿家庭50美元（也可以付150林吉特），Courtyard酒店和公寓100美元（JQ公寓也可以付400林吉特）；退房交还钥匙、房间正常即退还。',
      '住宿费付了以后不退：开课前取消或中途不住，住宿费都不退（见下面的取消和退款规定）。',
      '房间由学校分配；个人原因换房视房源而定，学校收换房费20美元。',
      '共用住宿不能留宿访客；房间里不能吸烟和喝酒，不能进入异性学生的房间。',
      '洗衣液和洗漱用品自备；用完厨房和卫浴请自己清理。',
      '满房时学校可能安排其他住宿，以学校最终确认为准。',
    ],
  },
  quote: {
    title: '在线算报价',
    intro: '选课程、开课日期、周数和住宿，马上看到逐项费用和人民币估算；可以两个方案并排对比，保存成图片发给家人。',
    points: ['按学校2026年4月价目表计算', '优惠自动算上', '每一项费用都列出来', '一键保存报价图片'],
  },
  fees: {
    title: '其他费用一次说清',
    intro: '除了学费和住宿，下面是可能产生的全部费用；机票和个人花费另计。所有费用要在到校前付清。',
    rows: [
      { label: '注册费', value: '300美元', note: '幼儿英语250美元；一次性，不退' },
      { label: '教材和学习材料', value: `${GEC_FEES.textbooks}美元`, note: '一套教材的费用；这套学完、需要换新一套时，要另外付费购买' },
      { label: '加购教材', value: `每份${GEC_FEES.extraTextbooks}美元`, note: '需要额外教材时' },
      { label: '机场接送（接机＋送机）', value: `${GEC_FEES.airportTransfer}美元`, note: '只为住学校安排住宿的学生提供，接到后送到住处；24小时服务，不是专车，同时间到达的学生可能拼车。航班有变要至少提前24小时通知学校，否则接送费不退；没有提前通知就到达的，要自己打车去住处' },
      { label: '家庭／团体机场接送', value: `1–4人${GEC_FEES.airportTransfer}美元`, note: `每多1位家庭成员加${GEC_FEES.transferExtraPerson}美元` },
      { label: '学校午餐', value: `每周${GEC_FEES.lunchWeekly}美元`, note: '17岁以下必订；周一至周五在学校对面的餐厅，有学校员工和老师陪同' },
      { label: '学校班车', value: `每周${GEC_FEES.shuttleJesseltonQuayWeekly}或${GEC_FEES.shuttleBaySuitesWeekly}美元`, note: `周一至周五往返，自愿选择；JQ公寓上车点每周${GEC_FEES.shuttleJesseltonQuayWeekly}美元，K Avenue公寓上车点每周${GEC_FEES.shuttleBaySuitesWeekly}美元。住JQ或K Avenue公寓、或自己安排住宿的学生可以坐，在指定上车点等车。Tune酒店的房费已含班车` },
      { label: '住宿押金', value: '50或100美元', note: '入住时付现金（部分住宿也可以付林吉特），退房交还钥匙、房间正常即退还' },
      { label: '周末自选活动和出游', value: `${GEC_FEES.toursMin}–${GEC_FEES.toursMax}美元`, note: '按项目收费，自愿报名' },
      { label: '学生签证申请', value: `3个月${GEC_VISA_FEES.application3}美元，6个月${GEC_VISA_FEES.application6}美元`, note: '学校代办；材料齐全并付了签证费，学校才递交申请；签证费不退' },
      { label: '学生签证体检', value: `${GEC_VISA_FEES.medicalExam}美元`, note: '办学生签证必做' },
      { label: '学生医疗保险', value: `${GEC_VISA_FEES.medicalInsurance}美元`, note: '学习6个月及以上的学生签证必买，不退；其他学生请自己买好覆盖学习期间的医疗保险，第一天报到要交保单复印件' },
      { label: '学生签证延期', value: `${GEC_VISA_FEES.extension}美元`, note: '3个月延到6个月；结课前6–8周开始办' },
      { label: '学生签证续签', value: `${GEC_VISA_FEES.renewal}美元`, note: '6个月以后' },
    ],
    note: SCHOOL_REFERENCE_NOTE,
  },
  refund: {
    title: 'GEC 取消、改期与退款规定',
    intro: '取消要以书面方式提出，按离开课日期还有几天退学费；注册费和住宿费不论什么时候取消都不退。报名付款前请看清楚。',
    groups: [
      {
        title: '报名与入学前',
        rules: [
          { when: '报名定金', text: '通过思达启航报名时预收定金2,000元人民币，为学生向学校订位；定金交了以后不退。' },
          { when: '付清费用', text: '学费、住宿和其他费用要在到校前一次付清，按报名表上的周数收费；已付的费用不能转给别人。' },
          { when: '开课前超过14天取消', text: '学费全退；注册费和住宿费不退。' },
          { when: '开课前4–14天取消', text: '退学费的50%；注册费和住宿费不退。' },
          { when: '开课前3天内取消', text: '退学费的25%；注册费和住宿费不退。' },
          { when: '改期', text: '入学4周前告诉顾问，可以改入学日期，或把定金保留1年；已经向学校付款后改期，要向学校书面申请，学校只在特殊、确有必要并有证明的情况下同意，以学校确认为准。' },
          { when: '改期后又取消', text: '退款比例按原来的开课日期计算，不按改期后的日期。' },
        ],
      },
      {
        title: '开课以后',
        rules: [
          { when: '开课当天及以后取消', text: '学费、注册费和住宿费都不退。' },
          { when: '中途不读', text: '没读完报名的周数，学校不退已付的费用。' },
          { when: '缺课和迟开课', text: '缺课、晚到几天开课少上的课不补，也不退费。' },
          { when: '公共假日和停课', text: '公共假日停课不退费；遇到火灾、台风、洪水等意外或自然灾害，学校为安全停课的，不退费也不补课。' },
          { when: '欠费或出勤不足', text: '到期没付清费用可能被停课，7天内仍未付清可能取消学籍；出勤不足被终止学籍的，要马上离开。这两种情况都不退任何费用。' },
        ],
      },
      {
        title: '其他情况',
        rules: [
          { when: '一律不退的费用', text: '注册费、医疗保险、学生签证办理费和其他杂费。' },
          { when: '资料不真实', text: '申请资料或文件不真实，学校可以取消学籍，不退费用。' },
          { when: '学校取消课程', text: '开课前学校取消课程的，安排学生改读GEC的其他课程。' },
          { when: '退款时间', text: '学校一般在收到退款申请后30个工作日内处理。' },
          { when: '学校调价', text: '接受录取通知书后学校调价不影响本次报名；政府新增的税费会另收。' },
        ],
      },
    ],
    note: '取消、改期和退款请先联系顾问，由顾问协助向学校书面申请；规定以学校最新条款为准。',
  },
  feature: {
    id: 'family',
    eyebrow: '亲子游学',
    title: '全家一起学：家长和孩子同一时间上课',
    intro: 'GEC的课程作息一致：家长读IEP，7–12岁的孩子读儿童英语，2–5岁的孩子在学校隔壁的合作幼儿中心上课，6岁两种都可以读。课间和午饭时间可以碰面，下课后一起回住处。',
    points: [
      { title: '同一作息', text: '各自按水平分班，上下课时间一样' },
      { title: '午饭可以一起吃', text: `17岁以下必订学校午餐，每周${GEC_FEES.lunchWeekly}美元` },
      { title: '陪读不另收住宿费', text: '住酒店或公寓，只按上课的孩子收费，家长同住不另收' },
      { title: '家庭接送', text: `机场接送1–4人${GEC_FEES.airportTransfer}美元，每多1位家人加${GEC_FEES.transferExtraPerson}美元` },
    ],
    note: '只陪读不上课的家人不用付学费和住宿费；全家都上课时各人的学费、注册费和教材费分别计算，可以找顾问做全家报价。',
    image: photo('kids-class-2', 'GEC老师在儿童英语课上带两个孩子做练习'),
  },
  life: {
    title: '课外生活：周末去海岛和雨林',
    intro: '周一至周五上课，周末可以报名学校组织的自选活动（每次5–150美元，按项目收费）；学生一起商量想去哪里，学校员工安排并带队，坐学校的车出发。',
    weekly: [
      { label: '海岛', title: '海岛浮潜和潜水体验', image: photo('weekend-diving', 'GEC学生在海里举着G、E、C字母牌') },
      { label: '河流', title: '白水漂流', image: photo('weekend-rafting', 'GEC学生漂流前拿着船桨合影') },
      { label: '海边', title: '海边烧烤', image: photo('weekend-bbq', 'GEC学生在海边拿着字母牌合影') },
      { label: '山区', title: '高原牧场一日游', image: photo('weekend-farm', 'GEC学生在牧场合影') },
      { label: '运动', title: '攀岩', image: photo('weekend-climbing', 'GEC学生在室内攀岩') },
      { label: '夜晚', title: '河上看长鼻猴和萤火虫', icon: 'nights_stay' },
      { label: '城市', title: '水上清真寺和海边夜市', icon: 'storefront' },
      { label: '文化', title: '传统文化村', icon: 'cottage' },
    ],
    monthly: [],
    note: '活动以学校当期安排为准，可能调整或取消。',
  },
  junior: {
    title: '寒暑假英语营',
    intro: 'GEC每年寒暑假办英语营，招6–17岁学生：上英语课的同时安排出游、参观和社交活动，个人和团体都可以报。',
    points: [
      '暑期营一般6月、7月、8月各开一期，寒假营一般12月、1月、2月各开一期，每期4周，周一开课；固定开营日期，一般1–12周',
      '一般开课前的周末到达、结课后的周末离开；2027年的营期以学校通知为准',
      '每天约5小时英语：英语课约3小时、会话课约2小时，练听说读写，4周约100小时',
      '往年营员来自蒙古、哈萨克斯坦、日本、韩国、中国大陆、中国台湾、沙特阿拉伯等国家和地区',
      '个人和学校团体都可以报，团体人数和行程可以按需求调整',
      '价格按日期、天数和人数另报，请找顾问咨询当年的营期',
    ],
    modes: {
      title: '三种参加方式',
      items: [
        { title: '不带家长', text: '住学校安排的四星级酒店，两人一间；跟营队一起上课和参加活动，由学校工作人员带队，一般晚上8点左右回酒店。' },
        { title: '家长陪同，只上课', text: '和家长住两居室公寓，孩子白天在学校上课，一般下午4:20左右回公寓。' },
        { title: '家长陪同，上课加营队活动', text: '和家长住两居室公寓，孩子上完课跟营队参加活动，一般晚上7–9点回公寓。' },
      ],
    },
    groups: [
      {
        title: '活动安排',
        icon: 'hiking',
        items: [
          '平日下午4点下课后安排活动，周末安排全天出游，每月的活动由学校排定',
          '全天出游举例：河上漂流、海岛、山区沙滩车和滑翔伞、奶牛牧场、鳄鱼园、动物园、看长鼻猴和萤火虫的游船、传统文化村、陶艺',
          '半天活动举例：射箭、室内攀岩、保龄球、密室解谜、水上乐园、烘焙、海边桨板和放风筝、6D电影，以及网球、羽毛球、篮球、游泳和电影夜',
        ],
      },
      {
        title: '营地管理',
        icon: 'verified_user',
        items: [
          '营期内手机、平板和智能手表由学校统一保管，一般平日晚上8–10点（周四下午4点起）和周末发还',
          '住酒店的营员由学校分房，一般同性别、年龄相近的同学住一间',
          '身体不适时一般先由营地老师照看，需要时去附近诊所或医院，医药费由学生自付',
        ],
      },
      {
        title: '报名须知',
        icon: 'assignment',
        items: [
          '学校要求开营前15–30天报名并付清费用；假期酒店紧张，建议提前约60天报名',
          '营员都须有自己的旅行保险；未满18岁须带父母或监护人签字的同意书',
          '学生有身体或心理方面的情况，报名时须告知学校，否则学校可以拒收或中途劝退且不退费；严重违纪会被劝退，损坏物品须赔偿',
        ],
      },
    ],
    note: '英语营的课程、活动、住宿和回住处的时间以学校当年安排为准。',
  },
  calendar: {
    title: '开课和上课时间',
    intro: '所有课程每周一开课，周一至周五上课，每天的时间见课程部分的每日课程表参考。',
    rows: [
      { date: '每周一', name: '开课', note: '第一天8:30到前台报到，熟悉学校后上课；带上护照（含签证）、医疗保险单复印件、录取通知书和住宿押金' },
      { date: '周六、周日', name: '自由活动', note: '可报名学校组织的周末活动' },
      { date: '公共假日', name: '马来西亚公共假日和沙巴州假日停课', note: '学校不补课，也不退费' },
      { date: '上课期间', name: '准时上课', note: '迟到超过15分钟要等下一个课间再进教室；生病请打电话告诉学校，缺课3天及以上要交医生证明' },
      { date: '结课前2周', name: '想多读几周', note: '结课前2周办好续读手续并付费；需要延签证的，结课前6–8周开始办' },
    ],
    note: '上课时间和课表以学校实际安排为准；迟开课、缺课和停课少上的课不补、不退费。',
  },
  fit: {
    title: 'GEC 适合谁',
    good: [
      '想用不高的预算出国学英语，又想体验海岛和雨林的学生',
      '带孩子一起出国学英语的家庭（家长和孩子同一作息）',
      '想短期提升口语的成年人，1周起报',
      '准备雅思、托福考试的学生',
      '想学英语同时做志愿者或实习的学生',
    ],
    consider: [
      '马来西亚是多语言国家，课外常能听到马来语和中文，需要主动用英语',
      '开课前超过14天取消才全退学费，注册费和住宿费不退（见取消和退款规定）',
      '学校要求全勤，出勤率低于80%拿不到结业证书；公共假日停课，不补课也不退费',
      'GEC学生酒店是共用卫浴；想要独立卫浴请选Tune或Courtyard酒店',
      '17岁以下必须订学校午餐',
      '不住学校安排的住宿，学校不提供接机',
      '住得远的住宿要算上通勤时间（车程约10–15分钟）',
    ],
  },
  why: {
    title: '为什么通过思达启航报名',
    intro: '同样的学校和课程，通过思达启航报名不多花钱，费用逐项说清，有问题随时找顾问。',
    items: BRAND_ADVANTAGES.filter(item => [
      '0 中介服务费', '价格不高于学校官方报价', '全程保价', '费用逐项说明', '付款方式灵活', '免费签证协助', '服务到学生回国为止',
    ].includes(item.title)),
  },
  consultants: {
    title: '找顾问免费咨询',
    intro: '把开课日期、周数、住宿和同行人数发给顾问，帮你核对价格、房源和签证要求。',
    names: ['Perrin', 'Iris', 'Lisa'],
  },
  faq: [
    {
      q: 'GEC在哪里？离机场多远？',
      a: 'GEC在马来西亚沙巴州首府亚庇（Kota Kinabalu）南边的Kingfisher一带，周围有超市、餐厅、诊所和医院。从亚庇国际机场开车到学校约15分钟；住学校安排住宿的学生可以订24小时机场接送（接机＋送机1–4人75美元，每多1位家人加20美元）。',
    },
    {
      q: '可以在GEC考雅思吗？',
      a: '可以。GEC是雅思官方的机考考点，学术类和培训类都可以在学校考。考期、报名和考试费以雅思官方为准，考试费不在学费里；想在读书期间考的，报名时告诉顾问，我们帮你一起安排时间。',
    },
    { q: '零基础可以去吗？', a: '可以。IEP从零基础到高级共7个级别，儿童英语也分7个级别。报名后、到校至少2周前做学校的在线分级测试，学校按成绩分班；开课后学校会看学习情况决定要不要调整。' },
    {
      q: '最短读多久？什么时候开课？',
      a: '所有课程每周一开课，1周起报。学费按每周价格乘以周数计算；住宿按价目表的整段价格订，4、8、12周比按周加起来更划算，价目表没有列出的周数按4周价格的每周均价计算。',
    },
    {
      q: `教材费${GEC_FEES.textbooks}美元，读得久要再买吗？`,
      a: `${GEC_FEES.textbooks}美元是一套教材的费用，报名时付一次。读的时间长、这套学完需要换新一套时，要另外付费购买新教材，价格以学校当时的价目为准。`,
    },
    {
      q: '孩子多大可以去？家长能一起读吗？',
      a: '7–12岁读儿童英语，13岁以上读IEP或考试备考；2–5岁可以在学校隔壁的合作幼儿中心上课，6岁两种都可以读。家长读IEP，全家上下课时间一样；只陪读不上课的家长同住酒店或公寓不另收住宿费。17岁以下必须订学校午餐。',
    },
    {
      q: '报名流程是怎样的？',
      a: '把报名表、护照照片页和航班信息（有的话）交给顾问，孩子和成人分别做在线分级测试（到校至少2周前做，一般48小时内出成绩）；学校发录取通知书和账单，所有费用要在到校前付清，付款后学校预订住宿，最后发住宿和接机确认。接受录取通知书就表示同意学校的条款，付款前请看清下面的取消和退款规定。',
    },
    {
      q: '需要办签证吗？',
      a: '中国大陆护照短期入境马来西亚，能否直接上语言课、要不要办学生签证，以马来西亚移民局最新规定和学校确认为准。需要学生签证的，学校可以代办：3个月250美元、6个月450美元，另付体检80美元；学习6个月及以上还要买学生医疗保险100美元。要准备：有效期至少18个月的护照全本彩色扫描件、35×50毫米白底照片（不戴眼镜、闭嘴、不穿白色衣服）、学校提供的健康申报／体检表，并付清签证费；材料齐全后学校才递交，学校介绍一般递交后约3周批下来，以移民局审批为准。签证费和保险费不退。思达启航免费协助准备材料。',
    },
    {
      q: '持学生签证在马来西亚要注意什么？',
      a: '到马来西亚后要到学校报到；不报到、不来上课或在学校违反纪律，学校会启动取消学生签证的程序。学生签证要求出勤率不低于85%。地址、电话或邮箱变了，要在3天内告诉学校，超过2周不报可能被罚款，还可能失去学籍。',
    },
    {
      q: '学校对出勤有什么要求？怎样拿结业证书？',
      a: '学校要求全勤。出勤率低于90%、85%、80%会分别收到警告信；低于80%拿不到结业证书和期末报告，学校还可能终止学籍，终止后要马上离开，不退费、不能延期，持学生签证的学生学校会报告移民局。结业证书在读完报名的全部周数、付清所有费用后发。',
    },
    {
      q: '还有哪些学校条款要提前知道？',
      a: '学校可以把学生提供或学校拍摄的照片、视频和评价用于宣传，不付报酬，也不会事先通知；介意的话报名前告诉顾问。学校对上课、住宿、接送和活动中发生的意外、受伤和财物损失不承担责任，出发前请买好覆盖整个行程的医疗和旅行保险。申请资料不真实，学校可以取消学籍、不退费用。',
    },
    {
      q: '通过思达启航报名会更贵吗？',
      a: '不会。思达启航不向学生收中介服务费，价格不高于学校官方报价；报名后同样的条件别人拿到更低价，退还差价。',
    },
  ],
  closing: {
    title: '想知道去 GEC 一共要花多少钱？',
    text: '用上面的报价工具自己算，或者把开课日期、周数、住宿和同行人数发给顾问，帮你逐项核对价格和房源。',
  },
  referenceNote: SCHOOL_REFERENCE_NOTE,
  anchors: [
    { id: 'overview', label: '概览', icon: 'home' },
    { id: 'family', label: '亲子', icon: 'family_restroom' },
    { id: 'campuses', label: '学校', icon: 'apartment' },
    { id: 'courses', label: '课程学费', icon: 'menu_book' },
    { id: 'stay', label: '住宿', icon: 'bed' },
    { id: 'life', label: '活动', icon: 'celebration' },
    { id: 'quote', label: '报价', icon: 'calculate' },
    { id: 'refund', label: '退款', icon: 'assignment_return' },
    { id: 'faq', label: '问答', icon: 'help' },
  ],
};

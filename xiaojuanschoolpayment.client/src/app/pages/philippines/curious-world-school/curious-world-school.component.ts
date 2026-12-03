import { connectQuoteRates, quoteCurrencyText } from '../../../../services/quote-exchange-rates';
import { calculateAssociationPeakSurcharge } from '../association-peak-surcharge';
import { ExchangeRateService } from '../../../../services/exchange-rate.service';
import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA , inject} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import {
  CWA_FOUR_WEEK_FEES,
  CWA_MAX_WEEKS,
  CWA_REGISTRATION_FEE,
  CWA_SUMMER_SURCHARGE_PER_WEEK,
  CWA_SUMMER_SURCHARGE_RANGE,
  CwaCourseId,
  CwaLocalFeeLine,
  CwaRoomId,
  CwaVisaType,
  cwaLocalFeeKnownTotal,
  cwaLocalFeeLines,
  cwaPackageFee,
  cwaWorkcationAllowed,
} from './cwa-2027-pricing';

type GalleryCategory = '全部' | '校园' | '教室' | '住宿' | '餐厅' | '设施';

interface QuickInfo {
  icon: string;
  label: string;
  value: string;
  note: string;
}

interface GalleryImage {
  category: Exclude<GalleryCategory, '全部'>;
  title: string;
  description: string;
  src: string;
}

interface BasicInfoRow {
  label: string;
  value: string;
}

interface Highlight {
  image: string;
  title: string;
  text: string;
}

interface FitItem {
  title: string;
  text: string;
}

interface RoomOption {
  id: CwaRoomId;
  name: string;
  note: string;
}

interface CourseOption {
  id: CwaCourseId;
  name: string;
  type: string;
  lessons: string;
  suitable: string;
}

interface ScheduleItem {
  time: string;
  title: string;
  text: string;
}

interface LocalFee {
  item: string;
  amount: string;
  note: string;
}

interface ProcessStep {
  icon: string;
  title: string;
  text: string;
}

interface FaqItem {
  question: string;
  answer: string;
}

interface SideNavItem {
  label: string;
  target: string;
  icon: string;
}

interface SpecialCourseFee {
  label: string;
  lessons: string;
  four: string;
  note: string;
}

@Component({
  selector: 'app-curious-world-school',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatIconModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './curious-world-school.component.html',
  styleUrls: [
    '../cebu-school-detail-layout.css',
    '../cebu-school-detail-content.css',
    '../cebu-school-detail-responsive.css',
    '../ev-school/ev-school-detail.component.css',
    './curious-world-school.component.css',
  ],
})
export class CuriousWorldSchoolComponent {
  readonly galleryCategories: GalleryCategory[] = [
    '全部',
    '校园',
    '教室',
    '住宿',
    '餐厅',
    '设施',
  ];
  selectedGalleryCategory: GalleryCategory = '全部';

  readonly registrationFee = CWA_REGISTRATION_FEE;
  usdToCny = Number.NaN;
  phpPerCny = Number.NaN;
  readonly weekOptions: number[] = Array.from({ length: CWA_MAX_WEEKS }, (_, index) => index + 1);
  readonly visaOptions: Array<{ value: CwaVisaType; label: string }> = [
    { value: 'tourist30', label: '30天旅游签证' },
    { value: 'tourist59', label: '59天旅游签证' },
  ];
  readonly summerSurchargeRule = `2027/07/04–08/28 · ${CWA_SUMMER_SURCHARGE_PER_WEEK} 美元／周`;
  readonly heroQuoteUsd =
    CWA_REGISTRATION_FEE + cwaPackageFee(CWA_FOUR_WEEK_FEES['esl-standard'].quad, 4);

  selectedCourseId: CwaCourseId = 'esl-standard';
  selectedRoomId: CwaRoomId = 'quad';
  selectedWeeks = 4;
  selectedVisa: CwaVisaType = 'tourist30';
  selectedStartDate = '2027-01-03';
  quoteCalculated = false;

  readonly quickInfo: QuickInfo[] = [
    {
      icon: 'location_city',
      label: '学校类型',
      value: '日系运营 / 宿务市区半斯巴达',
      note: '宿务高性价比学校，强调出发前评估、个别化课程和持续学习支持',
    },
    {
      icon: 'record_voice_over',
      label: '课程重点',
      value: 'ESL / TEST / Business / Working Holiday',
      note: '课程覆盖ESL标准、密集、超密集，以及IELTS/TOEFL/TOEIC、商务和打工度假方向',
    },
    {
      icon: 'hotel',
      label: '校园住宿',
      value: '原酒店改造，同楼学习生活',
      note: '教室和住宿在同一设施内，SM City Cebu步行约7分钟',
    },
    {
      icon: 'groups',
      label: '规模参考',
      value: '约200名学生',
      note: '定员约200名，适合想要小中型但设施完整的学生',
    },
    {
      icon: 'restaurant',
      label: '餐食',
      value: '每日三餐（周一至周日）',
      note: '2027年套餐价含课程、住宿和每日三餐，菜单以学校实际安排为准',
    },
    {
      icon: 'self_improvement',
      label: '课外活动',
      value: 'Zumba / Island Hopping / SDGs Fieldwork',
      note: '有Zumba、海岛活动和社会课题体验活动，是否成团以现场安排为准',
    },
  ];

  readonly galleryImages: GalleryImage[] = [
    {
      category: '校园',
      title: 'CWA校区建筑',
      description:
        'CWA位于宿务市区Mabolo生活圈，校舍由原酒店物业改造。',
      src: 'https://philippines-study.tw/wp-content/uploads/2023/12/C19183B1-5E81-496F-BA23-800D336A0C1A-1.jpg',
    },
    {
      category: '校园',
      title: 'CWA接待大厅',
      description:
        '现代化大厅与接待区，适合第一次到校办理报到、说明会和日常咨询。',
      src: 'https://storage.googleapis.com/world-study-prod/media/school_photo/3360/2037d869-508e-4e47-afda-a85290b51abe.jpg',
    },
    {
      category: '教室',
      title: 'CWA教师与教材',
      description:
        '学校重视出发前程度评估、教材安排和教师匹配，让短期学习减少适应损耗。',
      src: 'https://curious-world-academy.com/wp-content/uploads/2026/03/20221223132707_IMG_56822-768x512-1.jpg',
    },
    {
      category: '设施',
      title: 'CWA泳池区域',
      description:
        '校园设施包含泳池、健身房、学生休息区和餐厅，学习之外也有放松空间。',
      src: 'https://d2sj6gv6213dvd.cloudfront.net/files/School/70916/x1080/1-4.jpg',
    },
    {
      category: '住宿',
      title: 'CWA宿舍参考',
      description:
        '部分多人房带独立学习位和收纳空间，具体房型需按当期空房确认。',
      src: 'https://stat.ameba.jp/user_images/20250626/19/japan-australia-com/46/2b/j/o1477110915623827818.jpg',
    },
    {
      category: '教室',
      title: '一对一与小组学习空间',
      description:
        'CWA课程以一对一为核心，按标准、密集、超密集课程调整每日输出量。',
      src: 'https://studyabroad.veraacademy.edu.vn/wp-content/uploads/2025/04/CWA-Giao-vien-hoc-sinh-3.jpg',
    },
  ];

  readonly basicInfo: BasicInfoRow[] = [
    { label: '学校名称', value: '菲律宾宿务Curious World Academy' },
    { label: '英文名称', value: 'Curious World Academy（CWA）' },
    { label: '位置', value: 'Limbong Street, corner C. Mina St, Cebu City / Mabolo Area' },
    { label: '机场交通', value: '约30分钟车程，实际视交通状况而定' },
    { label: '周边', value: 'SM City Cebu步行约7-9分钟，市区生活便利' },
    { label: '学校定位', value: '日系运营、宿务市区半斯巴达、高性价比、出发前学习规划' },
    { label: '主要课程', value: 'ESL、TEST、Business English、Working Holiday准备、Workcation Light' },
    { label: '房型', value: '2027年费用按1人房、2人房、3人房、4人房计算' },
  ];

  readonly highlights: Highlight[] = [
    {
      image: 'https://storage.googleapis.com/world-study-prod/media/school_photo/3360/2037d869-508e-4e47-afda-a85290b51abe.jpg',
      title: '出发前先做学习规划',
      text: '可在出发前进行程度测试和学习咨询，到校后更快进入合适教材与课程。',
    },
    {
      image: 'https://curious-world-academy.com/wp-content/uploads/2026/03/20221223132707_IMG_56822-768x512-1.jpg',
      title: '一对一课量选择弹性大',
      text: 'ESL和TEST路线都可按4节、6节、7节一对一强度规划，适合短期或目标明确的学生。',
    },
    {
      image: 'https://d2sj6gv6213dvd.cloudfront.net/files/School/70916/x1080/1-4.jpg',
      title: '市区便利与设施兼顾',
      text: '同楼住宿、餐厅、泳池、健身房和Mabolo/SM City周边生活圈，适合第一次宿务游学。',
    },
  ];

  readonly suitableFor: FitItem[] = [
    {
      title: '英语初学者或基础重建',
      text: 'ESL Standard每天4节一对一+2节小组课，适合想系统补听说读写基础的人。',
    },
    {
      title: '短期想提高一对一密度',
      text: 'Intensive和Super Intensive可把每日一对一提高到6-7节，适合假期有限的学生。',
    },
    {
      title: '考试/商务/打工度假准备',
      text: 'TEST课程覆盖IELTS、TOEFL、TOEIC，商务和打工度假课程与TEST同价，可作为下一阶段出国前衔接。',
    },
    {
      title: '想住市区且预算可控',
      text: 'Mabolo位置和2027年价格水平让它适合和3D、CELLA、I.BREEZE等市区学校一起比较。',
    },
  ];

  readonly notSuitableFor: FitItem[] = [
    {
      title: '只想海边度假校区',
      text: 'CWA更偏Cebu City市区便利，如果想海景/度假感，可以同步看CIA、Genius或Cebu Blue Ocean。',
    },
    {
      title: '需要超严格斯巴达管理',
      text: '管理风格偏半斯巴达和自习支持，强制管理需求可比较CG斯巴达校区、EV、SMEAG。',
    },
    {
      title: '周末活动必须固定',
      text: '周末和校外活动按学校当期安排，可能调整或不成团，正式报名前可向顾问确认。',
    },
  ];

  readonly roomOptions: RoomOption[] = [
    { id: 'quad', name: '4人房', note: '价格最低的房型，适合控制预算。' },
    { id: 'triple', name: '3人房', note: '预算和居住舒适度折中，需按性别查空房。' },
    { id: 'twin', name: '2人房', note: '适合想要更安静、但不一定住单人房的学生。' },
    { id: 'single', name: '1人房', note: '隐私更好，热门档期通常最需要提前确认。' },
  ];

  readonly courseOptions: CourseOption[] = [
    {
      id: 'esl-standard',
      name: 'ESL Standard',
      type: '一般英语',
      lessons: '每天一对一4节 + 小组课2节 + 选修小组课1节',
      suitable: '适合第一次游学、基础重建和想平衡学习与复习时间的学生。',
    },
    {
      id: 'esl-intensive',
      name: 'ESL Intensive',
      type: '口语强化',
      lessons: '每天一对一6节 + 小组课1节 + 选修小组课1节',
      suitable: '适合想提高一对一比例、集中补弱项的学生。',
    },
    {
      id: 'esl-super-intensive',
      name: 'ESL Super Intensive',
      type: '高密度一对一',
      lessons: '每天一对一7节 + 选修小组课1节',
      suitable: '适合需要大量输出、希望课程以一对一为主的学生。',
    },
    {
      id: 'test-standard',
      name: 'TEST Standard',
      type: '考试 / 商务',
      lessons: '每天一对一4节 + 小组课2节 + 选修小组课1节',
      suitable: '适合IELTS、TOEFL、TOEIC基础准备；商务和打工度假课程与TEST同价。',
    },
    {
      id: 'test-intensive',
      name: 'TEST Intensive',
      type: '考试强化',
      lessons: '每天一对一6节 + 小组课1节 + 选修小组课1节',
      suitable: '适合有明确考试目标、需要更高练习量和个人反馈的学生。',
    },
    {
      id: 'test-super-intensive',
      name: 'TEST Super Intensive',
      type: '考试高密度',
      lessons: '每天一对一7节 + 选修小组课1节',
      suitable: '适合短期冲刺、希望课程以一对一为主的考试或商务学生。',
    },
    {
      id: 'workcation',
      name: 'Workcation Light',
      type: '淡季轻量',
      lessons: '每天一对一3节',
      suitable: '一般英语轻量课程，仅限淡季（4–6月、9–1月），适合边远程工作边学习。',
    },
  ];

  readonly specialFees: SpecialCourseFee[] = [
    {
      label: 'Workcation Light',
      lessons: '每天一对一3节',
      four: '1,200 美元起／4周',
      note: '一般英语轻量课程，仅限淡季（4–6月、9–1月）；含住宿和三餐，按房型计价。',
    },
    {
      label: 'TEST / 商务 / 打工度假',
      lessons: 'IELTS / TOEFL / TOEIC / Business / Working Holiday',
      four: '1,500 美元起／4周',
      note: '同一价格，按Standard、Intensive、Super Intensive和房型计价。',
    },
    {
      label: '亲子游学家长住宿',
      lessons: '仅住宿，不上课',
      four: '700 美元起／4周',
      note: '4人房700、3人房800、2人房900、1人房1,400美元／4周；是否含餐待学校确认。',
    },
    {
      label: '到校后更换课程',
      lessons: '到校后申请',
      four: '1,000 比索',
      note: '到校后更换课程时在学校另付。',
    },
    {
      label: '提前入住／延住',
      lessons: '入学前一晚或课程结束后',
      four: '2,000 比索／晚',
      note: '按学校当期空房安排。',
    },
  ];

  readonly schedule: ScheduleItem[] = [
    {
      time: '06:30 - 08:00',
      title: '早餐 / 课前准备',
      text: '早餐时段约6:30-8:00，实际以到校说明为准。',
    },
    {
      time: '08:00 - 11:50',
      title: '上午1:1课程',
      text: '按课程安排一对一或空堂复习，Super Intensive一对一密度最高。',
    },
    {
      time: '11:30 - 13:00',
      title: '午餐',
      text: '校内餐厅/自助餐形式，繁忙期餐食时段可能调整。',
    },
    {
      time: '13:00 - 17:50',
      title: '下午课程 / 自习',
      text: 'ESL、TEST、商务或工作假期方向按学习目标进入不同教材与课堂。',
    },
    {
      time: '19:00 - 19:50',
      title: 'Special Lesson / Zumba',
      text: '周四晚特别课、周二至周四Zumba等活动可自由参加。',
    },
    {
      time: '20:00以后',
      title: '自习 / 门禁管理',
      text: '设有门禁和自习室时间，未成年学生规则更严格。',
    },
  ];

  readonly localFees: LocalFee[] = [
    { item: 'SSP（特别学习许可）', amount: '7,800 比索', note: '每位学生办理一次' },
    { item: 'SSP E-Card', amount: '4,500 比索', note: '与SSP同时办理' },
    { item: 'ACR I-Card', amount: '4,500 比索', note: '与第一次签证延期一起收取：30天签证入境第5周起，59天签证入境第9周起' },
    { item: 'ID卡', amount: '500 比索', note: '学生证' },
    { item: '电费', amount: '900 比索／周', note: '按学习周数计算' },
    { item: '水费', amount: '400 比索／周', note: '按学习周数计算' },
    { item: '清洁管理费', amount: '700 比索／周', note: '按学习周数计算' },
    { item: '机场接机', amount: '1,600 比索', note: '学校到校学杂费表内默认计入' },
    { item: '押金', amount: '1,500 比索', note: '退还方式以学校到校说明为准' },
    { item: '签证延期（59天签证入境）', amount: '9–12周 5,130 比索', note: '13–16周 11,530、17–20周 16,960、21–24周 21,390比索（累计）' },
    { item: '签证延期（30天签证入境）', amount: '待学校确认', note: '第5周起需要延期，金额以学校现场收取为准' },
    { item: '教材费', amount: '未列入价格表', note: '以学校到校实际安排为准' },
  ];

  readonly serviceSteps: ProcessStep[] = [
    {
      icon: 'person_search',
      title: '先判断CWA是否适合',
      text: '根据市区便利、预算、一对一课量、考试目标和是否淡季Workcation做初筛。',
    },
    {
      icon: 'fact_check',
      title: '确认课程和房型',
      text: '核对ESL/TEST强度、1-4人房、性别空位、入学日和入境签证天数。',
    },
    {
      icon: 'payments',
      title: '拆清套餐和当地费用',
      text: '把学费住宿、注册费、SSP、签证、押金、水电、教材、接机逐项列清。',
    },
    {
      icon: 'assignment_turned_in',
      title: '准备入学文件',
      text: '协助整理护照、保险、eTravel、接机资料、现金清单和到校注意事项。',
    },
    {
      icon: 'support_agent',
      title: '到校后继续跟进',
      text: '课程、老师、宿舍、账单或校规沟通问题，都可以继续联系顾问协助。',
    },
    {
      icon: 'location_on',
      title: '宿务当地支持',
      text: '思达启航在宿务有工作人员驻点，可按情况提供当地沟通支持。',
    },
  ];

  readonly trustBadges = [
    { icon: 'description', label: '2027费用逐项核验' },
    { icon: 'verified_user', label: '课程与房型提前确认' },
    { icon: 'payments', label: '套餐与当地费分开算' },
    { icon: 'apartment', label: '深圳总部 + 宿务驻点' },
  ];

  readonly schoolServices = [
    '出发前程度测试',
    '学习咨询',
    '教材匹配',
    '一对一课程',
    '小组课',
    'Special Lesson',
    '校内宿舍',
    '食堂',
    '泳池',
    '健身房',
    'Wi-Fi',
    '自习室',
  ];
  readonly campusActivities = [
    'Zumba',
    'Thursday Special Lesson',
    'Island Hopping',
    'Oslob Whale Shark Tour',
    'SDGs Fieldwork',
    '校内交流活动',
  ];
  readonly weekendActivities = [
    'SM City Cebu',
    'Mabolo餐厅',
    'IT Park',
    'Ayala Center Cebu',
    '咖啡厅和按摩',
    'Mactan周末活动',
  ];
  readonly notes = [
    '本页为学校2027年美元价格（含增值税），适用于2027年1月1日起报名的学生；2026年12月31日前报名的按学校2026年价格执行，请向顾问确认。',
    '学习期间与2027年7月4日–8月28日重叠的，每个重叠学习周另加60美元暑期附加费。',
    'Workcation Light仅限淡季（4–6月、9–1月），不能当作全年最低价。',
    '到校后更换课程需在学校另付1,000比索；提前入住或延住每晚2,000比索。',
    '如果目标是强制管理或海边度假，应同步比较CG斯巴达校区/EV/SMEAG或CIA/Genius/CBOA。',
  ];
  readonly faqs: FaqItem[] = [
    {
      question: 'Curious World Academy和CIA最大的区别是什么？',
      answer:
        'CIA更偏Mactan大型半斯巴达综合型新校区；CWA更偏Cebu City/Mabolo市区便利、日系运营、出发前学习规划和高性价比一对一课程。',
    },
    {
      question: '页面上的费用包含全部费用吗？',
      answer:
        '不包含全部。美元部分为课程住宿套餐（含每日三餐）、注册费和暑期附加费（如有）；SSP、SSP E-Card、ACR、签证延期、ID卡、水电、清洁管理费、接机和押金为比索到校学杂费，两部分分开计算。教材费和个人生活费另计。',
    },
    {
      question: 'CWA适合英语初学者吗？',
      answer:
        '适合列入候选。学校提供出发前程度评估和学习咨询，ESL Standard也适合想从基础听说读写开始补的学生。',
    },
    {
      question: 'CWA适合考试或商务英语吗？',
      answer:
        '可以比较。TEST Standard/Intensive/Super Intensive覆盖IELTS、TOEFL、TOEIC，商务和打工度假课程与TEST同价。',
    },
    {
      question: 'CWA的住宿有什么要确认？',
      answer:
        '需确认实际房型、性别空位、同楼住宿规则、清扫洗衣、门禁、自习室时段和周末外出/外泊规则。',
    },
  ];
  readonly sideNav: SideNavItem[] = [
    { label: '学校环境', target: 'gallery', icon: 'image' },
    { label: '课程与费用', target: 'course-fees', icon: 'menu_book' },
    { label: '费用快速报价', target: 'quote', icon: 'calculate' },
    { label: '特殊课程', target: 'special-fees', icon: 'bolt' },
    { label: '到校费用', target: 'local-fees', icon: 'payments' },
    { label: '常见问题', target: 'faq', icon: 'help' },
  ];
  readonly mobileAnchors: SideNavItem[] = [
    { label: '概览', target: 'top', icon: 'dashboard' },
    { label: '环境', target: 'gallery', icon: 'image' },
    { label: '课程', target: 'courses', icon: 'menu_book' },
    { label: '费用', target: 'quote', icon: 'calculate' },
    { label: '服务', target: 'service-process', icon: 'support_agent' },
    { label: 'FAQ', target: 'faq', icon: 'help' },
  ];

  setGalleryCategory(category: GalleryCategory): void {
    this.selectedGalleryCategory = category;
  }

  calculateQuote(): void {
    this.quoteCalculated = true;
  }

  scrollToSection(target: string, event?: Event): void {
    event?.preventDefault();
    const targetElement = document.getElementById(target);

    if (!targetElement) {
      return;
    }

    const headerOffset = window.innerWidth <= 680 ? 132 : 92;
    const targetTop =
      targetElement.getBoundingClientRect().top + window.scrollY - headerOffset;

    window.scrollTo({ top: Math.max(targetTop, 0), behavior: 'smooth' });
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#${target}`,
    );
  }

  feeFor(courseId: CwaCourseId, roomId: CwaRoomId, weeks = 4): number {
    return cwaPackageFee(CWA_FOUR_WEEK_FEES[courseId]?.[roomId] ?? 0, weeks);
  }

  get filteredGalleryImages(): GalleryImage[] {
    return this.selectedGalleryCategory === '全部'
      ? this.galleryImages
      : this.galleryImages.filter(
          (image) => image.category === this.selectedGalleryCategory,
        );
  }

  get selectedCourse(): CourseOption {
    return (
      this.courseOptions.find((course) => course.id === this.selectedCourseId) ??
      this.courseOptions[0]
    );
  }

  get selectedRoom(): RoomOption {
    return (
      this.roomOptions.find((room) => room.id === this.selectedRoomId) ??
      this.roomOptions[0]
    );
  }

  get selectedPackageFee(): number {
    return this.feeFor(this.selectedCourseId, this.selectedRoomId, this.selectedWeeks);
  }

  /** Workcation Light is low-season only; other dates block its quote. */
  get workcationBlocked(): boolean {
    return (
      this.selectedCourseId === 'workcation' &&
      !cwaWorkcationAllowed(this.selectedStartDate, this.selectedWeeks)
    );
  }

  get peakSeasonSurcharge(): number {
    const start = new Date(`${this.selectedStartDate}T00:00:00`);
    if (Number.isNaN(start.getTime())) return 0;
    const weekStarts = Array.from({ length: this.selectedWeeks }, (_, index) => {
      const value = new Date(start);
      value.setDate(value.getDate() + index * 7);
      return value.getTime();
    });
    return calculateAssociationPeakSurcharge('CWA', weekStarts, [
      { ...CWA_SUMMER_SURCHARGE_RANGE, enabled: true },
    ], CWA_SUMMER_SURCHARGE_PER_WEEK).total;
  }

  get quoteUsd(): number {
    return this.registrationFee + this.selectedPackageFee + this.peakSeasonSurcharge;
  }

  get quoteUsdText(): string {
    return this.workcationBlocked ? '仅限淡季报名' : `${this.formatUsd(this.quoteUsd)} 美元`;
  }

  get quoteCnyText(): string {
    if (this.workcationBlocked) return '请改选淡季日期或其他课程';
    const rounded = Math.round((this.quoteUsd * this.usdToCny) / 100) * 100;

    return Number.isFinite(rounded)
      ? `约 ${quoteCurrencyText(rounded)} 元人民币`
      : '人民币金额：汇率待更新';
  }

  get localFeeLines(): CwaLocalFeeLine[] {
    return cwaLocalFeeLines(this.selectedWeeks, this.selectedVisa);
  }

  get localFeePending(): boolean {
    return this.localFeeLines.some((line) => line.amount === null);
  }

  get localFeeText(): string {
    const total = this.formatUsd(cwaLocalFeeKnownTotal(this.localFeeLines));

    return this.localFeePending ? `${total} 比索 + 签证延期费` : `${total} 比索`;
  }

  get localFeeCnyText(): string {
    const rounded = Math.round(cwaLocalFeeKnownTotal(this.localFeeLines) / this.phpPerCny / 10) * 10;
    if (!Number.isFinite(rounded)) return '人民币金额：汇率待更新';

    return this.localFeePending
      ? `约 ${quoteCurrencyText(rounded)} 元人民币（签证延期费待学校确认）`
      : `约 ${quoteCurrencyText(rounded)} 元人民币`;
  }

  localFeeAmountText(line: CwaLocalFeeLine): string {
    return line.amount === null ? '待学校确认' : `${this.formatUsd(line.amount)} 比索`;
  }

  get seasonalNote(): string {
    const start = new Date(`${this.selectedStartDate}T00:00:00`);

    if (Number.isNaN(start.getTime())) {
      return '请选择入学日期（周日入学、周六离校）。';
    }

    if (this.workcationBlocked) {
      return 'Workcation Light仅限淡季（4–6月、9–1月），所选学习期间不在淡季，请改选日期或其他课程。';
    }

    if (this.peakSeasonSurcharge > 0) {
      return `学习期间与2027/07/04–08/28重叠，已计入暑期附加费 ${this.formatUsd(this.peakSeasonSurcharge)} 美元（${CWA_SUMMER_SURCHARGE_PER_WEEK}美元／周）。`;
    }

    return '所选学习期间不在2027年暑期附加费区间（2027/07/04–08/28）。';
  }

  formatUsd(amount: number): string {
    return amount.toLocaleString('en-US');
  }

  private readonly quoteRateSync = connectQuoteRates(this, inject(ExchangeRateService));
  readonly quoteCurrencyText = quoteCurrencyText;
}

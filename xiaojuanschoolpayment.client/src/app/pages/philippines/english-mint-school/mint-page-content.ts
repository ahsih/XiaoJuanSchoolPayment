// Pure page content for the English MINT family program and FAQ (no Angular, DOM or storage),
// so the WeChat mini program can reuse it later. Source: school family guide and family PPT of
// 2026-11-25 (docs/mint-source-2026-11-30.md). Agency commission in that guide is never public.
import {
  MINT_FAMILY_UNTIL,
  MINT_LOW_SEASON_UNTIL,
  MINT_TWO_WEEK_UNTIL,
  mintLocalIsoDate,
} from './mint-pricing';

export interface MintTextItem { title: string; text: string; }

export interface MintNightProgramItem {
  title: string;
  audience: string;
  time: string;
  text: string;
}

export interface MintFaqItem {
  question: string;
  answer: string;
  /** Local date (YYYY-MM-DD) from which the item is hidden. */
  until?: string;
}

export const MINT_FAMILY_COURSES: MintTextItem[] = [
  {
    title: '家长课程',
    text: '每天4节一对一，每节45分钟；可选上午Session A或下午Session B，最终时段按老师和学校课表确认。家长课程不能转给孩子或其他家庭成员。',
  },
  {
    title: '孩子课程（6至14周岁，含14周岁）',
    text: '每天8节正式课：4节一对一、2节Speak-Up Duo小组课和2节Debate & Roundtable团体课；另有视听训练和英语图书馆2节选修课。分班和课表按孩子的英语水平和学校当期安排。',
  },
  {
    title: '选修课',
    text: '视听训练和英语图书馆课各1节、每节45分钟，只向英语水平A2及以上且自愿参加的孩子开放，不另收费；是否开课以学校安排为准。',
  },
];

/** Reference timetable for the children's course; marked 以学校实际安排为准 on the page (rule 10). */
export const MINT_FAMILY_CHILD_TIMETABLE: { time: string; title: string; text: string }[] = [
  { time: '08:45–12:00', title: '4节一对一', text: '每节45分钟，课间休息5分钟。' },
  { time: '12:00–13:00', title: '午餐', text: '在校内餐厅用餐。' },
  { time: '13:05–14:40', title: '2节Speak-Up Duo', text: '小组口语课（一般1:2）。' },
  { time: '14:45–16:20', title: '2节Debate & Roundtable', text: '团体讨论课（一般1:8）。' },
  { time: '16:25–18:00', title: '2节选修课', text: '视听训练、英语图书馆；A2及以上自愿参加。' },
];

export const MINT_FAMILY_INCLUDED = [
  '家长和孩子的课程费',
  '住宿、三餐、定期客房清洁与洗衣',
  '教材费、宿舍管理费和水电费',
  'SSP及相关证件费用（SSP E-Card如适用）',
  '签证延期及ACR I-Card费用（如适用）',
  '薄荷-邦劳国际机场（TAG）接机',
  '每满4周1次家庭活动',
];

export const MINT_FAMILY_EXCLUDED = [
  '往返机票',
  '旅游保险',
  '个人消费',
  '另行报名的校外活动',
  '因学生原因造成的物品损坏或遗失',
];

export const MINT_FAMILY_POLICIES: MintTextItem[] = [
  {
    title: '500美元家庭定金',
    text: '每个家庭500美元，与周数、人数和房间数无关（2位家长＋2位孩子住两间房也是500美元）。定金已含在套餐总价内，从尾款中扣除；房间安排获批且学校收到定金后，报名视为确认。取消和退款按学校退款政策执行。',
  },
  {
    title: '家长不上课',
    text: '每位不上课的家长按上方金额从套餐总价中减免，须在报名时确定。报名确认后不能恢复课程、在项目期间追加或变更课程，也不能把课程转给孩子或其他家庭成员。',
  },
  {
    title: '访客与住宿',
    text: '未登记为住宿学员的访客进入校园须提前获学校批准；如需过夜，须自行安排校外住宿。',
  },
  {
    title: '家庭活动',
    text: '套餐每满4周含1次家庭活动；其他校外活动另付费。活动可能因天气、人数和当地情况调整。',
  },
];

export const MINT_FAMILY_NIGHT_PROGRAM: MintNightProgramItem[] = [
  { title: 'Library自习室', audience: '孩子', time: '一般周一至周五18:30–21:00', text: '安静的自习环境，可阅读英文书籍、完成个人作业，由驻校老师管理。' },
  { title: '电影·视听室', audience: '孩子，约15人以内', time: '一般每周3次19:00–21:00', text: '播放配英文字幕的动画和儿童电影，由驻校老师管理。' },
  { title: 'Board Game Zone', audience: '孩子，约10人以内', time: '一般周一至周五19:00–21:00', text: '国际象棋、叠叠乐等桌游，也可画画、折纸。' },
  { title: '垫上普拉提', audience: '家长，约15人以内', time: '仅1至2月，一般每周2次19:30–20:30', text: '在学校屋顶上课。学校参考收费：10人以内每人300比索，超过10人后新增人员每人250比索。' },
];

export const MINT_FAMILY_NIGHT_PROGRAM_NOTE = '晚间活动是学校的常规安排，开放日期、时段、名额、收费和场地以学校确认为准，报名时须向学校核实。';

export const MINT_FAQ: MintFaqItem[] = [
  {
    question: '淡季优惠可以住单人间吗？',
    answer: '可以选择单人间，但学校现金优惠只适用于双人间；单人间不会自动扣减现金优惠。',
    until: MINT_LOW_SEASON_UNTIL,
  },
  {
    question: '5周起的SSP或潜水权益能同时选择吗？',
    answer: '不能。符合活动条件时只能选择首次SSP免费或OW潜水课程其中一项，并需在报名第一周前确认，不能折现或转让。',
    until: MINT_LOW_SEASON_UNTIL,
  },
  {
    question: '2周全包最晚什么时候入学？',
    answer: '学校海报列明最晚入学时间为2026年12月7日，名额有限；按周日入住，最晚可选2026年12月6日入学。',
    until: MINT_TWO_WEEK_UNTIL,
  },
  {
    question: '家庭项目的500美元定金会额外加入总价吗？',
    answer: '不会。每个家庭的500美元定金已包含在家庭套餐总价中，并从后续应付余额里扣除。',
    until: MINT_FAMILY_UNTIL,
  },
  {
    question: '2位家长＋1位孩子可以报6周以上吗？',
    answer: '这个组合入住1间Triple三人房，学校目前只公布了2、3、4周价格；6至12周须向学校另行询价，思达启航顾问可协助确认。',
    until: MINT_FAMILY_UNTIL,
  },
  {
    question: '家长不上课可以减多少？',
    answer: '每位不上课的家长：2–3周减150美元，4–6周减250美元，8–10周减350美元，12周及以上减500美元。须在报名时确定，之后不能恢复、追加或转让课程。',
    until: MINT_FAMILY_UNTIL,
  },
];

export const currentMintFaqs = (today: Date = new Date()): MintFaqItem[] => {
  const iso = mintLocalIsoDate(today);
  return MINT_FAQ.filter(item => !item.until || iso < item.until);
};

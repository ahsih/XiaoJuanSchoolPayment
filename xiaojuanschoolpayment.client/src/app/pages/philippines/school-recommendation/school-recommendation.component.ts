import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';

interface RecommendationPage {
  title: string;
  englishTitle: string;
  route: string;
  intro: string;
  keywords: string;
  selectionFocus: string;
  highlights: {
    icon: string;
    title: string;
    text: string;
  }[];
  recommendedSchools: {
    name: string;
    city: string;
    fit: string;
    reason: string;
  }[];
  checklist: string[];
}

const recommendationPages: Record<string, RecommendationPage> = {
  ielts: {
    title: '雅思备考学校推荐',
    englishTitle: 'IELTS School Recommendations',
    route: '/philippines-study/recommendations/ielts-schools',
    intro:
      '菲律宾雅思备考适合想用 8-12 周集中冲刺分数的学生。选校时不要只看课时多不多，更要确认是否有模考体系、写作口语反馈、保证班规则和官方考试安排。',
    keywords: '雅思保证班、斯巴达管理、模考体系、写作口语反馈',
    selectionFocus: '目标分数、入学门槛、保证班条件、模考频率、老师反馈和住宿学习环境',
    highlights: [
      {
        icon: 'assignment',
        title: '先看保证班规则',
        text: '保证班通常需要固定周数、入学分数和出勤要求，适合目标明确、能接受高强度管理的学生。',
      },
      {
        icon: 'edit_note',
        title: '写作口语反馈最关键',
        text: '雅思提分不只是刷题，写作批改、口语纠音和老师反馈机制会直接影响进步速度。',
      },
      {
        icon: 'schedule',
        title: '12周是常见冲刺周期',
        text: '预算和时间允许时，12周比4周更适合系统完成诊断、训练、模考和弱项修正。',
      },
      {
        icon: 'psychology',
        title: '碧瑶更适合专心备考',
        text: '如果自律较弱或容易被城市生活分心，可以优先看碧瑶、斯巴达或半斯巴达学校。',
      },
    ],
    recommendedSchools: [
      {
        name: 'CG斯巴达校区',
        city: '宿务',
        fit: '斯巴达雅思冲刺',
        reason: '适合需要强管理、高密度课程和明确考试目标的学生。',
      },
      {
        name: 'SMEAG Capital',
        city: '宿务',
        fit: '考试课程体系',
        reason: '适合想兼顾考试训练、校内资源和城市便利度的学生。',
      },
      {
        name: 'CIA',
        city: '宿务',
        fit: '雅思与综合英语',
        reason: '适合希望校区环境、课程体系和学习生活平衡度都比较稳定的学生。',
      },
      {
        name: 'MONOL / JIC / CNS',
        city: '碧瑶',
        fit: '长期备考',
        reason: '适合想在安静环境里做长期雅思、多益或升学英语准备的学生。',
      },
    ],
    checklist: [
      '确认目标分数和当前雅思水平，不要直接只看学校名气。',
      '优先比较模考频率、写作批改和口语反馈机制。',
      '问清楚保证班失败后的续读规则、出勤要求和违纪条件。',
      '如果要冲刺分数，住宿安静度和晚自习制度也要一起看。',
    ],
  },
  budget: {
    title: '性价比学校推荐',
    englishTitle: 'Best Value School Recommendations',
    route: '/philippines-study/recommendations/budget-schools',
    intro:
      '性价比学校不是单纯找最低价，而是在预算内拿到合适的一对一课时、住宿餐食、校区管理和学习效果。适合预算敏感、计划长期学习，或第一次菲律宾游学想控制风险的学生。',
    keywords: '多人房、淡季报名、长期优惠、碧瑶低成本、克拉克机票',
    selectionFocus: '总预算、房型、课程密度、当地费用、机票、淡旺季和长期优惠',
    highlights: [
      {
        icon: 'savings',
        title: '总费用要一起算',
        text: '学费只是其中一部分，还要计算住宿、三餐、SSP、签证延签、水电、教材、接机、机票和生活费。',
      },
      {
        icon: 'hotel',
        title: '多人房更省预算',
        text: '同一所学校中，多人房通常比单人房便宜很多，适合学生党和预算敏感用户。',
      },
      {
        icon: 'calendar_month',
        title: '淡季和长周期更划算',
        text: '避开寒暑假旺季、选择8周以上课程，通常更容易拿到优惠或摊薄固定费用。',
      },
      {
        icon: 'landscape',
        title: '碧瑶常有价格优势',
        text: '如果不追求海岛生活，碧瑶、巴科洛德、怡朗等城市可以作为低预算长期学习选择。',
      },
    ],
    recommendedSchools: [
      {
        name: '3D Academy / Stargate',
        city: '宿务',
        fit: '低预算短期ESL',
        reason: '适合想控制费用、先体验菲律宾游学的一般英语学生。',
      },
      {
        name: 'CG Banilad',
        city: '宿务',
        fit: '预算与管理平衡',
        reason: '适合想保留城市便利，同时需要一定课程管理的学生。',
      },
      {
        name: 'PINES / MONOL / BECI',
        city: '碧瑶',
        fit: '长期高性价比学习',
        reason: '适合把预算花在学习密度和长期稳定提升上的学生。',
      },
      {
        name: 'A&J ECO / HELP',
        city: '碧瑶 / 克拉克',
        fit: '预算友好强化',
        reason: '适合想控制总成本，但仍需要密集课程和学习氛围的人群。',
      },
    ],
    checklist: [
      '比较总费用，不要只比较学费。',
      '优先看4人房、3人房和淡季优惠。',
      '问清楚当地费用是否包含SSP、ACR、水电、教材和接机。',
      '预算紧张时，先考虑碧瑶、巴科洛德、怡朗等低干扰城市。',
    ],
  },
  family: {
    title: '亲子学校推荐',
    englishTitle: 'Family Study Recommendations',
    route: '/philippines-study/recommendations/family-schools',
    intro:
      '菲律宾亲子游学适合家长陪读、孩子短期英语体验、寒暑假营队或低龄长期适应。选校时要优先确认孩子年龄、家长课程、家庭房、接送照顾、安全管理和周末活动安排。',
    keywords: '亲子游学、家庭房、Junior课程、家长ESL、寒暑假营队',
    selectionFocus: '孩子年龄、家庭房、家长课程、安全照顾、餐食、接送和活动安排',
    highlights: [
      {
        icon: 'family_restroom',
        title: '家庭房和照顾服务优先',
        text: '亲子项目要先确认住宿是否适合家长和孩子同住，以及校内照顾、门禁和接送安排。',
      },
      {
        icon: 'child_care',
        title: '孩子课程要看年龄段',
        text: '低龄孩子更适合活动式英语和轻压力课程，青少年可考虑Junior ESL或寒暑假营队。',
      },
      {
        icon: 'school',
        title: '家长也可以上课',
        text: '不少学校提供家长ESL，适合家长陪读时同步提升口语，而不是只做看护。',
      },
      {
        icon: 'beach_access',
        title: '城市和活动影响体验',
        text: '宿务适合第一次亲子游学，克拉克环境舒适，长滩岛更偏度假体验。',
      },
    ],
    recommendedSchools: [
      {
        name: 'B Cebu',
        city: '宿务',
        fit: '亲子与舒适校区',
        reason: '适合重视校区环境、孩子课程和家庭住宿体验的家庭。',
      },
      {
        name: 'SMEAG',
        city: '宿务 / 碧瑶',
        fit: '体系化亲子与青少年课程',
        reason: '适合需要较成熟课程体系、营队或不同年龄段安排的家庭。',
      },
      {
        name: 'CG Banilad / Philinter',
        city: '宿务',
        fit: '城市便利亲子选择',
        reason: '适合第一次亲子游学，希望课程、生活和交通都相对稳定的家庭。',
      },
    ],
    checklist: [
      '先确认孩子年龄和是否需要家长陪读。',
      '问清楚家庭房、餐食、接送、门禁和校内照顾安排。',
      '孩子低龄时，不要只看课时数量，要看活动、休息和适应节奏。',
      '寒暑假报名要提前规划，热门家庭房和营队名额会更紧张。',
    ],
  },
  sparta: {
    title: '斯巴达学校推荐',
    englishTitle: 'Sparta School Recommendations',
    route: '/philippines-study/recommendations/sparta-schools',
    intro:
      '斯巴达学校适合目标明确、想用较强管理推动学习的学生。常见安排包括门禁、晚自习、单词测试、出勤规则和较密集课表，特别适合雅思、多益冲刺或自律较弱的人群。',
    keywords: '斯巴达管理、半斯巴达、门禁、晚自习、考试冲刺',
    selectionFocus: '门禁时间、晚自习规则、每日测试、缺勤扣分、模考体系和宿舍学习环境',
    highlights: [
      {
        icon: 'lock_clock',
        title: '管理强度更高',
        text: '斯巴达学校通常会限制平日外出，搭配晚自习、单词测试和严格出勤要求。',
      },
      {
        icon: 'assignment',
        title: '适合考试冲刺',
        text: '雅思、多益或升学英语目标明确的学生，更适合用斯巴达节奏集中训练。',
      },
      {
        icon: 'psychology',
        title: '帮助建立学习节奏',
        text: '如果自律较弱、容易被城市生活分心，强管理学校能减少决策成本和干扰。',
      },
      {
        icon: 'warning',
        title: '先确认能否适应',
        text: '斯巴达不适合所有人。报名之前要确认学生能接受门禁、晚自习和较高课程密度。',
      },
    ],
    recommendedSchools: [
      {
        name: 'CG斯巴达校区',
        city: '宿务',
        fit: '斯巴达雅思与ESL',
        reason: '适合希望在宿务接受较强管理、密集课程和考试冲刺的学生。',
      },
      {
        name: 'PINES',
        city: '碧瑶',
        fit: '碧瑶高强度学习',
        reason: '适合想在安静城市中专心学习、接受严格学习氛围的学生。',
      },
      {
        name: 'MONOL',
        city: '碧瑶',
        fit: '长期强化与规律学习',
        reason: '适合长期ESL、雅思或多益准备，重视课程系统和规律作息的人群。',
      },
      {
        name: 'JIC / CNS',
        city: '碧瑶',
        fit: '考试导向备考',
        reason: '适合目标分数明确，想把学习时间集中投入考试训练的学生。',
      },
    ],
    checklist: [
      '确认学生能否接受平日门禁、晚自习和严格出勤要求。',
      '问清楚违纪扣分、外出申请、请假和换课规则。',
      '考试学生要比较模考频率、写作批改和口语反馈。',
      '如果第一次游学且抗压较弱，可以先考虑半斯巴达。',
    ],
  },
  // Semi-Sparta, facilities and beach pages: added 2026-12-02 at the user's request for the 菲律宾游学
  // hub; each school's line follows how its city guide describes it.
  semiSparta: {
    title: '半斯巴达学校推荐',
    englishTitle: 'Semi-Sparta School Recommendations',
    route: '/philippines-study/recommendations/semi-sparta-schools',
    intro:
      '半斯巴达学校在课程和出勤上有管理，课后和周末的安排比斯巴达学校宽松，适合想要学习推动、又希望保留一定生活自由度的学生，也是第一次菲律宾游学常见的选择。门禁、自习和外出规定以各校最新规定为准。',
    keywords: '半斯巴达、平日门禁、晚自习、口语强化、第一次游学',
    selectionFocus: '平日门禁和外出规定、晚自习是否必须参加、每天一对一课时、同校是否另有斯巴达路线',
    highlights: [
      {
        icon: 'rule',
        title: '有管理，也有自由',
        text: '上课出勤有要求，课后和周末外出通常比斯巴达宽松，门禁和请假规则以学校规定为准。',
      },
      {
        icon: 'swap_horiz',
        title: '同校可比较两种强度',
        text: '部分学校同时开斯巴达和半斯巴达路线，可以在同一所学校里比较课时和管理强度。',
      },
      {
        icon: 'record_voice_over',
        title: '适合口语和综合英语',
        text: '没有明确考试分数目标、想多开口练习的学生，半斯巴达的节奏更容易长期坚持。',
      },
      {
        icon: 'flight_takeoff',
        title: '第一次游学更易适应',
        text: '担心适应不了全天封闭管理，可以先选半斯巴达，再按学习情况调整。',
      },
    ],
    recommendedSchools: [
      {
        name: 'EV Academy',
        city: '宿务',
        fit: '斯巴达与半斯巴达可选',
        reason: 'SP1斯巴达和SP2半斯巴达两条路线可选，适合想在同一所学校比较两种管理强度的学生。',
      },
      {
        name: 'CPI',
        city: '宿务',
        fit: '半斯巴达度假村校园',
        reason: '设施完善的半斯巴达校园，兼顾考试课程、亲子与生活体验。',
      },
      {
        name: 'PINES',
        city: '碧瑶',
        fit: '半斯巴达为主',
        reason: '以半斯巴达管理为主，也可选强化管理，适合想在凉爽安静的城市长期学习的学生。',
      },
      {
        name: 'BECI EOP校区',
        city: '碧瑶',
        fit: '半斯巴达口语沉浸',
        reason: '半斯巴达管理加全英文口语环境，适合想集中练口语、多开口的学生。',
      },
    ],
    checklist: [
      '问清楚平日门禁时间、外出申请和请假规则。',
      '确认晚自习和单词测试是自愿参加还是必须参加。',
      '有明确考试分数目标时，可以同时比较同校的斯巴达路线。',
      '第一次游学、担心适应不了全天管理，可以先选半斯巴达。',
    ],
  },
  facility: {
    title: '环境设施好的学校推荐',
    englishTitle: 'Campus & Facilities Recommendations',
    route: '/philippines-study/recommendations/facility-schools',
    intro:
      '环境设施好的学校多是新校区或度假村式校园，住宿、餐厅和休闲设施集中在校园里，适合重视居住环境、带家人同行或第一次出国的学生。这类学校价格一般较高，房型和设施以学校最新说明为准。',
    keywords: '度假村式校区、新校区、校内泳池、亲子友好、生活配套',
    selectionFocus: '房型和床位数、校内或校外住宿、泳池和健身房等设施、校区位置和价格',
    highlights: [
      {
        icon: 'apartment',
        title: '课后不出校也能生活',
        text: '宿舍、餐厅和休闲设施通常集中在校园里，课后时间不用花在通勤上。',
      },
      {
        icon: 'bed',
        title: '房型决定居住体验',
        text: '同一所学校，单人房和多人房的体验差别很大。报名确认的是房型和床位数，楼栋、楼层和室友由学校分配。',
      },
      {
        icon: 'pool',
        title: '设施开放以学校安排为准',
        text: '泳池、健身房等设施的开放时间和是否另外收费，以学校最新规定为准。',
      },
      {
        icon: 'payments',
        title: '价格一般较高',
        text: '新校区和度假村式校园价格通常更高，可以和性价比学校一起比较再决定。',
      },
    ],
    recommendedSchools: [
      {
        name: 'CIA',
        city: '宿务',
        fit: '度假村式新校区',
        reason: '2022年启用的度假村式新校区，课程、住宿与生活配套均衡，校内设IDP雅思官方考场。',
      },
      {
        name: 'CPI',
        city: '宿务',
        fit: '度假村校园',
        reason: '设施完善的校园，兼顾考试课程、亲子与生活体验。',
      },
      {
        name: 'GLC',
        city: '宿务',
        fit: '大型综合校',
        reason: '课程选择丰富、设施完整，覆盖成人考试、商务和亲子路线。',
      },
      {
        name: 'WE Academy',
        city: '克拉克',
        fit: '度假式校区',
        reason: '度假式校区，亲子友好，适合重视生活环境的成人和家庭。',
      },
    ],
    checklist: [
      '问清楚房型的床位数，以及住在校内还是校外。',
      '确认泳池、健身房等设施的开放时间，以及是否另外收费。',
      '对比学校最新照片，翻新后的房间和旧照片可能不同。',
      '先定预算，再在环境好的学校里比较课程和房型。',
    ],
  },
  beach: {
    title: '海景学校推荐',
    englishTitle: 'Beachfront School Recommendations',
    route: '/philippines-study/recommendations/beach-schools',
    intro:
      '宿务麦克坦岛有多所海边学校，校区在海滨或海边度假村，适合想把英语学习和海岛生活结合起来的成人、家庭和短期游学学生。海景房和能否看到海由学校分配，以学校实际安排为准。',
    keywords: '麦克坦岛、海滨校区、海边度假村、亲子游学、短期游学',
    selectionFocus: '校区位置、课程强度、房型、到宿务市区的交通时间和亲子营开课时间',
    highlights: [
      {
        icon: 'beach_access',
        title: '学习和海岛生活兼顾',
        text: '课后和周末可以安排海边活动，适合想在轻松环境里练英语的学生。',
      },
      {
        icon: 'directions_car',
        title: '进市区要算交通时间',
        text: '麦克坦岛在宿务市区对面，进城需要过桥，周末购物和活动要把路上时间算进去。',
      },
      {
        icon: 'self_improvement',
        title: '先想清楚学习强度',
        text: '海边环境更放松，需要督促的学生可以选同时开半斯巴达或斯巴达课程的学校。',
      },
      {
        icon: 'event',
        title: '亲子营看开课时间',
        text: '部分海边校区的亲子营只在寒暑假开，先确认出发日期能不能报上。',
      },
    ],
    recommendedSchools: [
      {
        name: 'Cebu Blue Ocean',
        city: '宿务 · 麦克坦',
        fit: '海边度假型',
        reason: 'PINES姊妹校，海边校区，开设综合英语、雅思、商务和青少年课程。',
      },
      {
        name: 'Genius English',
        city: '宿务 · 麦克坦',
        fit: '海边多国籍',
        reason: '麦克坦岛海边学校，校内有海滩和泳池；本地老师一对一加外教小组课。',
      },
      {
        name: 'SMEAG Encanto 海滨校区',
        city: '宿务 · 麦克坦',
        fit: '海滨度假村亲子',
        reason: '海滨度假村校区，寒暑假开亲子营，淡季开亲子和成人ESL课程。',
      },
      {
        name: 'QQ English Beach Front校区',
        city: '宿务 · 麦克坦',
        fit: '海滨新校区',
        reason: '海滨新校区，以菲律宾老师一对一为主，住宿方案灵活。',
      },
    ],
    checklist: [
      '海景房和能否看到海由学校分配，报名确认的是房型和床位数。',
      '算好从学校到宿务市区的交通时间。',
      '海边活动多，先确认每天一对一课时和是否有晚自习。',
      '亲子营和青少年营先确认开营日期和孩子年龄要求。',
    ],
  },
  juniorCamp: {
    title: '青少年夏令营',
    englishTitle: 'Junior English Camp',
    route: '/philippines-study/recommendations/junior-camp',
    intro:
      '菲律宾青少年夏令营适合希望在寒暑假集中提升英语、培养独立生活能力和体验海外课堂的学生。选项目时要同时看课程强度、年龄分班、住宿照顾、安全管理、接送安排和周末活动。',
    keywords: 'Junior ESL、寒暑假营队、青少年英语、封闭管理、活动课程',
    selectionFocus: '年龄范围、分班测试、课程强度、宿舍照顾、门禁管理、接送和活动安全',
    highlights: [
      {
        icon: 'groups',
        title: '按年龄和水平分班',
        text: '青少年营队要先确认入营年龄、英语水平测试和班级安排，避免孩子课程过难或过轻。',
      },
      {
        icon: 'verified_user',
        title: '安全和照顾是第一优先',
        text: '营队需要重点确认宿舍老师、门禁、点名、外出规则、医疗支持和紧急联系机制。',
      },
      {
        icon: 'school',
        title: '英语课与活动结合',
        text: '好的营队不只是上课，也会安排演讲、团队项目、文化活动或周末游览，帮助学生真正开口。',
      },
      {
        icon: 'calendar_month',
        title: '寒暑假名额要提前订',
        text: '暑期和寒假是营队高峰，热门学校、家庭房和接送名额通常需要提前规划。',
      },
    ],
    recommendedSchools: [
      {
        name: 'SMEAG Junior Camp',
        city: '宿务 / 碧瑶',
        fit: '体系化青少年营队',
        reason: '适合需要成熟课程体系、营队管理和多年龄段安排的学生。',
      },
      {
        name: 'CG / CIA Junior Program',
        city: '宿务',
        fit: '课程与生活管理平衡',
        reason: '适合希望兼顾英语课程、住宿管理和周末活动体验的青少年。',
      },
      {
        name: 'B Cebu',
        city: '宿务',
        fit: '低龄与亲子衔接',
        reason: '适合低龄学生、第一次海外营队或需要更温和适应节奏的家庭。',
      },
      {
        name: 'Clark Junior Options',
        city: '克拉克',
        fit: '外教口语与舒适环境',
        reason: '适合重视外教口语、生活环境和安全感的青少年项目。',
      },
    ],
    checklist: [
      '确认孩子年龄、英语水平和是否能适应集体住宿。',
      '问清楚是否有宿舍老师、门禁点名、医疗支持和紧急联系人。',
      '比较每日课表：一对一、小班、活动课和自习时间比例。',
      '寒暑假营队要提前确认接送日期、活动安排、保险和退款规则。',
    ],
  },
};

@Component({
  selector: 'app-school-recommendation',
  standalone: false,
  templateUrl: './school-recommendation.component.html',
  styleUrl: './school-recommendation.component.css',
})
export class SchoolRecommendationComponent {
  private readonly route = inject(ActivatedRoute);

  readonly page$ = this.route.data.pipe(
    map((data) => recommendationPages[data['recommendationKey'] as string] ?? recommendationPages['ielts']),
  );
}

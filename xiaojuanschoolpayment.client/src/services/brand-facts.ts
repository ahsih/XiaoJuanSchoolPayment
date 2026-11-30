// 思达启航品牌事实卡：网站结构化数据（Organization）、服务端输出的页面摘要和 /llms.txt 共用的统一口径。
// AI 搜索会交叉核对这些说法，所以这里只放公司能拿出证据、并已在网站上公开的事实。新增或修改前先和
// 用户确认；不要写入无法证明的数字（年限、案例数、成功率等）。纯数据，不引用 Angular 或 DOM。

export interface BrandFacts {
  /** 品牌名，所有页面统一使用“思达启航”，不简称为两个字，也不加“教育”“游学”后缀。 */
  name: string;
  /** 网站和资料中出现过的其他名称。 */
  alternateNames: string[];
  /** 一句话介绍：是谁、做什么、在哪里。 */
  summary: string;
  telephone: string;
  telephoneDisplay: string;
  email: string;
  address: {
    country: string;
    region: string;
    locality: string;
    street: string;
  };
  icp: string;
  logo: string;
  /** 主要服务，对应网站栏目。 */
  services: Array<{ name: string; path: string; text: string }>;
  /** 可核实的服务承诺与事实，每条一句话。 */
  facts: string[];
  /** 首页“为什么选择思达启航”卡片用的短句，内容与 facts 一致。 */
  highlights: string[];
  /** 公众号、抖音、小红书等官方账号的公开网址（Organization.sameAs）。 */
  sameAs: string[];
  /** 开始运营的年份（Organization.foundingDate）；未确认前留空。 */
  foundingDate?: string;
}

export const BRAND_FACTS: BrandFacts = {
  name: '思达启航',
  // 2026-11-18 用户确认品牌统一为“思达启航”；旧名（思达游学、Start Education）已停用，不再列出。
  alternateNames: ['SIDA QIHANG EDUCATION'],
  summary: '思达启航是2018年开始运营、总部位于深圳的教育咨询机构，提供菲律宾英语游学、爱尔兰留学申请和线上英语课程服务。',
  telephone: '+86-132-4982-7686',
  telephoneDisplay: '+86 132 4982 7686',
  email: 'jennyi7686@163.com',
  address: {
    country: 'CN',
    region: '广东省',
    locality: '深圳市',
    street: '宝安区西乡街道固兴社区田心工业区第二栋109',
  },
  icp: '粤ICP备2026144654号',
  logo: '/assets/sida-qihang-education-logo-rectangle.webp',
  services: [
    {
      name: '菲律宾英语游学',
      path: '/philippines-study/schools/by-city',
      text: '宿务、碧瑶、克拉克等地语言学校的选校、费用核算、报名、签证协助和在读跟进。',
    },
    {
      name: '爱尔兰留学申请',
      path: '/ireland-study/undergraduate-application',
      text: '爱尔兰本科、硕士、预科和半工半读申请规划，覆盖选校、材料、签证与行前准备。',
    },
    {
      name: '线上英语课程',
      path: '/online-english/courses',
      text: '外教一对一和口语、写作专项课程。',
    },
  ],
  // 2026-11-18 用户确认：2018年起运营、深圳总部，杭州/菲律宾/英国驻点工作人员，不高于学校直报价，
  // 免费签证协助，赠送菲律宾电话卡，顾问亲身在菲律宾读过语言学校，SMEAG合作，St Giles官方代理。
  facts: [
    '2018年开始运营，总部位于深圳；杭州、菲律宾和英国有驻点工作人员，负责咨询、到校衔接和在读期间的问题。',
    '菲律宾游学报名0中介服务费，价格不高于学校直接报价；学费、住宿费和到校当地费用在报名前逐项说明。',
    '同条件保价：报名后或入学后比价，发现同种情况下有更低的价格，核实后退差价。',
    '免费协助签证和入境手续，赠送菲律宾当地电话卡。',
    '顾问都曾亲身在菲律宾语言学校学习。',
    '菲律宾SMEAG语言学校合作机构，St Giles官方代理。',
    '与学生签订国内正式公司合同，可到深圳办公室面签；学校报价、录取文件和收费凭证均可核验。',
    '服务持续到学生完成学习回国：换老师、课程、住宿、账单、续读或转校问题继续协助。',
  ],
  highlights: [
    '2018年起运营，深圳总部，杭州、菲律宾、英国有驻点人员',
    '菲律宾游学0中介服务费，价格不高于学校直报价',
    '同条件保价，报名后或入学后发现更低价核实退差',
    '免费签证协助，赠送菲律宾电话卡',
    '顾问都在菲律宾语言学校亲身学习过',
  ],
  sameAs: [],
  foundingDate: '2018',
};

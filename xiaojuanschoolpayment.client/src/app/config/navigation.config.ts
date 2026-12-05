export interface NavigationItem {
  id: string;
  label: string;
  /** Omitted for a column heading that has no page of its own. */
  route?: string;
  type?: string;
  note?: string;
  /** Extra words the menu search should match (English names, other spellings). */
  keywords?: string[];
  /** A static page outside the Angular app (for example /study60/): link with a full page load. */
  external?: boolean;
  children?: NavigationItem[];
}

const placeholderRoute = '/';

/**
 * Menu rules (2026-11-30): at most six top-level items so the desktop bar fits
 * without a hamburger on ordinary laptops; each item opens columns grouped by
 * what a visitor wants to do; every page appears once; the header search
 * (navigation-search.ts) finds any page or school by name.
 */
export const mainNavigation: NavigationItem[] = [
  {
    id: 'ireland-study',
    label: '爱尔兰留学',
    route: '/ireland-study/experience-ireland',
    note: '本科、硕士、预科申请，院校、签证、住宿和留学攻略',
    children: [
      {
        id: 'ireland-services',
        label: '申请服务',
        children: [
          {
            id: 'ireland-undergraduate',
            label: '爱尔兰本科申请',
            route: '/ireland-study/undergraduate-application',
          },
          {
            id: 'ireland-master',
            label: '爱尔兰硕士申请',
            route: '/ireland-study/master-application',
          },
          {
            id: 'ireland-foundation',
            label: '爱尔兰预科申请',
            route: '/ireland-study/foundation-application',
          },
          {
            id: 'ireland-work-study',
            label: '爱尔兰半工半读',
            route: '/ireland-study/work-study',
          },
          {
            id: 'ireland-undergraduate-process',
            label: '本科课程申请流程',
            route: '/ireland-study/application/undergraduate-course',
          },
          {
            id: 'ireland-postgraduate-process',
            label: '研究生课程申请流程',
            route: '/ireland-study/application/postgraduate-course',
          },
        ],
      },
      {
        id: 'ireland-schools',
        label: '爱尔兰院校',
        children: [
          {
            id: 'ireland-universities',
            label: '综合性大学',
            route: '/ireland-study/schools/universities',
          },
          {
            id: 'ireland-technology-universities',
            label: '理工大学/理工学院',
            route: '/ireland-study/schools/technology-universities',
          },
          {
            id: 'ireland-private-schools',
            label: '私立院校',
            route: '/ireland-study/schools/private-colleges',
          },
          {
            id: 'ireland-language-schools',
            label: '爱尔兰语言学校',
            route: '/ireland-study/schools/language-schools',
          },
          {
            id: 'ireland-admission-info',
            label: '院校招生信息',
            route: '/ireland-study/schools/admission-info',
          },
          {
            id: 'ireland-scholarships',
            label: '院校奖学金信息',
            route: '/ireland-study/schools/scholarships',
          },
          {
            id: 'nci',
            label: 'NCI 爱尔兰国家学院',
            route: '/ireland-study/schools/nci',
            keywords: ['National College of Ireland'],
          },
          {
            id: 'schm',
            label: 'SCHM 爱尔兰香农酒店管理学院',
            route: '/ireland-study/schools/schm',
            keywords: ['Shannon College of Hotel Management'],
          },
          {
            id: 'mic',
            label: 'MIC 爱尔兰伊玛克特教育学院',
            route: '/ireland-study/schools/mic',
            keywords: ['Mary Immaculate College'],
          },
          {
            id: 'ireland-schools-babel',
            label: 'Babel Academy of English 都柏林语言学校',
            route: '/overseas-study-tour/ireland/babel-academy-of-english',
          },
        ],
      },
      {
        id: 'why-ireland',
        label: '了解爱尔兰',
        children: [
          {
            id: 'experience-ireland',
            label: '体验爱尔兰',
            route: '/ireland-study/experience-ireland',
          },
          {
            id: 'ireland-education-system',
            label: '爱尔兰教育系统',
            route: '/ireland-study/education-system',
          },
          {
            id: 'working-in-ireland',
            label: '在爱尔兰工作',
            route: '/ireland-study/working-in-ireland',
          },
          {
            id: 'ireland-economy-jobs',
            label: '爱尔兰经济与就业',
            route: '/ireland-study/economy-careers',
          },
          {
            id: 'living-in-ireland',
            label: '住在爱尔兰',
            route: '/ireland-study/living-in-ireland',
          },
          {
            id: 'ireland-banking',
            label: '货币和银行服务',
            route: '/ireland-study/banking',
          },
          {
            id: 'ireland-health-safety',
            label: '健康与安全',
            route: '/ireland-study/health-safety',
          },
        ],
      },
      {
        id: 'ireland-visa-accommodation',
        label: '签证、住宿与行前',
        children: [
          {
            id: 'ireland-visa-guide',
            label: '爱尔兰签证指南',
            route: '/ireland-study/visa-guide',
          },
          {
            id: 'ireland-accommodation-guide',
            label: '爱尔兰住宿指南',
            route: '/ireland-study/accommodation-guide',
          },
          {
            id: 'ireland-pre-departure',
            label: '爱尔兰行前准备清单',
            route: '/ireland-study/pre-departure',
          },
          {
            id: 'study-visa-guide',
            label: '留学签证申请指南',
            route: '/study-abroad-guide/visa',
          },
          {
            id: 'study-pre-departure',
            label: '留学住宿与行前准备',
            route: '/study-abroad-guide/pre-departure',
          },
        ],
      },
      {
        id: 'study-abroad-guide',
        label: '留学攻略',
        children: [
          {
            id: 'ireland-study-cost',
            label: '爱尔兰留学费用',
            route: '/study-abroad-guide/ireland-cost',
          },
          {
            id: 'ireland-application-timeline',
            label: '爱尔兰申请时间线',
            route: '/study-abroad-guide/ireland-application-timeline',
          },
          {
            id: 'ireland-school-selection',
            label: '爱尔兰院校选择指南',
            route: '/study-abroad-guide/ireland-school-selection',
          },
          {
            id: 'major-selection-guide',
            label: '专业选择指南',
            route: '/study-abroad-guide/major-selection',
          },
          {
            id: 'application-materials',
            label: '申请材料清单',
            route: '/study-abroad-guide/application-materials',
          },
          {
            id: 'study-faq',
            label: '留学常见问题',
            route: '/study-abroad-guide/faq',
          },
          {
            id: 'undergraduate-guide',
            label: '本科申请指南',
            route: '/study-abroad-guide/undergraduate',
          },
          {
            id: 'master-guide',
            label: '硕士申请指南',
            route: '/study-abroad-guide/master',
          },
          {
            id: 'foundation-guide',
            label: '预科申请指南',
            route: '/study-abroad-guide/foundation',
          },
          {
            id: 'ireland-work-study-guide',
            label: '爱尔兰半工半读指南',
            route: '/study-abroad-guide/ireland-work-study',
          },
        ],
      },
    ],
  },
  {
    id: 'philippines-study',
    label: '菲律宾游学',
    route: '/philippines-study/why-philippines',
    note: '按城市和学习目标，快速找到合适的学校与课程',
    children: [
      {
        id: 'why-philippines',
        label: '为什么选择菲律宾游学',
        route: '/philippines-study/why-philippines',
        type: '内容页',
      },
      {
        id: 'philippines-cost',
        label: '菲律宾游学费用',
        route: '/philippines-study/cost',
        type: 'SEO/转化页',
      },
      {
        id: 'price-compare',
        label: '学校价格对比',
        route: '/price-compare',
        type: '报价工具',
      },
      {
        id: 'philippines-schools',
        label: '菲律宾语言学校大全',
        route: placeholderRoute,
        type: '学校库筛选',
        children: [
          {
            id: 'philippines-schools-by-city',
            label: '按城市找学校',
            route: '/philippines-study/schools/by-city',
          },
          {
            id: 'philippines-schools-by-course',
            label: '按课程找学校',
            route: '/philippines-study/schools/by-course',
          },
          {
            id: 'philippines-schools-by-style',
            label: '按管理模式找学校',
            route: '/philippines-study/schools/by-style',
          },
          {
            id: 'philippines-popular-schools',
            label: '热门学校合集',
            route: '/philippines-study/schools/popular',
          },
        ],
      },
      {
        id: 'bohol-study',
        label: '薄荷岛游学',
        route: '/philippines-study/bohol/english-mint-international-academy',
        type: '城市页',
        children: [
          {
            id: 'english-mint-international-academy',
            label: '菲律宾薄荷岛English MINT语言学校',
            route: '/philippines-study/bohol/english-mint-international-academy',
          },
          {
            id: 'english-mint-quote',
            label: 'English MINT费用报价',
            route: '/philippines-study/bohol/english-mint-international-academy/quote',
          },
        ],
      },
      {
        id: 'cebu-study',
        label: '宿务游学',
        route: '/philippines-study/cebu',
        type: '城市页',
        children: [
          {
            id: 'cia-cebu-international-academy',
            label: '菲律宾宿务 CIA 语言学校',
            route: '/philippines-study/cebu/cia-cebu-international-academy',
          },
          {
            id: 'first-english-global-college',
            label: '菲律宾宿务First English Global College',
            route: '/philippines-study/cebu/first-english-global-college',
          },
          {
            id: 'ciec',
            label: '菲律宾宿务CIEC',
            route: '/philippines-study/cebu/ciec',
          },
          {
            id: 'elsa-international-language-school',
            label: '菲律宾宿务ELSA International Language School',
            route: '/philippines-study/cebu/elsa-international-language-school',
          },
          {
            id: 'ethos-language-school',
            label: '菲律宾宿务ETHOS Language School',
            route: '/philippines-study/cebu/ethos-language-school',
          },
          {
            id: 'ims-academy',
            label: '菲律宾宿务IMS Academy',
            route: '/philippines-study/cebu/ims-academy',
          },
          {
            id: 'pj-academy',
            label: '菲律宾宿务PJ Academy',
            route: '/philippines-study/cebu/pj-academy',
          },
          {
            id: 'target-global-english-academy',
            label: '菲律宾宿务TARGET Global English Academy',
            route: '/philippines-study/cebu/target-global-english-academy',
          },
          {
            id: 'cij-academy-premium-campus',
            label: '菲律宾宿务CIJ Academy（Premium Campus）',
            route: '/philippines-study/cebu/cij-academy-premium-campus',
          },
          {
            id: 'curious-world-academy',
            label: '菲律宾宿务Curious World Academy',
            route: '/philippines-study/cebu/curious-world-academy',
          },
          {
            id: 'global-language-cebu',
            label: '菲律宾宿务Global Language Cebu',
            route: '/philippines-study/cebu/global-language-cebu',
          },
          {
            id: 'qqenglish-it-park-campus',
            label: '菲律宾宿务CampusTop IT Park校区（原QQ English）',
            route: '/philippines-study/cebu/qqenglish-it-park-campus',
          },
          {
            id: 'qqenglish-beachfront-campus',
            label: '菲律宾宿务CampusTop Beach Front校区（原QQ English）',
            route: '/philippines-study/cebu/qqenglish-beachfront-campus',
          },
          {
            id: 'stargate-global-education',
            label: '菲律宾宿务STARGATE Global Education',
            route: '/philippines-study/cebu/stargate-global-education',
          },
          {
            id: 'winning-ayala-campus',
            label: '菲律宾宿务Winning Ayala校区',
            route: '/philippines-study/cebu/winning-ayala-campus',
          },
          {
            id: 'winning-ocean-campus',
            label: '菲律宾宿务Winning Ocean校区',
            route: '/philippines-study/cebu/winning-ocean-campus',
          },
          {
            id: 'glant',
            label: '菲律宾宿务GLANT语言学校',
            route: '/philippines-study/cebu/glant',
          },
          {
            id: 'icl',
            label: '菲律宾宿务ICL语言学校',
            route: '/philippines-study/cebu/icl',
          },
          {
            id: '3d-academy',
            label: '菲律宾宿务3D Academy语言学校',
            route: '/philippines-study/cebu/3d-academy',
          },
          {
            id: 'cella-uni-sparta-campus',
            label: '菲律宾宿务CELLA Uni Sparta Campus',
            route: '/philippines-study/cebu/cella-uni-sparta-campus',
          },
          {
            id: 'cg-academy-sparta-campus',
            label: '菲律宾宿务CG斯巴达校区',
            route: '/philippines-study/cebu/cg-academy-sparta-campus',
          },
          {
            id: 'cg-academy-banilad-campus',
            label: '菲律宾宿务CG Academy（Banilad Campus）',
            route: '/philippines-study/cebu/cg-academy-banilad-campus',
          },
          {
            id: 'smeag-capital',
            label: '菲律宾宿务SMEAG Capital语言学校',
            route: '/philippines-study/cebu/smeag-capital',
          },
          {
            id: 'smeag-encanto',
            label: '菲律宾宿务SMEAG Encanto海滨校区',
            route: '/philippines-study/cebu/smeag-encanto',
          },
          {
            id: 'genius-english-academy',
            label: '菲律宾宿务Genius English Academy语言学校',
            route: '/philippines-study/cebu/genius-english-academy',
          },
          {
            id: 'howdy-english-academy',
            label: '菲律宾宿务Howdy English Academy语言学校',
            route: '/philippines-study/cebu/howdy-english-academy',
          },
          {
            id: 'ibreeze',
            label: '菲律宾宿务I.BREEZE语言学校',
            route: '/philippines-study/cebu/ibreeze',
          },
          {
            id: 'iu-english-academy',
            label: '菲律宾宿务IU English Academy',
            route: '/philippines-study/cebu/iu-english-academy',
          },
          {
            id: 'lapulapu',
            label: '菲律宾宿务Lapulapu',
            route: '/philippines-study/cebu/lapulapu',
          },
          {
            id: 'cebu-blue-ocean-academy',
            label: '菲律宾宿务Cebu Blue Ocean Academy',
            route: '/philippines-study/cebu/cebu-blue-ocean-academy',
          },
          {
            id: 'gitc-cebu-campus',
            label: '菲律宾宿务GITC College语言学校（Cebu校区）',
            route: '/philippines-study/cebu/gitc-cebu-campus',
          },
          {
            id: 'cella-premium-campus',
            label: '菲律宾宿务CELLA Premium Campus',
            route: '/philippines-study/cebu/cella-premium-campus',
          },
          {
            id: 'ev-la-mer',
            label: 'EV Academy La Mer 校区',
            route: '/philippines-study/cebu/ev-la-mer',
          },
          {
            id: 'ev-academy',
            label: '菲律宾宿务EV语言学校',
            route: '/philippines-study/cebu/ev-academy',
          },
          {
            id: 'cpi-cebu-pelis-institute',
            label: '菲律宾宿务CPI语言学校',
            route: '/philippines-study/cebu/cpi-cebu-pelis-institute',
          },
          {
            id: 'bcebu',
            label: "菲律宾宿务B'Cebu语言学校",
            route: '/philippines-study/cebu/bcebu',
          },
          {
            id: 'cpils',
            label: '菲律宾宿务CPILS语言学校',
            route: '/philippines-study/cebu/cpils',
          },
          {
            id: 'english-fella-first-campus',
            label: '菲律宾宿务English Fella第一校区（斯巴达）',
            route: '/philippines-study/cebu/english-fella-first-campus',
          },
          {
            id: 'english-fella-second-campus',
            label: '菲律宾宿务English Fella第二校区（半斯巴达）',
            route: '/philippines-study/cebu/english-fella-second-campus',
          },
          {
            id: 'philinter-academy',
            label: '菲律宾宿务Philinter语言学校',
            route: '/philippines-study/cebu/philinter-academy',
          },
        ],
      },
      {
        id: 'baguio-study',
        label: '碧瑶游学',
        route: '/philippines-study/baguio',
        type: '城市页',
        children: [
          {
            id: 'pines-international-academy',
            label: '菲律宾碧瑶PINES语言学校',
            route: '/philippines-study/baguio/pines-international-academy',
          },
          {
            id: 'beci-eop-campus',
            label: '菲律宾碧瑶BECI EOP校区',
            route: '/philippines-study/baguio/beci-eop-campus',
          },
          {
            id: 'beci-sparta-campus',
            label: '菲律宾碧瑶BECI斯巴达校区',
            route: '/philippines-study/baguio/beci-sparta-campus',
          },
          {
            id: 'api-beci-city-campus',
            label: '菲律宾碧瑶API BECI（City Campus）',
            route: '/philippines-study/baguio/api-beci-city-campus',
          },
          {
            id: 'baguio-jic-challenger',
            label: 'JIC挑战校区（Challenger）',
            route: '/philippines-study/baguio/baguio-jic-challenger',
          },
          {
            id: 'baguio-jic-premium',
            label: 'JIC高级校区（Premium）',
            route: '/philippines-study/baguio/baguio-jic-premium',
          },
          {
            id: 'monol',
            label: 'MONOL主校区',
            route: '/philippines-study/baguio/monol',
          },
          {
            id: 'monol-sparta-campus',
            label: 'MONOL斯巴达校区',
            route: '/philippines-study/baguio/monol-sparta-campus',
          },
          {
            id: 'wales-academy',
            label: '菲律宾碧瑶WALES语言学校',
            route: '/philippines-study/baguio/wales-academy',
          },
          {
            id: 'anj-e-edu-english-academy',
            label: '菲律宾碧瑶A&J e-Edu语言学校',
            route: '/philippines-study/baguio/anj-e-edu-english-academy',
          },
          {
            id: 'help-english-longlong-campus',
            label: 'HELP English（Longlong Campus）',
            route: '/philippines-study/baguio/help-english-longlong-campus',
          },
        ],
      },
      {
        id: 'clark-study',
        label: '克拉克游学',
        route: '/philippines-study/clark',
        type: '城市页',
        children: [
          {
            id: 'cip-english-kepos',
            label: '菲律宾克拉克 CIP语言学校',
            route: '/philippines-study/clark/cip-english-kepos',
          },
          {
            id: 'eg-academy',
            label: '菲律宾克拉克EG语言学校',
            route: '/philippines-study/clark/eg-academy',
          },
          {
            id: 'clark-we-academy',
            label: '菲律宾克拉克WE Academy语言学校',
            route: '/philippines-study/clark/clark-we-academy',
          },
          {
            id: 'talk-academy-clark',
            label: '菲律宾克拉克TALK Academy语言学校',
            route: '/philippines-study/clark/talk-academy',
          },
          {
            id: 'help-english-clark',
            label: '菲律宾克拉克HELP English语言学校',
            route: '/philippines-study/clark/help-english-clark',
          },
          {
            id: 'aelc-native-focused-clark-schools',
            label: '菲律宾克拉克AELC语言学校',
            route: '/philippines-study/clark/aelc-native-focused-clark-schools',
          },
          {
            id: 'hana-academy',
            label: '菲律宾克拉克HANA Academy',
            route: '/philippines-study/clark/hana-academy',
          },
          {
            id: 'bela-e4u-academy',
            label: '菲律宾克拉克BELA语言学校',
            route: '/philippines-study/clark/bela-e4u-academy',
          },
          {
            id: 'wales-new-clark-academy',
            label: '菲律宾克拉克WALES新克拉克校区',
            route: '/philippines-study/clark/wales-new-clark-academy',
          },
        ],
      },
      {
        id: 'manila-study',
        label: '马尼拉游学',
        route: '/philippines-study/manila',
        type: '城市页',
        children: [
          {
            id: 'enderun-extension',
            label: '菲律宾马尼拉Enderun语言学校',
            route: '/philippines-study/manila/enderun-extension',
          },
          {
            id: 'american-english-skills-development-center',
            label: '菲律宾马尼拉American-English-Skill语言学校',
            route:
              '/philippines-study/manila/american-english-skills-development-center',
          },
          {
            id: 'berlitz-philippines',
            label: '菲律宾马尼拉Berlitz语言学校',
            route: '/philippines-study/manila/berlitz-philippines',
          },
          {
            id: 'manila-business-college',
            label: '菲律宾马尼拉Business College学校',
            route: '/philippines-study/manila/manila-business-college',
          },
          {
            id: 'pj-academy-alabang',
            label: '菲律宾马尼拉PJ Academy Alabang校区',
            route: '/philippines-study/manila/pj-academy-alabang',
            keywords: ['PJ Academy', 'Alabang', '亲子营', '青少年营'],
          },
        ],
      },
      {
        id: 'iloilo-study',
        label: '伊洛伊洛游学',
        route: '/philippines-study/iloilo',
        type: '城市页',
        children: [
          {
            id: 'we-academy-iloilo',
            label: '菲律宾伊洛伊洛WE Academy',
            route: '/philippines-study/iloilo/we-academy',
          },
          {
            id: 'polyglot-international-academy',
            label: '菲律宾伊洛伊洛PIA语言学校',
            route: '/philippines-study/iloilo/polyglot-international-academy',
          },
          {
            id: 'gitc-college-international-language-center',
            label: '菲律宾伊洛伊洛GITC College语言学校',
            route:
              '/philippines-study/iloilo/gitc-college-international-language-center',
          },
          {
            id: 'mk-language-training-center',
            label: '菲律宾伊洛伊洛MK Language Training Center',
            route: '/philippines-study/iloilo/mk-language-training-center',
          },
        ],
      },
      {
        id: 'boracay-study',
        label: '长滩岛游学',
        route: '/philippines-study/boracay',
        type: '城市页',
        children: [
          {
            id: 'boracay-coco-english-academy',
            label: '菲律宾长滩岛Boracay Coco English Academy',
            route: '/philippines-study/boracay/boracay-coco-english-academy',
          },
          {
            id: 'paradise-english-boracay-language-institute',
            label: '菲律宾长滩岛Paradise English Boracay Language Institute',
            route:
              '/philippines-study/boracay/paradise-english-boracay-language-institute',
          },
        ],
      },
      {
        id: 'bacolod-study',
        label: '巴科洛德游学',
        route: '/philippines-study/bacolod',
        type: '城市页',
        children: [
          {
            id: 'e-room-language-center',
            label: '菲律宾巴科洛德E-Room Language Center',
            route: '/philippines-study/bacolod/e-room-language-center',
          },
        ],
      },
      {
        id: 'ielts-schools',
        label: '雅思备考学校推荐',
        route: '/philippines-study/recommendations/ielts-schools',
        type: '需求页',
      },
      {
        id: 'budget-schools',
        label: '性价比学校推荐',
        route: '/philippines-study/recommendations/budget-schools',
        type: '需求页',
      },
      {
        id: 'family-schools',
        label: '亲子学校推荐',
        route: '/philippines-study/recommendations/family-schools',
        type: '需求页',
      },
      {
        id: 'junior-camp',
        label: '青少年夏令营',
        route: '/philippines-study/recommendations/junior-camp',
        type: '项目页',
      },
      {
        id: 'sparta-schools',
        label: '斯巴达学校推荐',
        route: '/philippines-study/recommendations/sparta-schools',
        type: '需求页',
      },
      {
        id: 'philippines-offers',
        label: '菲律宾游学最新优惠',
        route: '/philippines-study/offers',
        type: '活动页',
      },
      {
        id: 'philippines-service-process',
        label: '菲律宾游学服务流程',
        route: '/philippines-study/service-process',
        type: '服务流程页',
      },
      {
        id: 'philippines-faq',
        label: '菲律宾游学常见问题',
        route: '/philippines-study/faq',
        type: 'FAQ页',
      },
    ],
  },
  {
    id: 'overseas-study-tour',
    label: '海外游学',
    route: '/overseas-study-tour/offers',
    note: '英国、爱尔兰、新加坡等国家的语言学校与游学项目',
    children: [
      {
        id: 'exclusive-offers',
        label: '思达启航独家最新优惠',
        route: '/overseas-study-tour/offers',
        type: '活动页',
      },
      {
        id: 'ireland-tour',
        label: '爱尔兰游学',
        route: '/overseas-study-tour/ireland',
        type: '国家页',
        children: [
          {
            id: 'ireland-tour-overview',
            label: '爱尔兰游学总览',
            route: '/overseas-study-tour/ireland',
          },
          {
            id: 'babel-academy-of-english',
            label: 'Babel Academy of English（都柏林）',
            route: '/overseas-study-tour/ireland/babel-academy-of-english',
          },
          {
            id: 'atc-language-schools',
            label: 'ATC Language Schools（布雷／都柏林）',
            route: '/overseas-study-tour/ireland/atc-language-schools',
          },
          {
            id: 'emerald-cultural-institute',
            label: 'Emerald Cultural Institute（都柏林）',
            route: '/overseas-study-tour/ireland/emerald-cultural-institute',
          },
        ],
      },
      {
        id: 'uk-tour',
        label: '英国游学',
        route: '/overseas-study-tour/uk',
        children: [
          {
            id: 'uk-tour-overview',
            label: '英国游学总览',
            route: '/overseas-study-tour/uk',
          },
          {
            id: 'burlington-school',
            label: 'Burlington School（伦敦）',
            route: '/overseas-study-tour/uk/burlington-school',
          },
          {
            id: 'st-giles',
            label: 'St Giles（5个校区）',
            route: '/overseas-study-tour/uk/st-giles',
          },
          {
            id: 'st-giles-london-central',
            label: 'St Giles 伦敦中心校区',
            route: '/overseas-study-tour/uk/st-giles/london-central',
          },
          {
            id: 'st-giles-london-highgate',
            label: 'St Giles 伦敦海格特校区',
            route: '/overseas-study-tour/uk/st-giles/london-highgate',
          },
          {
            id: 'st-giles-brighton',
            label: 'St Giles 布莱顿校区',
            route: '/overseas-study-tour/uk/st-giles/brighton',
          },
          {
            id: 'st-giles-cambridge',
            label: 'St Giles 剑桥校区',
            route: '/overseas-study-tour/uk/st-giles/cambridge',
          },
          {
            id: 'st-giles-eastbourne',
            label: 'St Giles 伊斯特本校区',
            route: '/overseas-study-tour/uk/st-giles/eastbourne',
          },
        ],
      },
      {
        id: 'singapore-tour',
        label: '新加坡游学',
        route: '/overseas-study-tour/singapore',
        children: [
          {
            id: 'singapore-tour-overview',
            label: '新加坡游学总览',
            route: '/overseas-study-tour/singapore',
          },
          {
            id: 'canadian-education-college',
            label: '加拿大教育学院（新加坡）',
            route: '/overseas-study-tour/singapore/canadian-education-college',
            keywords: ['Canadian Education College', 'CEC'],
          },
        ],
      },
      {
        id: 'malaysia-tour',
        label: '马来西亚游学',
        route: '/overseas-study-tour/malaysia',
        children: [
          {
            id: 'malaysia-tour-overview',
            label: '马来西亚游学总览',
            route: '/overseas-study-tour/malaysia',
          },
          {
            id: 'gec-global-english-centre',
            label: 'GEC英语学校（亚庇）',
            route: '/overseas-study-tour/malaysia/gec-global-english-centre',
            keywords: ['Global English Centre', 'GEC'],
          },
        ],
      },
      {
        id: 'more-tour-countries',
        label: '更多国家',
        children: [
          {
            id: 'canada-tour',
            label: '加拿大游学',
            route: '/overseas-study-tour/canada',
          },
          {
            id: 'australia-tour',
            label: '澳大利亚游学',
            route: '/overseas-study-tour/australia',
          },
          {
            id: 'usa-tour',
            label: '美国游学',
            route: '/overseas-study-tour/usa',
          },
          {
            id: 'france-tour',
            label: '法国游学',
            route: '/overseas-study-tour/france',
          },
          {
            id: 'germany-tour',
            label: '德国游学',
            route: '/overseas-study-tour/germany',
          },
          {
            id: 'vietnam-tour',
            label: '越南游学',
            route: '/overseas-study-tour/vietnam',
          },
        ],
      },
    ],
  },
  {
    id: 'online-english',
    label: '线上英语',
    route: '/online-english/courses',
    note: '免费英语测评、体验课与在线课程',
    children: [
      {
        id: 'online-english-free',
        label: '免费体验',
        children: [
          {
            id: 'english-test',
            label: '免费英语水平测试',
            route: '/online-english/free-english-test',
          },
          {
            id: 'trial-booking',
            label: '体验课预约',
            route: '/online-english/trial-booking',
          },
          {
            id: 'online-english-faq',
            label: '线上英语常见问题',
            route: '/online-english/faq',
          },
        ],
      },
      {
        id: 'online-english-courses',
        label: '线上英语课程',
        route: '/online-english/courses',
        children: [
          {
            id: 'filipino-teacher-1v1',
            label: '菲律宾外教一对一',
            route: '/online-english/filipino-teacher-1v1',
          },
          {
            id: 'ielts-speaking-writing',
            label: '雅思口语/写作辅导',
            route: '/online-english/ielts-speaking-writing',
          },
          {
            id: 'junior-online-english',
            label: '青少年英语课程',
            route: '/online-english/junior-courses',
          },
          {
            id: 'adult-speaking',
            label: '成人口语课程',
            route: '/online-english/adult-speaking',
          },
        ],
      },
    ],
  },
  {
    id: 'study-tour-guide',
    label: '游学指南',
    route: '/study-tour-guide/cost',
    note: '游学费用、选校、签证住宿、行前准备和实用工具',
    children: [
      {
        id: 'tour-planning',
        label: '费用与选校',
        children: [
          {
            id: 'tour-cost-guide',
            label: '游学费用指南',
            route: '/study-tour-guide/cost',
          },
          {
            id: 'choose-language-school',
            label: '如何选择语言学校',
            route: '/study-tour-guide/choose-language-school',
          },
          {
            id: 'philippines-guide',
            label: '菲律宾游学指南',
            route: '/study-tour-guide/philippines',
          },
          {
            id: 'online-english-guide',
            label: '线上英语怎么选',
            route: '/study-tour-guide/online-english',
          },
          {
            id: 'tour-faq',
            label: '游学常见问题',
            route: '/study-tour-guide/faq',
          },
        ],
      },
      {
        id: 'tour-by-audience',
        label: '按人群和目标',
        children: [
          {
            id: 'family-tour-guide',
            label: '亲子游学指南',
            route: '/study-tour-guide/family',
          },
          {
            id: 'holiday-tour-guide',
            label: '寒暑假游学指南',
            route: '/study-tour-guide/holiday',
          },
          {
            id: 'ielts-tour-guide',
            label: '雅思备考游学指南',
            route: '/study-tour-guide/ielts',
          },
          {
            id: 'gap-year-guide',
            label: 'Gap Year 游学指南',
            route: '/study-tour-guide/gap-year',
          },
        ],
      },
      {
        id: 'tour-before-departure',
        label: '签证、住宿与行前',
        children: [
          {
            id: 'tour-visa-guide',
            label: '游学签证指南',
            route: '/study-tour-guide/visa',
          },
          {
            id: 'tour-accommodation-guide',
            label: '游学住宿指南',
            route: '/study-tour-guide/accommodation',
          },
          {
            id: 'tour-pre-departure',
            label: '游学行前准备清单',
            route: '/study-tour-guide/pre-departure',
          },
          {
            id: 'baguio-airport-pickup',
            label: '碧瑶接机指南',
            route: '/philippines-study/baguio/airport-pickup',
          },
        ],
      },
      {
        id: 'tour-tools',
        label: '实用工具',
        children: [
          {
            id: 'study60-english-plan',
            label: '游学前60天英语学习',
            route: '/study60/',
            external: true,
          },
          {
            id: 'phone-top-up',
            label: '海外手机话费充值',
            route: '/study-tour-guide/phone-top-up',
            keywords: ['充值', '话费'],
          },
        ],
      },
    ],
  },
  {
    id: 'about-sida',
    label: '关于我们',
    route: '/about-sida/about',
    note: '思达启航的服务、顾问团队和学员反馈',
    children: [
      {
        id: 'about-company',
        label: '关于思达启航',
        children: [
          {
            id: 'about',
            label: '公司介绍',
            route: '/about-sida/about',
          },
          {
            id: 'services',
            label: '服务项目',
            route: '/about-sida/services',
          },
          {
            id: 'advantages',
            label: '服务优势',
            route: '/about-sida/advantages',
          },
          {
            id: 'pricing',
            label: '收费说明',
            route: '/about-sida/pricing',
          },
        ],
      },
      {
        id: 'about-contact',
        label: '顾问与联系',
        children: [
          {
            id: 'consultants',
            label: '顾问团队',
            route: '/about-sida/consultants',
          },
          {
            id: 'contact',
            label: '联系我们',
            route: '/about-sida/contact',
          },
        ],
      },
      {
        id: 'student-feedback',
        label: '学员反馈',
        children: [
          {
            id: 'youxue-feedback',
            label: '游学反馈',
            route: '/student-feedback/study-tour',
          },
          {
            id: 'liuxue-feedback',
            label: '留学反馈',
            route: '/student-feedback/study-abroad',
          },
        ],
      },
    ],
  },
];

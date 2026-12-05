/**
 * Content of /philippines-study/why-philippines, the Philippines hub page that the navbar's
 * top-level 菲律宾游学 item opens. The school directory is built from the navbar config, so a
 * school added to the menu appears here without editing this page. Pure module: no Angular,
 * DOM or storage. Page record: docs/agents/pages/why-philippines.md.
 */

export interface NavLike {
  id: string;
  label: string;
  /** Menu groups have no page of their own (since the 2026-12-01 menu regroup). */
  route?: string;
  type?: string;
  children?: NavLike[];
}

export interface CityProfile {
  /** Id of the city's group under 菲律宾游学 in navigation.config.ts. */
  navId: string;
  key: string;
  name: string;
  en: string;
  tag: string;
  text: string;
  fits: string[];
  /** The city guide page; Bohol has none, its menu item opens the school page. */
  guide?: string;
}

export interface SchoolLink {
  name: string;
  route: string;
  /** Card photo, a thumbnail of the school's own campus photo; absent means the placeholder. */
  photo?: string;
  /** Lower-case text the school search matches against. */
  search: string;
}

export interface CityDirectory extends CityProfile {
  /** Every school of the city, in SCHOOL_ORDER: popular schools first, budget and small schools last. */
  schools: SchoolLink[];
  /**
   * Cards shown before 展开全部: every school when the city has at most CARD_SLOTS, otherwise
   * CARD_SLOTS - 1, and the last slot is the 展开全部 tile, so the grid stays two full rows.
   */
  cardCount: number;
  /** Schools that 展开全部 reveals; 0 when every school is already shown. */
  restCount: number;
}

export interface LinkCard {
  icon: string;
  title: string;
  text: string;
  route: string;
}

export interface ReasonCard {
  icon: string;
  title: string;
  text: string;
}

export interface WallSchool extends SchoolLink {
  /** City name shown on the tile with the school name. */
  cityName: string;
}

export const WHY_PH_HERO = {
  kicker: '菲律宾英语游学',
  title: '菲律宾游学',
  titleLine: '一对一，多开口',
  /** Company guarantees from the shared why-Sida content (components/sida-why-content.ts). */
  trust: ['0 中介服务费', '国内正式公司合同', '学费、住宿和到校学杂费分开列清'],
};

/** Hero paragraph; the counts come from the school directory. */
export function heroLead(cityCount: number, schoolCount: number): string {
  return `离家近、没有时差，一对一课程多，费用出发前就能算清。思达启航帮你从 ${cityCount} 座城市、${schoolCount} 所学校和校区里，按目标、预算和出发时间选出合适的学校。`;
}

/**
 * Hero photo wall: several schools from several cities, so no single school stands for the
 * Philippines (user decision 2026-12-02). Each city gives its first photo schools in menu order;
 * the tiles alternate cities. Eight school tiles plus the 全部学校 tile make a 3x3 grid.
 */
export const HERO_WALL_PLAN: ReadonlyArray<readonly [cityKey: string, count: number]> = [
  ['cebu', 3],
  ['baguio', 2],
  ['clark', 2],
  ['iloilo', 1],
];

/** Card photos that are collages or carry a logo badge: fine on a card, too busy on the hero wall. */
const HERO_WALL_SKIP = new Set(['/philippines-study/clark/eg-academy']);

export function heroWall(cities: CityDirectory[]): WallSchool[] {
  const queues = HERO_WALL_PLAN.map(([key, count]) => {
    const city = cities.find((item) => item.key === key);
    return (city?.schools ?? [])
      .filter((school) => school.photo && !HERO_WALL_SKIP.has(school.route))
      .slice(0, count)
      .map((school) => ({ ...school, cityName: city?.name ?? '' }));
  });
  const wall: WallSchool[] = [];
  for (let round = 0; queues.some((queue) => queue.length > round); round++) {
    queues.forEach((queue) => queue[round] && wall.push(queue[round]));
  }
  return wall;
}

/**
 * Schools with a card photo, keyed by route without /philippines-study/. Each value is the
 * school's own campus photo (the one its page or its SEO entry uses); the card shows a 560px
 * thumbnail of it at /assets/why-philippines/schools/<city>-<slug>.jpg. Only add a photo that
 * shows exactly that school: no logos-only images, stock photos, AI images or another campus.
 */
export const WHY_PH_SCHOOL_PHOTO_SOURCES: Record<string, string> = {
  'cebu/cia-cebu-international-academy': '/assets/cia/campus-building.webp',
  'cebu/ciec': '/assets/ciec/campus-entrance.webp',
  'cebu/elsa-international-language-school': '/assets/elsa/campus/aerial-01.webp',
  'cebu/ims-academy': '/assets/ims/campus/building.webp',
  'cebu/pj-academy': '/assets/pj-academy/campus/building.jpg',
  'cebu/target-global-english-academy': '/assets/target/campus/courtyard-01.webp',
  'cebu/cij-academy-premium-campus': '/assets/philippines/cij-premium-campus-cover.webp',
  'cebu/global-language-cebu': '/assets/glc/campus-main.webp',
  'cebu/qqenglish-it-park-campus': '/assets/campustop/itp/front-office.webp',
  'cebu/qqenglish-beachfront-campus': '/assets/campustop/bfc/campus-tower.webp',
  'cebu/icl': '/assets/icl/campus/campus-building.webp',
  'cebu/cella-uni-sparta-campus': '/assets/cella-uni/campus-exterior.webp',
  'cebu/cg-academy-sparta-campus': '/assets/philippines/cg-sparta-campus-hero.webp',
  'cebu/cg-academy-banilad-campus': '/assets/philippines/cg-banilad-campus-hero.webp',
  'cebu/smeag-capital': '/assets/philippines/smeag-capital-building.webp',
  'cebu/smeag-encanto': '/assets/philippines/smeag-encanto-campus-official.webp',
  'cebu/genius-english-academy': '/assets/genius/campus/new-lobby-01.webp',
  'cebu/ibreeze': '/assets/ibreeze/campus/prime-campus.webp',
  'cebu/iu-english-academy': '/assets/iu/campus/campus-building.webp',
  'cebu/cebu-blue-ocean-academy': '/assets/cebu-blue-ocean/suites/pool.webp',
  'cebu/cella-premium-campus': '/assets/cella-premium/pool.webp',
  'cebu/ev-la-mer': '/assets/la-mer/campus-sunset.webp',
  'cebu/ev-academy': '/assets/ev/campus-exterior.webp',
  'cebu/cpi-cebu-pelis-institute': '/assets/cpi/campus-exterior.webp',
  'cebu/bcebu': '/assets/bcebu/campus-building.webp',
  'cebu/cpils': '/assets/cpils/campus-main.webp',
  'cebu/english-fella-first-campus': '/assets/fella-1/campus/aerial.webp',
  'cebu/english-fella-second-campus': '/assets/fella-2/campus/aerial.webp',
  'cebu/philinter-academy': '/assets/philinter/campus-main.webp',
  'cebu/gitc-cebu-campus': '/assets/gitc-cebu/campus-main.webp',
  'baguio/pines-international-academy': '/assets/pines/campus/exterior.webp',
  'baguio/beci-eop-campus': '/assets/philippines/beci-eop-campus.webp',
  'baguio/beci-sparta-campus': '/assets/beci-sparta/campus-aerial.webp',
  'baguio/api-beci-city-campus': '/assets/beci-city/building-1.webp',
  'baguio/baguio-jic-challenger': '/assets/philippines/jic-main-campus-overview.webp',
  'baguio/baguio-jic-premium': '/assets/philippines/jic-premium-campus-overview.jpg',
  'baguio/monol': '/assets/philippines/monol-main/campus/building-aerial.webp',
  'baguio/monol-sparta-campus': '/assets/philippines/monol-sparta/campus-building.webp',
  'baguio/wales-academy': '/assets/wales-baguio/building.jpg',
  'baguio/anj-e-edu-english-academy': '/assets/anj/campus/main-building.webp',
  'clark/cip-english-kepos': '/assets/cip/campus/campus-01.webp',
  'clark/eg-academy': '/assets/philippines/eg-facility-001.webp',
  'clark/clark-we-academy': '/assets/we/campus/building-1.webp',
  'clark/help-english-clark': '/assets/help-clark/campus/main-building.webp',
  'clark/aelc-native-focused-clark-schools': '/assets/philippines/aelc-main.webp',
  'clark/hana-academy': '/assets/hana/campus/pool-fountain.webp',
  'clark/bela-e4u-academy': '/assets/bela/campus/pool-view.jpg',
  'clark/wales-new-clark-academy': '/assets/wales-new-clark/building.jpg',
  'manila/manila-business-college': '/assets/philippines/mbc-about.webp',
  'manila/pj-academy-alabang': '/assets/pj-academy-alabang/homestay/exterior.jpg',
  'iloilo/gitc-college-international-language-center': '/assets/gitc-iloilo/campus-main.webp',
  'iloilo/mk-language-training-center': '/assets/mk/campus/main-building.webp',
  'bohol/english-mint-international-academy': '/assets/english-mint/campus-building.webp',
};

export function schoolThumbnail(route: string): string | undefined {
  const key = route.replace(/^\/philippines-study\//, '');
  return WHY_PH_SCHOOL_PHOTO_SOURCES[key] ? `/assets/why-philippines/schools/${key.replace('/', '-')}.jpg` : undefined;
}

/** City order on the page; schools come from the navbar group named by navId. */
export const WHY_PH_CITIES: CityProfile[] = [
  {
    navId: 'cebu-study',
    key: 'cebu',
    name: '宿务',
    en: 'Cebu',
    tag: '海岛城市 · 学校选择多',
    text: '语言学校比较集中，市区生活便利，周末可以出海或去周边海岛。适合第一次游学、想兼顾学习和海岛生活的学生和家庭。',
    fits: ['第一次游学', '亲子 / 青少年', '雅思备考', '周末海岛'],
    guide: '/philippines-study/cebu',
  },
  {
    navId: 'baguio-study',
    key: 'baguio',
    name: '碧瑶',
    en: 'Baguio',
    tag: '山城 · 学习氛围浓',
    text: '地处山区，气候较凉爽，娱乐相对少，斯巴达式管理的学校较多。适合雅思、多益冲刺和需要较强学习管理的学生。',
    fits: ['雅思 / 多益冲刺', '斯巴达管理', '凉爽气候'],
    guide: '/philippines-study/baguio',
  },
  {
    navId: 'clark-study',
    key: 'clark',
    name: '克拉克',
    en: 'Clark',
    tag: '环境舒适 · 外教课程',
    text: '城市规划整齐，环境较安静，部分学校提供外教课程和亲子项目。适合重视外教、亲子同行或喜欢安静环境的学生。',
    fits: ['外教课程', '亲子同行', '安静环境'],
    guide: '/philippines-study/clark',
  },
  {
    navId: 'manila-study',
    key: 'manila',
    name: '马尼拉',
    en: 'Manila',
    tag: '首都 · 商务与城市生活',
    text: '菲律宾首都，城市资源丰富。适合关注商务英语、职场英语和大城市生活体验的学生。',
    fits: ['商务 / 职场英语', '城市生活'],
    guide: '/philippines-study/manila',
  },
  {
    navId: 'iloilo-study',
    key: 'iloilo',
    name: '伊洛伊洛',
    en: 'Iloilo',
    tag: '节奏慢 · 预算友好',
    text: '生活节奏较慢，生活成本相对较低。适合预算有限、想避开热门城市、专心学英语的学生。',
    fits: ['预算有限', '专心学习', '雅思备考'],
    guide: '/philippines-study/iloilo',
  },
  {
    navId: 'bacolod-study',
    key: 'bacolod',
    name: '巴科洛德',
    en: 'Bacolod',
    tag: '安静城市 · 长期学习',
    text: '城市安静，生活成本相对较低。适合想长期稳定提升英语、喜欢安静环境的学生。',
    fits: ['长期学习', '安静环境'],
    guide: '/philippines-study/bacolod',
  },
  {
    navId: 'boracay-study',
    key: 'boracay',
    name: '长滩岛',
    en: 'Boracay',
    tag: '海岛 · 学习加度假',
    text: '以海滩闻名的度假岛。适合想把英语学习和海岛生活结合起来的学生和家庭。',
    fits: ['海岛生活', '短期体验'],
    guide: '/philippines-study/boracay',
  },
  {
    navId: 'bohol-study',
    key: 'bohol',
    name: '薄荷岛',
    en: 'Bohol',
    tag: '海岛 · 家庭项目',
    text: '自然环境安静。English MINT 有成人、青少年和家庭项目，适合亲子同行和想在海岛安心学习的学生。',
    fits: ['亲子 / 家庭', '海岛生活'],
  },
];

/** 按学习目标选学校: who the visitor is (title) and the kind of school the card opens (tag). */
/**
 * 按需求选学校: eight school types, two full rows of four. User request 2026-12-02 added 半斯巴达,
 * 环境设施好 and 海景 (new recommendation pages) and named 性价比 plainly.
 */
export const WHY_PH_GOALS: LinkCard[] = [
  {
    icon: 'school',
    title: '雅思学校',
    text: '准备考雅思，看课程和模考安排',
    route: '/philippines-study/recommendations/ielts-schools',
  },
  {
    icon: 'timer',
    title: '斯巴达学校',
    text: '需要有人督促，课时多、管理严',
    route: '/philippines-study/recommendations/sparta-schools',
  },
  {
    icon: 'rule',
    title: '半斯巴达学校',
    text: '有管理也有自由，第一次去更易适应',
    route: '/philippines-study/recommendations/semi-sparta-schools',
  },
  {
    icon: 'savings',
    title: '性价比高的学校',
    text: '预算有限，课时扎实、费用友好',
    route: '/philippines-study/recommendations/budget-schools',
  },
  {
    icon: 'apartment',
    title: '环境设施好的学校',
    text: '新校区和度假村式校园',
    route: '/philippines-study/recommendations/facility-schools',
  },
  {
    icon: 'beach_access',
    title: '海景学校',
    text: '校区在海边，学习和海岛生活兼顾',
    route: '/philippines-study/recommendations/beach-schools',
  },
  {
    icon: 'family_restroom',
    title: '亲子游学',
    text: '家长陪读，孩子上课',
    route: '/philippines-study/recommendations/family-schools',
  },
  {
    icon: 'groups',
    title: '青少年夏令营',
    text: '寒暑假青少年营和团组',
    route: '/philippines-study/recommendations/junior-camp',
  },
];

/** Text links under the goal cards. */
export const WHY_PH_GOAL_LINKS: LinkCard[] = [
  { icon: 'menu_book', title: '按课程找学校', text: '', route: '/philippines-study/schools/by-course' },
  { icon: 'tune', title: '按管理模式找学校', text: '', route: '/philippines-study/schools/by-style' },
  { icon: 'local_fire_department', title: '热门学校合集', text: '', route: '/philippines-study/schools/popular' },
];

export const WHY_PH_WHY_INTRO =
  '英语是菲律宾的官方语言之一，语言学校大多是住宿制，上课、住宿和三餐都在一个校园里，适合在短时间里集中练英语。';

/** 为什么选择菲律宾游学: four reasons, one row on a computer. */
export const WHY_PH_REASONS: ReasonCard[] = [
  {
    icon: 'record_voice_over',
    title: '一对一课程多',
    text: '一对一加小班课组合上课，老师可以围绕口语、听力、雅思或商务英语的弱项来练。',
  },
  {
    icon: 'payments',
    title: '费用算得清',
    text: '课程、住宿和三餐多为一起报价，到校学杂费另外列出，出发前就能算好预算。',
  },
  {
    icon: 'schedule_send',
    title: '离家近，没有时差',
    text: '和北京时间相同，从国内飞马尼拉、宿务等城市航程较短，家长联系和往返都方便。',
  },
  {
    icon: 'apartment',
    title: '住宿制，管理可选',
    text: '学习和生活多在校内；斯巴达、半斯巴达和自律型三种管理方式，按自律程度来选。',
  },
];

/** Text links at the end of the consultation section. */
export const WHY_PH_TOOLS: LinkCard[] = [
  { icon: 'calculate', title: '游学费用说明', text: '', route: '/philippines-study/cost' },
  { icon: 'compare_arrows', title: '学校价格对比', text: '', route: '/price-compare' },
  { icon: 'sell', title: '最新优惠', text: '', route: '/philippines-study/offers' },
  { icon: 'checklist', title: '服务流程', text: '', route: '/philippines-study/service-process' },
  { icon: 'help', title: '常见问题', text: '', route: '/philippines-study/faq' },
];

/**
 * Card slots per city before 展开全部: two full rows of four on desktop and tablet, four rows of two
 * on phones. User decision 2026-12-02: no lists of plain school names; every school is a card.
 */
export const CARD_SLOTS = 8;

const CITY_PREFIX = /^菲律宾(宿务|碧瑶|克拉克|马尼拉|伊洛伊洛|长滩岛|巴科洛德|薄荷岛)/;

/** Short names where stripping the menu label's city prefix is not enough. */
const SCHOOL_NAME_OVERRIDES: Record<string, string> = {
  'manila-business-college': 'Manila Business College',
};

/** "菲律宾宿务CIA 语言学校" -> "CIA"; the menu label keeps its city and "语言学校" wording. */
export function shortSchoolName(item: Pick<NavLike, 'id' | 'label'>): string {
  const override = SCHOOL_NAME_OVERRIDES[item.id];
  if (override) {
    return override;
  }
  const name = item.label.replace(CITY_PREFIX, '').replace(/(语言)?学校$/, '').trim();
  return name || item.label;
}

/**
 * School order per city (user request 2026-12-02): well-known, popular schools first, budget and small
 * schools last. Entries are the last part of the school's route. Schools in neither list sit between
 * them, photo schools first, in menu order, so a newly added school never lands at the top or bottom
 * by accident. The first seven Cebu, Baguio and Clark entries are the cards shown before 展开全部, and
 * the hero wall takes its tiles from the top of these lists.
 */
export const SCHOOL_ORDER: Record<string, { first: string[]; last?: string[] }> = {
  cebu: {
    first: [
      'cia-cebu-international-academy',
      'ev-academy',
      'smeag-capital',
      'cpi-cebu-pelis-institute',
      'cpils',
      'ibreeze',
      'english-fella-first-campus',
      'philinter-academy',
      'cg-academy-banilad-campus',
      'english-fella-second-campus',
      'qqenglish-it-park-campus',
      'cella-uni-sparta-campus',
      'ims-academy',
      'smeag-encanto',
      'ev-la-mer',
      'bcebu',
      'cebu-blue-ocean-academy',
      'qqenglish-beachfront-campus',
      'cella-premium-campus',
      'cg-academy-sparta-campus',
      'elsa-international-language-school',
    ],
    last: [
      'curious-world-academy',
      'target-global-english-academy',
      'stargate-global-education',
      'winning-english-academy',
      'glant',
      '3d-academy',
      'howdy-english-academy',
      'lapulapu',
    ],
  },
  baguio: {
    first: [
      'pines-international-academy',
      'monol',
      'baguio-jic-challenger',
      'beci-eop-campus',
      'beci-sparta-campus',
      'baguio-jic-premium',
      'monol-sparta-campus',
      'wales-academy',
      'help-english-longlong-campus',
    ],
    last: ['anj-e-edu-english-academy'],
  },
  clark: {
    first: [
      'cip-english-kepos',
      'clark-we-academy',
      'help-english-clark',
      'hana-academy',
      'eg-academy',
      'bela-e4u-academy',
      'wales-new-clark-academy',
    ],
  },
  iloilo: {
    first: ['gitc-college-international-language-center', 'mk-language-training-center', 'we-academy'],
  },
};

function schoolSlug(route: string): string {
  return route.slice(route.lastIndexOf('/') + 1);
}

/** Sorts a city's schools by SCHOOL_ORDER; see there. */
export function orderCitySchools(cityKey: string, schools: SchoolLink[]): SchoolLink[] {
  const order = SCHOOL_ORDER[cityKey] ?? { first: [] };
  const rank = (school: SchoolLink, menuIndex: number): number => {
    const slug = schoolSlug(school.route);
    const first = order.first.indexOf(slug);
    if (first >= 0) {
      return first;
    }
    const last = order.last?.indexOf(slug) ?? -1;
    if (last >= 0) {
      return 3000 + last;
    }
    return 1000 + (school.photo ? 0 : 1000) + menuIndex;
  };
  return schools
    .map((school, index) => ({ school, rank: rank(school, index) }))
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => entry.school);
}

function isSchoolPage(item: NavLike): item is NavLike & { route: string } {
  return !!item.route && item.route.startsWith('/philippines-study/') && !item.route.endsWith('/quote');
}

/** Each city on the page with the schools listed under it in the navbar, in SCHOOL_ORDER. */
export function buildCityDirectory(philippinesNav: NavLike | undefined): CityDirectory[] {
  const groups = new Map((philippinesNav?.children ?? []).map((group) => [group.id, group]));
  return WHY_PH_CITIES.map((city) => {
    const schools: SchoolLink[] = (groups.get(city.navId)?.children ?? []).filter(isSchoolPage).map((item) => {
      const name = shortSchoolName(item);
      return {
        name,
        route: item.route,
        photo: schoolThumbnail(item.route),
        search: `${name} ${item.label} ${city.name} ${city.en}`.toLowerCase(),
      };
    });
    const ordered = orderCitySchools(city.key, schools);
    const cardCount = ordered.length <= CARD_SLOTS ? ordered.length : CARD_SLOTS - 1;
    return { ...city, schools: ordered, cardCount, restCount: ordered.length - cardCount };
  }).filter((city) => city.schools.length > 0);
}

/** Keeps the schools whose name, menu label or city contains the query; drops empty cities. */
export function filterCityDirectory(cities: CityDirectory[], query: string): CityDirectory[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return cities;
  }
  return cities
    .map((city) => ({ ...city, schools: city.schools.filter((school) => school.search.includes(needle)) }))
    .filter((city) => city.schools.length > 0);
}

// Home page hero text (user decision 2026-11-18: Philippines English study first, because most
// students come for it). Pure data: the home component renders it, and the server-rendered page
// summary (src/services/geo-static-content.ts) reuses the same headline and lead, so search engines
// and AI crawlers that do not run JavaScript read the same first answer as visitors.
export const HOME_HERO = {
  eyebrow: '思达启航 · 菲律宾英语游学与爱尔兰留学',
  headline: '菲律宾英语游学',
  subline: '选校报名',
  highlight: '一站办好',
  lead:
    '思达启航2018年起运营，总部在深圳，帮学生和家长比较宿务、碧瑶、克拉克等地的菲律宾语言学校，' +
    '提前算清学费、住宿和当地费用，并协助报名、签证和出发准备；同时提供爱尔兰本科、硕士留学申请。',
};

/** The headline as one line of plain text, for page summaries. */
export const HOME_HERO_HEADING = `${HOME_HERO.headline}：${HOME_HERO.subline}${HOME_HERO.highlight}`;

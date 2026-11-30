#!/usr/bin/env node
// Writes seo-pages.json next to the built index.html (runs after `ng build` via `npm run build`).
//
// The ASP.NET host (Services/Seo/SpaSeoHtmlRenderer.cs) reads it to put into the initial HTML of each
// route what crawlers that do not run JavaScript need: the route's <title>, description, Open Graph
// and canonical tags, its JSON-LD (and FAQPage data where the page shows FAQs), and a short page
// summary inside <app-root> that Angular replaces once it starts. It also holds the /llms.txt text.
// The data comes from src/services/geo-static-content.ts, which re-exports SEO_PAGES / SECTION_SEO /
// DEFAULT_SEO and buildStructuredData from src/services/seo.service.ts, so there is one source.
//
// Usage: node scripts/export-seo-pages.cjs [outputDir]
const fs = require('fs');
const path = require('path');

const clientDir = path.resolve(__dirname, '..');
const entry = path.join(clientDir, 'src', 'services', 'geo-static-content.ts');
const outputDir = path.resolve(process.argv[2] || path.join(clientDir, 'dist', 'xiaojuanschoolpayment.client', 'browser'));

// The server replaces this with the site's public origin (Authentication:PublicOrigin).
const ORIGIN_TOKEN = '__SITE_ORIGIN__';

if (!fs.existsSync(path.join(outputDir, 'index.html'))) {
  console.error(`export-seo-pages: ${outputDir} has no index.html; run ng build first.`);
  process.exit(1);
}

let esbuild;
try {
  esbuild = require('esbuild'); // ships with @angular/build
} catch {
  console.error('export-seo-pages: esbuild is not installed; run npm ci.');
  process.exit(1);
}

// Angular and rxjs are only used by the SeoService class, which is never instantiated here; any
// decorator or function they provide becomes a no-op.
const { outputFiles } = esbuild.buildSync({
  entryPoints: [entry],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  external: ['@angular/*', 'rxjs', 'rxjs/*'],
  logLevel: 'silent',
});
const noop = () => noop;
const stub = new Proxy({}, { get: () => noop });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', outputFiles[0].text)(
  (id) => (id.startsWith('@angular/') || id.startsWith('rxjs') ? stub : require(id)),
  loaded,
  loaded.exports,
);
const {
  SEO_PAGES, SECTION_SEO, DEFAULT_SEO, DEFAULT_IMAGE, SITE_NAME, seoTitle, breadcrumbTrail, buildStructuredData,
  BRAND_FACTS, GEO_NAV, GEO_PAGES, GEO_FAQS,
} = loaded.exports;

if (!SEO_PAGES || !SECTION_SEO || !DEFAULT_SEO || !DEFAULT_IMAGE || !SITE_NAME || typeof seoTitle !== 'function'
  || typeof breadcrumbTrail !== 'function' || typeof buildStructuredData !== 'function'
  || !BRAND_FACTS || !GEO_NAV || !GEO_PAGES || !GEO_FAQS) {
  console.error('export-seo-pages: geo-static-content.ts / seo.service.ts no longer export the expected SEO data.');
  process.exit(1);
}

const problems = [];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// JSON inside <script>: escape "<" so text such as "</script>" cannot end the element.
function scriptJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/** Visible heading from an SEO title: drop the site-name suffix and turn the first "|" into "：". */
function headingFromTitle(title) {
  return title
    .replace(new RegExp(`\\s*[|｜]\\s*${SITE_NAME}$`), '')
    .replace(/\s*[|｜]\s*/, '：');
}

function linkItem(route) {
  const page = SEO_PAGES[route];
  return `<li><a href="${escapeHtml(route)}">${escapeHtml(headingFromTitle(page.title))}</a>：${escapeHtml(page.description)}</li>`;
}

function renderSection(section) {
  let html = `<h2>${escapeHtml(section.heading)}</h2>`;
  if (section.text) html += `<p>${escapeHtml(section.text)}</p>`;
  for (const item of section.items || []) {
    const title = item.path ? `<a href="${escapeHtml(item.path)}">${escapeHtml(item.title)}</a>` : escapeHtml(item.title);
    html += `<h3>${title}</h3>`;
    if (item.text) html += `<p>${escapeHtml(item.text)}</p>`;
  }
  if (section.list && section.list.length > 0) {
    html += `<ul>${section.list.map((text) => `<li>${escapeHtml(text)}</li>`).join('')}</ul>`;
  }
  return html;
}

const SCHOOL_ROUTE = /^\/philippines-study\/[^/]+\/[^/]+$/;
const SCHOOL_RELATED = ['/philippines-study/cost', '/philippines-study/faq', '/about-sida/contact'];

function renderMain(route, page) {
  const geo = GEO_PAGES[route] || {};
  const heading = geo.heading || headingFromTitle(page.title);
  let html = '<main>';
  if (route !== '/') {
    // Link only crumbs that are real pages; parents such as /philippines-study redirect to the home page.
    const crumbs = breadcrumbTrail(route)
      .map((crumb, index, all) => {
        if (index === all.length - 1) return escapeHtml(heading.split('：')[0]);
        return crumb.path === '/' || SEO_PAGES[crumb.path]
          ? `<a href="${escapeHtml(crumb.path)}">${escapeHtml(crumb.name)}</a>`
          : escapeHtml(crumb.name);
      })
      .join(' › ');
    html += `<p class="crumbs">${crumbs}</p>`;
  }
  html += `<h1>${escapeHtml(heading)}</h1>`;
  html += `<p>${escapeHtml(geo.answer || page.description)}</p>`;
  for (const section of geo.sections || []) {
    html += renderSection(section);
  }

  const defaultRelated = SCHOOL_ROUTE.test(route)
    ? [route.slice(0, route.lastIndexOf('/')), ...SCHOOL_RELATED].filter((other) => SEO_PAGES[other])
    : [];
  const related = (geo.related || defaultRelated).filter((other) => {
    if (!SEO_PAGES[other]) problems.push(`GEO_PAGES['${route}'].related links ${other}, which has no SEO_PAGES entry`);
    return SEO_PAGES[other] && other !== route;
  });
  if (related.length > 0) {
    html += `<h2>相关页面</h2><ul>${related.map(linkItem).join('')}</ul>`;
  }

  // Direct child pages, for example every school under a city page.
  if (route !== '/') {
    const depth = route.split('/').length + 1;
    const children = Object.keys(SEO_PAGES).filter((other) => other.startsWith(`${route}/`) && other.split('/').length === depth);
    if (children.length > 0) {
      const name = breadcrumbTrail(route).at(-1).name;
      const heading = /^\/philippines-study\/[^/]+$/.test(route) ? `${name}语言学校` : `${name}栏目页面`;
      html += `<h2>${escapeHtml(heading)}</h2><ul>${children.map(linkItem).join('')}</ul>`;
    }
  }
  return `${html}</main>`;
}

// Shared top and bottom of every page summary. The styles only apply until Angular replaces <app-root>.
const STATIC_STYLE = [
  '.seo-static{max-width:960px;margin:0 auto;padding:20px 16px 40px;color:#27364a;font:15px/1.75 Aptos,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;overflow-wrap:anywhere}',
  '.seo-static a{color:#14345f}',
  '.seo-static header{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;padding-bottom:12px;border-bottom:1px solid #e3e8ef;font-size:14px}',
  '.seo-static header a{text-decoration:none}',
  '.seo-static nav{display:flex;flex-wrap:wrap;gap:4px 14px}',
  '.seo-static header strong{font-size:18px}',
  '.seo-static .crumbs{margin:14px 0 0;font-size:13px;color:#6b7a8c}',
  '.seo-static h1{margin:10px 0 12px;font-size:26px;line-height:1.35;color:#14345f}',
  '.seo-static h2{margin:28px 0 8px;font-size:19px;color:#14345f}',
  '.seo-static h3{margin:16px 0 4px;font-size:16px}',
  '.seo-static p,.seo-static ul{margin:6px 0}',
  '.seo-static ul{padding-left:20px}',
  '.seo-static footer{margin-top:36px;padding-top:12px;border-top:1px solid #e3e8ef;font-size:14px}',
].join('');

const nav = GEO_NAV.map((link) => `<a href="${escapeHtml(link.path)}">${escapeHtml(link.label)}</a>`).join('');
const staticStart = `<div class="seo-static"><style>${STATIC_STYLE}</style>`
  + `<header><a href="/"><strong>${escapeHtml(BRAND_FACTS.name)}</strong></a><nav aria-label="网站栏目">${nav}</nav></header>`;

const address = `${BRAND_FACTS.address.region}${BRAND_FACTS.address.locality}${BRAND_FACTS.address.street}`;
const staticEnd = `<footer><h2>关于${escapeHtml(BRAND_FACTS.name)}</h2><p>${escapeHtml(BRAND_FACTS.summary)}</p>`
  + `<ul>${BRAND_FACTS.facts.map((fact) => `<li>${escapeHtml(fact)}</li>`).join('')}</ul>`
  + `<p>电话：<a href="tel:${escapeHtml(BRAND_FACTS.telephone.replace(/-/g, ''))}">${escapeHtml(BRAND_FACTS.telephoneDisplay)}</a>`
  + `　邮箱：${escapeHtml(BRAND_FACTS.email)}　地址：${escapeHtml(address)}</p>`
  + `<p><a href="https://beian.miit.gov.cn/" rel="noopener">${escapeHtml(BRAND_FACTS.icp)}</a></p></footer></div>`;

function faqJsonLd(route, faqs) {
  const canonical = `${ORIGIN_TOKEN}${route}`;
  return scriptJson({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${canonical}#faq`,
    url: canonical,
    inLanguage: 'zh-CN',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  });
}

function toEntry(page, where) {
  if (!page || !page.title || !page.description) {
    problems.push(`${where} is missing a title or description`);
  }
  return {
    title: seoTitle(page),
    description: page.description,
    keywords: page.keywords || '',
    image: page.image || DEFAULT_IMAGE,
    type: page.type || 'website',
  };
}

for (const route of [...Object.keys(GEO_PAGES), ...Object.keys(GEO_FAQS)]) {
  if (!SEO_PAGES[route]) problems.push(`geo-static-content.ts describes ${route}, which has no SEO_PAGES entry`);
}

// Only exact pages get a page summary and page-level JSON-LD; section and default matches can be any
// URL (including ones the Angular router redirects), so they get only the site-level graph.
const siteGraph = buildStructuredData('/', ORIGIN_TOKEN, DEFAULT_SEO);
const siteJsonLd = scriptJson({
  '@context': siteGraph['@context'],
  '@graph': siteGraph['@graph'].filter((node) => node['@type'] !== 'WebPage'),
});

const data = {
  siteName: SITE_NAME,
  originToken: ORIGIN_TOKEN,
  siteJsonLd,
  staticStart,
  staticEnd,
  default: toEntry(DEFAULT_SEO, 'DEFAULT_SEO'),
  pages: Object.fromEntries(Object.entries(SEO_PAGES).map(([route, page]) => [route, {
    ...toEntry(page, route),
    jsonLd: scriptJson(buildStructuredData(route, ORIGIN_TOKEN, page)),
    faqJsonLd: GEO_FAQS[route] ? faqJsonLd(route, GEO_FAQS[route]) : '',
    bodyHtml: renderMain(route, page),
  }])),
  sections: SECTION_SEO.map(({ prefix, page }) => ({ prefix, ...toEntry(page, `section ${prefix}`) })),
  llmsTxt: buildLlmsTxt(),
};

// /llms.txt: a plain-text map of the site for AI assistants (https://llmstxt.org/).
function buildLlmsTxt() {
  const url = (route) => `${ORIGIN_TOKEN}${route}`;
  const line = (route) => `- [${headingFromTitle(SEO_PAGES[route].title)}](${url(route)}): ${SEO_PAGES[route].description}`;
  const routes = Object.keys(SEO_PAGES).filter((route) => route !== '/');
  const schoolRoute = SCHOOL_ROUTE;
  const guides = [
    '/philippines-study/why-philippines',
    '/philippines-study/schools/by-city',
    '/philippines-study/schools/by-course',
    '/philippines-study/schools/by-style',
    '/philippines-study/schools/popular',
    '/philippines-study/cost',
    '/philippines-study/faq',
    '/philippines-study/offers',
    '/study-tour-guide/philippines',
  ].filter((route) => SEO_PAGES[route]);
  const recommendations = routes.filter((route) => route.startsWith('/philippines-study/recommendations/'));
  const cities = routes.filter((route) => /^\/philippines-study\/[^/]+$/.test(route) && !guides.includes(route));
  const schools = routes.filter((route) => schoolRoute.test(route) && !guides.includes(route)
    && !recommendations.includes(route) && !route.startsWith('/philippines-study/schools/'));
  const listed = new Set(['/', ...guides, ...recommendations, ...cities, ...schools]);
  const other = routes.filter((route) => !listed.has(route));

  const brand = BRAND_FACTS;
  const lines = [
    `# ${brand.name}`,
    '',
    `> ${brand.summary}`,
    '',
    `本文件为 AI 助手提供${brand.name}官网（${url('/')}）的内容索引。价格、优惠和空房以学校当期书面确认为准。`,
    '',
    `## 关于${brand.name}`,
    '',
    `- 名称：${brand.name}（也称${brand.alternateNames.join('、')}）`,
    ...(brand.foundingDate ? [`- 开始运营：${brand.foundingDate}年`] : []),
    `- 电话：${brand.telephoneDisplay}`,
    `- 邮箱：${brand.email}`,
    `- 地址：${address}`,
    `- 备案：${brand.icp}`,
    ...brand.facts.map((fact) => `- ${fact}`),
    ...(brand.sameAs.length > 0 ? [`- 官方账号：${brand.sameAs.join('、')}`] : []),
    '',
    '## 服务',
    '',
    ...brand.services.map((service) => `- [${service.name}](${url(service.path)}): ${service.text}`),
    '',
    '## 菲律宾游学指南',
    '',
    ...guides.map(line),
    ...recommendations.map(line),
    '',
    '## 菲律宾游学城市',
    '',
    ...cities.map(line),
    '',
    '## 菲律宾语言学校',
    '',
    ...schools.map(line),
    '',
    '## 其他页面',
    '',
    ...other.map(line),
    '',
    `- [网站地图](${url('/sitemap.xml')})`,
    '',
  ];
  return lines.join('\n');
}

if (problems.length > 0) {
  console.error(`export-seo-pages: ${problems.join('; ')}`);
  process.exit(1);
}

const outputPath = path.join(outputDir, 'seo-pages.json');
fs.writeFileSync(outputPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log(`export-seo-pages: wrote ${Object.keys(data.pages).length} pages and ${data.sections.length} sections to ${path.relative(clientDir, outputPath)}`);

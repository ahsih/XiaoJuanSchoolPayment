// Builds /content/schools/btes.json for the WeChat mini program from the BTES page's own profile
// (btes-page-profile.ts) with the shared template builder; the mini program quotes with the 'btes' engine
// (mini-program/template-quote-schools.ts), the same calculation as the website. The page's camps section
// becomes a 'packages' section; like the page, a camp leaves it from its first day (here: from the first
// website build on or after that day).
import { buildTemplateSchoolMiniPage } from '../../../mini-program/template-school-page';
import type { MiniSection, SchoolMiniPage } from '../../../mini-program/school-mini-page';
import { miniAsset } from '../../../mini-program/shared-sections';
import { BTES_PAGE_PROFILE } from './btes-page-profile';

const localToday = (): string => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

/** 冬令营和夏令营: one card per camp that has not started yet, with the page's text. */
function campsSection(today: string): MiniSection | null {
  const copy = BTES_PAGE_PROFILE.copy.camps;
  const camps = (BTES_PAGE_PROFILE.camps ?? []).filter(camp => !camp.until || today < camp.until);
  if (!copy || !camps.length) return null;
  return {
    kind: 'packages',
    eyebrow: copy.eyebrow,
    title: copy.title,
    intro: copy.intro,
    blocks: [
      {
        type: 'cards',
        layout: 'list',
        items: camps.map(camp => ({
          title: camp.title,
          ...(camp.badge ? { badge: camp.badge } : {}),
          subtitle: camp.dates,
          text: camp.price,
          ...(camp.image ? { image: miniAsset(camp.image) } : {}),
          facts: camp.facts.map(fact => ({ label: fact.label, value: fact.value })),
        })),
      },
      ...(copy.note ? [{ type: 'text' as const, text: copy.note, style: 'note' as const }] : []),
    ],
  };
}

export const buildBtesMiniProgramPage = (today = localToday()): SchoolMiniPage => {
  const camps = campsSection(today);
  return buildTemplateSchoolMiniPage(BTES_PAGE_PROFILE, {
    id: 'btes',
    sitePath: '/philippines-study/cebu/btes-english-academy',
    navigationTitle: 'BTES 宿务语言学校',
    // The database name the page looks the published revision up by (BTES_PAGE_PROFILE.pricingSchoolName).
    schoolName: BTES_PAGE_PROFILE.pricingSchoolName,
    quoteEngine: 'btes',
    tuitionLabel: '4周学费',
    ...(camps ? { extraSections: [camps] } : {}),
  });
};

// School pages exported to /content/schools/<id>.json for the WeChat mini program.
// Add a school by writing its builder next to the page component (see cia-mini-program.ts) and
// registering it here. The export also lists every page here in /content/search-index.json
// (`schoolPages`: website path, JSON path and quote engine), and mini program 1.0.9 and later open
// the native page for that website path when they bundle its quote engine. Older versions only know
// the `"detail"` entries in public/content/content.json, which also put a school on the home page.
import { buildBtesMiniProgramPage } from '../pages/philippines/btes-school/btes-mini-program';
import { buildCiaMiniProgramPage } from '../pages/philippines/cia-school/cia-mini-program';
import { buildCellaPremiumMiniProgramPage, buildCellaUniMiniProgramPage } from '../pages/philippines/cella-quote/cella-mini-program';
import { buildCpiMiniProgramPage } from '../pages/philippines/cpi-school/cpi-mini-program';
import { buildCipMiniProgramPage } from '../pages/philippines/cip-school/cip-mini-program';
import { buildCpilsMiniProgramPage } from '../pages/philippines/cpils-school/cpils-mini-program';
import { buildEvMiniProgramPage } from '../pages/philippines/ev-school/ev-mini-program';
import { buildFellaFirstMiniProgramPage, buildFellaSecondMiniProgramPage } from '../pages/philippines/fella-school/fella-mini-program';
import { buildHelpClarkMiniProgramPage } from '../pages/philippines/help-school/help-mini-program';
import { buildQqBeachFrontMiniProgramPage, buildQqItParkMiniProgramPage } from '../pages/philippines/qq-school/qq-mini-program';
import { buildBurlingtonMiniProgramPage } from '../pages/overseas-study-tour/uk-schools/burlington-school/burlington-mini-program';
import { SchoolMiniPage } from './school-mini-page';

export const MINI_PROGRAM_SCHOOL_PAGES: Record<string, () => SchoolMiniPage> = {
  cia: buildCiaMiniProgramPage,
  cpi: buildCpiMiniProgramPage,
  // Schools on the shared Philippine page template (template-school-page.ts).
  ev: buildEvMiniProgramPage,
  cpils: buildCpilsMiniProgramPage,
  'cella-uni': buildCellaUniMiniProgramPage,
  'cella-premium': buildCellaPremiumMiniProgramPage,
  'fella-first': buildFellaFirstMiniProgramPage,
  'fella-second': buildFellaSecondMiniProgramPage,
  'qq-it-park': buildQqItParkMiniProgramPage,
  'qq-beachfront': buildQqBeachFrontMiniProgramPage,
  'help-clark': buildHelpClarkMiniProgramPage,
  cip: buildCipMiniProgramPage,
  btes: () => buildBtesMiniProgramPage(),
  // UK: text and price tables only; the mini program has no UK calculator yet.
  burlington: buildBurlingtonMiniProgramPage,
};

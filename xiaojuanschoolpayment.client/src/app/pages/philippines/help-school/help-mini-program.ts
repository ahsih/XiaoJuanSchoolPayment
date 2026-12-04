// Builds /content/schools/help-clark.json for the WeChat mini program from the HELP Clark page's own profile
// (help-page-profile.ts) with the shared template builder; the mini program quotes with the 'help-clark' engine
// (mini-program/template-quote-schools.ts), the same calculation as the website.
import { buildTemplateSchoolMiniPage } from '../../../mini-program/template-school-page';
import type { SchoolMiniPage } from '../../../mini-program/school-mini-page';
import { HELP_PAGE_PROFILE, HELP_SCHOOL_NAMES } from './help-page-profile';

export const buildHelpClarkMiniProgramPage = (): SchoolMiniPage => buildTemplateSchoolMiniPage(HELP_PAGE_PROFILE, {
  id: 'help-clark',
  sitePath: '/philippines-study/clark/help-english-clark',
  navigationTitle: 'HELP 克拉克语言学校',
  // The Clark record's current database name; the mini program looks the published revision up by it.
  schoolName: HELP_SCHOOL_NAMES[0],
  quoteEngine: 'help-clark',
  tuitionLabel: '4周学费',
});

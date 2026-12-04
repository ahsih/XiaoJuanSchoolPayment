// Builds /content/schools/cip.json for the WeChat mini program from the CIP page's own profile
// (cip-page-profile.ts) with the shared template builder; the mini program quotes with the 'cip' engine
// (mini-program/template-quote-schools.ts), the same calculation as the website.
import { buildTemplateSchoolMiniPage } from '../../../mini-program/template-school-page';
import type { SchoolMiniPage } from '../../../mini-program/school-mini-page';
import { CIP_PAGE_PROFILE } from './cip-page-profile';

export const buildCipMiniProgramPage = (): SchoolMiniPage => buildTemplateSchoolMiniPage(CIP_PAGE_PROFILE, {
  id: 'cip',
  sitePath: '/philippines-study/clark/cip-english-kepos',
  navigationTitle: 'CIP 语言学校',
  schoolName: CIP_PAGE_PROFILE.pricingSchoolName,
  quoteEngine: 'cip',
  tuitionLabel: '4周学费',
});

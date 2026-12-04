// Builds /content/schools/fella-first.json and fella-second.json for the WeChat mini program from each campus
// page's own profile (fella-page-profile.ts) with the shared template builder. Both campuses share one school
// record and content document; each page and engine keeps only its own campus's courses, rooms and quote-image
// copy, and the mini program quotes with the 'fella-first' or 'fella-second' engine
// (mini-program/template-quote-schools.ts), the same calculation as the website.
import { buildTemplateSchoolMiniPage } from '../../../mini-program/template-school-page';
import type { SchoolMiniPage } from '../../../mini-program/school-mini-page';
import { FELLA_SCHOOL_NAME, fellaPageProfile } from './fella-page-profile';

export const buildFellaFirstMiniProgramPage = (): SchoolMiniPage => buildTemplateSchoolMiniPage(fellaPageProfile('campus1'), {
  id: 'fella-first',
  sitePath: '/philippines-study/cebu/english-fella-first-campus',
  navigationTitle: 'English Fella 第一校区',
  schoolName: FELLA_SCHOOL_NAME,
  quoteEngine: 'fella-first',
  tuitionLabel: '4周学费',
});

export const buildFellaSecondMiniProgramPage = (): SchoolMiniPage => buildTemplateSchoolMiniPage(fellaPageProfile('campus2'), {
  id: 'fella-second',
  sitePath: '/philippines-study/cebu/english-fella-second-campus',
  navigationTitle: 'English Fella 第二校区',
  schoolName: FELLA_SCHOOL_NAME,
  quoteEngine: 'fella-second',
  tuitionLabel: '4周学费',
});

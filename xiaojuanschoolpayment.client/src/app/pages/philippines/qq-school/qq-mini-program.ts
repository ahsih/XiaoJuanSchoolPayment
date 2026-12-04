// Builds /content/schools/qq-it-park.json and qq-beachfront.json for the WeChat mini program from each campus
// page's own profile (qq-page-profile.ts) with the shared template builder. Both campuses share one school record
// and content document; each page and engine keeps only its own campus's part, and the mini program quotes with
// the 'qq-it-park' or 'qq-beachfront' engine (mini-program/template-quote-schools.ts), the same calculation as the
// website (courses by class days, rooms by nights).
import { buildTemplateSchoolMiniPage } from '../../../mini-program/template-school-page';
import type { SchoolMiniPage } from '../../../mini-program/school-mini-page';
import { QQ_SCHOOL_NAME, qqPageProfile } from './qq-page-profile';

export const buildQqItParkMiniProgramPage = (): SchoolMiniPage => buildTemplateSchoolMiniPage(qqPageProfile('itp'), {
  id: 'qq-it-park',
  sitePath: '/philippines-study/cebu/qqenglish-it-park-campus',
  navigationTitle: 'QQ English IT Park校区',
  schoolName: QQ_SCHOOL_NAME,
  quoteEngine: 'qq-it-park',
  tuitionLabel: '4周学费',
});

export const buildQqBeachFrontMiniProgramPage = (): SchoolMiniPage => buildTemplateSchoolMiniPage(qqPageProfile('bfc'), {
  id: 'qq-beachfront',
  sitePath: '/philippines-study/cebu/qqenglish-beachfront-campus',
  navigationTitle: 'QQ English Beach Front校区',
  schoolName: QQ_SCHOOL_NAME,
  quoteEngine: 'qq-beachfront',
  tuitionLabel: '4周学费',
});

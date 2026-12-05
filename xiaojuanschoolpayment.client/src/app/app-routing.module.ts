import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RegisterComponent } from './pages/register/register.component';
import { HomeComponent } from './pages/home/home.component';
import { AdminComponent } from './pages/admin/admin.component';
import { RoleGuard } from '../guard/role.guard';
import { unsavedChangesGuard } from '../guard/unsaved-changes.guard';
import { LoginComponent } from './pages/login/login.component';
import { AdminLayoutComponent } from './pages/admin-layout/admin-layout.component';
import { AdminSchoolLessonsComponent } from './pages/admin-school-lessons/admin-school-lessons.component';
import { AdminSchoolRoomsComponent } from './pages/admin-school-rooms/admin-school-rooms.component';
import { AdminSchoolFeesComponent } from './pages/admin-school-fees/admin-school-fees.component';
import { AdminSchoolNotesComponent } from './pages/admin-school-notes/admin-school-notes.component';
import { MainNavbarComponent } from './pages/main-navbar/main-navbar.component';
import { WhyPhilippinesStudyComponent } from './pages/philippines/why-philippines-study/why-philippines-study.component';
import { CitySchoolsComponent } from './pages/philippines/city-schools/city-schools.component';
import { SchoolRecommendationComponent } from './pages/philippines/school-recommendation/school-recommendation.component';
import { SchoolLibraryComponent } from './pages/philippines/school-library/school-library.component';
import { PhilippinesInfoPageComponent } from './pages/philippines/info-page/philippines-info-page.component';
import { IrelandInfoPageComponent } from './pages/ireland/info-page/ireland-info-page.component';

const routes: Routes = [
  {
    path: '',
    component: MainNavbarComponent,
    children: [
      { path: '', component: HomeComponent },
      { path: 'register', component: RegisterComponent },
      { path: 'login', component: LoginComponent },
      {
        path: 'reset-password',
        loadComponent: () =>
          import('./pages/reset-password/reset-password.component').then((m) => m.ResetPasswordComponent),
      },
      {
        // One school video sent on its own (components/video-share.ts); not indexed and not in the sitemap.
        path: 'video/:code',
        loadComponent: () =>
          import('./pages/video-share/video-share.component').then((m) => m.VideoShareComponent),
      },
      {
        // One school-library file 转发 to a student's WeChat (docs/agents/school-library.md); not indexed, not in the sitemap.
        path: 'file/:token',
        loadComponent: () =>
          import('./pages/library-file-share/library-file-share.component').then((m) => m.LibraryFileShareComponent),
      },
      {
        path: 'ireland-study/experience-ireland',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'experience' },
      },
      {
        path: 'ireland-study/education-system',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'educationSystem' },
      },
      {
        path: 'ireland-study/working-in-ireland',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'working' },
      },
      {
        path: 'ireland-study/economy-careers',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'economyCareers' },
      },
      {
        path: 'ireland-study/work-study',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'workStudy' },
      },
      {
        path: 'ireland-study/schools/admission-info',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'admissionInfo' },
      },
      {
        path: 'ireland-study/schools/scholarships',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'scholarships' },
      },
      {
        path: 'ireland-study/schools/universities',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'universities' },
      },
      {
        path: 'ireland-study/schools/technology-universities',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'technologyUniversities' },
      },
      {
        path: 'ireland-study/schools/private-colleges',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'privateSchools' },
      },
      {
        path: 'ireland-study/schools/language-schools',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'languageSchools' },
      },
      {
        path: 'ireland-study/schools/nci',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'nci' },
      },
      {
        path: 'ireland-study/schools/schm',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'schm' },
      },
      {
        path: 'ireland-study/schools/mic',
        component: IrelandInfoPageComponent,
        data: { infoKey: 'mic' },
      },
      {
        path: 'ireland-study/undergraduate-application',
        loadComponent: () =>
          import('./pages/ireland/undergraduate-application/undergraduate-application.component').then(
            (m) => m.UndergraduateApplicationComponent,
          ),
      },
      {
        path: 'ireland-study/master-application',
        loadComponent: () =>
          import('./pages/ireland/master-application/master-application.component').then(
            (m) => m.MasterApplicationComponent,
          ),
      },
      {
        path: 'ireland-study/foundation-application',
        loadComponent: () =>
          import('./pages/ireland/foundation-application/foundation-application.component').then(
            (m) => m.FoundationApplicationComponent,
          ),
      },
      {
        path: 'ireland-study/application/undergraduate-course',
        loadComponent: () =>
          import('./pages/ireland/undergraduate-process/undergraduate-process.component').then(
            (m) => m.UndergraduateProcessComponent,
          ),
      },
      {
        path: 'ireland-study/application/postgraduate-course',
        loadComponent: () =>
          import('./pages/ireland/postgraduate-process/postgraduate-process.component').then(
            (m) => m.PostgraduateProcessComponent,
          ),
      },
      {
        path: 'ireland-study/visa-guide',
        loadComponent: () =>
          import('./pages/ireland/visa-guide/visa-guide.component').then((m) => m.VisaGuideComponent),
      },
      {
        path: 'ireland-study/accommodation-guide',
        loadComponent: () =>
          import('./pages/ireland/accommodation-guide/accommodation-guide.component').then(
            (m) => m.AccommodationGuideComponent,
          ),
      },
      {
        path: 'ireland-study/living-in-ireland',
        loadComponent: () =>
          import('./pages/ireland/living-in-ireland/living-in-ireland.component').then(
            (m) => m.LivingInIrelandComponent,
          ),
      },
      {
        path: 'ireland-study/banking',
        loadComponent: () =>
          import('./pages/ireland/banking/banking.component').then((m) => m.BankingComponent),
      },
      {
        path: 'ireland-study/health-safety',
        loadComponent: () =>
          import('./pages/ireland/health-safety/health-safety.component').then(
            (m) => m.HealthSafetyComponent,
          ),
      },
      {
        path: 'ireland-study/pre-departure',
        loadComponent: () =>
          import('./pages/ireland/pre-departure/pre-departure.component').then(
            (m) => m.PreDepartureComponent,
          ),
      },
      {
        path: 'philippines-study/why-philippines',
        component: WhyPhilippinesStudyComponent,
      },
      {
        path: 'philippines-study/bohol/english-mint-international-academy/quote',
        loadComponent: () =>
          import('./pages/philippines/english-mint-school/mint-school-page.component').then(
            (m) => m.MintSchoolPageComponent,
          ),
        data: { quoteOnly: true },
      },
      {
        path: 'philippines-study/bohol/english-mint-international-academy',
        loadComponent: () =>
          import('./pages/philippines/english-mint-school/mint-school-page.component').then(
            (m) => m.MintSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/cia-cebu-international-academy/student-reviews/:slug',
        loadComponent: () =>
          import('./pages/philippines/cia-student-review/cia-student-review.component').then(
            (m) => m.CiaStudentReviewComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/cia-cebu-international-academy',
        loadComponent: () =>
          import('./pages/philippines/cia-school/cia-school.component').then((m) => m.CiaSchoolComponent),
      },
      {
        path: 'philippines-study/cebu/first-english-global-college',
        loadComponent: () =>
          import('./pages/philippines/first-english-school/first-english-school.component').then(
            (m) => m.FirstEnglishSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/gitc-cebu-campus',
        loadComponent: () =>
          import('./pages/philippines/gitc-school/gitc-cebu-school.component').then((m) => m.GitcCebuSchoolComponent),
      },
      {
        path: 'philippines-study/cebu/ciec',
        loadComponent: () =>
          import('./pages/philippines/ciec-school/ciec-school-page.component').then((m) => m.CiecSchoolPageComponent),
      },
      {
        path: 'philippines-study/cebu/elsa-international-language-school',
        loadComponent: () =>
          import('./pages/philippines/elsa-school/elsa-school-page.component').then((m) => m.ElsaSchoolPageComponent),
      },
      {
        path: 'philippines-study/cebu/ethos-language-school',
        loadComponent: () =>
          import('./pages/philippines/ethos-school/ethos-school.component').then((m) => m.EthosSchoolComponent),
      },
      {
        path: 'philippines-study/cebu/ims-academy',
        loadComponent: () =>
          import('./pages/philippines/ims-school/ims-school-page.component').then((m) => m.ImsSchoolPageComponent),
      },
      {
        path: 'philippines-study/cebu/pj-academy',
        loadComponent: () =>
          import('./pages/philippines/pj-academy-school/pj-school-page.component').then((m) => m.PjSchoolPageComponent),
      },
      {
        path: 'philippines-study/cebu/target-global-english-academy',
        loadComponent: () =>
          import('./pages/philippines/target-school/target-school-page.component').then(
            (m) => m.TargetSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/cij-academy-premium-campus',
        loadComponent: () =>
          import('./pages/philippines/cij-premium-school/cij-premium-school.component').then(
            (m) => m.CijPremiumSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/curious-world-academy',
        loadComponent: () =>
          import('./pages/philippines/curious-world-school/cwa-school-page.component').then(
            (m) => m.CwaSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/global-language-cebu',
        loadComponent: () =>
          import('./pages/philippines/glc-school/glc-school-page.component').then(
            (m) => m.GlcSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/qqenglish-beachfront-campus',
        loadComponent: () =>
          import('./pages/philippines/qq-school/qq-beachfront-school.component').then((m) => m.QqBeachfrontSchoolComponent),
      },
      {
        path: 'philippines-study/cebu/qqenglish-it-park-campus',
        loadComponent: () =>
          import('./pages/philippines/qq-school/qq-it-park-school.component').then((m) => m.QqItParkSchoolComponent),
      },
      {
        path: 'philippines-study/cebu/stargate-global-education',
        loadComponent: () =>
          import('./pages/philippines/stargate-school/stargate-school.component').then(
            (m) => m.StargateSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/winning-ayala-campus',
        loadComponent: () =>
          import('./pages/philippines/winning-school/winning-ayala-school.component').then((m) => m.WinningAyalaSchoolComponent),
      },
      {
        path: 'philippines-study/cebu/winning-ocean-campus',
        loadComponent: () =>
          import('./pages/philippines/winning-school/winning-ocean-school.component').then((m) => m.WinningOceanSchoolComponent),
      },
      {
        path: 'philippines-study/cebu/winning-english-academy',
        redirectTo: '/philippines-study/cebu/winning-ayala-campus',
      },
      {
        path: 'philippines-study/cebu/api-beci-city-campus',
        redirectTo: '/philippines-study/baguio/api-beci-city-campus',
        pathMatch: 'full',
      },
      {
        path: 'philippines-study/cebu/glant',
        loadComponent: () =>
          import('./pages/philippines/glant-school/glant-school.component').then((m) => m.GlantSchoolComponent),
      },
      {
        path: 'philippines-study/cebu/icl',
        loadComponent: () =>
          import('./pages/philippines/icl-school/icl-school.component').then((m) => m.IclSchoolComponent),
      },
      {
        path: 'philippines-study/cebu/3d-academy',
        loadComponent: () =>
          import('./pages/philippines/three-d-academy-school/three-d-academy-school.component').then(
            (m) => m.ThreeDAcademySchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/btes-english-academy',
        loadComponent: () =>
          import('./pages/philippines/btes-school/btes-school.component').then(
            (m) => m.BtesSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/cella-uni-sparta-campus',
        loadComponent: () =>
          import('./pages/philippines/cella-uni-sparta-school/cella-uni-sparta-school.component').then(
            (m) => m.CellaUniSpartaSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/cg-academy-sparta-campus',
        loadComponent: () =>
          import('./pages/philippines/cg-sparta-school/cg-sparta-school-page.component').then(
            (m) => m.CgSpartaSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/cg-academy-banilad-campus',
        loadComponent: () =>
          import('./pages/philippines/cg-banilad-school/cg-banilad-school-page.component').then(
            (m) => m.CgBaniladSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/smeag-capital',
        loadComponent: () =>
          import('./pages/philippines/smeag-capital-school/smeag-capital-school-page.component').then(
            (m) => m.SmeagCapitalSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/smeag-encanto',
        loadComponent: () =>
          import('./pages/philippines/smeag-encanto-school/smeag-encanto-school.component').then(
            (m) => m.SmeagEncantoSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/genius-english-academy',
        loadComponent: () =>
          import('./pages/philippines/genius-school/genius-school-page.component').then(
            (m) => m.GeniusSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/howdy-english-academy',
        loadComponent: () =>
          import('./pages/philippines/howdy-school/howdy-school.component').then(
            (m) => m.HowdySchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/ibreeze',
        loadComponent: () =>
          import('./pages/philippines/ibreeze-school/ibreeze-school-page.component').then(
            (m) => m.IbreezeSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/iu-english-academy',
        loadComponent: () =>
          import('./pages/philippines/iu-school/iu-school.component').then(
            (m) => m.IuSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/lapulapu',
        loadComponent: () =>
          import('./pages/philippines/lapulapu-school/lapulapu-school.component').then(
            (m) => m.LapulapuSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/cebu-blue-ocean-academy',
        loadComponent: () =>
          import('./pages/philippines/cebu-blue-ocean-school/cboa-school-page.component').then(
            (m) => m.CboaSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/cella-premium-campus',
        loadComponent: () =>
          import('./pages/philippines/cella-premium-school/cella-premium-school.component').then(
            (m) => m.CellaPremiumSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/cebu/ev-la-mer',
        loadComponent: () => import('./pages/philippines/la-mer-school/la-mer-school-page.component').then(m => m.LaMerSchoolPageComponent),
      },
      {
        path: 'philippines-study/cebu/ev-academy',
        loadComponent: () =>
          import('./pages/philippines/ev-school/ev-school-page.component').then((m) => m.EvSchoolPageComponent),
      },
      {
        path: 'philippines-study/cebu/cpi-cebu-pelis-institute',
        loadComponent: () =>
          import('./pages/philippines/cpi-school/cpi-school-page.component').then((m) => m.CpiSchoolPageComponent),
      },
      {
        path: 'philippines-study/cebu/bcebu',
        loadComponent: () =>
          import('./pages/philippines/bcebu-school/bcebu-school-page.component').then((m) => m.BCebuSchoolPageComponent),
      },
      {
        path: 'philippines-study/cebu/cpils',
        loadComponent: () =>
          import('./pages/philippines/cpils-school/cpils-school-page.component').then((m) => m.CpilsSchoolPageComponent),
      },
      {
        path: 'philippines-study/cebu/english-fella-first-campus',
        loadComponent: () =>
          import('./pages/philippines/fella-school/fella-first-campus-school.component').then((m) => m.FellaFirstCampusSchoolComponent),
      },
      {
        path: 'philippines-study/cebu/english-fella-second-campus',
        loadComponent: () =>
          import('./pages/philippines/fella-school/fella-second-campus-school.component').then((m) => m.FellaSecondCampusSchoolComponent),
      },
      {
        // The former combined page; each campus now has its own page.
        path: 'philippines-study/cebu/english-fella',
        redirectTo: '/philippines-study/cebu/english-fella-first-campus',
        pathMatch: 'full',
      },
      {
        path: 'philippines-study/cebu/philinter-academy',
        loadComponent: () =>
          import('./pages/philippines/philinter-school/philinter-school-page.component').then((m) => m.PhilinterSchoolPageComponent),
      },
      {
        path: 'philippines-study/cebu',
        loadComponent: () =>
          import('./pages/philippines/cebu-study/cebu-study.component').then((m) => m.CebuStudyComponent),
      },
      {
        path: 'philippines-study/baguio/pines-international-academy',
        loadComponent: () =>
          import('./pages/philippines/pines-school/pines-school-page.component').then((m) => m.PinesSchoolPageComponent),
      },
      {
        path: 'philippines-study/baguio/beci-eop-campus',
        loadComponent: () =>
          import('./pages/philippines/beci-school/beci-eop-school.component').then((m) => m.BeciEopSchoolComponent),
      },
      {
        path: 'philippines-study/baguio/beci-sparta-campus',
        loadComponent: () =>
          import('./pages/philippines/beci-school/beci-sparta-school.component').then((m) => m.BeciSpartaSchoolComponent),
      },
      {
        path: 'philippines-study/baguio/beci-international-language-academy',
        redirectTo: '/philippines-study/baguio/beci-eop-campus',
        pathMatch: 'full',
      },
      {
        path: 'philippines-study/baguio/api-beci-city-campus',
        loadComponent: () =>
          import('./pages/philippines/beci-school/beci-city-school.component').then((m) => m.BeciCitySchoolComponent),
      },
      {
        path: 'philippines-study/baguio/baguio-jic-challenger',
        loadComponent: () =>
          import('./pages/philippines/jic-school/jic-challenger-school.component').then((m) => m.JicChallengerSchoolComponent),
      },
      {
        path: 'philippines-study/baguio/baguio-jic-premium',
        loadComponent: () =>
          import('./pages/philippines/jic-school/jic-premium-school.component').then((m) => m.JicPremiumSchoolComponent),
      },
      {
        // The former combined page; each campus now has its own page.
        path: 'philippines-study/baguio/baguio-jic',
        redirectTo: '/philippines-study/baguio/baguio-jic-challenger',
        pathMatch: 'full',
      },
      {
        path: 'philippines-study/baguio/baguio-jic-academy',
        redirectTo: '/philippines-study/baguio/baguio-jic-challenger',
        pathMatch: 'full',
      },
      {
        path: 'philippines-study/baguio/monol',
        loadComponent: () =>
          import('./pages/philippines/monol-school/monol-school-page.component').then((m) => m.MonolSchoolPageComponent),
      },
      {
        path: 'philippines-study/baguio/monol-sparta-campus',
        loadComponent: () =>
          import('./pages/philippines/monol-sparta-school/monol-sparta-school-page.component').then(
            (m) => m.MonolSpartaSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/baguio/wales-academy',
        loadComponent: () =>
          import('./pages/philippines/wales-school/wales-school-page.component').then((m) => m.WalesSchoolPageComponent),
      },
      {
        path: 'philippines-study/baguio/anj-e-edu-english-academy',
        loadComponent: () =>
          import('./pages/philippines/anj-school/anj-school-page.component').then((m) => m.AnjSchoolPageComponent),
      },
      {
        path: 'philippines-study/baguio/help-english-longlong-campus',
        loadComponent: () =>
          import('./pages/philippines/help-longlong-school/help-longlong-school.component').then(
            (m) => m.HelpLonglongSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/baguio/talk-academy',
        redirectTo: '/philippines-study/baguio',
        pathMatch: 'full',
      },
      {
        path: 'philippines-study/baguio/airport-pickup',
        loadComponent: () => import('./pages/philippines/baguio-pickup/baguio-pickup.component').then(m => m.BaguioPickupComponent),
      },
      {
        path: 'philippines-study/baguio',
        loadComponent: () =>
          import('./pages/philippines/baguio-study/baguio-study.component').then((m) => m.BaguioStudyComponent),
      },
      {
        path: 'philippines-study/clark/cip-english-kepos',
        loadComponent: () =>
          import('./pages/philippines/cip-school/cip-school-page.component').then((m) => m.CipSchoolPageComponent),
      },
      {
        path: 'philippines-study/clark/eg-academy',
        loadComponent: () =>
          import('./pages/philippines/eg-school/eg-school-detail.component').then((m) => m.EgSchoolDetailComponent),
      },
      {
        path: 'philippines-study/clark/clark-we-academy',
        loadComponent: () =>
          import('./pages/philippines/we-school/we-school-page.component').then((m) => m.WeSchoolPageComponent),
      },
      {
        path: 'philippines-study/clark/talk-academy',
        loadComponent: () =>
          import('./pages/philippines/clark-talk-school/talk-school-page.component').then(
            (m) => m.TalkSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/clark/help-english-clark',
        loadComponent: () =>
          import('./pages/philippines/help-school/help-school-page.component').then((m) => m.HelpSchoolPageComponent),
      },
      {
        path: 'philippines-study/clark/aelc-native-focused-clark-schools',
        loadComponent: () =>
          import('./pages/philippines/aelc-school/aelc-school-detail.component').then((m) => m.AelcSchoolDetailComponent),
      },
      {
        path: 'philippines-study/clark/wales-new-clark-academy',
        loadComponent: () =>
          import('./pages/philippines/wales-school/wales-new-clark-school-page.component').then(
            (m) => m.WalesNewClarkSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/clark/hana-academy',
        loadComponent: () =>
          import('./pages/philippines/hana-school/hana-school-page.component').then((m) => m.HanaSchoolPageComponent),
      },
      {
        path: 'philippines-study/clark/bela-e4u-academy',
        loadComponent: () =>
          import('./pages/philippines/bela-school/bela-school-page.component').then((m) => m.BelaSchoolPageComponent),
      },
      {
        path: 'philippines-study/clark/gitc-college-international-language-center',
        redirectTo: '/philippines-study/iloilo/gitc-college-international-language-center',
        pathMatch: 'full',
      },
      {
        path: 'philippines-study/clark',
        loadComponent: () =>
          import('./pages/philippines/clark-study/clark-study.component').then((m) => m.ClarkStudyComponent),
      },
      {
        path: 'philippines-study/manila/enderun-extension',
        loadComponent: () =>
          import('./pages/philippines/enderun-school/enderun-school-detail.component').then(
            (m) => m.EnderunSchoolDetailComponent,
          ),
      },
      {
        path: 'philippines-study/manila/american-english-skills-development-center',
        loadComponent: () =>
          import('./pages/philippines/american-english-school/american-english-school-detail.component').then(
            (m) => m.AmericanEnglishSchoolDetailComponent,
          ),
      },
      {
        path: 'philippines-study/manila/berlitz-philippines',
        loadComponent: () =>
          import('./pages/philippines/berlitz-school/berlitz-school-detail.component').then(
            (m) => m.BerlitzSchoolDetailComponent,
          ),
      },
      {
        path: 'philippines-study/manila/manila-business-college',
        loadComponent: () =>
          import('./pages/philippines/mbc-school/mbc-school-detail.component').then(
            (m) => m.MbcSchoolDetailComponent,
          ),
      },
      {
        path: 'philippines-study/manila/pj-academy-alabang',
        loadComponent: () =>
          import('./pages/philippines/pj-alabang-school/pj-alabang-school-page.component').then(
            (m) => m.PjAlabangSchoolPageComponent,
          ),
      },
      {
        path: 'philippines-study/manila/legacy-esl-candidates',
        redirectTo: '/philippines-study/manila',
        pathMatch: 'full',
      },
      {
        path: 'philippines-study/manila',
        loadComponent: () =>
          import('./pages/philippines/manila-study/manila-study.component').then((m) => m.ManilaStudyComponent),
      },
      { path: 'philippines-study/schools/by-city', component: CitySchoolsComponent },
      {
        path: 'philippines-study/boracay/boracay-coco-english-academy',
        loadComponent: () =>
          import('./pages/philippines/boracay-coco-school/boracay-coco-school.component').then(
            (m) => m.BoracayCocoSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/boracay/paradise-english-boracay-language-institute',
        loadComponent: () =>
          import('./pages/philippines/paradise-english-school/paradise-english-school.component').then(
            (m) => m.ParadiseEnglishSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/boracay',
        loadComponent: () =>
          import('./pages/philippines/boracay-study/boracay-study.component').then(
            (m) => m.BoracayStudyComponent,
          ),
      },
      {
        path: 'philippines-study/bacolod/e-room-language-center',
        loadComponent: () =>
          import('./pages/philippines/eroom-school/eroom-school.component').then(
            (m) => m.EroomSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/bacolod',
        loadComponent: () =>
          import('./pages/philippines/bacolod-study/bacolod-study.component').then(
            (m) => m.BacolodStudyComponent,
          ),
      },
      {
        path: 'philippines-study/iloilo/gitc-college-international-language-center',
        loadComponent: () =>
          import('./pages/philippines/gitc-school/gitc-iloilo-school.component').then((m) => m.GitcIloiloSchoolComponent),
      },
      {
        path: 'philippines-study/iloilo/we-academy',
        loadComponent: () =>
          import('./pages/philippines/iloilo-we-school/iloilo-we-school.component').then(
            (m) => m.IloiloWeSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/iloilo/polyglot-international-academy',
        loadComponent: () =>
          import('./pages/philippines/pia-school/pia-school.component').then(
            (m) => m.PiaSchoolComponent,
          ),
      },
      {
        path: 'philippines-study/iloilo/mk-language-training-center',
        loadComponent: () =>
          import('./pages/philippines/mk-school/mk-school-page.component').then((m) => m.MkSchoolPageComponent),
      },
      {
        path: 'philippines-study/iloilo',
        loadComponent: () =>
          import('./pages/philippines/iloilo-study/iloilo-study.component').then(
            (m) => m.IloiloStudyComponent,
          ),
      },
      // Davao and Subic have no schools, so their guide pages were removed (user decision 2026-12-02).
      {
        path: 'philippines-study/davao',
        redirectTo: '/philippines-study/why-philippines',
        pathMatch: 'full',
      },
      {
        path: 'philippines-study/subic',
        redirectTo: '/philippines-study/why-philippines',
        pathMatch: 'full',
      },
      {
        path: 'philippines-study/recommendations/ielts-schools',
        component: SchoolRecommendationComponent,
        data: { recommendationKey: 'ielts' },
      },
      {
        path: 'philippines-study/recommendations/budget-schools',
        component: SchoolRecommendationComponent,
        data: { recommendationKey: 'budget' },
      },
      {
        path: 'philippines-study/recommendations/family-schools',
        component: SchoolRecommendationComponent,
        data: { recommendationKey: 'family' },
      },
      {
        path: 'philippines-study/recommendations/junior-camp',
        component: SchoolRecommendationComponent,
        data: { recommendationKey: 'juniorCamp' },
      },
      {
        path: 'philippines-study/recommendations/sparta-schools',
        component: SchoolRecommendationComponent,
        data: { recommendationKey: 'sparta' },
      },
      {
        path: 'philippines-study/recommendations/semi-sparta-schools',
        component: SchoolRecommendationComponent,
        data: { recommendationKey: 'semiSparta' },
      },
      {
        path: 'philippines-study/recommendations/facility-schools',
        component: SchoolRecommendationComponent,
        data: { recommendationKey: 'facility' },
      },
      {
        path: 'philippines-study/recommendations/beach-schools',
        component: SchoolRecommendationComponent,
        data: { recommendationKey: 'beach' },
      },
      {
        path: 'philippines-study/schools/by-course',
        component: SchoolLibraryComponent,
        data: { libraryKey: 'course' },
      },
      {
        path: 'philippines-study/schools/by-style',
        component: SchoolLibraryComponent,
        data: { libraryKey: 'style' },
      },
      {
        path: 'philippines-study/schools/popular',
        component: SchoolLibraryComponent,
        data: { libraryKey: 'popular' },
      },
      {
        path: 'philippines-study/offers',
        component: PhilippinesInfoPageComponent,
        data: { infoKey: 'offers' },
      },
      {
        path: 'philippines-study/cost',
        component: PhilippinesInfoPageComponent,
        data: { infoKey: 'cost' },
      },
      {
        path: 'price-compare',
        loadComponent: () =>
          import('./pages/school-compare/school-compare-page.component').then((m) => m.SchoolComparePageComponent),
      },
      {
        path: 'philippines-study/service-process',
        loadComponent: () =>
          import('./pages/philippines/service-process/service-process.component').then(
            (m) => m.PhilippinesServiceProcessComponent,
          ),
      },
      {
        path: 'philippines-study/faq',
        component: PhilippinesInfoPageComponent,
        data: { infoKey: 'faq' },
      },
      {
        path: 'online-english/free-english-test',
        loadComponent: () =>
          import('./pages/online-english/free-english-test/free-english-test.component').then(
            (m) => m.FreeEnglishTestComponent,
          ),
      },
      {
        path: 'online-english/courses',
        loadComponent: () =>
          import('./pages/online-english/online-english-courses/online-english-courses.component').then(
            (m) => m.OnlineEnglishCoursesComponent,
          ),
      },
      {
        path: 'online-english/filipino-teacher-1v1',
        loadComponent: () =>
          import('./pages/online-english/filipino-teacher-1v1/filipino-teacher-1v1.component').then(
            (m) => m.FilipinoTeacher1v1Component,
          ),
      },
      {
        path: 'online-english/ielts-speaking-writing',
        loadComponent: () =>
          import('./pages/online-english/ielts-speaking-writing/ielts-speaking-writing.component').then(
            (m) => m.IeltsSpeakingWritingComponent,
          ),
      },
      {
        path: 'online-english/junior-courses',
        loadComponent: () =>
          import('./pages/online-english/junior-online-english/junior-online-english.component').then(
            (m) => m.JuniorOnlineEnglishComponent,
          ),
      },
      {
        path: 'online-english/adult-speaking',
        loadComponent: () =>
          import('./pages/online-english/adult-speaking/adult-speaking.component').then(
            (m) => m.AdultSpeakingComponent,
          ),
      },
      {
        path: 'online-english/trial-booking',
        loadComponent: () =>
          import('./pages/online-english/trial-booking/trial-booking.component').then(
            (m) => m.TrialBookingComponent,
          ),
      },
      {
        path: 'online-english/faq',
        loadComponent: () =>
          import('./pages/online-english/online-english-faq/online-english-faq.component').then(
            (m) => m.OnlineEnglishFaqComponent,
          ),
      },
      {
        path: 'overseas-study-tour/offers',
        loadComponent: () =>
          import('./pages/overseas-study-tour/exclusive-offers/exclusive-offers.component').then(
            (m) => m.ExclusiveOffersComponent,
          ),
      },
      {
        path: 'overseas-study-tour/ireland',
        loadComponent: () =>
          import('./pages/overseas-study-tour/ireland-tour/ireland-tour.component').then(
            (m) => m.IrelandTourComponent,
          ),
      },
      {
        path: 'overseas-study-tour/ireland/babel-academy-of-english',
        loadComponent: () =>
          import('./pages/overseas-study-tour/ireland-schools/babel-academy/babel-academy.component').then(
            (m) => m.BabelAcademyComponent,
          ),
      },
      {
        path: 'overseas-study-tour/ireland/atc-language-schools',
        loadComponent: () =>
          import('./pages/overseas-study-tour/ireland-schools/atc/atc-school.component').then((m) => m.AtcSchoolComponent),
      },
      {
        path: 'overseas-study-tour/ireland/emerald-cultural-institute',
        loadComponent: () =>
          import('./pages/overseas-study-tour/ireland-schools/emerald/emerald-school.component').then((m) => m.EmeraldSchoolComponent),
      },
      {
        path: 'overseas-study-tour/uk',
        loadComponent: () =>
          import('./pages/overseas-study-tour/uk-tour/uk-tour.component').then((m) => m.UkTourComponent),
      },
      {
        path: 'overseas-study-tour/uk/burlington-school',
        loadComponent: () =>
          import('./pages/overseas-study-tour/uk-schools/burlington-school/burlington-school.component').then(
            (m) => m.BurlingtonSchoolComponent,
          ),
      },
      {
        path: 'overseas-study-tour/uk/st-giles',
        loadComponent: () =>
          import('./pages/overseas-study-tour/uk-schools/st-giles/st-giles-hub.component').then((m) => m.StGilesHubComponent),
      },
      // One page per St Giles UK campus; the shared component reads the campus from the route data.
      ...(['london-central', 'london-highgate', 'brighton', 'cambridge', 'eastbourne'] as const).map((campus) => ({
        path: `overseas-study-tour/uk/st-giles/${campus}`,
        data: { campus },
        loadComponent: () =>
          import('./pages/overseas-study-tour/uk-schools/st-giles/st-giles-campus.component').then(
            (m) => m.StGilesCampusComponent,
          ),
      })),
      {
        path: 'overseas-study-tour/singapore',
        loadComponent: () =>
          import('./pages/overseas-study-tour/singapore-tour/singapore-tour.component').then(
            (m) => m.SingaporeTourComponent,
          ),
      },
      {
        path: 'overseas-study-tour/singapore/canadian-education-college',
        loadComponent: () =>
          import(
            './pages/overseas-study-tour/singapore-schools/canadian-education-college/canadian-education-college.component'
          ).then((m) => m.CanadianEducationCollegeComponent),
      },
      {
        path: 'overseas-study-tour/malaysia',
        loadComponent: () =>
          import('./pages/overseas-study-tour/malaysia-tour/malaysia-tour.component').then(
            (m) => m.MalaysiaTourComponent,
          ),
      },
      {
        path: 'overseas-study-tour/malaysia/gec-global-english-centre',
        loadComponent: () =>
          import('./pages/overseas-study-tour/malaysia-schools/gec/gec-school.component').then((m) => m.GecSchoolComponent),
      },
      {
        path: 'overseas-study-tour/canada',
        loadComponent: () =>
          import('./pages/overseas-study-tour/canada-tour/canada-tour.component').then(
            (m) => m.CanadaTourComponent,
          ),
      },
      {
        path: 'overseas-study-tour/australia',
        loadComponent: () =>
          import('./pages/overseas-study-tour/australia-tour/australia-tour.component').then(
            (m) => m.AustraliaTourComponent,
          ),
      },
      {
        path: 'overseas-study-tour/usa',
        loadComponent: () =>
          import('./pages/overseas-study-tour/usa-tour/usa-tour.component').then((m) => m.UsaTourComponent),
      },
      {
        path: 'overseas-study-tour/france',
        loadComponent: () =>
          import('./pages/overseas-study-tour/france-tour/france-tour.component').then(
            (m) => m.FranceTourComponent,
          ),
      },
      {
        path: 'overseas-study-tour/germany',
        loadComponent: () =>
          import('./pages/overseas-study-tour/germany-tour/germany-tour.component').then(
            (m) => m.GermanyTourComponent,
          ),
      },
      {
        path: 'overseas-study-tour/vietnam',
        loadComponent: () =>
          import('./pages/overseas-study-tour/vietnam-tour/vietnam-tour.component').then(
            (m) => m.VietnamTourComponent,
          ),
      },
      {
        path: 'study-tour-guide/cost',
        loadComponent: () =>
          import('./pages/study-tour-guide/tour-cost-guide/tour-cost-guide.component').then(
            (m) => m.TourCostGuideComponent,
          ),
      },
      {
        path: 'study-tour-guide/choose-language-school',
        loadComponent: () =>
          import('./pages/study-tour-guide/choose-language-school/choose-language-school.component').then(
            (m) => m.ChooseLanguageSchoolComponent,
          ),
      },
      {
        path: 'study-tour-guide/philippines',
        loadComponent: () =>
          import('./pages/study-tour-guide/philippines-guide/philippines-guide.component').then(
            (m) => m.PhilippinesGuideComponent,
          ),
      },
      {
        path: 'study-tour-guide/phone-top-up',
        loadComponent: () =>
          import('./pages/phone-top-up/phone-top-up.component').then((m) => m.PhoneTopUpComponent),
      },
      {
        path: 'study-tour-guide/online-english',
        loadComponent: () =>
          import('./pages/study-tour-guide/online-english-guide/online-english-guide.component').then(
            (m) => m.OnlineEnglishGuideComponent,
          ),
      },
      {
        path: 'study-tour-guide/family',
        loadComponent: () =>
          import('./pages/study-tour-guide/family-tour-guide/family-tour-guide.component').then(
            (m) => m.FamilyTourGuideComponent,
          ),
      },
      {
        path: 'study-tour-guide/holiday',
        loadComponent: () =>
          import('./pages/study-tour-guide/holiday-tour-guide/holiday-tour-guide.component').then(
            (m) => m.HolidayTourGuideComponent,
          ),
      },
      {
        path: 'study-tour-guide/ielts',
        loadComponent: () =>
          import('./pages/study-tour-guide/ielts-tour-guide/ielts-tour-guide.component').then(
            (m) => m.IeltsTourGuideComponent,
          ),
      },
      {
        path: 'study-tour-guide/gap-year',
        loadComponent: () =>
          import('./pages/study-tour-guide/gap-year-guide/gap-year-guide.component').then(
            (m) => m.GapYearGuideComponent,
          ),
      },
      {
        path: 'study-tour-guide/accommodation',
        loadComponent: () =>
          import('./pages/study-tour-guide/tour-accommodation-guide/tour-accommodation-guide.component').then(
            (m) => m.TourAccommodationGuideComponent,
          ),
      },
      {
        path: 'study-tour-guide/visa',
        loadComponent: () =>
          import('./pages/study-tour-guide/tour-visa-guide/tour-visa-guide.component').then(
            (m) => m.TourVisaGuideComponent,
          ),
      },
      {
        path: 'study-tour-guide/pre-departure',
        loadComponent: () =>
          import('./pages/study-tour-guide/tour-pre-departure/tour-pre-departure.component').then(
            (m) => m.TourPreDepartureComponent,
          ),
      },
      {
        path: 'study-tour-guide/faq',
        loadComponent: () =>
          import('./pages/study-tour-guide/tour-faq/tour-faq.component').then((m) => m.TourFaqComponent),
      },
      {
        path: 'study-abroad-guide/ireland-cost',
        loadComponent: () =>
          import('./pages/study-abroad-guide/ireland-study-cost/ireland-study-cost.component').then(
            (m) => m.IrelandStudyCostComponent,
          ),
      },
      {
        path: 'study-abroad-guide/ireland-application-timeline',
        loadComponent: () =>
          import(
            './pages/study-abroad-guide/ireland-application-timeline/ireland-application-timeline.component'
          ).then((m) => m.IrelandApplicationTimelineComponent),
      },
      {
        path: 'study-abroad-guide/ireland-school-selection',
        loadComponent: () =>
          import('./pages/study-abroad-guide/ireland-school-selection/ireland-school-selection.component').then(
            (m) => m.IrelandSchoolSelectionComponent,
          ),
      },
      {
        path: 'study-abroad-guide/ireland-work-study',
        loadComponent: () =>
          import('./pages/study-abroad-guide/ireland-work-study-guide/ireland-work-study-guide.component').then(
            (m) => m.IrelandWorkStudyGuideComponent,
          ),
      },
      {
        path: 'study-abroad-guide/undergraduate',
        loadComponent: () =>
          import('./pages/study-abroad-guide/undergraduate-guide/undergraduate-guide.component').then(
            (m) => m.UndergraduateGuideComponent,
          ),
      },
      {
        path: 'study-abroad-guide/master',
        loadComponent: () =>
          import('./pages/study-abroad-guide/master-guide/master-guide.component').then(
            (m) => m.MasterGuideComponent,
          ),
      },
      {
        path: 'study-abroad-guide/foundation',
        loadComponent: () =>
          import('./pages/study-abroad-guide/foundation-guide/foundation-guide.component').then(
            (m) => m.FoundationGuideComponent,
          ),
      },
      {
        path: 'study-abroad-guide/major-selection',
        loadComponent: () =>
          import('./pages/study-abroad-guide/major-selection-guide/major-selection-guide.component').then(
            (m) => m.MajorSelectionGuideComponent,
          ),
      },
      {
        path: 'study-abroad-guide/application-materials',
        loadComponent: () =>
          import('./pages/study-abroad-guide/application-materials/application-materials.component').then(
            (m) => m.ApplicationMaterialsComponent,
          ),
      },
      {
        path: 'study-abroad-guide/visa',
        loadComponent: () =>
          import('./pages/study-abroad-guide/study-visa-guide/study-visa-guide.component').then(
            (m) => m.StudyVisaGuideComponent,
          ),
      },
      {
        path: 'study-abroad-guide/pre-departure',
        loadComponent: () =>
          import('./pages/study-abroad-guide/study-pre-departure/study-pre-departure.component').then(
            (m) => m.StudyPreDepartureComponent,
          ),
      },
      {
        path: 'study-abroad-guide/faq',
        loadComponent: () =>
          import('./pages/study-abroad-guide/study-faq/study-faq.component').then(
            (m) => m.StudyFaqComponent,
          ),
      },
      {
        path: 'student-feedback/study-tour/philippines-study-mid-autumn',
        loadComponent: () =>
          import('./pages/student-feedback/mid-autumn/mid-autumn.component').then(
            (m) => m.MidAutumnComponent,
          ),
      },
      {
        path: 'student-feedback/study-tour',
        loadComponent: () =>
          import('./pages/student-feedback/study-tour-feedback/study-tour-feedback.component').then(
            (m) => m.StudyTourFeedbackComponent,
          ),
      },
      {
        path: 'student-feedback/study-abroad',
        loadComponent: () =>
          import('./pages/student-feedback/study-abroad-feedback/study-abroad-feedback.component').then(
            (m) => m.StudyAbroadFeedbackComponent,
          ),
      },
      {
        path: 'about-sida/about',
        loadComponent: () => import('./pages/about-sida/about/about.component').then((m) => m.AboutComponent),
      },
      {
        path: 'about-sida/services',
        loadComponent: () =>
          import('./pages/about-sida/services/services.component').then((m) => m.ServicesComponent),
      },
      {
        path: 'about-sida/advantages',
        loadComponent: () =>
          import('./pages/about-sida/advantages/advantages.component').then((m) => m.AdvantagesComponent),
      },
      {
        path: 'about-sida/consultants',
        loadComponent: () =>
          import('./pages/about-sida/consultants/consultants.component').then((m) => m.ConsultantsComponent),
      },
      {
        path: 'about-sida/pricing',
        loadComponent: () =>
          import('./pages/about-sida/pricing/pricing.component').then((m) => m.PricingComponent),
      },
      {
        path: 'about-sida/contact',
        loadComponent: () =>
          import('./pages/about-sida/contact/contact.component').then((m) => m.ContactComponent),
      },
    ],
  },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    data: { roles: ['admin', 'manager', 'staff'] },
    canActivate: [RoleGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pages/admin-home/admin-home.component').then((m) => m.AdminHomeComponent),
      },
      { path: 'schools', component: AdminComponent },
      { path: 'school-lessons', component: AdminSchoolLessonsComponent },
      { path: 'school-rooms', component: AdminSchoolRoomsComponent },
      { path: 'school-fees', component: AdminSchoolFeesComponent },
      { path: 'school-notes', component: AdminSchoolNotesComponent },
      {
        path: 'school',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./pages/admin-school-workspace/admin-school-workspace.component').then(
            (m) => m.AdminSchoolWorkspaceComponent,
          ),
      },
      {
        path: 'school-content',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./pages/admin-school-content/admin-school-content.component').then(
            (m) => m.AdminSchoolContentComponent,
          ),
      },
      {
        path: 'school-quotes',
        loadComponent: () =>
          import('./pages/admin-school-quotes/admin-school-quotes.component').then(
            (m) => m.AdminSchoolQuotesComponent,
          ),
      },
      {
        path: 'school-quote-image',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./pages/admin-school-quote-image/admin-school-quote-image.component').then(
            (m) => m.AdminSchoolQuoteImageComponent,
          ),
      },
      {
        path: 'school-library',
        loadComponent: () =>
          import('./pages/admin-school-library/admin-school-library.component').then(
            (m) => m.AdminSchoolLibraryComponent,
          ),
      },
      {
        path: 'school-photos',
        loadComponent: () =>
          import('./pages/admin-school-photos/admin-school-photos.component').then(
            (m) => m.AdminSchoolPhotosComponent,
          ),
      },
      {
        path: 'student-applications',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./pages/admin-student-applications/admin-student-applications.component').then(
            (m) => m.AdminStudentApplicationsComponent,
          ),
      },
      {
        path: 'reviews',
        // 主顾问 (staff) review school page changes too; the server decides what each account may see and publish.
        data: { roles: ['admin', 'manager', 'staff'] },
        canActivate: [RoleGuard],
        loadComponent: () =>
          import('./pages/admin-content-reviews/admin-content-reviews.component').then(
            (m) => m.AdminContentReviewsComponent,
          ),
      },
      {
        path: 'wechat-settings',
        // 微信小程序密钥 (2026-12-04): the owner only.
        data: { roles: ['admin'] },
        canActivate: [RoleGuard],
        loadComponent: () =>
          import('./pages/admin-wechat-settings/admin-wechat-settings.component').then((m) => m.AdminWeChatSettingsComponent),
      },
      {
        path: 'finance-import',
        data: { roles: ['admin'] },
        canActivate: [RoleGuard],
        loadComponent: () =>
          import('./pages/admin-finance-import/admin-finance-import.component').then((m) => m.AdminFinanceImportComponent),
      },
      {
        path: 'anomalies',
        loadComponent: () =>
          import('./pages/admin-anomalies/admin-anomalies.component').then((m) => m.AdminAnomaliesComponent),
      },
      {
        path: 'finance-overview',
        data: { roles: ['admin', 'manager'] },
        canActivate: [RoleGuard],
        loadComponent: () =>
          import('./pages/admin-finance-overview/admin-finance-overview.component').then((m) => m.AdminFinanceOverviewComponent),
      },
      {
        path: 'commission-accounts',
        loadComponent: () =>
          import('./pages/admin-commission-accounts/admin-commission-accounts.component').then((m) => m.AdminCommissionAccountsComponent),
      },
      {
        path: 'balances',
        data: { roles: ['admin', 'manager'] },
        canActivate: [RoleGuard],
        loadComponent: () =>
          import('./pages/admin-balances/admin-balances.component').then((m) => m.AdminBalancesComponent),
      },
      {
        path: 'payroll',
        loadComponent: () =>
          import('./pages/admin-payroll/admin-payroll.component').then((m) => m.AdminPayrollComponent),
      },
      {
        path: 'finance-rules',
        data: { roles: ['admin', 'manager'] },
        canActivate: [RoleGuard],
        loadComponent: () =>
          import('./pages/admin-finance-rules/admin-finance-rules.component').then((m) => m.AdminFinanceRulesComponent),
      },
      {
        path: 'online-orders',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./pages/admin-online-orders/admin-online-orders.component').then((m) => m.AdminOnlineOrdersComponent),
      },
      {
        path: 'students',
        loadComponent: () =>
          import('./pages/admin-students/admin-students.component').then((m) => m.AdminStudentsComponent),
      },
      {
        path: 'ledger',
        loadComponent: () =>
          import('./pages/admin-ledger/admin-ledger.component').then((m) => m.AdminLedgerComponent),
      },
      {
        path: 'referrals',
        loadComponent: () =>
          import('./pages/admin-referrals/admin-referrals.component').then((m) => m.AdminReferralsComponent),
      },
      {
        path: 'referral-agents',
        loadComponent: () =>
          import('./pages/admin-referral-agents/admin-referral-agents.component').then((m) => m.AdminReferralAgentsComponent),
      },
      {
        path: 'arrivals',
        loadComponent: () =>
          import('./pages/admin-arrivals/admin-arrivals.component').then((m) => m.AdminArrivalsComponent),
      },
      {
        path: 'performance',
        loadComponent: () =>
          import('./pages/admin-performance/admin-performance.component').then((m) => m.AdminPerformanceComponent),
      },
      {
        path: 'receiving-accounts',
        data: { roles: ['admin', 'manager'] },
        canActivate: [RoleGuard],
        loadComponent: () =>
          import('./pages/admin-receiving-accounts/admin-receiving-accounts.component').then(
            (m) => m.AdminReceivingAccountsComponent,
          ),
      },
      {
        path: 'commission-policies',
        data: { roles: ['admin', 'manager'] },
        canActivate: [RoleGuard],
        loadComponent: () =>
          import('./pages/admin-commission-policies/admin-commission-policies.component').then(
            (m) => m.AdminCommissionPoliciesComponent,
          ),
      },
      {
        path: 'invitations',
        loadComponent: () =>
          import('./pages/invitation-management/invitation-management.component').then(
            (m) => m.InvitationManagementComponent,
          ),
      },
      {
        path: 'staff-permissions',
        data: { roles: ['admin', 'manager'] },
        canActivate: [RoleGuard],
        loadComponent: () =>
          import('./pages/admin-staff-permissions/admin-staff-permissions.component').then(
            (m) => m.AdminStaffPermissionsComponent,
          ),
      },
    ],
  },
  {
    // 学生专属链接 (user decision 2026-12-02): no account; not prerendered, not in the sitemap, noindex.
    path: 'my-study/:token',
    loadComponent: () => import('./pages/student-link/student-link.component').then((m) => m.StudentLinkComponent),
  },
  {
    // 代理中心 (user decisions 2026-12-04): agency accounts see their own students and 返佣 here, never the employee backend.
    path: 'agent',
    data: { role: 'agent' },
    canActivate: [RoleGuard],
    loadComponent: () => import('./pages/agent-portal/agent-portal.component').then((m) => m.AgentPortalComponent),
  },
  {
    path: 'student',
    data: { role: 'student' },
    canActivate: [RoleGuard],
    loadComponent: () =>
      import('./pages/student-portal/student-portal.component').then((m) => m.StudentPortalComponent),
  },
  {
    // 学生看到的样子 (2026-12-04): an employee's read-only view of one order as its student sees it, opened from the order window.
    path: 'student-preview/:id',
    data: { roles: ['admin', 'manager', 'staff'], preview: true },
    canActivate: [RoleGuard],
    loadComponent: () =>
      import('./pages/student-portal/student-portal.component').then((m) => m.StudentPortalComponent),
  },
  { path: '**', redirectTo: '' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule],
})
export class AppRoutingModule {}

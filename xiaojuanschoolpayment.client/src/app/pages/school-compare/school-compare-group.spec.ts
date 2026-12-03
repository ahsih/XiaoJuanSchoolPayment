// 多人 in the cross-school price comparison: several students (a family, friends) on one sheet, priced by each
// school's own quote in its 多人 mode, which the page shows as that school's calculator. After the shared setup the
// comparison must equal the same students on the school's page; changes made in a school's calculator flow into the
// sheet, and only a change of the shared setup resets the course and room rows.
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../services/school-content.service';
import { SchoolQuoteAccessService } from '../../../services/school-quote-access.service';
import { SchoolService } from '../../../services/school.service';
import { AnjSchoolPageComponent } from '../philippines/anj-school/anj-school-page.component';
import { BCebuSchoolPageComponent } from '../philippines/bcebu-school/bcebu-school-page.component';
import { BeciCitySchoolComponent } from '../philippines/beci-school/beci-city-school.component';
import { BeciEopSchoolComponent } from '../philippines/beci-school/beci-eop-school.component';
import { BeciSpartaSchoolComponent } from '../philippines/beci-school/beci-sparta-school.component';
import { BtesSchoolComponent } from '../philippines/btes-school/btes-school.component';
import { CboaSchoolPageComponent } from '../philippines/cebu-blue-ocean-school/cboa-school-page.component';
import { CellaPremiumSchoolComponent } from '../philippines/cella-premium-school/cella-premium-school.component';
import { CellaUniSpartaSchoolComponent } from '../philippines/cella-uni-sparta-school/cella-uni-sparta-school.component';
import { CgBaniladSchoolPageComponent } from '../philippines/cg-banilad-school/cg-banilad-school-page.component';
import { CgSpartaSchoolPageComponent } from '../philippines/cg-sparta-school/cg-sparta-school-page.component';
import { CiaSchoolComponent } from '../philippines/cia-school/cia-school.component';
import { CipSchoolPageComponent } from '../philippines/cip-school/cip-school-page.component';
import { CpiSchoolPageComponent } from '../philippines/cpi-school/cpi-school-page.component';
import { CpilsSchoolPageComponent } from '../philippines/cpils-school/cpils-school-page.component';
import { ElsaSchoolPageComponent } from '../philippines/elsa-school/elsa-school-page.component';
import { EvSchoolPageComponent } from '../philippines/ev-school/ev-school-page.component';
import { FellaFirstCampusSchoolComponent } from '../philippines/fella-school/fella-first-campus-school.component';
import { FellaSecondCampusSchoolComponent } from '../philippines/fella-school/fella-second-campus-school.component';
import { GeniusSchoolPageComponent } from '../philippines/genius-school/genius-school-page.component';
import { GitcCebuSchoolComponent } from '../philippines/gitc-school/gitc-cebu-school.component';
import { GlcSchoolPageComponent } from '../philippines/glc-school/glc-school-page.component';
import { HanaSchoolPageComponent } from '../philippines/hana-school/hana-school-page.component';
import { HelpSchoolPageComponent } from '../philippines/help-school/help-school-page.component';
import { IbreezeSchoolPageComponent } from '../philippines/ibreeze-school/ibreeze-school-page.component';
import { IclSchoolComponent } from '../philippines/icl-school/icl-school.component';
import { ImsSchoolPageComponent } from '../philippines/ims-school/ims-school-page.component';
import { IuSchoolComponent } from '../philippines/iu-school/iu-school.component';
import { JicChallengerSchoolComponent } from '../philippines/jic-school/jic-challenger-school.component';
import { JicPremiumSchoolComponent } from '../philippines/jic-school/jic-premium-school.component';
import { LaMerSchoolPageComponent } from '../philippines/la-mer-school/la-mer-school-page.component';
import { MonolSchoolPageComponent } from '../philippines/monol-school/monol-school-page.component';
import { MonolSpartaSchoolPageComponent } from '../philippines/monol-sparta-school/monol-sparta-school-page.component';
import { PhilinterSchoolPageComponent } from '../philippines/philinter-school/philinter-school-page.component';
import { PinesSchoolPageComponent } from '../philippines/pines-school/pines-school-page.component';
import { QqBeachfrontSchoolComponent } from '../philippines/qq-school/qq-beachfront-school.component';
import { QqItParkSchoolComponent } from '../philippines/qq-school/qq-it-park-school.component';
import type { PhCompareStudent } from '../philippines/school-page/ph-plan-compare';
import type { PhSchoolPageComponent } from '../philippines/school-page/ph-school-page.component';
import { SmeagCapitalSchoolPageComponent } from '../philippines/smeag-capital-school/smeag-capital-school-page.component';
import { SmeagEncantoSchoolComponent } from '../philippines/smeag-encanto-school/smeag-encanto-school.component';
import { TargetSchoolPageComponent } from '../philippines/target-school/target-school-page.component';
import { WeSchoolPageComponent } from '../philippines/we-school/we-school-page.component';
import { WinningAyalaSchoolComponent } from '../philippines/winning-school/winning-ayala-school.component';
import { WinningOceanSchoolComponent } from '../philippines/winning-school/winning-ocean-school.component';
import { createCompareSchools } from './compare-schools';
import type { PhComparePlan, PhCompareSchool } from './ph-compare-school';
import { SchoolPriceComparison, type CompareAgeGroup } from './school-compare';

const rates = { usdToCny: 7, phpPerCny: 8.2, date: '2026-11-20', live: true };

const PAGES: Record<string, () => PhSchoolPageComponent> = {
  cia: () => new CiaSchoolComponent(),
  ev: () => new EvSchoolPageComponent(),
  cpils: () => new CpilsSchoolPageComponent(),
  cpi: () => new CpiSchoolPageComponent(),
  'cg-banilad': () => new CgBaniladSchoolPageComponent(),
  ibreeze: () => new IbreezeSchoolPageComponent(),
  pines: () => new PinesSchoolPageComponent(),
  monol: () => new MonolSchoolPageComponent(),
  'la-mer': () => new LaMerSchoolPageComponent(),
  'cg-sparta': () => new CgSpartaSchoolPageComponent(),
  bcebu: () => new BCebuSchoolPageComponent(),
  btes: () => new BtesSchoolComponent(),
  cboa: () => new CboaSchoolPageComponent(),
  'cella-uni': () => new CellaUniSpartaSchoolComponent(),
  'cella-premium': () => new CellaPremiumSchoolComponent(),
  elsa: () => new ElsaSchoolPageComponent(),
  'fella-first': () => new FellaFirstCampusSchoolComponent(),
  'fella-second': () => new FellaSecondCampusSchoolComponent(),
  genius: () => new GeniusSchoolPageComponent(),
  'gitc-cebu': () => new GitcCebuSchoolComponent(),
  glc: () => new GlcSchoolPageComponent(),
  icl: () => new IclSchoolComponent(),
  ims: () => new ImsSchoolPageComponent(),
  iu: () => new IuSchoolComponent(),
  philinter: () => new PhilinterSchoolPageComponent(),
  'qq-it-park': () => new QqItParkSchoolComponent(),
  'qq-beachfront': () => new QqBeachfrontSchoolComponent(),
  'smeag-capital': () => new SmeagCapitalSchoolPageComponent(),
  'smeag-encanto': () => new SmeagEncantoSchoolComponent(),
  target: () => new TargetSchoolPageComponent(),
  'winning-ayala': () => new WinningAyalaSchoolComponent(),
  'winning-ocean': () => new WinningOceanSchoolComponent(),
  'monol-sparta': () => new MonolSpartaSchoolPageComponent(),
  anj: () => new AnjSchoolPageComponent(),
  'beci-eop': () => new BeciEopSchoolComponent(),
  'beci-sparta': () => new BeciSpartaSchoolComponent(),
  'beci-city': () => new BeciCitySchoolComponent(),
  'jic-challenger': () => new JicChallengerSchoolComponent(),
  'jic-premium': () => new JicPremiumSchoolComponent(),
  cip: () => new CipSchoolPageComponent(),
  'help-clark': () => new HelpSchoolPageComponent(),
  hana: () => new HanaSchoolPageComponent(),
  we: () => new WeSchoolPageComponent(),
};

const GROUPS: CompareAgeGroup[][] = [['adult', 'adult'], ['adult', 'minor'], ['adult', 'adult', 'minor']];

/** A comparison of one school for these people, 4 weeks from 2027-03-07. */
function groupComparison(id: string, ages: CompareAgeGroup[]) {
  const source = createCompareSchools().find(item => item.school.id === id)!;
  const comparison = new SchoolPriceComparison(() => [source.school], () => rates);
  comparison.start([id]);
  comparison.conditions.registrationDate = '2026-11-20';
  comparison.setStartDate('2027-03-07');
  comparison.setWeeks(4);
  comparison.setPeople(ages.length);
  ages.forEach((age, index) => comparison.setPersonAge(index, age));
  const selection = comparison.selections[0];
  const plan = selection.plan as PhComparePlan<PhCompareStudent>;
  return { comparison, school: source.school as PhCompareSchool<PhCompareStudent>, selection, plan, quote: plan.groupQuote! };
}

describe('多人 in the cross-school price comparison', () => {
  const providers = () => TestBed.configureTestingModule({ providers: [
    provideHttpClient(),
    provideHttpClientTesting(),
    { provide: SchoolService, useValue: { getSchools: () => of([]) } },
    { provide: SchoolContentService, useValue: { getPublished: () => of(null) } },
    { provide: SchoolQuoteAccessService, useValue: { pageAccess: () => of({ employeeOnly: false, visible: true }) } },
    { provide: ExchangeRateService, useValue: { getLatestCnyRates: () => of({ date: chinaToday(), usdToCny: 7, phpPerCny: 8.2 }) } },
    { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
    { provide: ElementRef, useValue: new ElementRef(document.createElement('div')) },
  ] });

  it('has a page for every comparable school', () => {
    expect(createCompareSchools().map(source => source.school.id).sort()).toEqual(Object.keys(PAGES).sort());
  });

  it('equals the same students on each school page’s 多人报价', () => {
    providers();
    for (const [id, createPage] of Object.entries(PAGES)) {
      const page = TestBed.runInInjectionContext(createPage);
      let quoted = 0;
      for (const ages of GROUPS) {
        const { comparison, school, selection } = groupComparison(id, ages);
        const result = comparison.results[0];
        const text = `${id} ${ages.join('+')} ${selection.plan.courseId} ${selection.plan.roomId}`;
        // The same students on the page: the shared course, room, weeks and arrival, each with their age group.
        const quote = page.quote;
        quote.setQuoteMode('group');
        quote.studentCount = ages.length;
        ages.forEach((age, index) => {
          const student = quote.activeStudents[index] as PhCompareStudent;
          const { weeks, startDate } = comparison.conditions;
          student.quotePlan.courses = [{ id: 1, optionId: selection.plan.courseId, weeks, startDate }];
          student.quotePlan.rooms = [{ id: 2, optionId: selection.plan.roomId, weeks, startDate }];
          school.options.applyConditions(student, { ...comparison.conditions, ageGroup: age });
        });
        expect(result.error).withContext(text).toBe(quote.quoteError);
        if (result.error) continue;
        quoted++;
        expect(result.schoolTotal).withContext(text).toBeGreaterThan(0);
        expect(result.schoolTotal).withContext(text).toBe(quote.quoteUsd);
        expect(result.tuition).withContext(text).toBe(quote.tuitionForSelectedWeeks);
        expect(result.accommodation).withContext(text).toBe(quote.roomFeeForSelectedWeeks);
        expect(result.registration).withContext(text).toBe(quote.payableRegistrationFee);
        expect(result.surcharge).withContext(text).toBe(quote.seasonalSurcharge);
        expect(result.localTotal).withContext(text).toBe(quote.estimatedLocalFeeTotal);
      }
      expect(quoted).withContext(id).toBeGreaterThanOrEqual(1);
    }
  });

  it('keeps what is changed in a school’s calculator until the shared setup changes', () => {
    const { comparison, selection, quote } = groupComparison('pines', ['adult', 'minor']);
    const [parent, child] = quote.activeStudents;
    // The calculator: the child on the junior course in another room for 8 weeks.
    const otherRoom = selection.school.rooms.find(room => room.id !== selection.plan.roomId)!.id;
    child.quotePlan.courses = [{ id: 1, optionId: 'junior-family-course', weeks: 8, startDate: '2027-03-07' }];
    child.quotePlan.rooms = [{ id: 2, optionId: otherRoom, weeks: 8, startDate: '2027-03-07' }];
    const result = comparison.results[0];
    expect(result.error).toBe(quote.quoteError);
    expect(result.schoolTotal).toBe(quote.quoteUsd);
    expect(result.courseName).toContain('学生2：Junior Family Course');
    expect(result.courseName).toContain('（8周）');
    expect(comparison.sheet.conditions).toContain('周数和入学日期见各校课程');
    expect(parent.quotePlan.courses[0].optionId).toBe(selection.plan.courseId);
    // A new age group keeps the rows; a new goal puts everyone back on the shared course and room.
    comparison.setPersonAge(1, 'adult');
    expect((child as unknown as { selectedAgeGroup: string }).selectedAgeGroup).toBe('adult');
    expect(child.quotePlan.courses[0].optionId).toBe('junior-family-course');
    comparison.setGoal('ielts');
    expect(child.quotePlan.courses[0].optionId).toBe(selection.plan.courseId);
    expect(child.quotePlan.rooms[0]).toEqual(jasmine.objectContaining({ optionId: selection.plan.roomId, weeks: 4 }));
    expect(comparison.sheet.conditions).not.toContain('周数和入学日期见各校课程');
  });

  it('keeps each school’s own choices (Genius: a minor without a parent pays its fee)', () => {
    const { comparison, quote } = groupComparison('genius', ['adult', 'minor']);
    const child = quote.activeStudents[1] as PhCompareStudent & { extraChoices: Array<{ label: string; visible: boolean; value: unknown }> };
    const alone = child.extraChoices.find(choice => choice.label === '家长是否同行')!;
    expect(alone.visible).toBeTrue();
    const before = comparison.results[0].schoolTotal;
    alone.value = true;
    expect(comparison.results[0].schoolTotal).toBe(before + 100);
    comparison.setWeeks(4);
    expect(alone.value).toBeTrue();
  });

  it('switches between one student and several, the room size following the count', () => {
    const { comparison } = groupComparison('cia', ['adult', 'minor', 'minor']);
    expect(comparison.people).toBe(3);
    expect(comparison.beds).toBe(3);
    expect(comparison.conditions.group).toEqual(['adult', 'minor', 'minor']);
    comparison.setPeople(6);
    expect(comparison.beds).toBe(4);
    expect(comparison.results[0].schoolTotal).toBeGreaterThan(0);
    comparison.setPeople(1);
    expect(comparison.isGroup).toBeFalse();
    expect(comparison.conditions.group).toBeUndefined();
    expect(comparison.conditions.ageGroup).toBe('adult');
    expect(comparison.beds).toBe(2);
  });

  it('lays several students out in the sheet: heading, conditions, courses and room', () => {
    const { comparison } = groupComparison('ev', ['adult', 'adult', 'minor']);
    const sheet = comparison.sheet;
    expect(sheet.heading).toBe('宿务多人对比报价');
    expect(sheet.conditions).toBe('报价条件：3人同时报名（2位成人、1位未满18岁） · 4周 · 2027/03/07入学');
    expect(sheet.rows[0].values[0]).toContain('×3');
    expect(sheet.rows[2].values[0]).toContain('（3人）');
    expect(sheet.notes.some(note => note.startsWith('多人报价：各项费用为3位学生合计'))).toBeTrue();
  });
});

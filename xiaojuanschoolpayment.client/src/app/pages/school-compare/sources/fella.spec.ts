import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { FellaFirstCampusSchoolComponent } from '../../philippines/fella-school/fella-first-campus-school.component';
import { FellaSecondCampusSchoolComponent } from '../../philippines/fella-school/fella-second-campus-school.component';
import type { PhSchoolPageComponent } from '../../philippines/school-page/ph-school-page.component';
import { SchoolPriceComparison, type CompareConditions, type CompareSchoolSource } from '../school-compare';
import { createFellaFirstCompareSource, createFellaSecondCompareSource } from './fella';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// Each source must show exactly what its campus page quotes for the same plan.
describe('English Fella comparison sources', () => {
  const rates = { usdToCny: 7, phpPerCny: 8.2, date: '2026-11-20', live: true };
  const pageProviders = () => TestBed.configureTestingModule({ providers: [
    provideHttpClient(),
    provideHttpClientTesting(),
    { provide: SchoolService, useValue: { getSchools: () => of([]) } },
    { provide: SchoolContentService, useValue: { getPublished: () => of(null) } },

    { provide: SchoolQuoteAccessService, useValue: { pageAccess: () => of({ employeeOnly: false, visible: true }) } },
    { provide: ExchangeRateService, useValue: { getLatestCnyRates: () => of({ date: chinaToday(), usdToCny: 7, phpPerCny: 8.2 }) } },
    { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
    { provide: ElementRef, useValue: new ElementRef(document.createElement('div')) },
  ] });

  const cases: Array<{ source: () => CompareSchoolSource; page: () => PhSchoolPageComponent }> = [
    { source: createFellaFirstCompareSource, page: () => TestBed.runInInjectionContext(() => new FellaFirstCampusSchoolComponent()) },
    { source: createFellaSecondCompareSource, page: () => TestBed.runInInjectionContext(() => new FellaSecondCampusSchoolComponent()) },
  ];

  const quoteOnPage = (page: PhSchoolPageComponent, courseId: string, roomId: string, conditions: CompareConditions) => {
    const student = page.students[0];
    student.quotePlan.courses = [{ id: 1, optionId: courseId, weeks: conditions.weeks, startDate: conditions.startDate }];
    student.quotePlan.rooms = [{ id: 2, optionId: roomId, weeks: conditions.weeks, startDate: conditions.startDate }];
    student.selectedAgeGroup = conditions.ageGroup;
    student.visaType = conditions.visaType;
    if (student.selectedRegistrationDate !== undefined) student.selectedRegistrationDate = conditions.registrationDate;
    if ('pickup' in student) (student as { pickup: string }).pickup = 'none';
    return page.quote;
  };

  const scenarios: Array<{ goal: 'general' | 'ielts-guarantee' | 'speaking'; beds: number; weeks: number; start: string; visa: 'tourist30' | 'tourist59'; age: 'adult' | 'minor' }> = [
    { goal: 'general', beds: 2, weeks: 4, start: '2027-03-07', visa: 'tourist59', age: 'adult' },
    { goal: 'general', beds: 4, weeks: 2, start: '2026-11-29', visa: 'tourist30', age: 'minor' },
    { goal: 'ielts-guarantee', beds: 1, weeks: 12, start: '2027-06-13', visa: 'tourist30', age: 'adult' },
    { goal: 'speaking', beds: 3, weeks: 8, start: '2027-07-04', visa: 'tourist59', age: 'adult' },
  ];

  it('equals the page quote for the same plan', () => {
    pageProviders();
    for (const entry of cases) {
      const source = entry.source();
      const page = entry.page();
      let quoted = 0;
      for (const scenario of scenarios) {
        const comparison = new SchoolPriceComparison(() => [source.school], () => rates);
        comparison.start([source.school.id]);
        comparison.conditions.registrationDate = '2026-11-20';
        comparison.setGoal(scenario.goal);
        comparison.setBeds(scenario.beds);
        comparison.setWeeks(scenario.weeks);
        comparison.setStartDate(scenario.start);
        comparison.conditions.visaType = scenario.visa;
        comparison.conditions.ageGroup = scenario.age;
        expect(comparison.selections.length).toBe(1);
        const selection = comparison.selections[0];
        const result = comparison.results[0];
        const quote = quoteOnPage(page, selection.plan.courseId, selection.plan.roomId, comparison.conditions);
        const label = `${source.school.tag} ${JSON.stringify(scenario)}`;
        expect(result.error).withContext(label).toBe(quote.quoteError);
        if (result.error) continue;
        quoted++;
        expect(result.schoolTotal).withContext(label).toBeGreaterThan(0);
        expect(result.localTotal).withContext(label).toBeGreaterThan(0);
        expect(result.schoolTotal).withContext(label).toBe(quote.quoteUsd);
        expect(result.tuition).withContext(label).toBe(quote.tuitionForSelectedWeeks);
        expect(result.accommodation).withContext(label).toBe(quote.roomFeeForSelectedWeeks);
        expect(result.surcharge).withContext(label).toBe(quote.seasonalSurcharge);
        expect(result.localTotal).withContext(label).toBe(quote.estimatedLocalFeeTotal);
      }
      expect(quoted).withContext(source.school.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('starts from the same courses and rooms as the page without a published revision', () => {
    pageProviders();
    for (const entry of cases) {
      const { school } = entry.source();
      const page = entry.page();
      expect(school.rooms.map(room => `${room.id}:${room.fee}`).sort()).withContext(school.id)
        .toEqual(page.roomFees.map(room => `${room.id}:${room.fee}`).sort());
      expect(school.courses.map(course => course.id).sort()).withContext(school.id)
        .toEqual(page.courseFees.map(course => course.id).sort());
    }
  });

  it('only maps goals to courses the page lists', () => {
    pageProviders();
    for (const entry of cases) {
      const { school } = entry.source();
      const ids = new Set(school.courses.map(course => course.id));
      for (const goal of ['general', 'speaking', 'ielts', 'ielts-guarantee', 'toeic', 'business'] as const) {
        const mapped = school.goalCourses(goal);
        expect(mapped.ids.length).withContext(`${school.id} ${goal}`).toBeGreaterThan(0);
        for (const id of mapped.ids) expect(ids.has(id)).withContext(`${school.id} ${goal} ${id}`).toBeTrue();
      }
    }
  });
});

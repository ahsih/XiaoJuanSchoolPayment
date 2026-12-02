import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { IclSchoolComponent } from '../../philippines/icl-school/icl-school.component';
import { IuSchoolComponent } from '../../philippines/iu-school/iu-school.component';
import { createIclCompareSource, createIuCompareSource } from './iu-icl';
import type { PhSchoolPageComponent } from '../../philippines/school-page/ph-school-page.component';
import { SchoolPriceComparison, type CompareConditions } from '../school-compare';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// The comparison must show exactly what the school's own page quotes for the same plan.
describe('IU and ICL price comparison', () => {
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

  const quoteOnPage = (page: PhSchoolPageComponent, courseId: string, roomId: string, conditions: CompareConditions) => {
    const student = page.students[0];
    student.quotePlan.courses = [{ id: 1, optionId: courseId, weeks: conditions.weeks, startDate: conditions.startDate }];
    student.quotePlan.rooms = [{ id: 2, optionId: roomId, weeks: conditions.weeks, startDate: conditions.startDate }];
    student.selectedAgeGroup = conditions.ageGroup;
    student.visaType = conditions.visaType;
    if (student.selectedRegistrationDate !== undefined) student.selectedRegistrationDate = conditions.registrationDate;
    // The comparison leaves pickup out of every school's local fees.
    if ('pickup' in student) (student as { pickup: string }).pickup = 'none';
    return page.quote;
  };

  const scenarios: Array<{ goal: 'general' | 'ielts-guarantee' | 'speaking'; beds: number; weeks: number; start: string; visa: 'tourist30' | 'tourist59'; age: 'adult' | 'minor' }> = [
    { goal: 'general', beds: 2, weeks: 4, start: '2027-03-07', visa: 'tourist59', age: 'adult' },
    { goal: 'general', beds: 4, weeks: 2, start: '2026-11-29', visa: 'tourist30', age: 'minor' },
    { goal: 'ielts-guarantee', beds: 1, weeks: 12, start: '2027-06-13', visa: 'tourist30', age: 'adult' },
    { goal: 'speaking', beds: 3, weeks: 8, start: '2027-07-04', visa: 'tourist59', age: 'adult' },
  ];

  it('IU: equals its page quote for the same plan, with the page lists unchanged', () => {
    pageProviders();
    const page = TestBed.runInInjectionContext(() => new IuSchoolComponent());
    const source = createIuCompareSource();
    expect(source.school.id).toBe('iu');
    expect(source.school.courses.map(item => [item.id, item.name])).toEqual(page.courseFees.map(item => [item.id, item.name]));
    expect(source.school.rooms.map(item => [item.id, item.fee])).toEqual(page.roomFees.map(item => [item.id, item.fee]));
    let quoted = 0;
    for (const scenario of scenarios) {
      const comparison = new SchoolPriceComparison(() => [source.school], () => rates);
      comparison.start(['iu']);
      comparison.conditions.registrationDate = '2026-11-20';
      comparison.setGoal(scenario.goal);
      comparison.setBeds(scenario.beds);
      comparison.setWeeks(scenario.weeks);
      comparison.setStartDate(scenario.start);
      comparison.conditions.visaType = scenario.visa;
      comparison.conditions.ageGroup = scenario.age;
      const selection = comparison.selections[0];
      const result = comparison.results[0];
      const quote = quoteOnPage(page, selection.plan.courseId, selection.plan.roomId, comparison.conditions);
      const label = `IU ${JSON.stringify(scenario)}`;
      expect(result.error).withContext(label).toBe(quote.quoteError);
      if (result.error) continue;
      quoted++;
      expect(result.schoolTotal).withContext(label).toBeGreaterThan(0);
      expect(result.schoolTotal).withContext(label).toBe(quote.quoteUsd);
      expect(result.tuition).withContext(label).toBe(quote.tuitionForSelectedWeeks);
      expect(result.accommodation).withContext(label).toBe(quote.roomFeeForSelectedWeeks);
      expect(result.surcharge).withContext(label).toBe(quote.seasonalSurcharge);
      expect(result.localTotal).withContext(label).toBe(quote.estimatedLocalFeeTotal);
    }
    expect(quoted).withContext('IU').toBeGreaterThanOrEqual(2);
  });

  it('ICL: equals its page quote for the same plan, with the page lists unchanged', () => {
    pageProviders();
    const page = TestBed.runInInjectionContext(() => new IclSchoolComponent());
    const source = createIclCompareSource();
    expect(source.school.id).toBe('icl');
    expect(source.school.courses.map(item => [item.id, item.name])).toEqual(page.courseFees.map(item => [item.id, item.name]));
    expect(source.school.rooms.map(item => [item.id, item.fee])).toEqual(page.roomFees.map(item => [item.id, item.fee]));
    let quoted = 0;
    for (const scenario of scenarios) {
      const comparison = new SchoolPriceComparison(() => [source.school], () => rates);
      comparison.start(['icl']);
      comparison.conditions.registrationDate = '2026-11-20';
      comparison.setGoal(scenario.goal);
      comparison.setBeds(scenario.beds);
      comparison.setWeeks(scenario.weeks);
      comparison.setStartDate(scenario.start);
      comparison.conditions.visaType = scenario.visa;
      comparison.conditions.ageGroup = scenario.age;
      const selection = comparison.selections[0];
      const result = comparison.results[0];
      const quote = quoteOnPage(page, selection.plan.courseId, selection.plan.roomId, comparison.conditions);
      const label = `ICL ${JSON.stringify(scenario)}`;
      expect(result.error).withContext(label).toBe(quote.quoteError);
      if (result.error) continue;
      quoted++;
      expect(result.schoolTotal).withContext(label).toBeGreaterThan(0);
      expect(result.schoolTotal).withContext(label).toBe(quote.quoteUsd);
      expect(result.tuition).withContext(label).toBe(quote.tuitionForSelectedWeeks);
      expect(result.accommodation).withContext(label).toBe(quote.roomFeeForSelectedWeeks);
      expect(result.surcharge).withContext(label).toBe(quote.seasonalSurcharge);
      expect(result.localTotal).withContext(label).toBe(quote.estimatedLocalFeeTotal);
    }
    expect(quoted).withContext('ICL').toBeGreaterThanOrEqual(2);
  });

});

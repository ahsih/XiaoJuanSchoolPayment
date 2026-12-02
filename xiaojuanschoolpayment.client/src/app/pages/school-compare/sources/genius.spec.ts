import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { GeniusSchoolPageComponent } from '../../philippines/genius-school/genius-school-page.component';
import type { PhSchoolPageComponent } from '../../philippines/school-page/ph-school-page.component';
import { SchoolPriceComparison, type CompareConditions } from '../school-compare';
import { createGeniusCompareSource } from './genius';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// The comparison must show exactly what the genius page quotes for the same plan; it never prices anything itself.
describe('genius comparison source', () => {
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
  const createPage = (): PhSchoolPageComponent => TestBed.runInInjectionContext(() => new GeniusSchoolPageComponent());

  /** Sets the page single quote to the same plan and conditions. */
  const quoteOnPage = (page: PhSchoolPageComponent, courseId: string, roomId: string, conditions: CompareConditions) => {
    const student = page.students[0];
    student.quotePlan.courses = [{ id: 1, optionId: courseId, weeks: conditions.weeks, startDate: conditions.startDate }];
    student.quotePlan.rooms = [{ id: 2, optionId: roomId, weeks: conditions.weeks, startDate: conditions.startDate }];
    student.selectedAgeGroup = conditions.ageGroup;
    student.visaType = conditions.visaType;
    if (student.selectedRegistrationDate !== undefined) student.selectedRegistrationDate = conditions.registrationDate;
    // The comparison leaves pickup out of every school local fees.
    if (Object.getOwnPropertyDescriptor(student, 'pickup')?.writable) (student as unknown as { pickup: string }).pickup = 'none';
    return page.quote;
  };

  const scenarios: Array<{ goal: 'general' | 'ielts-guarantee' | 'speaking'; beds: number; weeks: number; start: string; visa: 'tourist30' | 'tourist59'; age: 'adult' | 'minor' }> = [
    { goal: 'general', beds: 2, weeks: 4, start: '2027-03-07', visa: 'tourist59', age: 'adult' },
    { goal: 'general', beds: 4, weeks: 2, start: '2026-11-29', visa: 'tourist30', age: 'minor' },
    { goal: 'ielts-guarantee', beds: 1, weeks: 12, start: '2027-06-13', visa: 'tourist30', age: 'adult' },
    { goal: 'speaking', beds: 3, weeks: 8, start: '2027-07-04', visa: 'tourist59', age: 'adult' },
  ];

  it('equals the page own quote for the same plan', () => {
    pageProviders();
    const page = createPage();
    let quoted = 0;
    for (const scenario of scenarios) {
      const source = createGeniusCompareSource();
      // Genius converts its dollar local fees to pesos with the pricing object's own rates; the comparison hands them over.
      const comparison = new SchoolPriceComparison(() => [source.school], () => rates);
      comparison.start([source.school.id]);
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
      const label = `${source.school.tag} ${JSON.stringify(scenario)} ${selection.plan.courseId}/${selection.plan.roomId}`;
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
    expect(quoted).toBeGreaterThanOrEqual(2);
  });

  it('starts from the same courses and rooms as the page', () => {
    pageProviders();
    const page = createPage();
    const source = createGeniusCompareSource();
    expect(source.school.rooms.map(room => `${room.id}:${room.fee}`).sort())
      .toEqual(page.roomFees.map(room => `${room.id}:${room.fee}`).sort());
    expect(source.school.courses.map(course => course.id).sort()).toEqual(page.courseFees.filter(course => !['family-kid', 'family-parent', 'family-parent-free'].includes(course.id)).map(course => course.id).sort());
  });
});

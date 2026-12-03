// Shared body of the equality specs of the Cebu comparison sources (CG Sparta, SMEAG Capital, SMEAG Encanto,
// EV La Mer): the comparison must show exactly what the school's own page quotes for the same plan.
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';
import type { PhSchoolPageComponent } from '../../philippines/school-page/ph-school-page.component';
import { SchoolPriceComparison, type CompareConditions, type CompareSchoolSource } from '../school-compare';

const rates = { usdToCny: 7, phpPerCny: 8.2, date: '2026-11-20', live: true };

const scenarios: Array<{ goal: 'general' | 'ielts-guarantee' | 'speaking'; beds: number; weeks: number; start: string; visa: 'tourist30' | 'tourist59'; age: 'adult' | 'minor' }> = [
  { goal: 'general', beds: 2, weeks: 4, start: '2027-03-07', visa: 'tourist59', age: 'adult' },
  { goal: 'general', beds: 4, weeks: 2, start: '2026-11-29', visa: 'tourist30', age: 'minor' },
  { goal: 'ielts-guarantee', beds: 1, weeks: 12, start: '2027-06-13', visa: 'tourist30', age: 'adult' },
  { goal: 'speaking', beds: 3, weeks: 8, start: '2027-07-04', visa: 'tourist59', age: 'adult' },
];

/** Sets the page's single quote to the same plan and conditions. */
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

export function describeCebuSource(
  label: string,
  createSource: () => CompareSchoolSource,
  createPage: () => PhSchoolPageComponent,
  /** Page courses and rooms the comparison lists (default: all of them). */
  listed: { course(id: string): boolean; room(id: string): boolean } = { course: () => true, room: () => true },
  /** More plans to compare, for a school whose seasons or age rules make the four standard ones quote too rarely. */
  extraScenarios: typeof scenarios = [],
): void {
  describe(`${label} in the cross-school price comparison`, () => {
    const providers = () => TestBed.configureTestingModule({ providers: [
      // The template's quote reads the signed-in consultant through HttpClient.
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: SchoolService, useValue: { getSchools: () => of([]) } },
      { provide: SchoolContentService, useValue: { getPublished: () => of(null) } },
      { provide: SchoolQuoteAccessService, useValue: { pageAccess: () => of({ employeeOnly: false, visible: true }) } },
      { provide: ExchangeRateService, useValue: { getLatestCnyRates: () => of({ date: chinaToday(), usdToCny: 7, phpPerCny: 8.2 }) } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
      { provide: ElementRef, useValue: new ElementRef(document.createElement('div')) },
    ] });

    it('equals the school page’s own quote for the same plan', () => {
      providers();
      const page = createPage();
      const source = createSource();
      let quoted = 0;
      for (const scenario of [...scenarios, ...extraScenarios]) {
        const comparison = new SchoolPriceComparison(() => [source.school], () => rates);
        comparison.start([source.school.id]);
        comparison.conditions.registrationDate = '2026-11-20';
        comparison.setStartDate('2027-03-07');
        expect(comparison.selections.length).toBe(1);
        comparison.setGoal(scenario.goal);
        comparison.setBeds(scenario.beds);
        comparison.setWeeks(scenario.weeks);
        comparison.setStartDate(scenario.start);
        comparison.conditions.visaType = scenario.visa;
        comparison.conditions.ageGroup = scenario.age;
        const selection = comparison.selections[0];
        const result = comparison.results[0];
        const quote = quoteOnPage(page, selection.plan.courseId, selection.plan.roomId, comparison.conditions);
        const text = `${selection.school.tag} ${JSON.stringify(scenario)} ${selection.plan.courseId}/${selection.plan.roomId}`;
        expect(result.error).withContext(text).toBe(quote.quoteError);
        if (result.error) continue;
        quoted++;
        expect(result.schoolTotal).withContext(text).toBeGreaterThan(0);
        expect(result.localTotal).withContext(text).toBeGreaterThan(0);
        expect(result.schoolTotal).withContext(text).toBe(quote.quoteUsd);
        expect(result.tuition).withContext(text).toBe(quote.tuitionForSelectedWeeks);
        expect(result.accommodation).withContext(text).toBe(quote.roomFeeForSelectedWeeks);
        expect(result.surcharge).withContext(text).toBe(quote.seasonalSurcharge);
        expect(result.localTotal).withContext(text).toBe(quote.estimatedLocalFeeTotal);
      }
      expect(quoted).toBeGreaterThanOrEqual(2);
    });

    it('starts from the same courses and rooms as the page without a published revision', () => {
      providers();
      const page = createPage();
      const source = createSource();
      expect(source.school.rooms.map(room => `${room.id}:${room.fee}`).sort())
        .toEqual(page.roomFees.filter(room => listed.room(room.id)).map(room => `${room.id}:${room.fee}`).sort());
      expect(source.school.courses.map(course => course.id).sort())
        .toEqual(page.courseFees.filter(course => listed.course(course.id)).map(course => course.id).sort());
    });
  });
}

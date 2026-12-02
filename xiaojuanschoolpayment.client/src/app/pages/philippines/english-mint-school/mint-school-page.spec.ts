import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { cloneMintContentConfig, createDefaultMintContentConfig } from './mint-content-config';
import { MINT_FAMILY_ROOM_ID } from './mint-page-quote';
import { MintSchoolPageComponent } from './mint-school-page.component';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// English MINT on the shared Philippine school template (2026-11-30). Amounts are worked out by hand from the school's
// price list (course and room rows by weeks), its 4–24-week local fee table and the family guide of 2026-11-25
// (docs/mint-family-source-2026-11-26.md).
describe('English MINT page on the shared template', () => {
  let page: MintSchoolPageComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: SchoolService, useValue: { getSchools: () => of([]) } },
      { provide: SchoolContentService, useValue: { getPublished: () => of(null) } },
      { provide: SchoolQuoteAccessService, useValue: { pageAccess: () => of({ employeeOnly: false, visible: true }) } },
      { provide: ExchangeRateService, useValue: { getLatestCnyRates: () => of({ date: chinaToday(), usdToCny: 7, phpPerCny: 8.2 }) } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null }, data: {} } } },
      { provide: ElementRef, useValue: new ElementRef(document.createElement('div')) },
    ] });
    page = TestBed.runInInjectionContext(() => new MintSchoolPageComponent());
    page.selectedStartDate = '2027-03-07';
  });

  const student = () => page.students[0];
  const localTotal = () => page.estimatedLocalFees.reduce((sum, fee) => sum + fee.total, 0);
  const pickFamily = (courseId: string, start: string, weeks: number) => {
    page.selectedStartDate = start;
    page.selectedWeeks = weeks;
    page.selectedCourseId = courseId;
    student().planOptionChanged();
  };

  it('single 4 weeks: Lite ESL in a Deluxe Twin with the 4-week local fee row', () => {
    expect(page.selectedCourseId).toBe('lite-esl');
    expect(page.selectedRoomId).toBe('deluxe-twin');
    expect(student().tuition).toBe(850);
    expect(student().accommodation).toBe(950);
    // 100 + 850 + 950
    expect(page.quote.quoteUsd).toBe(1900);
    expect(localTotal()).toBe(22800);
    expect(student().quoteError).toBe('');
  });

  it('single 12 weeks: Adult ESL in a Premium Single matches the price list and the 12-week fee row', () => {
    page.selectedCourseId = 'adult-esl';
    page.selectedRoomId = 'premium-single';
    page.selectedWeeks = 12;
    expect(student().tuition).toBe(2850);
    expect(student().accommodation).toBe(4050);
    expect(page.quote.quoteUsd).toBe(7000);
    expect(localTotal()).toBe(52350);
  });

  it('single 8 weeks charges ACR I-Card with the first extension; 6 weeks is not quoted', () => {
    page.selectedWeeks = 8;
    expect(localTotal()).toBe(38940);
    expect(page.estimatedLocalFees.find(fee => fee.item === 'ACR I-Card')?.total).toBe(4000);
    page.selectedWeeks = 6;
    expect(student().quoteError).toContain('4、8、12、16、20、24周');
  });

  it('group of two: Speaking Master 8 weeks Premium Twin and Junior ESL 4 weeks Deluxe Single', () => {
    page.setQuoteMode('group');
    page.studentCount = 2;
    const [first, second] = page.activeStudents;
    first.quotePlan.setStayWeeks(8);
    first.quotePlan.courses.forEach(row => row.optionId = 'speaking-master');
    first.quotePlan.rooms.forEach(row => row.optionId = 'premium-twin');
    second.quotePlan.setStayWeeks(4);
    second.quotePlan.courses.forEach(row => row.optionId = 'junior-esl');
    second.quotePlan.rooms.forEach(row => row.optionId = 'deluxe-single');
    // 100 + 1,800 + 2,000 and 100 + 1,250 + 1,200
    expect(first.quoteUsd).toBe(3900);
    expect(second.quoteUsd).toBe(2550);
    expect(page.quote.quoteUsd).toBe(6450);
  });

  it('family 1 parent + 1 child, 2 weeks: the whole-family package with its own room and no extra fees', () => {
    pickFamily('family-one-one', '2026-12-06', 2);
    expect(student().quotePlan.rooms.every(row => row.optionId === MINT_FAMILY_ROOM_ID)).toBeTrue();
    expect(student().registration).toBe(0);
    expect(student().accommodation).toBe(0);
    expect(page.quote.quoteUsd).toBe(3000);
    expect(localTotal()).toBe(0);
    expect(student().quoteError).toBe('');
  });

  it('family 2 parents + 1 child, 4 weeks, one parent not studying; 6 weeks waits for the school', () => {
    pickFamily('family-two-one', '2026-12-06', 4);
    student().nonStudyingParents = 1;
    // 6,200 − 250
    expect(page.quote.quoteUsd).toBe(5950);
    page.selectedWeeks = 6;
    expect(student().quoteError).toContain('待学校确认');
  });

  it('family 2 parents + 2 children, 12 weeks, both parents not studying', () => {
    pickFamily('family-two-two', '2026-12-06', 12);
    student().nonStudyingParents = 2;
    // 30,000 − 2 × 500; 2026/12/06–2027/02/27 fits the program period
    expect(page.quote.quoteUsd).toBe(29000);
    expect(student().quoteError).toBe('');
  });

  it('family stays must fit 2026/12/01–2027/02/28', () => {
    pickFamily('family-one-two', '2027-02-14', 4);
    expect(student().quoteError).toContain('2026年12月1日至2027年2月28日');
  });

  it('older saved documents get the family groups', () => {
    const old = createDefaultMintContentConfig();
    old.courses = old.courses.filter(course => !course.id.startsWith('family-'));
    expect(cloneMintContentConfig(old).courses.filter(course => course.id.startsWith('family-')).length).toBe(4);
  });
});

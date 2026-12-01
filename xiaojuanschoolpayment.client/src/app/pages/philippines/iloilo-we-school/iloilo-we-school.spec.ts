import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';
import { SchoolService } from '../../../../services/school.service';
import { IloiloWeSchoolComponent } from './iloilo-we-school.component';
import { cloneWeIloiloContentConfig, createDefaultWeIloiloContentConfig, isWeIloiloContentConfig } from './we-iloilo-content-config';
import { weIloiloIeltsTests } from './we-iloilo-page-quote';

// WE Academy Iloilo on the shared Philippine school template. Every amount is the school's 2026~2027 price list
// (4–24 week package tables and the 1–3 week sheet) plus the 100-dollar registration.
describe('WE Academy Iloilo page on the shared template', () => {
  let page: IloiloWeSchoolComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      { provide: SchoolService, useValue: { getSchools: () => of([]) } },
      { provide: SchoolContentService, useValue: { getPublished: () => of(null) } },
      { provide: SchoolQuoteAccessService, useValue: { pageAccess: () => of({ employeeOnly: false, visible: true }) } },
      { provide: ExchangeRateService, useValue: { getLatestCnyRates: () => of({ date: chinaToday(), usdToCny: 7, phpPerCny: 8.2 }) } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
      { provide: ElementRef, useValue: new ElementRef(document.createElement('div')) },
    ] });
    page = TestBed.runInInjectionContext(() => new IloiloWeSchoolComponent());
    page.selectedStartDate = '2027-01-03';
  });

  const student = () => page.students[0];
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item))?.total ?? 0;

  it('matches the school\'s package tables from 4 weeks', () => {
    expect(page.selectedCourseId).toBe('esl-a');
    expect(page.selectedRoomId).toBe('triple');
    // ESL A + triple, 4 weeks: 1,100 + 100 registration
    expect(page.quote.quoteUsd).toBe(1200);
    page.selectedCourseId = 'esl-b';
    page.selectedRoomId = 'single';
    page.selectedWeeks = 12;
    expect(page.quote.quoteUsd).toBe(4440 + 100);
    page.selectedCourseId = 'ielts';
    page.selectedWeeks = 24;
    expect(page.quote.quoteUsd).toBe(10800 + 100);
    expect(page.quoteImageData.headingText).toContain('24周报价');
  });

  it('matches the school\'s 1–3 week sheet', () => {
    page.selectedCourseId = 'esl-c';
    page.selectedRoomId = 'double';
    page.selectedWeeks = 2;
    expect(page.quote.quoteUsd).toBe(838.5 + 100);
    page.selectedCourseId = 'toeic';
    page.selectedRoomId = 'triple';
    page.selectedWeeks = 3;
    expect(page.quote.quoteUsd).toBe(1215 + 100);
    page.selectedCourseId = 'junior';
    page.selectedRoomId = 'single';
    page.selectedWeeks = 1;
    expect(page.quote.quoteUsd).toBe(664 + 100);
  });

  it('requires 4 IELTS weeks and counts the included official tests', () => {
    page.selectedCourseId = 'ielts';
    page.selectedWeeks = 2;
    expect(student().quoteError).toContain('须至少就读4周');
    page.selectedWeeks = 16;
    expect(student().quoteError).toBe('');
    expect(student().extraPaymentNote).toContain('2次官方雅思考试');
    expect([4, 8, 12, 16, 20, 24].map(weIloiloIeltsTests)).toEqual([0, 1, 1, 2, 2, 3]);
  });

  it('allows the guardian course only with a double or triple room and blocks the family room', () => {
    page.selectedCourseId = 'guardian';
    page.selectedRoomId = 'single';
    expect(student().quoteError).toContain('只能搭配双人间或三人间');
    page.selectedRoomId = 'double';
    page.selectedWeeks = 8;
    expect(student().quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(2080 + 100);
    page.selectedRoomId = 'family';
    expect(student().quoteError).toContain('家庭房');
  });

  it('waives registration for returning students', () => {
    student().returningStudent = true;
    expect(page.quote.quoteUsd).toBe(1100);
  });

  it('estimates visa and four-weekly local fees from the stay', () => {
    student().visaType = 'tourist30';
    expect(localFee('SSP')).toBe(6500);
    expect(localFee('E-CARD')).toBe(4500);
    expect(localFee('签证续签')).toBe(0);
    expect(localFee('维护费')).toBe(1000);
    expect(localFee('电费')).toBe(1500);
    expect(localFee('水费')).toBe(500);
    page.selectedWeeks = 12;
    expect(localFee('签证续签')).toBe(5130 + 6300);
    expect(localFee('维护费')).toBe(3000);
    student().visaType = 'tourist59';
    expect(localFee('签证续签')).toBe(6300);
    student().visaType = 'student';
    expect(localFee('SSP')).toBe(0);
  });

  it('keeps its content document valid', () => {
    const content = createDefaultWeIloiloContentConfig();
    expect(isWeIloiloContentConfig(content)).toBeTrue();
    expect(cloneWeIloiloContentConfig(content)).toEqual(content);
  });
});

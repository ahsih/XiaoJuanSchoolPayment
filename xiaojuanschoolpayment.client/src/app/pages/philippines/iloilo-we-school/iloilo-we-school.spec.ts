import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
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
      provideHttpClient(),
      provideHttpClientTesting(),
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
  /** Registration, course and room before any offer: what the school's price tables give. */
  const listed = () => student().registration + student().tuition + student().accommodation;
  const lines = () => student().paymentLines.map(line => [line.label, line.value]);
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item))?.total ?? 0;

  it('matches the school\'s package tables from 4 weeks', () => {
    expect(page.selectedCourseId).toBe('esl-a');
    expect(page.selectedRoomId).toBe('triple');
    // ESL A + triple, 4 weeks: 1,100 + 100 registration
    expect(listed()).toBe(1200);
    page.selectedCourseId = 'esl-b';
    page.selectedRoomId = 'single';
    page.selectedWeeks = 12;
    expect(listed()).toBe(4440 + 100);
    page.selectedCourseId = 'ielts';
    page.selectedWeeks = 24;
    expect(listed()).toBe(10800 + 100);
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

  it('allows the guardian course with a double, triple or family room only', () => {
    page.selectedCourseId = 'guardian';
    page.selectedRoomId = 'single';
    expect(student().quoteError).toContain('只能搭配双人间、三人间或家庭房');
    page.selectedRoomId = 'double';
    page.selectedWeeks = 8;
    expect(student().quoteError).toBe('');
    expect(listed()).toBe(2080 + 100);
    // The family room is charged per person: 580 dollars per 4 weeks each (user 2026-12-02).
    page.selectedRoomId = 'family';
    expect(student().quoteError).toBe('');
    expect(listed()).toBe(2080 + 100);
  });

  it('waives registration for returning students', () => {
    student().returningStudent = true;
    expect(listed()).toBe(1100);
  });

  it('estimates visa and four-weekly local fees from the stay', () => {
    student().visaType = 'tourist30';
    // SSP 7,500 from 2026-09-01 (school notice)
    expect(localFee('SSP')).toBe(7500);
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

  it('offers 不住宿舍 in the calculator only, with the school\'s 25% course-only charge', () => {
    // The calculator lists it; the page's room price list does not, before or after content is applied.
    expect(student().quotePlan.options('room').map(option => option.id)).toContain('no-dorm');
    const listedRooms = () => page.roomRateGroups.flatMap(group => group.rooms).map(room => room.id);
    expect(listedRooms()).not.toContain('no-dorm');
    page['applyContentConfig'](createDefaultWeIloiloContentConfig());
    expect(listedRooms()).toEqual(['single', 'double', 'triple', 'family']);
    // ESL A course only, 4 weeks: 100 + 570 + 25% of 570, less 思达启航 10% of the 570 (ESL A has no school offer)
    page.selectedRoomId = 'no-dorm';
    expect(student().quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(755.5);
    expect(student().paymentLines.map(line => line.value)).toEqual([142.5, -57]);
    // ESL C course only, 12 weeks from 2027-01-03: 100 + 2,130 + 532.5 − 213 (10%) − 7 × 50 − 5 × 62.5 (school offer)
    page.selectedCourseId = 'esl-c';
    page.selectedWeeks = 12;
    expect(page.quote.quoteUsd).toBe(1887);
    // No dormitory water or electricity; maintenance stays.
    expect(localFee('维护费')).toBe(3000);
    expect(localFee('电费')).toBe(0);
    expect(localFee('水费')).toBe(0);
    // The guardian course still needs a double, triple or family room.
    page.selectedCourseId = 'guardian';
    expect(student().quoteError).toContain('只能搭配双人间、三人间或家庭房');
  });

  it('keeps dormitory and course-only weeks out of one quote', () => {
    page.selectedWeeks = 8;
    student().quotePlan.splitStay('room');
    student().quotePlan.rooms[1].optionId = 'no-dorm';
    expect(student().quoteError).toContain('不能同时有住宿舍和不住宿舍');
    expect(student().paymentLines).toEqual([]);
  });

  it('takes the school offer per study week and 思达启航 10% of course and room, stacked', () => {
    page.selectedCourseId = 'esl-b';
    page.selectedRoomId = 'double';
    // 4 weeks in the 2027 off-season: 100 + 1,240 − 124 − 4 × 62.5
    page.selectedStartDate = '2027-03-07';
    expect(page.quote.quoteUsd).toBe(966);
    expect(lines()).toEqual([['思达启航折扣', -124], ['学校2027淡季优惠', -250]]);
    // 6 weeks take the weekly average: 6 × 62.5 = 375
    page.selectedWeeks = 6;
    expect(page.quote.quoteUsd).toBe(100 + 1860 - 186 - 375);
    // Under 4 weeks: neither offer
    page.selectedWeeks = 3;
    expect(page.quote.quoteUsd).toBe(100 + 1116);
    expect(lines()).toEqual([]);
    // ESL A: 思达启航 10% only
    page.selectedCourseId = 'esl-a';
    page.selectedWeeks = 4;
    expect(page.quote.quoteUsd).toBe(100 + 1150 - 115);
    // 12 weeks from 2027-01-03 cross from the first peak (7 weeks × 50) into the off-season (5 weeks × 62.5)
    page.selectedCourseId = 'esl-b';
    page.selectedRoomId = 'single';
    page.selectedStartDate = '2027-01-03';
    page.selectedWeeks = 12;
    expect(lines()).toEqual([['思达启航折扣', -444], ['学校第一旺季优惠', -350], ['学校2027淡季优惠', -312.5]]);
    expect(page.quote.quoteUsd).toBe(3433.5);
    // The 2026 off-season runs into the first peak on 2026-12-28: 2 × 62.5 + 2 × 50
    page.selectedRoomId = 'double';
    page.selectedWeeks = 4;
    page.selectedStartDate = '2026-12-13';
    expect(page.quote.quoteUsd).toBe(100 + 1240 - 124 - 225);
    // The offers end with the second peak's last study week, 2027-08-16: 2 × 37.5
    page.selectedStartDate = '2027-08-08';
    expect(page.quote.quoteUsd).toBe(100 + 1240 - 124 - 75);
    // When the first peak's 30 places are gone the rule is disabled and only 思达启航 10% is left.
    page.selectedStartDate = '2027-01-03';
    expect(page.quote.quoteUsd).toBe(100 + 1240 - 124 - 200);
    page.promotions.find(rule => rule.id === 'we-iloilo-first-peak-2027')!.enabled = false;
    expect(page.quote.quoteUsd).toBe(100 + 1240 - 124);
  });

  it('quotes a parent and child sharing the family room, each paying the per-person room fee', () => {
    page.quote.setQuoteMode('group');
    page.studentCount = 2;
    const [parent, child] = page.activeStudents;
    const plan = (member: typeof parent, courseId: string) => {
      member.quotePlan.courses[0].optionId = courseId;
      member.quotePlan.rooms[0].optionId = 'family';
      member.quotePlan.setStayStart('2027-03-07');
      member.quotePlan.setStayWeeks(8);
    };
    plan(parent, 'guardian');
    plan(child, 'junior');
    expect(page.quote.quoteError).toBe('');
    // Parent: 100 + (460 + 580) × 2 − 10%; the guardian course has no school offer.
    expect(parent.quoteUsd).toBe(100 + 2080 - 208);
    // Child: 100 + (840 + 580) × 2 − 10% − 8 × 62.5
    expect(child.quoteUsd).toBe(100 + 2840 - 284 - 500);
    expect(page.quote.quoteUsd).toBe(1972 + 2156);
  });

  it('shows each offer card until its last study week has passed', () => {
    const titles = () => page.visibleOffers.map(card => card.title);
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(new Date(2026, 11, 2));
      expect(titles()).toEqual(['思达启航折扣', '学校2026淡季优惠', '学校第一旺季优惠', '学校2027淡季优惠', '学校第二旺季优惠']);
      jasmine.clock().mockDate(new Date(2027, 2, 1));
      expect(titles()).toEqual(['思达启航折扣', '学校2027淡季优惠', '学校第二旺季优惠']);
      jasmine.clock().mockDate(new Date(2027, 7, 23));
      expect(titles()).toEqual(['思达启航折扣']);
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('keeps its content document valid', () => {
    const content = createDefaultWeIloiloContentConfig();
    expect(isWeIloiloContentConfig(content)).toBeTrue();
    expect(cloneWeIloiloContentConfig(content)).toEqual(content);
  });
});

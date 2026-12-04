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
import { mintClock } from './mint-pricing';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// English MINT on the shared Philippine school template (2026-11-30). Amounts are worked out by hand from the school's
// price list (course and room rows by weeks), its 4–24-week local fee table and the family guide of 2026-11-25
// (docs/mint-family-source-2026-11-26.md).
describe('English MINT page on the shared template', () => {
  let page: MintSchoolPageComponent;
  const realToday = mintClock.today;
  // Registered on or after 2027-01-01 unless a test says otherwise, so the 思达启航 9折 (to 2026-12-31) is off.
  beforeEach(() => { mintClock.today = () => '2027-01-05'; });
  afterEach(() => { mintClock.today = realToday; });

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
    // The Sunday after the 2027 first-half offer's last arrival, so these quotes show the plain price list.
    page.selectedStartDate = '2027-06-20';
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

  // 2027 first-half offer (school poster 2026-12-04): entry 2027/01/04–06/18, i.e. Sunday arrivals 01/03–06/13.
  it('2027 offer: Lite ESL in a Deluxe Twin, 4 weeks from 2027-01-03, gets the base and the twin amounts', () => {
    page.selectedStartDate = '2027-01-03';
    // 100 + 850 + 950 − 300 − 100
    expect(page.quote.quoteUsd).toBe(1500);
    expect(student().paymentLines.map(line => line.value)).toEqual([-300, -100]);
    expect(localTotal()).toBe(22800);
    const image = JSON.stringify(page.quote.quoteImageData);
    expect(image).toContain('2027上半年优惠');
    expect(image).toContain('标准双人间额外减免');
    expect(image).toContain('1,500');
    expect(image).not.toContain('学校当前没有另行公布的优惠');
  });

  it('2027 offer: Adult ESL in a Premium Single, 12 weeks, gets the base amount only', () => {
    page.selectedStartDate = '2027-03-07';
    page.selectedCourseId = 'adult-esl';
    page.selectedRoomId = 'premium-single';
    page.selectedWeeks = 12;
    // 100 + 2,850 + 4,050 − 900
    expect(page.quote.quoteUsd).toBe(6100);
    expect(localTotal()).toBe(52350);
  });

  it('2027 offer: a mixed stay counts only its Deluxe Twin weeks for the twin amount', () => {
    page.selectedStartDate = '2027-03-07';
    page.selectedWeeks = 12;
    const plan = student().quotePlan;
    plan.rooms = [
      { id: 90, optionId: 'deluxe-twin', weeks: 4, startDate: '2027-03-07' },
      { id: 91, optionId: 'premium-twin', weeks: 8, startDate: '2027-04-04' },
    ];
    expect(student().quoteError).toBe('');
    // 100 + 2,550 + 950 + 2,000 − 900 (12 course weeks) − 100 (4 twin weeks)
    expect(page.quote.quoteUsd).toBe(4600);
    expect(student().paymentLines.map(line => line.value)).toEqual([-900, -100]);
  });

  it('2027 offer: Speaking Master in a Deluxe Twin, 24 weeks from the last arrival 2027-06-13', () => {
    page.selectedStartDate = '2027-06-13';
    page.selectedCourseId = 'speaking-master';
    page.selectedWeeks = 24;
    // 100 + 5,400 + 5,700 − 1,800 − 600
    expect(page.quote.quoteUsd).toBe(8800);
  });

  it('2027 offer: not before 2027-01-03, not for Junior ESL, not when the rule is switched off', () => {
    page.selectedStartDate = '2026-12-27';
    expect(page.quote.quoteUsd).toBe(1900);
    page.selectedStartDate = '2027-03-07';
    page.selectedCourseId = 'junior-esl';
    // 100 + 1,250 + 950
    expect(page.quote.quoteUsd).toBe(2300);
    page.selectedCourseId = 'lite-esl';
    page.promotions = page.promotions.map(rule => ({ ...rule, enabled: false }));
    expect(page.quote.quoteUsd).toBe(1900);
  });

  it('2027 offer in a group: each student by their own weeks', () => {
    page.selectedStartDate = '2027-03-07';
    page.setQuoteMode('group');
    page.studentCount = 2;
    const [first, second] = page.activeStudents;
    first.quotePlan.setStayWeeks(8);
    first.quotePlan.courses.forEach(row => row.optionId = 'speaking-master');
    first.quotePlan.rooms.forEach(row => row.optionId = 'premium-twin');
    second.quotePlan.setStayStart('2027-03-07');
    second.quotePlan.setStayWeeks(4);
    // 100 + 1,800 + 2,000 − 600 and 100 + 850 + 950 − 300 − 100
    expect(first.quoteUsd).toBe(3300);
    expect(second.quoteUsd).toBe(1500);
  });

  it('older saved documents get the 2027 offer rules and lose the old no-offer note', () => {
    const old = createDefaultMintContentConfig();
    old.quoteSettings.promotions = [];
    old.quoteImageSettings.paymentNotes.promotion = '学校当前没有另行公布的优惠。';
    const upgraded = cloneMintContentConfig(old);
    expect(upgraded.quoteSettings.promotions.map(rule => rule.id)).toEqual(['mint-sida-90', 'mint-2027h1-base', 'mint-2027h1-deluxe-twin']);
    expect(upgraded.quoteImageSettings.paymentNotes.promotion).toBe('');
  });

  // 思达启航 9折 on course and room fees for registrations by 2026-12-31 (user 2026-12-04), before the school offers.
  it('Sida 9折: registered 2026-12-10, Lite ESL in a Deluxe Twin, 4 weeks outside the 2027 offer', () => {
    mintClock.today = () => '2026-12-10';
    // 100 + 850 + 950 − 10% × 1,800
    expect(page.quote.quoteUsd).toBe(1720);
    expect(student().paymentLines.map(line => line.label)).toEqual(['思达启航折扣']);
    expect(JSON.stringify(page.quote.quoteImageData)).toContain('思达启航折扣');
  });

  it('Sida 9折 stacks with the 2027 offer: 10% of the full price first, then 300 + 100', () => {
    mintClock.today = () => '2026-12-31';
    page.selectedStartDate = '2027-01-03';
    // 100 + 1,800 − 180 − 300 − 100
    expect(page.quote.quoteUsd).toBe(1320);
    expect(student().paymentLines.map(line => line.value)).toEqual([-180, -300, -100]);
  });

  it('Sida 9折: Adult ESL in a Premium Single 12 weeks, registered in December', () => {
    mintClock.today = () => '2026-12-20';
    page.selectedCourseId = 'adult-esl';
    page.selectedRoomId = 'premium-single';
    page.selectedWeeks = 12;
    // 100 + 2,850 + 4,050 − 690
    expect(page.quote.quoteUsd).toBe(6310);
  });

  it('Sida 9折: none from 2027-01-01 and none on a family package', () => {
    mintClock.today = () => '2027-01-01';
    expect(page.quote.quoteUsd).toBe(1900);
    mintClock.today = () => '2026-12-10';
    pickFamily('family-one-one', '2026-12-06', 2);
    expect(page.quote.quoteUsd).toBe(3000);
  });

  it('older saved documents get the family groups', () => {
    const old = createDefaultMintContentConfig();
    old.courses = old.courses.filter(course => !course.id.startsWith('family-'));
    expect(cloneMintContentConfig(old).courses.filter(course => course.id.startsWith('family-')).length).toBe(4);
  });
});

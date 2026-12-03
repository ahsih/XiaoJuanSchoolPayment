import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';
import { SchoolService } from '../../../../services/school.service';
import { createDefaultBelaContentConfig } from './bela-content-config';
import { BELA_PAGE_PROFILE } from './bela-page-profile';
import { BelaSchoolPageComponent } from './bela-school-page.component';

// The BELA E4U Academy (Clark) page on the shared Philippine school template. Every local-fee total below plus the
// 3,000-peso deposit equals the school's own worked examples in its 2026 adult and family brochures.
describe('BELA school page on the shared template', () => {
  let page: BelaSchoolPageComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: SchoolQuoteAccessService, useValue: { pageAccess: () => of({ employeeOnly: false, visible: true }) } },
      { provide: SchoolService, useValue: { getSchools: () => of([]) } },
      { provide: SchoolContentService, useValue: { getPublished: () => of(null) } },
      { provide: ExchangeRateService, useValue: { getLatestCnyRates: () => of({ date: chinaToday(), usdToCny: 7, phpPerCny: 8.2 }) } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
      { provide: ElementRef, useValue: new ElementRef(document.createElement('div')) },
    ] });
    page = TestBed.runInInjectionContext(() => new BelaSchoolPageComponent());
    page.selectedStartDate = '2027-03-07';
  });

  const student = () => page.students[0];
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item))?.total ?? 0;

  it('prices the default plan from the 2026-10-22 price list with the off-season room offer', () => {
    expect(page.selectedCourseId).toBe('esl-standard');
    expect(page.selectedRoomId).toBe('room-2');
    expect(page.quote.quoteUsd).toBe(100 + 700 + 700 - 200);
    page.selectedWeeks = 12;
    expect(page.quote.quoteUsd).toBe(100 + 2100 + 2100 - 600);
    expect(page.schoolPaymentItems.find(row => row.label === '淡季住宿优惠')?.amount).toBe('− 600 美元');
    expect(page.quoteImageData.headingText).toContain('BELA');
  });

  it('gives no off-season discount for peak weeks (2027/07/04–08/28) or after 2027', () => {
    page.selectedStartDate = '2027-07-04';
    expect(page.quote.quoteUsd).toBe(100 + 700 + 700);
    page.selectedStartDate = '2027-06-20';
    // 06/20 and 06/27 are off-season, 07/04 and 07/11 are peak: half the twin room's 200 dollars.
    expect(page.quote.quoteUsd).toBe(100 + 700 + 700 - 100);
    page.selectedStartDate = '2028-01-02';
    expect(page.quote.quoteUsd).toBe(100 + 700 + 700);
  });

  it('prices 1–3 weeks at 35/60/80% of four weeks, rooms included as an estimate', () => {
    page.selectedWeeks = 2;
    expect(student().quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(100 + 420 + 420 - 120);
    expect(localFee('电费')).toBe(1250);
  });

  it('matches the school examples for a single room (4, 8 and 12 weeks on a 30-day entry)', () => {
    student().visaType = 'tourist30';
    page.selectedRoomId = 'room-1';
    expect(page.quote.estimatedLocalFeeTotal).toBe(23000 - 3000);
    page.selectedWeeks = 8;
    expect(page.quote.estimatedLocalFeeTotal).toBe(39930 - 3000);
    page.selectedWeeks = 12;
    expect(page.quote.estimatedLocalFeeTotal).toBe(53530 - 3000);
  });

  it('charges electricity and the utility fee by room size', () => {
    student().visaType = 'tourist30';
    page.selectedWeeks = 12;
    page.selectedRoomId = 'room-2';
    expect(page.quote.estimatedLocalFeeTotal).toBe(46930 - 3000);
    page.selectedRoomId = 'room-4';
    expect(page.quote.estimatedLocalFeeTotal).toBe(41830 - 3000);
    expect(localFee('电费')).toBe(3 * 1400);
    expect(localFee('综合设施管理费')).toBe(3 * 2300);
  });

  it('starts the visa table one step later on a 59-day entry and estimates beyond 20 weeks', () => {
    page.selectedWeeks = 8;
    expect(localFee('签证续签')).toBe(0);
    expect(localFee('ACR I-CARD')).toBe(0);
    page.selectedWeeks = 12;
    expect(localFee('签证续签')).toBe(6000);
    expect(localFee('ACR I-CARD')).toBe(4500);
    page.selectedWeeks = 20;
    expect(localFee('签证续签')).toBe(6000 + 4530 + 4530);
    expect(student().quoteError).toBe('');
    page.selectedWeeks = 24;
    expect(student().quoteError).toBe('');
    expect(localFee('签证续签')).toBe(6000 + 3 * 4530);
    student().visaType = 'tourist30';
    expect(localFee('签证续签')).toBe(19890 + 4530);
  });

  it('lets a parent stay without classes beside a child', () => {
    page.selectedCourseId = 'parent-no-class';
    expect(student().quoteError).toBe('');
    // No tuition, and no off-season room offer for a parent without classes.
    expect(page.quote.quoteUsd).toBe(100 + 700);
    expect(localFee('SSP')).toBe(0);
    // Family example (parent without classes): E-CARD, ID, electricity and utility for a twin room.
    expect(page.quote.estimatedLocalFeeTotal).toBe(4000 + 600 + 2500 + 2900);
    page.selectedRoomId = 'room-1';
    expect(student().quoteError).toContain('双人间、三人间或四人间');
  });

  it('checks course, age and room combinations and waives registration for returning students', () => {
    page.selectedCourseId = 'esl-junior';
    expect(student().quoteError).toContain('只收未成年学生');
    student().selectedAgeGroup = 'minor';
    expect(student().quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(100 + 900 + 700 - 200);
    student().returningStudent = true;
    expect(page.quote.quoteUsd).toBe(900 + 700 - 200);
  });

  it('lists every room in a room profile and every video with its poster', () => {
    const rateIds = BELA_PAGE_PROFILE.roomProfiles.flatMap(profile => profile.rateIds ?? [profile.id]);
    for (const room of createDefaultBelaContentConfig().rooms) expect(rateIds).withContext(room.id).toContain(room.id);
    for (const card of BELA_PAGE_PROFILE.videoCards) {
      expect(card.videoSrc).toMatch(/^\/assets\/bela\/videos\/[a-z-]+\.mp4$/);
      expect(card.poster).toBe(card.videoSrc.replace(/([a-z-]+)\.mp4$/, 'poster-$1.jpg'));
    }
  });
});

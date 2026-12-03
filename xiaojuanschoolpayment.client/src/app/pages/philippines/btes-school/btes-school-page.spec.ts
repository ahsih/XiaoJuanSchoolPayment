import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import type { CiaContentConfig } from '../cia-school/cia-content-config';
import { cloneBtesContentConfig, createDefaultBtesContentConfig } from './btes-content-config';
import { BTES_PAGE_PROFILE } from './btes-page-profile';
import { BtesSchoolComponent } from './btes-school.component';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// The BTES page on the shared Philippine school template. Every amount below was worked out by hand from the
// school's 2026 price list, the 2026 low-season poster, the ALL IN ONE poster and the 2027 package poster.
describe('BTES school page on the shared template', () => {
  let page: BtesSchoolComponent;
  const applyContent = (content: CiaContentConfig) =>
    (page as unknown as { applyContentConfig(value: CiaContentConfig): void }).applyContentConfig(content);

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
    page = TestBed.runInInjectionContext(() => new BtesSchoolComponent());
    page.selectedStartDate = '2027-03-07';
  });

  afterEach(() => jasmine.clock().uninstall());

  const student = () => page.students[0];
  const payment = (label: string) => page.schoolPaymentItems.find(row => row.label.startsWith(label));
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item))?.total ?? 0;
  /** The packages leave the course list after their last arrival, so package tests pin today's date. */
  const pinToday = (date: string) => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(`${date}T12:00:00`));
    applyContent(createDefaultBtesContentConfig());
  };

  it('prices a regular 2027 stay from the 2026 list with the Sida 95%', () => {
    expect(page.selectedCourseId).toBe('speak-up');
    expect(page.selectedRoomId).toBe('quad');
    // 100 + 800 + 650 − 5% of 1,450
    expect(page.quote.quoteUsd).toBe(1477.5);
    expect(payment('思达启航95折')?.amount).toBe('− 72.5 美元');
    expect(payment('BTES淡季优惠')).toBeUndefined();
    expect(payment('注册费')?.note).not.toContain('免收');
    expect(page.quoteImageData.headingText).toContain('BTES');
    expect(page.quoteImageData.headingText).toContain('4周报价');
  });

  it('works out a 12-week single-room quote', () => {
    page.selectedCourseId = 'talkative';
    page.selectedRoomId = 'single';
    page.selectedWeeks = 12;
    // 100 + 3 × (1,000 + 1,000) − 5% of 6,000
    expect(page.quote.quoteUsd).toBe(5800);
  });

  it('takes the low-season 30% and then the Sida 95% inside 2026/08/23–2027/01/16', () => {
    page.selectedStartDate = '2026-12-06';
    // 100 + 1,450 − 30% (435) − 5% of 1,015 (50.75)
    expect(page.quote.quoteUsd).toBe(1064.25);
    expect(payment('BTES淡季优惠')?.amount).toBe('− 435 美元');
    expect(page.quoteImageData.paymentItems?.find(item => item.label.startsWith('BTES淡季优惠'))?.note).toContain('2026/08/23–2027/01/16');
    page.selectedStartDate = '2026-12-27';
    // ends 2027/01/23, after the period: no school offer
    expect(payment('BTES淡季优惠')).toBeUndefined();
  });

  it('prices short stays from the rounded 1/2/3-week cells and gives 25% for three weeks', () => {
    page.selectedStartDate = '2026-12-06';
    page.selectedCourseId = 'chill';
    page.selectedRoomId = 'single';
    page.selectedWeeks = 3;
    // course 629 + room 850 = 1,479 (price list); − 25% (369.75) − 5% of 1,109.25 (55.46)
    expect(student().tuition + student().accommodation).toBe(1479);
    expect(page.quote.quoteUsd).toBe(1153.79);
    page.selectedWeeks = 1;
    // 1-week cell: 696
    expect(student().tuition + student().accommodation).toBe(696);
  });

  it('gives 40% to three or more students with the same dates, never added to the 30%', () => {
    page.quote.quoteMode = 'group';
    page.quote.studentCount = 3;
    for (const each of page.quote.activeStudents) each.quotePlan.setStayStart('2026-12-06');
    // each: 100 + 1,450 − 40% (580) − 5% of 870 (43.5) = 926.5
    expect(page.quote.activeStudents.map(each => each.quoteUsd)).toEqual([926.5, 926.5, 926.5]);
    page.quote.activeStudents[2].quotePlan.setStayStart('2026-12-13');
    // two left with the same dates: the individual 30% each
    expect(page.quote.activeStudents[0].quoteUsd).toBe(1064.25);
  });

  it('prices walk-in by the weekly walk-in fee without room charges', () => {
    page.selectedRoomId = 'walk-in';
    // 100 + 4 × 250 − 5% of 1,000
    expect(page.quote.quoteUsd).toBe(1050);
    expect(localFee('水费')).toBe(0);
    expect(localFee('宿舍管理费')).toBe(0);
    expect(localFee('电费')).toBe(0);
  });

  it('prices the 2027 package with its room upgrades and periods', () => {
    pinToday('2026-12-01');
    page.selectedCourseId = 'esl-2027';
    page.selectedRoomId = 'quad';
    expect(student().quoteError).toBe('');
    // 1,250, registration included, no Sida 95%
    expect(page.quote.quoteUsd).toBe(1250);
    expect(payment('思达启航95折')).toBeUndefined();
    expect(payment('注册费')?.note).toContain('套餐价已含注册费');
    expect(page.quote.estimatedLocalFeeTotal).toBe(0);
    page.selectedRoomId = 'single';
    expect(page.quote.quoteUsd).toBe(1600);
    page.selectedRoomId = 'triple';
    expect(student().quoteError).toContain('不能选三人房');
    page.selectedRoomId = 'quad';
    page.selectedStartDate = '2027-06-13';
    expect(student().quoteError).toContain('完整就学');
  });

  it('prices the 2026 ALL IN ONE in a quad room with electricity paid on arrival', () => {
    pinToday('2026-12-01');
    page.selectedStartDate = '2026-12-06';
    page.selectedCourseId = 'all-in-one-2026';
    expect(student().quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(1000);
    expect(page.quote.estimatedLocalFeeTotal).toBe(4 * 200);
    page.selectedRoomId = 'double';
    expect(student().quoteError).toContain('四人房');
  });

  it('drops the ended packages from the course list', () => {
    pinToday('2026-12-21');
    expect(page.courseFees.some(course => course.id === 'all-in-one-2026')).toBeFalse();
    expect(page.courseFees.some(course => course.id === 'esl-2027')).toBeTrue();
  });

  it('adds the 2027 peak surcharge and the minor care fee outside every discount', () => {
    page.selectedStartDate = '2027-07-04';
    // 1,477.5 + 4 × 60
    expect(page.quote.quoteUsd).toBe(1717.5);
    page.selectedStartDate = '2027-03-07';
    student().selectedAgeGroup = 'minor';
    student().guardian = 'alone';
    page.selectedWeeks = 8;
    // 100 + 2,900 − 5% of 2,900 + 2 × 100
    expect(page.quote.quoteUsd).toBe(3055);
    expect(payment('未成年人管理费')?.amount).toBe('200 美元');
  });

  it('checks course, age and room combinations', () => {
    page.selectedCourseId = 'junior-5-9';
    expect(student().quoteError).toContain('5–14岁');
    student().selectedAgeGroup = 'minor';
    expect(student().quoteError).toBe('');
    page.selectedRoomId = 'single';
    expect(student().quoteError).toContain('不能住单人房');
    page.selectedRoomId = 'quad';
    page.selectedCourseId = 'ielts';
    page.selectedWeeks = 2;
    expect(student().quoteError).not.toBe('');
    page.selectedCourseId = 'business';
    page.selectedWeeks = 3;
    expect(student().quoteError).toContain('4周以上');
    // no maximum (user decision 2026-11-30): 16 weeks are 4 × the four-week price
    page.selectedWeeks = 16;
    expect(student().quoteError).toBe('');
    expect(student().tuition).toBe(4 * 980);
  });

  it('estimates local fees by stay length and visa', () => {
    student().visaType = 'tourist30';
    page.selectedWeeks = 12;
    // visa 5,130 + 6,400; ACR 4,000; SSP 7,800; E-CARD 4,500; ID 300; books 2,000; water, management, quad electricity
    expect(localFee('签证续签')).toBe(11530);
    expect(localFee('ACR I-CARD')).toBe(4000);
    expect(page.quote.estimatedLocalFeeTotal).toBe(11530 + 4000 + 7800 + 4500 + 300 + 2000 + 12 * (300 + 500 + 200));
  });

  it('upgrades an older saved document once and keeps its media', () => {
    const old = createDefaultBtesContentConfig() as CiaContentConfig & { quoteSettings: { btes?: unknown } };
    delete old.quoteSettings.btes;
    old.courses = [{ ...old.courses[0], id: 'old-course' }];
    old.media = [{ id: 'm1' } as never];
    const cloned = cloneBtesContentConfig(old);
    expect(cloned.courses.some(course => course.id === 'esl-2027')).toBeTrue();
    expect(cloned.media?.length).toBe(1);
  });

  it('lists every campus room in a room profile and every video with its poster', () => {
    const rateIds = BTES_PAGE_PROFILE.roomProfiles.flatMap(profile => profile.rateIds ?? [profile.id]);
    for (const room of createDefaultBtesContentConfig().rooms.filter(item => item.id !== 'walk-in')) {
      expect(rateIds).withContext(room.id).toContain(room.id);
    }
    for (const card of BTES_PAGE_PROFILE.videoCards) {
      expect(card.videoSrc).toMatch(/^\/assets\/btes\/videos\/[a-z0-9-]+\.mp4$/);
      expect(card.poster).toBe(card.videoSrc.replace(/([a-z0-9-]+)\.mp4$/, 'poster-$1.jpg'));
    }
  });
});

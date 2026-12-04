import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';
import { createDefaultCwaContentConfig } from './cwa-content-config';
import { CWA_OFFICIAL_VIDEOS } from './cwa-page-content';
import { CWA_PAGE_PROFILE } from './cwa-page-profile';
import { cwaWorkcationAllowed } from './cwa-page-quote';
import { CwaSchoolPageComponent } from './cwa-school-page.component';

// Rows copied cell by cell from the school's 2027 Price List (course + room + meals, 1–24 weeks).
const PRICE_TABLE_ROWS: Array<[string, string, number[]]> = [
  ['esl-standard', 'single', [945, 1365, 1785, 2100, 2625, 3150, 3675, 4180, 4705, 5230, 5755, 6260, 6785, 7310, 7835, 8340, 8865, 9390, 9915, 10420, 10945, 11470, 11995, 12500]],
  ['esl-standard', 'quad', [630, 910, 1190, 1400, 1750, 2100, 2450, 2780, 3130, 3480, 3830, 4160, 4510, 4860, 5210, 5540, 5890, 6240, 6590, 6920, 7270, 7620, 7970, 8300]],
  ['esl-intensive', 'twin', [810, 1170, 1530, 1800, 2250, 2700, 3150, 3580, 4030, 4480, 4930, 5360, 5810, 6260, 6710, 7140, 7590, 8040, 8490, 8920, 9370, 9820, 10270, 10700]],
  ['esl-super-intensive', 'triple', [810, 1170, 1530, 1800, 2250, 2700, 3150, 3580, 4030, 4480, 4930, 5360, 5810, 6260, 6710, 7140, 7590, 8040, 8490, 8920, 9370, 9820, 10270, 10700]],
  ['test-standard', 'single', [990, 1430, 1870, 2200, 2750, 3300, 3850, 4380, 4930, 5480, 6030, 6560, 7110, 7660, 8210, 8740, 9290, 9840, 10390, 10920, 11470, 12020, 12570, 13100]],
  ['test-intensive', 'quad', [765, 1105, 1445, 1700, 2125, 2550, 2975, 3380, 3805, 4230, 4655, 5060, 5485, 5910, 6335, 6740, 7165, 7590, 8015, 8420, 8845, 9270, 9695, 10100]],
  ['test-super-intensive', 'single', [1125, 1625, 2125, 2500, 3125, 3750, 4375, 4980, 5605, 6230, 6855, 7460, 8085, 8710, 9335, 9940, 10565, 11190, 11815, 12420, 13045, 13670, 14295, 14900]],
  ['workcation', 'single', [855, 1235, 1615, 1900, 2375, 2850, 3325, 3780, 4255, 4730, 5205, 5660, 6135, 6610, 7085, 7540, 8015, 8490, 8965, 9420, 9895, 10370, 10845, 11300]],
  ['workcation', 'quad', [540, 780, 1020, 1200, 1500, 1800, 2100, 2380, 2680, 2980, 3280, 3560, 3860, 4160, 4460, 4740, 5040, 5340, 5640, 5920, 6220, 6520, 6820, 7100]],
];

// TOTAL column (59-day visa) of the school's 2027 Local Fee List, 1–24 weeks.
const LOCAL_FEE_TOTALS_59 = [
  17900, 19900, 21900, 23900, 25900, 27900, 29900, 31900, 43530, 45530, 47530, 49530,
  57930, 59930, 61930, 63930, 71360, 73360, 75360, 77360, 83790, 85790, 87790, 89790,
];

// CWA on the shared Philippine school template: the 2027 price list, the long-term discount, the CALA summer
// surcharge, Workcation's season and the 2027 local fees.
describe('CWA school page on the shared template', () => {
  let page: CwaSchoolPageComponent;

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
    page = TestBed.runInInjectionContext(() => new CwaSchoolPageComponent());
    // Inside the off-season offer's blackout and before the summer surcharge, so the plain price list applies.
    page.selectedStartDate = '2027-05-30';
  });

  const student = () => page.students[0];
  const payment = (label: string) => page.schoolPaymentItems.find(row => row.label === label);
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item))?.total ?? 0;
  const packagePrice = () => student().tuition + student().accommodation - student().promotionDiscountTotal;

  it('reproduces the school price table for every week from 1 to 24', () => {
    for (const [course, room, row] of PRICE_TABLE_ROWS) {
      page.selectedCourseId = course;
      page.selectedRoomId = room;
      row.forEach((expected, index) => {
        page.selectedWeeks = index + 1;
        expect(packagePrice()).withContext(`${course} ${room} ${index + 1}W`).toBe(expected);
      });
    }
  });

  it('reproduces the 59-day local fee totals for every week from 1 to 24', () => {
    LOCAL_FEE_TOTALS_59.forEach((expected, index) => {
      page.selectedWeeks = index + 1;
      expect(page.quote.estimatedLocalFeeTotal).withContext(`${index + 1}W`).toBe(expected);
    });
  });

  it('uses the 2026 local fee list for arrivals before 2027-01-03', () => {
    page.selectedStartDate = '2026-12-27';
    page.selectedWeeks = 4;
    expect(page.quote.estimatedLocalFeeTotal).toBe(22600);
    page.selectedWeeks = 12;
    expect(page.quote.estimatedLocalFeeTotal).toBe(45830);
    page.selectedStartDate = '2027-01-03';
    expect(page.quote.estimatedLocalFeeTotal).toBe(LOCAL_FEE_TOTALS_59[11]);
  });

  it('quotes the default four weeks with registration and no discount', () => {
    expect(page.selectedCourseId).toBe('esl-standard');
    expect(page.selectedRoomId).toBe('twin');
    expect(student().quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(150 + 700 + 900);
    expect(payment('长期报名折扣')).toBeUndefined();
    expect(page.quoteImageData.headingText).toContain('CWA');
    expect(page.quoteImageData.headingText).toContain('4周报价');
    student().returningStudent = true;
    expect(page.quote.quoteUsd).toBe(700 + 900);
  });

  it('stacks the off-season offer on the long-term discount and waives registration from 8 weeks', () => {
    page.selectedStartDate = '2027-09-05';
    page.selectedWeeks = 12;
    expect(page.quote.quoteUsd).toBe(3 * (700 + 900) - 40 - 1000);
    expect(payment('长期报名折扣')?.amount).toBe('− 40 美元');
    expect(payment('学校淡季优惠')?.amount).toBe('− 1,000 美元');
    expect(student().registration).toBe(0);
    expect(page.quote.registrationNote).toContain('学校淡季优惠免收注册费');
    page.selectedWeeks = 4;
    expect(page.quote.quoteUsd).toBe(150 + 1600 - 300);
    page.selectedWeeks = 3;
    expect(student().offSeasonDiscount).toBe(0);
    page.selectedWeeks = 24;
    expect(student().promotionDiscountTotal).toBe(100 + 2050);
  });

  it('gives no off-season offer to courses starting from 2027-05-30 to 08-22', () => {
    page.selectedStartDate = '2027-05-23';
    expect(student().offSeasonDiscount).toBe(300);
    page.selectedStartDate = '2027-05-30';
    expect(student().offSeasonDiscount).toBe(0);
    page.selectedStartDate = '2027-08-22';
    expect(student().offSeasonDiscount).toBe(0);
    page.selectedStartDate = '2027-08-29';
    expect(student().offSeasonDiscount).toBe(300);
    page.selectedStartDate = '2026-12-06';
    expect(student().offSeasonDiscount).toBe(300);
    page.selectedStartDate = '2028-01-02';
    expect(student().offSeasonDiscount).toBe(0);
  });

  it('adds every student of a group quote, each with their own long-term discount', () => {
    page.setQuoteMode('group');
    const second = page.students[1].quotePlan;
    second.courses[0].optionId = 'test-intensive';
    second.rooms[0].optionId = 'quad';
    second.setStayStart('2027-09-05');
    second.setStayWeeks(12);
    // Student 1 (no offer): 150 + 700 + 900. Student 2 (off-season): 3 × (1,000 + 700) − 40 − 1,000, registration waived;
    // 5,060 is the 12-week cell of the school's price table.
    const other = page.students[1];
    expect(other.tuition + other.accommodation - other.longTermDiscount).toBe(5060);
    expect(page.quote.quoteUsd).toBe(1750 + 5060 - 1000);
    expect(page.quoteImageData.headingText).toContain('2人报价');
  });

  it('adds 60 dollars for each study week in the 2027 summer peak', () => {
    page.selectedStartDate = '2027-07-04';
    expect(student().seasonalSurcharge).toBe(240);
    expect(page.quote.quoteUsd).toBe(150 + 1600 + 240);
    page.selectedStartDate = '2027-06-27';
    expect(student().peakWeeks).toBe(3);
    page.selectedStartDate = '2027-08-29';
    expect(student().seasonalSurcharge).toBe(0);
  });

  it('allows Workcation only inside the low season', () => {
    page.selectedCourseId = 'workcation';
    expect(student().quoteError).toBe('');
    page.selectedStartDate = '2027-07-04';
    expect(student().quoteError).toContain('只在淡季开课');
    expect(cwaWorkcationAllowed('2027-01-03', 4)).toBeTrue();
    expect(cwaWorkcationAllowed('2027-01-24', 2)).toBeFalse();
    expect(cwaWorkcationAllowed('2027-06-20', 2)).toBeFalse();
  });

  it('charges the extension and ACR from week 9 on a 59-day visa and from week 5 on a 30-day visa', () => {
    page.selectedWeeks = 8;
    expect(localFee('签证续签')).toBe(0);
    expect(localFee('ACR I-CARD')).toBe(0);
    page.selectedWeeks = 13;
    expect(localFee('签证续签')).toBe(11530);
    expect(localFee('ACR I-CARD')).toBe(4500);
    student().visaType = 'tourist30';
    expect(student().quoteError).toBe('');
    expect(localFee('签证续签')).toBe(5130 + 5130 + 6400);
    expect(localFee('ACR I-CARD')).toBe(4500);
    page.selectedWeeks = 24;
    expect(localFee('签证续签')).toBe(5130 + 21390);
    page.selectedWeeks = 4;
    expect(localFee('签证续签')).toBe(0);
    expect(localFee('ACR I-CARD')).toBe(0);
    student().visaType = 'student';
    page.selectedWeeks = 13;
    expect(localFee('SSP特殊学习许可')).toBe(0);
    expect(localFee('签证续签')).toBe(0);
  });

  it('lists every room in a room profile and every video with its poster', () => {
    const rateIds = CWA_PAGE_PROFILE.roomProfiles.flatMap(profile => profile.rateIds ?? [profile.id]);
    for (const room of createDefaultCwaContentConfig().rooms) expect(rateIds).withContext(room.id).toContain(room.id);
    for (const card of CWA_PAGE_PROFILE.videoCards) {
      expect(card.videoSrc).toMatch(/^\/assets\/cwa\/videos\/[a-z-]+\.mp4$/);
      expect(card.poster).toBe(card.videoSrc.replace(/([a-z-]+)\.mp4$/, 'poster-$1.jpg'));
    }
    for (const item of (CWA_PAGE_PROFILE.videoTabs ?? []).flatMap(tab => tab.items)) {
      expect(item.src).toMatch(/^\/assets\/cwa\/videos\/[a-z0-9-]+\.mp4$/);
      expect(item.poster).toBe(item.src.replace(/([a-z0-9-]+)\.mp4$/, 'poster-$1.jpg'));
    }
    expect(CWA_PAGE_PROFILE.videoTabs?.[0].items[0].src).toBe('/assets/cwa/videos/campus-tour.mp4');
    for (const id of Object.keys(CWA_PAGE_PROFILE.roomVideos ?? {})) {
      expect(CWA_PAGE_PROFILE.roomProfiles.some(profile => profile.id === id)).withContext(id).toBeTrue();
    }
  });

  it('lists each official video once, grouped, with safe Chinese wording', () => {
    const slugs = CWA_OFFICIAL_VIDEOS.map(video => video.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect((CWA_PAGE_PROFILE.videoTabs ?? []).map(tab => tab.label))
      .toEqual(['校园视频', '宿舍视频', '课程视频', '访谈视频', '活动视频']);
    for (const video of CWA_OFFICIAL_VIDEOS) {
      const words = `${video.title} ${video.text}`;
      expect(video.title.length).withContext(video.slug).toBeLessThanOrEqual(14);
      expect(words).withContext(video.slug).not.toMatch(/(^|[^国])台湾|国籍|第一(?!天)|唯一|首选|最好|最便宜|保证|100%|成功率/);
      expect(video.duration).withContext(video.slug).toMatch(/^\d{1,2}:\d{2}$/);
    }
  });
});

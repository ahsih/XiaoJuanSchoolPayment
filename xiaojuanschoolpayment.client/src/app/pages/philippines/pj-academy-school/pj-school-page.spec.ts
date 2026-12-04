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
import { PJ_HOTEL_ROOM_ID, PJ_SINGLE_ROOM_ID } from './pj-content-config';
import { PJ_PAGE_PROFILE } from './pj-page-profile';
import { PjSchoolPageComponent } from './pj-school-page.component';

// The package columns of the school's 2027 Adult ESL fee sheet (twin residence included), copied cell by cell.
const WEEKS = [3, 4, 8, 12, 16];
const COURSE_ROWS: Array<[string, number[]]> = [
  ['basic-esl', [1320, 1670, 3310, 4830, 5610]],
  ['intermediate-esl', [1400, 1770, 3410, 4930, 5810]],
  ['one-on-one-esl', [1500, 1870, 3610, 5190, 6010]],
  ['sparta-esl', [1600, 2020, 3850, 5490, 6270]],
  ['ielts-foundation', [2020, 2470, 4750, 7030, 9310]],
  ['ielts-regular', [2090, 2620, 5050, 7430, 9810]],
  ['ielts-advanced', [2220, 2770, 5350, 7830, 10310]],
  ['business-english', [1600, 2020, 3900, 5730, 7410]],
  ['esl-toeic', [1600, 2020, 3900, 5730, 7410]],
  ['toeic-intensive', [1740, 2220, 4300, 6330, 8210]],
];

describe('PJ Academy Cebu page on the shared template', () => {
  let page: PjSchoolPageComponent;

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
    page = TestBed.runInInjectionContext(() => new PjSchoolPageComponent());
    page.selectedStartDate = '2027-09-05';
  });

  const student = () => page.students[0];
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item))?.total ?? 0;

  it('reproduces every package cell of the 2027 fee sheet', () => {
    // A long-term visa keeps the visa steps out of the package check.
    student().visaType = 'student';
    for (const [course, row] of COURSE_ROWS) {
      page.selectedCourseId = course;
      row.forEach((expected, index) => {
        page.selectedWeeks = WEEKS[index];
        expect(student().quoteError).withContext(`${course} ${WEEKS[index]}W`).toBe('');
        expect(student().tuition).withContext(`${course} ${WEEKS[index]}W`).toBe(expected);
        expect(student().accommodation).withContext(`${course} ${WEEKS[index]}W`).toBe(0);
      });
    }
  });

  it('sells only the published package lengths', () => {
    for (const weeks of [1, 2, 5, 6, 7, 9, 10, 11, 13, 14, 15]) {
      page.selectedWeeks = weeks;
      expect(student().quoteError).withContext(`${weeks}W`).not.toBe('');
    }
  });

  it('quotes the brochure examples by hand: twin 1,670, single 1,950, hotel 2,450', () => {
    expect(page.selectedCourseId).toBe('basic-esl');
    expect(student().quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(1670);
    // The school's own 4-week residence example: SSP + E-Card 11,800 + utilities 6,000 + deposit 5,000 = 22,800.
    expect(page.quote.estimatedLocalFeeTotal).toBe(22800);
    expect(page.quoteImageData.headingText).toContain('PJ 4周报价');

    page.selectedRoomId = PJ_SINGLE_ROOM_ID;
    expect(page.quote.quoteUsd).toBe(1950);
    page.selectedRoomId = PJ_HOTEL_ROOM_ID;
    expect(page.quote.quoteUsd).toBe(2450);
    // The hotel includes utilities and keeps its own deposit.
    expect(localFee('公寓水电费')).toBe(0);
    expect(localFee('公寓押金')).toBe(0);
    expect(page.quote.estimatedLocalFeeTotal).toBe(11800);
  });

  it('quotes 12 weeks by hand on a 30-day entry', () => {
    // Sparta 12 weeks 5,490 + single room 12 × 70 = 840.
    page.selectedCourseId = 'sparta-esl';
    page.selectedRoomId = PJ_SINGLE_ROOM_ID;
    page.selectedWeeks = 12;
    student().visaType = 'tourist30';
    expect(student().quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(6330);
    // SSP 11,800 + ACR 4,000 + extensions 4,900 + 7,800 + utilities 12 × 1,500 + deposit 5,000.
    expect(localFee('签证续签')).toBe(12700);
    expect(localFee('ACR I-CARD')).toBe(4000);
    expect(page.quote.estimatedLocalFeeTotal).toBe(11800 + 4000 + 12700 + 18000 + 5000);
  });

  it('starts a 59-day entry at the second extension and prices the third one at 4,440', () => {
    student().visaType = 'tourist59';
    page.selectedWeeks = 8;
    expect(localFee('签证续签')).toBe(0);
    expect(localFee('ACR I-CARD')).toBe(0);
    page.selectedWeeks = 12;
    expect(localFee('签证续签')).toBe(7800);
    expect(localFee('ACR I-CARD')).toBe(4000);
    page.selectedWeeks = 16;
    expect(student().quoteError).toBe('');
    expect(localFee('签证续签')).toBe(7800 + 4440);
    student().visaType = 'tourist30';
    expect(student().quoteError).toBe('');
    expect(localFee('签证续签')).toBe(4900 + 7800 + 4440);
    student().visaType = 'student';
    expect(student().quoteError).toBe('');
    expect(localFee('签证续签')).toBe(0);
  });

  it('halves the package price for the 2026-12-06 arrival only, never the local fees', () => {
    page.selectedStartDate = '2026-12-06';
    expect(student().quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(835);
    expect(student().discountNames).toBe('12月7日开课套餐5折');
    expect(student().paymentLines.map(line => line.value)).toEqual([-835]);
    expect(page.quote.estimatedLocalFeeTotal).toBe(22800);
    page.selectedRoomId = PJ_SINGLE_ROOM_ID;
    expect(page.quote.quoteUsd).toBe(975);
    page.selectedStartDate = '2026-12-13';
    expect(page.quote.quoteUsd).toBe(1950);
    expect(student().paymentLines).toEqual([]);
  });

  it('adds a group quote by hand without registration fees', () => {
    page.setQuoteMode('group');
    for (const each of page.students) each.quotePlan.updateStartDate('course', each.quotePlan.courses[0].id, '2027-09-05');
    const second = page.students[1].quotePlan;
    second.courses[0].optionId = 'ielts-regular';
    second.rooms[0].optionId = PJ_HOTEL_ROOM_ID;
    second.setStayWeeks(8);
    // Student 1: Basic ESL 4 weeks 1,670. Student 2: IELTS Regular 8 weeks 5,050 + hotel 8 × 195 = 1,560.
    expect(page.quote.quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(1670 + 6610);
    expect(page.quote.registrationNote).toBe('套餐价已含注册费');
  });

  it('lists the five school videos with posters and subtitle notes, campus tour first', () => {
    const items = (PJ_PAGE_PROFILE.videoTabs ?? []).flatMap(tab => tab.items);
    expect(items.length).toBe(5);
    expect(items[0].src).toBe('/assets/pj-academy/videos/campus-tour.mp4');
    for (const item of items) {
      expect(item.src).toMatch(/^\/assets\/pj-academy\/videos\/[a-z0-9-]+\.mp4$/);
      expect(item.poster).toBe(item.src.replace(/([a-z0-9-]+)\.mp4$/, 'poster-$1.jpg'));
      expect(item.text).withContext(item.title).toMatch(/中文字幕|无讲解/);
    }
  });

  it('keeps the page free of contact details and absolute wording', () => {
    const text = JSON.stringify(PJ_PAGE_PROFILE.copy) + JSON.stringify(PJ_PAGE_PROFILE.faqs())
      + JSON.stringify(PJ_PAGE_PROFILE.camps) + JSON.stringify(PJ_PAGE_PROFILE.offers) + JSON.stringify(PJ_PAGE_PROFILE.videoTabs);
    for (const word of ['第一', '唯一', '首选', '最好', '最便宜', '保证', '100%', '台湾', 'http', '@', '微信号']) {
      expect(text).withContext(word).not.toContain(word);
    }
  });
});

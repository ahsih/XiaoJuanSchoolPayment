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
import { createDefaultTalkContentConfig, TALK_WALK_IN_ROOM_ID } from './talk-content-config';
import { TALK_PAGE_PROFILE } from './talk-page-profile';
import { TalkSchoolPageComponent } from './talk-school-page.component';

// The week columns of the school's price list ("Updated 2026 Sep").
const WEEKS = [1, 2, 3, 4, 5, 6, 7, 8, 12, 24];
// Course rows copied cell by cell; null where the list shows “-”. The list rounds to one decimal (63.8 for 63.75).
const COURSE_ROWS: Array<[string, Array<number | null>]> = [
  ['one-class', [42.5, 85, 127.5, 170, 212.5, 255, 297.5, 340, 510, 1020]],
  ['one-group', [null, 42.5, 63.8, 85, 106.3, 127.5, 148.8, 170, 255, 510]],
  ['talk4', [170, 340, 510, 680, 850, 1020, 1190, 1360, 2040, 4080]],
  ['talk6', [255, 510, 765, 1020, 1275, 1530, 1785, 2040, 3060, 6120]],
  ['talk4-hybrid', [null, 425, 637.5, 850, 1062.5, 1275, 1487.5, 1700, 2550, 5100]],
  ['talk6-hybrid', [null, 595, 892.5, 1190, 1487.5, 1785, 2082.5, 2380, 3570, 7140]],
  ['senior', [180, 360, 540, 720, 900, 1080, 1260, 1440, 2160, 4320]],
  ['golf', [85, 170, 255, 340, 425, 510, 595, 680, 1020, 2040]],
  ['business', [255, 510, 765, 1020, 1275, 1530, 1785, 2040, 3060, 6120]],
  ['toeic', [305, 610, 915, 1220, 1525, 1830, 2135, 2440, 3660, 7320]],
  ['ielts', [null, 660, 990, 1320, 1650, 1980, 2310, 2640, 3960, 7920]],
];
const ROOM_ROWS: Array<[string, number[]]> = [
  ['single', [607.5, 877.5, 1147.5, 1350, 1687.5, 2025, 2362.5, 2700, 4050, 8100]],
  ['double', [450, 650, 850, 1000, 1250, 1500, 1750, 2000, 3000, 6000]],
  ['triple-teacher', [337.5, 487.5, 637.5, 750, 937.5, 1125, 1312.5, 1500, 2250, 4500]],
  ['quad', [270, 390, 510, 600, 750, 900, 1050, 1200, 1800, 3600]],
  ['family2', [855, 1235, 1615, 1900, 2375, 2850, 3325, 3800, 5700, 11400]],
  ['family3', [1170, 1690, 2210, 2600, 3250, 3900, 4550, 5200, 7800, 15600]],
  ['family4', [1440, 2080, 2720, 3200, 4000, 4800, 5600, 6400, 9600, 19200]],
];
// Maintenance and utility fees per person (pesos), same columns.
const UTILITY_ROWS: Array<[string, number[]]> = [
  ['single', [1375, 2750, 4125, 5500, 6875, 8250, 9625, 11000, 16500, 33000]],
  ['double', [1250, 2500, 3750, 5000, 6250, 7500, 8750, 10000, 15000, 30000]],
  ['triple-teacher', [1125, 2250, 3375, 4500, 5625, 6750, 7875, 9000, 13500, 27000]],
  ['quad', [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 12000, 24000]],
];

describe('Clark TALK school page on the shared template', () => {
  let page: TalkSchoolPageComponent;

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
    page = TestBed.runInInjectionContext(() => new TalkSchoolPageComponent());
    page.selectedStartDate = '2027-09-05';
  });

  const student = () => page.students[0];
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item))?.total ?? 0;
  const startAll = (date: string) => {
    for (const each of page.students) each.quotePlan.updateStartDate('course', each.quotePlan.courses[0].id, date);
  };

  it('reproduces every course cell of the price list', () => {
    page.selectedRoomId = 'double';
    for (const [course, row] of COURSE_ROWS) {
      page.selectedCourseId = course;
      row.forEach((expected, index) => {
        page.selectedWeeks = WEEKS[index];
        if (expected === null) {
          expect(student().quoteError).withContext(`${course} ${WEEKS[index]}W`).toContain('不能只报1周');
          return;
        }
        expect(Math.abs(student().tuition - expected)).withContext(`${course} ${WEEKS[index]}W`).toBeLessThan(0.06);
      });
    }
  });

  it('reproduces every room cell of the price list, family rooms as whole rooms', () => {
    for (const [room, row] of ROOM_ROWS) {
      page.selectedRoomId = room;
      row.forEach((expected, index) => {
        page.selectedWeeks = WEEKS[index];
        expect(student().accommodation).withContext(`${room} ${WEEKS[index]}W`).toBe(expected);
      });
    }
  });

  it('reproduces the maintenance and utility fees per room type', () => {
    for (const [room, row] of UTILITY_ROWS) {
      page.selectedRoomId = room;
      row.forEach((expected, index) => {
        page.selectedWeeks = WEEKS[index];
        expect(localFee('维护及水电杂费')).withContext(`${room} ${WEEKS[index]}W`).toBe(expected);
      });
    }
    page.selectedRoomId = TALK_WALK_IN_ROOM_ID;
    page.selectedWeeks = 4;
    expect(student().accommodation).toBe(0);
    expect(localFee('维护及水电杂费')).toBe(0);
  });

  it('sells Internship and Barista as 8 weeks only', () => {
    page.selectedCourseId = 'internship';
    expect(student().quoteError).toContain('只开8周');
    page.selectedWeeks = 8;
    expect(student().quoteError).toBe('');
    expect(student().tuition).toBe(2650);
    page.selectedCourseId = 'barista';
    expect(student().tuition).toBe(2900);
    page.selectedWeeks = 12;
    expect(student().quoteError).toContain('只开8周');
  });

  it('quotes a single 4-week and 12-week stay by hand', () => {
    // 4 weeks TALK4 + double room: 100 + 680 + 1,000.
    expect(page.selectedCourseId).toBe('talk4');
    expect(page.selectedRoomId).toBe('double');
    expect(student().quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(1780);
    // SSP 7,800 + utilities 4 × 1,250 + deposit 5,000 + student ID 500; no extension on a 59-day visa.
    expect(page.quote.estimatedLocalFeeTotal).toBe(18300);
    expect(page.quoteImageData.headingText).toContain('TALK 4周报价');

    // 12 weeks TALK6 + single room: 100 + 3,060 + 4,050.
    page.selectedCourseId = 'talk6';
    page.selectedRoomId = 'single';
    page.selectedWeeks = 12;
    expect(page.quote.quoteUsd).toBe(7210);
    // SSP 7,800 + ACR 4,500 + first 59-day extension 6,410 + utilities 12 × 1,375 + deposit 5,000 + ID 500.
    expect(localFee('签证续签')).toBe(6410);
    expect(localFee('ACR I-CARD')).toBe(4500);
    expect(page.quote.estimatedLocalFeeTotal).toBe(7800 + 4500 + 6410 + 16500 + 5000 + 500);

    student().returningStudent = true;
    expect(page.quote.quoteUsd).toBe(7110);
    expect(localFee('学生证')).toBe(0);
  });

  it('follows the cumulative visa table for a 30-day entry and shifts it on a 59-day entry', () => {
    student().visaType = 'tourist30';
    const cumulative30: Array<[number, number]> = [[4, 0], [5, 5130], [8, 5130], [9, 11540], [12, 11540], [13, 16080], [17, 20620], [21, 26600], [24, 26600]];
    for (const [weeks, total] of cumulative30) {
      page.selectedWeeks = weeks;
      expect(localFee('签证续签')).withContext(`30-day ${weeks}W`).toBe(total);
      expect(localFee('ACR I-CARD')).withContext(`30-day ${weeks}W`).toBe(weeks > 4 ? 4500 : 0);
    }
    student().visaType = 'tourist59';
    const cumulative59: Array<[number, number]> = [[8, 0], [9, 6410], [13, 10950], [17, 15490], [24, 21470]];
    for (const [weeks, total] of cumulative59) {
      page.selectedWeeks = weeks;
      expect(localFee('签证续签')).withContext(`59-day ${weeks}W`).toBe(total);
    }
    student().visaType = 'student';
    expect(localFee('SSP特殊学习许可')).toBe(0);
    expect(localFee('签证续签')).toBe(0);
  });

  it('takes the higher deposit for family rooms and the IELTS and TOEIC courses', () => {
    expect(localFee('押金（走读、个人）')).toBe(5000);
    page.selectedCourseId = 'ielts';
    expect(localFee('押金（家庭、雅思、托业）')).toBe(10000);
    expect(localFee('押金（走读、个人）')).toBe(0);
  });

  it('adds a group quote by hand', () => {
    page.setQuoteMode('group');
    startAll('2027-09-05');
    const second = page.students[1].quotePlan;
    second.courses[0].optionId = 'ielts';
    second.rooms[0].optionId = 'quad';
    second.setStayWeeks(12);
    // Student 1: 100 + 680 + 1,000. Student 2: 100 + 3,960 + 1,800.
    expect(page.quote.quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(1780 + 5860);
    expect(page.quoteImageData.headingText).toContain('2人报价');
  });

  it('prices a family room once and lets family members share it in a group quote', () => {
    // The school's website: family rooms include weekday meals only from 2027-01-03.
    page.selectedRoomId = 'family3';
    page.selectedStartDate = '2026-12-27';
    expect(student().quoteError).toBe('');
    expect(student().extraPaymentNote).toContain('不含餐');
    page.selectedStartDate = '2027-01-03';
    expect(student().quoteError).toBe('');
    expect(student().extraPaymentNote).toBe('');

    page.setQuoteMode('group');
    page.quote.studentCount = 3;
    startAll('2027-01-03');
    for (const each of page.students.slice(0, 3)) each.quotePlan.courses[0].optionId = 'talk4-hybrid';
    page.students[1].quotePlan.rooms[0].optionId = 'family-share';
    page.students[2].quotePlan.rooms[0].optionId = 'family-share';
    expect(page.quote.quoteError).toBe('');
    // 100 + 850 + 2,600 for the student who books the room, 100 + 850 for each family member.
    expect(page.quote.quoteUsd).toBe(3550 + 950 + 950);
    // Each: SSP 7,800 + utilities 4 × 1,375 + family deposit 10,000 + student ID 500.
    expect(page.quote.estimatedLocalFeeTotal).toBe(3 * 23800);

    page.selectedRoomId = 'family2';
    expect(page.quote.quoteError).toContain('床位');
    page.setQuoteMode('single');
    page.selectedRoomId = 'family-share';
    expect(page.quote.quoteError).toContain('多人报价');
  });

  it('applies the half-price offer to tuition only, for courses starting by 2026-12-27', () => {
    page.selectedStartDate = '2026-12-13';
    const offer = student().extraChoices[0];
    expect(offer.visible).toBeTrue();
    expect(offer.options.map(option => option.value)).toEqual(['none', 'half-price']);
    offer.value = 'half-price';
    // 4 weeks TALK4 + double: 100 + 680 / 2 + 1,000.
    expect(page.quote.quoteUsd).toBe(1440);
    expect(student().paymentLines.map(line => line.value)).toEqual([-340]);

    page.selectedRoomId = TALK_WALK_IN_ROOM_ID;
    expect(student().promotionDiscountTotal).toBe(0);
    expect(offer.note).toContain('走读');
    page.selectedRoomId = 'double';
    page.selectedWeeks = 3;
    expect(student().promotionDiscountTotal).toBe(0);
    page.selectedWeeks = 4;

    page.selectedStartDate = '2027-01-03';
    expect(offer.visible).toBeFalse();
    expect(page.quote.quoteUsd).toBe(1780);
  });

  it('gives one free week of course and room for courses starting 2026-12-20 or 12-27', () => {
    page.selectedStartDate = '2026-12-27';
    const offer = student().extraChoices[0];
    expect(offer.options.map(option => option.value)).toEqual(['none', 'half-price', 'christmas', 'both']);
    offer.value = 'christmas';
    // 4 weeks, 3 paid: TALK4 510 + double 3-week rate 850.
    expect(page.quote.quoteUsd).toBe(100 + 510 + 850);
    // 5 weeks, 4 paid: the 4-week price; local fees still count all 5 weeks.
    page.selectedWeeks = 5;
    expect(page.quote.quoteUsd).toBe(1780);
    expect(localFee('维护及水电杂费')).toBe(5 * 1250);
    // 3 weeks, 2 paid: TALK4 340 + double 2-week rate 650.
    page.selectedWeeks = 3;
    expect(page.quote.quoteUsd).toBe(100 + 340 + 650);
    page.selectedWeeks = 2;
    expect(student().promotionDiscountTotal).toBe(0);
    expect(offer.note).toContain('3周');

    page.selectedStartDate = '2026-12-13';
    page.selectedWeeks = 4;
    expect(student().promotionDiscountTotal).toBe(0);
  });

  it('stacks the free week and half-price tuition when a student meets both', () => {
    page.selectedStartDate = '2026-12-20';
    const offer = student().extraChoices[0];
    offer.value = 'both';
    // 5 weeks, 4 paid: free week 170 + 250, then half of the 680 still paid; 100 + 340 + 1,000.
    page.selectedWeeks = 5;
    expect(student().paymentLines.map(line => line.value)).toEqual([-420, -340]);
    expect(page.quote.quoteUsd).toBe(1440);
    // Half price needs 4 paid weeks, so 4 weeks with one free do not qualify.
    page.selectedWeeks = 4;
    expect(student().promotionDiscountTotal).toBe(0);
    expect(offer.note).toContain('5周');
    page.selectedWeeks = 5;
    page.selectedRoomId = TALK_WALK_IN_ROOM_ID;
    expect(student().promotionDiscountTotal).toBe(0);
    expect(offer.note).toContain('走读');
  });

  it('shows every room in a room profile with photos', () => {
    const rateIds = TALK_PAGE_PROFILE.roomProfiles.flatMap(profile => profile.rateIds ?? [profile.id]);
    for (const room of createDefaultTalkContentConfig().rooms) {
      if (room.id !== TALK_WALK_IN_ROOM_ID) expect(rateIds).withContext(room.id).toContain(room.id);
    }
    for (const profile of TALK_PAGE_PROFILE.roomProfiles) expect(profile.gallery.length).withContext(profile.id).toBeGreaterThan(3);
  });
});

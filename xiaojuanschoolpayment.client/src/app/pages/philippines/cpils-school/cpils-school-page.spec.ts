import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { cloneCpilsContentConfig, createDefaultCpilsContentConfig } from './cpils-content-config';
import { cpilsPriceYear } from './cpils-pricing';
import { CpilsSchoolPageComponent } from './cpils-school-page.component';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// The CPILS page on the shared Philippine school template. The price rules are the ones the former
// CPILS page tested (September 2026 notice, 2027 prices and offers); the June 2026 handbook moved
// ARP to the second immigration extension and made it 200 pesos. ACR I-CARD comes with the first
// extension (user rule 2026-11-24).
describe('CPILS school page on the shared template', () => {
  let page: CpilsSchoolPageComponent;
  const schoolService = {
    getSchools: () => of([]),
    getSchoolLessons: () => of([]),
    getSchoolRooms: () => of([]),
    getSchoolFees: () => of([]),
    getSchoolPhotos: () => of([]),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: SchoolService, useValue: schoolService },
      { provide: SchoolContentService, useValue: { getPublished: () => of(null) } },

      { provide: SchoolQuoteAccessService, useValue: { pageAccess: () => of({ employeeOnly: false, visible: true }) } },
      { provide: ExchangeRateService, useValue: { getLatestCnyRates: () => of({ date: chinaToday(), usdToCny: 7, phpPerCny: 8.2 }) } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
      { provide: ElementRef, useValue: new ElementRef(document.createElement('div')) },
    ] });
    page = TestBed.runInInjectionContext(() => new CpilsSchoolPageComponent());
    student().selectedRegistrationDate = '2026-09-29';
    page.selectedStartDate = '2027-01-03';
  });

  const student = (index = 0) => page.students[index];
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.includes(item));
  const payment = (label: string) => page.schoolPaymentItems.find(row => row.label === label);
  const course = (id: string) => page.courseFees.find(item => item.id === id)!;
  const split = (kind: 'course' | 'room', weeks: number[], ids?: string[]) => {
    const plan = page.quotePlan, original = plan.rows(kind)[0];
    let offset = 0;
    plan.rows(kind).splice(0, plan.rows(kind).length, ...weeks.map((count, i) => {
      const row = { ...original, id: (kind === 'course' ? 100 : 200) + i, optionId: ids?.[i] ?? original.optionId, weeks: count,
        startDate: new Date(Date.parse(original.startDate) + offset * 7 * 86400000).toISOString().slice(0, 10) };
      offset += count; return row;
    }));
  };
  const use2026 = () => {
    student().selectedRegistrationDate = '2026-09-01';
    page.selectedStartDate = '2026-09-06';
  };

  describe('page content', () => {
    it('lists courses with 2027 prices, guarantee packages and no add-on course', () => {
      expect(page.listPrice(course('pre-ielts-course'))).toBe(page.listPrice(course('ielts-course')));
      expect(page.listPrice(course('pre-ielts-course'))).toBe(1152);
      expect(course('pre-ielts-course').schedule).toBe('5堂1:1 + 4堂大团体 + 3堂强制自修');
      expect(page.courseFees.some(item => item.id === 'practicum')).toBeFalse();
      expect(page.listPrice(course('general-esl'))).toBe(982);
      expect(page.coursePriceUnit(course('general-esl'))).toBe('/4周');
      expect(page.listPrice(course('ielts-guarantee-8-weeks'))).toBe(2750);
      expect(page.coursePriceUnit(course('ielts-guarantee-8-weeks'))).toBe('/8周');
      expect(page.listPrice(course('toeic-guarantee'))).toBe(3566);
      expect(page.coursePriceUnit(course('toeic-guarantee'))).toBe('/12周');
      expect(course('general-esl').name).toBe('普通ESL');
      expect(course('general-esl').suitable).not.toBe(course('general-esl').note);
      expect(course('tesol').schedule).toContain('TESOL理论');
    });

    it('shows 2026 prices only where CPILS had them', () => {
      (page as unknown as { show2026Prices: boolean }).show2026Prices = true;
      expect(page.oldListPrice(course('general-esl'))).toBe(935);
      expect(page.oldListPrice(course('ielts-guarantee-8-weeks'))).toBe(2495);
      expect(page.oldListPrice(course('pcp-basic'))).toBeNull();
      (page as unknown as { show2026Prices: boolean }).show2026Prices = false;
      expect(page.oldListPrice(course('general-esl'))).toBeNull();
    });

    it('shows 2027 room prices and the exact short-stay shares', () => {
      expect(page.roomFeeFor('regular-single')).toBe(1045);
      expect(page.roomFeeFor('premium-quad')).toBe(819);
      expect(page.shortStayPercent(1)).toBe('41%');
      expect(page.shortStayPercent(2)).toBe('65%');
      expect(page.shortStayPercent(3)).toBe('85%');
      expect(page.roomRateGroups.map(group => group.title)).toEqual(['普通房', '无对外窗房', '高级房']);
    });

    it('keeps the same course list after published content is applied', () => {
      page['applyContentConfig'](createDefaultCpilsContentConfig());
      expect(page.courseFees.some(item => item.id === 'pre-ielts-course')).toBeTrue();
      expect(page.courseFees.some(item => item.id === 'practicum')).toBeFalse();
      expect(page.roomFeeFor('regular-quad')).toBe(735);
      expect(page.roomRateGroups[0].title).toBe('普通房');
    });
  });

  describe('2026 quotes', () => {
    beforeEach(use2026);

    it('applies the Sida and off-season rules to the September plan', () => {
      expect(student().sidaDiscount).toBe(163.5);
      expect(student().offSeasonDiscount).toBe(73.58);
      expect(page.quoteUsd).toBe(1522.92);
      expect(page.schoolPaymentItems.map(item => item.label)).toContain('下半年淡季优惠');
    });

    it('uses the cheapest order: the Sida 90%, then the school 95%, then the fixed deductions', () => {
      // (935 + 700) × 0.9 × 0.95 − 150 + 125 and (1,870 + 1,400) × 0.9 × 0.95 − 150 + 125 (user, 2026-11-24);
      // the school's formula (A − 150) × 0.95 × 0.9 + 125 gave 1,394.68 and 2,792.6.
      page.selectedStartDate = '2026-12-13';
      expect(student().holidayDiscount).toBe(150);
      expect(page.quoteUsd).toBe(1372.92);
      const labels = page.schoolPaymentItems.map(item => item.label);
      expect(labels.indexOf('思达启航折扣')).toBeLessThan(labels.indexOf('下半年淡季优惠'));
      expect(labels.indexOf('下半年淡季优惠')).toBeLessThan(labels.indexOf('圣诞／新年优惠'));
      page.selectedWeeks = 8;
      expect(page.quoteUsd).toBe(2770.85);
    });

    it('uses the 2026 price list for 1-3 weeks and prices ESL Premium and the career courses', () => {
      page.selectedCourseId = 'general-esl-light';
      page.selectedRoomId = 'regular-twin';
      for (const [weeks, tuition, room] of [[1, 246, 344], [2, 390, 546], [3, 510, 714]]) {
        page.selectedWeeks = weeks;
        expect(page.quoteError).toBe('');
        expect(student().tuition).toBe(tuition);
        expect(student().accommodation).toBe(room);
      }
      page.selectedWeeks = 1;
      page.selectedRoomId = 'regular-quad';
      expect(page.quoteError).toContain('短住');
      page.selectedRoomId = 'premium-single';
      page.selectedCourseId = 'toeic-course';
      expect(student().tuition).toBe(426);
      expect(student().accommodation).toBe(445);
      page.selectedWeeks = 4;
      page.selectedCourseId = 'esl-premium';
      expect(student().tuition).toBe(1040);
      page.selectedCourseId = 'tesol';
      expect(page.quoteError).toBe('');
      expect(student().tuition).toBe(1040);
      page.selectedWeeks = 16;
      expect(page.quoteError).toContain('4／8／12周');
    });

    it('caps the 2026 no-window deduction at 300 dollars', () => {
      page.selectedRoomId = 'no-window-single';
      page.selectedWeeks = 28;
      expect(student().noWindowDiscount).toBe(300);
    });

    it('applies the no-window discount once per complete four-week room block', () => {
      page.selectedRoomId = 'no-window-twin';
      expect(student().noWindowDiscount).toBe(50);
      page.selectedWeeks = 8;
      expect(student().noWindowDiscount).toBe(100);
      expect(payment('无对外窗房优惠')?.note).toContain('每满4周优惠50美元');
    });

    it('charges its own 40 dollars per study week in the 2026 summer, outside the discounts', () => {
      page.selectedStartDate = '2026-07-05';
      expect(student().peakWeeks).toBe(4);
      expect(student().seasonalSurcharge).toBe(160);
      // CPILS is not on the BESA/CALA fixed-rate list, so the content document's rate applies.
      const content = createDefaultCpilsContentConfig();
      content.quoteSettings.peakSeasonFeePerWeek = 45;
      page['applyContentConfig'](content);
      expect(student().seasonalSurcharge).toBe(180);
    });

    it('selects only the larger Christmas or New Year benefit', () => {
      page.selectedStartDate = '2026-12-20';
      expect(student().holidayDiscount).toBe(150);
      expect(payment('圣诞／新年优惠')?.amount).toBe('− 150 美元');
    });

    it('shows exam gifts only for a qualifying course', () => {
      expect(student().examBenefits).toEqual([]);
      expect(page.quoteImageData.paymentItems.some(row => row.label.includes('考试'))).toBeFalse();
      page.selectedCourseId = 'ielts-course';
      page.selectedWeeks = 12;
      expect(student().examBenefits.join('')).toContain('雅思课程（含预备雅思）12周及以上');
      expect(page.quoteImageData.paymentItems.find(row => row.label.includes('考试'))?.amount).toBe('按课程赠送');
    });

    it('keeps a 2026 student on 2026 tuition across the year end but uses dated local fees', () => {
      page.selectedStartDate = '2026-12-20';
      expect(student().tuition).toBe(935);
      expect(localFee('管理费')?.total).toBe(2228.57);
    });
  });

  describe('2027 quotes', () => {
    it('uses the 2027 defaults and keeps local fees and image notes identical', () => {
      expect(student().tuition).toBe(982);
      expect(student().accommodation).toBe(735);
      expect(student().sidaDiscount).toBe(171.7);
      expect(student().offSeasonDiscount).toBe(77.27);
      expect(page.quoteUsd).toBe(1593.03);
      expect(page.estimatedLocalFeeTotal).toBe(19600);
      expect(page.quoteError).toBe('');
      expect(page.quoteImageData.totalUsd).toBe(page.quoteUsdText);
      // Rows that do not apply (quantity 0) become one 本次不产生 row in the image; every other note is identical.
      const imageRows = page.quoteImageData.localFeeItems!;
      const applied = page.estimatedLocalFees.filter(row => row.quantity > 0 || row.total > 0);
      expect(imageRows.filter(row => row.label !== '本次不产生').map(row => row.note)).toEqual(applied.map(row => row.note));
      expect(imageRows.find(row => row.label === '本次不产生')?.note).toContain('ACR-I CARD');
      expect(page.optionalFeeItems.find(row => row.label.includes('接机'))?.amount).toBe('1,200 比索');
      expect(page.optionalFeeItems.some(row => row.label === 'ID-Load预存')).toBeTrue();
    });

    it('quotes Pre-IELTS at the IELTS course price in 2026 and 2027', () => {
      page.quotePlan.courses[0].optionId = 'ielts-course';
      const ieltsQuote = page.quoteUsd;
      page.quotePlan.courses[0].optionId = 'pre-ielts-course';
      expect(student().tuition).toBe(1152);
      expect(page.quoteUsd).toBe(ieltsQuote);
      expect(page.quoteError).toBe('');
      use2026();
      expect(student().tuition).toBe(1097);
    });

    it('honors September 28 old / September 29 new and the grandfather end', () => {
      student().selectedRegistrationDate = '2026-09-28';
      expect(student().tuition).toBe(935);
      expect(student().accommodation).toBe(700);
      expect(student().offSeasonDiscount).toBe(0);
      expect(page.quoteUsd).toBe(1596.5);
      page.selectedStartDate = '2027-05-23';
      expect(page.quoteError).toBe('');
      page.selectedStartDate = '2027-05-30';
      expect(page.quoteError).toContain('尚未确认');
      student().selectedRegistrationDate = '2026-09-29';
      expect(page.quoteError).toBe('');
      expect(student().tuition).toBe(982);
    });

    for (const [arrival, expected] of [['2027-05-23', true], ['2027-05-30', false], ['2027-08-22', false], ['2027-08-29', true], ['2027-12-26', true]] as const) {
      it(`checks first-Monday promotion admission for ${arrival}`, () => {
        student().selectedRegistrationDate = '2027-01-01';
        page.selectedStartDate = arrival;
        page.selectedRoomId = 'no-window-twin';
        page.selectedCourseId = 'toeic-course';
        expect(student().offSeasonDiscount > 0).toBe(expected);
        expect(student().noWindowDiscount > 0).toBe(expected);
        expect(student().examBenefits.length > 0).toBe(expected);
      });
    }

    it('does not give later-entry offers to a student who started in the blackout', () => {
      student().selectedRegistrationDate = '2027-01-01';
      page.selectedStartDate = '2027-08-22';
      page.selectedWeeks = 8;
      split('course', [1, 7]);
      split('room', [1, 7], ['regular-quad', 'no-window-twin']);
      expect(student().offSeasonDiscount).toBe(0);
      expect(student().noWindowDiscount).toBe(0);
    });

    it('enforces the early-summer minimum and charges only the eight summer study weeks', () => {
      page.selectedStartDate = '2027-07-04';
      expect(page.quoteError).toContain('至少8周');
      page.selectedWeeks = 8;
      expect(page.quoteError).toBe('');
      expect(student().peakWeeks).toBe(8);
      expect(student().seasonalSurcharge).toBe(320);
      expect(payment('暑假附加费')?.note).toContain('40美元／周 × 8周');
      expect(payment('暑假附加费')?.note).toContain('不参与折扣');
      expect(page.peakRate2027).toBe(40);
      page.selectedWeeks = 12;
      expect(student().peakWeeks).toBe(8);
      page.selectedStartDate = '2027-06-06';
      page.selectedWeeks = 4;
      expect(page.quoteError).toBe('');
      expect(student().seasonalSurcharge).toBe(0);
      expect(student().offSeasonDiscount).toBe(0);
    });

    it('allows a four-week summer quote after the early registration period', () => {
      page.selectedStartDate = '2027-07-04';
      student().selectedRegistrationDate = '2027-01-01';
      expect(page.quoteError).toBe('');
      expect(student().seasonalSurcharge).toBe(160);
    });

    for (const [weeks, amount] of [[4, 50], [7, 50], [8, 100], [12, 150], [16, 200], [20, 250], [24, 300]]) {
      it(`applies the no-window tier ${weeks} weeks / ${amount} dollars`, () => {
        page.selectedRoomId = 'no-window-single';
        page.selectedWeeks = weeks;
        expect(student().noWindowDiscount).toBe(amount);
      });
    }

    it('adds eligible room segments without counting ordinary-room weeks', () => {
      page.selectedWeeks = 8;
      split('room', [2, 2, 4], ['no-window-single', 'no-window-twin', 'regular-quad']);
      expect(student().noWindowDiscount).toBe(50);
    });

    it('uses the exact 1/2/3-week prices and blocks the unlisted one-week quad', () => {
      page.selectedCourseId = 'general-esl-light';
      page.selectedRoomId = 'regular-twin';
      for (const [weeks, tuition, room] of [[1, 287, 362], [2, 455, 573], [3, 595, 750]]) {
        page.selectedWeeks = weeks;
        expect(page.quoteError).toBe('');
        expect(student().tuition).toBe(tuition);
        expect(student().accommodation).toBe(room);
        expect(student().offSeasonDiscount).toBe(0);
      }
      page.selectedWeeks = 1;
      page.selectedRoomId = 'regular-quad';
      expect(page.quoteError).toContain('短住');
      page.selectedWeeks = 2;
      expect(student().accommodation).toBe(478);
      expect(page.quoteError).toBe('');
      page.selectedCourseId = 'ielts-course';
      expect(page.quoteError).toContain('暂无');
    });

    it('prices split rows from the student total course weeks', () => {
      split('course', [1, 3], ['general-esl-light', 'general-esl']);
      split('room', [2, 2], ['regular-twin', 'regular-quad']);
      expect(student().tuition).toBe(175 + 736.5);
      expect(student().accommodation).toBe(441 + 367.5);
      expect(page.quoteError).toBe('');
    });

    for (const [id, weeks, price] of [['toeic-guarantee', 12, 3566], ['ielts-guarantee-8-weeks', 8, 2750], ['ielts-guarantee-12-weeks', 12, 3569]] as const) {
      it(`keeps the exact ${id} package and rejects other lengths`, () => {
        page.selectedCourseId = id;
        page.selectedWeeks = weeks;
        expect(student().tuition).toBe(price);
        expect(page.quoteError).toBe('');
        if (weeks === 12) {
          split('course', [4, 4, 4]);
          expect(student().tuition).toBe(price);
          expect(page.quoteError).toBe('');
        }
        page.quotePlan.courses.splice(1);
        page.selectedWeeks = 4;
        expect(page.quoteError).toContain('须一次注册');
        expect(student().examBenefits).toEqual([]);
      });
    }

    it('keeps specialty course lengths', () => {
      page.selectedCourseId = 'business-english';
      page.selectedWeeks = 12;
      expect(page.quoteError).toContain('4／8周');
      page.selectedCourseId = 'tesol';
      expect(page.quoteError).toBe('');
      expect(student().tuition).toBe(3276);
      page.selectedWeeks = 16;
      expect(page.quoteError).toContain('4／8／12周');
    });

    it('prices parent-child courses only in the premium twin, triple or quad rooms', () => {
      page.selectedCourseId = 'pcp-intensive-child';
      expect(page.quoteError).toContain('高级双人');
      page.selectedRoomId = 'premium-triple';
      expect(page.quoteError).toBe('');
      expect(student().tuition).toBe(1197);
      expect(student().accommodation).toBe(893);
      page.selectedCourseId = 'pcp-basic';
      page.selectedWeeks = 2;
      expect(student().tuition).toBe(455);
      student().selectedRegistrationDate = '2026-09-01';
      page.selectedStartDate = '2026-11-01';
      expect(page.quoteError).toContain('暂无');
    });

    it('prices the parent-child child course at the off-season rate except in the summer peak weeks', () => {
      page.selectedCourseId = 'pcp-intensive-child';
      page.selectedRoomId = 'premium-twin';
      page.selectedStartDate = '2027-06-20';
      page.selectedWeeks = 8;
      // 06/20 and 06/27 are off-season; 07/04–08/08 are six peak weeks.
      expect(page.quoteError).toBe('');
      expect(student().tuition).toBe(1197 / 4 * 2 + 1092 / 4 * 6);
      expect(student().seasonalSurcharge).toBe(240);
      student().selectedRegistrationDate = '2027-01-05';
      page.selectedStartDate = '2027-07-04';
      page.selectedWeeks = 2;
      expect(student().tuition).toBe(710);
      page.selectedStartDate = '2027-06-27';
      expect(student().tuition).toBe(778 / 2 + 710 / 2);
      page.selectedStartDate = '2027-09-05';
      expect(student().tuition).toBe(778);
      // The parent course keeps one price all year.
      page.selectedCourseId = 'pcp-intensive-parent';
      page.selectedStartDate = '2027-07-04';
      const peak = student().tuition;
      page.selectedStartDate = '2027-09-05';
      expect(student().tuition).toBe(peak);
    });

    it('blocks Light ESL for any class day in July or August', () => {
      page.selectedCourseId = 'general-esl-light';
      page.selectedStartDate = '2027-05-30';
      page.selectedWeeks = 4;
      expect(page.quoteError).toBe('');
      page.selectedStartDate = '2027-06-27';
      expect(page.quoteError).toContain('7、8月不开课');
      page.selectedStartDate = '2027-08-29';
      expect(page.quoteError).toContain('7、8月不开课');
      page.selectedStartDate = '2027-09-05';
      expect(page.quoteError).toBe('');
      student().selectedRegistrationDate = '2026-06-01';
      page.selectedStartDate = '2026-08-02';
      expect(page.quoteError).toContain('7、8月不开课');
      // A Light row before July with another course over the summer is fine.
      page.selectedStartDate = '2027-05-30';
      student().selectedRegistrationDate = '2026-09-29';
      page.selectedWeeks = 8;
      split('course', [4, 4], ['general-esl-light', 'general-esl']);
      expect(page.quoteError).toBe('');
    });

    it('charges a second SSP and the CRTV only for stays over 24 weeks', () => {
      const ssp = () => localFee('SSP特殊')!;
      const crtv = () => localFee('CRTV')!;
      page.selectedWeeks = 24;
      expect(page.quoteError).toBe('');
      expect(ssp().quantity).toBe(1);
      expect(crtv().total).toBe(0);
      expect(page.quoteImageData.localFeeItems!.find(row => row.label === '本次不产生')?.note).toContain('CRTV');
      const total24 = page.estimatedLocalFeeTotal;
      page.selectedWeeks = 25;
      expect(page.quoteError).toBe('');
      expect(ssp().quantity).toBe(2);
      expect(ssp().total).toBe(15600);
      expect(crtv().total).toBe(1400);
      expect(crtv().note).toContain('超过24周');
      expect(page.quoteImageData.localFeeItems!.some(row => row.label.includes('CRTV'))).toBeTrue();
      expect(page.estimatedLocalFeeTotal).toBeGreaterThan(total24 + 7800 + 1400 - 1);
      page.selectedWeeks = 48;
      expect(page.quoteError).toBe('');
      expect(ssp().quantity).toBe(2);
      expect(crtv().quantity).toBe(1);
      student().visaType = 'work';
      expect(crtv().total).toBe(0);
      expect(crtv().note).toContain('是否免收请由顾问向学校确认');
    });

    it('never gives a 2027 exam gift to grandfathered registrations', () => {
      student().selectedRegistrationDate = '2026-09-28';
      page.selectedWeeks = 12;
      page.selectedCourseId = 'ielts-course';
      expect(student().examBenefits).toEqual([]);
      student().selectedRegistrationDate = '2026-09-29';
      expect(student().examBenefits.join('')).toContain('赠1次');
      split('course', [4, 4, 4]);
      expect(student().examBenefits.length).toBe(1);
    });

    for (const [weeks, count] of [[4, 1], [8, 2], [12, 3], [24, 6]]) {
      it(`gives ${count} TOEIC exams for ${weeks} weeks without a cash deduction`, () => {
        page.selectedWeeks = weeks;
        page.selectedCourseId = 'toeic-course';
        const cost = page.quoteUsd;
        expect(student().examBenefits.join('')).toContain(`赠${count}次`);
        const content = createDefaultCpilsContentConfig();
        content.quoteSettings.promotions.find(rule => rule.id === 'cpils-toeic-exam-2027')!.enabled = false;
        page['applyContentConfig'](content);
        expect(student().examBenefits).toEqual([]);
        expect(page.quoteUsd).toBe(cost);
      });
    }
  });

  describe('2027 poster offers (November 2026)', () => {
    const rules = () => page.cpilsContent.quoteSettings.promotions;

    it('gives 75 dollars for Easter to 4+ week stays registered in time that cover the Easter week', () => {
      student().selectedRegistrationDate = '2026-11-22';
      page.selectedStartDate = '2027-03-07';
      const before = page.quoteUsd;
      expect(student().holidayDiscount2027).toBe(0);
      student().selectedRegistrationDate = '2026-11-23';
      expect(student().holidayDiscount2027).toBe(75);
      expect(payment('2027复活节优惠')?.amount).toBe('− 75 美元');
      // The deduction comes off in full, after the Sida 90% and the school 95%.
      expect(page.quoteUsd).toBeCloseTo(before - 75, 2);
      student().selectedRegistrationDate = '2027-03-22';
      expect(student().holidayDiscount2027).toBe(0);
      student().selectedRegistrationDate = '2027-03-01';
      page.selectedStartDate = '2027-03-28';
      expect(student().holidayDiscount2027).toBe(0);
      page.selectedStartDate = '2027-03-14';
      page.selectedWeeks = 3;
      expect(student().holidayDiscount2027).toBe(0);
    });

    it('gives the larger of the 2027 Christmas (50) and Christmas and New Year (100) offers', () => {
      student().selectedRegistrationDate = '2027-06-01';
      page.selectedStartDate = '2027-11-28';
      expect(student().holidayDiscount2027).toBe(50);
      expect(payment('2027圣诞优惠')?.amount).toBe('− 50 美元');
      page.selectedWeeks = 5;
      expect(student().holidayDiscount2027).toBe(100);
      expect(payment('2027圣诞及新年优惠')?.amount).toBe('− 100 美元');
      expect(payment('2027圣诞优惠')).toBeUndefined();
      student().selectedRegistrationDate = '2027-12-27';
      expect(student().holidayDiscount2027).toBe(0);
    });

    for (const [weeks, amount] of [[4, 50], [8, 100], [12, 150]]) {
      it(`takes ${amount} dollars off ${weeks} weeks of a 2027 career course`, () => {
        page.selectedCourseId = 'tesol';
        page.selectedWeeks = weeks;
        expect(page.quoteError).toBe('');
        expect(student().careerDiscount).toBe(amount);
        expect(payment('2027职业培训课程优惠')?.amount).toBe(`− ${amount} 美元`);
      });
    }

    it('adds the weeks of several career courses and skips other courses and old-price registrations', () => {
      page.selectedWeeks = 16;
      split('course', [8, 8], ['tesol', 'medical-english']);
      expect(student().careerWeeks).toBe(16);
      expect(student().careerDiscount).toBe(200);
      split('course', [8, 8], ['tesol', 'general-esl']);
      expect(student().careerDiscount).toBe(100);
      split('course', [16], ['general-esl']);
      expect(student().careerDiscount).toBe(0);
      expect(payment('2027职业培训课程优惠')).toBeUndefined();
      page.selectedWeeks = 4;
      page.selectedCourseId = 'tesol';
      student().selectedRegistrationDate = '2026-09-28';
      expect(student().careerDiscount).toBe(0);
    });

    it('gifts two weekend activities to 8+ week courses starting by May 29 without changing the price', () => {
      page.selectedWeeks = 8;
      expect(student().activityBenefits.length).toBe(1);
      const gift = page.schoolPaymentItems.find(row => row.label === '2027周末活动赠送');
      expect(gift?.note).toContain('奥斯洛布观鲸鲨1次');
      expect(page.quoteImageData.paymentItems.some(row => row.label === '2027周末活动赠送')).toBeTrue();
      const cost = page.quoteUsd;
      const content = createDefaultCpilsContentConfig();
      content.quoteSettings.promotions.find(rule => rule.id === 'cpils-weekend-2027')!.enabled = false;
      page['applyContentConfig'](content);
      expect(student().activityBenefits).toEqual([]);
      expect(page.quoteUsd).toBe(cost);
      page['applyContentConfig'](createDefaultCpilsContentConfig());
      page.selectedWeeks = 4;
      expect(student().activityBenefits).toEqual([]);
      page.selectedWeeks = 8;
      page.selectedStartDate = '2027-05-30';
      expect(student().activityBenefits).toEqual([]);
    });

    it('hides an offer card when it ends or an employee turns its rule off', () => {
      const easter = () => page.visibleOffers.some(card => card.title === '复活节优惠');
      jasmine.clock().install();
      try {
        jasmine.clock().mockDate(new Date(2027, 2, 21));
        expect(easter()).toBeTrue();
        jasmine.clock().mockDate(new Date(2027, 2, 22));
        expect(easter()).toBeFalse();
        jasmine.clock().mockDate(new Date(2027, 0, 10));
        const content = createDefaultCpilsContentConfig();
        content.quoteSettings.promotions.find(rule => rule.id === 'cpils-easter-2027')!.enabled = false;
        page['applyContentConfig'](content);
        expect(easter()).toBeFalse();
        expect(page.visibleOffers.some(card => card.title === '思达启航折扣')).toBeTrue();
      } finally {
        jasmine.clock().uninstall();
      }
    });

    it('adds the five poster offers to version-2 content once and keeps an employee switch', () => {
      const ids = ['cpils-easter-2027', 'cpils-christmas-2027', 'cpils-new-year-2027', 'cpils-career-2027', 'cpils-weekend-2027'];
      expect(ids.every(id => rules().some(rule => rule.id === id && rule.enabled))).toBeTrue();
      const old = createDefaultCpilsContentConfig();
      old.quoteSettings.cpilsPolicy!.version = 2;
      old.quoteSettings.promotions = old.quoteSettings.promotions.filter(rule => !ids.includes(rule.id) || rule.id === 'cpils-career-2027');
      old.quoteSettings.promotions.find(rule => rule.id === 'cpils-career-2027')!.enabled = false;
      const migrated = cloneCpilsContentConfig(old);
      expect(migrated.quoteSettings.cpilsPolicy!.version).toBe(5);
      expect(ids.map(id => migrated.quoteSettings.promotions.filter(rule => rule.id === id).length)).toEqual([1, 1, 1, 1, 1]);
      expect(migrated.quoteSettings.promotions.find(rule => rule.id === 'cpils-career-2027')!.enabled).toBeFalse();
      expect(cloneCpilsContentConfig(migrated)).toEqual(migrated);
    });

    it('rewrites untouched version-4 discount wording once for the cheapest order', () => {
      const description = (config: ReturnType<typeof createDefaultCpilsContentConfig>, id: string) =>
        config.quoteSettings.promotions.find(rule => rule.id === id)!.description;
      expect(description(page.cpilsContent, 'cpils-sida')).toBe('课程费和住宿费按原价享9折，学校优惠在此之后叠加。');
      expect(description(page.cpilsContent, 'cpils-off-season-fall')).toBe('思达启航9折后再享95折；单个课程或住宿项目须满4周。');
      const old = cloneCpilsContentConfig(createDefaultCpilsContentConfig());
      old.quoteSettings.cpilsPolicy!.version = 4;
      old.quoteSettings.promotions.find(rule => rule.id === 'cpils-sida')!.description = '学校优惠之后，课程费和住宿费再享9折。';
      old.quoteSettings.promotions.find(rule => rule.id === 'cpils-off-season-fall')!.description = '员工改过的说明。';
      const migrated = cloneCpilsContentConfig(old);
      expect(migrated.quoteSettings.cpilsPolicy!.version).toBe(5);
      expect(description(migrated, 'cpils-sida')).toBe('课程费和住宿费按原价享9折，学校优惠在此之后叠加。');
      expect(description(migrated, 'cpils-off-season-fall')).toBe('员工改过的说明。');
    });

    it('gives Pre-IELTS the official IELTS exam from 12 weeks, also added up with the IELTS course', () => {
      page.selectedCourseId = 'pre-ielts-course';
      page.selectedWeeks = 8;
      expect(page.quoteError).toBe('');
      expect(student().examBenefits).toEqual([]);
      page.selectedWeeks = 16;
      expect(student().examBenefits).toEqual(['雅思课程（含预备雅思）一次注册12周及以上：赠1次雅思官方考试']);
      page.selectedWeeks = 12;
      split('course', [4, 8], ['pre-ielts-course', 'ielts-course']);
      expect(student().examBenefits.length).toBe(1);
      split('course', [8, 4], ['pre-ielts-course', 'general-esl']);
      expect(student().examBenefits).toEqual([]);
      expect(page.courseHighlights['pre-ielts-course']?.text).toContain('含预备雅思');
    });

    it('gives the 8-week IELTS Guarantee one official IELTS exam, once, inside the 2027 exam terms', () => {
      page.selectedCourseId = 'ielts-guarantee-8-weeks';
      page.selectedWeeks = 8;
      expect(page.quoteError).toBe('');
      expect(student().examBenefits).toEqual(['雅思保分班（8周）：一次性注册8周送1次雅思官方考试']);
      expect(page.quoteImageData.paymentItems.find(row => row.label.includes('考试'))?.amount).toBe('按课程赠送');
      page.selectedWeeks = 12;
      split('course', [8, 4], ['ielts-guarantee-8-weeks', 'ielts-course']);
      expect(student().examBenefits).toEqual(['雅思课程（含预备雅思）一次注册12周及以上：赠1次雅思官方考试']);
      page.selectedCourseId = 'ielts-guarantee-8-weeks';
      page.selectedWeeks = 8;
      page.selectedStartDate = '2027-06-06';
      expect(student().examBenefits).toEqual([]);
      expect(page.courseHighlights['ielts-guarantee-8-weeks']?.badge).toBe('注册8周送1次官方考试');
    });

    it('adds Pre-IELTS to the IELTS exam gift of version-2 content once', () => {
      const old = createDefaultCpilsContentConfig();
      old.quoteSettings.cpilsPolicy!.version = 2;
      const exam = old.quoteSettings.promotions.find(rule => rule.id === 'cpils-ielts-exam-2027')!;
      exam.eligibleCourseIds = ['ielts-course', 'ielts-guarantee-12-weeks'];
      exam.description = '雅思课程一次注册12周及以上，赠1次官方考试，可与其他优惠同享。';
      const migrated = cloneCpilsContentConfig(old).quoteSettings.promotions.find(rule => rule.id === 'cpils-ielts-exam-2027')!;
      expect(migrated.eligibleCourseIds).toEqual(['ielts-course', 'ielts-guarantee-12-weeks', 'pre-ielts-course', 'ielts-guarantee-8-weeks']);
      expect(migrated.description).toBe('雅思课程（含预备雅思）一次注册12周及以上，或雅思保分班一次性注册8周，赠1次官方考试，可与其他优惠同享。');
    });
  });

  describe('visa fees (June 2026 handbook)', () => {
    const extension = () => localFee('续签')?.total ?? 0;
    const acr = () => localFee('外国人身份证');
    const arp = () => localFee('ARP');

    it('charges a 30-day visa 5,130 then 6,400, ACR at the first extension and ARP at the second', () => {
      student().visaType = 'tourist30';
      page.selectedWeeks = 4;
      expect(extension()).toBe(0);
      expect(acr()?.quantity).toBe(0);
      page.selectedWeeks = 5;
      expect(extension()).toBe(5130);
      expect(acr()?.total).toBe(4000);
      expect(arp()?.total).toBe(0);
      page.selectedWeeks = 9;
      expect(extension()).toBe(11530);
      expect(acr()?.total).toBe(4000);
      expect(arp()?.total).toBe(200);
    });

    it('starts a 59-day visa at the second extension step', () => {
      student().visaType = 'tourist59';
      page.selectedWeeks = 8;
      expect(extension()).toBe(0);
      expect(acr()?.quantity).toBe(0);
      page.selectedWeeks = 9;
      expect(extension()).toBe(6400);
      expect(acr()?.total).toBe(4000);
      expect(arp()?.total).toBe(200);
      page.selectedWeeks = 13;
      expect(extension()).toBe(10840);
      expect(acr()?.quantity).toBe(1);
    });

    it('keeps long-term visa confirmation notes in the image and group rows', () => {
      page.setQuoteMode('group');
      student(1).selectedRegistrationDate = '2026-09-29';
      student(1).quotePlan.updateStartDate('course', student(1).quotePlan.courses[0].id, '2027-01-03');
      student(1).visaType = 'work';
      const fees = page.quoteImageData.localFeeItems!;
      expect(fees.find(row => row.label.includes('学生2') && row.label.includes('SSP特殊'))?.note).toContain('是否免收请由顾问向学校确认');
      // The image merges rows that do not apply (quantity 0) into one 本次不产生 row; rows waived for the work visa keep their own.
      const kept = page.estimatedLocalFees.filter(row => row.quantity > 0 || row.total > 0 || row.note.includes('是否免收请由顾问向学校确认'));
      expect(fees.filter(row => row.label !== '本次不产生').map(row => row.note)).toEqual(kept.map(row => row.note));
      expect(fees.filter(row => row.label === '本次不产生').length).toBe(1);
      expect(page.estimatedLocalFeeTotal).toBe(19600 + 2400 + 800 + 2000 + 2500 + 100 + 200);
    });
  });

  describe('group quotes and published content', () => {
    it('prices each student separately and keeps inactive edits out of the total', () => {
      page.setQuoteMode('group');
      student(1).selectedRegistrationDate = '2026-09-28';
      student(1).quotePlan.updateStartDate('course', student(1).quotePlan.courses[0].id, '2027-01-03');
      student(1).returningStudent = true;
      expect(page.quoteUsd).toBeCloseTo(1593.03 + 1471.5, 2);
      expect(page.quoteHeading).toBe('CPILS 2人报价');
      expect(page.quoteImageData.paymentItems.filter(row => row.label === '注册费').length).toBe(1);
      page.setQuoteMode('single');
      expect(page.quoteUsd).toBe(1593.03);
      page.setQuoteMode('group');
      expect(student(1).returningStudent).toBeTrue();
    });

    it('keeps quote-image copy editable without changing calculated amounts', () => {
      const total = page.quoteUsd;
      const content = createDefaultCpilsContentConfig();
      content.quoteImageSettings.paymentSectionTitle = '员工修改后的学校费用';
      content.quoteImageSettings.footerNotes = ['员工修改后的报价说明'];
      page['applyContentConfig'](content);
      expect(page.quoteImageData.paymentSectionTitle).toBe('员工修改后的学校费用');
      expect(page.quoteImageData.importantNotes).toContain('员工修改后的报价说明');
      expect(page.quoteUsd).toBe(total);
    });

    it('upgrades old published content once while keeping employee copy and edited prices', () => {
      const old = createDefaultCpilsContentConfig();
      delete old.quoteSettings.cpilsPolicy;
      old.courses[0].tuition = 999;
      old.courses[0].tuition2027 = 999;
      old.courses[0].note = old.courses[0].suitable = '适合基础到进阶综合提升。';
      old.courses[0].name = 'General ESL';
      old.courses = old.courses.filter(item => !item.id.startsWith('pcp-'));
      old.quoteSettings.promotions = old.quoteSettings.promotions.filter(rule => !rule.id.endsWith('-2027'));
      old.quoteImageSettings.footerNotes = ['员工保留说明'];
      const migrated = cloneCpilsContentConfig(old);
      expect(migrated.courses[0].tuition).toBe(999);
      expect(migrated.courses[0].tuition2027).toBe(982);
      expect(migrated.courses[0].name).toBe('普通ESL');
      expect(migrated.courses.filter(item => item.id.startsWith('pcp-')).length).toBe(3);
      expect(migrated.localFees.find(item => item.id === 'arp')?.amount).toBe(200);
      expect(migrated.quoteImageSettings.footerNotes).toEqual(['员工保留说明']);
      migrated.courses[0].tuition2027 = 1001;
      expect(cloneCpilsContentConfig(migrated)).toEqual(migrated);
      page['applyContentConfig'](migrated);
      expect(student().tuition).toBe(1001);
    });

    it('moves untouched second-extension ACR and ARP notes to the first-extension wording once', () => {
      const old = createDefaultCpilsContentConfig();
      const acrNote = '第二次续签时办理（59天签证的首次续签即为第二次），学校统一带队到移民局。';
      const arpNote = '与ACR I-CARD同时办理一次；长期签证另行确认。';
      old.localFees.find(item => item.id === 'acr-i-card')!.note = acrNote;
      old.localFees.find(item => item.id === 'arp')!.note = arpNote;
      old.quoteImageSettings.localFeeNotes = { ...old.quoteImageSettings.localFeeNotes, 'acr-i-card': acrNote, arp: '员工写的ARP说明' };
      const migrated = cloneCpilsContentConfig(old);
      expect(migrated.localFees.find(item => item.id === 'acr-i-card')?.note).toContain('第一次续签时办理');
      expect(migrated.localFees.find(item => item.id === 'arp')?.note).toContain('第二次续签时办理一次');
      expect(migrated.quoteImageSettings.localFeeNotes!['acr-i-card']).toContain('第一次续签时办理');
      expect(migrated.quoteImageSettings.localFeeNotes!['arp']).toBe('员工写的ARP说明');
      migrated.localFees.find(item => item.id === 'acr-i-card')!.note = acrNote;
      expect(cloneCpilsContentConfig(migrated).localFees.find(item => item.id === 'acr-i-card')?.note).toBe(acrNote);
    });

    it('keeps a course an employee already edited', () => {
      const content = createDefaultCpilsContentConfig();
      content.quoteSettings.cpilsPolicy!.version = 1;
      const esl = content.courses.find(item => item.id === 'general-esl')!;
      esl.name = 'General ESL';
      esl.note = esl.suitable = '员工写的说明';
      const migrated = cloneCpilsContentConfig(content);
      const result = migrated.courses.find(item => item.id === 'general-esl')!;
      expect(result.name).toBe('General ESL');
      expect(result.note).toBe('员工写的说明');
    });

    it('loads old published content through the page start-up', () => {
      const old = createDefaultCpilsContentConfig();
      delete old.quoteSettings.cpilsPolicy;
      old.courses[0].tuition2027 = 935;
      spyOn(schoolService, 'getSchools').and.returnValue(of([{ id: 'cpils', name: 'CPILS' }]) as never);
      spyOn(TestBed.inject(SchoolContentService), 'getPublished').and.returnValue(of({ content: old }) as never);
      page.ngOnInit();
      expect(student().tuition).toBe(982);
      expect(cpilsPriceYear(page.cpilsContent, student())).toBe(2027);
    });

    it('validates registration dates, future years and Sunday starts', () => {
      student().selectedRegistrationDate = '';
      expect(page.quoteError).toContain('报名日');
      student().selectedRegistrationDate = '2027-01-05';
      expect(page.quoteError).toContain('不能晚于');
      student().selectedRegistrationDate = '2026-09-29';
      page.selectedStartDate = '2028-01-02';
      expect(page.quoteError).toContain('尚未确认');
      page.quotePlan.courses[0].startDate = '2027-01-04';
      expect(page.quoteError).toContain('周日');
    });
  });
});

import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { cloneGitcContentConfig, createDefaultGitcContentConfig, isGitcContentConfig } from './gitc-content-config';
import { GitcCebuSchoolComponent } from './gitc-cebu-school.component';
import { GitcIloiloSchoolComponent } from './gitc-iloilo-school.component';
import { gitcGuaranteeArrivals, gitcIsGuaranteeArrival, gitcPeriodFee } from './gitc-page-quote';
import { gitcListsCurrentPrices } from './gitc-page-profile';
import type { GitcSchoolPageComponent } from './gitc-school-page';

// The two GITC College pages on the shared Philippine school template. Expected amounts are worked out by hand from
// GITC's own tables: the current price list (Chinese manual 2026-09-03) for first arrivals before 2027-02-14, the list
// from 2027-02-15 (English brochure 2026-11-11, Iloilo score-guarantee sheet 2026-11-26) from then on, and the local-fee
// sheet of 2026-09-16 / the 2027 brochure. Deposits stay outside the local-fee total; the ACR I-Card comes with the
// first visa extension (user rule 2026-11-24), where GITC's own table adds it from week 9.
describe('GITC College pages on the shared template', () => {
  const providers = () => [
    { provide: SchoolService, useValue: { getSchools: () => of([]) } },
    { provide: SchoolContentService, useValue: { getPublished: () => of(null) } },
    { provide: ExchangeRateService, useValue: { getLatestCnyRates: () => of({ date: chinaToday(), usdToCny: 7, phpPerCny: 8 }) } },
    { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
    { provide: ElementRef, useValue: new ElementRef(document.createElement('div')) },
  ];
  const create = <T extends GitcSchoolPageComponent>(type: new () => T): T => {
    TestBed.configureTestingModule({ providers: providers() });
    return TestBed.runInInjectionContext(() => new type());
  };
  const localTotal = (page: GitcSchoolPageComponent) => page.estimatedLocalFees.reduce((sum, fee) => sum + fee.total, 0);
  const localFee = (page: GitcSchoolPageComponent, item: string) =>
    page.estimatedLocalFees.find(fee => fee.item.startsWith(item))?.total ?? 0;

  describe('Iloilo campus', () => {
    let page: GitcIloiloSchoolComponent;
    beforeEach(() => {
      page = create(GitcIloiloSchoolComponent);
      page.selectedStartDate = '2027-01-03';
    });
    const student = () => page.students[0];

    it('prices first arrivals before 2027-02-14 on the current list for the whole stay', () => {
      expect(page.selectedCourseId).toBe('esl-regular');
      expect(page.selectedRoomId).toBe('os-single-b');
      expect(page.quote.quoteUsd).toBe(100 + 800 + 510);
      page.selectedWeeks = 12;
      expect(page.quote.quoteUsd).toBe(100 + 2400 + 1530);
      page.selectedCourseId = 'esl-basic';
      page.selectedRoomId = 'avida-single';
      page.selectedWeeks = 4;
      // The current package table: Basic + Avida single 1,350.
      expect(page.quote.quoteUsd - 100).toBe(1350);
    });

    it('matches the score-guarantee sheet from the 15 February 2027 intake', () => {
      page.selectedStartDate = '2027-02-14';
      page.selectedCourseId = 'ielts-guarantee';
      page.selectedWeeks = 12;
      // 12 weeks with One Spatial Single B: 5,700 dollars, plus the 100-dollar registration.
      expect(student().quoteError).toBe('');
      expect(page.quote.quoteUsd).toBe(5800);
      page.selectedWeeks = 24;
      expect(page.quote.quoteUsd).toBe(11500);
      page.selectedRoomId = 'os-single-a';
      page.selectedWeeks = 16;
      expect(page.quote.quoteUsd).toBe(2050 * 4 + 100);
      expect(page.quoteImageData.headingText).toContain('16周报价');
    });

    it('keeps guarantee courses to 12–24 weeks and the third-Monday intakes', () => {
      page.selectedStartDate = '2027-02-14';
      page.selectedCourseId = 'toeic-guarantee';
      page.selectedWeeks = 8;
      expect(student().quoteError).toContain('须读12、16、20或24周');
      page.selectedWeeks = 12;
      page.selectedStartDate = '2027-03-07';
      expect(student().quoteError).toContain('2027/03/14');
      page.selectedStartDate = '2027-03-14';
      expect(student().quoteError).toBe('');
      expect(gitcGuaranteeArrivals('2027-01-01', 4)).toEqual(['2027-01-17', '2027-02-14', '2027-03-14', '2027-04-18']);
      expect(gitcIsGuaranteeArrival('2027-05-16')).toBeTrue();
      expect(gitcIsGuaranteeArrival('2027-05-09')).toBeFalse();
    });

    it('does not quote 1–3 week stays, whose room prices GITC has not given', () => {
      page.selectedWeeks = 2;
      expect(student().quoteError).toContain('暂不支持2周报价');
    });

    it('adds extra one-to-one classes and waives registration for returning students', () => {
      page.selectedStartDate = '2027-02-14';
      page.selectedWeeks = 8;
      student().extraOneToOne = 1;
      expect(page.quote.quoteUsd).toBe(100 + 1700 + 1200 + 300);
      student().returningStudent = true;
      expect(page.quote.quoteUsd).toBe(1700 + 1200 + 300);
    });

    it('estimates local fees from GITC\'s tables', () => {
      page.selectedStartDate = '2027-02-14';
      page.selectedWeeks = 12;
      student().visaType = 'tourist30';
      // GITC's 12-week off-campus total 43,580 without the 2,000 deposit.
      expect(localTotal(page)).toBe(41580);
      student().visaType = 'tourist59';
      expect(localFee(page, '签证续签')).toBe(5410);
      expect(localFee(page, 'ACR')).toBe(4000);
      page.selectedWeeks = 5;
      expect(localFee(page, '设施费')).toBe(6250);
      page.selectedStartDate = '2027-01-03';
      expect(localFee(page, '设施费')).toBe(7000);
      student().visaType = 'student';
      expect(localFee(page, 'SSP特殊学习许可')).toBe(0);
    });

    it('groups two students', () => {
      page.quote.setQuoteMode('group');
      page.students[0].quotePlan.courses[0].optionId = 'esl-basic';
      const second = page.students[1].quotePlan;
      second.courses[0].startDate = second.rooms[0].startDate = '2027-01-03';
      second.rooms[0].optionId = 'os-twin';
      expect(page.quote.quoteUsd).toBe(100 + 700 + 510 + 100 + 800 + 430);
    });
  });

  describe('Cebu campus', () => {
    let page: GitcCebuSchoolComponent;
    beforeEach(() => {
      page = create(GitcCebuSchoolComponent);
      page.selectedStartDate = '2027-02-14';
    });

    it('prices on-campus rooms and charges their water and electricity', () => {
      page.selectedCourseId = 'esl-basic';
      expect(page.selectedRoomId).toBe('campus-regular');
      // The 2027 package Basic + regular single 1,150.
      expect(page.quote.quoteUsd).toBe(1250);
      // The brochure's 4-week on-campus total 30,000 without the 5,000 deposit.
      expect(localTotal(page)).toBe(25000);
      page.selectedStartDate = '2027-01-03';
      expect(page.quote.quoteUsd).toBe(1100);
      expect(localTotal(page)).toBe(25000);
    });

    it('has no intake rule for guarantee courses and no utilities for condo rooms', () => {
      page.selectedCourseId = 'toeic-guarantee';
      page.selectedRoomId = 'condo-twin';
      page.selectedWeeks = 12;
      page.selectedStartDate = '2027-03-07';
      expect(page.students[0].quoteError).toBe('');
      expect(page.quote.quoteUsd).toBe(2050 * 3 + 100);
      expect(localFee(page, '校内宿舍水电费')).toBe(0);
    });
  });

  it('splits a fee into 4-week blocks on the current table and by the week from 2027', () => {
    expect([5, 6, 7, 9].map(weeks => gitcPeriodFee(5000, weeks, false))).toEqual([7000, 8750, 9500, 12000]);
    expect([5, 6, 7].map(weeks => gitcPeriodFee(5000, weeks, true))).toEqual([6250, 7500, 8750]);
  });

  it('lists the current prices until 2027-02-14', () => {
    expect(gitcListsCurrentPrices(new Date(2027, 1, 13))).toBeTrue();
    expect(gitcListsCurrentPrices(new Date(2027, 1, 14))).toBeFalse();
  });

  it('keeps both content documents valid', () => {
    for (const campus of ['iloilo', 'cebu'] as const) {
      const content = createDefaultGitcContentConfig(campus);
      expect(isGitcContentConfig(content, campus)).toBeTrue();
      expect(cloneGitcContentConfig(content, campus)).toEqual(content);
    }
  });
});

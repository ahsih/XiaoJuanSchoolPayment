import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { cloneSmeagContentConfig, createDefaultSmeagContentConfig } from './smeag-content-config';
import { SMEAG_PAGE_PROFILE, smeagShows2026Prices } from './smeag-page-profile';
import { SmeagCapitalSchoolPageComponent, smeagCourseIds, smeagRoomId } from './smeag-capital-school-page.component';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// SMEAG Capital on the shared Philippine school template: the 2026 price list, the 2026/2027 offer posters and
// the 2027 local-fee sheet from SMEAG's 2026-11-23 Google Drive pack; the school's 2027 notice (2026-12-04):
// tuition by registration date (2027 China list from 2027-01-01), local fees by entry date.
// Most cases register on 2026-08-01, so they use the 2026 list whatever the day the tests run.
describe('SMEAG Capital page on the shared template', () => {
  let page: SmeagCapitalSchoolPageComponent;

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
    page = TestBed.runInInjectionContext(() => new SmeagCapitalSchoolPageComponent());
    page.selectedStartDate = '2026-09-06';
    page.students[0].selectedRegistrationDate = '2026-08-01';
  });

  const student = () => page.students[0];
  const payment = (label: string) => page.schoolPaymentItems.find(row => row.label === label);
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item));

  it('prices the default four-week ESL plan with the Sida 10% and the 2026 low-season offer', () => {
    expect(page.selectedCourseId).toBe('esl-regular-ket-pet-fce');
    expect(page.selectedRoomId).toBe('campus-quad');
    // 100 registration + 840 + 780 − 162 (10%) − 4 × 25 low season
    expect(page.quote.quoteUsd).toBe(1458);
    expect(payment('思达启航折扣')?.amount).toBe('− 162 美元');
    expect(page.quoteImageData.headingText).toContain('SMEAG Capital 4周报价');
  });

  it('gives no Sida discount on partner-hotel rooms', () => {
    page.selectedRoomId = 'hotel-twin';
    // 100 + 840 + 1,260 − 84 (10% of tuition only) − 100 low season
    expect(page.quote.quoteUsd).toBe(2016);
  });

  it('adds the Christmas offer once for four weeks that touch 12/20–1/2', () => {
    page.selectedStartDate = '2026-12-13';
    // 3 of 4 weeks end by 2027/01/02: 75 low season, plus 100 Christmas
    expect(page.quote.quoteUsd).toBe(1383);
    expect(payment('2026圣诞优惠')).toBeDefined();
    page.selectedWeeks = 3;
    expect(payment('2026圣诞优惠')).toBeUndefined();
  });

  it('starts the 2027 offer with arrivals from 2027/02/28', () => {
    page.selectedStartDate = '2027-01-03';
    expect(page.quote.quoteUsd).toBe(1558);
    page.selectedStartDate = '2027-02-28';
    expect(page.quote.quoteUsd).toBe(1458);
    expect(payment('2027上半年淡季优惠')).toBeDefined();
  });

  it('waives registration for returning students and has no peak surcharge', () => {
    student().returningStudent = true;
    expect(page.quote.quoteUsd).toBe(1358);
    page.selectedStartDate = '2027-07-04';
    page.selectedWeeks = 8;
    expect(student().seasonalSurcharge).toBe(0);
    expect(payment('旺季附加费')).toBeUndefined();
  });

  it('estimates local fees like the 2027 local-fee sheet, without pickup and deposit', () => {
    page.selectedStartDate = '2027-01-03';
    expect(localFee('SSP特殊学习许可证')?.total).toBe(7800);
    expect(localFee('SSP I-CARD')?.total).toBe(4500);
    expect(localFee('设施使用费')?.total).toBe(3000);
    expect(localFee('水电费')?.total).toBe(2400);
    expect(localFee('教材费')?.total).toBe(700);
    expect(localFee('签证续签')?.quantity).toBe(0);
    // Sheet, 30-day visa, 12 weeks: 47,730 including pickup 1,200 and deposit 2,000; plus one ESL book set.
    student().visaType = 'tourist30';
    page.selectedWeeks = 12;
    expect(localFee('签证续签')?.total).toBe(11530);
    expect(localFee('VISA I-CARD')?.total).toBe(4500);
    expect(page.estimatedLocalFees.reduce((sum, fee) => sum + fee.total, 0)).toBe(47730 - 3200 + 700);
    // VISA I-CARD comes with the first extension (user rule 2026-11-24): a 30-day visa pays it from week 5,
    // a 59-day visa from week 9.
    page.selectedWeeks = 6;
    expect(localFee('VISA I-CARD')?.total).toBe(4500);
    page.selectedWeeks = 4;
    expect(localFee('VISA I-CARD')?.total).toBe(0);
    student().visaType = 'tourist59';
    page.selectedWeeks = 8;
    expect(localFee('VISA I-CARD')?.total).toBe(0);
    page.selectedWeeks = 9;
    expect(localFee('VISA I-CARD')?.total).toBe(4500);
  });

  it('charges the partner hotels a management fee instead of utilities and water and electricity', () => {
    page.selectedStartDate = '2027-01-03';
    expect(localFee('管理费')?.quantity).toBe(0);
    page.selectedRoomId = 'hotel-single';
    page.selectedWeeks = 6;
    expect(localFee('水电费')?.quantity).toBe(0);
    expect(localFee('设施使用费')?.quantity).toBe(0);
    expect(localFee('管理费')?.total).toBe(4000);
  });

  it('splits the room fees when a stay moves from the campus to a hotel', () => {
    page.selectedStartDate = '2027-01-03';
    page.selectedWeeks = 8;
    page.quotePlan.splitStay('room');
    const rows = page.quotePlan.rooms;
    expect(rows.length).toBe(2);
    rows[1].optionId = 'hotel-twin';
    const campusWeeks = rows[0].weeks;
    expect(localFee('设施使用费')?.total).toBe(3000 * Math.ceil(campusWeeks / 4));
    expect(localFee('水电费')?.total).toBe(2400 * Math.ceil(campusWeeks / 4));
    expect(localFee('管理费')?.total).toBe(2000 * Math.ceil(rows[1].weeks / 4));
  });

  it('adds ARP and the 59-day sequence when a 59-day entry needs an extension', () => {
    page.selectedWeeks = 12;
    expect(localFee('签证续签')?.total).toBe(6400);
    expect(localFee('ARP')?.total).toBe(300);
  });

  it('counts one textbook set per course type', () => {
    page.quotePlan.add('course');
    expect(page.estimatedLocalFees.filter(fee => fee.item.startsWith('教材费')).length).toBe(1);
    page.quotePlan.courses[1].optionId = 'business';
    expect(page.estimatedLocalFees.filter(fee => fee.item.startsWith('教材费')).length).toBe(2);
  });

  it('prices tuition by the registration date, whatever the arrival (the school\'s 2027 notice)', () => {
    page.selectedStartDate = '2027-02-28';
    student().selectedRegistrationDate = '2026-12-31';
    // 100 + 840 + 780 − 162 (10%) − 4 × 25 low season
    expect(page.quote.quoteUsd).toBe(1458);
    expect(page.quote.registrationNote).toContain('须2026年12月31日前在学校完成报名注册');
    student().selectedRegistrationDate = '2027-01-01';
    // 100 + 920 + 780 − 170 (10%) − 4 × 25 low season; rooms and registration did not change
    expect(page.quote.quoteUsd).toBe(1530);
    expect(page.quote.registrationNote).not.toContain('2026年12月31日');
    page.selectedRoomId = 'hotel-twin';
    // 100 + 920 + 1,260 − 92 (10% of tuition only) − 100 low season
    expect(page.quote.quoteUsd).toBe(2088);
  });

  it('refuses a registration date after the arrival', () => {
    page.selectedStartDate = '2027-01-03';
    student().selectedRegistrationDate = '2027-01-10';
    expect(student().quoteError).toContain('报名注册日不能晚于入学日期');
    student().selectedRegistrationDate = '2027-01-03';
    expect(student().quoteError).toBe('');
  });

  it('keeps the 2026 and 2027 list prices and shows the 2026 ones until 2026-12-31', () => {
    const fees = createDefaultSmeagContentConfig().courses;
    const price = (id: string) => fees.find(course => course.id === id)!;
    expect([price('esl-regular-ket-pet-fce').tuition, price('esl-regular-ket-pet-fce').tuition2027]).toEqual([840, 920]);
    expect([price('ielts-regular').tuition, price('ielts-regular').tuition2027]).toEqual([1260, 1340]);
    expect([price('business').tuition, price('business').tuition2027]).toEqual([1660, 1740]);
    expect(fees.every(course => course.tuition2027 === course.tuition + 80)).toBeTrue();
    expect(smeagShows2026Prices('2026-12-31')).toBeTrue();
    expect(smeagShows2026Prices('2027-01-01')).toBeFalse();
  });

  it('charges the July 2025 local fees for arrivals before 2027-01-01 and the 2027 sheet from then', () => {
    page.selectedStartDate = '2026-12-27';
    expect(localFee('SSP I-CARD')?.total).toBe(4300);
    expect(localFee('管理费（校内宿舍）')?.total).toBe(2000);
    expect(localFee('设施使用费')).toBeUndefined();
    expect(page.optionalFeeItems.find(item => item.label.startsWith('押金'))?.amount).toBe('3,000 比索');
    page.selectedStartDate = '2027-01-03';
    expect(localFee('SSP I-CARD')?.total).toBe(4500);
    expect(localFee('设施使用费')?.total).toBe(3000);
    expect(page.optionalFeeItems.find(item => item.label.startsWith('押金'))?.amount).toBe('2,000 比索');
  });

  it('moves a version-2 document onto the 2027 notice once and keeps edited amounts', () => {
    const saved = createDefaultSmeagContentConfig();
    (saved.quoteSettings as { smeagPolicyVersion?: number }).smeagPolicyVersion = 2;
    saved.quoteSettings.futurePriceRegistrationStart = '';
    for (const course of saved.courses) course.tuition2027 = course.tuition;
    const utilities = saved.localFees.find(rule => rule.id === 'utilities')!;
    Object.assign(utilities, { name: '设施使用费', amount: 3000 });
    delete utilities.futureEffectiveStart;
    const sspCard = saved.localFees.find(rule => rule.id === 'ssp-i-card')!;
    sspCard.amount = 4600;
    delete sspCard.futureEffectiveStart;
    const upgraded = cloneSmeagContentConfig(saved);
    expect(upgraded.courses.find(course => course.id === 'esl-regular-ket-pet-fce')?.tuition2027).toBe(920);
    expect(upgraded.quoteSettings.futurePriceRegistrationStart).toBe('2027-01-01');
    expect(upgraded.localFees.find(rule => rule.id === 'utilities')).toEqual(createDefaultSmeagContentConfig().localFees.find(rule => rule.id === 'utilities'));
    expect(upgraded.localFees.find(rule => rule.id === 'ssp-i-card')?.amount).toBe(4600);
    expect(cloneSmeagContentConfig(upgraded)).toEqual(upgraded);
  });

  it('maps every database course and room name to the content ids', () => {
    const names = ['ESL常规（KET/PET/FCE）', 'ESL（CAE）', 'ESL / Speaking Master（KET/PET/FCE）', 'ESL / Speaking Master（CAE）',
      'ESL Junior 2', 'TOEFL / IELTS（预备班）', 'TOEFL / IELTS（常规/12周保分）', 'TOEIC（预备班）', 'TOEIC（常规/保分）',
      'Business', 'ESL Junior', '儿童课程', '监护人课程'];
    const mapped = names.flatMap(smeagCourseIds).sort();
    expect(mapped).toEqual(createDefaultSmeagContentConfig().courses.map(course => course.id).sort());
    const rooms = ['校内单人间', '校内双人间', '校内三人间', '校内四人间', '校内五人间', '校外酒店单人间', '校外酒店双人间', '校外酒店三人间', '校外酒店四人间'];
    expect(rooms.map(smeagRoomId).sort()).toEqual(createDefaultSmeagContentConfig().rooms.map(room => room.id).sort());
  });

  it('links every room profile to a priced room and keeps the hotels out of the room videos', () => {
    const ids = new Set(createDefaultSmeagContentConfig().rooms.map(room => room.id));
    for (const profile of SMEAG_PAGE_PROFILE.roomProfiles) {
      for (const id of profile.rateIds ?? []) expect(ids.has(id)).withContext(profile.id).toBeTrue();
    }
    expect(Object.keys(SMEAG_PAGE_PROFILE.roomVideos ?? {}).every(id => id.startsWith('campus-'))).toBeTrue();
  });

  it('upgrades a document saved before the 2026-11-23 pack once', () => {
    const old = createDefaultSmeagContentConfig();
    delete (old.quoteSettings as { smeagPolicyVersion?: number }).smeagPolicyVersion;
    old.courses = old.courses.filter(course => !['ielts-pre', 'toefl-pre'].includes(course.id));
    old.courses.push({ ...createDefaultSmeagContentConfig().courses[0], id: 'toefl-ielts-pre', name: 'TOEFL / IELTS（预备班）', tuition: 1150, tuition2027: 1150 });
    const upgraded = cloneSmeagContentConfig(old);
    expect(upgraded.courses.some(course => course.id === 'toefl-ielts-pre')).toBeFalse();
    expect(upgraded.courses.find(course => course.id === 'ielts-pre')?.tuition).toBe(1150);
    expect(upgraded.courses.find(course => course.id === 'toefl-pre')?.tuition).toBe(1150);
    expect(cloneSmeagContentConfig(upgraded)).toEqual(upgraded);
    expect(upgraded.localFees.some(rule => rule.id === 'hotel-management')).toBeTrue();
  });

  it('adds the hotel management fee to a version-1 document and keeps its edits', () => {
    const saved = createDefaultSmeagContentConfig();
    (saved.quoteSettings as { smeagPolicyVersion?: number }).smeagPolicyVersion = 1;
    saved.localFees = saved.localFees.filter(rule => rule.id !== 'hotel-management');
    saved.localFees.find(rule => rule.id === 'utilities')!.note = '每4周收取，不足4周按4周预估。';
    saved.localFees.find(rule => rule.id === 'ssp')!.amount = 8000;
    saved.courses[0].name = '顾问改过的课程名';
    const upgraded = cloneSmeagContentConfig(saved);
    const fresh = createDefaultSmeagContentConfig();
    expect(upgraded.localFees.map(rule => rule.id)).toEqual(fresh.localFees.map(rule => rule.id));
    expect(upgraded.localFees.find(rule => rule.id === 'utilities')?.note).toBe(fresh.localFees.find(rule => rule.id === 'utilities')?.note);
    expect(upgraded.localFees.find(rule => rule.id === 'ssp')?.amount).toBe(8000);
    expect(upgraded.courses[0].name).toBe('顾问改过的课程名');
  });
});

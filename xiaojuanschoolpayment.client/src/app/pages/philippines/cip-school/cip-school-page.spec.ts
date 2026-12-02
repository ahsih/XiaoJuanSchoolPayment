import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { cloneCipContentConfig, createDefaultCipContentConfig } from './cip-content-config';
import { CIP_VIDEOS } from './cip-page-content';
import { cipDefaultStart } from './cip-page-quote';
import { CIP_PAGE_PROFILE } from './cip-page-profile';
import { CipSchoolPageComponent } from './cip-school-page.component';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// CIP on the shared Philippine school template: the 2027 dollar price list, the 2026–2027 off-season poster and the
// June 2026 local-fee sheet from CIP's 2026-11 school pack.
describe('CIP page on the shared template', () => {
  let page: CipSchoolPageComponent;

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
    page = TestBed.runInInjectionContext(() => new CipSchoolPageComponent());
    page.selectedStartDate = '2027-01-03';
  });

  const student = () => page.students[0];
  const payment = (label: string) => page.schoolPaymentItems.find(row => row.label === label);
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item));

  it('starts quotes no earlier than the first dollar-priced week', () => {
    expect(cipDefaultStart(new Date(2026, 10, 24))).toBe('2027-01-03');
    expect(cipDefaultStart(new Date(2027, 2, 10))).toBe('2027-03-14');
  });

  it('prices the default four-week plan with the off-season offer and then the 思达启航 5%', () => {
    expect(page.selectedCourseId).toBe('regular-esl');
    expect(page.selectedRoomId).toBe('double');
    // 100 registration + 820 + 780 − 50 off-season − 5% of (1,600 − 50) = 77.5
    expect(page.quote.quoteUsd).toBe(1572.5);
    expect(payment('2027淡季优惠')?.amount).toBe('− 50 美元');
    expect(student().promotionAmount(page.promotions.find(rule => rule.id === 'cip-sida-95')!)).toBe(77.5);
    expect(payment('淡季福利')?.amount).toBe('任选1项');
    expect(page.quoteImageData.headingText).toContain('CIP 4周报价');
  });

  it('matches the price list for short stays and the 16-week long-stay offer', () => {
    page.selectedCourseId = 'light-esl';
    page.selectedRoomId = 'single-a';
    page.selectedWeeks = 2;
    // Price list: Light ESL + Single A, 2 weeks 1,170; no full four weeks for the off-season offer.
    expect(student().tuition + student().accommodation).toBe(1170);
    // + 100 registration − 5% of 1,170 (58.5)
    expect(page.quote.quoteUsd).toBe(1211.5);
    page.selectedWeeks = 16;
    // Price list 16 weeks 7,150 (long-stay 50 off) − 4 × 50 off-season − 5% of 6,950 (347.5) + 100 registration
    expect(page.quote.quoteUsd).toBe(6702.5);
    expect(payment('长期报名优惠')?.amount).toBe('− 50 美元');
  });

  it('prices Power ESL from the November 2026 list (940 per 4 weeks)', () => {
    page.selectedCourseId = 'power-esl';
    page.selectedRoomId = 'double';
    // Price list: Power ESL + Double, 4 weeks 1,720.
    expect(student().tuition + student().accommodation).toBe(1720);
    page.selectedRoomId = 'single-a';
    page.selectedWeeks = 12;
    // Price list 12 weeks 6,060 − 3 × 50 off-season − 5% of 5,910 (295.5) + 100 registration
    expect(student().tuition + student().accommodation).toBe(6060);
    expect(page.quote.quoteUsd).toBe(5714.5);
  });

  it('counts no June–August study week toward the off-season offer and has no peak surcharge', () => {
    page.selectedStartDate = '2027-05-02';
    page.selectedWeeks = 8;
    expect(student().offSeasonWeeks()).toBe(4);
    expect(student().seasonalSurcharge).toBe(0);
    page.selectedStartDate = '2027-06-06';
    expect(student().offSeasonWeeks()).toBe(0);
    expect(student().offSeasonGift).toBeFalse();
    expect(payment('旺季附加费')).toBeUndefined();
  });

  it('blocks arrivals before 2027, Sparta courses at the hotel and wrong course lengths', () => {
    page.selectedStartDate = '2026-12-27';
    expect(page.quoteError).toContain('人民币价格');
    page.selectedStartDate = '2027-01-03';
    page.selectedCourseId = 'intensive-esl';
    page.selectedRoomId = 'hotel-twin-double';
    expect(page.quoteError).toContain('全斯巴达课程只能住校内宿舍');
    page.selectedRoomId = 'double';
    page.selectedCourseId = 'ielts-guarantee';
    expect(page.quoteError).toContain('只能报8周或12周');
    page.selectedWeeks = 8;
    expect(page.quoteError).toBe('');
  });

  it('prices IELTS Guarantee at 1,320 per 4 weeks for 8 weeks and 1,200 for 12 weeks', () => {
    page.selectedCourseId = 'ielts-guarantee';
    page.selectedWeeks = 8;
    expect(student().tuition).toBe(2640);
    page.selectedWeeks = 12;
    expect(student().tuition).toBe(3600);
    const guarantee = page.courseFees.find(fee => fee.id === 'ielts-guarantee')!;
    expect(page.listPrice(guarantee)).toBe(1200);
    expect(page.coursePriceUnit(guarantee)).toContain('起');
    const regular = page.courseFees.find(fee => fee.id === 'regular-esl')!;
    expect(page.listPrice(regular)).toBe(820);
    expect(page.coursePriceUnit(regular)).not.toContain('起');
  });

  it('keeps adults out of junior courses and 16–17-year-olds in Sparta courses', () => {
    page.selectedCourseId = 'junior-esl';
    expect(page.quoteError).toContain('青少年课程只收7–15岁');
    student().selectedAgeGroup = 'minor';
    expect(page.quoteError).toBe('');
    student().minorBand = 'senior';
    expect(page.quoteError).toContain('全斯巴达课程');
    page.selectedCourseId = 'intensive-esl';
    expect(page.quoteError).toBe('');
  });

  it('waives registration for returning students', () => {
    student().returningStudent = true;
    expect(page.quote.quoteUsd).toBe(1472.5);
  });

  it('never discounts registration and rounds the 5% down to the cent', () => {
    page.selectedCourseId = 'light-esl';
    page.selectedRoomId = 'hotel-king-double';
    page.selectedWeeks = 1;
    // Fee box: king room for two 1,326; one week is 40% of 720 + 1,326 = 818.4, so 5% is 40.92.
    expect(student().tuition + student().accommodation).toBeCloseTo(818.4, 2);
    expect(page.quote.quoteUsd).toBe(877.48);
  });

  it('adds the 思达启航 5% to a content document saved without it', () => {
    const saved = createDefaultCipContentConfig();
    saved.quoteSettings.promotions = saved.quoteSettings.promotions.filter(rule => rule.id !== 'cip-sida-95');
    const upgraded = cloneCipContentConfig(saved);
    expect(upgraded.quoteSettings.promotions.filter(rule => rule.id === 'cip-sida-95').length).toBe(1);
    expect(cloneCipContentConfig(upgraded).quoteSettings.promotions.filter(rule => rule.id === 'cip-sida-95').length).toBe(1);
  });

  it('estimates local fees like the school sheet', () => {
    expect(localFee('SSP特殊学习许可证')?.total).toBe(6800);
    expect(localFee('SSP I-CARD')?.total).toBe(4000);
    expect(localFee('电费')?.total).toBe(2400);
    expect(localFee('设施使用费')?.total).toBe(2000);
    expect(localFee('学生证')?.total).toBe(250);
    expect(localFee('教材费')?.total).toBe(2000);
    expect(localFee('签证续签')?.quantity).toBe(0);
    page.selectedWeeks = 12;
    // 30-day entry, 84 days: two extensions, 5,640 + 7,420 = the sheet's cumulative 13,060.
    expect(localFee('签证续签')?.total).toBe(13060);
    expect(localFee('ACR I-CARD')?.total).toBe(4000);
    student().visaType = 'tourist59';
    expect(localFee('签证续签')?.total).toBe(7420);
  });

  it('charges no electricity and no dormitory deposit at Clover Hotel', () => {
    page.selectedRoomId = 'hotel-king-double';
    expect(localFee('电费')?.quantity).toBe(0);
    expect(localFee('设施使用费')?.total).toBe(2000);
    expect(student().dormDeposit).toBe(0);
  });

  it('links every room profile, course group and room video to the content document', () => {
    const content = createDefaultCipContentConfig();
    const rooms = new Set(content.rooms.map(room => room.id));
    for (const profile of CIP_PAGE_PROFILE.roomProfiles) {
      for (const id of profile.rateIds ?? []) expect(rooms.has(id)).withContext(profile.id).toBeTrue();
    }
    const grouped = CIP_PAGE_PROFILE.courseGroups.flatMap(group => group.courseIds).sort();
    expect(grouped).toEqual(content.courses.map(course => course.id).sort());
    const profiles = new Set(CIP_PAGE_PROFILE.roomProfiles.map(profile => profile.id));
    expect(Object.keys(CIP_PAGE_PROFILE.roomVideos ?? {}).every(id => profiles.has(id))).toBeTrue();
  });

  it('puts every clip under one hero chip and writes Taiwan only as 中国台湾', () => {
    const tabs = CIP_PAGE_PROFILE.videoTabs ?? [];
    expect(tabs.map(tab => tab.label)).toEqual(['校园视频', '宿舍视频', '课程视频', '生活视频', '访谈视频']);
    expect(tabs.reduce((count, tab) => count + tab.items.length, 0)).toBe(CIP_VIDEOS.length);
    expect(CIP_PAGE_PROFILE.interviewVideos.length).toBe(5);
    for (const item of CIP_VIDEOS) {
      expect(`${item.title}${item.description}`.replace(/中国台湾/g, '')).withContext(item.name).not.toContain('台湾');
    }
  });
});

import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import {
  cloneImsContentConfig,
  createDefaultImsContentConfig,
  IMS_FAMILY_RULE_ID,
  IMS_LOW_SEASON_RULE_ID,
  IMS_POLICY_VERSION,
  IMS_TWO_PLUS_TWO_RULE_ID,
} from './ims-content-config';
import { IMS_PAGE_PROFILE } from './ims-page-profile';
import { ImsSchoolPageComponent } from './ims-school-page.component';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// IMS Academy on the shared Philippine school template: the 2026 China price list, the 2026-07-01 local-fee sheet,
// the 2026-09-30 off-season and long-stay offers and the 2026-11-19 notice on the off-season 2+2 offer.
describe('IMS Academy page on the shared template', () => {
  let page: ImsSchoolPageComponent;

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
    page = TestBed.runInInjectionContext(() => new ImsSchoolPageComponent());
    // February and March 2027 are off-season.
    page.selectedStartDate = '2027-02-07';
  });

  const student = () => page.students[0];
  const payment = (label: string) => page.schoolPaymentItems.find(row => row.label === label);
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item));
  const localTotal = () => page.estimatedLocalFees.reduce((sum, fee) => sum + fee.total, 0);

  it('takes the Sida 5% off the full price, then 75 dollars per off-season week', () => {
    expect(page.selectedCourseId).toBe('essential-esl-4');
    expect(page.selectedRoomId).toBe('quadruple');
    // 100 registration + 700 + 650 − 5% of 1,350 − 4 × 75
    expect(page.quote.quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(1082.5);
    expect(payment('思达启航折扣')).toBeDefined();
    expect(payment('淡季优惠')).toBeDefined();
    expect(page.quoteImageData.headingText).toContain('IMS 4周报价');
  });

  it('charges the two-week price for the first four 2+2 weeks, without the 5% or the off-season offer there', () => {
    student().joinsTwoPlusTwo = true;
    // 100 + 1,350 − (1,350 − 60% of 1,350)
    expect(page.quote.quoteUsd).toBe(910);
    expect(payment('思达启航折扣')).toBeUndefined();
    expect(payment('淡季优惠')).toBeUndefined();
    expect(payment('2+2达人活动')).toBeDefined();
    page.selectedWeeks = 12;
    // 100 + 4,050 − 540 (2+2) − 5% of 2,700 − 8 × 75 − 50 (ten paid course weeks reach the 8-week tier)
    expect(page.quote.quoteUsd).toBe(2825);
  });

  it('gives the long-stay tier on paid course weeks', () => {
    page.selectedWeeks = 12;
    // 100 + 4,050 − 202.5 − 12 × 75 − 100
    expect(page.quote.quoteUsd).toBe(2947.5);
    page.selectedWeeks = 8;
    expect(payment('长期优惠')?.amount).toContain('50');
  });

  it('gives no off-season offer and no 2+2 in January, June, July or August', () => {
    page.selectedStartDate = '2027-06-06';
    student().joinsTwoPlusTwo = true;
    // 100 + 1,350 − 5% of 1,350
    expect(page.quote.quoteUsd).toBe(1382.5);
    expect(payment('2+2达人活动')).toBeUndefined();
    expect(payment('淡季优惠')).toBeUndefined();
    expect(IMS_PAGE_PROFILE.peakSeasonsWithoutSurcharge?.ranges.map(range => range.start)).toEqual(['2027-01-03', '2027-05-30']);
    // The week from 2027/05/30 belongs to June, so the calendar marks January and June to August, not May.
    expect(page.calendarMonths.filter(row => row.peak).map(row => row.month)).toEqual([1, 6, 7, 8]);
  });

  it('charges registration to every student, returning students too', () => {
    expect(student().hideReturning).toBeTrue();
    student().returningStudent = true;
    expect(student().registration).toBe(100);
  });

  it('prices one to three weeks at 30/60/80% of four weeks', () => {
    page.selectedWeeks = 1;
    expect(student().tuition).toBe(210);
    page.selectedWeeks = 2;
    expect(student().tuition).toBe(420);
    expect(student().accommodation).toBe(390);
    page.selectedWeeks = 3;
    expect(student().tuition).toBe(560);
    expect(payment('淡季优惠')).toBeUndefined();
  });

  it('sells the guarantee courses only as 12- to 24-week packages', () => {
    page.quotePlan.courses[0].optionId = 'ielts-guarantee';
    expect(page.quote.quoteError).toContain('12、16、20、24');
    page.selectedWeeks = 12;
    expect(page.quote.quoteError).toBe('');
    expect(student().tuition).toBe(3600);
    page.selectedWeeks = 16;
    expect(student().tuition).toBe(4700);
  });

  it('applies the brochure age rules for minors and adults', () => {
    student().selectedAgeGroup = 'minor';
    expect(page.quote.quoteError).toBe('');
    page.quotePlan.courses[0].optionId = 'opic';
    expect(page.quote.quoteError).toContain('只收成年学生');
    student().minorAge = '7-14';
    expect(page.quote.quoteError).toContain('Junior');
    page.quotePlan.courses[0].optionId = 'junior-esl-6';
    expect(page.quote.quoteError).toBe('');
    student().selectedAgeGroup = 'adult';
    expect(page.quote.quoteError).toContain('4–14岁');
  });

  // Family notice and the school's answer of 2026-12-03.
  const child = (age: '7-14' | '4-6' = '7-14') => {
    student().selectedAgeGroup = 'minor';
    student().minorAge = age;
    page.quotePlan.courses[0].optionId = 'junior-esl-6';
  };

  it('takes 300 dollars per four weeks off a child in the family offer, never 2+2', () => {
    child();
    student().joinsTwoPlusTwo = true;
    // 100 + 1,300 + 650 − 5% of 1,950 − 4 × 75 (family offer, not the general off-season offer)
    expect(page.quote.quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(1652.5);
    expect(payment('亲子淡季优惠')).toBeDefined();
    expect(payment('淡季优惠')).toBeUndefined();
    expect(payment('2+2达人活动')).toBeUndefined();
  });

  it('counts the family offer by class week, from the week of 2027/01/31 to the week of 2027/05/30', () => {
    child('4-6');
    page.selectedStartDate = '2027-05-16';
    // Weeks from 05/16, 05/23 and 05/30 (Wednesday 06/02) are in; the week from 06/06 is not.
    expect(student().familyOfferWeeks).toBe(3);
    page.selectedStartDate = '2027-01-10';
    // Three January weeks are out; the week from 01/31 belongs to February.
    expect(student().familyOfferWeeks).toBe(1);
    page.selectedStartDate = '2027-06-06';
    expect(payment('亲子淡季优惠')).toBeUndefined();
  });

  it('gives a child 75 dollars a week in the family offer for a stay of one to three weeks too', () => {
    child();
    page.selectedWeeks = 2;
    // 100 + 60% of (1,300 + 650) − 5% of 1,170 − 2 × 75
    expect(page.quote.quoteUsd).toBe(1061.5);
    expect(payment('亲子淡季优惠')?.amount).toContain('150');
  });

  it('gives a studying parent the off-season offer per head, or 2+2 instead', () => {
    page.quotePlan.courses[0].optionId = 'parents-esl';
    // 100 + 800 + 650 − 5% of 1,450 − 4 × 75
    expect(page.quote.quoteUsd).toBe(1177.5);
    expect(payment('淡季优惠')).toBeDefined();
    student().joinsTwoPlusTwo = true;
    // 100 + 1,450 − (1,450 − 60% of 1,450)
    expect(page.quote.quoteUsd).toBe(970);
  });

  it('charges a parent who only accompanies room and registration, in the off-season only', () => {
    page.quotePlan.courses[0].optionId = 'parent-companion';
    page.quotePlan.rooms[0].optionId = 'double';
    student().joinsTwoPlusTwo = true;
    // 100 + 0 + 850 − 5% of 850; no 2+2, no off-season offer, no textbooks
    expect(page.quote.quoteError).toBe('');
    expect(page.quote.quoteUsd).toBe(907.5);
    expect(payment('2+2达人活动')).toBeUndefined();
    expect(payment('淡季优惠')).toBeUndefined();
    expect(localFee('教材费')?.total ?? 0).toBe(0);
    expect(page.coursePriceLabel(page.courseFees.find(course => course.id === 'parent-companion')!)).toBe('不收课程费');
    page.selectedStartDate = '2027-06-06';
    expect(page.quote.quoteError).toContain('只在淡季');
    page.selectedStartDate = '2027-02-07';
    student().selectedAgeGroup = 'minor';
    expect(page.quote.quoteError).toContain('只收成年学生');
  });

  it('needs a parent for children under 7 and the school guardian for children without one', () => {
    child('4-6');
    expect(page.quote.quoteError).toBe('');
    student().companion = 'without-parent';
    expect(page.quote.quoteError).toContain('4–6岁');
    student().minorAge = '7-14';
    expect(page.quote.quoteError).toContain('未成年服务');
    student().minorService = 'guardian-service';
    expect(page.quote.quoteError).toBe('');
    expect(payment('监护服务 Guardian Service')?.amount).toContain('450');
  });

  it('adds the optional guardian service only in the off-season', () => {
    student().selectedAgeGroup = 'minor';
    student().minorService = 'guardian-service';
    expect(payment('监护服务 Guardian Service')?.amount).toContain('450');
    page.selectedStartDate = '2027-06-06';
    expect(page.quote.quoteError).toContain('淡季');
  });

  it('estimates local fees like the school sheet, without deposit and pickup', () => {
    expect(localTotal()).toBe(20300);
    page.selectedWeeks = 8;
    expect(localFee('签证续签')?.total).toBe(5050);
    expect(localFee('ACR I-CARD')?.total).toBe(4000);
    expect(localTotal()).toBe(34350);
    page.selectedWeeks = 12;
    expect(localTotal()).toBe(46150);
    student().visaType = 'tourist59';
    expect(localFee('签证续签')?.total).toBe(6800);
    page.selectedWeeks = 8;
    expect(localFee('ACR I-CARD')?.quantity).toBe(0);
    expect(localTotal()).toBe(25300);
  });

  it('charges walk-in students no room, dormitory fees or deposit', () => {
    expect(page.roomRateGroups.flatMap(group => group.rooms).find(room => room.id === 'walk-in')?.location as string).toBe('');
    page.quotePlan.rooms[0].optionId = 'walk-in';
    expect(student().accommodation).toBe(0);
    expect(localFee('水费')?.quantity).toBe(0);
    expect(localTotal()).toBe(15300);
    expect(page.optionalFeeItems.map(item => item.label)).not.toContain('宿舍押金（可退）');
    expect(page.optionalFeeItems.map(item => item.label)).toContain('走读午餐');
  });

  it('lists deposit, pickup, drop-off and extra classes outside the total', () => {
    expect(page.optionalFeeItems.map(item => item.amount)).toEqual(['3,000 比索', '1,000 比索', '1,000 比索', '100–200 美元']);
  });

  it('links every room profile to a priced room', () => {
    const ids = new Set(createDefaultImsContentConfig().rooms.map(room => room.id));
    for (const profile of IMS_PAGE_PROFILE.roomProfiles) {
      for (const id of profile.rateIds ?? []) expect(ids.has(id)).withContext(profile.id).toBeTrue();
    }
  });

  it('groups the school videos as campus, student interviews and courses, each with its own poster', () => {
    const tabs = IMS_PAGE_PROFILE.videoTabs ?? [];
    expect(tabs.map(tab => tab.label)).toEqual(['校园视频', '学员访谈', '课程视频']);
    expect(tabs[1].items.length).toBe(3);
    for (const item of tabs.flatMap(tab => tab.items)) {
      expect(item.poster).withContext(item.title).toBe(item.src.replace(/\.mp4$/, '-poster.jpg'));
      expect(item.text).withContext(item.title).not.toMatch(/台湾|Taiwan/);
    }
  });

  it('keeps a saved document unchanged when cloned and follows the editor price', () => {
    const saved = createDefaultImsContentConfig();
    expect(cloneImsContentConfig(saved)).toEqual(saved);
    saved.courses.find(course => course.id === 'essential-esl-4')!.tuition = 750;
    expect(cloneImsContentConfig(saved).courses.find(course => course.id === 'essential-esl-4')?.tuition2027).toBe(750);
  });

  it('moves a document saved for the former page onto the new names and offers once', () => {
    const old = createDefaultImsContentConfig();
    delete (old.quoteSettings as { imsPolicyVersion?: number }).imsPolicyVersion;
    const premium = old.courses.find(course => course.id === 'premium-esl')!;
    premium.name = 'Premium ESL';
    premium.tuition = 900;
    old.quoteSettings.promotions = old.quoteSettings.promotions.filter(rule => rule.id !== IMS_TWO_PLUS_TWO_RULE_ID);
    const upgraded = cloneImsContentConfig(old);
    const course = upgraded.courses.find(item => item.id === 'premium-esl')!;
    expect(course.name).toBe('Premium ESL 精品通用英语');
    expect(course.tuition2027).toBe(900);
    expect(upgraded.quoteSettings.promotions.some(rule => rule.id === IMS_TWO_PLUS_TWO_RULE_ID)).toBeTrue();
    expect((upgraded.quoteSettings as { imsPolicyVersion?: number }).imsPolicyVersion).toBe(IMS_POLICY_VERSION);
    expect(upgraded.quoteSettings.promotions.some(rule => rule.id === IMS_FAMILY_RULE_ID)).toBeTrue();
  });

  it('adds the family offer to a version 1 document and keeps an employee\'s own wording', () => {
    const saved = createDefaultImsContentConfig();
    (saved.quoteSettings as { imsPolicyVersion?: number }).imsPolicyVersion = 1;
    saved.quoteSettings.promotions = saved.quoteSettings.promotions.filter(rule => rule.id !== IMS_FAMILY_RULE_ID);
    saved.quoteSettings.promotions.find(rule => rule.id === IMS_LOW_SEASON_RULE_ID)!.description = '员工改过的说明';
    saved.courses.find(course => course.id === 'junior-esl-6')!.suitable = '7–14岁、和家长一起来的孩子';
    const upgraded = cloneImsContentConfig(saved);
    const ids = upgraded.quoteSettings.promotions.map(rule => rule.id);
    expect(ids.indexOf(IMS_FAMILY_RULE_ID)).toBe(ids.indexOf(IMS_LOW_SEASON_RULE_ID) + 1);
    expect(upgraded.quoteSettings.promotions.find(rule => rule.id === IMS_LOW_SEASON_RULE_ID)?.description).toBe('员工改过的说明');
    expect(upgraded.courses.find(course => course.id === 'junior-esl-6')?.suitable).toBe('4–14岁、和家长一起来的孩子');
    expect((upgraded.quoteSettings as { imsPolicyVersion?: number }).imsPolicyVersion).toBe(IMS_POLICY_VERSION);
  });
});

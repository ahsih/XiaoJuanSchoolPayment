import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { clonePinesContentConfig, createDefaultPinesContentConfig, PINES_POLICY_VERSION } from './pines-content-config';
import { pinesFaqs } from './pines-page-content';
import { PINES_PAGE_PROFILE } from './pines-page-profile';
import { PinesSchoolPageComponent, pinesRoomGroupNotes } from './pines-school-page.component';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';

// The PINES page on the shared Philippine template: prices and offers follow the registration date (2027 list from
// 2027-02-01), local fees the arrival date, as the school's 2026-11 pack says.
describe('PINES school page on the shared template', () => {
  let page: PinesSchoolPageComponent;

  const create = () => TestBed.runInInjectionContext(() => new PinesSchoolPageComponent());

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
    page = create();
    page.students[0].selectedRegistrationDate = '2026-11-23';
    page.selectedStartDate = '2026-09-06';
  });

  const student = () => page.students[0];
  const payment = (label: string) => page.schoolPaymentItems.find(row => row.label === label);
  const localFee = (item: string) => page.estimatedLocalFees.find(fee => fee.item.startsWith(item))?.total ?? 0;
  const estimatedBooks = () => page.estimatedLocalFees.filter(fee => fee.item === '教材费').length;

  it('prices the default four weeks with the 2026 list, the off-season offer and the Sida 95% rate', () => {
    expect(page.selectedCourseId).toBe('power-speaking');
    expect(page.selectedRoomId).toBe('quad');
    // registration waived; 930 + 700 − 5% of 1,630 − 150 off-season
    expect(page.quote.quoteUsd).toBe(1398.5);
    expect(payment('思达启航95折')?.amount).toBe('− 81.5 美元');
    expect(page.quoteImageData.headingText).toBe('PINES 4周报价');
  });

  it('pro-rates the 2026-list off-season offer after four weeks (150 per 4 weeks, 37.5 per further week)', () => {
    page.selectedWeeks = 6;
    expect(payment('常规优惠')?.amount).toBe('− 225 美元');
    page.selectedWeeks = 5;
    expect(payment('常规优惠')?.amount).toBe('− 187.5 美元');
    // the school's estimator gives the offer at any length: 3 × 37.5, 2 × 37.5
    page.selectedWeeks = 3;
    expect(payment('常规优惠')?.amount).toBe('− 112.5 美元');
    page.selectedWeeks = 2;
    expect(payment('常规优惠')?.amount).toBe('− 75 美元');
  });

  it('adds the 12-week offer for 2026-list registrations', () => {
    page.selectedWeeks = 12;
    // 2,790 + 2,100 − 5% of 4,890 − 450 off-season − 100 twelve weeks
    expect(page.quote.quoteUsd).toBe(4095.5);
  });

  it('counts every off-season week from the fourth at the 150-per-4-weeks average', () => {
    page.selectedWeeks = 5;
    // 1,162.5 + 875 − 5% of 2,037.5 − 5 × 37.5 off-season
    expect(payment('常规优惠')?.amount).toBe('− 187.5 美元');
    expect(page.quote.quoteUsd).toBe(1748.12);
    page.selectedWeeks = 6;
    // 1,395 + 1,050 − 5% of 2,445 − 6 × 37.5 off-season
    expect(payment('常规优惠')?.amount).toBe('− 225 美元');
    expect(page.quote.quoteUsd).toBe(2097.75);
  });

  it('counts only the off-season weeks of a stay that runs into the summer peak', () => {
    page.selectedStartDate = '2027-05-23';
    page.selectedWeeks = 7;
    // five weeks before the 2027-06-27 peak, two peak weeks
    expect(payment('常规优惠')?.amount).toBe('− 187.5 美元');
    page.selectedStartDate = '2027-06-06';
    page.selectedWeeks = 6;
    // a 6-week course with three off-season weeks still gets 3 × 37.5
    expect(payment('常规优惠')?.amount).toBe('− 112.5 美元');
    page.selectedStartDate = '2027-06-13';
    page.selectedWeeks = 4;
    // a 4-week course with two off-season weeks: 2 × 37.5
    expect(payment('常规优惠')?.amount).toBe('− 75 美元');
  });

  it('uses the 2027 list and offers for registrations from 2027-02-01', () => {
    student().selectedRegistrationDate = '2027-02-15';
    page.selectedStartDate = '2027-03-07';
    page.selectedWeeks = 12;
    // 2,940 + 2,100 − 5% of 5,040 − 12 × 25 regular − 100 long term
    expect(page.quote.quoteUsd).toBe(4388);
    expect(payment('2027常规优惠')).toBeDefined();
    expect(payment('常规优惠')).toBeUndefined();
  });

  it('charges 60 dollars a week in the 2027 summer peak season, outside every discount', () => {
    student().selectedRegistrationDate = '2027-02-15';
    page.selectedStartDate = '2027-06-27';
    expect(student().seasonalSurcharge).toBe(240);
    expect(payment('暑期旺季附加费')?.amount).toBe('240 美元');
    expect(payment('2027常规优惠')).toBeUndefined();
  });

  it('fixes guarantee courses to their package length and prices TOEIC Guarantee on both lists', () => {
    page.selectedCourseId = 'ielts-guarantee-8-weeks-5-5-6-0';
    expect(student().quoteError).toContain('固定8周');
    page.selectedWeeks = 8;
    expect(student().quoteError).toBe('');
    expect(student().tuition).toBe(2900);
    page.selectedCourseId = 'toeic-guarantee-8-weeks';
    expect(student().quoteError).toBe('');
    expect(student().tuition).toBe(2140);
    student().selectedRegistrationDate = '2027-02-01';
    expect(student().quoteError).toBe('');
    expect(student().tuition).toBe(2240);
  });

  it('quotes junior and parents courses in the summer peak at the normal price plus the peak surcharge', () => {
    student().selectedRegistrationDate = '2027-02-15';
    page.selectedStartDate = '2027-06-27';
    student().selectedAgeGroup = 'minor';
    page.selectedCourseId = 'junior-family-course';
    page.selectedRoomId = 'family-3br';
    expect(student().quoteError).toBe('');
    expect(student().tuition).toBe(1550);
    expect(student().seasonalSurcharge).toBe(240);
    student().selectedAgeGroup = 'adult';
    page.selectedCourseId = 'parents-course';
    expect(student().quoteError).toBe('');
    expect(student().seasonalSurcharge).toBe(240);
  });

  it('keeps students under 18 to the youth IELTS camp or the family course', () => {
    student().selectedAgeGroup = 'minor';
    expect(student().quoteError).toContain('18岁以下不可报成人课程');
    page.selectedCourseId = 'global-youth-ielts';
    expect(student().quoteError).toContain('青少年宿舍');
    page.selectedRoomId = 'youth-4br';
    expect(student().quoteError).toBe('');
  });

  it('estimates 2027 local fees for arrivals from 2027-02-01', () => {
    student().selectedRegistrationDate = '2027-02-15';
    page.selectedStartDate = '2027-03-07';
    page.selectedWeeks = 12;
    expect(localFee('水电费')).toBe(11400);
    expect(localFee('宿舍维护费')).toBe(6000);
    expect(localFee('ACR')).toBe(4000);
    expect(localFee('签证续签')).toBe(6210);
    // One 1,900-peso set (6 books) per started 4 weeks (user answer 2026-11-24).
    expect(localFee('教材费')).toBe(5700);
    expect(page.quote.estimatedLocalFeeTotal).toBe(7800 + 4500 + 4000 + 11400 + 6000 + 6210 + 5700 + 200);
  });

  it('switches to 2027 local fees by the Monday entry date, whatever the registration date', () => {
    page.selectedStartDate = '2027-01-24';
    expect(localFee('水电费')).toBe(3000);
    // Arrives Sunday 2027-01-31 and starts class Monday 2027-02-01: 2027 fees, although registered in 2026.
    page.selectedStartDate = '2027-01-31';
    expect(student().uses2027LocalFees).toBeTrue();
    expect(localFee('水电费')).toBe(3800);
    expect(localFee('宿舍维护费')).toBe(2000);
  });

  it('gives the 2027 regular offer for every non-peak week, two weeks included', () => {
    student().selectedRegistrationDate = '2027-02-15';
    page.selectedStartDate = '2027-03-07';
    page.selectedWeeks = 2;
    expect(payment('2027常规优惠')?.amount).toBe('− 50 美元');
  });

  it('notes the Welcome Back textbook refund for returning students arriving 2026/12/27–2027/12/30', () => {
    const bookNote = () => page.estimatedLocalFees.find(fee => fee.item === '教材费')?.note ?? '';
    page.selectedStartDate = '2027-03-07';
    const total = localFee('教材费');
    expect(total).toBeGreaterThan(0);
    expect(bookNote()).not.toContain('返校生活动');
    student().returningStudent = true;
    expect(bookNote()).toContain('返校生活动');
    // Paid on arrival and refunded before graduation, so the cash estimate stays whole.
    expect(localFee('教材费')).toBe(total);
    page.selectedStartDate = '2028-01-02';
    expect(bookNote()).not.toContain('返校生活动');
    expect(pinesFaqs(new Date(2027, 11, 30)).some(item => item.answer.includes('视频采访'))).toBeTrue();
    expect(pinesFaqs(new Date(2027, 11, 31)).some(item => item.answer.includes('视频采访'))).toBeFalse();
  });

  it('lists the textbooks under the local fees for entries before 2027-02-01, after Points, with the Welcome Back note', () => {
    const books = () => page.optionalFeeItems.find(item => item.label === '教材费');
    page.selectedStartDate = '2027-01-10';
    expect(estimatedBooks()).toBe(0);
    const labels = page.optionalFeeItems.map(item => item.label);
    expect(labels.indexOf('教材费')).toBe(labels.indexOf('Points 校内预存积分') + 1);
    expect(books()?.note).toContain('预存积分');
    expect(books()?.note).not.toContain('返校生活动');
    student().returningStudent = true;
    expect(books()?.note).toContain('返校生活动');
    page.selectedStartDate = '2027-03-07';
    expect(books()).toBeUndefined();
  });

  it("lists the school's fixed intake Sundays every two weeks", () => {
    const dates = PINES_PAGE_PROFILE.intakeDates?.dates ?? [];
    expect(dates.length).toBe(28);
    expect(dates[0]).toBe('2026-12-13');
    expect(dates.at(-1)).toBe('2027-12-26');
    for (let index = 1; index < dates.length; index++) {
      expect(Date.parse(dates[index]) - Date.parse(dates[index - 1])).withContext(dates[index]).toBe(14 * 86400000);
    }
    expect(dates.every(date => new Date(`${date}T00:00:00Z`).getUTCDay() === 0)).toBeTrue();
  });

  it('counts one visa extension per four weeks beyond the entry visa', () => {
    student().visaType = 'tourist30';
    page.selectedWeeks = 8;
    expect(student().visaExtensionCount).toBe(1);
    page.selectedWeeks = 17;
    expect(student().visaExtensionCount).toBe(4);
    student().visaType = 'tourist59';
    page.selectedWeeks = 8;
    expect(student().visaExtensionCount).toBe(0);
    page.selectedWeeks = 9;
    expect(student().visaExtensionCount).toBe(1);
  });

  it('charges ACR with the first visa extension', () => {
    student().visaType = 'tourist30';
    page.selectedWeeks = 5;
    expect(localFee('ACR')).toBe(4000);
    page.selectedWeeks = 4;
    expect(localFee('ACR')).toBe(0);
    student().selectedRegistrationDate = '2027-02-15';
    page.selectedStartDate = '2027-03-07';
    page.selectedWeeks = 6;
    expect(localFee('ACR')).toBe(4000);
    student().visaType = 'tourist59';
    page.selectedWeeks = 8;
    expect(localFee('ACR')).toBe(0);
  });

  it('lists 2026 prices with the 2027 price inside each course until 2027-02-01', () => {
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(new Date(2026, 10, 23));
      const before = create();
      const speaking = before.courseFees.find(fee => fee.id === 'power-speaking')!;
      expect(before.listPrice(speaking)).toBe(930);
      expect(before.oldListPrice(speaking)).toBe(980);
      const guarantee = before.courseFees.find(fee => fee.id === 'ielts-guarantee-12-weeks-5-5-6-0')!;
      expect(before.listPrice(guarantee)).toBe(4050);
      expect(before.coursePriceUnit(guarantee)).toBe('/12周');
      const toeic = before.courseFees.find(fee => fee.id === 'toeic-guarantee-8-weeks')!;
      expect(before.listPrice(toeic)).toBe(2140);
      expect(before.oldListPrice(toeic)).toBe(2240);
      expect(before.roomFeeFor('single-a')).toBe(1250);
      expect(pinesRoomGroupNotes(createDefaultPinesContentConfig().rooms)['单人间']).toContain('单人房A 1,300');

      jasmine.clock().mockDate(new Date(2027, 1, 1));
      const after = create();
      expect(after.listPrice(after.courseFees.find(fee => fee.id === 'power-speaking')!)).toBe(980);
      expect(after.oldListPrice(after.courseFees.find(fee => fee.id === 'power-speaking')!)).toBeNull();
      expect(after.roomFeeFor('single-a')).toBe(1300);
      expect(pinesRoomGroupNotes(createDefaultPinesContentConfig().rooms)).toEqual({});
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('upgrades a document saved before the 2026-11 school pack once', () => {
    const old = createDefaultPinesContentConfig();
    old.rooms = old.rooms.slice(0, 2);
    old.quoteImageSettings.serviceSectionTitle = '员工改过的标题';
    (old.quoteSettings as { pinesPolicyVersion?: number }).pinesPolicyVersion = 0;
    const upgraded = clonePinesContentConfig(old);
    expect(upgraded.rooms.length).toBe(createDefaultPinesContentConfig().rooms.length);
    expect((upgraded.quoteSettings as { pinesPolicyVersion?: number }).pinesPolicyVersion).toBe(PINES_POLICY_VERSION);
    expect(upgraded.quoteImageSettings.serviceSectionTitle).toBe('员工改过的标题');
  });

  it('moves untouched ACR and textbook notes saved on 2026-11-23 to the new wording', () => {
    const saved = createDefaultPinesContentConfig();
    const acr = saved.localFees.find(fee => fee.id === 'acr-i-card')!;
    acr.note = '停留超过59天时办理，只收一次。';
    saved.localFees.find(fee => fee.id === 'materials')!.futureNote = '员工改过的教材说明';
    delete (saved.quoteSettings as { pinesFeeNoteVersion?: number }).pinesFeeNoteVersion;
    const upgraded = clonePinesContentConfig(saved);
    expect(upgraded.localFees.find(fee => fee.id === 'acr-i-card')!.note).toContain('第一次续签时办理');
    expect(upgraded.localFees.find(fee => fee.id === 'materials')!.futureNote).toBe('员工改过的教材说明');
  });

  it('applies the second batch of school answers to a document saved on 2026-11-24 once', () => {
    const saved = createDefaultPinesContentConfig();
    for (const room of saved.rooms) room.location = '校内';
    saved.localFees.find(fee => fee.id === 'materials')!.futureNote =
      '2027年2月1日起入学：参考价，按学习进度到校实际购买。5本以内1,500、6本以上1,900比索一套，约用4–8周（按8周预估）；雅思2,700比索一套，约用12周。';
    const regular = saved.quoteSettings.promotions.find(rule => rule.id === 'pines-regular-2027')!;
    regular.minimumCourseWeeks = 4;
    regular.description += '（课程4周起）';
    saved.quoteSettings.stayPolicies = saved.quoteSettings.stayPolicies.filter(policy => policy.label !== '最短学习');
    saved.quoteSettings.roomTableNote = '员工改过的住宿说明';
    (saved.quoteSettings as { pinesFeeNoteVersion?: number }).pinesFeeNoteVersion = 20271124;
    const upgraded = clonePinesContentConfig(saved);
    expect(upgraded.rooms.every(room => !room.location)).toBeTrue();
    expect(upgraded.localFees.find(fee => fee.id === 'materials')!.futureNote).toContain('每4周换一套教材');
    const upgradedRegular = upgraded.quoteSettings.promotions.find(rule => rule.id === 'pines-regular-2027')!;
    expect(upgradedRegular.minimumCourseWeeks).toBe(0);
    expect(upgradedRegular.description).not.toContain('4周起');
    expect(upgraded.quoteSettings.stayPolicies.some(policy => policy.label === '最短学习')).toBeTrue();
    expect(upgraded.quoteSettings.roomTableNote).toBe('员工改过的住宿说明');
  });

  it('moves an untouched 2026 off-season offer description to the per-week average wording', () => {
    const saved = createDefaultPinesContentConfig();
    const savedOffSeason = saved.quoteSettings.promotions.find(rule => rule.id === 'pines-off-season')!;
    savedOffSeason.description = '2027年1月31日前报名：暑期旺季以外的课程每满4周减150美元';
    savedOffSeason.minimumCourseWeeks = 4;
    const savedToeic = saved.courses.find(item => item.id === 'toeic-guarantee-8-weeks')!;
    savedToeic.tuition = 0;
    delete savedToeic.feeByWeeks;
    (saved.quoteSettings as { pinesFeeNoteVersion?: number }).pinesFeeNoteVersion = 20271125;
    const upgraded = clonePinesContentConfig(saved);
    const offSeason = upgraded.quoteSettings.promotions.find(rule => rule.id === 'pines-off-season')!;
    expect(offSeason.description).toContain('每个课程周减37.5美元');
    expect(offSeason.minimumCourseWeeks).toBe(0);
    const toeic = upgraded.courses.find(item => item.id === 'toeic-guarantee-8-weeks')!;
    expect(toeic.tuition).toBe(1070);
    expect(toeic.feeByWeeks?.['8']).toBe(2140);
  });

  it('links every price card to a room album and shows the school video', () => {
    const rooms = createDefaultPinesContentConfig().rooms.filter(room => room.id !== 'youth-4br');
    for (const room of rooms) {
      expect(PINES_PAGE_PROFILE.roomProfiles.some(profile => profile.rateIds?.includes(room.id))).withContext(room.id).toBeTrue();
    }
    // PINES rooms have no booking code, so each card must open its own album, not the first room's.
    for (const room of page.roomRateGroups.flatMap(group => group.rooms).filter(room => room.id !== 'youth-4br')) {
      expect(page.roomProfileForRate(room)?.rateIds).withContext(room.id).toContain(room.id);
    }
    expect(PINES_PAGE_PROFILE.videoTabs?.[0].items[0].src).toBe('/assets/pines/videos/campus-tour-2026.mp4');
    expect(PINES_PAGE_PROFILE.videoTabs?.map(tab => tab.label)).toEqual(['校园视频', '学员视频', '宿舍视频', '课程视频']);
    const students = PINES_PAGE_PROFILE.videoTabs?.[1].items ?? [];
    expect(students.map(item => item.src)).toEqual(['jack-ielts', 'ivana-spain'].map(id => `/assets/pines/videos/student-${id}.mp4`));
    expect(students[0].title).toContain('中国台湾');
    const profileIds = PINES_PAGE_PROFILE.roomProfiles.map(profile => profile.id);
    for (const id of Object.keys(PINES_PAGE_PROFILE.roomVideos ?? {})) expect(profileIds).withContext(id).toContain(id);
    expect(PINES_PAGE_PROFILE.holidayCalendars[0].months.map(month => month.month)).toEqual([3, 4]);
  });
});

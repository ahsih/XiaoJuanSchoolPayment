import { ElementRef, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';
import { cloneWalesContentConfig, createDefaultWalesContentConfig } from './wales-content-config';
import { walesNewClarkCamps, walesNewClarkFamilyPackages } from './wales-new-clark-page-content';
import { WalesNewClarkSchoolPageComponent } from './wales-new-clark-school-page.component';
import { WalesSchoolPageComponent } from './wales-school-page.component';
import { WALES_NCA_FAMILY_ROOM_ID } from './wales-new-clark-content-config';
import { QuoteImageDownloadButtonComponent } from '../../../components/quote-image-download-button.component';
import type { QuoteImageCardData } from '../../../components/quote-image-types';

// The two WALES pages on the shared Philippine school template. Most expected amounts are the ones the school's own agent
// portal quote tool showed for the same plan on 2026-12-02 (docs/wales-source-2026-12-02.md), so the page must match it.
function create<T>(type: Type<T>): T {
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
  return TestBed.runInInjectionContext(() => new type());
}

type Page = WalesSchoolPageComponent | WalesNewClarkSchoolPageComponent;
const plan = (page: Page, course: string, room: string, start: string, weeks: number) => {
  page.selectedCourseId = course;
  page.selectedRoomId = room;
  page.selectedStartDate = start;
  page.selectedWeeks = weeks;
};
const payment = (page: Page, label: string) => page.schoolPaymentItems.find(row => row.label === label);
const fee = (page: Page, item: string) => page.estimatedLocalFees.find(row => row.item.startsWith(item));
const feeTotal = (page: Page) => page.estimatedLocalFees.reduce((sum, row) => sum + row.total, 0);

describe('WALES Baguio page on the shared template', () => {
  let page: WalesSchoolPageComponent;
  beforeEach(() => { page = create(WalesSchoolPageComponent); });
  const student = (index = 0) => page.students[index];

  it('matches the portal for 4 weeks of EEP Lite in a Lower Studio single from 2026/12/06', () => {
    plan(page, 'eep-lite', 'lower-studio-single', '2026-12-06', 4);
    student().pickup = 'group-manila';
    // 100 + 650 + 1,200 − 20% of 1,850
    expect(payment(page, '2027学费住宿8折')?.amount).toBe('− 370 美元');
    expect(page.quote.quoteUsd).toBe(1580);
    // SSP 7,800 + I-CARD 4,500 + utilities 4,000 + management 1,000 + deposit 5,000 + ID 300 + textbook 1,500 + pickup 3,000
    expect(fee(page, '水电费')?.total).toBe(4000);
    expect(feeTotal(page)).toBe(27100);
    expect(page.quoteImageData.headingText).toBe('WALES 4周报价');
  });

  it('matches the portal for 12 and 24 weeks with the long-term offer', () => {
    plan(page, 'eep-lite', 'lower-studio-single', '2026-12-06', 12);
    student().pickup = 'group-manila';
    // 100 + 1,950 + 3,600 − 100 − 1,110
    expect(page.quote.quoteUsd).toBe(4440);
    expect(payment(page, '长期就读优惠')?.amount).toBe('− 100 美元');
    expect(feeTotal(page)).toBe(50510);
    page.selectedWeeks = 24;
    // 100 + 3,900 + 7,200 − 300 − 2,220
    expect(page.quote.quoteUsd).toBe(8680);
    expect(feeTotal(page)).toBe(83330);
  });

  it('matches the portal for short stays and odd lengths', () => {
    plan(page, 'eep-lite', 'lower-studio-single', '2026-12-06', 2);
    expect(page.quote.quoteUsd).toBe(1062); // 100 + 423 + 780 − 241
    page.selectedWeeks = 3;
    expect(page.quote.quoteUsd).toBe(1358); // 100 + 553 + 1,020 − 315
    page.selectedWeeks = 13;
    expect(page.quote.quoteUsd).toBe(4810); // 100 + 2,113 + 3,900 − 100 − 1,203
  });

  it('adds up a group and charges registration to every student', () => {
    plan(page, 'eep-lite', 'lower-studio-single', '2026-12-06', 4);
    page.quote.setQuoteMode('group');
    page.quote.studentCount = 2;
    student(1).quotePlan.courses[0].optionId = 'ielts';
    student(1).quotePlan.rooms[0].optionId = 'share-type-double';
    student(1).quotePlan.updateStartDate('course', student(1).quotePlan.courses[0].id, '2026-12-06');
    // 1,580 + (100 + 1,200 + 950 − 430)
    expect(page.quote.quoteUsd).toBe(3400);
    expect(page.quote.payableRegistrationFee).toBe(200);
    expect(page.quoteImageData.headingText).toBe('WALES 2人报价');
  });

  it('charges the BESA peak and gives the summer offer only for weeks after the peak', () => {
    plan(page, 'eep', 'share-type-double', '2027-06-27', 8);
    expect(student().seasonalSurcharge).toBe(480);
    expect(page.quote.quoteUsd).toBe(100 + 1600 + 1900 + 480);
    page.selectedWeeks = 12;
    // 10% of four post-peak weeks of (200 + 237.5); the shared BESA rule also counts the week starting Sunday 08/22.
    expect(payment(page, '2027暑期开学优惠')?.amount).toBe('− 175 美元');
    expect(student().seasonalSurcharge).toBe(540);
    expect(page.quote.quoteUsd).toBe(100 + 2400 + 2850 + 540 - 175);
  });

  it('drops the 20% for a stay touching the summer but keeps the long-term offer', () => {
    plan(page, 'eep-lite', 'share-type-double', '2027-04-04', 16);
    expect(payment(page, '2027学费住宿8折')).toBeUndefined();
    expect(payment(page, '长期就读优惠')?.amount).toBe('− 150 美元');
    expect(page.quote.quoteUsd).toBe(100 + 2600 + 3800 - 150 + student().seasonalSurcharge);
  });

  it('asks for six weeks from a 2027/06/20–08/08 start and keeps the course length rules', () => {
    plan(page, 'eep-lite', 'share-type-double', '2027-06-20', 4);
    expect(page.quote.quoteError).toContain('至少须报6周');
    plan(page, 'pte', 'share-type-double', '2027-03-07', 8);
    expect(page.quote.quoteError).toBe('');
    expect(fee(page, 'PTE模考')?.total).toBe(9000);
    page.selectedWeeks = 6;
    expect(page.quote.quoteError).toContain('PTE');
    student().visaType = 'student';
    page.selectedWeeks = 8;
    expect(page.quote.quoteError).toContain('须由顾问向学校确认');
  });

  it('shows the authorized-agency certificate and adds missing rules to an older revision', () => {
    expect(page.agencyCertificate?.facts[0].value).toBe('BCA-AG-2026-0024');
    const older = createDefaultWalesContentConfig();
    older.localFees = older.localFees.filter(rule => rule.id !== 'textbook');
    older.quoteSettings.promotions = [];
    const cloned = cloneWalesContentConfig(older);
    expect(cloned.localFees.some(rule => rule.id === 'textbook')).toBeTrue();
    expect(cloned.quoteSettings.promotions.map(rule => rule.id)).toEqual(['wales-general-2027', 'wales-long-term', 'wales-peak-offer-2027']);
  });
});

describe('WALES New Clark page on the shared template', () => {
  let page: WalesNewClarkSchoolPageComponent;
  beforeEach(() => { page = create(WalesNewClarkSchoolPageComponent); });
  const student = () => page.students[0];

  it('matches the portal for 4 weeks of EEP Lite and TOEIC in a single room from 2026/12/06', () => {
    plan(page, 'eep-lite', 'single', '2026-12-06', 4);
    student().pickup = 'manila-group';
    expect(page.quote.quoteUsd).toBe(1270); // 100 + 650 + 1,300 − 780
    // SSP 7,800 + I-CARD 4,500 + utilities 3,500 + management 1,000 + deposit 5,000 + ID 500 + textbook 2,000 + pickup 3,000
    expect(feeTotal(page)).toBe(27300);
    page.selectedCourseId = 'toeic';
    expect(page.quote.quoteUsd).toBe(1390); // 100 + 850 + 1,300 − 860
    expect(fee(page, '教材费')?.total).toBe(2500);
    expect(page.quoteImageData.headingText).toBe('WALES 新克拉克 4周报价');
  });

  it('splits a stay across the year-end 40% and the 2027 30% week by week, as the portal does', () => {
    plan(page, 'toeic', 'single', '2026-12-06', 6);
    expect(payment(page, '2026年底开学6折')?.amount).toBe('− 860 美元');
    expect(payment(page, '2027学费住宿7折')?.amount).toBe('− 323 美元');
    expect(page.quote.quoteUsd).toBe(2142);
    page.selectedWeeks = 2;
    expect(page.quote.quoteUsd).toBe(939); // 100 + 553 + 845 − 559
    page.selectedWeeks = 1;
    expect(page.quote.quoteUsd).toBe(616); // 100 + 340 + 520 − 344
  });

  it('gives 30% in 2027 and only the summer offer for a summer start', () => {
    plan(page, 'eep', 'twin', '2027-03-07', 8);
    expect(page.quote.quoteUsd).toBe(100 + 1600 + 1800 - 1020);
    plan(page, 'eep', 'twin', '2027-06-27', 12);
    expect(payment(page, '2027学费住宿7折')).toBeUndefined();
    expect(payment(page, '2027暑期开学优惠')?.amount).toBe('− 170 美元');
    expect(page.quote.quoteUsd).toBe(100 + 2400 + 2700 - 170);
  });

  it('keeps Sports and the family package out of the quote', () => {
    expect(page.coursePriceLabel(page.courseFees.find(course => course.id === 'sports')!)).toBe('价格待学校确认');
    expect(page.coursePriceLabel(page.courseFees.find(course => course.id === 'family-camp-child')!)).toBe('按家庭套餐计价');
    expect(page.roomPriceText('family-triple')).toBe('含在家庭套餐内');
    expect(student().quotePlan.options('course').map(option => option.id)).not.toContain('sports');
    expect(student().quotePlan.options('room').map(option => option.id)).toEqual(['single', 'twin']);
    student().selectedAgeGroup = 'minor';
    expect(page.quote.quoteError).toContain('18周岁起');
    expect(page.agencyCertificate?.facts[0].value).toBe('NCA-AG-2026-0079');
  });

  it('lists the family packages and the 2027 camps with dated offers', () => {
    const packages = walesNewClarkFamilyPackages(new Date(2027, 0, 31));
    expect(packages[0].price).toBe('4周 4,250 美元（含到校杂费）');
    expect(packages[1].facts[2].value).toContain('24周 35,730');
    expect(packages[0].facts[4].value).toContain('每2周减80美元');
    expect(walesNewClarkFamilyPackages(new Date(2027, 1, 1))[0].facts[4].value).not.toContain('减80美元');
    const camps = walesNewClarkCamps(new Date(2027, 2, 31));
    expect(camps[0].price).toContain('早鸟价 2,700 美元');
    expect(walesNewClarkCamps(new Date(2027, 3, 1))[0].price).toBe('2,900 美元');
  });
});

describe('WALES quote images on both campuses', () => {
  const draw = async (quote: QuoteImageCardData): Promise<Blob> => {
    const renderer = TestBed.runInInjectionContext(() => new QuoteImageDownloadButtonComponent());
    renderer.quote = quote;
    try {
      return await (renderer as unknown as { createQuoteImageBlob(): Promise<Blob> }).createQuoteImageBlob();
    } finally {
      renderer.ngOnDestroy();
    }
  };

  it('New Clark 方案对比 never defaults a plan to the family-package room', () => {
    const page = create(WalesNewClarkSchoolPageComponent);
    for (const room of ['twin', 'single']) {
      page.setQuoteView('single');
      page.selectedRoomId = room;
      page.comparison.plans.splice(0);
      page.setQuoteView('compare');
      page.applyCompareFocus('room');
      const rooms = page.comparison.plans.map(plan => page.comparison.roomId(plan));
      expect(rooms).withContext(room).not.toContain(WALES_NCA_FAMILY_ROOM_ID);
      expect(rooms.length).withContext(room).toBeGreaterThanOrEqual(2);
      expect(page.compareSheet.plans.filter(plan => plan.error).map(plan => plan.error)).withContext(room).toEqual([]);
    }
  });

  for (const [campus, type] of [['Baguio', WalesSchoolPageComponent], ['New Clark', WalesNewClarkSchoolPageComponent]] as Array<[string, Type<Page>]>) {
    it(`${campus} draws the single, 方案对比 and group quote images`, async () => {
      const page = create(type);
      const images: Array<[string, () => QuoteImageCardData]> = [
        ['single', () => page.quoteImageData],
        ['compare', () => { page.setQuoteView('compare'); return page.compareImageData; }],
        ['group', () => { page.setQuoteView('group'); return page.quoteImageData; }],
      ];
      for (const [view, quote] of images) {
        const blob = await draw(quote());
        expect(blob.type).withContext(view).toBe('image/png');
        expect(blob.size).withContext(view).toBeGreaterThan(1000);
      }
    }, 60000);
  }
});

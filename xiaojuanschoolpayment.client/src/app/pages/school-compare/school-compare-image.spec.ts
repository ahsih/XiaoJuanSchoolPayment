import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../services/school-content.service';
import { SchoolService } from '../../../services/school.service';
import { type drawPlanCompareImage, PLAN_COMPARE_MAX_COLUMNS, type planCompareImageHeight } from '../../components/plan-compare/plan-compare-image-renderer';
import { drawPlanCompareListImage, PLAN_COMPARE_TWO_UP_FROM, planCompareListImageHeight, planCompareRanking } from '../../components/plan-compare/plan-compare-list-renderer';
import { planCompareSummaries } from '../../components/plan-compare/plan-compare-sheet';
import { QUOTE_IMAGE_WIDTH } from '../../components/quote-image-detailed-renderer';
import { SchoolComparePageComponent } from './school-compare-page.component';

// Four to six schools draw a list image (overview ranked by school fee, one card per school); two or three
// keep the side-by-side image, which the school pages' 方案对比 also use (checked pixel for pixel against the
// previous renderer on 2026-12-01 when the title card was moved into its own function).
describe('Cross-school comparison image', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [
    provideHttpClient(),
    provideHttpClientTesting(),
    { provide: SchoolService, useValue: { getSchools: () => of([]) } },
    { provide: SchoolContentService, useValue: { getPublished: () => of(null) } },
    { provide: ExchangeRateService, useValue: { getLatestCnyRates: () => of({ date: chinaToday(), usdToCny: 7, phpPerCny: 8.2 }) } },
    { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
  ] }));

  const createPage = (ids: string[]) => {
    const page = TestBed.runInInjectionContext(() => new SchoolComparePageComponent());
    page.comparison.start(ids);
    page.comparison.conditions.registrationDate = '2026-11-20';
    page.comparison.setStartDate('2027-03-07');
    return page;
  };
  const picture = () => {
    const image = document.createElement('canvas');
    image.width = 40;
    image.height = 30;
    const context = image.getContext('2d')!;
    context.fillStyle = '#3a7';
    context.fillRect(0, 0, 40, 30);
    return image as unknown as HTMLImageElement;
  };
  const assets = { logo: picture(), hero: picture(), contactQr: picture() };

  type Renderer = { height: typeof planCompareImageHeight; draw: typeof drawPlanCompareImage };
  const render = (page: SchoolComparePageComponent, renderer: Renderer, quote = page.compareImageData) => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    const height = renderer.height(context as never, quote.planCompare!, quote);
    canvas.width = QUOTE_IMAGE_WIDTH;
    canvas.height = height;
    renderer.draw<HTMLImageElement>(context, quote, quote.planCompare!, assets, QUOTE_IMAGE_WIDTH, height);
    return { height, pixels: context.getImageData(0, 0, canvas.width, canvas.height).data };
  };
  const list: Renderer = { height: planCompareListImageHeight, draw: drawPlanCompareListImage };

  it('ranks four to six schools by school fee and draws them down the page', () => {
    const page = createPage(['cia', 'ev', 'cpils', 'cpi', 'cg-banilad', 'ibreeze']);
    expect(page.comparison.selections.length).toBe(6);
    const sheet = page.compareImageData.planCompare!;
    expect(sheet.plans.length).toBe(6);
    const order = planCompareRanking(sheet);
    const totals = order.filter(index => sheet.plans[index].sortValue !== undefined).map(index => sheet.plans[index].sortValue!);
    expect(totals.length).toBeGreaterThanOrEqual(4);
    expect(totals).toEqual([...totals].sort((a, b) => a - b));
    expect(sheet.rows.find(row => row.style === 'diff')?.values[order[0]]).toBe('最低');

    expect(sheet.plans.length).toBeGreaterThan(PLAN_COMPARE_MAX_COLUMNS);
    const six = render(page, list);
    const four = render(createPage(['cia', 'ev', 'cpils', 'cpi']), list);
    expect(six.pixels.some(value => value !== 255)).toBeTrue();
    expect(four.height).toBeGreaterThan(1500);
    expect(six.height).toBeGreaterThan(four.height);
  });

  it('lists seven to ten schools with ranked summaries and two detail cards per row', () => {
    const ten = ['cia', 'ev', 'cpils', 'cpi', 'cg-banilad', 'ibreeze', 'cg-sparta', 'la-mer', 'pines', 'monol'];
    const page = createPage(ten);
    expect(page.comparison.selections.length).toBe(10);
    const sheet = page.compareImageData.planCompare!;
    expect(sheet.plans.length).toBeGreaterThanOrEqual(PLAN_COMPARE_TWO_UP_FROM);

    // The web list and the image share one ranking; ranks count only schools that can be quoted.
    const summaries = planCompareSummaries(sheet);
    expect(summaries.map(item => item.index)).toEqual(planCompareRanking(sheet));
    const ranked = summaries.filter(item => item.rank);
    expect(ranked.map(item => item.rank)).toEqual(ranked.map((_, index) => index + 1));
    expect(ranked[0].diff).toBe('最低');
    expect(summaries.filter(item => item.error).every(item => !item.rank)).toBeTrue();
    expect(summaries[0].rows.some(row => row.style === 'diff')).toBeFalse();
    expect(page.summaries.length).toBe(10);

    // Two cards per row keep ten schools about as long as six in one column.
    const tenImage = render(page, list);
    const sixImage = render(createPage(ten.slice(0, 6)), list);
    expect(tenImage.pixels.some(value => value !== 255)).toBeTrue();
    expect(tenImage.height).toBeLessThan(sixImage.height * 1.35);
  });

  it('saves four or more schools as an overview image and a details image', () => {
    const ten = ['cia', 'ev', 'cpils', 'cpi', 'cg-banilad', 'ibreeze', 'cg-sparta', 'la-mer', 'pines', 'monol'];
    const page = createPage(ten);
    expect(page.splitCompareImage).toBeTrue();
    const overviewData = page.compareOverviewImageData;
    const detailsData = page.compareDetailsImageData;
    expect(overviewData.planCompareListPart).toBe('overview');
    expect(detailsData.planCompareListPart).toBe('details');
    expect(overviewData.fileName).toContain('费用一览');
    expect(detailsData.fileName).toContain('各校明细');

    const whole = render(page, list);
    const overview = render(page, list, overviewData);
    const details = render(page, list, detailsData);
    // The overview stays short enough to read in WeChat; the two parts together cover the whole image.
    expect(overview.height).toBeLessThan(2300);
    expect(details.height).toBeLessThan(whole.height);
    expect(overview.height + details.height).toBeGreaterThan(whole.height);
    expect(overview.pixels.some(value => value !== 255)).toBeTrue();
    expect(details.pixels.some(value => value !== 255)).toBeTrue();

    // Both images carry the chosen consultant (name, phone and WeChat QR code in the title card).
    page.consultantName = page.consultants[1].name;
    for (const data of [page.compareImageData, page.compareOverviewImageData, page.compareDetailsImageData]) {
      expect(data.layoutVersion).toBe(2);
      expect(data.contactCard?.consultant.name).toBe(page.consultants[1].name);
      expect(data.contactCard?.consultant.qrSrc).toBeTruthy();
    }

    // Two or three schools keep one side-by-side image.
    expect(createPage(['cia', 'ev', 'cpils']).splitCompareImage).toBeFalse();
  });
});

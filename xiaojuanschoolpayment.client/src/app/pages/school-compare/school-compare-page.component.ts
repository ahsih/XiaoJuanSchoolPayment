// 学校价格对比 (/price-compare): two or three schools side by side for the same goal, room size,
// weeks and arrival. Every school is priced by its own calculator (compare-schools.ts) from its
// published revision or, without one, the same defaults its page uses; this component only binds
// the form, loads the revisions and the exchange rate, and hands the sheet to the table and image.
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ExchangeRateService } from '../../../services/exchange-rate.service';
import { AuthService } from '../../../services/auth.service';
import { defaultQuoteConsultantName } from '../../../services/signed-in-consultant';
import { connectQuoteRates } from '../../../services/quote-exchange-rates';
import { SchoolContentService } from '../../../services/school-content.service';
import { SchoolService } from '../../../services/school.service';
import { PlanCompareTableComponent } from '../../components/plan-compare/plan-compare-table.component';
import { planCompareSummaries, type PlanCompareSheet, type PlanCompareSummary } from '../../components/plan-compare/plan-compare-sheet';
import { buildPhilippinesDetailedQuote } from '../../components/philippines-quote-image-data';
import { consultantsInTodaysOrder, quoteContactCard, SIDA_PHILIPPINES_CONSULTANTS } from '../../components/sida-consultants';
import { QuoteImageDownloadButtonComponent } from '../../components/quote-image-download-button.component';
import type { QuoteImageCardData } from '../../components/quote-image-types';
import type { PhPageStudent } from '../philippines/school-page/ph-school-profile';
import type { PhSchoolQuote } from '../philippines/school-page/ph-school-quote';
import { CompareSchoolCalculatorComponent } from './compare-school-calculator.component';
import { createCompareSchools } from './compare-schools';
import { PhComparePlan } from './ph-compare-school';
import { COMPARE_GOALS, COMPARE_GROUP_MAX, COMPARE_ROOM_SIZES, SchoolPriceComparison, type CompareSchool, type CompareSelection } from './school-compare';

/** Title-card photo of the comparison image, by the first school's city. */
const COMPARE_IMAGE_HEROES: Readonly<Record<string, string>> = {
  宿务: '/assets/philippines/cebu-city-view.webp',
  碧瑶: '/assets/philippines/baguio-cool-city.webp',
};
const DEFAULT_IMAGE_HERO = COMPARE_IMAGE_HEROES['宿务'];

@Component({
  selector: 'app-school-compare-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatIconModule, PlanCompareTableComponent, QuoteImageDownloadButtonComponent, CompareSchoolCalculatorComponent],
  templateUrl: './school-compare-page.component.html',
  styleUrls: ['./school-compare-page.component.css'],
})
export class SchoolComparePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly schoolService = inject(SchoolService);
  private readonly contentService = inject(SchoolContentService);
  private readonly sources = createCompareSchools();

  usdToCny = Number.NaN;
  phpPerCny = Number.NaN;
  exchangeRateDate = '';
  usingLiveExchangeRates = false;

  readonly goals = COMPARE_GOALS;
  readonly roomSizes = COMPARE_ROOM_SIZES;
  readonly peopleCounts = Array.from({ length: COMPARE_GROUP_MAX }, (_, index) => index + 1);
  readonly visaOptions = [
    { value: 'tourist59', label: '59天旅游签证' },
    { value: 'tourist30', label: '30天旅游签证' },
  ] as const;

  readonly comparison = new SchoolPriceComparison(
    () => this.sources.map(source => source.school),
    () => ({ usdToCny: this.usdToCny, phpPerCny: this.phpPerCny, date: this.exchangeRateDate, live: this.usingLiveExchangeRates }),
  );

  /** Country whose schools are listed; schools already picked in another country stay selected. */
  activeCountry = this.comparison.countries[0] ?? '';
  private readonly loadedSources = new Set<string>();

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const read = (name: string) => params.get(name) ?? undefined;
    this.comparison.applyLink({
      schools: read('schools'),
      from: read('from'),
      course: read('course'),
      room: read('room'),
      weeks: read('weeks'),
      start: read('start'),
    });
    this.activeCountry = this.comparison.selections[0]?.school.country ?? this.activeCountry;
    this.loadSelectedContent();
  }

  get sheet(): PlanCompareSheet { return this.comparison.sheet; }

  /** The ranked list shown instead of the table for seven to ten schools. */
  get summaries(): PlanCompareSummary[] { return planCompareSummaries(this.sheet); }

  trackSummary(_index: number, summary: PlanCompareSummary): string { return summary.tag; }

  get cityGroups() { return this.comparison.schoolsByCity(this.activeCountry); }

  /** Picked schools outside the listed country, shown so they can still be removed. */
  get otherCountrySelections(): CompareSelection[] {
    return this.comparison.selections.filter(selection => selection.school.country !== this.activeCountry);
  }

  get missingSchools(): number {
    return Math.max(0, this.comparison.minSchools - this.comparison.selections.length);
  }

  toggleSchool(schoolId: string): void {
    this.comparison.toggleSchool(schoolId);
    this.loadSelectedContent();
  }

  get conditionsSummary(): string {
    const conditions = this.comparison.conditions;
    return [
      conditions.group ? '' : conditions.ageGroup === 'minor' ? '未满18岁' : '18岁及以上',
      this.visaOptions.find(option => option.value === conditions.visaType)?.label ?? '',
      `报名日${conditions.registrationDate.replace(/-/g, '/')}`,
    ].filter(Boolean).join(' · ');
  }

  get endDateText(): string {
    const end = this.comparison.endDate;
    return end ? `${end.replace(/-/g, '/')}（周六）离校` : '';
  }

  setStartDate(value: string, input: HTMLInputElement): void {
    if (!this.comparison.setStartDate(value)) input.value = this.comparison.conditions.startDate;
  }

  trackSelection(_index: number, selection: CompareSelection): string { return selection.school.id; }
  trackIndex(index: number): number { return index; }
/** 多人: the school's own quote, shown as its calculator (schools on the shared Philippine template). */
  groupQuote(selection: CompareSelection): PhSchoolQuote<PhPageStudent> | undefined {
    if (!this.comparison.isGroup || !(selection.plan instanceof PhComparePlan)) return undefined;
    return selection.plan.groupQuote as unknown as PhSchoolQuote<PhPageStudent> | undefined;
  }
  trackCity(_index: number, group: { city: string }): string { return group.city; }
  trackSchool(_index: number, school: CompareSchool): string { return school.id; }

  /**
   * A Sunday as the date box's step base: `step="7"` counts from `min`, and without it from 1970-01-01, a
   * Thursday, so the browser's picker offered only Thursdays. Same value as the school pages' quote boxes.
   */
  readonly sundayDateMinimum = '2020-01-05';

  /** 咨询顾问 on the comparison images, as on the school pages' quotes: today's first consultant unless picked. */
  readonly consultants = consultantsInTodaysOrder(SIDA_PHILIPPINES_CONSULTANTS, consultant => consultant.name);
  // The signed-in employee's own consultant when in this list (owner decision 2026-12-02), else today's first.
  consultantName = defaultQuoteConsultantName(this.consultants, inject(AuthService));

  get compareImageData(): QuoteImageCardData {
    const sheet = this.sheet;
    const { weeks, startDate } = this.comparison.conditions;
    const city = this.comparison.selections[0]?.school.city ?? '';
    const base = buildPhilippinesDetailedQuote({
      schoolCode: '', schoolName: '各校', filePrefix: '学校对比', heroSrc: COMPARE_IMAGE_HEROES[city] ?? DEFAULT_IMAGE_HERO,
      weeks, startDate, usdToCny: this.usdToCny, totalUsd: 0, paymentItems: [], localFeeItems: [],
      localFeeTotal: 0, localFeeCny: 0, localFeeNote: '', ruleNotes: [],
    });
    const consultant = this.consultants.find(item => item.name === this.consultantName) ?? this.consultants[0];
    return {
      ...base,
      layout: 'plan-compare',
      // As on the school pages: the chosen consultant's name, phone and WeChat QR code in the title card.
      ...(consultant ? { layoutVersion: 2 as const, contactCard: quoteContactCard(consultant) } : {}),
      planCompare: sheet,
      headingText: sheet.heading,
      fileName: `${sheet.heading}-${weeks}周-${startDate.replace(/-/g, '')}.png`,
    };
  }

  /**
   * From four schools on the image comes in two parts, saved separately: the overview consultants usually send,
   * and the per-school details for a student who wants every fee. One combined image would be too long for WeChat.
   */
  get splitCompareImage(): boolean { return this.sheet.plans.length > 3; }

  get compareOverviewImageData(): QuoteImageCardData { return this.compareImagePart('overview', '费用一览'); }

  get compareDetailsImageData(): QuoteImageCardData { return this.compareImagePart('details', '各校明细'); }

  private compareImagePart(part: 'overview' | 'details', label: string): QuoteImageCardData {
    const data = this.compareImageData;
    const { weeks, startDate } = this.comparison.conditions;
    return {
      ...data,
      planCompareListPart: part,
      fileName: `${data.planCompare?.heading ?? '学校对比'}-${label}-${weeks}周-${startDate.replace(/-/g, '')}.png`,
    };
  }

  /** A published employee revision overrides the defaults, as on each school page; loaded once a school is picked. */
  private loadSelectedContent(): void {
    for (const source of this.sources) {
      if (!this.comparison.isSelected(source.school.id) || this.loadedSources.has(source.school.id)) continue;
      this.loadedSources.add(source.school.id);
      this.schoolService.getSchools({ name: source.pricingSchoolName }).pipe(
        switchMap(schools => {
          const school = schools.find(item => item.name === source.pricingSchoolName);
          if (!school?.id) return of(null);
          const published = this.contentService.getPublished<unknown>(school.id).pipe(catchError(() => of(null)));
          if (!source.applyDatabasePrices) return published.pipe(map(revision => ({ revision, database: null })));
          // Same order as the school page: database 4-week prices first, then the published revision.
          return forkJoin({
            revision: published,
            database: forkJoin({
              lessons: this.schoolService.getSchoolLessons({ schoolId: school.id, week: 4 }),
              rooms: this.schoolService.getSchoolRooms({ schoolId: school.id, week: 4 }),
              fees: this.schoolService.getSchoolFees({ schoolId: school.id }),
            }).pipe(catchError(() => of(null))),
          });
        }),
        catchError(() => of(null)),
      ).subscribe(loaded => {
        if (loaded?.database) source.applyDatabasePrices?.(loaded.database.lessons, loaded.database.rooms, loaded.database.fees);
        if (loaded?.revision?.content) source.applyPublished(loaded.revision.content);
        if (loaded?.database || loaded?.revision?.content) this.comparison.retainValidSelections();
      });
    }
  }

  private readonly quoteRateSync = connectQuoteRates(this, inject(ExchangeRateService));
}

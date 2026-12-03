// The BTES English Academy page: the shared Philippine school page filled with BTES's profile and quote.
// The class keeps its old name so the route table (app-routing.module.ts) needs no change.
import { Component } from '@angular/core';
import type { CourseFee } from '../cia-school/cia-page-content';
import type { CiaContentConfig } from '../cia-school/cia-content-config';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import {
  BTES_PACKAGE_COURSE_IDS,
  btesQuoteExtension,
  createDefaultBtesContentConfig,
  type BtesQuoteExtension,
} from './btes-content-config';
import { BtesPageStudent, BtesPlanComparison, BtesQuote } from './btes-page-quote';
import { BTES_PAGE_PROFILE, btesCourseOffered, btesRoomRateGroups } from './btes-page-profile';

@Component({
  selector: 'app-cia-school',
  standalone: true,
  imports: PH_SCHOOL_PAGE_IMPORTS,
  templateUrl: '../school-page/ph-school-page.component.html',
  styleUrls: [
    '../school-page/ph-school-page.component.css',
    '../school-quote-rollout.css',
    '../../../components/school-group-quote.css',
    '../school-page/ph-school-page-redesign.css',
    '../school-page/ph-school-page-options.css',
    '../school-page/ph-school-page-compact.css',
    '../school-page/ph-school-page-compact-tools.css',
  ],
})
export class BtesSchoolComponent extends PhSchoolPageComponent<BtesPageStudent> {
  /** BTES-only settings of the applied content document (walk-in prices, package periods, offer periods). */
  private appliedBtes?: BtesQuoteExtension;
  get btes(): BtesQuoteExtension {
    return this.appliedBtes ??= btesQuoteExtension(createDefaultBtesContentConfig());
  }

  protected override getProfile(): PhSchoolProfile { return BTES_PAGE_PROFILE; }
  protected override createQuote(): BtesQuote { return new BtesQuote(this); }
  protected override createComparison(): BtesPlanComparison {
    return new BtesPlanComparison(this, () => this.students[0]);
  }

  /** A package price already holds the quad room. */
  override coursePriceUnit(fee: CourseFee): string {
    return BTES_PACKAGE_COURSE_IDS.includes(fee.id) ? '/4周（含四人房）' : super.coursePriceUnit(fee);
  }

  /**
   * Prices come only from the content document (the 2026 list and the 2027 package); the database rows are the older
   * seed, so database prices are not applied.
   */
  protected override applyPricingData(): void {}

  protected override afterContentApplied(content: CiaContentConfig): void {
    this.appliedBtes = btesQuoteExtension(content);
    // Ended packages leave the course list and the quote; walk-in is chosen in the quote, not shown as a room card.
    this.courseFees = this.courseFees.filter(course => btesCourseOffered(course.id));
    const groups = btesRoomRateGroups(content.rooms);
    if (groups.length) this.roomRateGroups = groups;
  }
}

// The PJ Academy Alabang (Metro Manila) page: the shared Philippine school page filled with PJ Alabang's profile.
// The school has published no 2027 dollar camp prices, so the profile's pricesPending notice replaces the quote and the
// local-fee table. The template still needs a quote object; the PJ Cebu classes fill that slot and are never shown.
import { Component } from '@angular/core';
import { PjPageStudent, PjPlanComparison, PjQuote } from '../pj-academy-school/pj-page-quote';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { PJ_ALABANG_PAGE_PROFILE } from './pj-alabang-page-profile';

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
export class PjAlabangSchoolPageComponent extends PhSchoolPageComponent<PjPageStudent> {
  protected override getProfile(): PhSchoolProfile { return PJ_ALABANG_PAGE_PROFILE; }
  protected override createQuote(): PjQuote { return new PjQuote(this); }
  protected override createComparison(): PjPlanComparison {
    return new PjPlanComparison(this, () => this.students[0]);
  }

  /** No database prices: the page shows the content document's course list and room cards only. */
  protected override applyPricingData(): void {}
}

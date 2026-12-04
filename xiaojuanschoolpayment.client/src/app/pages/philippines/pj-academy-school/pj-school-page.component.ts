// The PJ Academy Cebu page: the shared Philippine school page filled with PJ's profile and quote.
import { Component } from '@angular/core';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { PjPageStudent, PjPlanComparison, PjQuote } from './pj-page-quote';
import { PJ_PAGE_PROFILE } from './pj-page-profile';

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
export class PjSchoolPageComponent extends PhSchoolPageComponent<PjPageStudent> {
  protected override getProfile(): PhSchoolProfile { return PJ_PAGE_PROFILE; }
  protected override createQuote(): PjQuote { return new PjQuote(this); }
  protected override createComparison(): PjPlanComparison {
    return new PjPlanComparison(this, () => this.students[0]);
  }

  /** Prices come only from the content document (the school's 2027 adult ESL packages); database prices are not read. */
  protected override applyPricingData(): void {}
}

// The Clark TALK Academy page: the shared Philippine school page filled with TALK's profile and quote.
import { Component } from '@angular/core';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { TalkPageStudent, TalkPlanComparison, TalkQuote } from './talk-page-quote';
import { TALK_PAGE_PROFILE } from './talk-page-profile';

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
export class TalkSchoolPageComponent extends PhSchoolPageComponent<TalkPageStudent> {
  protected override getProfile(): PhSchoolProfile { return TALK_PAGE_PROFILE; }
  protected override createQuote(): TalkQuote { return new TalkQuote(this); }
  protected override createComparison(): TalkPlanComparison {
    return new TalkPlanComparison(this, () => this.students[0]);
  }

  /** Prices come only from the content document (the school's 2026-09 price list); database prices are not read. */
  protected override applyPricingData(): void {}
}

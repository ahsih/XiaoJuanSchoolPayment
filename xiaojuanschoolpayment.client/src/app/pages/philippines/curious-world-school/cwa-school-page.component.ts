// The CWA page: the shared Philippine school page filled with CWA's profile and quote.
import { Component } from '@angular/core';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { CwaPageStudent, CwaPlanComparison, CwaQuote } from './cwa-page-quote';
import { CWA_PAGE_PROFILE } from './cwa-page-profile';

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
export class CwaSchoolPageComponent extends PhSchoolPageComponent<CwaPageStudent> {
  protected override getProfile(): PhSchoolProfile { return CWA_PAGE_PROFILE; }
  protected override createQuote(): CwaQuote { return new CwaQuote(this); }
  protected override createComparison(): CwaPlanComparison {
    return new CwaPlanComparison(this, () => this.students[0]);
  }

  /** Prices come only from the content document (the school's 2027 price list); database prices are not read. */
  protected override applyPricingData(): void {}
}

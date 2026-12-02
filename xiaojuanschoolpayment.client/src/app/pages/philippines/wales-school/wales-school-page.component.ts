// The WALES Baguio City Academy page: the shared Philippine school page filled with WALES's profile and quote.
import { Component } from '@angular/core';
import { SchoolDTO } from '../../../../interfaces/school.dto';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { WALES_BAGUIO_SCHOOL_NAME, WALES_PAGE_PROFILE } from './wales-page-profile';
import { WalesPageStudent, WalesPlanComparison, WalesQuote } from './wales-page-quote';

/** Names the Baguio school record has had; the New Clark campus has no database record. */
const WALES_DATABASE_NAMES = [WALES_BAGUIO_SCHOOL_NAME, 'WALES Academy', 'Widest Asian Learners English School Inc.', 'WALES'];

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
export class WalesSchoolPageComponent extends PhSchoolPageComponent<WalesPageStudent> {
  protected override getProfile(): PhSchoolProfile { return WALES_PAGE_PROFILE; }
  protected override createQuote(): WalesQuote { return new WalesQuote(this); }
  protected override createComparison(): WalesPlanComparison {
    return new WalesPlanComparison(this, () => this.students[0]);
  }

  protected override findSchool(schools: SchoolDTO[]): SchoolDTO | undefined {
    return WALES_DATABASE_NAMES.map(name => schools.find(item => item.name === name)).find(Boolean);
  }

  /**
   * Prices come from the content document (the September 2026 price sheet, the same numbers SeedWalesPricingAsync
   * seeds); the employee editor publishes changes there, so database rows are not applied on top.
   */
  protected override applyPricingData(): void {}

  /** WALES's local-fee total includes the refundable dormitory deposit and a chosen pickup (price sheet base totals). */
  override get localFeeTotalNote(): string {
    return this.estimatedLocalFees.some(fee => fee.item.includes('接机') && fee.total > 0) ? '含可退宿舍押金和所选接机' : '含可退宿舍押金；未选接机';
  }
}

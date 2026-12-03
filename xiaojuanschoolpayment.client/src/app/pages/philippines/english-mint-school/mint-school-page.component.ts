// The English MINT page: the shared Philippine school page filled with MINT's profile and quote (2026-11-30).
import { Component } from '@angular/core';
import { SchoolDTO } from '../../../../interfaces/school.dto';
import type { CourseFee } from '../cia-school/cia-page-content';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { isMintFamilyCourse } from './mint-pricing';
import { MintPageStudent, MintPlanComparison, MintQuote } from './mint-page-quote';
import { MINT_PAGE_PROFILE } from './mint-page-profile';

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
export class MintSchoolPageComponent extends PhSchoolPageComponent<MintPageStudent> {
  protected override getProfile(): PhSchoolProfile { return MINT_PAGE_PROFILE; }
  protected override createQuote(): MintQuote { return new MintQuote(this); }
  protected override createComparison(): MintPlanComparison {
    return new MintPlanComparison(this, () => this.students[0]);
  }

  /** The database and the employee tools know the school by these words (admin isMintSelected). */
  protected override findSchool(schools: SchoolDTO[]): SchoolDTO | undefined {
    return schools.find(item => /english\s*mint|薄荷岛.*mint|mint.*international/i.test(item.name));
  }

  /** Prices come only from the content document (the school's price list and family guide). */
  protected override applyPricingData(): void {}

  /** A family package is priced per family. */
  override coursePriceUnit(fee: CourseFee): string {
    return isMintFamilyCourse(fee.id) ? '/4周 每个家庭' : super.coursePriceUnit(fee);
  }
}

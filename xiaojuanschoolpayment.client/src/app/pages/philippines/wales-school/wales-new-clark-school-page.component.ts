// The WALES New Clark Academy page: the shared Philippine school page filled with the New Clark profile and quote.
import { Component } from '@angular/core';
import { SchoolDTO } from '../../../../interfaces/school.dto';
import type { CourseFee } from '../cia-school/cia-page-content';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { WALES_NCA_FAMILY_COURSE_ID, WALES_NCA_FAMILY_ROOM_ID, WALES_NCA_SPORTS_COURSE_ID } from './wales-new-clark-content-config';
import { WALES_NEW_CLARK_PAGE_PROFILE, WALES_NEW_CLARK_SCHOOL_NAME } from './wales-new-clark-page-profile';
import { WalesNewClarkPlanComparison, WalesNewClarkQuote, WalesNewClarkStudent } from './wales-new-clark-page-quote';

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
export class WalesNewClarkSchoolPageComponent extends PhSchoolPageComponent<WalesNewClarkStudent> {
  protected override getProfile(): PhSchoolProfile { return WALES_NEW_CLARK_PAGE_PROFILE; }
  protected override createQuote(): WalesNewClarkQuote { return new WalesNewClarkQuote(this); }
  protected override createComparison(): WalesNewClarkPlanComparison {
    return new WalesNewClarkPlanComparison(this, () => this.students[0]);
  }

  /** Exact name only, so the Baguio school's record and published content never load here. */
  protected override findSchool(schools: SchoolDTO[]): SchoolDTO | undefined {
    return schools.find(item => item.name === WALES_NEW_CLARK_SCHOOL_NAME);
  }

  /** Prices come only from the content document (the school's 2026 New Clark price table); there is no database record. */
  protected override applyPricingData(): void {}

  /** Sports has no price yet; the family course is priced per family package. */
  override coursePriceLabel(fee: CourseFee): string | null {
    if (fee.id === WALES_NCA_SPORTS_COURSE_ID) return '价格待学校确认';
    if (fee.id === WALES_NCA_FAMILY_COURSE_ID) return '按家庭套餐计价';
    return super.coursePriceLabel(fee);
  }

  /** The family room comes only with a family package. */
  override roomPriceText(id: string): string {
    return id === WALES_NCA_FAMILY_ROOM_ID ? '含在家庭套餐内' : super.roomPriceText(id);
  }

  override roomPriceHasUnit(id: string): boolean {
    return id !== WALES_NCA_FAMILY_ROOM_ID && super.roomPriceHasUnit(id);
  }

  /** The local-fee total includes the refundable dormitory deposit and a chosen pickup. */
  override get localFeeTotalNote(): string {
    return this.estimatedLocalFees.some(fee => fee.item.includes('接机') && fee.total > 0) ? '含可退宿舍押金和所选接机' : '含可退宿舍押金；未选接机';
  }
}

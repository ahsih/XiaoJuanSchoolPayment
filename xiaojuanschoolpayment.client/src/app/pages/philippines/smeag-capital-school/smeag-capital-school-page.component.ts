// The SMEAG Capital page: the shared Philippine school page filled with SMEAG Capital's profile and quote.
import { Component } from '@angular/core';
import { SchoolDTO } from '../../../../interfaces/school.dto';
import { SchoolFeeDTO } from '../../../../interfaces/school-fees.dto';
import { SchoolLessonDTO } from '../../../../interfaces/school-lessons.dto';
import { SchoolRoomDTO } from '../../../../interfaces/school-rooms.dto';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { applySmeagDatabasePrices, SMEAG_SCHOOL_NAMES } from './smeag-database-prices';
import { SmeagPageStudent, SmeagPlanComparison, SmeagQuote } from './smeag-page-quote';
import { SMEAG_PAGE_PROFILE } from './smeag-page-profile';

// The database name mapping lives in a pure module the cross-school comparison shares.
export { smeagCourseIds, smeagRoomId } from './smeag-database-prices';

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
export class SmeagCapitalSchoolPageComponent extends PhSchoolPageComponent<SmeagPageStudent> {
  protected override getProfile(): PhSchoolProfile { return SMEAG_PAGE_PROFILE; }
  protected override createQuote(): SmeagQuote { return new SmeagQuote(this); }
  protected override createComparison(): SmeagPlanComparison {
    return new SmeagPlanComparison(this, () => this.students[0]);
  }

  protected override findSchool(schools: SchoolDTO[]): SchoolDTO | undefined {
    return SMEAG_SCHOOL_NAMES.map(name => schools.find(item => item.name === name)).find(Boolean)
      ?? schools.find(item => item.name.toUpperCase().includes('CAPITAL'));
  }

  /** Tuition follows the registration date (the school's 2027 notice): the 2026 list until 2026/12/31, then 2027. */
  override listPrice(fee: { tuition: number; tuition2027: number }): number {
    return this.show2026Prices ? fee.tuition : fee.tuition2027;
  }

  /** Inside an opened course: the 2027 price while 2026 prices still apply. */
  override oldListPrice(fee: { tuition: number; tuition2027: number }): number | null {
    return this.show2026Prices && fee.tuition2027 !== fee.tuition ? fee.tuition2027 : null;
  }

  /** The database still supplies 4-week prices; names, schedules and notes come from the content document. */
  protected override applyPricingData(lessons: SchoolLessonDTO[], rooms: SchoolRoomDTO[], fees: SchoolFeeDTO[]): void {
    applySmeagDatabasePrices(this, lessons, rooms, fees);
  }
}

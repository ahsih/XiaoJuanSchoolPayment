// The MONOL Sparta page: the shared Philippine school page filled with MONOL Sparta's profile and quote.
// MONOL Sparta is a separate school from the MONOL main campus; never fall back to the main campus here.
import { Component } from '@angular/core';
import { SchoolDTO } from '../../../../interfaces/school.dto';
import { SchoolFeeDTO } from '../../../../interfaces/school-fees.dto';
import { SchoolLessonDTO } from '../../../../interfaces/school-lessons.dto';
import { SchoolRoomDTO } from '../../../../interfaces/school-rooms.dto';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { applyMonolSpartaDatabasePrices, MONOL_SPARTA_SCHOOL_NAMES } from './monol-sparta-database-prices';
import { MonolSpartaPageStudent, MonolSpartaPlanComparison, MonolSpartaQuote } from './monol-sparta-page-quote';
import { MONOL_SPARTA_PAGE_PROFILE } from './monol-sparta-page-profile';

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
export class MonolSpartaSchoolPageComponent extends PhSchoolPageComponent<MonolSpartaPageStudent> {
  protected override getProfile(): PhSchoolProfile { return MONOL_SPARTA_PAGE_PROFILE; }
  protected override createQuote(): MonolSpartaQuote { return new MonolSpartaQuote(this); }
  protected override createComparison(): MonolSpartaPlanComparison {
    return new MonolSpartaPlanComparison(this, () => this.students[0]);
  }

  protected override findSchool(schools: SchoolDTO[]): SchoolDTO | undefined {
    return MONOL_SPARTA_SCHOOL_NAMES.map(name => schools.find(item => item.name === name)).find(Boolean);
  }

  /** The database still supplies 4-week prices; names, schedules and notes come from the content document. */
  protected override applyPricingData(lessons: SchoolLessonDTO[], rooms: SchoolRoomDTO[], fees: SchoolFeeDTO[]): void {
    applyMonolSpartaDatabasePrices(this, lessons, rooms, fees);
  }
}

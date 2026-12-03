// The WE Academy Iloilo page: the shared Philippine school page filled with WE Iloilo's profile and quote.
// Not the separate Clark WE Academy page (we-school/).
import { Component } from '@angular/core';
import { SchoolDTO } from '../../../../interfaces/school.dto';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { CiaContentConfig } from '../cia-school/cia-content-config';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { WeIloiloPageStudent, WeIloiloPlanComparison, WeIloiloQuote } from './we-iloilo-page-quote';
import { WE_ILOILO_PAGE_PROFILE, WE_ILOILO_SCHOOL_NAMES, weIloiloRoomRateGroups } from './we-iloilo-page-profile';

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
export class IloiloWeSchoolComponent extends PhSchoolPageComponent<WeIloiloPageStudent> {
  protected override getProfile(): PhSchoolProfile { return WE_ILOILO_PAGE_PROFILE; }
  protected override createQuote(): WeIloiloQuote { return new WeIloiloQuote(this); }
  protected override createComparison(): WeIloiloPlanComparison {
    return new WeIloiloPlanComparison(this, () => this.students[0]);
  }

  /** The regional seed's name first, then its legacy alias. */
  protected override findSchool(schools: SchoolDTO[]): SchoolDTO | undefined {
    return WE_ILOILO_SCHOOL_NAMES.map(name => schools.find(item => item.name === name)).find(Boolean);
  }

  /** The database rows are the older seed; prices come only from the content document. */
  protected override applyPricingData(): void {}

  /** 不住宿舍 stays in the calculator but not in the page's room price list. */
  protected override afterContentApplied(content: CiaContentConfig): void {
    this.roomRateGroups = weIloiloRoomRateGroups(content.rooms);
  }
}

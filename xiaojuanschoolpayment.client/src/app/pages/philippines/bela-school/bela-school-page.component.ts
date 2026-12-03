// The BELA E4U Academy (Clark) page: the shared Philippine school page filled with BELA's profile and quote.
import { Component } from '@angular/core';
import { SchoolFeeDTO } from '../../../../interfaces/school-fees.dto';
import { SchoolLessonDTO } from '../../../../interfaces/school-lessons.dto';
import { SchoolRoomDTO } from '../../../../interfaces/school-rooms.dto';
import type { CourseFee } from '../cia-school/cia-page-content';
import { PH_SCHOOL_PAGE_IMPORTS, PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import { BELA_NO_CLASS_COURSE_ID } from './bela-content-config';
import { BELA_PAGE_PROFILE } from './bela-page-profile';
import { BelaPageStudent, BelaPlanComparison, BelaQuote } from './bela-page-quote';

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
export class BelaSchoolPageComponent extends PhSchoolPageComponent<BelaPageStudent> {
  protected override getProfile(): PhSchoolProfile { return BELA_PAGE_PROFILE; }
  protected override createQuote(): BelaQuote { return new BelaQuote(this); }
  protected override createComparison(): BelaPlanComparison {
    return new BelaPlanComparison(this, () => this.students[0]);
  }

  /** The parent who only accompanies a child pays no tuition. */
  override coursePriceUnit(fee: CourseFee): string {
    return fee.id === BELA_NO_CLASS_COURSE_ID ? '（不上课，不收学费）' : super.coursePriceUnit(fee);
  }

  /** BELA has no database rows yet; every price and rule lives only in the content document. */
  protected override applyPricingData(_lessons: SchoolLessonDTO[], _rooms: SchoolRoomDTO[], _fees: SchoolFeeDTO[]): void {}
}

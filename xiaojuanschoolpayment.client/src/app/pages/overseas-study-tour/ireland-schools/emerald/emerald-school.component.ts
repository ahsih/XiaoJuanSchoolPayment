import { Component } from '@angular/core';
import { WestSchoolPageComponent } from '../../west-school-page/west-school-page.component';
import { EmeraldQuoteCalculatorComponent } from './emerald-quote-calculator.component';
import { EMERALD_PROFILE } from './emerald-page-content';

/** Emerald Cultural Institute (Dublin, Ireland) on the shared page template for schools outside the Philippines. */
@Component({
  selector: 'app-emerald-school',
  standalone: true,
  imports: [WestSchoolPageComponent, EmeraldQuoteCalculatorComponent],
  template: `
    <app-west-school-page [profile]="profile">
      <app-emerald-quote-calculator quote></app-emerald-quote-calculator>
    </app-west-school-page>
  `,
})
export class EmeraldSchoolComponent {
  readonly profile = EMERALD_PROFILE;
}

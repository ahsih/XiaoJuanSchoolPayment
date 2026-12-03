import { Component } from '@angular/core';
import { WestSchoolPageComponent } from '../../west-school-page/west-school-page.component';
import { GecQuoteCalculatorComponent } from './gec-quote-calculator.component';
import { GEC_PROFILE } from './gec-page-content';

/** GEC (Global English Centre, Kota Kinabalu, Malaysia) on the shared page template for schools outside the Philippines. */
@Component({
  selector: 'app-gec-school',
  standalone: true,
  imports: [WestSchoolPageComponent, GecQuoteCalculatorComponent],
  template: `
    <app-west-school-page [profile]="profile">
      <app-gec-quote-calculator quote></app-gec-quote-calculator>
    </app-west-school-page>
  `,
  // Scoped to this page, so the shared template stays unchanged for other schools:
  // the school's videos are portrait phone videos, shown whole instead of the template's 16:9 crop,
  // three to a row on wide screens. The first video, the school's landscape 2026 summer camp recap (user, 2026-12-02:
  // "这个青少年夏令营视频移到看视频的那个地方"), spans the row in 16:9; the 英语营 section then has no video, so its text takes the full width.
  // GEC has one campus, so on wide screens its card spans the row with the photo beside the text.
  styles: [`
    :host ::ng-deep #videos .ws-video video { aspect-ratio: auto; height: min(620px, 72vh); object-fit: contain; }
    :host ::ng-deep #videos .ws-video:first-child { grid-column: 1 / -1; }
    :host ::ng-deep #videos .ws-video:first-child video { aspect-ratio: 16 / 9; height: auto; }
    :host ::ng-deep #junior .ws-junior { grid-template-columns: minmax(0, 1fr); }
    @media (min-width: 1025px) {
      :host ::ng-deep #videos .ws-video-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      :host ::ng-deep #videos .ws-video video { height: min(560px, 70vh); }
    }
    @media (min-width: 721px) {
      :host ::ng-deep #campuses .ws-campus-grid { grid-template-columns: minmax(0, 1fr); }
      :host ::ng-deep #campuses .ws-campus { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); }
      :host ::ng-deep #campuses .ws-campus-photo { aspect-ratio: auto; height: 100%; min-height: 380px; }
    }
    /* Section order (user, 2026-12-02, GEC only): who it suits and family study right after why GEC, the products
       (courses, holiday camp, stays, weekend life) before the quote, and the refund rules near the end before the FAQ.
       Visual order only: the template's markup and every other page using it are unchanged. Tints re-alternate. */
    :host ::ng-deep .ws { display: flex; flex-direction: column; }
    :host ::ng-deep .ws > .ws-hero { order: 0; }
    :host ::ng-deep .ws > .ws-anchors { order: 1; }
    :host ::ng-deep .ws > #offers { order: 2; }
    :host ::ng-deep .ws > #why-school { order: 3; }
    :host ::ng-deep .ws > #fit { order: 4; }
    :host ::ng-deep .ws > #family { order: 5; }
    :host ::ng-deep .ws > #campuses { order: 6; }
    :host ::ng-deep .ws > #videos { order: 7; }
    :host ::ng-deep .ws > #courses { order: 8; }
    :host ::ng-deep .ws > #junior { order: 9; background: none; }
    :host ::ng-deep .ws > #stay { order: 10; background: #f6faf7; }
    :host ::ng-deep .ws > #life { order: 11; }
    :host ::ng-deep .ws > #quote { order: 12; }
    :host ::ng-deep .ws > #fees { order: 13; }
    :host ::ng-deep .ws > #calendar { order: 14; background: #f6faf7; }
    :host ::ng-deep .ws > #why-sida { order: 15; }
    :host ::ng-deep .ws > #consult { order: 16; }
    :host ::ng-deep .ws > #refund { order: 17; }
    :host ::ng-deep .ws > #faq { order: 18; }
    :host ::ng-deep .ws > .ws-closing { order: 19; }
    :host ::ng-deep .ws > .ws-mobile-bar,
    :host ::ng-deep .ws > .ws-lightbox { order: 20; }
  `],
})
export class GecSchoolComponent {
  readonly profile = GEC_PROFILE;
}

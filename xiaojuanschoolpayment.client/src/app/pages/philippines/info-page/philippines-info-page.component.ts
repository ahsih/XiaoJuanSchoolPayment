import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { PHILIPPINES_INFO_PAGES } from './philippines-info-pages';

@Component({
  selector: 'app-philippines-info-page',
  standalone: false,
  templateUrl: './philippines-info-page.component.html',
  styleUrl: './philippines-info-page.component.css',
})
export class PhilippinesInfoPageComponent {
  private readonly route = inject(ActivatedRoute);

  readonly page$ = this.route.data.pipe(
    map((data) => PHILIPPINES_INFO_PAGES[data['infoKey'] as string] ?? PHILIPPINES_INFO_PAGES['faq']),
  );
}

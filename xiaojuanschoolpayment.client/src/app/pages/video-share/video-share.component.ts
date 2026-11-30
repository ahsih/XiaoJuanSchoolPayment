import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { consultantsInTodaysOrder, SIDA_PHILIPPINES_CONSULTANTS } from '../../components/sida-consultants';
import { readVideoShareCode } from '../../components/video-share';

/**
 * /video/:code — one school video sent on its own (user decision 2026-11-30). It shows only the video, the
 * 免费咨询 button and the consultants' WeChat QR codes (the same floating panel as the school pages). It never
 * names the school and has no link to the school page; nothing on it comes from the link except the media paths.
 */
@Component({
  selector: 'app-video-share',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterLink],
  templateUrl: './video-share.component.html',
  styleUrls: ['./video-share.component.css'],
})
export class VideoShareComponent {
  private readonly route = inject(ActivatedRoute);

  readonly video = readVideoShareCode(this.route.snapshot.paramMap.get('code'));

  /** Every consultant in today's order, as on the school pages; the first one's QR code shows first. */
  readonly consultants = consultantsInTodaysOrder(SIDA_PHILIPPINES_CONSULTANTS, consultant => consultant.name);
  consultantIndex = 0;
  consultOpen = false;

  get consultant() {
    return this.consultants[this.consultantIndex] ?? this.consultants[0];
  }
}

import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

/** What an 异常待办 item asks for, carried to the page where it is fixed (owner request 2026-12-05). */
export interface AnomalyFixNote {
  /** issue:<id>, check:<id> or <type>:<orderId>: 回异常待办确认 opens this item's 处理好了 box. */
  key: string;
  group: string;
  /** The order (offline or online) or student file the link opened. */
  targetId: string;
  student?: string;
  orderNumber?: string;
  message: string;
  action?: string;
  /** Closed by hand (处理好了 / 确认) rather than by itself once the data is right. */
  needsConfirm: boolean;
}

const STORE = 'sida.anomaly-fix';

export function saveAnomalyFix(note: AnomalyFixNote): void {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(note));
  } catch {
    // Private mode or storage off: the link still opens the right place, only without the reminder bar.
  }
}

function readAnomalyFix(): AnomalyFixNote | null {
  try {
    const raw = sessionStorage.getItem(STORE);
    return raw ? (JSON.parse(raw) as AnomalyFixNote) : null;
  } catch {
    return null;
  }
}

/**
 * The bar at the bottom of an order (or student file) opened from 异常待办 with ?fix=1 (owner request 2026-12-05: "知道这些信息后，方便顾问
 * 修改更新吗？他们知道在哪里更新吗？"): it repeats what is to be fixed and how, while the editor is open, and leads back to the item to
 * confirm it with one line. Shown only on the order or file the link opened.
 */
@Component({
  selector: 'app-anomaly-fix-banner',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterLink],
  template: `
    <aside class="fix-bar" *ngIf="note && !hidden" role="status">
      <mat-icon>assignment_late</mat-icon>
      <div class="fix-text">
        <strong>异常待办 · {{ note.group }}<small *ngIf="note.student"> · {{ note.student }}{{ note.orderNumber ? ' ' + note.orderNumber : '' }}</small></strong>
        <span>要处理：{{ note.message }}</span>
        <span *ngIf="note.action">怎么改：{{ note.action }}</span>
      </div>
      <div class="fix-actions">
        <a class="fix-back" routerLink="/admin/anomalies" [queryParams]="{ type: note.group, done: note.needsConfirm ? note.key : null }">
          {{ note.needsConfirm ? '改好了，回去写处理结果' : '改好了，回异常待办' }}
        </a>
        <button type="button" class="fix-close" (click)="hidden = true" aria-label="收起提示"><mat-icon>close</mat-icon></button>
      </div>
    </aside>
  `,
  styles: [`
    .fix-bar { position: fixed; z-index: 1200; left: 50%; bottom: 16px; display: flex; align-items: flex-start; gap: 10px; width: min(760px, calc(100vw - 24px));
      padding: 12px 14px; border: 1px solid #f0c36d; border-radius: 14px; background: #fff8e8; box-shadow: 0 12px 32px rgba(16, 35, 61, .18);
      color: #3d2c0c; transform: translateX(-50%); font-size: 13px; line-height: 1.5; }
    .fix-bar > mat-icon { flex: none; color: #b7791f; }
    .fix-text { display: grid; flex: 1; gap: 2px; min-width: 0; }
    .fix-text strong { font-size: 14px; }
    .fix-text small { color: #7a6a4a; font-weight: 600; }
    .fix-actions { display: flex; flex: none; align-items: center; gap: 4px; }
    .fix-back { padding: 7px 11px; border-radius: 9px; background: #006b4f; color: #fff; font-weight: 700; text-decoration: none; white-space: nowrap; }
    .fix-close { display: inline-flex; padding: 4px; border: 0; background: none; color: #7a6a4a; cursor: pointer; }
    @media (max-width: 640px) {
      .fix-bar { flex-wrap: wrap; bottom: 8px; }
      .fix-actions { width: 100%; justify-content: space-between; }
    }
  `],
})
export class AnomalyFixBannerComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  note: AnomalyFixNote | null = null;
  hidden = false;

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('fix') !== '1') return;
    const note = readAnomalyFix();
    const wanted = this.route.snapshot.queryParamMap.get('applicationId') ?? this.route.snapshot.queryParamMap.get('orderId')
      ?? this.route.snapshot.queryParamMap.get('profileId');
    if (note && note.targetId === wanted) this.note = note;
  }
}

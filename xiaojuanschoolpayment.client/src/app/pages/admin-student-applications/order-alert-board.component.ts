import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { OrderAlertKey, OrderAlertTile } from './order-follow-ups';

/**
 * The reminder board (user request 2026-12-03): six big tiles at the top of 线下订单 and 我的待办, never folded away. Four say who
 * needs something today (提醒收款, 提醒签证, 本周入境二维码, 快递手机卡) and two give this month's 入学 and 报名. Each tile shows the
 * count and the first names; clicking it emits the tile's key (the order page filters, 我的待办 opens the order page filtered).
 */
@Component({
  selector: 'app-order-alert-board',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="alert-board" aria-label="今天要做的提醒和本月统计">
      <button type="button" class="alert-tile" *ngFor="let tile of tiles; trackBy: trackTile"
              [attr.data-tone]="tile.tone" [class.has-items]="tile.count > 0" [class.active]="active === tile.key"
              [attr.aria-pressed]="active === tile.key" (click)="picked.emit(tile.key)">
        <span class="tile-head"><mat-icon>{{ tile.icon }}</mat-icon>{{ tile.title }}</span>
        <span class="tile-count"><b>{{ tile.count }}</b>人<em *ngIf="tile.overdue">{{ tile.overdue }} 人已逾期</em></span>
        <span class="tile-names" [class.empty]="!tile.names.length">{{ tile.names.length ? tile.names.join('、') : (tile.tone === 'todo' ? '今天没有' : '暂无') }}<ng-container *ngIf="tile.more"> +{{ tile.more }}</ng-container></span>
        <small>{{ tile.hint }}</small>
      </button>
    </section>
  `,
  styleUrl: './order-alert-board.component.css',
})
export class OrderAlertBoardComponent {
  @Input() tiles: OrderAlertTile[] = [];
  @Input() active: OrderAlertKey | '' = '';
  @Output() readonly picked = new EventEmitter<OrderAlertKey>();

  trackTile(_: number, tile: OrderAlertTile): string {
    return tile.key;
  }
}

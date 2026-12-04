import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { StudentApplicationDTO } from '../../../interfaces/student-application.dto';
import type { OrderReminderKind } from '../../../interfaces/student-order.dto';
import type { FollowUpItem } from './order-follow-ups';
import { AdminAskService } from '../../components/admin-ask.service';
import { cancelPrompt, type QuickStatusChange } from './quick-status';

/** One student in the 提醒 to-do list: the order, today's reminder and what the row shows. */
export interface OrderTodoRow {
  application: StudentApplicationDTO;
  item: FollowUpItem;
  school: string;
  start: string;
  consultant: string;
}

export type OrderTodoSection = 'payment' | 'travel';

/**
 * The 提醒 to-do list (user request 2026-12-03): a click on a reminder tile lists exactly its students, most urgent first, each with
 * the reason and the fix in the same row — 签证 and 学生状态 change here, 登记收款 / 填快递单号 / 上传二维码 open the order's window at
 * that spot, 复制话术 (its notice offers 标记已提醒 in one tap) and 标记已提醒. Once a student is done the row leaves the list and the
 * tile counts one fewer. A 助理顾问's 签证 / 状态 change goes to the 主顾问's review by itself.
 */
@Component({
  selector: 'app-order-todo-list',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <ol class="todo-list">
      <li class="todo-row" *ngFor="let row of rows; trackBy: trackRow" [attr.data-status]="row.item.status" [class.busy]="busy === row.application.id">
        <div class="todo-who">
          <button type="button" class="todo-name" (click)="edit.emit(row.application)" title="打开订单，改任何信息">
            {{ row.application.studentName }}<mat-icon>edit</mat-icon>
          </button>
          <small>{{ row.application.order?.orderNumber || '无订单号' }} · {{ row.school }} · {{ row.start }}<ng-container *ngIf="row.consultant"> · {{ row.consultant }}</ng-container></small>
          <a class="todo-phone" *ngIf="row.application.studentPhone as phone" [href]="'tel:' + phone" title="打电话给学生"><mat-icon>call</mat-icon>{{ phone }}</a>
        </div>
        <div class="todo-why">
          <span class="todo-state">{{ row.item.status === 'overdue' ? '已逾期' : kind === 'sim' ? '该寄了' : '该提醒了' }}</span>
          <strong>{{ row.item.hint }}</strong>
          <small *ngIf="row.item.lastMark as mark">上次提醒 {{ markText(mark.remindedAt) }}{{ mark.remindedByName ? ' · ' + mark.remindedByName : '' }}</small>
        </div>
        <div class="todo-fix">
          <label class="todo-select" *ngIf="kind === 'visa'">签证
            <select (change)="pick(row, 'visaStatus', $event)" [disabled]="!!busy">
              <option *ngFor="let status of visaStatuses" [value]="status" [selected]="status === (row.application.visaStatus || '未确认')">{{ status }}</option>
            </select>
          </label>
          <label class="todo-select">状态
            <select (change)="pick(row, 'status', $event)" [disabled]="!!busy">
              <option *ngFor="let status of statuses" [value]="status" [selected]="status === row.application.status">{{ status }}</option>
            </select>
          </label>
          <button type="button" *ngIf="kind === 'payment'" (click)="open.emit({ application: row.application, section: 'payment' })"><mat-icon>add_card</mat-icon>登记收款</button>
          <button type="button" *ngIf="kind === 'sim'" (click)="open.emit({ application: row.application, section: 'travel' })"><mat-icon>local_shipping</mat-icon>填快递单号</button>
          <button type="button" *ngIf="kind === 'entry'" (click)="open.emit({ application: row.application, section: 'travel' })"><mat-icon>upload</mat-icon>上传二维码</button>
          <button type="button" *ngIf="row.item.message" (click)="copy.emit(row)"><mat-icon>content_copy</mat-icon>复制话术</button>
          <button type="button" class="todo-done" [disabled]="!!busy" (click)="mark.emit(row)"><mat-icon>done</mat-icon>标记{{ row.item.done }}</button>
        </div>
      </li>
    </ol>
  `,
  styleUrl: './order-todo-list.component.css',
})
export class OrderTodoListComponent {
  private readonly ask = inject(AdminAskService);
  @Input({ required: true }) rows: OrderTodoRow[] = [];
  @Input({ required: true }) kind!: OrderReminderKind;
  /** Id of the order being saved; every row waits meanwhile. */
  @Input() busy = '';
  @Input() statuses: readonly string[] = [];
  @Input() visaStatuses: readonly string[] = [];
  @Output() readonly edit = new EventEmitter<StudentApplicationDTO>();
  @Output() readonly open = new EventEmitter<{ application: StudentApplicationDTO; section: OrderTodoSection }>();
  @Output() readonly copy = new EventEmitter<OrderTodoRow>();
  @Output() readonly mark = new EventEmitter<OrderTodoRow>();
  @Output() readonly quick = new EventEmitter<QuickStatusChange>();

  trackRow(_: number, row: OrderTodoRow): string {
    return row.application.id;
  }

  async pick(row: OrderTodoRow, field: 'status' | 'visaStatus', event: Event): Promise<void> {
    const select = event.target as HTMLSelectElement;
    const current = field === 'status' ? row.application.status : row.application.visaStatus || '未确认';
    const value = select.value;
    // The select shows the saved value again until the server answers (or when 已取消 is not confirmed).
    select.value = current;
    if (value === current) return;
    // A cancellation always carries its reason (user request 2026-12-03); the server refuses one without it.
    let cancelReason: string | undefined;
    if (field === 'status' && value === '已取消') {
      const reason = await this.ask.prompt(cancelPrompt(row.application.studentName));
      if (!reason?.trim()) return;
      cancelReason = reason.trim();
    }
    this.quick.emit({ application: row.application, field, value, cancelReason });
  }

  markText(value: string): string {
    const at = new Date(value);
    return Number.isNaN(at.getTime()) ? '' : `${at.getMonth() + 1}月${at.getDate()}日`;
  }
}

import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { studentCurrencyName, studentMoney } from '../../interfaces/student-application.dto';
import { SchoolHeldCommissionDTO, moneyTime } from '../../interfaces/money.dto';
import { CnyRates, FinanceService } from '../../services/finance.service';
import { MoneyService } from '../../services/money.service';
import { AdminAskService } from './admin-ask.service';

/**
 * 在校佣金 of one order (user decision 2026-12-03, docs/agents/finance.md). When the student pays the school directly (often in pesos),
 * the school keeps our commission. The 主顾问 records the amount; the owner, or an employee given 付学校款, confirms it at the day's
 * rate, which opens a 在校佣金 balance under the school's name. That balance is later sent to us (学校佣金到账, on the 余额 page) or
 * pays another student's fees (余额抵扣). The consultant's commission is computed as usual once it is confirmed. 助理顾问 get 403
 * and never see this panel.
 */
@Component({
  selector: 'app-school-held-commissions-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <section class="hc" *ngIf="allowed && (hasDirectPayments || rows.length)">
      <div class="hc-head">
        <h3><mat-icon>savings</mat-icon>在校佣金 <small>学生直付学校时，学校替我们留下的佣金；确认后记在这所学校名下</small></h3>
        <button type="button" class="hc-primary" *ngIf="!formOpen" (click)="openForm()"><mat-icon>add</mat-icon>登记在校佣金</button>
      </div>
      <p class="hc-warn" *ngIf="hasDirectPayments && !hasConfirmed">学生直付学校的单子，在校佣金确认后才算整单提成。</p>
      <ul class="hc-list" *ngIf="rows.length">
        <li *ngFor="let row of rows; trackBy: trackById" [class.done]="row.status === 'Confirmed'" [class.returned]="row.status === 'Returned'">
          <div class="hc-main">
            <div class="hc-title">
              <strong>{{ money(row.amount, row.currencyCode) }}</strong>
              <span class="hc-status">{{ statusLabel(row) }}</span>
            </div>
            <small *ngIf="row.cnyAmount && row.currencyCode !== 'CNY'">折合 {{ money(row.cnyAmount, 'CNY') }}</small>
            <small *ngIf="row.balanceNumber">余额 {{ row.balanceNumber }} · 还剩 {{ money(row.balanceRemaining ?? 0, row.currencyCode) }}</small>
            <small>{{ row.submittedByName }} 登记于 {{ time(row.submittedAt) }}{{ row.note ? ' · ' + row.note : '' }}</small>
            <small *ngIf="row.status === 'Confirmed'">{{ row.reviewedByName }} 确认于 {{ time(row.reviewedAt) }}</small>
            <small class="hc-review" *ngIf="row.reviewNote">{{ row.status === 'Returned' ? '退回原因' : '备注' }}：{{ row.reviewNote }}</small>
            <div class="hc-form" *ngIf="confirming?.id === row.id" (keydown.enter)="$event.preventDefault()">
              <label *ngIf="row.currencyCode !== 'CNY'">折合人民币（{{ rates?.date || '当天' }}汇率）<input type="number" min="0" [(ngModel)]="confirmDraft.cny" /></label>
              <label class="wide">备注（可不填）<input [(ngModel)]="confirmDraft.note" maxlength="500" /></label>
              <div class="hc-buttons">
                <button type="button" (click)="confirming = null">取消</button>
                <button type="button" class="hc-primary" (click)="confirm(row)" [disabled]="busy">确认</button>
              </div>
            </div>
          </div>
          <div class="hc-actions" *ngIf="row.status !== 'Confirmed' && confirming?.id !== row.id">
            <button type="button" class="hc-primary" *ngIf="canConfirm && row.status === 'Pending'" (click)="startConfirm(row)">确认</button>
            <button type="button" *ngIf="canConfirm && row.status === 'Pending'" (click)="sendBack(row)" [disabled]="busy">退回</button>
            <button type="button" (click)="withdraw(row)" [disabled]="busy">撤回</button>
          </div>
        </li>
      </ul>
      <div class="hc-form" *ngIf="formOpen" (keydown.enter)="$event.preventDefault()">
        <label>金额<input type="number" min="0" [(ngModel)]="draft.amount" /></label>
        <label>币种
          <select [(ngModel)]="draft.currencyCode"><option *ngFor="let code of currencies" [value]="code">{{ currencyName(code) }}</option></select>
        </label>
        <label class="wide">说明（可不填）<input [(ngModel)]="draft.note" maxlength="500" placeholder="例如：学校账单上的代理佣金" /></label>
        <div class="hc-buttons">
          <button type="button" (click)="formOpen = false">取消</button>
          <button type="button" class="hc-primary" (click)="submit()" [disabled]="busy">提交确认</button>
        </div>
      </div>
      <p class="hc-error" *ngIf="error" role="alert">{{ error }}</p>
    </section>
  `,
  styles: [`
    .hc { margin-top: 14px; padding: 12px 14px; border: 1px solid #dfe7e3; border-radius: 12px; background: #fbfcfc; }
    .hc-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
    .hc h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0; font-size: 16px; }
    .hc h3 mat-icon { color: #007a59; }
    .hc h3 small { color: #697782; font-size: 12px; font-weight: 600; }
    .hc button { display: inline-flex; align-items: center; gap: 4px; padding: 6px 11px; border: 1px solid #006b4f; border-radius: 8px; background: #fff; color: #006b4f; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .hc button mat-icon { width: 17px; height: 17px; font-size: 17px; }
    .hc button.hc-primary { background: #006b4f; color: #fff; }
    .hc button:disabled { opacity: .5; cursor: default; }
    .hc-warn { margin: 8px 0 0; padding: 6px 10px; border-radius: 8px; background: #fff4e5; color: #8a4b00; font-size: 13px; font-weight: 700; }
    .hc-list { display: grid; gap: 8px; margin: 10px 0 0; padding: 0; list-style: none; }
    .hc-list li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: start; padding: 10px 12px; border: 1px solid #e8ecee; border-left: 4px solid #d69b25; border-radius: 10px; background: #fff; }
    .hc-list li.done { border-left-color: #188260; }
    .hc-list li.returned { border-left-color: #d05245; }
    .hc-main { display: grid; gap: 3px; min-width: 0; }
    .hc-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .hc-status { padding: 2px 8px; border-radius: 999px; background: #fff2cf; color: #8d6200; font-size: 12px; font-weight: 700; }
    li.done .hc-status { background: #e6f5ed; color: #16704f; }
    li.returned .hc-status { background: #fff0ee; color: #a63f34; }
    .hc small { color: #697782; font-size: 12px; overflow-wrap: anywhere; }
    .hc-review { color: #a63f34 !important; font-weight: 700; }
    .hc-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 5px; }
    .hc-form { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; align-items: end; margin-top: 10px; padding: 12px; border: 1px solid #a9ccc1; border-radius: 10px; background: #eef8f4; }
    .hc-form label { display: grid; gap: 4px; color: #4b5b66; font-size: 13px; font-weight: 700; }
    .hc .wide, .hc-buttons { grid-column: 1 / -1; }
    .hc input, .hc select { width: 100%; min-height: 36px; box-sizing: border-box; padding: 6px 9px; border: 1px solid #d8e0e4; border-radius: 8px; font: inherit; background: #fff; }
    .hc-buttons { display: flex; justify-content: flex-end; gap: 8px; }
    .hc-error { margin: 8px 0 0; color: #b42318; }
    @media (max-width: 640px) { .hc-list li { grid-template-columns: 1fr; } .hc-actions { justify-content: flex-start; } }
  `],
})
export class SchoolHeldCommissionsPanelComponent implements OnChanges {
  private readonly money$ = inject(MoneyService);
  private readonly ask = inject(AdminAskService);
  private readonly finance = inject(FinanceService);
  @Input({ required: true }) applicationId!: string;
  /** The order has a confirmed or pending payment the student made straight to the school. */
  @Input() hasDirectPayments = false;
  /** The owner, or an employee given 付学校款. */
  @Input() canConfirm = false;
  @Output() readonly changed = new EventEmitter<void>();

  readonly currencies = ['PHP', 'USD', 'CNY', 'EUR', 'GBP', 'SGD', 'MYR'];
  readonly money = studentMoney;
  readonly currencyName = studentCurrencyName;
  readonly time = moneyTime;
  allowed = false;
  rows: SchoolHeldCommissionDTO[] = [];
  rates: CnyRates | null = null;
  formOpen = false;
  confirming: SchoolHeldCommissionDTO | null = null;
  busy = false;
  error = '';
  draft = { amount: null as number | null, currencyCode: 'PHP', note: '' };
  confirmDraft = { cny: null as number | null, note: '' };
  private loadedFor = '';

  get hasConfirmed(): boolean {
    return this.rows.some((row) => row.status === 'Confirmed');
  }

  ngOnChanges(): void {
    if (this.applicationId !== this.loadedFor) {
      this.loadedFor = this.applicationId;
      this.rows = [];
      this.allowed = false;
      this.formOpen = false;
      this.confirming = null;
      this.error = '';
    }
    this.load();
  }

  load(): void {
    const id = this.applicationId;
    this.money$.heldCommissions(id).subscribe({
      next: (rows) => {
        if (id !== this.applicationId) return;
        this.allowed = true;
        this.rows = rows;
      },
      // 403: 助理顾问, or a 顾问 who is not this order's 主顾问.
      error: () => (this.allowed = false),
    });
  }

  openForm(): void {
    this.draft = { amount: null, currencyCode: 'PHP', note: '' };
    this.formOpen = true;
  }

  submit(): void {
    const amount = Number(this.draft.amount);
    if (!(amount > 0)) {
      this.error = '请填写在校佣金金额。';
      return;
    }
    this.run(this.money$.submitHeldCommission(this.applicationId, {
      amount,
      currencyCode: this.draft.currencyCode,
      note: this.draft.note.trim() || null,
    }), () => (this.formOpen = false));
  }

  startConfirm(row: SchoolHeldCommissionDTO): void {
    this.confirmDraft = { cny: null, note: '' };
    this.confirming = row;
    if (row.currencyCode === 'CNY') return;
    const fill = (rates: CnyRates) => {
      const rate = rates.cnyPer[row.currencyCode];
      if (rate && this.confirming?.id === row.id && this.confirmDraft.cny == null) this.confirmDraft.cny = Math.round(row.amount * rate * 100) / 100;
    };
    if (this.rates) fill(this.rates);
    else this.finance.cnyRates().subscribe({ next: (rates) => { this.rates = rates; fill(rates); } });
  }

  confirm(row: SchoolHeldCommissionDTO): void {
    if (row.currencyCode !== 'CNY' && !(Number(this.confirmDraft.cny) > 0)) {
      this.error = '外币在校佣金请填写折合人民币。';
      return;
    }
    this.run(this.money$.confirmHeldCommission(this.applicationId, row.id, {
      cnyAmount: row.currencyCode === 'CNY' ? null : Number(this.confirmDraft.cny),
      rateDate: row.currencyCode === 'CNY' ? null : this.rates?.date ?? null,
      note: this.confirmDraft.note.trim() || null,
    }), () => {
      this.confirming = null;
      this.changed.emit();
    });
  }

  async sendBack(row: SchoolHeldCommissionDTO): Promise<void> {
    const reason = await this.ask.prompt({ title: '退回这条在校佣金', input: { label: '退回原因（会显示给登记的顾问）' }, okText: '退回' });
    if (!reason) return;
    this.run(this.money$.returnHeldCommission(this.applicationId, row.id, reason));
  }

  async withdraw(row: SchoolHeldCommissionDTO): Promise<void> {
    if (!(await this.ask.confirm({ title: `撤回这条在校佣金（${studentMoney(row.amount, row.currencyCode)}）？`, okText: '撤回', danger: true }))) return;
    this.run(this.money$.deleteHeldCommission(this.applicationId, row.id));
  }

  statusLabel(row: SchoolHeldCommissionDTO): string {
    return row.status === 'Confirmed' ? '已确认' : row.status === 'Returned' ? '已退回' : '等确认';
  }

  trackById(_: number, item: { id: string }): string {
    return item.id;
  }

  private run(request: import('rxjs').Observable<unknown>, after?: () => void): void {
    this.busy = true;
    this.error = '';
    request.subscribe({
      next: () => {
        this.busy = false;
        after?.();
        this.load();
      },
      error: (error) => {
        this.busy = false;
        this.error = typeof error?.error === 'string' ? error.error : '保存失败，请稍后重试。';
      },
    });
  }
}

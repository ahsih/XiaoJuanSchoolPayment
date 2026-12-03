import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReferralAgentDTO, StudentServiceService, serviceErrorText } from '../../../services/student-service.service';

/**
 * 代理 (user decision 2026-12-02): agencies that refer students over time, with a fixed amount or a percentage of the school fees
 * paid. 主顾问, 管理 and the owner add and change them (the server refuses a 助理顾问). Students who refer a friend stay on 学生档案.
 */
@Component({
  selector: 'app-admin-referral-agents',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="ag">
      <h1>代理 <small>长期推荐客户的代理；偶尔推荐朋友的学生在“学生档案”里设推荐费</small></h1>
      <p class="ag-msg" *ngIf="message">{{ message }}</p>
      <form class="ag-form" (ngSubmit)="save()">
        <label>代理名称<input name="name" [(ngModel)]="draft.name" maxlength="100" required /></label>
        <label>电话<input name="phone" [(ngModel)]="draft.phone" maxlength="40" /></label>
        <label>微信<input name="wechat" [(ngModel)]="draft.weChat" maxlength="60" /></label>
        <label>推荐费方式
          <select name="mode" [(ngModel)]="draft.feeMode"><option value="金额">固定金额（人民币）</option><option value="百分比">学校费用的百分比</option></select>
        </label>
        <label *ngIf="draft.feeMode === '金额'">每位学生（人民币）<input name="amount" type="number" min="0" [(ngModel)]="draft.feeAmount" /></label>
        <label *ngIf="draft.feeMode === '百分比'">百分比（%）<input name="percent" type="number" min="0" max="100" step="0.1" [(ngModel)]="draft.feePercent" /></label>
        <label class="ag-wide">备注<input name="note" [(ngModel)]="draft.note" maxlength="500" /></label>
        <label class="ag-check" *ngIf="draft.id"><input name="archived" type="checkbox" [(ngModel)]="draft.archived" />停用</label>
        <div class="ag-actions"><button type="submit">{{ draft.id ? '保存修改' : '添加代理' }}</button><button type="button" *ngIf="draft.id" (click)="reset()">取消</button></div>
      </form>
      <p class="ag-hint">百分比按订单的学生报价（人民币）算，不含到校学杂费；订单里的推荐费仍可以改。</p>
      <table>
        <thead><tr><th>代理</th><th>推荐费</th><th>推荐订单</th><th>未付推荐费</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let agent of agents" [class.ag-off]="agent.archived">
            <td>{{ agent.name }}<small>{{ agent.phone }} {{ agent.weChat }}</small></td>
            <td>{{ agent.feeMode === '百分比' ? agent.feePercent + '%' : '¥' + (agent.feeAmount ?? 0) }}</td>
            <td>{{ agent.orders }}</td>
            <td>¥{{ agent.unpaidFees | number: '1.0-2' }}</td>
            <td><button type="button" (click)="edit(agent)">修改</button></td>
          </tr>
        </tbody>
      </table>
    </section>
  `,
  styles: [`
    .ag { padding: 16px; max-width: 1000px; }
    .ag h1 { margin: 0 0 10px; font-size: 22px; }
    .ag h1 small { color: #667085; font-size: 13px; font-weight: 400; margin-left: 8px; }
    .ag-form { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; align-items: end; }
    .ag-form label { display: grid; gap: 3px; font-size: 12px; color: #475467; }
    .ag-form .ag-wide { grid-column: span 2; }
    .ag-form .ag-check { display: flex; gap: 6px; align-items: center; font-size: 13px; }
    .ag input, .ag select { border: 1px solid #d0d5dd; border-radius: 6px; padding: 6px 8px; font: inherit; font-size: 13px; }
    .ag button { border: 1px solid #d0d5dd; background: #fff; border-radius: 6px; padding: 6px 12px; cursor: pointer; margin-right: 6px; }
    .ag-hint { color: #667085; font-size: 12px; }
    .ag-msg { background: #f2f4f7; border-radius: 6px; padding: 6px 10px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
    th, td { text-align: left; padding: 6px; border-bottom: 1px solid #f2f4f7; }
    td small { display: block; color: #667085; }
    .ag-off { opacity: .5; }
    @media (max-width: 600px) { .ag-form .ag-wide { grid-column: auto; } }
  `],
})
export class AdminReferralAgentsComponent implements OnInit {
  private readonly api = inject(StudentServiceService);
  agents: ReferralAgentDTO[] = [];
  draft: ReferralAgentDTO = blank();
  message = '';

  ngOnInit(): void {
    this.load();
  }

  edit(agent: ReferralAgentDTO): void {
    this.draft = { ...agent };
  }

  reset(): void {
    this.draft = blank();
  }

  save(): void {
    if (!this.draft.name?.trim()) { this.message = '请填写代理名称'; return; }
    this.api.saveAgent(this.draft).subscribe({
      next: () => { this.message = '已保存'; this.reset(); this.load(); },
      error: (error) => (this.message = serviceErrorText(error, '保存失败')),
    });
  }

  private load(): void {
    this.api.agents().subscribe({
      next: (agents) => (this.agents = agents),
      error: (error) => (this.message = serviceErrorText(error, '读取失败')),
    });
  }
}

function blank(): ReferralAgentDTO {
  return { name: '', feeMode: '金额', feeAmount: null, feePercent: null };
}

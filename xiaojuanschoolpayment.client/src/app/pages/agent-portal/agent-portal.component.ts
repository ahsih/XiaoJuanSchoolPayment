import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import {
  AgentGroup, AgentPortalDTO, AgentPortalOrderDTO, AgentPortalService, AgentPortalSettlementDTO, ProofPreview, proofPreview,
} from '../../../services/agent-portal.service';

type Filter = '全部' | '待结算' | AgentGroup;

/**
 * 代理中心 (user decisions 2026-12-04, docs/agents/agents.md): an agency account sees its own students; the agency's 负责人 also sees
 * the 返佣 (profit, 待结算, 已结算) and every settlement with its transfer screenshot. The agency's 员工 never see amounts.
 */
@Component({
  selector: 'app-agent-portal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="ap">
      <header class="ap-top">
        <div>
          <p class="ap-brand">思达启航 · 代理中心</p>
          <h1>{{ data?.agencyName || '代理中心' }}</h1>
          <p class="ap-who" *ngIf="data">{{ data.accountName }} · {{ data.seesMoney ? '负责人' : '员工' }}</p>
        </div>
        <div class="ap-top-actions">
          <button type="button" class="ap-link" (click)="showPassword = !showPassword">修改密码</button>
          <button type="button" class="ap-link" (click)="logout()">退出登录</button>
        </div>
      </header>

      <form class="ap-password" *ngIf="showPassword" (ngSubmit)="changePassword()">
        <label>当前密码<input type="password" name="current" [(ngModel)]="currentPassword" autocomplete="current-password" required /></label>
        <label>新密码<input type="password" name="next" [(ngModel)]="newPassword" autocomplete="new-password" required /></label>
        <button type="submit" [disabled]="changingPassword">{{ changingPassword ? '修改中…' : '保存新密码' }}</button>
        <span class="ap-note" *ngIf="passwordMessage">{{ passwordMessage }}</span>
      </form>

      <p class="ap-error" *ngIf="error">{{ error }}</p>
      <p class="ap-loading" *ngIf="loading && !data">正在读取…</p>

      <ng-container *ngIf="data as d">
        <section class="ap-stats" [class.ap-stats-staff]="!d.seesMoney">
          <button type="button" class="ap-card" (click)="setFilter('全部')">
            <span>学生</span>
            <strong>{{ d.stats.students }}</strong>
            <small>未入学 {{ d.stats.notStarted }} · 在读 {{ d.stats.studying }} · 已结课 {{ d.stats.finished }}<ng-container *ngIf="d.stats.onHold"> · 保留 {{ d.stats.onHold }}</ng-container></small>
          </button>
          <ng-container *ngIf="d.seesMoney">
            <div class="ap-card">
              <span>我的利润</span>
              <strong>{{ yuan(d.stats.profit) }}</strong>
              <small>其中未到结算 {{ yuan(d.stats.notDue) }}</small>
            </div>
            <button type="button" class="ap-card ap-due" [class.ap-zero]="!d.stats.due" (click)="setFilter('待结算')">
              <span>待结算</span>
              <strong>{{ yuan(d.stats.due) }}</strong>
              <small>{{ d.stats.dueCount ? d.stats.dueCount + ' 位学生，点击查看' : '暂时没有' }}</small>
            </button>
            <button type="button" class="ap-card ap-paid" (click)="scrollTo('ap-settlements')">
              <span>已结算</span>
              <strong>{{ yuan(d.stats.settled) }}</strong>
              <small>{{ d.stats.lastSettledOn ? '最近一次 ' + (d.stats.lastSettledOn | date: 'yyyy-MM-dd') : '还没有结算' }}</small>
            </button>
          </ng-container>
          <ng-container *ngIf="!d.seesMoney">
            <button type="button" class="ap-card" (click)="setFilter('未入学')"><span>未入学</span><strong>{{ d.stats.notStarted }}</strong><small>已报名，等待入学</small></button>
            <button type="button" class="ap-card" (click)="setFilter('在读')"><span>在读</span><strong>{{ d.stats.studying }}</strong><small>正在上课</small></button>
            <button type="button" class="ap-card" (click)="setFilter('已结课')"><span>已结课</span><strong>{{ d.stats.finished }}</strong><small>课程已结束</small></button>
          </ng-container>
        </section>
        <p class="ap-rule" *ngIf="d.seesMoney">返佣规则：{{ d.feeRule }}。学生入学当月记账，下个月结算；已结算的学生如果取消，下次结算时扣回。</p>
        <p class="ap-rule" *ngIf="!d.seesMoney">返佣金额只有代理负责人能看到。</p>

        <section class="ap-list">
          <div class="ap-tools">
            <div class="ap-chips" role="tablist">
              <button type="button" *ngFor="let f of filters()" [class.on]="filter === f" (click)="setFilter(f)">{{ f }} {{ count(f) }}</button>
            </div>
            <input class="ap-search" type="search" [(ngModel)]="search" name="search" placeholder="搜索学生或学校" />
          </div>

          <p class="ap-empty" *ngIf="!d.orders.length">还没有学生。你推荐的学生报名后，思达启航顾问会把他关联到你的代理，这里就会显示。</p>
          <p class="ap-empty" *ngIf="d.orders.length && !visible().length">没有符合条件的学生。</p>

          <table class="ap-table" *ngIf="visible().length">
            <thead>
              <tr>
                <th>学生</th><th>学校</th><th>入学日期</th><th>周数</th><th>状态</th>
                <th *ngIf="showQuote()" class="num">学生报价</th>
                <th *ngIf="d.seesMoney" class="num">利润</th>
                <th *ngIf="d.seesMoney">结算</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let o of visible(); trackBy: byId" [class.ap-off]="o.group === '已取消'">
                <td class="ap-name">{{ o.studentName }}</td>
                <td>{{ o.schoolName }}</td>
                <td>{{ day(o.startDate) }}<small *ngIf="o.endDate">至 {{ day(o.endDate) }}</small></td>
                <td>{{ o.weeks ? o.weeks + ' 周' : '—' }}</td>
                <td><span class="ap-status" [attr.data-group]="o.group">{{ o.status }}</span></td>
                <td *ngIf="showQuote()" class="num">{{ o.quoteCny != null ? yuan(o.quoteCny) : '—' }}</td>
                <td *ngIf="d.seesMoney" class="num" [class.ap-muted]="!o.profit">{{ yuan(o.profit) }}</td>
                <td *ngIf="d.seesMoney"><span class="ap-state" [attr.data-state]="o.moneyState">{{ stateText(o) }}</span></td>
              </tr>
            </tbody>
          </table>

          <div class="ap-cards" *ngIf="visible().length">
            <article *ngFor="let o of visible(); trackBy: byId" class="ap-order" [class.ap-off]="o.group === '已取消'">
              <div class="ap-order-head">
                <strong>{{ o.studentName }}</strong>
                <span class="ap-status" [attr.data-group]="o.group">{{ o.status }}</span>
              </div>
              <p>{{ o.schoolName }}</p>
              <p class="ap-dates">{{ day(o.startDate) }}<ng-container *ngIf="o.endDate"> 至 {{ day(o.endDate) }}</ng-container><ng-container *ngIf="o.weeks"> · {{ o.weeks }} 周</ng-container></p>
              <p *ngIf="showQuote() && o.quoteCny != null" class="ap-dates">学生报价 {{ yuan(o.quoteCny) }}</p>
              <div class="ap-order-money" *ngIf="d.seesMoney">
                <span>利润 <strong>{{ yuan(o.profit) }}</strong></span>
                <span class="ap-state" [attr.data-state]="o.moneyState">{{ stateText(o) }}</span>
              </div>
            </article>
          </div>
        </section>

        <section class="ap-settlements" id="ap-settlements" *ngIf="d.seesMoney">
          <h2>结算记录</h2>
          <p class="ap-empty" *ngIf="!d.settlements.length">还没有结算记录。思达启航每月初结算上个月入学学生的返佣，结算后会发邮件通知你。</p>
          <article class="ap-settlement" *ngFor="let s of d.settlements; trackBy: byId">
            <div class="ap-settlement-head">
              <div>
                <strong>{{ s.paidOn | date: 'yyyy-MM-dd' }}</strong>
                <span>{{ s.method }} · {{ s.lines.length }} 位学生</span>
              </div>
              <strong class="num" [class.ap-minus]="s.amount < 0">{{ s.amount < 0 ? '代理退回 ' + yuan(-s.amount) : yuan(s.amount) }}</strong>
            </div>
            <ul>
              <li *ngFor="let line of s.lines"><span>{{ line.studentName }} <small>{{ line.schoolName }}</small></span><span class="num" [class.ap-minus]="line.amount < 0">{{ line.amount < 0 ? '扣回 ' + yuan(-line.amount) : yuan(line.amount) }}</span></li>
            </ul>
            <p class="ap-note" *ngIf="s.note">备注：{{ s.note }}</p>
            <button type="button" class="ap-link" *ngIf="s.hasProof" (click)="openProof(s)" [disabled]="proofBusy === s.id">{{ proofBusy === s.id ? '正在打开…' : '查看转账凭证' }}</button>
          </article>
        </section>
      </ng-container>

      <div class="ap-overlay" *ngIf="preview" (click)="closeProof()">
        <div class="ap-overlay-box" (click)="$event.stopPropagation()">
          <img *ngIf="preview.isImage" [src]="preview.url" alt="转账凭证" />
          <a *ngIf="!preview.isImage" [href]="preview.url" target="_blank" rel="noopener">打开凭证（PDF）</a>
          <button type="button" (click)="closeProof()">关闭</button>
        </div>
      </div>
    </main>
  `,
  styles: [`
    :host { display: block; background: #f6f7f9; min-height: 100vh; }
    .ap { max-width: 1120px; margin: 0 auto; padding: 16px 16px 32px; color: #101828; font-size: 14px; }
    .ap-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
    .ap-brand { margin: 0; color: #027a48; font-size: 12px; font-weight: 600; letter-spacing: .04em; }
    .ap-top h1 { margin: 2px 0 0; font-size: 22px; }
    .ap-who { margin: 2px 0 0; color: #667085; font-size: 13px; }
    .ap-top-actions { display: flex; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
    .ap-link { border: 1px solid #d0d5dd; background: #fff; border-radius: 6px; padding: 6px 10px; font: inherit; font-size: 13px; cursor: pointer; color: #344054; }
    .ap-password { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; background: #fff; border: 1px solid #eaecf0; border-radius: 8px; padding: 10px; margin-bottom: 12px; }
    .ap-password label { display: grid; gap: 3px; font-size: 12px; color: #475467; }
    .ap-password input, .ap-search { border: 1px solid #d0d5dd; border-radius: 6px; padding: 7px 9px; font: inherit; font-size: 14px; }
    .ap-password button { border: 0; background: #027a48; color: #fff; border-radius: 6px; padding: 8px 14px; font: inherit; cursor: pointer; }
    .ap-error { background: #fef3f2; color: #b42318; border-radius: 8px; padding: 10px 12px; }
    .ap-loading, .ap-empty { color: #667085; }
    .ap-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .ap-card { display: grid; gap: 2px; text-align: left; background: #fff; border: 1px solid #eaecf0; border-radius: 10px; padding: 12px 14px; font: inherit; color: inherit; }
    button.ap-card { cursor: pointer; }
    button.ap-card:hover { border-color: #98a2b3; }
    .ap-card span { color: #667085; font-size: 13px; }
    .ap-card strong { font-size: 24px; line-height: 1.2; font-variant-numeric: tabular-nums; }
    .ap-card small { color: #667085; font-size: 12px; }
    .ap-due strong { color: #b54708; }
    .ap-paid strong { color: #027a48; }
    .ap-zero strong { color: #98a2b3; }
    .ap-rule { color: #475467; font-size: 13px; margin: 8px 0 14px; }
    .ap-list, .ap-settlements { background: #fff; border: 1px solid #eaecf0; border-radius: 10px; padding: 12px 14px; }
    .ap-settlements { margin-top: 14px; }
    .ap-settlements h2 { font-size: 16px; margin: 0 0 8px; }
    .ap-tools { display: flex; gap: 8px; justify-content: space-between; align-items: center; flex-wrap: wrap; margin-bottom: 8px; }
    .ap-chips { display: flex; gap: 6px; flex-wrap: wrap; }
    .ap-chips button { border: 1px solid #d0d5dd; background: #fff; border-radius: 999px; padding: 4px 10px; font: inherit; font-size: 13px; cursor: pointer; color: #344054; }
    .ap-chips button.on { background: #101828; border-color: #101828; color: #fff; }
    .ap-search { min-width: 200px; }
    .ap-table { width: 100%; border-collapse: collapse; }
    .ap-table th { text-align: left; font-size: 12px; color: #667085; font-weight: 500; padding: 6px 8px; border-bottom: 1px solid #eaecf0; white-space: nowrap; }
    .ap-table td { padding: 8px; border-bottom: 1px solid #f2f4f7; vertical-align: top; }
    .ap-table tbody tr:hover { background: #f9fafb; }
    .ap-table td small { display: block; color: #667085; font-size: 12px; }
    .ap-name { font-weight: 600; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .ap-muted { color: #98a2b3; }
    .ap-off { opacity: .6; }
    .ap-status { display: inline-block; border-radius: 999px; padding: 1px 8px; font-size: 12px; background: #f2f4f7; color: #344054; white-space: nowrap; }
    .ap-status[data-group='在读'] { background: #ecfdf3; color: #027a48; }
    .ap-status[data-group='未入学'] { background: #eff8ff; color: #175cd3; }
    .ap-status[data-group='保留'] { background: #fffaeb; color: #b54708; }
    .ap-status[data-group='已取消'] { background: #fef3f2; color: #b42318; }
    .ap-state { font-size: 13px; white-space: nowrap; color: #667085; }
    .ap-state[data-state='已结算'] { color: #027a48; }
    .ap-state[data-state='待结算'] { color: #b54708; font-weight: 600; }
    .ap-state[data-state='待扣回'] { color: #b42318; font-weight: 600; }
    .ap-cards { display: none; }
    .ap-order { border-top: 1px solid #f2f4f7; padding: 10px 0; }
    .ap-order p { margin: 2px 0; }
    .ap-order-head { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
    .ap-order-head strong { font-size: 15px; }
    .ap-dates { color: #667085; font-size: 13px; }
    .ap-order-money { display: flex; justify-content: space-between; gap: 8px; margin-top: 4px; font-size: 13px; }
    .ap-settlement { border-top: 1px solid #f2f4f7; padding: 10px 0; }
    .ap-settlement-head { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
    .ap-settlement-head span { color: #667085; font-size: 13px; margin-left: 8px; }
    .ap-settlement-head .num { font-size: 16px; color: #027a48; }
    .ap-settlement ul { list-style: none; margin: 6px 0; padding: 0; }
    .ap-settlement li { display: flex; justify-content: space-between; gap: 8px; padding: 2px 0; font-size: 13px; }
    .ap-settlement li small { color: #667085; }
    .ap-minus { color: #b42318 !important; }
    .ap-note { color: #475467; font-size: 13px; margin: 4px 0; }
    .ap-overlay { position: fixed; inset: 0; background: rgba(16, 24, 40, .6); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 50; }
    .ap-overlay-box { background: #fff; border-radius: 10px; padding: 12px; max-width: 760px; max-height: 90vh; overflow: auto; display: grid; gap: 10px; justify-items: center; }
    .ap-overlay-box img { max-width: 100%; max-height: 75vh; }
    .ap-overlay-box button { border: 1px solid #d0d5dd; background: #fff; border-radius: 6px; padding: 6px 16px; font: inherit; cursor: pointer; }
    @media (max-width: 760px) {
      .ap { padding: 12px 10px 24px; }
      .ap-top h1 { font-size: 19px; }
      .ap-stats { grid-template-columns: 1fr 1fr; gap: 8px; }
      .ap-card { padding: 10px 12px; }
      .ap-card strong { font-size: 20px; }
      .ap-table { display: none; }
      .ap-cards { display: block; }
      .ap-search { min-width: 0; width: 100%; }
      .ap-list, .ap-settlements { padding: 10px 12px; }
    }
  `],
})
export class AgentPortalComponent implements OnInit, OnDestroy {
  private readonly api = inject(AgentPortalService);
  private readonly auth = inject(AuthService);
  data: AgentPortalDTO | null = null;
  loading = false;
  error = '';
  filter: Filter = '全部';
  search = '';
  proofBusy = '';
  preview: ProofPreview | null = null;
  showPassword = false;
  currentPassword = '';
  newPassword = '';
  changingPassword = false;
  passwordMessage = '';

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.closeProof();
  }

  filters(): Filter[] {
    const groups: Filter[] = ['未入学', '在读', '已结课', '保留', '已取消'];
    const shown = groups.filter((group) => this.count(group) > 0);
    return this.data?.seesMoney ? ['全部', '待结算', ...shown] : ['全部', ...shown];
  }

  count(filter: Filter): number {
    return (this.data?.orders ?? []).filter((order) => this.matches(order, filter)).length;
  }

  visible(): AgentPortalOrderDTO[] {
    const text = this.search.trim().toLowerCase();
    return (this.data?.orders ?? []).filter((order) => this.matches(order, this.filter)
      && (!text || order.studentName.toLowerCase().includes(text) || order.schoolName.toLowerCase().includes(text)));
  }

  setFilter(filter: Filter): void {
    this.filter = filter;
    if (typeof document !== 'undefined') document.querySelector('.ap-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  scrollTo(id: string): void {
    if (typeof document !== 'undefined') document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  showQuote(): boolean {
    return !!this.data?.seesMoney && (this.data.orders ?? []).some((order) => order.quoteCny != null);
  }

  stateText(order: AgentPortalOrderDTO): string {
    switch (order.moneyState) {
      case '已结算': return order.lastSettledOn ? `已结算 · ${this.dateOnly(order.lastSettledOn)}` : '已结算';
      case '待结算': return `待结算 ${this.yuan(order.outstanding)}`;
      case '待扣回': return `已取消，下次结算扣回 ${this.yuan(-(order.outstanding ?? 0))}`;
      case '未到结算':
        if (order.group === '保留') return '保留中，入学后结算';
        return order.dueMonth ? `预计 ${order.dueMonth.replace('-', ' 年 ')} 月结算` : '入学日期定了以后结算';
      default: return '—';
    }
  }

  yuan(value?: number | null): string {
    const amount = value ?? 0;
    return `¥${amount.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
  }

  day(value?: string | null): string {
    return value ? value.slice(0, 10) : '待定';
  }

  byId(_: number, item: { id: string }): string {
    return item.id;
  }

  openProof(settlement: AgentPortalSettlementDTO): void {
    this.proofBusy = settlement.id;
    this.api.proof(settlement.id).subscribe({
      next: (blob) => { this.proofBusy = ''; this.closeProof(); this.preview = proofPreview(blob); },
      error: () => { this.proofBusy = ''; this.error = '凭证打开失败，请稍后再试。'; },
    });
  }

  closeProof(): void {
    if (this.preview) URL.revokeObjectURL(this.preview.url);
    this.preview = null;
  }

  changePassword(): void {
    if (!this.currentPassword || !this.newPassword) { this.passwordMessage = '请填写当前密码和新密码'; return; }
    this.changingPassword = true;
    this.auth.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: () => { this.changingPassword = false; this.currentPassword = ''; this.newPassword = ''; this.passwordMessage = '密码已修改'; },
      error: (error) => {
        this.changingPassword = false;
        const body = error?.error;
        this.passwordMessage = typeof body === 'string' ? body : Array.isArray(body) ? body.join('；') : body?.message ?? '修改失败，请检查当前密码';
      },
    });
  }

  logout(): void {
    this.auth.logout();
  }

  private matches(order: AgentPortalOrderDTO, filter: Filter): boolean {
    if (filter === '全部') return true;
    if (filter === '待结算') return order.moneyState === '待结算' || order.moneyState === '待扣回';
    return order.group === filter;
  }

  private dateOnly(value: string): string {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value.slice(0, 10);
    return value.endsWith('Z') ? parsed.toLocaleDateString('sv-SE') : value.slice(0, 10);
  }

  private load(): void {
    this.loading = true;
    this.api.me().subscribe({
      next: (data) => { this.loading = false; this.data = data; this.error = ''; },
      error: (error) => {
        this.loading = false;
        const body = error?.error;
        this.error = typeof body === 'string' && body ? body : error?.status === 401 ? '登录已过期，请重新登录。' : '读取失败，请稍后再试。';
      },
    });
  }
}

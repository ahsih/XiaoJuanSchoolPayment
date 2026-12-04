import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import {
  AGENT_PAY_METHODS, AgentAccountDTO, AgentInvitationDTO, AgentPortalService, AgentSettlementDTO, AgentStatementDTO, AgentStatementOrderDTO,
  ProofPreview, proofPreview,
} from '../../../services/agent-portal.service';
import { ReferralAgentDTO, StudentServiceService, serviceErrorText } from '../../../services/student-service.service';
import { FileDropDirective } from '../../components/file-drop.directive';

/**
 * 代理 (user decisions 2026-12-02 and 2026-12-04, docs/agents/agents.md): agencies that refer students for a fixed amount or a
 * percentage of the quote. The row shows what is 待结算 now; opening it lists the agency's students and lets 管理 and the owner settle
 * the due ones in place with the transfer screenshot, see past settlements, and lets every employee invite the agency's accounts.
 * 主顾问, 管理 and the owner add and change agencies (the server refuses a 助理顾问).
 */
@Component({
  selector: 'app-admin-referral-agents',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterLink, FileDropDirective],
  templateUrl: './admin-referral-agents.component.html',
  styleUrls: ['../admin-finance.css', './admin-referral-agents.component.css'],
})
export class AdminReferralAgentsComponent implements OnInit, OnDestroy {
  private readonly api = inject(StudentServiceService);
  private readonly agentsApi = inject(AgentPortalService);
  private readonly route = inject(ActivatedRoute);
  private readonly roles = inject(AuthService).getRoles().map((role) => role.toLowerCase());
  readonly isOwner = this.roles.includes('admin');
  readonly isManager = this.isOwner || this.roles.includes('manager');
  readonly methods = AGENT_PAY_METHODS;
  readonly maxProofBytes = 15 * 1024 * 1024;
  readonly today = chinaToday();

  agents: ReferralAgentDTO[] = [];
  draft: ReferralAgentDTO | null = null;
  message = '';
  loading = false;

  openId = '';
  statement: AgentStatementDTO | null = null;
  selected = new Set<string>();
  settleDate = this.today;
  settleMethod = AGENT_PAY_METHODS[0];
  settleNote = '';
  settleProof: File | null = null;
  settling = false;
  inviting = false;
  newInvite: AgentInvitationDTO | null = null;
  preview: ProofPreview | null = null;

  ngOnInit(): void {
    const query = this.route.snapshot.queryParamMap;
    this.load(query.get('agent') ?? undefined, query.get('settle') === '1');
  }

  ngOnDestroy(): void {
    this.closeProof();
  }

  // ---- list ----
  totalDue(): number { return this.agents.reduce((sum, agent) => sum + (agent.due ?? 0), 0); }
  totalNotDue(): number { return this.agents.reduce((sum, agent) => sum + (agent.notDue ?? 0), 0); }
  totalSettled(): number { return this.agents.reduce((sum, agent) => sum + (agent.settled ?? 0), 0); }
  dueAgents(): number { return this.agents.filter((agent) => agent.due).length; }

  rule(agent: ReferralAgentDTO): string {
    return agent.feeMode === '百分比' ? `学生报价的 ${agent.feePercent ?? 0}%` : `每位学生 ${this.yuan(agent.feeAmount)}`;
  }

  startNew(): void {
    this.draft = { name: '', feeMode: '金额', feeAmount: null, feePercent: null };
  }

  edit(agent: ReferralAgentDTO): void {
    this.draft = { ...agent };
    this.scrollTo('.ag-form');
  }

  save(): void {
    if (!this.draft?.name?.trim()) { this.message = '请填写代理名称'; return; }
    this.api.saveAgent(this.draft).subscribe({
      next: () => { this.message = '已保存'; this.draft = null; this.load(this.openId || undefined); },
      error: (error) => (this.message = serviceErrorText(error, '保存失败')),
    });
  }

  // ---- one agency ----
  open(agent: ReferralAgentDTO, settle = false): void {
    if (this.openId === agent.id && !settle) { this.close(); return; }
    this.openStatement(agent.id!, settle);
  }

  close(): void {
    this.openId = '';
    this.statement = null;
    this.newInvite = null;
  }

  payable(): AgentStatementOrderDTO[] {
    return (this.statement?.orders ?? []).filter((order) => order.state === '待结算' || order.state === '待扣回');
  }

  selectedTotal(): number {
    return round2(this.payable().filter((order) => this.selected.has(order.applicationId)).reduce((sum, order) => sum + order.outstanding, 0));
  }

  toggle(applicationId: string): void {
    if (this.selected.has(applicationId)) this.selected.delete(applicationId);
    else this.selected.add(applicationId);
  }

  settle(): void {
    const statement = this.statement;
    if (!statement || !this.selected.size) return;
    const total = this.selectedTotal();
    const text = total < 0 ? `确认 ${statement.agent.name} 已退回 ${this.yuan(-total)}？` : `确认已付给 ${statement.agent.name} ${this.yuan(total)}（${this.selected.size} 位学生）？`;
    if (!confirm(text)) return;
    this.settling = true;
    this.agentsApi.settle(statement.agent.id!, {
      applicationIds: [...this.selected], expectedTotal: total, paidOn: this.settleDate, method: this.settleMethod,
      note: this.settleNote.trim() || undefined, proof: this.settleProof,
    }).subscribe({
      next: () => {
        this.settling = false;
        this.message = `已结算 ${statement.agent.name} ${this.yuan(total)}，已发邮件告诉代理负责人。`;
        this.settleNote = '';
        this.settleProof = null;
        this.load(statement.agent.id);
      },
      error: (error) => { this.settling = false; this.message = serviceErrorText(error, '结算失败'); if (error?.status === 409) this.openStatement(statement.agent.id!, true); },
    });
  }

  undo(settlement: AgentSettlementDTO): void {
    if (!this.statement || !confirm(`撤销 ${settlement.paidOn.slice(0, 10)} 这次结算（${this.yuan(settlement.amount)}）？它的流水也会删除，学生回到待结算。`)) return;
    const agentId = this.statement.agent.id!;
    this.agentsApi.undoSettlement(settlement.id).subscribe({
      next: () => { this.message = '已撤销这次结算'; this.load(agentId); },
      error: (error) => (this.message = serviceErrorText(error, '撤销失败')),
    });
  }

  openProof(settlementId: string): void {
    this.agentsApi.settlementProof(settlementId).subscribe({
      next: (blob) => { this.closeProof(); this.preview = proofPreview(blob); },
      error: () => (this.message = '截图打开失败'),
    });
  }

  closeProof(): void {
    if (this.preview) URL.revokeObjectURL(this.preview.url);
    this.preview = null;
  }

  // ---- accounts ----
  invite(agentStaff: boolean): void {
    const statement = this.statement;
    if (!statement) return;
    this.inviting = true;
    this.agentsApi.invite(statement.agent.id!, agentStaff).subscribe({
      next: (invitation) => { this.inviting = false; this.newInvite = invitation; this.refreshStatement(); },
      error: (error) => { this.inviting = false; this.message = serviceErrorText(error, '邀请码生成失败'); },
    });
  }

  inviteText(invitation: AgentInvitationDTO): string {
    const origin = typeof location === 'undefined' ? 'https://sidaqihang.com' : location.origin;
    const what = invitation.isAgentStaff ? '你们代理推荐的学生（学校、入学日期和进度）' : '你们代理推荐的学生、返佣和结算记录';
    return `思达启航代理中心邀请码：${invitation.code}（7 天内有效）。请打开 ${origin}/register?code=${invitation.code} 用邮箱注册，注册后登录就能看到${what}。`;
  }

  copyInvite(invitation: AgentInvitationDTO): void {
    navigator.clipboard?.writeText(this.inviteText(invitation)).then(
      () => (this.message = '邀请消息已复制，可以直接发给代理'),
      () => (this.message = '复制失败，请手动选中复制'),
    );
  }

  revoke(invitation: AgentInvitationDTO): void {
    if (!this.statement) return;
    this.agentsApi.revokeInvitation(this.statement.agent.id!, invitation.id).subscribe({
      next: () => { if (this.newInvite?.id === invitation.id) this.newInvite = null; this.refreshStatement(); },
      error: (error) => (this.message = serviceErrorText(error, '撤销失败')),
    });
  }

  updateAccount(account: AgentAccountDTO, change: { active?: boolean; agentStaff?: boolean }): void {
    if (!this.statement) return;
    if (change.active === false && !confirm(`停用 ${account.name} 的代理中心账号？停用后马上不能登录。`)) return;
    this.agentsApi.updateAccount(this.statement.agent.id!, account.userId, change).subscribe({
      next: () => { this.message = '账号已更新'; this.load(this.statement?.agent.id); },
      error: (error) => (this.message = serviceErrorText(error, '账号更新失败')),
    });
  }

  // ---- display ----
  stateText(order: AgentStatementOrderDTO): string {
    switch (order.state) {
      case '已结算': return order.lastSettledOn ? `已结算 ${dateOnly(order.lastSettledOn)}` : '已结算';
      case '待结算': return `待结算 ${this.yuan(order.outstanding)}`;
      case '待扣回': return `待扣回 ${this.yuan(-order.outstanding)}`;
      case '未到结算': return order.group === '保留' ? '保留中' : order.dueMonth ? `${order.dueMonth} 结算` : '入学日期未定';
      default: return '—';
    }
  }

  yuan(value?: number | null): string {
    return `¥${(value ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
  }

  day(value?: string | null): string {
    return value ? value.slice(0, 10) : '待定';
  }

  byId(_: number, item: { id?: string }): string | undefined { return item.id; }
  byApplication(_: number, item: AgentStatementOrderDTO): string { return item.applicationId; }
  byUser(_: number, item: AgentAccountDTO): string { return item.userId; }

  private load(openAgentId?: string, settle = false): void {
    this.loading = true;
    this.api.agents().subscribe({
      next: (agents) => {
        this.loading = false;
        this.agents = agents;
        if (openAgentId && agents.some((agent) => agent.id === openAgentId)) this.openStatement(openAgentId, settle);
      },
      error: (error) => { this.loading = false; this.message = serviceErrorText(error, '读取失败'); },
    });
  }

  private openStatement(agentId: string, settle: boolean): void {
    if (this.openId !== agentId) this.newInvite = null;
    this.openId = agentId;
    this.agentsApi.statement(agentId).subscribe({
      next: (statement) => {
        this.statement = statement;
        this.selected = new Set(this.payable().map((order) => order.applicationId));
        this.settleDate = this.today;
        this.scrollTo(settle && statement.canSettle && this.payable().length ? '#ag-settle' : '#ag-detail');
      },
      error: (error) => (this.message = serviceErrorText(error, '读取代理详情失败')),
    });
  }

  private refreshStatement(): void {
    if (!this.openId) return;
    this.agentsApi.statement(this.openId).subscribe({ next: (statement) => (this.statement = statement) });
  }

  private scrollTo(selector: string): void {
    if (typeof document === 'undefined') return;
    setTimeout(() => document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Today in China (UTC+8), as yyyy-MM-dd. */
function chinaToday(): string {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

/** A wall-clock date as written; a UTC time (ending in Z) in the reader's own date. */
function dateOnly(value: string): string {
  if (!value.endsWith('Z')) return value.slice(0, 10);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value.slice(0, 10) : parsed.toLocaleDateString('sv-SE');
}

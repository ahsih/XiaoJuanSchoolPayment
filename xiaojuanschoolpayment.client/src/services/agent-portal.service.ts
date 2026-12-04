import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ReferralAgentDTO } from './student-service.service';

/**
 * 代理 accounts and 返佣 settlements (user decisions 2026-12-04, docs/agents/agents.md); mirrors Data/DTO/AgentPortalDTO.cs.
 * Money fields are null for an agency's staff (员工).
 */
export type AgentMoneyState = '已结算' | '待结算' | '未到结算' | '待扣回' | '无返佣';
export type AgentGroup = '未入学' | '在读' | '已结课' | '保留' | '已取消';

export interface AgentPortalDTO {
  agencyName: string;
  accountName: string;
  seesMoney: boolean;
  feeRule?: string | null;
  stats: {
    students: number; notStarted: number; studying: number; finished: number; onHold: number; cancelled: number;
    profit?: number | null; due?: number | null; dueCount?: number | null; notDue?: number | null; settled?: number | null; lastSettledOn?: string | null;
  };
  orders: AgentPortalOrderDTO[];
  settlements: AgentPortalSettlementDTO[];
}

export interface AgentPortalOrderDTO {
  id: string;
  studentName: string;
  schoolName: string;
  startDate?: string | null;
  endDate?: string | null;
  weeks?: number | null;
  status: string;
  group: AgentGroup;
  quoteCny?: number | null;
  profit?: number | null;
  settledAmount?: number | null;
  outstanding?: number | null;
  moneyState?: AgentMoneyState | null;
  dueMonth?: string | null;
  lastSettledOn?: string | null;
}

export interface AgentPortalSettlementDTO {
  id: string;
  paidOn: string;
  method: string;
  amount: number;
  note?: string | null;
  hasProof: boolean;
  lines: { studentName: string; schoolName: string; amount: number }[];
}

export interface AgentStatementDTO {
  agent: ReferralAgentDTO;
  canSettle: boolean;
  seesAllOrders: boolean;
  orders: AgentStatementOrderDTO[];
  settlements: AgentSettlementDTO[];
  accounts: AgentAccountDTO[];
  invitations: AgentInvitationDTO[];
}

export interface AgentStatementOrderDTO {
  applicationId: string;
  orderNumber?: string | null;
  studentName: string;
  schoolName: string;
  consultantName?: string | null;
  startDate?: string | null;
  status: string;
  group: AgentGroup;
  quoteCny?: number | null;
  fee: number;
  settled: number;
  outstanding: number;
  state: AgentMoneyState;
  dueMonth?: string | null;
  lastSettledOn?: string | null;
}

export interface AgentSettlementDTO {
  id: string;
  paidOn: string;
  method: string;
  amount: number;
  note?: string | null;
  hasProof: boolean;
  createdByName?: string | null;
  createdAt: string;
  lines: { applicationId: string; orderNumber?: string | null; studentName: string; amount: number }[];
}

export interface AgentAccountDTO {
  userId: string; name: string; email?: string | null; phone?: string | null; isAgentStaff: boolean; active: boolean;
}

export interface AgentInvitationDTO {
  id: string; codePrefix: string; code?: string | null; isAgentStaff: boolean; createdByName?: string | null; expiresAt: string; canRevoke: boolean;
}

export const AGENT_PAY_METHODS = ['银行转账', '微信', '支付宝', '现金', '其他'];

@Injectable({ providedIn: 'root' })
export class AgentPortalService {
  private readonly http = inject(HttpClient);

  // ---- the agency's own accounts ----
  me(): Observable<AgentPortalDTO> {
    return this.http.get<AgentPortalDTO>('/agent-portal/me', { headers: this.auth() });
  }
  proof(settlementId: string): Observable<Blob> {
    return this.http.get(`/agent-portal/settlements/${settlementId}/proof`, { headers: this.auth(), responseType: 'blob' });
  }

  // ---- employees ----
  statement(agentId: string): Observable<AgentStatementDTO> {
    return this.http.get<AgentStatementDTO>(`/finance/referral-agents/${agentId}/statement`, { headers: this.auth() });
  }
  settle(agentId: string, form: { applicationIds: string[]; expectedTotal: number; paidOn: string; method: string; note?: string; proof?: File | null }): Observable<AgentSettlementDTO> {
    const body = new FormData();
    body.append('applicationIds', form.applicationIds.join(','));
    body.append('expectedTotal', String(form.expectedTotal));
    body.append('paidOn', form.paidOn);
    body.append('method', form.method);
    if (form.note) body.append('note', form.note);
    if (form.proof) body.append('proof', form.proof, form.proof.name);
    return this.http.post<AgentSettlementDTO>(`/finance/referral-agents/${agentId}/settlements`, body, { headers: this.auth() });
  }
  undoSettlement(settlementId: string): Observable<void> {
    return this.http.delete<void>(`/finance/referral-agents/settlements/${settlementId}`, { headers: this.auth() });
  }
  settlementProof(settlementId: string): Observable<Blob> {
    return this.http.get(`/finance/referral-agents/settlements/${settlementId}/proof`, { headers: this.auth(), responseType: 'blob' });
  }
  invite(agentId: string, agentStaff: boolean): Observable<AgentInvitationDTO> {
    return this.http.post<AgentInvitationDTO>(`/finance/referral-agents/${agentId}/invitations`, { agentStaff, expiresInDays: 7 }, { headers: this.auth() });
  }
  revokeInvitation(agentId: string, invitationId: string): Observable<void> {
    return this.http.delete<void>(`/finance/referral-agents/${agentId}/invitations/${invitationId}`, { headers: this.auth() });
  }
  updateAccount(agentId: string, userId: string, change: { active?: boolean; agentStaff?: boolean }): Observable<AgentAccountDTO> {
    return this.http.put<AgentAccountDTO>(`/finance/referral-agents/${agentId}/accounts/${userId}`, change, { headers: this.auth() });
  }

  private auth(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

/**
 * A downloaded proof shown in the page's own overlay: an image inline, a PDF as a link the reader taps. Opening a new tab after
 * the download is blocked as a popup on phones and in WeChat, so the page never does that.
 */
export interface ProofPreview { url: string; isImage: boolean; }

export function proofPreview(blob: Blob): ProofPreview {
  return { url: URL.createObjectURL(blob), isImage: blob.type.startsWith('image/') };
}

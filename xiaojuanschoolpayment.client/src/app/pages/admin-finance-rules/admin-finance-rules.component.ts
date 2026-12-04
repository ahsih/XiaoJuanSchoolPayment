import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { concat, toArray } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { FINANCE_RULE_KINDS, FinanceRuleDTO, FinanceRuleKindInfo } from '../../../interfaces/student-order.dto';
import { EmployeeDirectoryEntryDTO } from '../../../interfaces/staff-permission.dto';
import { FinanceService } from '../../../services/finance.service';
import { StaffPermissionService } from '../../../services/staff-permission.service';
import { AuthService } from '../../../services/auth.service';

type PayTemplate = 'consultant' | 'assistant';
interface PayPlanRow { kind: string; info: FinanceRuleKindInfo; on: boolean; value: number | null; switchOn: boolean; note: string }

/**
 * 规则表 (finance phase 2): every rate and amount with the date it takes effect. A change is a new row with a later date, so earlier
 * months keep their rule; a row can be deleted only while no payroll after its date has been paid.
 */
@Component({
  selector: 'app-admin-finance-rules',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './admin-finance-rules.component.html',
  styleUrls: ['../admin-finance.css', './admin-finance-rules.component.css'],
})
export class AdminFinanceRulesComponent implements OnInit {
  private readonly finance = inject(FinanceService);
  private readonly staff = inject(StaffPermissionService);
  readonly kinds = FINANCE_RULE_KINDS;
  /** Per-person rules are pay, so only the owner sets them (user decision 2026-12-02); 管理 sees only their own. */
  readonly isAdmin = inject(AuthService).getRoles().some((role) => role.toLowerCase() === 'admin');
  readonly formKinds = this.isAdmin ? FINANCE_RULE_KINDS : FINANCE_RULE_KINDS.filter((kind) => kind.scope !== 'employee');
  rules: FinanceRuleDTO[] = [];
  employees: EmployeeDirectoryEntryDTO[] = [];
  loading = true;
  error = '';
  saving = false;
  saveError = '';
  draft = { kind: this.formKinds[0]?.kind ?? 'OfflineRate', employeeUserId: '', key: '', value: null as number | null, on: true, effectiveFrom: '', note: '' };

  get info(): FinanceRuleKindInfo {
    return this.kinds.find((kind) => kind.kind === this.draft.kind)!;
  }

  rulesOf(kind: string): FinanceRuleDTO[] {
    return this.rules.filter((rule) => rule.kind === kind);
  }

  ngOnInit(): void {
    this.staff.getDirectory().subscribe({ next: (employees) => (this.employees = employees.filter((employee) => employee.active)) });
    this.load();
  }

  load(): void {
    this.loading = true;
    this.finance.rules().subscribe({
      next: (rules) => {
        this.rules = rules;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = '规则读取失败，请稍后刷新。';
      },
    });
  }

  display(rule: FinanceRuleDTO, info: FinanceRuleKindInfo): string {
    switch (info.unit) {
      case 'percent': return `${+(rule.value * 100).toFixed(2)}%`;
      case 'yuan': return `¥${rule.value.toLocaleString('zh-CN')}`;
      case 'switch': return rule.value === 1 ? '是' : '否';
      case 'factor': return `× ${rule.value}`;
      default: return '';
    }
  }

  add(): void {
    if (this.saving) return;
    const info = this.info;
    let value = info.unit === 'switch' ? (this.draft.on ? 1 : 0) : info.unit === 'date' ? 0 : Number(this.draft.value);
    if (info.unit !== 'switch' && info.unit !== 'date' && (this.draft.value == null || !Number.isFinite(value))) {
      this.saveError = '请填写数值。';
      return;
    }
    if (info.unit === 'percent') value = value / 100;
    if (!this.draft.effectiveFrom) {
      this.saveError = '请选择生效日期。';
      return;
    }
    this.saving = true;
    this.saveError = '';
    this.finance.addRule({
      kind: info.kind,
      employeeUserId: info.scope === 'employee' ? this.draft.employeeUserId || undefined : undefined,
      key: info.scope === 'key' ? this.draft.key || undefined : undefined,
      value,
      effectiveFrom: this.draft.effectiveFrom,
      note: this.draft.note.trim() || undefined,
    }).subscribe({
      next: () => {
        this.saving = false;
        this.draft = { ...this.draft, value: null, note: '' };
        this.load();
      },
      error: (error) => {
        this.saving = false;
        this.saveError = typeof error?.error === 'string' ? error.error : '保存失败，请稍后重试。';
      },
    });
  }

  // ---------- 工资方案模板 (user decision 2026-12-04) ----------
  // A new employee's pay in one go: pick the employee and 顾问 or 助理, optionally copy another employee's current figures, change
  // what differs, and every ticked row is saved as its own rule from the chosen date (later changes are still new rows).

  readonly templates: { key: PayTemplate; label: string; kinds: { kind: string; on: boolean }[] }[] = [
    { key: 'consultant', label: '顾问（主顾问）', kinds: [
      { kind: 'OfflineRate', on: true }, { kind: 'Staged', on: false }, { kind: 'OnlinePartnerRate', on: true },
      { kind: 'BaseSalary', on: true }, { kind: 'AssistantOnlineFactor', on: false }, { kind: 'MonthlyDeduction', on: false },
    ] },
    { key: 'assistant', label: '助理顾问', kinds: [
      { kind: 'AssistantPer4Weeks', on: true }, { kind: 'AssistantOnlineRate', on: true }, { kind: 'AssistantFixedCourseRate', on: false },
      { kind: 'BaseSalary', on: true }, { kind: 'MonthlyDeduction', on: false },
    ] },
  ];
  plan = { employeeUserId: '', template: 'consultant' as PayTemplate, referenceUserId: '', effectiveFrom: this.monthStart(), rows: [] as PayPlanRow[] };
  planSaving = false;
  planMessage = '';

  /** Active employees with no pay rule of their own yet (the owner is left out). */
  get withoutRules(): EmployeeDirectoryEntryDTO[] {
    const ruled = new Set(this.rules.filter((rule) => rule.employeeUserId).map((rule) => rule.employeeUserId));
    return this.employees.filter((employee) => employee.employeeType !== 'Admin' && !ruled.has(employee.userId));
  }

  private monthStart(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  }

  pickPlanEmployee(userId: string): void {
    this.plan.employeeUserId = userId;
    this.buildPlan();
    setTimeout(() => document.getElementById('pay-template')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  /** The template's rows, with the reference employee's latest figures when one is picked. */
  buildPlan(): void {
    const template = this.templates.find((item) => item.key === this.plan.template)!;
    this.planMessage = '';
    this.plan.rows = template.kinds.map(({ kind, on }) => {
      const info = this.kinds.find((item) => item.kind === kind)!;
      // A deduction (social insurance) is personal: never copied from the reference employee.
      const copied = !!this.plan.referenceUserId && kind !== 'MonthlyDeduction';
      const latest = copied
        ? this.rules.filter((rule) => rule.kind === kind && rule.employeeUserId === this.plan.referenceUserId)
          .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0]
        : undefined;
      const value = latest == null ? null : info.unit === 'percent' ? +(latest.value * 100).toFixed(4) : latest.value;
      // With a reference, a rule that person does not have starts unticked.
      const ticked = copied ? !!latest && (info.unit !== 'switch' || latest.value === 1) : on;
      return { kind, info, on: ticked, value: info.unit === 'switch' ? null : value, switchOn: latest ? latest.value === 1 : true, note: '' };
    });
  }

  savePlan(): void {
    if (this.planSaving) return;
    const rows = this.plan.rows.filter((row) => row.on);
    if (!this.plan.employeeUserId) { this.planMessage = '请先选员工。'; return; }
    if (!this.plan.effectiveFrom) { this.planMessage = '请选生效日期（一般是入职当月 1 日）。'; return; }
    if (!rows.length) { this.planMessage = '至少勾选一条。'; return; }
    const empty = rows.filter((row) => row.info.unit !== 'switch' && (row.value == null || `${row.value}` === '' || !Number.isFinite(Number(row.value))));
    if (empty.length) { this.planMessage = `还没填：${empty.map((row) => row.info.label).join('、')}`; return; }
    const name = this.employees.find((employee) => employee.userId === this.plan.employeeUserId)?.name ?? '这位员工';
    if (!window.confirm(`给 ${name} 保存 ${rows.length} 条工资规则，${this.plan.effectiveFrom} 起生效？`)) return;
    this.planSaving = true;
    this.planMessage = '';
    concat(...rows.map((row) => this.finance.addRule({
      kind: row.kind,
      employeeUserId: this.plan.employeeUserId,
      value: row.info.unit === 'switch' ? (row.switchOn ? 1 : 0) : row.info.unit === 'percent' ? Number(row.value) / 100 : Number(row.value),
      effectiveFrom: this.plan.effectiveFrom,
      note: row.note.trim() || `工资方案模板：${this.templates.find((item) => item.key === this.plan.template)!.label}`,
    }))).pipe(toArray()).subscribe({
      next: () => {
        this.planSaving = false;
        this.planMessage = `已保存 ${rows.length} 条，${name} 的工资从 ${this.plan.effectiveFrom} 起按这些规则算。`;
        this.plan = { ...this.plan, employeeUserId: '', rows: [] };
        this.load();
      },
      error: (error) => {
        this.planSaving = false;
        this.planMessage = (typeof error?.error === 'string' ? error.error : '保存失败') + '（已保存的几条在下面的表里，可以删掉重来）';
        this.load();
      },
    });
  }

  remove(rule: FinanceRuleDTO): void {
    if (!window.confirm('删除这条规则？删除会记录在修改记录里。')) return;
    this.finance.deleteRule(rule.id).subscribe({
      next: () => this.load(),
      error: (error) => window.alert(typeof error?.error === 'string' ? error.error : '删除失败。'),
    });
  }
}

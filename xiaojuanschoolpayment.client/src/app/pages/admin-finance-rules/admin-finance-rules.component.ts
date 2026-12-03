import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { FINANCE_RULE_KINDS, FinanceRuleDTO, FinanceRuleKindInfo } from '../../../interfaces/student-order.dto';
import { EmployeeDirectoryEntryDTO } from '../../../interfaces/staff-permission.dto';
import { FinanceService } from '../../../services/finance.service';
import { StaffPermissionService } from '../../../services/staff-permission.service';
import { AuthService } from '../../../services/auth.service';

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

  remove(rule: FinanceRuleDTO): void {
    if (!window.confirm('删除这条规则？删除会记录在修改记录里。')) return;
    this.finance.deleteRule(rule.id).subscribe({
      next: () => this.load(),
      error: (error) => window.alert(typeof error?.error === 'string' ? error.error : '删除失败。'),
    });
  }
}

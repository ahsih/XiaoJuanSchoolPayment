import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ReceivingAccountDTO, ReceivingAccountService } from '../../../services/receiving-account.service';

interface AccountRow extends ReceivingAccountDTO {
  editName: string;
  editNote: string;
  saving: boolean;
}

/**
 * Standard receiving accounts (user decision 2026-11-30, finance requirement): 管理 keeps one name per company account, and every
 * payment picks from this list, so the same account is never written three different ways.
 */
@Component({
  selector: 'app-admin-receiving-accounts',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './admin-receiving-accounts.component.html',
  styleUrl: './admin-receiving-accounts.component.css',
})
export class AdminReceivingAccountsComponent implements OnInit {
  private readonly accounts = inject(ReceivingAccountService);
  rows: AccountRow[] = [];
  newName = '';
  newNote = '';
  isLoading = true;
  adding = false;
  message = '';
  messageKind: 'success' | 'error' | '' = '';

  ngOnInit(): void {
    this.load();
  }

  get activeCount(): number {
    return this.rows.filter(row => row.active).length;
  }

  load(): void {
    this.isLoading = true;
    this.accounts.list().subscribe({
      next: list => {
        this.rows = list.map(item => this.toRow(item));
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.show('error', '收款账户读取失败，请稍后刷新。');
      },
    });
  }

  add(): void {
    const name = this.newName.trim();
    if (!name || this.adding) return;
    this.adding = true;
    this.accounts.create({ name, note: this.newNote.trim() || undefined }).subscribe({
      next: created => {
        this.rows.push(this.toRow(created));
        this.newName = '';
        this.newNote = '';
        this.adding = false;
        this.show('success', `已添加“${created.name}”。`);
      },
      error: error => {
        this.adding = false;
        this.show('error', this.errorText(error, '添加失败，请稍后再试。'));
      },
    });
  }

  isDirty(row: AccountRow): boolean {
    return row.editName.trim() !== row.name || row.editNote.trim() !== (row.note ?? '');
  }

  save(row: AccountRow, changes: Partial<ReceivingAccountDTO> = {}): void {
    if (row.saving) return;
    const name = (changes.name ?? row.editName).trim();
    if (!name) {
      this.show('error', '账户名称不能为空。');
      return;
    }
    if (name !== row.name && !window.confirm(`把“${row.name}”改名为“${name}”？已登记在这个账户下的收款也会一起改成新名称。`)) return;
    row.saving = true;
    this.accounts.update({
      id: row.id,
      name,
      note: row.editNote.trim() || undefined,
      active: changes.active ?? row.active,
      sortOrder: changes.sortOrder ?? row.sortOrder,
    }).subscribe({
      next: updated => {
        Object.assign(row, this.toRow(updated));
        this.rows.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      },
      error: error => {
        row.saving = false;
        this.show('error', this.errorText(error, '保存失败，请稍后再试。'));
      },
    });
  }

  toggleActive(row: AccountRow): void {
    const message = row.active
      ? `停用“${row.name}”？停用后新的收款不能再选它，已登记的收款不受影响。`
      : `重新启用“${row.name}”？`;
    if (window.confirm(message)) this.save(row, { active: !row.active });
  }

  move(row: AccountRow, step: -1 | 1): void {
    const index = this.rows.indexOf(row);
    const other = this.rows[index + step];
    if (!other) return;
    const order = row.sortOrder === other.sortOrder ? row.sortOrder + step : other.sortOrder;
    this.save(other, { sortOrder: row.sortOrder });
    this.save(row, { sortOrder: order });
  }

  private toRow(item: ReceivingAccountDTO): AccountRow {
    return { ...item, editName: item.name, editNote: item.note ?? '', saving: false };
  }

  private show(kind: 'success' | 'error', text: string): void {
    this.messageKind = kind;
    this.message = text;
  }

  private errorText(error: unknown, fallback: string): string {
    const body = (error as { error?: unknown })?.error;
    return typeof body === 'string' && body ? body : fallback;
  }
}

import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AnomalyDTO } from '../../../interfaces/student-order.dto';
import { FinanceService } from '../../../services/finance.service';
import { AuthService } from '../../../services/auth.service';
import { downloadCsv } from '../admin-export';

/**
 * 异常待办 (finance phase 3): order problems counted by type; each item opens its order and disappears once fixed. Orders from the
 * spreadsheet import list only problems that can cost the company money; orders created by hand list every gap (user decision
 * 2026-12-04). 管理 sees every type; a 顾问 sees the gaps on their own orders (student record, quote, account, online expiry or
 * account opening) and their money problems. 待顾问确认 (owner request 2026-12-04) lists what 老板 or 管理 asked an order's 顾问 to
 * confirm; the 顾问 opens the order to fix it, then confirms here with one line, which 老板 and 管理 are told.
 */
@Component({
  selector: 'app-admin-anomalies',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterLink],
  templateUrl: './admin-anomalies.component.html',
  styleUrls: ['../admin-finance.css', './admin-anomalies.component.css'],
})
export class AdminAnomaliesComponent implements OnInit {
  private readonly finance = inject(FinanceService);
  private readonly route = inject(ActivatedRoute);
  /** 老板 and 管理 can take back (撤回) a 待顾问确认 item, e.g. when the student has finished (2026-12-04). */
  readonly canWithdraw = inject(AuthService).getRoles().some((role) => role === 'Admin' || role === 'Manager');
  items: AnomalyDTO[] = [];
  confirming: AnomalyDTO | null = null;
  note = '';
  saving = false;
  groups: { type: string; items: AnomalyDTO[] }[] = [];
  open: string | null = null;
  loading = true;
  error = '';

  resolve(item: AnomalyDTO): void {
    if (!item.importedIssueId || !window.confirm('这条财务总表遗留问题已经处理好了吗？')) return;
    this.finance.resolveImportedIssue(item.importedIssueId).subscribe({
      next: () => this.drop(item),
      error: () => window.alert('操作失败，请稍后重试。'),
    });
  }

  startConfirm(item: AnomalyDTO): void {
    this.confirming = item;
    this.note = '';
  }

  confirmCheck(item: AnomalyDTO): void {
    const note = this.note.trim();
    if (!item.orderCheckId || !note || this.saving) return;
    this.saving = true;
    this.finance.confirmOrderCheck(item.orderCheckId, note).subscribe({
      next: () => {
        this.saving = false;
        this.confirming = null;
        this.drop(item);
      },
      error: () => {
        this.saving = false;
        window.alert('确认失败，请稍后重试。');
      },
    });
  }

  withdraw(item: AnomalyDTO): void {
    if (!item.orderCheckId || this.saving) return;
    const note = window.prompt('撤回这条待顾问确认（顾问那边的提醒会消失）。写一句原因：', '学生已结课，不用顾问补');
    if (note === null) return;
    this.saving = true;
    this.finance.withdrawOrderCheck(item.orderCheckId, note.trim()).subscribe({
      next: () => {
        this.saving = false;
        this.drop(item);
      },
      error: () => {
        this.saving = false;
        window.alert('撤回失败，请稍后重试。');
      },
    });
  }

  private drop(item: AnomalyDTO): void {
    this.items = this.items.filter((x) => x !== item);
    this.groups = this.groups.map((g) => ({ ...g, items: g.items.filter((x) => x !== item) })).filter((g) => g.items.length);
    if (!this.groups.some((g) => g.type === this.open)) this.open = this.groups[0]?.type ?? null;
  }

  ngOnInit(): void {
    this.finance.anomalies().subscribe({
      next: (items) => {
        this.items = items;
        const types = [...new Set(items.map((item) => item.type))];
        this.groups = types.map((type) => ({ type, items: items.filter((item) => item.type === type) }));
        const wanted = this.route.snapshot.queryParamMap.get('type');
        this.open = this.groups.find((g) => g.type === wanted)?.type ?? this.groups[0]?.type ?? null;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = '异常待办读取失败，请稍后刷新。';
      },
    });
  }

  export(): void {
    downloadCsv('异常待办', ['类型', '订单', '学生', '线上/线下', '说明'],
      this.items.map((item) => [item.type, item.orderNumber, item.studentName, item.online ? '线上' : '线下', item.message]));
  }

  /** Opens the order where the problem is fixed (user request 2026-12-03): the editor for missing records, the money part for money. */
  openPart(type: string): string | null {
    if (['缺学生档案', '缺学生报价', '推荐费未付', '提成算不出', '待顾问确认'].includes(type)) return 'edit';
    if (['收款缺账户', '外币收款缺人民币', '疑似重复收款', '多收待退', '待确认收款', '学校付款暂估', '学校账单不符', '已收尾款未付学校', '直付学校缺中介金额'].includes(type)) return 'money';
    return null;
  }
}

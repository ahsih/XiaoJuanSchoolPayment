import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AnomalyDTO } from '../../../interfaces/student-order.dto';
import { FinanceService } from '../../../services/finance.service';
import { downloadCsv } from '../admin-export';

/**
 * 异常待办 (finance phase 3): order problems counted by type; each item opens its order and disappears once fixed. Orders from the
 * spreadsheet import list only problems that can cost the company money; orders created by hand list every gap (user decision
 * 2026-12-04). 管理 sees every type; a 顾问 sees the gaps on their own orders (student record, quote, account, online expiry or
 * account opening) and their money problems.
 */
@Component({
  selector: 'app-admin-anomalies',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterLink],
  templateUrl: './admin-anomalies.component.html',
  styleUrls: ['../admin-finance.css', './admin-anomalies.component.css'],
})
export class AdminAnomaliesComponent implements OnInit {
  private readonly finance = inject(FinanceService);
  items: AnomalyDTO[] = [];
  groups: { type: string; items: AnomalyDTO[] }[] = [];
  open: string | null = null;
  loading = true;
  error = '';

  resolve(item: AnomalyDTO): void {
    if (!item.importedIssueId || !window.confirm('这条财务总表遗留问题已经处理好了吗？')) return;
    this.finance.resolveImportedIssue(item.importedIssueId).subscribe({
      next: () => {
        this.items = this.items.filter((x) => x !== item);
        this.groups = this.groups.map((g) => ({ ...g, items: g.items.filter((x) => x !== item) })).filter((g) => g.items.length);
      },
      error: () => window.alert('操作失败，请稍后重试。'),
    });
  }

  ngOnInit(): void {
    this.finance.anomalies().subscribe({
      next: (items) => {
        this.items = items;
        const types = [...new Set(items.map((item) => item.type))];
        this.groups = types.map((type) => ({ type, items: items.filter((item) => item.type === type) }));
        this.open = this.groups[0]?.type ?? null;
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
    if (['缺学生档案', '缺学生报价', '推荐费未付', '提成算不出'].includes(type)) return 'edit';
    if (['收款缺账户', '外币收款缺人民币', '疑似重复收款', '多收待退', '待确认收款', '学校付款暂估', '学校账单不符', '已收尾款未付学校', '直付学校缺中介金额'].includes(type)) return 'money';
    return null;
  }
}

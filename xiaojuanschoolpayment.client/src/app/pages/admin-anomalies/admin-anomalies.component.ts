import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AnomalyDTO } from '../../../interfaces/student-order.dto';
import { FinanceService } from '../../../services/finance.service';
import { downloadCsv } from '../admin-export';

/**
 * 异常待办 (finance phase 3): order problems counted by type; each item opens its order and disappears once fixed. 管理 sees every
 * type; a 顾问 sees the gaps on their own orders (missing student record, quote, account, online expiry or account opening).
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
}

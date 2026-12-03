import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { FinanceOverviewDTO } from '../../../interfaces/student-order.dto';
import { FinanceService } from '../../../services/finance.service';
import { currentMonth } from '../admin-ledger/admin-ledger.component';
import { downloadCsv } from '../admin-export';

/**
 * 财务总览 (finance phase 3, 管理): two views of a month kept apart, as the requirement asks. Operating profit counts each offline
 * order in its start month and each online order in its full-payment month; cash flow counts money on the day it moved.
 */
@Component({
  selector: 'app-admin-finance-overview',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, RouterLink],
  templateUrl: './admin-finance-overview.component.html',
  styleUrls: ['../admin-finance.css', './admin-finance-overview.component.css'],
})
export class AdminFinanceOverviewComponent implements OnInit {
  private readonly finance = inject(FinanceService);
  month = currentMonth();
  data: FinanceOverviewDTO | null = null;
  loading = true;
  error = '';
  readonly money = (amount: number) => `${amount < 0 ? '−' : ''}¥${Math.abs(amount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (!/^\d{4}-\d{2}$/.test(this.month)) return;
    this.loading = true;
    this.error = '';
    this.finance.overview(this.month).subscribe({
      next: (data) => {
        this.data = data;
        this.loading = false;
      },
      error: () => {
        this.data = null;
        this.loading = false;
        this.error = '财务总览读取失败，请稍后刷新。';
      },
    });
  }

  export(): void {
    if (!this.data) return;
    const d = this.data;
    downloadCsv(`财务总览-${d.month}`, ['订单', '学生', '类型', '学生实收', '学校/合作方成本', '提成', '推荐费', '利润', '状态', '备注'], [
      ...d.orders.map((o) => [o.orderNumber, o.studentName, o.online ? '线上' : '线下', o.received, o.cost, o.commission, o.referral, o.profit, o.realized ? '已实现' : '未实现', o.note]),
      [],
      ['订单利润合计', '', '', '', '', '', '', d.orderProfit],
      ['底薪', '', '', '', '', '', '', -d.baseSalaries],
      ['计入利润的公司支出', '', '', '', '', '', '', -d.expenses],
      ['经营利润', '', '', '', '', '', '', d.operatingProfit],
      [],
      ['现金流入', '', '', '', '', '', '', d.cashIn],
      ['现金流出', '', '', '', '', '', '', -d.cashOut],
      ...d.cashByType.map((c) => [c.label, '', '', '', '', '', '', c.amount]),
    ]);
  }
}

import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { PerformanceBoardDTO, PerformanceRowDTO } from '../../../interfaces/student-order.dto';
import { FinanceService } from '../../../services/finance.service';
import { currentMonth } from '../admin-ledger/admin-ledger.component';

/** 本月业绩榜 (finance phase 1): deals by deposit month, for 主顾问 and 助理顾问 separately. */
@Component({
  selector: 'app-admin-performance',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './admin-performance.component.html',
  styleUrl: '../admin-finance.css',
})
export class AdminPerformanceComponent implements OnInit {
  private readonly finance = inject(FinanceService);
  month = currentMonth();
  board: PerformanceBoardDTO | null = null;
  groups: { title: string; icon: string; rows: PerformanceRowDTO[]; dealsLabel: string }[] = [];
  loading = true;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (!/^\d{4}-\d{2}$/.test(this.month)) return;
    this.loading = true;
    this.error = '';
    this.finance.performance(this.month).subscribe({
      next: (board) => {
        this.board = board;
        this.groups = [
          { title: '主顾问 · 本月成交', icon: 'emoji_events', rows: board.consultants, dealsLabel: '成交单数' },
          { title: '助理顾问 · 本月成交', icon: 'support_agent', rows: board.assistants, dealsLabel: '成交单数' },
          { title: '主顾问 · 本月入学', icon: 'flight_land', rows: board.entryConsultants, dealsLabel: '订单数' },
          { title: '助理顾问 · 本月入学', icon: 'flight_land', rows: board.entryAssistants, dealsLabel: '订单数' },
        ];
        this.loading = false;
      },
      error: () => {
        this.board = null;
        this.groups = [];
        this.loading = false;
        this.error = '业绩榜读取失败，请稍后刷新。';
      },
    });
  }
}

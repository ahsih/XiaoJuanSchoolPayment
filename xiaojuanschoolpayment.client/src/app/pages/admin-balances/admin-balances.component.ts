import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Observable } from 'rxjs';
import { studentCurrencyName, studentMoney } from '../../../interfaces/student-application.dto';
import { BALANCE_KINDS, CompanyExpenseDTO, EXPENSE_CATEGORIES, FinanceBalanceDTO } from '../../../interfaces/student-order.dto';
import { FinanceService } from '../../../services/finance.service';
import { ReceivingAccountService } from '../../../services/receiving-account.service';
import { currentMonth } from '../admin-ledger/admin-ledger.component';
import { downloadCsv } from '../admin-export';

/**
 * 余额与支出 (finance phase 3, 管理): balances (BAL: school credit, commission held by schools, personal advances, employee loans)
 * with their uses, and company expenses. Paying a school from a balance happens in the order's 付学校款 panel.
 */
@Component({
  selector: 'app-admin-balances',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './admin-balances.component.html',
  styleUrls: ['../admin-finance.css', './admin-balances.component.css'],
})
export class AdminBalancesComponent implements OnInit {
  private readonly finance = inject(FinanceService);
  readonly kinds = BALANCE_KINDS;
  readonly categories = EXPENSE_CATEGORIES;
  readonly currencies = ['CNY', 'USD', 'PHP', 'EUR', 'GBP', 'SGD', 'MYR'];
  readonly money = studentMoney;
  readonly currencyName = studentCurrencyName;
  balances: FinanceBalanceDTO[] = [];
  expenses: CompanyExpenseDTO[] = [];
  accounts: string[] = [];
  month = currentMonth();
  showClosed = false;
  busy = false;
  error = '';
  balanceDraft = this.emptyBalance();
  expenseDraft = this.emptyExpense();

  constructor() {
    inject(ReceivingAccountService).list().subscribe({ next: (accounts) => (this.accounts = accounts.filter((a) => a.active).map((a) => a.name)) });
  }

  get visibleBalances(): FinanceBalanceDTO[] {
    return this.balances.filter((balance) => this.showClosed || !balance.closed);
  }

  ngOnInit(): void {
    this.loadBalances();
    this.loadExpenses();
  }

  loadBalances(): void {
    this.finance.balances().subscribe({ next: (balances) => (this.balances = balances), error: () => (this.error = '余额读取失败。') });
  }

  loadExpenses(): void {
    if (!/^\d{4}-\d{2}$/.test(this.month)) return;
    this.finance.expenses(this.month).subscribe({ next: (expenses) => (this.expenses = expenses), error: () => (this.error = '支出读取失败。') });
  }

  addBalance(): void {
    const d = this.balanceDraft;
    this.run(this.finance.addBalance({ ...d, originalAmount: Number(d.originalAmount) }), () => {
      this.balanceDraft = this.emptyBalance();
      this.loadBalances();
    });
  }

  use(balance: FinanceBalanceDTO): void {
    const amount = Number(window.prompt(`从 ${balance.number} 使用多少${this.currencyName(balance.currencyCode)}？（剩余 ${balance.remaining}）`));
    if (!(amount > 0)) return;
    const note = window.prompt('用途（例如：借款扣回、佣金已结算）：')?.trim();
    if (!note) return;
    this.run(this.finance.useBalance(balance.id, { amount, note }), () => this.loadBalances());
  }

  toggleClosed(balance: FinanceBalanceDTO): void {
    if (!window.confirm(balance.closed ? `重新打开 ${balance.number}？` : `关闭 ${balance.number}？关闭后不能再抵扣。`)) return;
    this.run(this.finance.closeBalance(balance.id, !balance.closed), () => this.loadBalances());
  }

  addExpense(): void {
    const d = this.expenseDraft;
    this.run(this.finance.addExpense({ ...d, amount: Number(d.amount), cnyAmount: d.cnyAmount == null ? undefined : Number(d.cnyAmount) }), () => {
      this.expenseDraft = this.emptyExpense();
      this.loadExpenses();
    });
  }

  payExpense(expense: CompanyExpenseDTO): void {
    const today = new Date().toISOString().slice(0, 10);
    const date = window.prompt('实际支付日期（yyyy-mm-dd）：', today)?.trim();
    if (!date) return;
    this.run(this.finance.payExpense(expense.id, date, expense.account), () => this.loadExpenses());
  }

  deleteExpense(expense: CompanyExpenseDTO): void {
    if (!window.confirm('删除这笔待付支出？')) return;
    this.run(this.finance.deleteExpense(expense.id), () => this.loadExpenses());
  }

  exportBalances(): void {
    downloadCsv('余额与待收佣金', ['编号', '类型', '持有方', '关联订单', '币种', '原始金额', '已使用', '剩余', '日期', '状态', '备注'],
      this.balances.map((b) => [b.number, b.kind, b.holder, b.orderNumber, this.currencyName(b.currencyCode), b.originalAmount, b.used, b.remaining, b.date.slice(0, 10), b.closed ? '已关闭' : '使用中', b.note]));
  }

  exportExpenses(): void {
    downloadCsv(`公司支出-${this.month}`, ['日期', '分类', '金额', '币种', '人民币', '账户', '对象', '计入利润', '利润归属月', '状态', '实际支付日', '备注'],
      this.expenses.map((e) => [e.date.slice(0, 10), e.category, e.amount, this.currencyName(e.currencyCode), e.cnyAmount, e.account, e.payee, e.countsInProfit ? '是' : '否', e.profitMonth, e.paid ? '已付' : '待付', e.paidDate?.slice(0, 10), e.note]));
  }

  private run(request: Observable<unknown>, after: () => void): void {
    this.busy = true;
    this.error = '';
    request.subscribe({
      next: () => {
        this.busy = false;
        after();
      },
      error: (error) => {
        this.busy = false;
        this.error = typeof error?.error === 'string' ? error.error : '保存失败，请稍后重试。';
      },
    });
  }

  private today(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  private emptyBalance() {
    return { kind: '学校可抵扣余额', holder: '', currencyCode: 'USD', originalAmount: null as number | null, date: this.today(), note: '' };
  }

  private emptyExpense() {
    return { date: this.today(), category: '软件订阅', amount: null as number | null, currencyCode: 'CNY', cnyAmount: null as number | null, account: '', payee: '', countsInProfit: true, profitMonth: currentMonth(), paid: true, note: '' };
  }
}

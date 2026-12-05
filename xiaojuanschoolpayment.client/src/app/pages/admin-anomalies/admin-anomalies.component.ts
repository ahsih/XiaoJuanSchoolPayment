import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AnomalyDTO, AnomalyFixDTO } from '../../../interfaces/student-order.dto';
import { FinanceService } from '../../../services/finance.service';
import { AuthService } from '../../../services/auth.service';
import { downloadCsv } from '../admin-export';
import { saveAnomalyFix } from '../../components/anomaly-fix-banner.component';

const HISTORY = '历史订单（不用改）';
/** Money first, then what consultants fix, then the student files (owner decision 2026-12-05). */
const ORDER = [
  '待确认收款', '已收尾款未付学校', '学校账单和付款待补', '学生收款待核对', '退款和返利待登记', '取消订单待结清', '推荐费待补', '推荐费未付',
  '提成待核对', '提成算不出', '线上课程与提成待核', '工资、借款和学校余额', '待顾问确认', '待入学·保留资料不全',
];

type Mode = 'done' | 'confirm' | 'history' | 'withdraw';

/**
 * 异常待办 (finance phase 3, reworked 2026-12-05 on the owner's request: "这些异常问题，你要描述清楚，要确认什么问题，点击后，要能直接跳到对应订单，
 * 直接修改和更新这个问题"). The server sorts every item: what touches pay from the payroll start (2026-11) on, the books of those months, or
 * a student not started (待入学 / 保留) is listed to fix, grouped by what has to be done, each with why it matters, what to do and a button
 * that opens the exact place it is fixed (the order editor at that step, the order's 费用付款 part, the online order, the student file
 * or a finance page). Finished students whose problems no longer touch pay or those books are history: kept, searchable, nothing to change.
 * Items the data closes (资料不全, 已收尾款未付学校 …) disappear once fixed; finance-sheet items and 待顾问确认 are closed with one line
 * (处理好了 / 确认), which 老板 and 管理 are told.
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
  private readonly router = inject(Router);
  /** 老板 and 管理 can take back (撤回) a 待顾问确认 item or file any item as history (2026-12-04, 2026-12-05). */
  readonly canManage = inject(AuthService).getRoles().some((role) => role === 'Admin' || role === 'Manager');
  readonly historyGroup = HISTORY;
  items: AnomalyDTO[] = [];
  groups: { type: string; items: AnomalyDTO[] }[] = [];
  history: AnomalyDTO[] = [];
  historySearch = '';
  open: string | null = null;
  loading = true;
  error = '';
  /** The item whose 处理好了 / 确认 / 登记为历史 box is open. */
  editing: AnomalyDTO | null = null;
  mode: Mode = 'done';
  note = '';
  saving = false;

  ngOnInit(): void {
    this.finance.anomalies().subscribe({
      next: (items) => {
        this.items = items;
        this.regroup();
        const wanted = this.route.snapshot.queryParamMap.get('type');
        const done = this.route.snapshot.queryParamMap.get('done');
        const back = done ? items.find((item) => this.key(item) === done && !item.history) : undefined;
        this.open = back ? this.groupOf(back) : this.groups.find((g) => g.type === wanted)?.type ?? (wanted === HISTORY ? HISTORY : this.groups[0]?.type ?? null);
        this.loading = false;
        // Back from the order (改好了，回去写处理结果): that item's box is open, ready for one line.
        if (back) {
          this.start(back, back.orderCheckId ? 'confirm' : 'done');
          setTimeout(() => document.getElementById(`item-${this.key(back)}`)?.scrollIntoView({ block: 'center' }));
        }
      },
      error: () => {
        this.loading = false;
        this.error = '异常待办读取失败，请稍后刷新。';
      },
    });
  }

  get openCount(): number {
    return this.items.filter((item) => !item.history).length;
  }

  get shownHistory(): AnomalyDTO[] {
    const query = this.historySearch.trim().toLocaleLowerCase();
    if (!query) return this.history;
    return this.history.filter((item) =>
      [item.studentName, item.orderNumber, item.consultantName, item.type, item.message, item.detail, item.outcome]
        .some((value) => value?.toLocaleLowerCase().includes(query)));
  }

  groupOf(item: AnomalyDTO): string {
    return item.group || item.type;
  }

  key(item: AnomalyDTO): string {
    if (item.importedIssueId) return `issue:${item.importedIssueId}`;
    if (item.orderCheckId) return `check:${item.orderCheckId}`;
    return `${item.type}:${item.orderId ?? item.message}`;
  }

  /** Closed by hand (finance-sheet items and 待顾问确认); the others go by themselves once the data is right. */
  closesByHand(item: AnomalyDTO): boolean {
    return !!item.importedIssueId || !!item.orderCheckId;
  }

  /** Opens the exact place the problem is fixed, with a bar there that repeats what to do (owner request 2026-12-05). */
  go(item: AnomalyDTO, fix: AnomalyFixDTO): void {
    const target = fix.target;
    if (target.startsWith('/')) {
      this.router.navigateByUrl(target);
      return;
    }
    const [kind, part = '', line = ''] = target.split(':');
    const targetId = kind === 'profile' ? part : item.orderId;
    if (!targetId) return;
    // A history item only opens its order to look: no 要处理 bar there.
    const fixParam = item.history ? null : 1;
    if (fixParam) {
      saveAnomalyFix({
        key: this.key(item), group: this.groupOf(item), targetId, student: item.studentName, orderNumber: item.orderNumber,
        message: item.message, action: item.action, needsConfirm: this.closesByHand(item),
      });
    }
    if (kind === 'profile') {
      this.router.navigate(['/admin/students'], { queryParams: { profileId: part, fix: fixParam } });
    } else if (kind === 'online') {
      this.router.navigate(['/admin/online-orders'], { queryParams: { orderId: targetId, part: part || null, fix: fixParam } });
    } else if (kind === 'edit') {
      this.router.navigate(['/admin/student-applications'], { queryParams: { applicationId: targetId, open: 'edit', item: part || null, fix: fixParam } });
    } else {
      this.router.navigate(['/admin/student-applications'], { queryParams: { applicationId: targetId, open: part || null, item: line || null, fix: fixParam } });
    }
  }

  /** The name opens the order (the main fix when it is on that order). */
  openOrder(item: AnomalyDTO): void {
    const fix = item.history ? undefined : item.fixes?.find((x) => !x.target.startsWith('/') && !x.target.startsWith('profile:'));
    if (fix) this.go(item, fix);
    else if (item.orderId) this.go(item, { label: '', target: item.online ? 'online:' : 'window::' });
  }

  start(item: AnomalyDTO, mode: Mode): void {
    this.editing = item;
    this.mode = mode;
    this.note = mode === 'history' ? '学生已结课，不影响 11 月起的工资和做账' : '';
  }

  cancel(): void {
    this.editing = null;
  }

  submit(item: AnomalyDTO): void {
    const note = this.note.trim();
    if (this.saving || (!note && this.mode !== 'history')) return;
    this.saving = true;
    const done = (outcome: string) => {
      this.saving = false;
      this.editing = null;
      item.history = true;
      item.outcome = `${outcome}：${note}`;
      this.regroup();
      if (!this.groups.some((g) => g.type === this.open) && this.open !== HISTORY) this.open = this.groups[0]?.type ?? null;
    };
    const failed = () => {
      this.saving = false;
      window.alert('保存失败，请稍后重试。');
    };
    if (item.orderCheckId && this.mode === 'confirm') {
      this.finance.confirmOrderCheck(item.orderCheckId, note).subscribe({ next: () => done('顾问已确认'), error: failed });
    } else if (item.orderCheckId) {
      this.finance.withdrawOrderCheck(item.orderCheckId, note, this.mode === 'history')
        .subscribe({ next: () => done(this.mode === 'history' ? '历史订单' : '已撤回'), error: failed });
    } else if (item.importedIssueId) {
      this.finance.resolveImportedIssue(item.importedIssueId, note, this.mode === 'history')
        .subscribe({ next: () => done(this.mode === 'history' ? '历史订单' : '已处理'), error: failed });
    } else {
      this.saving = false;
    }
  }

  placeholder(): string {
    if (this.mode === 'confirm') return '写一句结果，例如：以登记表为准，订单已改';
    if (this.mode === 'withdraw') return '写一句原因，例如：学生已结课，不用顾问补';
    if (this.mode === 'history') return '写一句原因（可不改）';
    return '写一句处理结果，例如：学校账单已上传，付款已登记';
  }

  export(): void {
    downloadCsv('异常待办', ['分组', '原问题', '订单', '学生', '主顾问', '线上/线下', '说明', '影响', '怎么改', '谁处理', '财务总表原话', '结果'],
      this.items.map((item) => [
        item.history ? HISTORY : this.groupOf(item), item.type, item.orderNumber, item.studentName, item.consultantName,
        item.online ? '线上' : '线下', item.message, item.impact, item.action, item.handler, item.detail, item.outcome,
      ]));
  }

  private regroup(): void {
    const open = this.items.filter((item) => !item.history);
    const types = [...new Set(open.map((item) => this.groupOf(item)))];
    const rank = (type: string) => (ORDER.indexOf(type) + 1 || ORDER.length + 1);
    this.groups = types.sort((a, b) => rank(a) - rank(b)).map((type) => ({ type, items: open.filter((item) => this.groupOf(item) === type) }));
    this.history = this.items.filter((item) => item.history);
  }
}

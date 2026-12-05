import { OnlineOrderDTO } from '../../../interfaces/student-order.dto';

/**
 * What a sales person must do next on an online order (2026-12-05), worked out from the order alone so the 学生总览 list, its
 * to-do counters and the order drawer agree. Pure: no Angular, DOM or storage. Dates are 'yyyy-MM-dd' strings in 北京时间.
 */
export type FollowUpKey =
  | 'renew'
  | 'ended'
  | 'stale'
  | 'notify'
  | 'makeup'
  | 'pause-due'
  | 'no-schedule'
  | 'book'
  | 'start'
  | 'unpaid'
  | 'pending'
  | 'account';

export interface FollowUp {
  key: FollowUpKey;
  /** Short chip text, e.g. 还有 5 天结课. */
  label: string;
  /** red: act today; amber: this week; blue: information. */
  tone: 'red' | 'amber' | 'blue';
  /** The drawer block it opens: renew, schedule, payments … */
  part: string;
  /** A 提醒 mark that clears it (OnlineOrdersController.MarkLabels), if any. */
  mark?: string;
}

export const FOLLOW_UP_GROUPS: { key: FollowUpKey; label: string; hint: string }[] = [
  { key: 'renew', label: '问续课', hint: '一周内结课，问学生要不要续' },
  { key: 'ended', label: '结课未续', hint: '课上完或到期了，还没续费' },
  { key: 'stale', label: '到期未结单', hint: '到期超过 30 天还是进行中，核对后改为已结束或续费' },
  { key: 'notify', label: '待通知学生', hint: '老师请假或代课，还没告诉学生' },
  { key: 'makeup', label: '待补课', hint: '老师请假选了补课，还没排' },
  { key: 'pause-due', label: '暂停到期', hint: '到了预计恢复日期，联系学生恢复上课' },
  { key: 'no-schedule', label: '未排课', hint: '固定课程还没排上课时间' },
  { key: 'book', label: '待约课', hint: '自由预约，接下来一周没有约课' },
  { key: 'start', label: '开课回访', hint: '刚开课，问问学生上课感受' },
  { key: 'unpaid', label: '未收齐', hint: '还有尾款没收' },
  { key: 'pending', label: '待确认收款', hint: '登记了收款，等老板确认' },
  { key: 'account', label: '账号未开通', hint: '课程账号还没开' },
];

export const RENEW_DAYS = 7;
/** Days after the end during which 结课未续 is still a sales call; later it is old data to close (130 imported orders, 2026-12-05). */
export const STALE_DAYS = 30;

/** Orders from the 2026-12-02 spreadsheet import: like 异常待办 (user decision 2026-12-04), they are not asked for account opening. */
export function isImported(order: OnlineOrderDTO): boolean {
  return order.createdByName === '财务总表导入';
}

/** Whether any lesson was recorded: a fixed time, a booking or another event. Imported orders have none until a fixed time is added. */
export function hasLessonRecords(order: OnlineOrderDTO): boolean {
  const summary = order.lessonSummary;
  return order.schedules.length > 0 || !!summary && (summary.taken > 0 || summary.upcoming > 0 || !!summary.lastAt);
}

export function dayString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Whole days from today to a 'yyyy-MM-dd…' date (negative when past). */
export function daysUntil(date: string | undefined | null, today: string): number | null {
  if (!date) return null;
  const a = Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10));
  const b = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10));
  return Math.round((b - a) / 86400000);
}

function addDays(day: string, days: number): string {
  const date = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + days));
  return date.toISOString().slice(0, 10);
}

export function isActive(order: OnlineOrderDTO): boolean {
  return order.status === '进行中';
}

export function isPaused(order: OnlineOrderDTO): boolean {
  return order.status === '暂停' || order.status === '保留';
}

/** Every open follow-up of an order, most urgent first. */
export function followUps(order: OnlineOrderDTO, today: string): FollowUp[] {
  const items: FollowUp[] = [];
  const marks = order.reminderMarks ?? {};
  const summary = order.lessonSummary;
  const cancelled = order.status === '已取消';
  const renewed = !!order.nextOrderId || !!marks['renew'] || !!marks['no-renew'];

  if (isActive(order) && summary && summary.total > 0 && !renewed) {
    const finish = daysUntil(summary.finishOn, today);
    const usedUp = summary.left === 0;
    if (finish != null && finish < -STALE_DAYS) {
      items.push({ key: 'stale', label: '到期已久·请结单', tone: 'blue', part: 'course' });
    } else if (usedUp || (finish != null && finish < 0)) {
      items.push({ key: 'ended', label: usedUp ? '课已上完·未续' : '已到期·未续', tone: 'red', part: 'renew', mark: 'renew' });
    } else if (finish != null && finish <= RENEW_DAYS) {
      items.push({ key: 'renew', label: finish === 0 ? '今天结课·问续课' : `还有 ${finish} 天结课`, tone: 'red', part: 'renew', mark: 'renew' });
    }
  }
  if (summary && summary.unnotified > 0) items.push({ key: 'notify', label: `待通知 ${summary.unnotified} 节`, tone: 'red', part: 'schedule' });
  if (summary && summary.openMakeUps > 0) items.push({ key: 'makeup', label: `待补课 ${summary.openMakeUps} 节`, tone: 'amber', part: 'schedule' });
  if (isPaused(order) && order.pausedUntil && order.pausedUntil.slice(0, 10) <= today) {
    items.push({ key: 'pause-due', label: `${order.status}到期`, tone: 'red', part: 'pause' });
  }
  const expired = (daysUntil(summary?.finishOn, today) ?? 0) < 0;
  if (isActive(order) && summary && summary.left > 0 && !expired) {
    // 自由预约 is an 11 Talk course type; an order of another partner with bookings and no fixed time is treated the same way.
    const fixed = order.courseType !== '自由预约' && (order.schedules.length > 0 || (!summary.nextAt && !summary.lastAt));
    const started = !!order.startDate && order.startDate.slice(0, 10) <= addDays(today, 7);
    if (fixed && started && !order.schedules.some((item) => item.state !== 'past')) {
      items.push({ key: 'no-schedule', label: '未排课', tone: 'amber', part: 'schedule' });
    }
    const soon = summary.nextAt && summary.nextAt.slice(0, 10) <= addDays(today, 7);
    if (!fixed && started && summary.unscheduled > 0 && !soon) items.push({ key: 'book', label: '一周内没约课', tone: 'amber', part: 'schedule' });
    const startDay = order.startDate?.slice(0, 10);
    if (!marks['start'] && summary.taken > 0 && startDay && startDay >= addDays(today, -21)) {
      items.push({ key: 'start', label: '开课回访', tone: 'blue', part: 'renew', mark: 'start' });
    }
  }
  if (!cancelled && order.remainingCny > 0) {
    items.push({ key: 'unpaid', label: `未收 ¥${Math.round(order.remainingCny).toLocaleString('zh-CN')}`, tone: marks['pay'] ? 'blue' : 'amber', part: 'payments', mark: 'pay' });
  }
  if (order.payments.some((payment) => payment.reviewStatus === 'PendingReview')) items.push({ key: 'pending', label: '收款待确认', tone: 'blue', part: 'payments' });
  if ((isActive(order) || isPaused(order)) && !order.accountOpened && !isImported(order)) items.push({ key: 'account', label: '账号未开通', tone: 'amber', part: 'course' });
  return items;
}

/** How urgent an order is, for sorting the overview: red follow-ups first, then amber, then the next lesson. */
export function urgency(items: FollowUp[]): number {
  return items.reduce((score, item) => score + (item.tone === 'red' ? 100 : item.tone === 'amber' ? 10 : 1), 0);
}

/** 已上 / 共, as a 0–100 width for the progress bar. */
export function progress(order: OnlineOrderDTO): number {
  const summary = order.lessonSummary;
  if (!summary || summary.total <= 0) return 0;
  return Math.min(100, Math.round((summary.taken / summary.total) * 100));
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

/** 今天 19:00 / 明天 19:00 / 周六 12-07 19:00 for a 北京时间 wall-clock time. */
export function lessonWhen(at: string | undefined | null, today: string): string {
  if (!at) return '';
  const day = at.slice(0, 10);
  const time = at.slice(11, 16);
  const diff = daysUntil(day, today) ?? 0;
  if (diff === 0) return `今天 ${time}`;
  if (diff === 1) return `明天 ${time}`;
  const weekday = WEEKDAYS[new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10))).getUTCDay()];
  return `周${weekday} ${day.slice(5)} ${time}`;
}

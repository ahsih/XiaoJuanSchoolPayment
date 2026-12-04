import type { StudentApplicationDTO } from '../../../interfaces/student-application.dto';
import type { StudentServiceTodoDTO } from '../../../services/student-service.service';
import type { FollowUpTodo } from '../admin-student-applications/order-follow-ups';
import type { BalanceTodo, DepartureTodo } from './admin-todo';

/**
 * 今天要跟进的学生 on 我的待办 (user request 2026-12-03, "让学生的信息看着一目了然"): one row per student with every task as a chip,
 * instead of the same student spread over 尾款提醒, 今天要提醒学员, 14 天内出发 and 学生服务. Pure, so it can be tested.
 */

/** The part of the order's 资料、付款与提醒 window a task opens (see OrderWindowSection). */
export type StudentTodoSection = 'money' | 'follow-ups' | 'service' | 'files' | 'notice';

export interface StudentTodoTask {
  key: string;
  /** Chip word: 尾款, 签证, 手机卡, 出发, 回访, 航班… */
  label: string;
  /** One short line: amount and deadline, what is missing, the follow-up text. */
  text: string;
  overdue: boolean;
  /** Days to the deadline (negative when overdue), null when there is none. */
  days: number | null;
  section: StudentTodoSection;
  /**
   * A one-click button beside the chip (user requests 2026-12-03/04): 确认已到校, the 小红书 one-month check, or 标记已回访 /
   * 标记已祝福 for a 回访 or 生日 (followUpKey).
   */
  action?: 'arrived' | 'review' | 'follow-up' | 'notice';
  /** The 小红书 link to open before the check. */
  link?: string;
  /** The follow-up's key for the follow-up action. */
  followUpKey?: string;
  /** The button's word after 标记: 已回访 or 已祝福. */
  markText?: string;
  /**
   * Where in the order window a click on the chip lands (user request 2026-12-04, "点击这个跟进，就自动弹到订单里面对应这个跟进的内容"):
   * follow-<key> (that 回访 line), travel, review, feedback in 学生服务, or remind-<kind> in 提醒学员. Empty: the part's top.
   */
  focus?: string;
}

/** 学生服务 to-do kinds and the part of the panel they are about. */
const SERVICE_FOCUS: Record<string, string> = {
  手机卡: 'travel', 入境二维码: 'travel', 航班: 'travel', 回程机票: 'travel', 今天出发: 'travel', 到校确认: 'travel',
  小红书: 'review', 学生反馈: 'feedback',
};

export interface StudentTodoRow {
  applicationId: string;
  name: string;
  orderNumber?: string;
  school?: string;
  startDate?: string;
  /** 学习周期 (user request 2026-12-03): weeks and the last day. */
  weeks?: number;
  endDate?: string;
  /** 主顾问 and 助理顾问, for the 顾问 line and the 按顾问筛选 dropdown that 管理 and the owner see. */
  consultantUserId?: string;
  assistantUserId?: string;
  /** The order itself, for the in-row 学生状态 and 签证 selects; missing when the order is not in the list. */
  application?: StudentApplicationDTO;
  tasks: StudentTodoTask[];
  /** Where a click on the student opens: the most urgent task's part. */
  section: StudentTodoSection;
  overdueCount: number;
}

function money(amount: number, currencyCode: string): string {
  const names: Record<string, string> = { USD: '美元', PHP: '比索', CNY: '人民币', GBP: '英镑', EUR: '欧元', SGD: '新加坡元', MYR: '林吉特' };
  return `${amount.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} ${names[currencyCode.toUpperCase()] ?? currencyCode}`;
}

function daysBetween(today: Date, day: string): number {
  const [y, m, d] = day.slice(0, 10).split('-').map(Number);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((new Date(y, m - 1, d).getTime() - start.getTime()) / 86_400_000);
}

export function studentTodoRows(input: {
  today: Date;
  applications: StudentApplicationDTO[];
  balance: BalanceTodo[];
  followUps: FollowUpTodo[];
  departures: DepartureTodo[];
  service: StudentServiceTodoDTO[];
}): StudentTodoRow[] {
  const byId = new Map(input.applications.map((application) => [application.id, application]));
  const rows = new Map<string, StudentTodoRow>();
  const rowFor = (applicationId: string, fallbackName = '', fallbackOrder?: string): StudentTodoRow => {
    let row = rows.get(applicationId);
    if (!row) {
      const application = byId.get(applicationId);
      row = {
        applicationId,
        name: application?.studentName || fallbackName || '未填姓名',
        orderNumber: application?.order?.orderNumber || fallbackOrder,
        school: application?.schoolName,
        startDate: application?.startDate?.slice(0, 10),
        weeks: application?.studyWeeks || undefined,
        endDate: application?.endDate?.slice(0, 10),
        consultantUserId: application?.consultantUserId || undefined,
        assistantUserId: application?.assistantUserId || undefined,
        application,
        tasks: [],
        section: 'follow-ups',
        overdueCount: 0,
      };
      rows.set(applicationId, row);
    }
    return row;
  };

  for (const item of input.balance) {
    const remaining = item.remaining.map((part) => money(part.amount, part.currencyCode)).join(' + ');
    const due = item.overdue ? `已逾期 ${-item.daysLeft} 天` : item.daysLeft === 0 ? '今天截止' : `${item.daysLeft} 天后截止`;
    rowFor(item.application.id).tasks.push({
      key: 'balance', label: '尾款', text: `还欠 ${remaining}，${due}（${item.deadline.slice(5)}）`,
      overdue: item.overdue, days: item.daysLeft, section: 'money',
    });
  }
  // 提醒学生 (user decision 2026-12-04): synced but not told; due the day after the sync, so a forgotten one turns red.
  for (const application of input.applications) {
    const notice = application.studentNotice;
    if (!notice?.pending || !notice.lines.length) continue;
    const days = notice.since ? daysBetween(input.today, notice.since.slice(0, 10)) + 1 : 0;
    const more = notice.lines.length > 1 ? ` 等 ${notice.lines.length} 项` : '';
    rowFor(application.id).tasks.push({
      key: 'notice', label: '提醒学生', text: `已同步，还没告诉学生：${notice.lines[0]}${more}`,
      overdue: days < 0, days, section: 'notice', action: 'notice',
    });
  }
  for (const todo of input.followUps) {
    rowFor(todo.application.id).tasks.push({
      key: `follow-${todo.item.kind}`, label: todo.item.short, text: todo.item.hint,
      overdue: todo.item.status === 'overdue', days: todo.item.status === 'overdue' ? -1 : null, section: 'follow-ups',
      focus: `remind-${todo.item.kind}`,
    });
  }
  for (const item of input.departures) {
    const missing = item.missingDocuments.length ? `缺${item.missingDocuments.join('、')}` : '';
    const parts = [missing, item.unpaid ? '费用未付清' : ''].filter(Boolean).join('；');
    rowFor(item.application.id).tasks.push({
      key: 'departure', label: '出发', text: `${item.daysLeft} 天后开课${parts ? '，' + parts : ''}`,
      overdue: false, days: item.daysLeft, section: item.missingDocuments.length ? 'files' : 'money',
    });
  }
  for (const item of input.service) {
    const days = item.due ? daysBetween(input.today, item.due) : null;
    const followUpKey = item.action === 'follow-up' && item.key ? item.key : undefined;
    const focus = item.key ? `follow-${item.key}` : SERVICE_FOCUS[item.kind];
    rowFor(item.applicationId, item.studentName, item.orderNumber).tasks.push({
      key: `service-${item.kind}-${item.text}`, label: item.kind, text: item.text,
      overdue: days != null && days < 0, days, section: 'service',
      ...(item.action && (item.action !== 'follow-up' || followUpKey) ? { action: item.action } : {}),
      ...(item.link ? { link: item.link } : {}),
      ...(followUpKey ? { followUpKey, markText: item.kind === '生日' ? '已祝福' : '已回访' } : {}),
      ...(focus ? { focus } : {}),
    });
  }

  const urgency = (task: StudentTodoTask) => (task.overdue ? -1000 : 0) + (task.days ?? 500);
  const result = [...rows.values()];
  for (const row of result) {
    // 出发 only repeats "费用未付清" when the row already has a money chip; drop it, and drop 出发 when nothing else is missing.
    const departure = input.departures.find((item) => item.application.id === row.applicationId);
    const hasMoneyTask = row.tasks.some((task) => task.key === 'balance' || task.key.startsWith('service-收款'));
    if (departure?.unpaid && hasMoneyTask) {
      row.tasks = departure.missingDocuments.length
        ? row.tasks.map((task) => task.key === 'departure'
          ? { ...task, text: `${departure.daysLeft} 天后开课，缺${departure.missingDocuments.join('、')}` }
          : task)
        : row.tasks.filter((task) => task.key !== 'departure');
    }
    row.tasks.sort((a, b) => urgency(a) - urgency(b));
    row.overdueCount = row.tasks.filter((task) => task.overdue).length;
    row.section = row.tasks[0]?.section ?? 'follow-ups';
  }
  return result.sort((a, b) => urgency(a.tasks[0]) - urgency(b.tasks[0]) || (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999'));
}

/** 学习周期 on a row: 入学 date, weeks and the last day, as much as the order has. */
export function studyPeriodText(row: Pick<StudentTodoRow, 'startDate' | 'weeks' | 'endDate'>): string {
  return [
    row.startDate ? `${row.startDate} 入学` : '入学日期未定',
    row.weeks ? `${row.weeks} 周` : '',
    row.endDate ? `至 ${row.endDate}` : '',
  ].filter(Boolean).join(' · ');
}

/** 按顾问筛选: '' is everyone, 'none' the rows with no 主顾问, otherwise a user who is the 主顾问 or the 助理顾问. */
export function rowsForConsultant(rows: StudentTodoRow[], consultant: string): StudentTodoRow[] {
  if (!consultant) return rows;
  if (consultant === 'none') return rows.filter((row) => !row.consultantUserId);
  return rows.filter((row) => row.consultantUserId === consultant || row.assistantUserId === consultant);
}

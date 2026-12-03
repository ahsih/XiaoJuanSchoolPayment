import type { StudentApplicationDTO } from '../../../interfaces/student-application.dto';
import { studentCurrencyName } from '../../../interfaces/student-application.dto';
import type { OrderMonthSummaryDTO, OrderReminderMarkDTO, OrderReminderKind } from '../../../interfaces/student-order.dto';
import { formatDay, parseDay, reminderWeek } from '../admin-home/admin-todo';

/**
 * 提醒学员 (user requests 2026-12-03): what a consultant has to do for each student before departure. This module works out, for one
 * order and today, whether each item is due, and writes the WeChat message the consultant copies. A mark (标记已提醒 / 已寄出) is
 * stored on the order (POST /student-applications/{id}/reminders). Pure functions, no Angular.
 *
 * - 提醒收款: the balance-reminder week (CIA and overseas 4 weeks, other Philippine schools 3 weeks before the course Monday, Monday
 *   to Friday, admin-todo.ts), a fee item due within 7 days, anything past its due date, or money still owed after arrival. The
 *   balance week is reminded every day, so a mark counts for that day only.
 * - 提醒签证: from 90 days before arrival until the visa is 已获签 or 无需办理 (已递交 / 审理中 too: follow up the result). A mark
 *   counts for 7 days, so the student is reminded weekly; overdue in the last 14 days.
 * - 本周入境二维码: students arriving this week (Monday to Sunday; the flight's arrival from 报名服务, else the start date) and not
 *   yet there: 菲律宾 eTravel, 新加坡 SG Arrival Card, 马来西亚 MDAC, filled in within 72 hours before arrival. Done once the QR is
 *   uploaded in 报名服务; a mark counts for the current start date.
 * - 快递手机卡: once everything owed is paid and before arrival, the consultant ships the SIM card; overdue in the last 7 days. Done
 *   once 报名服务 has the tracking number, or by the mark (已寄出), which stays after a 改期.
 * 报名服务's own 我的待办 items for 手机卡 and 入境二维码 are left out there, so each shows once (on the board).
 */

export type FollowUpStatus = 'due' | 'overdue' | 'upcoming' | 'reminded' | 'done' | 'waiting' | 'none';

export interface FollowUpItem {
  kind: OrderReminderKind;
  /** 提醒收款, 提醒签证, 本周入境二维码, 快递手机卡. */
  label: string;
  /** 收款, 签证, 入境卡, 寄手机卡 (table chips). */
  short: string;
  icon: string;
  /** The mark's word: 已提醒, or 已寄出 for the SIM card. */
  done: string;
  status: FollowUpStatus;
  /** Short line under the label: the window, the deadline or why there is nothing to do. */
  hint: string;
  /** Today's to-do: due or overdue and not marked as reminded. */
  actionable: boolean;
  /** The mark that still counts today (see the module comment), when there is one. */
  reminded?: OrderReminderMarkDTO;
  /** The latest mark even when it no longer counts (a visa reminder of 10 days ago), for the 上次提醒 line. */
  lastMark?: OrderReminderMarkDTO;
  /** WeChat text for the consultant to copy; empty when there is nothing to remind. */
  message: string;
}

export const FOLLOW_UP_KINDS: ReadonlyArray<{ kind: OrderReminderKind; label: string; short: string; icon: string; done: string }> = [
  { kind: 'payment', label: '提醒收款', short: '收款', icon: 'payments', done: '已提醒' },
  { kind: 'visa', label: '提醒签证', short: '签证', icon: 'badge', done: '已提醒' },
  { kind: 'entry', label: '本周入境二维码', short: '入境卡', icon: 'qr_code_2', done: '已提醒' },
  { kind: 'sim', label: '快递手机卡', short: '寄手机卡', icon: 'local_shipping', done: '已寄出' },
];

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const CLOSED_STATUSES = ['已取消', '保留', '已完成'];
const VISA_DONE = ['已获签', '无需办理'];
const VISA_WAITING = ['已递交', '审理中'];
const VISA_LEAD_DAYS = 90;

const DAY = 86_400_000;
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY);
const md = (date: Date) => `${date.getMonth() + 1}月${date.getDate()}日`;
const mdw = (date: Date) => `${md(date)} ${WEEKDAYS[date.getDay()]}`;

interface EntryCard {
  country: string;
  name: string;
  how: string;
}

/** The free official arrival card of each destination, filled in within 3 days (72 hours) before arrival. */
const ENTRY_CARDS: Record<string, EntryCard> = {
  菲律宾: { country: '菲律宾', name: '菲律宾电子入境卡 eTravel', how: '官网 etravel.gov.ph，免费，不要用收费的代填网站' },
  新加坡: { country: '新加坡', name: '新加坡电子入境卡 SG Arrival Card', how: '新加坡移民局 ICA 官网或 MyICA 应用，免费' },
  马来西亚: { country: '马来西亚', name: '马来西亚数字入境卡 MDAC', how: '马来西亚移民局官网，免费' },
};

/** Countries whose numbers the 话费充值 page tops up (pages/phone-top-up). */
const TOP_UP_COUNTRIES = ['菲律宾', '爱尔兰', '英国'];

/** The order's country, else a guess from the school name (as the order editor does). */
export function orderCountry(application: StudentApplicationDTO): string {
  if (application.order?.country) return application.order.country;
  const name = (application.schoolName ?? '').toLowerCase();
  if (/爱尔兰|dublin|emerald|atc/.test(name)) return '爱尔兰';
  if (/英国|london|burlington|st giles/.test(name)) return '英国';
  if (/新加坡|singapore|canadian education/.test(name)) return '新加坡';
  if (/马来西亚|malaysia|kota kinabalu|gec/.test(name)) return '马来西亚';
  return '菲律宾';
}

const markDay = (mark: OrderReminderMarkDTO) => {
  const at = new Date(mark.remindedAt);
  return new Date(at.getFullYear(), at.getMonth(), at.getDate());
};

/** The mark of this kind that still counts today: 收款 the same day, 签证 7 days, 入境二维码 this start date, 手机卡 always. */
function currentMark(mark: OrderReminderMarkDTO | undefined, kind: OrderReminderKind, start: string, day: Date): OrderReminderMarkDTO | undefined {
  if (!mark) return undefined;
  if (kind === 'sim') return mark;
  if ((mark.forStartDate?.slice(0, 10) ?? '') !== start) return undefined;
  const age = daysBetween(markDay(mark), day);
  if (kind === 'payment') return age === 0 ? mark : undefined;
  if (kind === 'visa') return age < 7 ? mark : undefined;
  return mark;
}

/** Monday of the week (Monday to Sunday) that holds this day. */
function weekMonday(day: Date): Date {
  return addDays(day, -((day.getDay() + 6) % 7));
}

function schoolLabel(name: string | undefined): string {
  return (name ?? '').replace(/^(菲律宾|爱尔兰|英国|新加坡|马来西亚)(宿务|碧瑶|克拉克|怡朗|薄荷岛|都柏林|伦敦)?/, '').replace(/语言学校$/, '') || (name ?? '学校');
}

function moneyText(amount: number, code: string): string {
  return `${amount.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} ${studentCurrencyName(code)}`;
}

/** The four reminder items of one order for the given day. */
export function followUpsFor(application: StudentApplicationDTO, today: Date): FollowUpItem[] {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const closed = CLOSED_STATUSES.includes(application.status);
  const arrived = application.status === '已入学';
  const startText = application.startDate?.slice(0, 10) ?? '';
  const start = application.startDate ? parseDay(application.startDate) : null;
  const daysLeft = start ? daysBetween(day, start) : null;
  const name = application.studentFirstName || application.studentName || '同学';
  const school = schoolLabel(application.schoolName);
  const country = orderCountry(application);
  const fees = application.feeSummaries ?? [];
  const owing = fees.filter((summary) => summary.remaining > 0);
  const anyFees = fees.some((summary) => summary.totalDue > 0);

  return FOLLOW_UP_KINDS.map(({ kind, label, short, icon, done }) => {
    const lastMark = (application.order?.reminderMarks ?? []).find((item) => item.kind === kind);
    const reminded = currentMark(lastMark, kind, startText, day);
    const item = (status: FollowUpStatus, hint: string, message = ''): FollowUpItem => {
      const open = status === 'due' || status === 'overdue';
      const earlier = !reminded && lastMark && open && kind !== 'sim' ? `（上次${done.replace('已', '')} ${md(markDay(lastMark))}）` : '';
      return {
        kind, label, short, icon, done, hint: hint + earlier, message, reminded, lastMark,
        status: open && reminded ? 'reminded' : status,
        actionable: open && !reminded,
      };
    };
    if (closed) return item('none', application.status === '保留' ? '保留中，暂不提醒' : `${application.status}，不用提醒`);

    if (kind === 'payment') {
      if (!anyFees) return item('none', '还没有登记应付费用');
      if (!owing.length) return item('done', '已付清');
      const amount = owing.map((s) => moneyText(s.remaining, s.currencyCode)).join(' 和 ');
      if (arrived) {
        return item('overdue', `已入学，还欠 ${amount}`, `${name}您好，这里是思达启航。您在 ${school} 的费用还有 ${amount} 未付，请尽快付清，付款后把截图发给我确认，谢谢！`);
      }
      const week = start ? reminderWeek(start, application.schoolName) : null;
      const soonest = owing.map((s) => s.nextDueDate?.slice(0, 10)).filter((value): value is string => !!value).sort()[0];
      const soonestDate = soonest ? parseDay(soonest) : null;
      // A fee item due before the balance week (a deposit) sets its own deadline; otherwise the balance week's Friday does.
      const deadline = soonestDate && (!week || soonestDate < week.friday) ? soonestDate : week?.friday ?? null;
      const balanceFriday = !!week && !!deadline && deadline.getTime() === week.friday.getTime();
      const message = deadline
        ? `${name}您好，这里是思达启航。您报名的 ${school}${start ? `（${md(start)}到校）` : ''}还有 ${amount} 未付，请在 ${mdw(deadline)} 前付清。`
          + (balanceFriday ? '逾期学校会取消学位，已付的定金不退。' : '') + '付款后请把截图发给我确认，谢谢！'
        : '';
      if (deadline && day > deadline) return item('overdue', `${md(deadline)} 已截止，还欠 ${amount}`, message);
      if (balanceFriday && day >= week!.monday) return item('due', `尾款提醒周，${mdw(week!.friday)} 截止 · ${amount}`, message);
      if (deadline && daysBetween(day, deadline) <= 7) return item('due', `${mdw(deadline)} 截止 · ${amount}`, message);
      if (week) return item('upcoming', `${md(week.monday)} 起提醒，${md(week.friday)} 截止`);
      return item('upcoming', '填了入学日期后自动算截止日');
    }

    if (kind === 'visa') {
      const visa = application.visaStatus || '未确认';
      if (VISA_DONE.includes(visa)) return item('done', visa);
      if (arrived) return item('none', '已入学');
      if (!start || daysLeft == null) return item('upcoming', '填了入学日期后自动提醒');
      if (daysLeft < 0) return item('none', '已过入学日期');
      const waiting = VISA_WAITING.includes(visa);
      const message = waiting
        ? `${name}您好，这里是思达启航。您 ${md(start)} 到 ${school} 上课，${country}签证${visa}，出签后请第一时间把签证页发给我，我帮您核对信息，谢谢！`
        : `${name}您好，这里是思达启航。您 ${md(start)} 到 ${school} 上课，还需要办好${country}签证。请尽快把签证需要的资料发给我，我帮您核对和办理；如果已经办好了，也请告诉我一声，谢谢！`;
      const hint = `还有 ${daysLeft} 天到校，签证${visa}`;
      if (daysLeft <= 14) return item('overdue', hint, message);
      if (daysLeft <= VISA_LEAD_DAYS) return item('due', hint, message);
      return item('upcoming', `${md(addDays(start, -VISA_LEAD_DAYS))} 起提醒（入学前 90 天）`);
    }

    if (arrived || (daysLeft != null && daysLeft < 0)) return item('none', '已到校');
    if (!start || daysLeft == null) return item('upcoming', '填了入学日期后自动提醒');

    if (kind === 'entry') {
      const card = ENTRY_CARDS[country];
      if (!card) return item('none', `${country}不用填电子入境卡`);
      if (application.order?.entryQrUploaded) return item('done', '入境二维码已上传');
      const arrivalText = application.order?.arrivalAt?.slice(0, 10) ?? '';
      const arrival = (arrivalText ? parseDay(arrivalText) : null) ?? start;
      const arrivalLeft = daysBetween(day, arrival);
      if (arrivalLeft < 0) return item('none', '已到达');
      const message = `${name}您好，您 ${mdw(arrival)} 到达${card.country}。请在到达前 72 小时内填写${card.name}（${card.how}），填完把二维码截图发给我，入境时出示给海关。有问题随时问我！`;
      const sunday = addDays(weekMonday(day), 6);
      if (arrival <= sunday) return item(arrivalLeft <= 1 ? 'overdue' : 'due', `${mdw(arrival)} 到达 · 到达前 72 小时内填写`, message);
      return item('upcoming', `${md(weekMonday(arrival))} 那周提醒（到达当周）`);
    }

    const topUp = TOP_UP_COUNTRIES.includes(country) ? `到了以后号码要充值，可以用思达启航小程序里的“话费充值”。` : '';
    const message = `${name}您好，这里是思达启航。您的费用已经付清，谢谢！我们会把${country}手机卡快递给您，请把收件人姓名、电话和地址发给我。${topUp}`;
    if (application.order?.simShipped) return item('done', '已填快递单号');
    if (!anyFees) return item('upcoming', '登记费用并收齐尾款后寄出');
    if (owing.length) return item('upcoming', '收齐尾款后寄出');
    if (daysLeft <= 7) return item('overdue', `费用已付清，${mdw(start)} 出发，尽快寄出`, message);
    return item('due', `费用已付清，${mdw(start)} 出发前寄到`, message);
  });
}

export interface FollowUpTodo {
  application: StudentApplicationDTO;
  item: FollowUpItem;
}

/** Today's reminders over several orders, overdue first, then by start date. */
export function followUpTodos(applications: StudentApplicationDTO[], today: Date, kind?: OrderReminderKind): FollowUpTodo[] {
  const result: FollowUpTodo[] = [];
  for (const application of applications) {
    for (const item of followUpsFor(application, today)) {
      if (item.actionable && (!kind || item.kind === kind)) result.push({ application, item });
    }
  }
  return result.sort((a, b) => Number(b.item.status === 'overdue') - Number(a.item.status === 'overdue')
    || (a.application.startDate ?? '9999').localeCompare(b.application.startDate ?? '9999'));
}

export const followUpDay = formatDay;

/** The local calendar month of a day as yyyy-MM (the 本月 tiles; not UTC, so the 1st of a month counts from midnight in China). */
export function localMonth(today: Date): string {
  return `${today.getFullYear()}-${today.getMonth() < 9 ? '0' : ''}${today.getMonth() + 1}`;
}

export type OrderAlertKey = OrderReminderKind | 'entered' | 'registered';

/** One tile of the reminder board at the top of 线下订单 and 我的待办 (user request 2026-12-03: big, never folded away). */
export interface OrderAlertTile {
  key: OrderAlertKey;
  title: string;
  icon: string;
  /** todo: something to do today; month: this month's figures. */
  tone: 'todo' | 'month';
  count: number;
  overdue: number;
  hint: string;
  /** The first students' names; `more` counts the rest. */
  names: string[];
  more: number;
}

const TILE_HINTS: Record<OrderReminderKind, string> = {
  payment: '尾款提醒周、快到期和逾期的费用',
  visa: '入学前 90 天内、还没出签',
  entry: '本周到达，到达前 72 小时内填写',
  sim: '费用已付清、手机卡还没寄',
};

const NAMES_SHOWN = 4;
const shortName = (application: StudentApplicationDTO) => application.studentFirstName || application.studentName || '未填姓名';

/**
 * The six tiles: 提醒收款, 提醒签证, 本周入境二维码, 快递手机卡 (students to act on today) and 本月入学, 本月报名 (from the monthly
 * summary: 入学 by start date, 报名 by the first confirmed payment). `month` is undefined while loading and null when it failed.
 */
export function orderAlertTiles(applications: StudentApplicationDTO[], today: Date, month: OrderMonthSummaryDTO | null | undefined): OrderAlertTile[] {
  const todos = followUpTodos(applications, today);
  const tiles: OrderAlertTile[] = FOLLOW_UP_KINDS.map(({ kind, label, icon }) => {
    const rows = todos.filter((todo) => todo.item.kind === kind);
    const names = rows.map((row) => shortName(row.application));
    return {
      key: kind, title: label, icon, tone: 'todo', count: rows.length, hint: TILE_HINTS[kind],
      overdue: rows.filter((row) => row.item.status === 'overdue').length,
      names: names.slice(0, NAMES_SHOWN), more: Math.max(0, names.length - NAMES_SHOWN),
    };
  });
  const byId = new Map(applications.map((application) => [application.id, application]));
  for (const key of ['entered', 'registered'] as const) {
    const category = month?.categories.find((item) => item.key === key);
    const names = (category?.orderIds ?? []).map((id) => byId.get(id)).filter((item): item is StudentApplicationDTO => !!item).map(shortName);
    tiles.push({
      key, tone: 'month', overdue: 0,
      title: key === 'entered' ? '本月入学' : '本月报名',
      icon: key === 'entered' ? 'flight_land' : 'how_to_reg',
      count: category?.people ?? 0,
      hint: category ? `${category.orders} 单 · ${category.weeks} 周` : month === null ? '统计读取失败' : '正在统计…',
      names: names.slice(0, NAMES_SHOWN), more: Math.max(0, names.length - NAMES_SHOWN),
    });
  }
  return tiles;
}

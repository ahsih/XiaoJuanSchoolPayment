/** Pure helpers of the 提醒 bell, kept apart for tests. */

export interface NoticeCategoryInfo {
  key: string;
  label: string;
  icon: string;
}

export const NOTICE_CATEGORIES: NoticeCategoryInfo[] = [
  { key: 'review', label: '审核', icon: 'fact_check' },
  { key: 'money', label: '收付款', icon: 'payments' },
  { key: 'student', label: '学生', icon: 'school' },
  { key: 'order', label: '订单', icon: 'assignment_ind' },
  { key: 'staff', label: '员工', icon: 'badge' },
  { key: 'website', label: '官网咨询', icon: 'language' },
];

export function noticeIcon(category: string): string {
  return NOTICE_CATEGORIES.find((item) => item.key === category)?.icon ?? 'notifications';
}

const pad = (value: number) => String(value).padStart(2, '0');

/** 刚刚, 5 分钟前, 今天 14:20, 昨天 09:05, 12月3日 18:40, or 2025年12月3日 for another year (the browser's own clock and zone). */
export function noticeTime(createdAt: string, now: Date = new Date()): string {
  const time = new Date(createdAt);
  if (Number.isNaN(time.getTime())) return '';
  const minutes = Math.floor((now.getTime() - time.getTime()) / 60_000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  const clock = `${pad(time.getHours())}:${pad(time.getMinutes())}`;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (time.getTime() >= startOfToday) return `今天 ${clock}`;
  if (time.getTime() >= startOfToday - 86_400_000) return `昨天 ${clock}`;
  if (time.getFullYear() === now.getFullYear()) return `${time.getMonth() + 1}月${time.getDate()}日 ${clock}`;
  return `${time.getFullYear()}年${time.getMonth() + 1}月${time.getDate()}日`;
}

const UNREAD_PREFIX = /^\(\d+\+?\) /;

/** The browser tab shows the unread number first, "(3) 员工后台", so a reminder is seen from another tab too. */
export function titleWithUnread(title: string, unread: number): string {
  const base = title.replace(UNREAD_PREFIX, '');
  if (unread <= 0) return base;
  return `(${unread > 99 ? '99+' : unread}) ${base}`;
}

/** The path part of an admin link, to tell whether following it stays on the page that is open. */
export function linkPath(link: string): string {
  const cut = link.search(/[?#]/);
  return cut < 0 ? link : link.slice(0, cut);
}

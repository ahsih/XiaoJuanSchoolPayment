/** review, money, student, order, staff or website (server: NoticeCategory). */
export type EmployeeNotificationCategory = 'review' | 'money' | 'student' | 'order' | 'staff' | 'website';

export interface EmployeeNotificationDTO {
  id: string;
  category: EmployeeNotificationCategory | string;
  kind: string;
  title: string;
  body?: string | null;
  /** An admin route with its query, for example /admin/student-applications?applicationId=…&open=sync. */
  link?: string | null;
  actorName?: string | null;
  createdAt: string;
  readAt?: string | null;
  /** The work this reminder asked for was done (by this employee or another one). */
  resolvedAt?: string | null;
  resolvedByName?: string | null;
}

export interface EmployeeNotificationListDTO {
  items: EmployeeNotificationDTO[];
  unreadCount: number;
  hasMore: boolean;
}

export interface EmployeeNotificationUnreadDTO {
  unreadCount: number;
  /** The server's clock: the `since` of the next poll. */
  now: string;
  /** Unread reminders written after `since` (at most 5). */
  fresh: EmployeeNotificationDTO[];
}

/** One line of 提醒设置 (user request 2026-12-04). */
export interface NoticeSettingDTO {
  key: string;
  category: EmployeeNotificationCategory | string;
  label: string;
  /** Who receives it and when. */
  hint: string;
  /** Asks for work (审核, 确认收款 …); by default employees cannot turn it off. */
  needsAction: boolean;
  /** 全员设置: sent to anybody at all. */
  enabled: boolean;
  /** 全员设置: each employee may turn it off for themself. */
  staffMayMute: boolean;
  /** 全员设置 is still the default. */
  isDefault: boolean;
  /** This employee turned it off (counts only while staffMayMute). */
  muted: boolean;
  /** This employee can receive it (the owner also gets the other lines, for 全员设置). */
  appliesToMe: boolean;
  /** This employee also gets it on WeChat (their choice; by default the ones that ask for work). */
  weChat: boolean;
}

/** 微信提醒 of the signed-in employee, turned on in the mini program's staff page. */
export interface EmployeeWeChatStatusDTO {
  /** The staff WeChat template is configured on the server. */
  available: boolean;
  templateId?: string | null;
  bound: boolean;
  /** About how many more messages WeChat lets us send (还能收 N 条). */
  credits: number;
  lastSentAt?: string | null;
}

export interface NoticeSettingsDTO {
  /** The owner: may change 全员设置. */
  canManage: boolean;
  items: NoticeSettingDTO[];
  weChat?: EmployeeWeChatStatusDTO;
}

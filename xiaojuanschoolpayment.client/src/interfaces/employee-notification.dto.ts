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

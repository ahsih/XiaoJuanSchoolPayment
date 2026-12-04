import { linkPath, noticeIcon, noticeTime, titleWithUnread } from './admin-notification-format';

describe('admin notification format', () => {
  const now = new Date(2026, 11, 4, 15, 30);

  it('says how long ago a reminder came', () => {
    expect(noticeTime(new Date(2026, 11, 4, 15, 29, 40).toISOString(), now)).toBe('刚刚');
    expect(noticeTime(new Date(2026, 11, 4, 15, 5).toISOString(), now)).toBe('25 分钟前');
    expect(noticeTime(new Date(2026, 11, 4, 9, 7).toISOString(), now)).toBe('今天 09:07');
    expect(noticeTime(new Date(2026, 11, 3, 22, 0).toISOString(), now)).toBe('昨天 22:00');
    expect(noticeTime(new Date(2026, 10, 28, 8, 15).toISOString(), now)).toBe('11月28日 08:15');
    expect(noticeTime(new Date(2025, 11, 3, 8, 15).toISOString(), now)).toBe('2025年12月3日');
    expect(noticeTime('not a date', now)).toBe('');
  });

  it('puts the unread number in front of the tab title once', () => {
    expect(titleWithUnread('员工后台', 3)).toBe('(3) 员工后台');
    expect(titleWithUnread('(3) 员工后台', 5)).toBe('(5) 员工后台');
    expect(titleWithUnread('(5) 员工后台', 0)).toBe('员工后台');
    expect(titleWithUnread('员工后台', 120)).toBe('(99+) 员工后台');
    expect(titleWithUnread('(99+) 员工后台', 2)).toBe('(2) 员工后台');
  });

  it('compares links by their path', () => {
    expect(linkPath('/admin/student-applications?applicationId=1&open=sync')).toBe('/admin/student-applications');
    expect(linkPath('/admin/reviews')).toBe('/admin/reviews');
    expect(linkPath('/admin/school#top')).toBe('/admin/school');
  });

  it('has an icon for every category and a fallback', () => {
    expect(noticeIcon('money')).toBe('payments');
    expect(noticeIcon('unknown')).toBe('notifications');
  });
});

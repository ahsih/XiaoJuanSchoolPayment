import { OnlineOrderDTO } from '../../../interfaces/student-order.dto';
import { daysUntil, followUps, lessonWhen, progress, urgency } from './online-order-follow-ups';

function order(patch: Partial<OnlineOrderDTO> = {}): OnlineOrderDTO {
  return {
    id: 'o1', orderNumber: 'OL-0001', studentProfileId: 'p1', studentName: '小明', partner: '11 Talk', packageName: '半年', courseType: '固定课程',
    lessonMinutes: 25, months: 6, lessonsPerMonth: 8, lessonsPurchased: 48, bonusLessons: 0, enrollmentDate: '2026-06-01',
    startDate: '2026-06-01', expiryDate: '2026-11-30', dealAmount: 6000, status: '进行中', accountOpened: true, isAgency: false,
    commissionSplits: [], paidCny: 6000, remainingCny: 0, createdAt: '2026-06-01T00:00:00Z', lastUpdated: '2026-06-01T00:00:00Z', payments: [],
    pendingCny: 0, refundedCny: 0, refunds: [], canSeePartner: false, partnerPaidCny: 0, partnerPendingCny: 0, partnerPayments: [],
    reminderMarks: {}, deleteRequested: false, schedules: [{ id: 's', teacherId: 't', weekdays: [1], startTime: '19:00', minutes: 25, from: '2026-06-01', createdAt: '', state: 'current', text: '' }],
    pauseCount: 0, pauses: [],
    lessonSummary: {
      total: 48, taken: 44, upcoming: 4, unscheduled: 0, left: 4, expired: 0, planLines: [], teacherNames: [], deferred: 0, openMakeUps: 0,
      unnotified: 0, studentChangesThisWeek: 0, finishOn: '2026-12-10',
    },
    ...patch,
  };
}

describe('online order follow-ups', () => {
  const today = '2026-12-05';

  it('asks for 续课 a week before the course finishes', () => {
    const items = followUps(order(), today);
    expect(items.map((item) => item.key)).toEqual(['renew']);
    expect(items[0].label).toBe('还有 5 天结课');
  });

  it('stops asking once renewed or marked', () => {
    expect(followUps(order({ nextOrderId: 'o2' }), today).length).toBe(0);
    expect(followUps(order({ reminderMarks: { 'no-renew': { at: '2026-12-01T00:00:00Z' } } }), today).length).toBe(0);
  });

  it('flags a finished course that was not renewed', () => {
    const done = order({ lessonSummary: { ...order().lessonSummary!, taken: 48, upcoming: 0, left: 0, finishOn: '2026-12-01' } });
    expect(followUps(done, today)[0].key).toBe('ended');
  });

  it('flags unnotified teacher leave, make-ups, missing schedules and money', () => {
    const busy = order({
      remainingCny: 1200, accountOpened: false, schedules: [],
      lessonSummary: { ...order().lessonSummary!, unnotified: 2, openMakeUps: 1, finishOn: '2027-01-30' },
    });
    const keys = followUps(busy, today).map((item) => item.key);
    expect(keys).toEqual(['notify', 'makeup', 'no-schedule', 'unpaid', 'account']);
    expect(urgency(followUps(busy, today))).toBeGreaterThan(100);
  });

  it('treats a partner order with bookings and no fixed time as 自由预约', () => {
    const booked = (nextAt?: string) => order({
      partner: 'CPILS', courseType: undefined, schedules: [],
      lessonSummary: { ...order().lessonSummary!, taken: 2, upcoming: nextAt ? 1 : 0, unscheduled: nextAt ? 17 : 18, left: 18, total: 20, nextAt, lastAt: '2026-12-01T19:30:00', finishOn: '2027-02-15' },
    });
    expect(followUps(booked('2026-12-09T19:30:00'), today).map((item) => item.key)).toEqual([]);
    expect(followUps(booked(), today).map((item) => item.key)).toEqual(['book']);
  });

  it('keeps old imported orders quiet: 到期未结单 instead of 续费 alarms, no 未排课 or 账号未开通', () => {
    const imported = (finishOn: string) => order({
      createdByName: '财务总表导入', accountOpened: false, schedules: [], expiryDate: finishOn,
      lessonSummary: { ...order().lessonSummary!, taken: 0, upcoming: 0, left: 48, unscheduled: 48, finishOn },
    });
    expect(followUps(imported('2026-09-30'), today).map((item) => item.key)).toEqual(['stale']);
    expect(followUps(imported('2026-11-20'), today).map((item) => item.key)).toEqual(['ended']);
    expect(followUps(imported('2026-12-09'), today).map((item) => item.key)).toEqual(['renew', 'no-schedule']);
  });

  it('reports a pause that reached its planned end', () => {
    const paused = order({ status: '暂停', pausedFrom: '2026-10-01', pausedUntil: '2026-12-01' });
    expect(followUps(paused, today).map((item) => item.key)).toEqual(['pause-due']);
  });

  it('formats lesson times and progress', () => {
    expect(lessonWhen('2026-12-05T19:00:00', today)).toBe('今天 19:00');
    expect(lessonWhen('2026-12-06T09:30:00', today)).toBe('明天 09:30');
    expect(lessonWhen('2026-12-08T19:00:00', today)).toBe('周二 12-08 19:00');
    expect(daysUntil('2026-12-10', today)).toBe(5);
    expect(progress(order())).toBe(92);
  });
});

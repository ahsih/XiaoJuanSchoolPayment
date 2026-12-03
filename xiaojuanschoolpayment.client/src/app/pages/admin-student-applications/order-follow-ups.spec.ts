import type { StudentApplicationDTO, StudentFeeSummaryDTO } from '../../../interfaces/student-application.dto';
import type { OrderMonthSummaryDTO, OrderReminderMarkDTO, OrderReminderKind } from '../../../interfaces/student-order.dto';
import { followUpsFor, localMonth, orderAlertTiles } from './order-follow-ups';

// Thursday 3 December 2026: the week runs Monday 30 November to Sunday 6 December.
const TODAY = new Date(2026, 11, 3, 10, 0);

function order(fields: Partial<StudentApplicationDTO> & { country?: string; followUps?: OrderReminderMarkDTO[] } = {}): StudentApplicationDTO {
  const { country, followUps, ...rest } = fields;
  return {
    id: 'a1', studentName: '王小明', studentFirstName: '小明', schoolName: 'CPILS', status: '已注册', visaStatus: '未确认',
    startDate: '2027-01-10', feeSummaries: [], order: { country: country ?? '菲律宾', reminderMarks: followUps ?? [] },
    ...rest,
  } as unknown as StudentApplicationDTO;
}

const fee = (remaining: number, nextDueDate?: string): StudentFeeSummaryDTO =>
  ({ currencyCode: 'USD', totalDue: 2000, paid: 2000 - remaining, remaining, nextDueDate });

const item = (application: StudentApplicationDTO, kind: OrderReminderKind) => followUpsFor(application, TODAY).find((x) => x.kind === kind)!;

describe('order follow-ups (提醒学员)', () => {
  describe('提醒签证 from 90 days before the start', () => {
    it('is due within 90 days while the visa is not done', () => {
      const visa = item(order({ startDate: '2027-02-20' }), 'visa');
      expect(visa.status).toBe('due');
      expect(visa.actionable).toBeTrue();
      expect(visa.message).toBe('');
    });

    it('waits until 90 days before the start', () => {
      const visa = item(order({ startDate: '2027-04-01' }), 'visa');
      expect(visa.status).toBe('upcoming');
      expect(visa.actionable).toBeFalse();
      expect(visa.hint).toContain('起提醒');
    });

    it('is overdue in the last 14 days and done once approved', () => {
      expect(item(order({ startDate: '2026-12-10' }), 'visa').status).toBe('overdue');
      expect(item(order({ startDate: '2026-12-10', visaStatus: '已获签' }), 'visa').status).toBe('done');
    });

    it('keeps a mark for 7 days, then asks again and shows the last reminder', () => {
      const mark = (daysAgo: number): OrderReminderMarkDTO => ({ kind: 'visa', remindedAt: new Date(2026, 11, 3 - daysAgo, 9).toISOString(), forStartDate: '2027-02-20' });
      const recent = item(order({ startDate: '2027-02-20', followUps: [mark(3)] }), 'visa');
      expect(recent.status).toBe('reminded');
      expect(recent.actionable).toBeFalse();
      const old = item(order({ startDate: '2027-02-20', followUps: [mark(8)] }), 'visa');
      expect(old.actionable).toBeTrue();
      expect(old.hint).toContain('上次提醒');
    });

    it('asks again after a 改期', () => {
      const mark: OrderReminderMarkDTO = { kind: 'visa', remindedAt: TODAY.toISOString(), forStartDate: '2027-02-13' };
      expect(item(order({ startDate: '2027-02-20', followUps: [mark] }), 'visa').actionable).toBeTrue();
    });
  });

  describe('本周入境二维码', () => {
    it('is due for students arriving this week and overdue the day before', () => {
      expect(item(order({ startDate: '2026-12-06' }), 'entry').status).toBe('due');
      expect(item(order({ startDate: '2026-12-04' }), 'entry').status).toBe('overdue');
    });

    it('waits for arrivals after this Sunday', () => {
      const entry = item(order({ startDate: '2026-12-07' }), 'entry');
      expect(entry.status).toBe('upcoming');
      expect(entry.actionable).toBeFalse();
    });

    it('uses the flight arrival and is done once the QR is uploaded', () => {
      const byFlight = order({ startDate: '2026-12-13' });
      (byFlight.order as { arrivalAt?: string }).arrivalAt = '2026-12-05T22:30:00';
      expect(item(byFlight, 'entry').status).toBe('due');
      const uploaded = order({ startDate: '2026-12-06' });
      (uploaded.order as { entryQrUploaded?: boolean }).entryQrUploaded = true;
      expect(item(uploaded, 'entry').status).toBe('done');
    });

    it('is not needed where there is no electronic arrival card', () => {
      expect(item(order({ startDate: '2026-12-06', country: '爱尔兰' }), 'entry').status).toBe('none');
    });
  });

  describe('快递手机卡 after the balance is paid', () => {
    it('waits while money is still owed', () => {
      const sim = item(order({ feeSummaries: [fee(500)] }), 'sim');
      expect(sim.status).toBe('upcoming');
      expect(sim.hint).toContain('收齐尾款');
    });

    it('is due once everything is paid and overdue in the last 7 days', () => {
      const sim = item(order({ feeSummaries: [fee(0)] }), 'sim');
      expect(sim.status).toBe('due');
      expect(sim.label).toBe('快递手机卡');
      expect(sim.message).toContain('地址');
      expect(item(order({ startDate: '2026-12-08', feeSummaries: [fee(0)] }), 'sim').status).toBe('overdue');
    });

    it('is done once 报名服务 has the tracking number', () => {
      const shipped = order({ feeSummaries: [fee(0)] });
      (shipped.order as { simShipped?: boolean }).simShipped = true;
      expect(item(shipped, 'sim').status).toBe('done');
    });

    it('stays 已寄出 after a 改期', () => {
      const mark: OrderReminderMarkDTO = { kind: 'sim', remindedAt: new Date(2026, 10, 20).toISOString(), forStartDate: '2026-12-27' };
      const sim = item(order({ feeSummaries: [fee(0)], followUps: [mark] }), 'sim');
      expect(sim.actionable).toBeFalse();
      expect(sim.done).toBe('已寄出');
    });
  });

  it('提醒收款 is due in the balance-reminder week', () => {
    // A Philippine school other than CIA: reminded 3 weeks before the course Monday (21 December), Monday 30 November to Friday 4 December.
    const payment = item(order({ startDate: '2026-12-21', feeSummaries: [fee(800)] }), 'payment');
    expect(payment.status).toBe('due');
    expect(payment.hint).toContain('800');
  });

  it('提醒收款 waits while an entered payment awaits confirmation', () => {
    const pending = order({ startDate: '2026-12-21', feeSummaries: [fee(800)] });
    (pending as { payments?: unknown[] }).payments = [{ amount: 800, currencyCode: 'USD', reviewStatus: 'PendingReview' }];
    const payment = item(pending, 'payment');
    expect(payment.status).toBe('waiting');
    expect(payment.actionable).toBeFalse();
    expect(payment.hint).toContain('等确认到账');
  });

  it('a cancelled order has nothing to do', () => {
    expect(followUpsFor(order({ status: '已取消', startDate: '2026-12-06', feeSummaries: [fee(0)] }), TODAY).every((x) => !x.actionable)).toBeTrue();
  });
});

describe('reminder board tiles', () => {
  const month: OrderMonthSummaryDTO = {
    month: '2026-12', rescheduledOrderIds: [],
    categories: [
      { key: 'entered', label: '本月入学', orderIds: ['a2'], orders: 1, people: 2, weeks: 8, missingCnyItems: 0 },
      { key: 'registered', label: '本月报名', orderIds: [], orders: 0, people: 0, weeks: 0, missingCnyItems: 0 },
    ],
  };

  it('counts today\'s reminders and this month\'s figures', () => {
    const applications = [
      order({ id: 'a1', startDate: '2027-02-20' }),
      order({ id: 'a2', studentFirstName: '小红', startDate: '2026-12-06', feeSummaries: [fee(0)] }),
    ];
    const tiles = orderAlertTiles(applications, TODAY, month);
    expect(tiles.map((tile) => tile.key)).toEqual(['payment', 'visa', 'entry', 'sim', 'entered', 'registered']);
    const byKey = Object.fromEntries(tiles.map((tile) => [tile.key, tile]));
    expect(byKey['visa'].count).toBe(2);
    expect(byKey['visa'].overdue).toBe(1);
    expect(byKey['entry'].names).toEqual(['小红']);
    expect(byKey['sim'].count).toBe(1);
    expect(byKey['entered'].count).toBe(2);
    expect(byKey['entered'].names).toEqual(['小红']);
    expect(byKey['entered'].hint).toBe('1 单 · 8 周');
  });

  it('says when the month is loading or failed', () => {
    expect(orderAlertTiles([], TODAY, undefined).find((tile) => tile.key === 'entered')!.hint).toBe('正在统计…');
    expect(orderAlertTiles([], TODAY, null).find((tile) => tile.key === 'registered')!.hint).toBe('统计读取失败');
  });

  it('stops the visa and travel reminders once someone confirmed the student is at school', () => {
    const base = order({ startDate: '2026-12-06', arrivalAt: undefined } as Partial<StudentApplicationDTO>);
    const atSchool = { ...base, order: { ...base.order, arrived: true } } as StudentApplicationDTO;
    for (const kind of ['visa', 'entry', 'sim'] as OrderReminderKind[]) {
      expect(item(atSchool, kind).status).withContext(kind).toBe('none');
      expect(item(atSchool, kind).hint).withContext(kind).toBe('已到校');
    }
  });

  it('uses the local month', () => {
    expect(localMonth(new Date(2026, 0, 1, 0, 30))).toBe('2026-01');
    expect(localMonth(TODAY)).toBe('2026-12');
  });
});

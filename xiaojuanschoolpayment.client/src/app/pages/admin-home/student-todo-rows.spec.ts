import type { StudentApplicationDTO } from '../../../interfaces/student-application.dto';
import { rowsForConsultant, studentTodoRows, studyPeriodText } from './student-todo-rows';

describe('studentTodoRows', () => {
  const today = new Date(2026, 11, 3);
  const app = (id: string, name: string, startDate: string) =>
    ({ id, studentName: name, schoolName: 'CIA', startDate, order: { orderNumber: `LX-${id}` } }) as unknown as StudentApplicationDTO;
  const a = app('a', '王小明', '2026-12-14');
  const b = app('b', '陈思雨', '2027-02-01');

  it('puts every task of one student in one row, most urgent student first', () => {
    const rows = studentTodoRows({
      today,
      applications: [a, b],
      balance: [{ application: a, deadline: '2026-11-20', daysLeft: -13, overdue: true, remaining: [{ currencyCode: 'USD', amount: 1800 }] }],
      followUps: [],
      departures: [],
      service: [
        { applicationId: 'b', studentName: '陈思雨', kind: '签证', text: '签证未确认', due: '2026-12-20' },
        { applicationId: 'a', studentName: '王小明', kind: '航班', text: '还没有航班信息', due: '2026-12-10' },
      ],
    });

    expect(rows.map((row) => row.name)).toEqual(['王小明', '陈思雨']);
    expect(rows[0].tasks.map((task) => task.label)).toEqual(['尾款', '航班']);
    expect(rows[0].tasks[0].text).toContain('1,800 美元');
    expect(rows[0].overdueCount).toBe(1);
    expect(rows[0].section).toBe('money');
    expect(rows[1].section).toBe('service');
  });

  it('adds 提醒学生 for a synced order the student was not told about, red from the day after the sync', () => {
    const notice = (since: string) => ({
      ...a,
      studentNotice: { pending: true, since, lines: ['课程、住宿或日期已更新', '费用明细已更新'], hasAccount: true, canEmail: true, canWeChat: false },
    }) as unknown as StudentApplicationDTO;
    const fresh = studentTodoRows({ today, applications: [notice('2026-12-03T02:00:00Z'), b], balance: [], followUps: [], departures: [], service: [] });
    expect(fresh.length).toBe(1);
    expect(fresh[0].tasks[0]).toEqual(jasmine.objectContaining({
      label: '提醒学生', action: 'notice', section: 'notice', overdue: false, text: '已同步，还没告诉学生：课程、住宿或日期已更新 等 2 项',
    }));
    const old = studentTodoRows({ today, applications: [notice('2026-12-01T02:00:00Z')], balance: [], followUps: [], departures: [], service: [] });
    expect(old[0].tasks[0].overdue).toBeTrue();
    const told = { ...a, studentNotice: { pending: false, lines: [], hasAccount: true, canEmail: true, canWeChat: true } } as unknown as StudentApplicationDTO;
    expect(studentTodoRows({ today, applications: [told], balance: [], followUps: [], departures: [], service: [] }).length).toBe(0);
  });

  it('does not repeat 费用未付清 under 出发 when the row already has a money chip', () => {
    const balance = [{ application: a, deadline: '2026-11-20', daysLeft: -13, overdue: true, remaining: [{ currencyCode: 'USD', amount: 1800 }] }];
    const onlyUnpaid = studentTodoRows({
      today, applications: [a], balance, followUps: [], service: [],
      departures: [{ application: a, daysLeft: 11, missingDocuments: [], unpaid: true }],
    });
    expect(onlyUnpaid[0].tasks.map((task) => task.label)).toEqual(['尾款']);

    const alsoMissing = studentTodoRows({
      today, applications: [a], balance, followUps: [], service: [],
      departures: [{ application: a, daysLeft: 11, missingDocuments: ['机票'], unpaid: true }],
    });
    expect(alsoMissing[0].tasks.find((task) => task.label === '出发')?.text).toBe('11 天后开课，缺机票');
  });

  it('keeps 费用未付清 under 出发 when there is no other money chip', () => {
    const rows = studentTodoRows({
      today, applications: [a], balance: [], followUps: [], service: [],
      departures: [{ application: a, daysLeft: 11, missingDocuments: [], unpaid: true }],
    });
    expect(rows[0].tasks[0].text).toBe('11 天后开课，费用未付清');
    expect(rows[0].section).toBe('money');
  });

  it('carries the one-click 到校 and 小红书 actions to the chip', () => {
    const rows = studentTodoRows({
      today, applications: [a], balance: [], followUps: [], departures: [],
      service: [
        { applicationId: 'a', studentName: '王小明', kind: '出发', text: '今天出发：PR337 20:10 起飞', due: '2026-12-03', action: 'arrived' },
        { applicationId: 'a', studentName: '王小明', kind: '小红书', text: '发布满 1 个月', due: '2026-12-02', action: 'review', link: 'https://xhslink.com/a' },
      ],
    });
    expect(rows[0].tasks.map((task) => task.action)).toEqual(['review', 'arrived']);
    expect(rows[0].tasks[0].link).toBe('https://xhslink.com/a');
  });

  it('gives 回访 and 生日 a 标记 button and every chip the line it opens in the order', () => {
    const rows = studentTodoRows({
      today, applications: [a], balance: [], departures: [],
      followUps: [{ application: a, item: { kind: 'visa', short: '签证', hint: '还没获签', status: 'due' } } as never],
      service: [
        { applicationId: 'a', studentName: '王小明', kind: '回访', text: '到校第 2 周回访', due: '2026-11-15', action: 'follow-up', key: 'week2' },
        { applicationId: 'a', studentName: '王小明', kind: '生日', text: '12月20日生日（满 20 岁）：提前准备祝福', due: '2026-12-13', action: 'follow-up', key: 'birthday-2026' },
        { applicationId: 'a', studentName: '王小明', kind: '航班', text: '还没有航班信息', due: '2026-12-10' },
        { applicationId: 'a', studentName: '王小明', kind: '回访', text: '没有 key 的旧数据', due: '2026-12-01', action: 'follow-up' },
      ],
    });
    const byLabel = (text: string) => rows[0].tasks.find((task) => task.text.startsWith(text))!;
    expect(byLabel('到校第 2 周')).toEqual(jasmine.objectContaining({ action: 'follow-up', followUpKey: 'week2', markText: '已回访', focus: 'follow-week2', overdue: true }));
    expect(byLabel('12月20日')).toEqual(jasmine.objectContaining({ action: 'follow-up', followUpKey: 'birthday-2026', markText: '已祝福', focus: 'follow-birthday-2026' }));
    expect(byLabel('还没有航班').focus).toBe('travel');
    expect(byLabel('还没获签')).toEqual(jasmine.objectContaining({ section: 'follow-ups', focus: 'remind-visa' }));
    expect(byLabel('没有 key').action).toBeUndefined();
  });

  it('carries the 学习周期, 顾问 and 助理 of the order to the row, and filters by either', () => {
    const withStaff = { ...a, studyWeeks: 12, endDate: '2027-03-06', consultantUserId: 'u1', assistantUserId: 'u2' } as StudentApplicationDTO;
    const other = { ...b, consultantUserId: 'u3' } as StudentApplicationDTO;
    const unassigned = app('c', '李华', '2027-03-01');
    const rows = studentTodoRows({
      today,
      applications: [withStaff, other, unassigned],
      balance: [],
      followUps: [],
      departures: [],
      service: [
        { applicationId: 'a', studentName: '王小明', kind: '航班', text: '还没有航班信息', due: '2026-12-10' },
        { applicationId: 'b', studentName: '陈思雨', kind: '签证', text: '签证未确认', due: '2026-12-20' },
        { applicationId: 'c', studentName: '李华', kind: '签证', text: '签证未确认', due: '2026-12-25' },
      ],
    });

    expect(studyPeriodText(rows[0])).toBe('2026-12-14 入学 · 12 周 · 至 2027-03-06');
    expect(rows[0].application?.id).toBe('a');
    expect(rowsForConsultant(rows, '').length).toBe(3);
    expect(rowsForConsultant(rows, 'u2').map((row) => row.name)).toEqual(['王小明']);
    expect(rowsForConsultant(rows, 'u3').map((row) => row.name)).toEqual(['陈思雨']);
    expect(rowsForConsultant(rows, 'none').map((row) => row.name)).toEqual(['李华']);
    expect(studyPeriodText({})).toBe('入学日期未定');
  });
});

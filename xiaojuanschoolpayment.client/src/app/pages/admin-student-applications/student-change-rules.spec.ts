import { depositRetainedUntil, previewStudentChange, StudentChangeInput } from './student-change-rules';

describe('student change rules (改期／保留／取消)', () => {
  const base: StudentChangeInput = {
    changeType: 'Reschedule',
    status: '已注册',
    originalStart: '2027-03-07',
    requestedOn: '2027-01-10',
    newStart: '2027-05-02',
    today: '2027-01-10',
    canApproveSpecial: false,
  };

  it('keeps the deposit for one year from the original start', () => {
    expect(depositRetainedUntil('2027-03-07')).toBe('2028-03-06');
    expect(depositRetainedUntil('2028-02-29')).toBe('2029-02-27');
  });

  it('lets a consultant reschedule at least 4 weeks before the start', () => {
    const preview = previewStudentChange(base);
    expect(preview.daysBeforeStart).toBe(56);
    expect(preview.needsSpecialApproval).toBeFalse();
    expect(preview.blocked).toBe('');
  });

  it('needs a manager for a hold asked less than 4 weeks before the start', () => {
    const late = { ...base, changeType: 'Hold' as const, requestedOn: '2027-02-15', today: '2027-02-15' };
    expect(previewStudentChange(late).blocked).toContain('特批');
    const manager = previewStudentChange({ ...late, canApproveSpecial: true });
    expect(manager.needsSpecialApproval).toBeTrue();
    expect(manager.blocked).toBe('');
  });

  it('never needs special approval to cancel or to resume a hold', () => {
    expect(previewStudentChange({ ...base, changeType: 'Cancel', requestedOn: '2027-03-01', today: '2027-03-01' }).blocked).toBe('');
    const resume = previewStudentChange({ ...base, status: '保留', requestedOn: '2027-03-01', today: '2027-03-01', retainedUntil: '2028-03-06' });
    expect(resume.needsSpecialApproval).toBeFalse();
    expect(resume.blocked).toBe('');
  });

  it('refuses a cancelled application and a hold without a start date', () => {
    expect(previewStudentChange({ ...base, status: '已取消' }).blocked).not.toBe('');
    const started = previewStudentChange({ ...base, changeType: 'Hold', status: '已入学', canApproveSpecial: true });
    expect(started.blocked).toContain('已经入学');
    expect(started.lines).toEqual([]);
    expect(started.needsSpecialApproval).toBeFalse();
    expect(previewStudentChange({ ...base, changeType: 'Hold', originalStart: undefined }).blocked).not.toBe('');
  });
});

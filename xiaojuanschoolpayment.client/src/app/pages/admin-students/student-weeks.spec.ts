import { studyWeeks } from './admin-students.component';

describe('studyWeeks (学生档案)', () => {
  it('counts Sunday arrival to Saturday leaving as whole weeks', () => {
    expect(studyWeeks('2027-01-10', '2027-04-03')).toBe(12);
    expect(studyWeeks('2027-01-10T00:00:00', '2027-01-16T00:00:00')).toBe(1);
  });

  it('gives nothing without both dates', () => {
    expect(studyWeeks('2027-01-10', undefined)).toBeNull();
    expect(studyWeeks(undefined, '2027-01-16')).toBeNull();
  });
});

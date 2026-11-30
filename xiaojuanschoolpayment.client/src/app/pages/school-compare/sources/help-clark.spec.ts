import { TestBed } from '@angular/core/testing';
import { HelpSchoolPageComponent } from '../../philippines/help-school/help-school-page.component';
import { createHelpClarkCompareSource } from './help-clark';
import { describeCebuSource } from './cebu-source-spec-helper';

describeCebuSource('HELP Clark', createHelpClarkCompareSource,
  () => TestBed.runInInjectionContext(() => new HelpSchoolPageComponent()),
  undefined,
  [
    { goal: 'general', beds: 3, weeks: 8, start: '2026-12-06', visa: 'tourist59', age: 'adult' },
    { goal: 'speaking', beds: 2, weeks: 4, start: '2026-12-20', visa: 'tourist30', age: 'adult' },
  ]);

describe('help-clark goals', () => {
  it('map only to courses the school lists', () => {
    const { school } = createHelpClarkCompareSource();
    const ids = school.courses.map(course => course.id);
    for (const goal of ['general', 'speaking', 'ielts', 'ielts-guarantee', 'toeic', 'business'] as const) {
      const mapped = school.goalCourses(goal).ids;
      expect(mapped.length).toBeGreaterThan(0);
      for (const id of mapped) expect(ids).toContain(id);
    }
  });
});

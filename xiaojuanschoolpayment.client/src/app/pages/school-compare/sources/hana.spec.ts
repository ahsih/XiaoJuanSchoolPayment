import { TestBed } from '@angular/core/testing';
import { HanaSchoolPageComponent } from '../../philippines/hana-school/hana-school-page.component';
import { createHanaCompareSource } from './hana';
import { describeCebuSource } from './cebu-source-spec-helper';

// HANA's quote is blocked from 2027-01-01 (no 2027 prices yet), so the extra plans start in 2026.
describeCebuSource('HANA', createHanaCompareSource,
  () => {
    const page = TestBed.runInInjectionContext(() => new HanaSchoolPageComponent());
    // The comparison shows standard prices, not the 付4周读8周 offer.
    page.students.forEach(student => { student.bigPromoChosen = false; });
    return page;
  },
  undefined,
  [
    { goal: 'general', beds: 2, weeks: 4, start: '2026-12-06', visa: 'tourist59', age: 'adult' },
    { goal: 'general', beds: 1, weeks: 8, start: '2026-12-13', visa: 'tourist30', age: 'adult' },
    { goal: 'speaking', beds: 2, weeks: 3, start: '2026-12-20', visa: 'tourist30', age: 'adult' },
  ]);

describe('hana goals', () => {
  it('map only to courses the school lists', () => {
    const { school } = createHanaCompareSource();
    const ids = school.courses.map(course => course.id);
    for (const goal of ['general', 'speaking', 'ielts', 'ielts-guarantee', 'toeic', 'business'] as const) {
      const mapped = school.goalCourses(goal).ids;
      expect(mapped.length).toBeGreaterThan(0);
      for (const id of mapped) expect(ids).toContain(id);
    }
  });
});

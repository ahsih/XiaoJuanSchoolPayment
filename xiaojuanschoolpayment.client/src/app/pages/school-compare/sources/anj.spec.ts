import { TestBed } from '@angular/core/testing';
import { AnjSchoolPageComponent } from '../../philippines/anj-school/anj-school-page.component';
import { describeCebuSource } from './cebu-source-spec-helper';
import { createAnjCompareSource } from './anj';

describeCebuSource('A&J', createAnjCompareSource, () => {
  const page = TestBed.runInInjectionContext(() => new AnjSchoolPageComponent());
  // The comparison leaves pickup out; A&J's pickup is a boolean, so pin it off on the page's student.
  Object.defineProperty(page.students[0], 'pickup', { get: () => false, set: () => undefined });
  return page;
});

describe('A&J comparison goals', () => {
  it('only maps goals to courses the page lists', () => {
    const { school } = createAnjCompareSource();
    const ids = new Set(school.courses.map(course => course.id));
    for (const goal of ['general', 'speaking', 'ielts', 'ielts-guarantee', 'toeic', 'business'] as const) {
      const mapped = school.goalCourses(goal);
      expect(mapped.ids.length).withContext(goal).toBeGreaterThan(0);
      for (const id of mapped.ids) expect(ids.has(id)).withContext(`${goal} ${id}`).toBeTrue();
    }
  });
});

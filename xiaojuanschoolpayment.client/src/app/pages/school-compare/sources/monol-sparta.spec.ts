import { TestBed } from '@angular/core/testing';
import { MonolSpartaSchoolPageComponent } from '../../philippines/monol-sparta-school/monol-sparta-school-page.component';
import { describeCebuSource } from './cebu-source-spec-helper';
import { createMonolSpartaCompareSource } from './monol-sparta';

describeCebuSource('MONOL Sparta', createMonolSpartaCompareSource, () => TestBed.runInInjectionContext(() => new MonolSpartaSchoolPageComponent()));

describe('MONOL Sparta comparison goals', () => {
  it('only maps goals to courses the page lists', () => {
    const { school } = createMonolSpartaCompareSource();
    const ids = new Set(school.courses.map(course => course.id));
    for (const goal of ['general', 'speaking', 'ielts', 'ielts-guarantee', 'toeic', 'business'] as const) {
      const mapped = school.goalCourses(goal);
      expect(mapped.ids.length).withContext(goal).toBeGreaterThan(0);
      for (const id of mapped.ids) expect(ids.has(id)).withContext(`${goal} ${id}`).toBeTrue();
    }
  });
});

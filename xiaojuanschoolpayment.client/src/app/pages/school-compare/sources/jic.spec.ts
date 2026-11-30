import { TestBed } from '@angular/core/testing';
import { JicChallengerSchoolComponent } from '../../philippines/jic-school/jic-challenger-school.component';
import { JicPremiumSchoolComponent } from '../../philippines/jic-school/jic-premium-school.component';
import type { JicSchoolPageComponent } from '../../philippines/jic-school/jic-school-page';
import { describeCebuSource } from './cebu-source-spec-helper';
import { createJicChallengerCompareSource, createJicPremiumCompareSource } from './jic';

// The comparison leaves pickup out; JIC's pickup sits on the student's quote, so set it on the page's student.
const withoutPickup = (page: JicSchoolPageComponent) => {
  page.students[0].quote.airportPickup = 'none';
  return page;
};

describeCebuSource('JIC Challenger', createJicChallengerCompareSource,
  () => withoutPickup(TestBed.runInInjectionContext(() => new JicChallengerSchoolComponent())));
describeCebuSource('JIC Premium', createJicPremiumCompareSource,
  () => withoutPickup(TestBed.runInInjectionContext(() => new JicPremiumSchoolComponent())));

describe('JIC comparison goals', () => {
  it('only maps goals to courses the page lists', () => {
    for (const { school } of [createJicChallengerCompareSource(), createJicPremiumCompareSource()]) {
      const ids = new Set(school.courses.map(course => course.id));
      for (const goal of ['general', 'speaking', 'ielts', 'ielts-guarantee', 'toeic', 'business'] as const) {
        const mapped = school.goalCourses(goal);
        expect(mapped.ids.length).withContext(`${school.id} ${goal}`).toBeGreaterThan(0);
        for (const id of mapped.ids) expect(ids.has(id)).withContext(`${school.id} ${goal} ${id}`).toBeTrue();
      }
    }
  });
});

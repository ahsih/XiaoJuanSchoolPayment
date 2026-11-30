import { TestBed } from '@angular/core/testing';
import { ENCANTO_FAMILY_ROOM_ID } from '../../philippines/smeag-encanto-school/smeag-encanto-content-config';
import { isEncantoFamilyCourse } from '../../philippines/smeag-encanto-school/smeag-encanto-page-quote';
import { SmeagEncantoSchoolComponent } from '../../philippines/smeag-encanto-school/smeag-encanto-school.component';
import { describeCebuSource } from './cebu-source-spec-helper';
import { createSmeagEncantoCompareSource } from './smeag-encanto';

// The comparison lists the adult courses and rooms only, like the page's own 方案对比.
describeCebuSource(
  'SMEAG Encanto', createSmeagEncantoCompareSource, () => TestBed.runInInjectionContext(() => new SmeagEncantoSchoolComponent()),
  { course: id => !isEncantoFamilyCourse(id), room: id => id !== ENCANTO_FAMILY_ROOM_ID },
  // Adult ESL runs only in the off-season (the standard plans fall in the family camp or are for a minor).
  [
    { goal: 'general', beds: 3, weeks: 6, start: '2027-03-14', visa: 'tourist30', age: 'adult' },
    { goal: 'speaking', beds: 1, weeks: 12, start: '2027-09-05', visa: 'tourist59', age: 'adult' },
  ]);

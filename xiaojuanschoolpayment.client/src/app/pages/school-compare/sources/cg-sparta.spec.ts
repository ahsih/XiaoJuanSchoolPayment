import { TestBed } from '@angular/core/testing';
import { CgSpartaSchoolPageComponent } from '../../philippines/cg-sparta-school/cg-sparta-school-page.component';
import { describeCebuSource } from './cebu-source-spec-helper';
import { createCgSpartaCompareSource } from './cg-sparta';

describeCebuSource('CG Sparta', createCgSpartaCompareSource, () => TestBed.runInInjectionContext(() => new CgSpartaSchoolPageComponent()));

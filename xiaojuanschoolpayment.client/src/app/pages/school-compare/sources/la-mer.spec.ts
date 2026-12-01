import { TestBed } from '@angular/core/testing';
import { LaMerSchoolPageComponent } from '../../philippines/la-mer-school/la-mer-school-page.component';
import { describeCebuSource } from './cebu-source-spec-helper';
import { createLaMerCompareSource } from './la-mer';

describeCebuSource('EV La Mer', createLaMerCompareSource, () => TestBed.runInInjectionContext(() => new LaMerSchoolPageComponent()));

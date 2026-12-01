import { TestBed } from '@angular/core/testing';
import { SmeagCapitalSchoolPageComponent } from '../../philippines/smeag-capital-school/smeag-capital-school-page.component';
import { describeCebuSource } from './cebu-source-spec-helper';
import { createSmeagCapitalCompareSource } from './smeag-capital';

describeCebuSource('SMEAG Capital', createSmeagCapitalCompareSource, () => TestBed.runInInjectionContext(() => new SmeagCapitalSchoolPageComponent()));

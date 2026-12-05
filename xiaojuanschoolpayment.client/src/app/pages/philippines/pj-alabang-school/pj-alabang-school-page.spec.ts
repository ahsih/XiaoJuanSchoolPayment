import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { chinaToday, ExchangeRateService } from '../../../../services/exchange-rate.service';
import { SchoolContentService } from '../../../../services/school-content.service';
import { SchoolService } from '../../../../services/school.service';
import { SchoolQuoteAccessService } from '../../../../services/school-quote-access.service';
import { PJ_ALABANG_PAGE_PROFILE } from './pj-alabang-page-profile';
import { PjAlabangSchoolPageComponent } from './pj-alabang-school-page.component';

describe('PJ Academy Alabang page on the shared template', () => {
  let page: PjAlabangSchoolPageComponent;
  const profile = PJ_ALABANG_PAGE_PROFILE;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: SchoolService, useValue: { getSchools: () => of([]) } },
      { provide: SchoolContentService, useValue: { getPublished: () => of(null) } },
      { provide: SchoolQuoteAccessService, useValue: { pageAccess: () => of({ employeeOnly: false, visible: true }) } },
      { provide: ExchangeRateService, useValue: { getLatestCnyRates: () => of({ date: chinaToday(), usdToCny: 7, phpPerCny: 8.2 }) } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
      { provide: ElementRef, useValue: new ElementRef(document.createElement('div')) },
    ] });
    page = TestBed.runInInjectionContext(() => new PjAlabangSchoolPageComponent());
  });

  it('shows no camp price and no calculator until the school sends its 2027 dollar prices', () => {
    expect(page.pricesPending).toBe(profile.pricesPending);
    expect(profile.initialCourseFees.length).toBe(5);
    for (const fee of profile.initialCourseFees) {
      expect(page.coursePriceLabel(fee)).withContext(fee.id).toBe('价格待学校确认');
    }
    const camps = profile.camps ?? [];
    expect(camps.filter(camp => camp.price === '营费待学校确认').length).toBe(2);
  });

  it('takes the study-abroad fees and the winter camp dates from the 2027 brochures', () => {
    const [winter, family, studyAbroad] = profile.camps ?? [];
    expect(winter.dates).toContain('4周第1期1/3–1/31、8周1/2–2/28、6周1/16–2/28、4周第2期1/31–2/28');
    expect(winter.until).toBe('2027-01-31');
    expect(family.dates).toContain('2、3、4、6、8或12周');
    expect(studyAbroad.facts[0].value).toBe('每3个月6,692、每6个月12,308、每年24,538美元');
  });

  it('uses only the Alabang photo folder and leaves out a classroom album', () => {
    expect(profile.gallery.albumCategories).not.toContain('教室');
    const sources = [
      ...profile.gallery.images.map(image => image.src),
      ...profile.roomProfiles.flatMap(room => [room.image, ...(room.gallery ?? [])]),
      ...(profile.camps ?? []).map(camp => camp.image ?? ''),
    ];
    for (const src of sources) expect(src).withContext(src).toMatch(/^assets\/pj-academy-alabang\/[a-z-]+\/[a-z0-9-]+\.jpg$/);
  });

  it('keeps the page free of contact details and absolute wording', () => {
    const text = JSON.stringify(profile.copy) + JSON.stringify(profile.faqs()) + JSON.stringify(profile.camps)
      + JSON.stringify(profile.pricesPending) + JSON.stringify(profile.snapshotCards) + JSON.stringify(profile.overviewFacts)
      + JSON.stringify(profile.courseDetailGuides) + JSON.stringify(profile.campusPracticalGuides)
      + JSON.stringify(profile.roomProfiles) + JSON.stringify(profile.basicInfo) + JSON.stringify(profile.initialCourseFees);
    for (const word of ['第一', '唯一', '首选', '最好', '最便宜', '保证', '100%', '台湾', 'http', '@', '微信号', '韩元', '3,100', 'KakaoTalk', 'BAND']) {
      expect(text).withContext(word).not.toContain(word);
    }
  });
});

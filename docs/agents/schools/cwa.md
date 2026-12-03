# School notes: cwa

Record new decisions about this page here; AGENTS.md holds only rules that apply to every task.

## Page (shared Philippine template since 2026-12-03)

`/philippines-study/cebu/curious-world-academy` renders `CwaSchoolPageComponent`
(`pages/philippines/curious-world-school/cwa-school-page.component.ts`) on the shared CIA template: compact layout,
three quote modes, 方案对比 and `layoutVersion: 2` quote images. The legacy `CuriousWorldSchoolComponent` and its
`cwa-2027-pricing.ts` were removed. Sources and open questions: `docs/cwa-source-2026-11-30.md`.

Files in `curious-world-school/`:

- `cwa-content-config.ts`: the content document (courses, rooms, local fees, long-term discount, returning-student
  rule, CALA 2027 peak, stay rules, quote-image copy). Prices come only from here: `applyPricingData` is a no-op and
  `CWA` is in `CONTENT_ONLY_PRICE_SCHOOL_CODES`. The school code is cast because CWA is not in the employee editors.
- `cwa-page-quote.ts`: `CwaPageStudent`, `CwaQuote`, `CwaPlanComparison` (pure, mini-program-ready).
- `cwa-page-content.ts`: page text, gallery, room videos, room profiles, dorm rules, timetable, course guides,
  holiday table, FAQ. `cwa-page-profile.ts`: the template profile.

## Prices and quote rules

- Courses: General English (ESL) 700, Test (IELTS/TOEFL/TOEIC), Business and Working Holiday 800 dollars per 4 weeks;
  Standard +0, Intensive +200, Super Intensive +300; Workcation Light 500 (3 one-to-one classes, low season only:
  April–June and September–January, the whole course must fall inside it). Rooms per 4 weeks: single 1,400, twin 900,
  triple 800, quad 700, three meals every day included. The 2026 and 2027 lists have the same course and room prices.
- 1/2/3 weeks are 45/65/85% of the 4-week price, 4+ weeks are proportional; the tier comes from each student's total
  course weeks. Long-term discount by total course weeks: 8+ 20, 12+ 40, 16+ 60, 20+ 80, 24+ 100 dollars. Registration
  150 dollars, waived for returning students.
- CALA 2027 summer: 60 dollars per unique overlapping study week, 2027/07/04–08/28, outside every discount.
- Local fees (pesos, shown apart from the dollar total): SSP 7,800 and SSP E-CARD 4,500 once; ACR I-CARD 4,500 with
  the first extension; 59-day visa extensions 5,130 / 11,530 / 16,960 / 21,390 cumulative from week 9; ID 500;
  electricity, water and cleaning per room week; pickup and deposit 1,500 once. Arrivals from 2027-01-03 pay
  900/400/700 a week and pickup 1,600 (2027 list); earlier arrivals pay 800/300/600 and 1,500 (2026 list), through
  `futureEffectiveStart`/`futureAmount`. Once no quote can start before 2027-01-03, the 2026 amounts can be dropped.
- A 30-day entry with a stay over 4 weeks blocks the quote (待学校确认: the school gives no 30-day extension fees).
  Student and long-term visas estimate SSP, ACR and extensions at 0 with a note.
- Parents' accommodation-only prices appear in the course guide and FAQ only (meals 待学校确认), not in the calculator.
- Textbooks: the first book is free; later books about 1,000–1,800 pesos (optional row, outside the total).

## Media (school Drive "CWA CN 中国", read 2026-12-03)

Every photo and video is the school's own (`public/assets/cwa/`): campus, facility, dining, class, rooms (single,
twin, triple, quad, two bathrooms) and three room videos (twin, triple, quad) cut and re-encoded on the Mac
(BT.709 colour; the HDR source turned green without it). Left out: the single-room video and single photos that show
a second bed, the promo films, photos with brand logos, panoramas, the welcome kit (no itemized inclusions), and the
router shots with Wi-Fi labels. The Cebu list card uses `assets/cwa/campus/building.jpg`. No peer-agency or
hotlinked images remain.

## Holiday table

2027 weekday holidays from the school's 2027 calendar (list page plus month grid). Aug 6 and Sep 9 appear only on the
month grid and are marked provisional; the Eid dates are pending. EDSA (Feb 25) is listed with 照常上课.

## Open questions (ask the school)

1. The off-season offer flyer (`low-season-offer.jpg`) is not on the page: its conditions, end date, stacking and
   2027 validity are unknown, and it says it may end at any time.
2. Visa extension fees for a 30-day entry visa.
3. Whether parents' accommodation-only prices include meals.
4. Whether Aug 6 and Sep 9 2027 are days without class; the 2027 Eid dates.
5. Whether the 2027 local fees go by arrival date (assumed) or by study week for a stay that crosses 2027-01-03.

Tests: `node node_modules/@angular/cli/bin/ng.js test --watch=false --browsers=ChromeHeadless --ts-config=tsconfig.cwa.spec.json --include=src/app/pages/philippines/curious-world-school/cwa-school-page.spec.ts --progress=false`
in the client directory (`course-price-years.spec.ts` also covers CWA).

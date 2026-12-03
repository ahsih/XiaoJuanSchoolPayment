# School notes: cwa

Record new decisions about this page here; AGENTS.md holds only rules that apply to every task.

## Page (legacy layout, 2027 prices since 2026-11-30)

`/philippines-study/cebu/curious-world-academy` renders `CuriousWorldSchoolComponent` in
`pages/philippines/curious-world-school/`. It is not on the shared Philippine template yet: it has its own quick quote,
no quote image and no 方案对比. Sources and open questions: `docs/cwa-source-2026-11-30.md`.

- Prices: the school's 2027 list (registrations from 2027-01-01), kept in the pure module `cwa-2027-pricing.ts`.
  Packages include the course, room and three meals every day. 1/2/3 weeks are 45/65/85% of the 4-week price, then
  4 weeks ÷ 4 × weeks less the long-term discount (8+ weeks 20, 12+ 40, 16+ 60, 20+ 80, 24 weeks 100 dollars). The
  calculator offers 1–24 weeks. Registration 150 dollars.
- 2027 summer surcharge (CALA): 60 dollars per overlapping study week, 2027/07/04–08/28, through
  `association-peak-surcharge.ts` (code `CWA`).
- Workcation Light: three one-to-one classes a day, low season only (April–June, September–January); other dates block
  its quote.
- Local fees (pesos, from 2027-01-03): computed for the selected weeks and shown apart from the dollar total. The
  school's table is for a 59-day entry; on a 30-day entry ACR is charged from week 5 and the extension says 待学校确认.
- Remaining issues not fixed in the 2026-11-30 price update: the page is not on the CIA template; several gallery and
  highlight photos are hotlinked from peer agencies and other sites (philippines-study.tw, world-study on
  storage.googleapis.com, ameba.jp, veraacademy.edu.vn, cloudfront), which rules 2 and 7 forbid; the Cebu list card
  uses the philippines-study.tw photo too; the quick-info card gives a student count (约200名).

Tests: `npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox --ts-config=tsconfig.cwa.spec.json --include=src/app/pages/philippines/curious-world-school/cwa-2027-pricing.spec.ts --progress=false`
in the client directory.

# School notes: pj

Record new decisions about this page here; AGENTS.md holds only rules that apply to every task.

## Page (shared Philippine template since 2026-12-04)

`/philippines-study/cebu/pj-academy` renders `PjSchoolPageComponent`
(`pages/philippines/pj-academy-school/pj-school-page.component.ts`) on the shared CIA template: compact layout,
three quote modes, 方案对比 and `layoutVersion: 2` quote images. Only the Cebu (Mactan Newtown) campus has a page; the
Manila Alabang campus is mentioned in the basic info. Sources and open questions: `docs/pj-academy-source-2026-12-04.md`.
The school's files are kept outside the repo in `~/Documents/学校资料/菲律宾/宿务/PJ Academy/` (see its `索引.md`).
Database name `菲律宾宿务PJ Academy语言学校` (insert-only `RegionalStartingPriceSeed`), workspace key `pj`
(not in the employee editors, `editable: false`).

Files in `pj-academy-school/`:

- `pj-content-config.ts`: the content document. The adult courses are whole packages with twin residence included:
  `tuition`/`tuition2027` is the 4-week package, `feeByWeeks` holds 3/8/12/16 weeks (and 4). Rooms are weekly
  supplements kept per 4 weeks (twin 0, single 280, Mercure 780). Registration 0 (included). The school code is cast
  because PJ is not in the employee editors. `PJ` is in `CONTENT_ONLY_PRICE_SCHOOL_CODES` and `course-price-years.spec.ts`.
- `pj-page-quote.ts`: `PjPageStudent` (one course row per quote; only 3/4/8/12/16 weeks; the 4-week row reads
  `tuition2027` so an edited price reaches the quote), `PjQuote` (registration line 套餐价已含注册费), `PjPlanComparison`.
  Utilities and the residence deposit count residence weeks only. Visa extensions beyond the school's two listed
  amounts block the quote (待学校确认).
- `pj-page-content.ts`: page text, gallery, room profiles (residence, Mercure, La Victoria for family camps without an
  adult rate), timetable (the family brochure's sample, 50-minute periods), course guides, holiday table, FAQ, the
  December offer card and the four camp cards. `pj-page-profile.ts`: the template profile.

Tests: `node node_modules/@angular/cli/bin/ng.js test --watch=false --browsers=ChromeHeadless --ts-config=tsconfig.pj.spec.json --include=src/app/pages/philippines/pj-academy-school/pj-school-page.spec.ts --progress=false`
in the client directory. The spec checks every package cell, the refused lengths, the school's 22,800-peso example,
a 12-week and a group quote by hand, the visa steps and the banned words.

## Decisions (2026-12-04)

- The calculator holds only the 2027 adult packages; family and junior camps are camp cards (all-in prices, fixed
  periods) after the quote.
- The December offer (start 2026-12-07, tuition 50%, two reviews and one interview video) is a card that hides on
  2026-12-07; the calculator does not apply it because the files give no tuition share.
- Winter family camp prices come from the "2027 Winter Camp Program" sheet (newer than the family brochure); the
  December off-season camp card (SY2026 table, 2/3/4 weeks) hides on 2026-12-20; the winter cards hide on 2027-02-08.
- Hotel room photos show two beds: labelled 客房示例, never as the single room.
- No inclusion lists (memory rule): the package note says only that twin residence and school meals are included.

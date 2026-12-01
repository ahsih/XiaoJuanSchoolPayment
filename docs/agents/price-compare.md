# Cross-school price comparison

Moved verbatim from AGENTS.md on 2026-11-26 to keep that file small. Record new decisions about this topic here; AGENTS.md holds only rules that apply to every task.

## Readable for students (user decision 2026-12-01)

Consultants send the image to students, who read it in WeChat on a phone, so:
- Local fees are an estimate: the row is 到校学杂费（预计）, each value reads 预计 … 比索, and the first note says they are only a reference, paid in cash (pesos) to the school on arrival at the actual amount, without pickup and refundable deposits. This holds for the table, the web list and both images.
- The long image's 01 overview has one line of amounts per school in columns (学校费用合计 with its renminbi estimate, 比最低价多 with 最低价 for the cheapest, 到校学杂费（预计）), then 课程, 课程安排 and 住宿 with their labels across the full width; its text is larger than the column image's (amounts 20–25px, details 15px), because the 1032px image shows at about a third of its width on a phone. Ten schools are about 4,500px long.
- The 课程安排 row (formerly 每日课程: classes are not held every day) is shown without opening anything.

## Up to ten schools (user decision 2026-12-01)

A student may compare up to ten schools (`maxSchools = 10`; unlimited was turned down because the list and image stop being readable and the image gets too long for WeChat). Two or three schools keep the side-by-side table and image unchanged. Seven to ten schools:
- the web shows a ranked list instead of the table (`.rank-list` in the page template): one line per school (school, course and room, school fee total with its difference, local fees), cheapest school fee first, each line opening to all its rows; on phones each line becomes a small card. The data comes from `planCompareSummaries` in `plan-compare-sheet.ts`, which shares `planCompareRanking` with the image;
- the image's 02 cards sit two per row (`PLAN_COMPARE_TWO_UP_FROM = 7` in the list renderer), so ten schools stay readable in one long image.

From four schools on:
- four to six: the web table keeps about 190px per school and scrolls sideways under a fixed label column (`.many-schools` in `school-compare-page.component.css`; the shared `plan-compare-table` component itself is unchanged, so the school pages' 方案对比 stay as they are);
- the image is a long list instead of columns (`components/plan-compare/plan-compare-list-renderer.ts`): 01 费用一览 with one line per school ranked by school fee (`PlanCompareColumn.sortValue`, in the currency of the 学校费用差价 row), 02 one card per school with every row, 03 notes. `QuoteImageDownloadButtonComponent` picks it when a sheet has more than `PLAN_COMPARE_MAX_COLUMNS` (3) plans; the school pages' 方案对比 never exceed three, so their images are unaffected (checked pixel for pixel on 2026-12-01 when the title card moved into `drawPlanCompareTitleCard`).
- Test: `school-compare-image.spec.ts` (ranking and the list image).

## Clark batch (2026-12-01)

Added the Clark schools on the shared template: CIP (`cip.ts`), HELP Clark (`help-clark.ts`), HANA (`hana.ts`) and WE Academy (`we.ts`). HANA quotes only 2026 arrivals until its 2027 prices exist, and the comparison sets `bigPromoChosen = false` as HANA's own 方案对比 does (standard prices, not the 付4周读8周 offer). EG, Talk and AELC are not on the shared template and are not compared.

## Baguio batch (2026-12-01)

Added the Baguio schools on the shared template the same way: MONOL Sparta (`monol-sparta.ts`, database prices through the pure `monol-sparta-database-prices.ts` its page also uses), A&J (`anj.ts`), BECI EOP, Sparta and City (`beci.ts`; City leaves out its two-person pair rooms, as its page's 方案对比 does for one person) and JIC Challenger and Premium (`jic.ts`). Wales and HELP Longlong are not on the shared template and are not compared.

## Cebu batch (2026-11-30)

The comparison now lists every Cebu school on the shared template except CIEC (a junior and family school; the comparison's goals are adult courses). The schools added on 2026-11-30 keep one source file each in `src/app/pages/school-compare/sources/` (campuses of one school share a file: `cella.ts`, `fella.ts`, `iu-icl.ts`, `qq.ts`, `winning.ts`) with its own spec next to it that checks the comparison against that school's page in the four standard scenarios. `compare-schools.ts` only imports them and lists them in `createCompareSchools()`. Each page profile sets `schoolCompareId`, so its quote links to the comparison (GITC only for the Cebu campus).
- `CompareSchoolSource.applyDatabasePrices` is for a page that still lays the database's 4-week prices over its defaults (only SMEAG Capital, through the pure `smeag-database-prices.ts` both use); the comparison page then also loads lessons, rooms and fees and applies them before the published revision, as the page does.
- `PhCompareSchoolOptions.ratesInPricing` hands the live rates to a school whose calculator reads them from its pricing object (Genius converts dollar-priced local fees to pesos).
- SMEAG Encanto lists only its adult courses and rooms (as its page's 方案对比 does) and quotes adults only outside its family seasons; QQ's meals are part of the school fee; Winning Ocean pauses in Nov–Dec 2026; IU/ICL and Philinter guarantee courses quote only at their fixed lengths. Each gives the page's own message.
- Tests: the command above, with `--include=src/app/pages/school-compare` for all sources.

## Cross-school price comparison (2026-11-20)

`/price-compare` (学校价格对比, menu 菲律宾游学 → 学校价格对比) puts two or three schools side by side for the same goal, room size, weeks, Sunday arrival and student conditions. The student picks a country, then two or three of its schools, listed by city (user decision 2026-11-20: nothing is preselected except the school a 和其他学校比一比 link came from; a picked school can always be removed, and the result shows once two are picked; schools picked in another country stay selected, so cross-country comparison works once a second country has schools). Comparable schools: Cebu CIA, EV, CPILS, CPI (CPILS and CPI added 2026-11-21; CPI's goals map to the nearest CPI course, with a note where CPI has no separate speaking course), CG Banilad and I.BREEZE; Baguio PINES and MONOL main campus (these four added 2026-11-30). Later phases are more Philippine schools, then other countries (Burlington), then the mini program. Files are in `src/app/pages/school-compare/`:

- `school-compare.ts`: pure core (no Angular/DOM). `CompareSchool` is the adapter contract; `SchoolPriceComparison` holds the selection, matches each school's course by goal (`COMPARE_GOALS`) and room by bed count (standard on-campus rooms first, then the cheapest), and builds one `PlanCompareSheet` for both the web table and the `plan-compare` image. A school without a matching course or room gets the nearest one plus a visible note.
- `ph-compare-school.ts`: adapter for schools on the shared Philippine template; it prices one student through the school's own student class (`CiaStudentQuote`, `EvPageStudent`, `CpilsPageStudent`, `CpiPageStudent`), so the comparison never has its own prices or rules.
- `compare-schools.ts`: one source per school (identity with city, goal-to-course map, database name, published-revision hook) and the catalogue order. Each starts from the same content defaults as its page, and the page loads a school's published revision once that school is picked, as the school page and mini program do. `contentPricing()` builds the pricing of a template school whose page takes prices only from its content document (CG Banilad, I.BREEZE, PINES, MONOL), with the extras each school's student class reads (`ibreezeContent`, `pinesCourses`/`pinesRooms`, `roomFees2027`). The comparison does not read the legacy database 4-week prices that the I.BREEZE page still applies before its revision; recheck if those rows are edited. MONOL is compared without pickup (its page starts with the group pickup in the local fees), because the sheet says local fees leave pickup out.
- `school-compare-page.component.*`: the page, with live Frankfurter rates through `connectQuoteRates`; image export is blocked without usable rates.

Rules: school fees and local fees stay separate rows and are never added together; the 学校费用差价 row compares school fees only (in 美元 when all schools charge in dollars, otherwise in renminbi). Every school is quoted as a new student. The comparison must equal each school page's own quote; `school-compare.spec.ts` checks that for several scenarios. To add a school: write its source in `compare-schools.ts`, add it to `createCompareSchools()`, extend the equality test, and set `schoolCompareId` in its page profile so its quote shows the 和其他学校比一比 link (a query with `from`, `course`, `room`, `weeks`, `start`). EV, CPILS, CPI, CG Banilad, I.BREEZE, PINES and MONOL link in; CIA has no link yet because its page is locked, but it can still be compared. The second equality test covers the four schools added on 2026-11-30: a plan a school cannot quote must show that school's own message, and every quotable plan must equal its page. CPILS's source applies the same course and room filters as its page (`cpilsVisibleCourses`, `cpilsRooms2027` in `cpils-pricing.ts`). Tests: `npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox --ts-config=tsconfig.school-compare.spec.json --include=src/app/pages/school-compare --progress=false`.

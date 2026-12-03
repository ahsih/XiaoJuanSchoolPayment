# School notes: bela

BELA E4U Academy (贝拉, Angeles City, Clark area). Record new decisions about this school here; AGENTS.md holds only rules that apply to every task.

## BELA page (2026-11-30)

`/philippines-study/clark/bela-e4u-academy` renders `BelaSchoolPageComponent` on the shared Philippine template (compact layout, `layoutVersion: 2` images). New page, built from the school's Drive folder; source record, worked-example check, decisions and open questions: `docs/bela-source-2026-11-30.md`.

Files in `pages/philippines/bela-school/`: `bela-content-config.ts` (prices, rooms, local fees, quote-image copy), `bela-page-content.ts` (page text, photos, video, schedule, holidays, FAQ), `bela-page-profile.ts`, `bela-page-quote.ts` (per-student calculation) and the component. There is no database school record or seed, so `applyPricingData` does nothing and prices come only from the content document; BELA is not in the employee editors, so the `BELA` code is cast (as for Clark WE) instead of being added to the locked CIA school-code list. Media: `public/assets/bela/` (JPEG photos by area, `videos/campus-film.mp4` with its poster).

Rules: prices are the school's list of 2026-10-22 (no year printed); registration 100 dollars per person (returning students free); no discount is calculated. Electricity and the utility fee are per person per 4 weeks by room size, prorated by the week. Junior courses need a minor in a twin, triple or quad room; a parent may stay without classes (no tuition, no SSP; E-CARD, ID, electricity and utility still charged), also only in those rooms. The deposit (3,000) is an optional row outside the total, once per family room.

User decisions on content (2026-11-30, after the layout review):

1. ACR I-CARD follows the general rule (with the first visa extension), not BELA's "from 8 weeks".
2. A parent who takes no class pays the 100-dollar registration too.
3. Prices are labelled as the school's 2026 prices, and 2027 arrivals keep them ("2027年入学沿用").
4. The school's offers are on the page as cards (`BELA_OFFERS`, `copy.offers`): the off-season room offer, "赢回学费" and the share reward, with the amounts and eligibility from the school's images and no end dates. The two rewards are paid by the school after arrival and stay out of the quote.
   Off-season dates (user decision, later on 2026-11-30): BELA's peak season is EV's peak-surcharge dates, every other week is 淡季. EV's only range is the CALA 2027 summer, 2027/07/04–08/28 (`BELA_PEAK_SEASONS`); a week touching it is a peak week. No peak surcharge is charged; peak weeks only lose the offer, shown on the calendar through `peakSeasonsWithoutSurcharge`. The quote (`BelaPageStudent.offSeason`) takes each off-season room week's share of the room's 4-week discount (single 150, twin 200, triple 250, quad 300 dollars), at the same price ratio as the room (a quarter per week from 4 weeks, 35 / 60 / 80 % below). A parent without classes gets none (school: 若家長未報名，折扣僅適用於其子女). Weeks from 2028-01-02 get no discount (`BELA_OFF_SEASON_UNTIL`), because no peak dates are known after 2027; add the next range to `BELA_PEAK_SEASONS` and move that date when EV's 2028 dates exist.
5. Visa extensions beyond the school's 20-week table repeat the last step (4,530 pesos) as an estimate; no stay is blocked any more. Steps: 4,830 / 6,000 / 4,530 / 4,530 on a 30-day entry, one step later on a 59-day entry.
6. 1–3 weeks are quoted: tuition at 35 / 60 / 80 % of 4 weeks (school list) and rooms at the same ratios as an estimate (`shortStayRows` says so); electricity and utility by the week.
7. TOEIC B follows the newest file that describes it (user: 按照最新文件写): the overview brochure (made 2026-11-05 04:46 UTC, three hours after the adult brochure) says reading and listening, as the family brochure does; the adult brochure's "two of four parts, chosen by the student" is not used.
8. The extra-class prices (8,000 / 6,000 / 12,000, junior after-school 20,000 pesos) are per 4 weeks for one class a day.
9. The adult courses (ESL Flexible / Standard / Intensive / Sparta, Business English) say 适合18岁以上 in their notes, as the overview brochure says; the quote does not block minors from them.
10. The 2027 winter camp poster (hotel folder: 2027/01/21–02/03, two weeks, ages 10–15, 20 places, hotel-suite upgrade, no price) stays off the page until the school gives a price.

Also from the overview brochure: TOEFL Junior is for ages 11–15, and the school provides laundry as well as room cleaning three times a week; both are on the page.

Not on the page until the school confirms: hotel prices (no season dates), junior camp dates and prices (including the 2027 winter camp). No BELA file names the off-season dates: every file in the school's Drive folder was checked on 2026-11-30, including the overview PDF and the hotel folder (text layers, OCR of every page, image and poster, and frames of the hotel videos).

Review: the user confirmed the layout on 2026-11-30; content decisions above.

Not yet done: the Clark city page (`clark-study`) does not list BELA; mini program sync waits for the user's layout and content review.

Tests: `npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox --ts-config=tsconfig.bela.spec.json --include=src/app/pages/philippines/bela-school/bela-school-page.spec.ts --progress=false` (needs Chrome; on 2026-11-30 the Mac had none, so the same checks were run against the quote module in Node and the spec was only type-checked).

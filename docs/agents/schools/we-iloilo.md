# School notes: we-iloilo

WE Academy in Iloilo (Jaro), not Clark WE Academy (`we.md`). Record new decisions about this school here; AGENTS.md holds only rules that apply to every task.

## Page on the shared template (2026-12-01)

`/philippines-study/iloilo/we-academy` renders `IloiloWeSchoolComponent` (`pages/philippines/iloilo-we-school/`) on the shared template (compact layout, `layoutVersion: 2` images); the old standalone page with hotlinked peer-agency photos is gone (user asked to update the page; moved onto the template per rule 1). Content code `WE-ILOILO`, profile `we-iloilo-page-profile.ts`, text and media lists `we-iloilo-page-content.ts`, prices and fees `we-iloilo-content-config.ts`, calculation `we-iloilo-page-quote.ts`. Prices come only from the content document (`applyPricingData` is a no-op; the database rows are the older seed). WE Iloilo is not in the employee editors.

Rules: 100-dollar registration, free for returning students (school: re-registration within one year). 1–3 weeks at 40/65/90% of the 4-week price, from 4 weeks proportional. IELTS at least 4 weeks; one official IELTS test per 8 IELTS weeks (shown as a note under the total, no amount). Guardian only with double or triple rooms. The family room is listed but blocked in the calculator until the school confirms occupancy and price basis. No offers or 思达启航 discount are calculated. Local fees: SSP 6,500 and E-CARD 4,500 once; visa extensions 5,130 / 6,300 / 4,400 (59-day visa from 6,300); maintenance 1,000, electricity 1,500 (estimate of 1,000–1,500) and water 500 per started 4 room weeks; books, deposit 2,000 and extra classes are optional rows. No ACR row (not on the school's list).

Sources and open questions: `docs/we-iloilo-source-2026-12-01.md`. Media: `public/assets/we-iloilo/` (website and brochure photos, videos from the school's official YouTube channel only: `campus-tour` (2020, Chinese subtitles), `zumba` (2023), `spelling-contest-2022` (cut, Chinese subtitles), `folk-dance-2020` (music only), `christmas-skit-2019` (Chinese subtitles) and `airport-pickup-2022` (Korean narration translated; price talk, a rescue truck hotline, the students' name sign and a VREW watermark cut, a taxi blurred). The channel is mostly the owner's personal vlogs; it has no post-COVID classroom or dorm video (checked 2026-12-01), so newer footage must come from the school.

Tests: `npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox --ts-config=tsconfig.we-iloilo.spec.json --include=src/app/pages/philippines/iloilo-we-school/iloilo-we-school.spec.ts --progress=false`.

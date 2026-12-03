# School notes: we-iloilo

WE Academy in Iloilo (Jaro), not Clark WE Academy (`we.md`). Record new decisions about this school here; AGENTS.md holds only rules that apply to every task.

## Page on the shared template (2026-12-01)

`/philippines-study/iloilo/we-academy` renders `IloiloWeSchoolComponent` (`pages/philippines/iloilo-we-school/`) on the shared template (compact layout, `layoutVersion: 2` images); the old standalone page with hotlinked peer-agency photos is gone (user asked to update the page; moved onto the template per rule 1). Content code `WE-ILOILO`, profile `we-iloilo-page-profile.ts`, text and media lists `we-iloilo-page-content.ts`, prices and fees `we-iloilo-content-config.ts`, calculation `we-iloilo-page-quote.ts`. Prices come only from the content document (`applyPricingData` is a no-op; the database rows are the older seed). WE Iloilo is not in the employee editors.

Rules: 100-dollar registration, free for returning students (school: re-registration within one year). 1–3 weeks at 40/65/90% of the 4-week price, from 4 weeks proportional. IELTS at least 4 weeks; one official IELTS test per 8 IELTS weeks (shown as a note under the total, no amount). Guardian only with double or triple rooms. The family room is charged per person at its 4-week rate and may take the guardian course (user 2026-12-02). Offers: see "Offers (user decisions 2026-12-02)". Local fees: SSP 7,500 (school notice, from 2026-09-01) and E-CARD 4,500 once; visa extensions 5,130 / 6,300 / 4,400 (59-day visa from 6,300); maintenance 1,000, electricity 1,500 (estimate of 1,000–1,500) and water 500 per started 4 dormitory weeks; books, deposit 2,000 and extra classes are optional rows. No ACR row (not on the school's list).

Sources and open questions: `docs/we-iloilo-source-2026-12-01.md`. Media: `public/assets/we-iloilo/` (website and brochure photos, videos from the school's official YouTube channel only: `campus-tour` (2020, Chinese subtitles), `zumba` (2023), `spelling-contest-2022` (cut, Chinese subtitles), `folk-dance-2020` (music only), `christmas-skit-2019` (Chinese subtitles) and `airport-pickup-2022` (Korean narration translated; price talk, a rescue truck hotline, the students' name sign and a VREW watermark cut, a taxi blurred). The channel is mostly the owner's personal vlogs; it has no post-COVID classroom or dorm video (checked 2026-12-01), so newer footage must come from the school.

## Decisions 2026-12-02

- **不住宿舍 in the calculator only** (user decision): the room `no-dorm` stays in the content rooms so the calculator offers it, while `weIloiloRoomRateGroups` (used by the profile and the component's `afterContentApplied`) leaves it out of the page's room price list. It adds the school's 25% of tuition as a payment line, and it has no meals, electricity or water. Maintenance still counts all stay weeks (user confirmed 2026-12-02). A quote that mixes dormitory and no-dorm weeks is blocked, and the guardian course still needs a double or triple room.
- **Airport pickup** (user and the English price list): pickup at Iloilo airport is free. Kalibo pickup costs 4,000 pesos for one person, or 2,000, 1,500 and 1,000 each for 2, 3 and 4+ people.
- **School answers in the partner chat**: students may extend after arrival without paying SSP and E-CARD again (added to the FAQ). A Saturday early arrival costs 1,000 pesos a night (added to the stay policy).
- **Partnership certificate**: shown in the profile's `authorization` block (`we-iloilo/sida-partnership-certificate.jpg`). Partnership since 2026-07-25.
- **Room copy**: says only that meals are included and that water, electricity and laundry are paid separately. The cleaning schedule was removed (user preference: don't itemize what a fee includes).
- **Not added**: refund lines from the English price list (a refund section is added only when the user asks).
- **IELTS test centre** (user): the official test takes place at whichever centre the student registers with. The page no longer names IDP (rule 2) and no longer says tests are in the school; it says only that an official computer-based test centre is next door (the school's video).
- **Mock tests**: the page shows no mock-test frequency for any course (user: the sources disagree, leave it out).
- **Laundry** (user): 150 pesos per 5 kg plus 30 pesos per extra kg, from both price lists, marked as a reference that the school charges on arrival.

## Offers (user decisions 2026-12-02)

- **思达启航折扣** (`we-iloilo-sida`): 10% of the listed course and room fees from 4 course weeks. It stacks with the school offer, and both are taken from the listed price (as on CPILS). It applies to every course, including ESL A and Guardian (user confirmed 2026-12-02).
- **School seasonal offers** (`ruleKind: 'we-season'`, `weIloiloSeasonWeeks`): counted per study week by the week's Monday, not by arrival. Each week gets a quarter of the 4-week amount, so 6 weeks get 6 × 62.5. They need 4 or more course weeks and exclude ESL A and Guardian.
  - `we-iloilo-off-season-2026`: 250 dollars from 2026-08-23. The school gave no end date; it covers weeks until the poster's first peak on 2026-12-28. The user will say when it ends.
  - `we-iloilo-first-peak-2027`: 200 dollars, 2026-12-28 to 2027-02-21, limited to 30 students. The user will say when the places are gone; then set `enabled: false`.
  - `we-iloilo-off-season-2027`: 250 dollars, 2027-02-22 to 2027-06-20.
  - `we-iloilo-second-peak-2027`: 150 dollars, 2027-06-21 to 2027-08-22.
- **Offer cards** (`WE_ILOILO_OFFERS`): each card hides itself the day after its last study week. The shared conditions are in the section intro.

Tests: `npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox --ts-config=tsconfig.we-iloilo.spec.json --include=src/app/pages/philippines/iloilo-we-school/iloilo-we-school.spec.ts --progress=false`.

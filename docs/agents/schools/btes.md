# School notes: btes

BTES English Academy (宿务). Record new decisions about this page here; AGENTS.md holds only rules that apply to every task.

## On the shared template (2026-11-30)

`/philippines-study/cebu/btes-english-academy` renders `BtesSchoolComponent` (class name kept, so the route table is
unchanged) on the shared Philippine template in CIA's compact layout with `layoutVersion: 2` quote and comparison
images. Files in `pages/philippines/btes-school/`: `btes-content-config.ts` (content document, code `BTES`,
`BTES_POLICY_VERSION` 1 replaces an older saved document's catalogue, local fees and quote settings once; BTES-only
settings live in `quoteSettings.btes`: walk-in weekly prices, allowed weeks, low-season periods and rates, the two
package periods, the 2027 package room supplements and the minor care fee), `btes-page-content.ts` (page text and
data), `btes-page-profile.ts`, `btes-page-quote.ts` and `btes-school.component.ts`. Prices come only from the content
document (`applyPricingData` is a no-op; `BTES` is in `CONTENT_ONLY_PRICE_SCHOOL_CODES`); `remaining-content-config.ts`
re-exports the document for the employee editors. The old `btes-pricing.ts`, `btes-student-quote.ts` and the old
component template are gone. Sources and open questions: `docs/btes-source-2026-11-30.md`.

- Prices: the 2026 list (no 2027 list yet; 2027 stays use it, user decision 2026-11-30, and the page says 以学校确认为准). 1/2/3 weeks are the
  four-week price × 0.40/0.65/0.85 rounded to whole dollars, then ÷ 4 × weeks from four weeks; the tier comes from
  the student's total course weeks. Walk-in (走读, room option `walk-in`) charges the weekly walk-in tuition and no room,
  water, maintenance or electricity; walk-in and campus rooms cannot be mixed in one quote. Business, TOEIC and IELTS 4 weeks and
  more; Business has no maximum (user decision 2026-11-30: the brochure sets none; the price list's N/A at 16 and 24
  weeks is not applied); Junior (5–9) and Parents never with a single room; Junior only for minors, Parents only
  for adults.
- Offers: low season 2026/08/23–2027/01/16 (whole stay inside): 3 weeks 25%, 4+ weeks 30%, three or more students of
  the same group quote with the same arrival and departure 40%, never added together; then 思达启航95折 on the course
  and room left. Registration, the minor care fee, the peak surcharge and peso fees are not discounted.
- Packages: ALL IN ONE 2026 (1,000 dollars, 4 weeks, quad only, inside 2026/08/23–2027/01/16; registration, SSP, SSP
  E-CARD, ID, water, maintenance and books included, electricity charged) and the 2027 ESL 全方位课程 (1,250 dollars,
  4 weeks inside 2027/02/07–06/12 or 2027/08/29–2028/01/15; quad, or twin +150 / single +350; upgrades Speak More 1,410,
  Talkative 1,510, IELTS 1,490 as separate course rows; registration and every arrival fee but visa extension and ACR
  included). Packages get no 95折, cannot be mixed with other rows, and leave the course list, the offer card and the
  quote after their last Sunday arrival (`BTES_PACKAGE_HIDE_FROM`).
- 2027 peak (CALA) 2027/07/04–08/28: 60 dollars per unique study week through `association-peak-surcharge.ts`.
- Minors: 8–17 without a parent pay 100 dollars per started 4 course weeks (extra choice 家长是否同行); 5–7 must come
  with a guardian.
- Local fees: visa 5,130 / 6,400 / 4,430 each from the first extension of either entry visa; ACR 4,000 with the first
  extension; SSP 7,800 (twice past six months) and ECC 700 past six months; SSP E-CARD 4,500; ID 300; books per course
  type 1,000/1,400/1,700/2,000 for the first four weeks; water 300, maintenance 500 and electricity 500/400/300/200
  (by room) per campus week. Deposit 2,000, pickup and send-off are outside the total.
- Camps: the 2027 winter (7 and 14 days) and summer (2 and 4 weeks) camps are cards in the template's optional camps
  section (`profile.camps`, user decision 2026-11-30), outside the quote; each hides from its first day. The summer camp
  includes the SSP (user, 2026-11-30).
- Media: 59 photos and 2 videos in `public/assets/btes/`; the 2026 clip opens the hero album so its school-gate frame is
  the cover (user request 2026-11-30), the campus tour follows (see the source record for what was cut or left out). The old
  `public/assets/philippines/btes/*.webp` stay because the quote-image editor and city pages may use them.
- User decisions 2026-11-30: 2027 stays use the 2026 prices; both packages stay four weeks only; 思达启航95折 stays on
  top of the low-season discount and the packages get none; Business has no maximum; the summer camp includes the SSP.
- Mini program (user request 2026-12-04): native page `btes` (`btes-school/btes-mini-program.ts`, shared template builder) and quote engine `'btes'` in `mini-program/template-quote-schools.ts`, which mirrors `afterContentApplied` (the document's `quoteSettings.btes`, ended packages off the course list by today's date; the price list hides walk-in). The camps section is exported as a `packages` section through the builder's `extraSections`; a camp leaves it from the first website build on or after its first day. `template-quote-schools.spec.ts` compares four BTES plans, a published revision and a three-student group with the page. A mini program version opens it natively only once it bundles the `'btes'` engine (search-index `schoolPages`).

Tests: `npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox --ts-config=tsconfig.btes.spec.json --include=src/app/pages/philippines/btes-school/btes-school-page.spec.ts --progress=false`.
Never publish BTES phone, e-mail, social handle, address, bank account or QR code on the page.

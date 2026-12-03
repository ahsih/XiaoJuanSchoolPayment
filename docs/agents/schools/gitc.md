# School notes: gitc

GITC College (Green International Technological College): the Iloilo campus page and the Cebu campus page share this record. Record new decisions about this school here; AGENTS.md holds only rules that apply to every task.

## Two campus pages on the template (2026-11-30)

`/philippines-study/iloilo/gitc-college-international-language-center` renders `GitcIloiloSchoolComponent` and `/philippines-study/cebu/gitc-college-cebu-campus` renders `GitcCebuSchoolComponent`, both on the shared Philippine template (compact layout, `layoutVersion: 2` quote and 方案对比 images) through the abstract `GitcSchoolPageComponent` (`gitc-school-page.ts`), which only takes a campus. The old hand-written `GitcSchoolComponent`, which hotlinked another agency's photos and had outdated prices, was deleted. Files in `pages/philippines/gitc-school/`: `gitc-content-config.ts` (one content document per campus, codes `GITC-ILOILO` / `GITC-CEBU`, cast because the shared code list is in the locked CIA folder), `gitc-page-content.ts` (all text and data, per campus), `gitc-media.ts` (photos and videos), `gitc-page-profile.ts`, `gitc-page-quote.ts` and `gitc-school-pages.spec.ts` (`tsconfig.gitc.spec.json`). GITC is not in the employee editors; prices are compiled only and `applyPricingData` is a no-op (the regional seed's 2025 starting price is unchanged). The Cebu campus has no database record.

Sources and open questions: `docs/gitc-source-2026-11-30.md` (school's Google Drive folder from the user; the user said to follow the school's own files).

Quote rules:
- Two price lists: first arrival before Sunday 2027-02-14 pays the current list for the whole stay, from 2027-02-14 the list "From 15 Feb 2027". Documents hold the 2027 price in `tuition`/`fee` and the current one in `tuitionBefore2027`/`feeBefore2027` (GITC-only fields). The course list and room cards show the 2027 prices, because the class lines describe the 2027 courses; until 2027-02-14 the opened course (row 2027/02/14前入学) and a line under each room group also give the current price (`gitcListsCurrentPrices`). Decided 2026-11-30 after the preview showed the current guarantee price beside the 2027 class line.
- Registration 100 (returning students free). Four weeks and longer pro rata; 1–3-week stays are not quoted because GITC gives short ratios for tuition only (open question).
- IELTS / TOEIC guarantee: 12, 16, 20 or 24 weeks. At Iloilo, guarantee rows starting from 2027-02-14 must start on the Sunday before a third Monday (`gitcGuaranteeArrivals`); Cebu has no intake rule.
- Extra 1:1 class: 150 dollars per class a day per 4 course weeks (quote choice 加购一对一课).
- No 思达启航 discount for now (asked the user on 2026-11-30, no answer yet); GITC's agency terms (commission, discount cap, payment schedule) are never published.
- Local fees: pickup, facility (per 4-week block with 40/75/90% remainders on the current table, by the week from 2027), Cebu on-campus water and electricity 7,000 per 4 weeks (待学校确认), SSP, SSP I-Card, ACR with the first extension, extensions 4,170/5,410/3,440… (59-day visa from 5,410), student ID; deposit and textbooks outside the total.

Cebu's on-campus rooms are capsule beds (单人胶囊床位, standard or larger) with shared showers and lockers, never written as 单人房; the sauna is not mentioned (school photos show it out of order). Media notes and the held-back videos (Ms. Odette's greeting, a student's IELTS feedback, both unheard) are in the source record.

Content rules: the cash reward is shown only as the school's examples (IELTS 4.5→7.0, 2.5 × 200 = 500 dollars; TOEIC 400→900, 100 points × 5 = 500 dollars), user decision 2026-11-30; it and the 4-hour evening study belong to Iloilo's program from the 2027-02-15 intake. Never write the school's "100%", "No.1" or "best teacher" claims; Ms. Odette is named only as the school's IELTS/TOEIC adviser with the school's own description. Cebu sends students who want to push IELTS/TOEIC scores to Iloilo (school's statement). Never publish the school's phone, email, WhatsApp, website, addresses or the permit documents themselves.

Tests: `npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox --ts-config=tsconfig.gitc.spec.json --include=src/app/pages/philippines/gitc-school/gitc-school-pages.spec.ts --progress=false`.

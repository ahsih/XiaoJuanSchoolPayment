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
  Utilities and the residence deposit count residence weeks only. The school lists two visa extensions (4,900 and
  7,800); the third is 4,440 pesos, an estimate taken from the other Cebu schools (user decision 2026-12-04: 后面的续签
  费用参考其他学校的; CPILS, CBOA, ELSA and CPI charge 4,440). Stays are at most 16 weeks, so no quote needs a fourth;
  a step beyond the listed amounts would still block the quote. A dated percentage promotion in the content document
  (the December offer) discounts tuition and room together and never the local fees.
- `pj-page-content.ts`: page text, gallery, room profiles (residence, Mercure, La Victoria for family camps without an
  adult rate), timetable (the family brochure's sample, 50-minute periods), course guides, holiday table, FAQ, the
  December offer card, the four camp cards and `PJ_VIDEO_TABS`. `pj-page-profile.ts`: the template profile.

Tests: `node node_modules/@angular/cli/bin/ng.js test --watch=false --browsers=ChromeHeadless --ts-config=tsconfig.pj.spec.json --include=src/app/pages/philippines/pj-academy-school/pj-school-page.spec.ts --progress=false`
in the client directory. The spec checks every package cell, the refused lengths, the school's 22,800-peso example,
a 12-week and a group quote by hand, the visa steps (third extension 4,440), the December offer, the video list and
the banned words.

## Decisions (2026-12-04)

- The calculator holds only the 2027 adult packages; family and junior camps are camp cards (all-in prices, fixed
  periods) after the quote.
- The December offer ("Start December 07, 2026 AND get 50% discount on Tuition Fee", two reviews on the school's
  platform and at least one interview video). No file splits the packages into tuition, so the user decided on
  2026-12-04 (整个套餐价5折) that it halves the whole package price: course and room, never the local fees; family
  camps get half the camp fee. In the content document it is the percentage promotion `december-2026-half` for the
  arrival Sunday 2026-12-06; the card hides on 2026-12-07. The FAQ entry and the December camp card's line about it
  were removed so nothing about it stays on the page after that date.
- Winter family camp prices come from the "2027 Winter Camp Program" sheet (newer than the family brochure); the
  December off-season camp card (SY2026 table, 2/3/4 weeks) hides on 2026-12-20; the winter cards hide on 2027-02-08.
- Hotel room photos show two beds: labelled 客房示例, never as the single room.
- No inclusion lists (memory rule): the package note says only that twin residence and school meals are included.

## Videos (2026-12-04)

The five files of the Drive folder `Introductory Video` are on the page (user: 加上去吧), whole and with their own
sound, in `public/assets/pj-academy/videos/` (H.264 about 1.2 Mbps, 720p, poster beside each):

- `campus-tour` (Cebu Campus Introduction, 3:26, vertical): finished school film with burned-in English captions.
  Chinese subtitles sit in one fixed spot under them. A QR code at the left edge around 72 s is mosaicked.
- `newtown-walk` (Accommodation & Amenities 2, 7:25): narrated walk from the Newtown gate to the school, Korea on the
  Plate and the residences, without captions; the narration was transcribed on the Mac (SpeechTranscriber) and
  translated. Shop posters along the way carry phone numbers, e-mail, Viber and a QR code: 32 tracks are mosaicked.
  Absolute lines were softened in translation ("the biggest advantage" → 一大优点, "perfect" → 理想).
- `residence-tour` (Accommodation & Amenities, 3:48): finished film with English captions at the bottom; Chinese
  subtitles sit just above them. The group's own Mactan International Clinic is shown and kept (not a peer agency).
- `kinder-class-1`, `kinder-class-2` (0:30, 0:51, vertical): We-Kids classes for 3-7-year-olds at the Cebu campus
  (the same rooms as in the campus tour), background music and a song only, so no subtitles. They were iPhone HDR
  (HLG) clips and are converted to standard Rec.709.

Every frame was OCR-scanned every 0.2 s for phone numbers, e-mail, web addresses and QR codes; the hits outside the
Newtown walk were menu prices, poster dates and machine buttons. The 12 KakaoTalk clips in `Facilities & Camp
Photos/Cebu Campus/Academy Facilities/Mactan Newtown Videos` are not used.

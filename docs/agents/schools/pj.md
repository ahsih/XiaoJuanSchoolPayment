# School notes: pj

Record new decisions about this page here; AGENTS.md holds only rules that apply to every task.

## Page (shared Philippine template since 2026-12-04)

`/philippines-study/cebu/pj-academy` renders `PjSchoolPageComponent`
(`pages/philippines/pj-academy-school/pj-school-page.component.ts`) on the shared CIA template: compact layout,
three quote modes, 方案对比 and `layoutVersion: 2` quote images. Only the Cebu (Mactan Newtown) campus has a page; the
Manila Alabang campus has its own page since 2026-12-05 (see "Alabang page" below). Sources and open questions: `docs/pj-academy-source-2026-12-04.md`.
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

## Alabang page (2026-12-05)

`/philippines-study/manila/pj-academy-alabang` renders `PjAlabangSchoolPageComponent`
(`pages/philippines/pj-alabang-school/`) on the shared template, compact layout. It is listed in the Manila menu, the
Manila city page's school cards, the 菲律宾游学 hub thumbnails, SEO (`quote: false`), the sitemap and the prerender
list. Code `PJA`, preview prefix `pj-alabang`, name `菲律宾马尼拉PJ Academy Alabang校区` (no database record, nothing
seeded; the lookup finds nothing and the page uses its compiled content).

- Alabang sells camps and study abroad, no adult courses. The school's 2027 files give the junior camp only in Korean
  won and the family programme only as "contact us"; dollar prices exist only in the SY2026 agency file. User decision
  2026-12-05: no camp prices on the page (先不写营价，待学校确认). The profile's `pricesPending` notice replaces the
  quote and local fees; course lines show 价格待学校确认 and room cards 含在营费里. Every amount in
  `pj-alabang-content-config.ts` is 0. The template still needs a quote object: the Cebu `PjQuote`/`PjPageStudent`
  fill the slot and are never shown. When the school sends 2027 dollar prices, add them to the camp cards (or build a
  calculator) and drop `pricesPending`.
- User decision 2026-12-05 (放上去): the long-term study abroad (homestay, local or international school) is a card
  with the 2027 Study Abroad brochure's per-person fees (6,692 / 12,308 / 24,538 dollars per 3 / 6 / 12 months).
- Camp cards: 2027 winter junior camp (the brochure's four sessions, as the Korean group's departure and return days;
  hides on 2027-01-31), family programme (2/3/4/6/8/12 weeks, Azumi hotel, lunch and dinner, no hotel breakfast),
  study abroad.
- Courses: junior camp 4 h 1:1 + 2 h small group; family children follow the junior curriculum; KET/PET and IELTS
  4 one-to-one + 3 group periods with a Monday mock test; parents' course 2 h 1:1 + 1 h group, not in the family fee.
- Photos (18, `public/assets/pj-academy-alabang/`): the 2025 photos of the current homestay from the Drive folder
  `Alabang Accommodation` (the brochure's homestay photos are 2019 archive pictures of another house), village
  facilities, two meal photos, the reception from the brochure cover (1083 px, not upscaled) and the Azumi rooftop
  (same deck as the brochure's "Rooftop infinity pool"). Left out: every camp photo with children, hotel room and
  bathroom photos and a bunk room from the same 2024 set (room type uncertain), a street photo. No classroom album:
  the classroom photos all show children, and the brochure's empty-classroom pictures are only 455 px wide.
- No videos: the five introductory videos are of the Cebu campus.
- Holiday table: PJ's 2027 Academy Holiday Calendar (shared with Cebu, `PJ_HOLIDAY_CALENDARS`); the file names no
  campus.
- Not on the page: KRW prices, pupil and graduate counts, the director's CV, NAVER BAND/KakaoTalk names, Korean
  curriculum math (only as the timetable's period 8 example), named local schools and their tuition.

Tests: `node node_modules/@angular/cli/bin/ng.js test --watch=false --browsers=ChromeHeadless --ts-config=tsconfig.pj-alabang.spec.json --include=src/app/pages/philippines/pj-alabang-school/pj-alabang-school-page.spec.ts --progress=false`
in the client directory: no camp price or calculator, the study-abroad fees and winter dates, photo paths, banned words.

# School notes: cwa

Record new decisions about this page here; AGENTS.md holds only rules that apply to every task.

## Page (shared Philippine template since 2026-12-03)

`/philippines-study/cebu/curious-world-academy` renders `CwaSchoolPageComponent`
(`pages/philippines/curious-world-school/cwa-school-page.component.ts`) on the shared CIA template: compact layout,
three quote modes, 方案对比 and `layoutVersion: 2` quote images. The legacy `CuriousWorldSchoolComponent` and its
`cwa-2027-pricing.ts` were removed. Sources and open questions: `docs/cwa-source-2026-11-30.md`.

Files in `curious-world-school/`:

- `cwa-content-config.ts`: the content document (courses, rooms, local fees, long-term discount, returning-student
  rule, CALA 2027 peak, stay rules, quote-image copy). Prices come only from here: `applyPricingData` is a no-op and
  `CWA` is in `CONTENT_ONLY_PRICE_SCHOOL_CODES`. The school code is cast because CWA is not in the employee editors.
- `cwa-page-quote.ts`: `CwaPageStudent`, `CwaQuote`, `CwaPlanComparison` (pure, mini-program-ready).
- `cwa-page-content.ts`: page text, gallery, room videos, room profiles, dorm rules, timetable, course guides,
  holiday table, FAQ. `cwa-page-profile.ts`: the template profile.

## Prices and quote rules

- Courses: General English (ESL) 700, Test (IELTS/TOEFL/TOEIC), Business and Working Holiday 800 dollars per 4 weeks;
  Standard +0, Intensive +200, Super Intensive +300; Workcation Light 500 (3 one-to-one classes, low season only:
  April–June and September–January, the whole course must fall inside it). Rooms per 4 weeks: single 1,400, twin 900,
  triple 800, quad 700, three meals every day included. The 2026 and 2027 lists have the same course and room prices.
- 1/2/3 weeks are 45/65/85% of the 4-week price, 4+ weeks are proportional; the tier comes from each student's total
  course weeks. Long-term discount by total course weeks: 8+ 20, 12+ 40, 16+ 60, 20+ 80, 24+ 100 dollars. Registration
  150 dollars, waived for returning students.
- CALA 2027 summer: 60 dollars per unique overlapping study week, 2027/07/04–08/28, outside every discount.
- Local fees (pesos, shown apart from the dollar total): SSP 7,800 and SSP E-CARD 4,500 once; ACR I-CARD 4,500 with
  the first extension; 59-day visa extensions 5,130 / 11,530 / 16,960 / 21,390 cumulative from week 9; ID 500;
  electricity, water and cleaning per room week; pickup and deposit 1,500 once. Arrivals from 2027-01-03 pay
  900/400/700 a week and pickup 1,600 (2027 list); earlier arrivals pay 800/300/600 and 1,500 (2026 list), through
  `futureEffectiveStart`/`futureAmount`. Once no quote can start before 2027-01-03, the 2026 amounts can be dropped.
- 30-day entry (user decision 2026-12-03, the cross-school rule): ACR and the first extension from week 5; the
  first extension to 59 days is the usual Cebu fee of about 5,130 pesos, then the school's 59-day steps
  (`CWA_VISA_RATES_30`: 5,130 / 5,130 / 6,400 / 5,430 / 4,430). Student and long-term visas estimate SSP, ACR and
  extensions at 0 with a note.
- Local fees go by arrival date (user decision 2026-12-03), also for a stay that crosses 2027-01-03.
- Parents may book accommodation only at the room prices, three meals included (user decision 2026-12-03). It is in
  the course guide, room note and FAQ, not in the calculator (a parent's registration and local fees are unknown).
- Off-season offer (school flyer 全年度淡季优惠; user decision 2026-12-03): by total course weeks, highest tier
  reached: 4 weeks 300, 8 weeks 650, 12 weeks 1,000, 16 weeks 1,350, 20 weeks 1,700, 24 weeks 2,050 dollars; from 8
  weeks registration is also waived; 5 online lessons after graduation (school's gift, not priced). It stacks with
  the long-term discount and runs through 2027. No offer for courses starting in the peak, which follows CPILS's 2027
  offer blackout (classes starting 2027-05-31 to 08-29, Sunday arrivals 2027-05-30 to 08-22). Two promotion rules
  (`CWA_OFF_SEASON_RULE_IDS`, arrival up to 2027-05-29 and 2027-08-29 to 12-31) and an offer card in
  `CWA_OFFERS` that hides from 2027-12-27. The flyer says the school may end the offer early; the offers note says
  so. Ask the user whether it continues in 2028 before that date.
- Textbooks: the first book is free; later books about 1,000–1,800 pesos (optional row, outside the total).

## Media (school Drive "CWA CN 中国", read 2026-12-03)

Every photo and video is the school's own (`public/assets/cwa/`): campus, facility, dining, class, rooms (single,
twin, triple, quad, two bathrooms) and three room videos (twin, triple, quad) cut and re-encoded on the Mac
(BT.709 colour; the HDR source turned green without it). Left out: the single-room video and single photos that show
a second bed, the promo films, photos with brand logos, panoramas, the welcome kit (no itemized inclusions), and the
router shots with Wi-Fi labels. The Cebu list card uses `assets/cwa/campus/building.jpg`. No peer-agency or
hotlinked images remain.

Campus tour (added 2026-12-03, user rule the same day: videos only from the school's own official account, never
agencies or other channels): `public/assets/cwa/videos/campus-tour.mp4` (2:37, 720p, 30 fps, about 1.2 Mbps) with
`poster-campus-tour.jpg`, from the school's YouTube channel `@cwaschool` ("Curious World Academy Campus Tour", about
2026-07), shown first in the hero album under 校园视频 (`CWA_CAMPUS_TOUR`). A finished school video, so it is kept
whole with the teacher's narration and the school's own "200 School capacity" card. Mosaicked: the room's Wi-Fi name
and password label (61.1–64.05 s), a student's name on a room-key tag at the front desk (32.44–34.75 s) and a clinic
company's posters with QR codes on the clinic door (three shots, 132.56–154.95 s). The burned-in English captions are
softly blurred and one fixed line of Chinese subtitles sits in their place (the English line leaves no room below it,
and the place labels such as MAIN LOBBY and CLINIC take the space above it). Made on the Mac with yt-dlp (formats 299 +
140) and the Swift AVFoundation renderer described in the mac-video-tools memory; the cue list and mosaic boxes were
kept in the session scratchpad only.

Other official videos not used yet: the school's student interviews (foreign languages; the 中国台湾 interview needs a
flag check), a yoga class, a drone clip, short room clips and the Shorts series (the school's Drive folder 视频指南 holds
Chinese versions of those Shorts, `1cn`–`6cn`, `8cn`, `10cn`). Not usable: "Korean Partners Visit", "x Superkid" (a
Taiwanese agency), the school-corporation interviews and every peer-agency video.

## Holiday table

The school's 2027 calendar (list page plus month grid), listed as the school wrote it (user decision 2026-12-03:
"按照学校的表格如实列出来，不需要更改内容"): every named day on the list page in Chinese, weekend days included;
EDSA (Feb 25) shown as the school's special working day (yellow); Aug 6 and Sep 9, circled on the month grid without a
name, as 学校假日; the two Eid days (TBA) only in the footnote. Do not drop, rename or reinterpret the school's days.

## Open questions

None at present (the five questions of 2026-12-03 were answered by the user the same day; see above).

Tests: `node node_modules/@angular/cli/bin/ng.js test --watch=false --browsers=ChromeHeadless --ts-config=tsconfig.cwa.spec.json --include=src/app/pages/philippines/curious-world-school/cwa-school-page.spec.ts --progress=false`
in the client directory (`course-price-years.spec.ts` also covers CWA).

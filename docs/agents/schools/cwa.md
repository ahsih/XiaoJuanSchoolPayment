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

Official videos (added 2026-12-04, user request 2026-12-03 "没用的官方视频也用吧"): the rest of the school's own
videos, listed in `CWA_OFFICIAL_VIDEOS` (`cwa-page-content.ts`, each entry names its YouTube id or Drive file) and
grouped in the hero album as 校园视频 (after the campus tour), 课程视频, 访谈视频 and 活动视频. Files:
`public/assets/cwa/videos/<slug>.mp4` + `poster-<slug>.jpg`, 720p (vertical Shorts 720x1280), 30 fps, about 1.0 Mbps
for interviews, 1.2 Mbps for Shorts and 1.5 Mbps for moving-camera films, original sound kept, nothing cut.
- Sources: the school's YouTube channel `@cwaschool` (downloaded with yt-dlp) and the eight Chinese versions of its
  Shorts in the school's Drive folder 视频指南 (`1cn`–`6cn`, `8cn`, `10cn`), which replace the YouTube copies of the same
  Shorts. The Drive Shorts keep the school's own Chinese subtitles (a few typos such as 钱来接你 and 香型车, and dated
  lines such as 才运营了一年, cannot be changed).
- Subtitles: Chinese replaces the school's burned-in captions in their place (soft blur band, one fixed spot per video;
  Shorts in the middle like the school's Chinese versions, interviews at the bottom); videos without captions get one
  fixed bottom line from YouTube's automatic captions (ja, vi, ar, de, ru). Students appear by first name only; Taiwan
  is 中国台湾; a speaker's absolute words are rendered without 最好/第一/100%; other schools named in speech become
  别的学校.
- Covered: other schools' pickup signs at the airport (CELLA, SMEAG), the stand sign and paper bags of a Japanese
  high school's Cebu ESL centre (柳川高等学校 セブESLセンター) in the CWA lobby, QR codes on notice boards, a tour operator's boat branding, the IDP logo on
  an IELTS paper, a hotel brand's amenity pouch and URL in the welcome set, router labels with Wi-Fi passwords,
  students' names on certificates, test sheets and name labels, a video-editing app logo, globe maps without China's
  full territory (blurred).
- Left out: the native-teacher class advert XM_JYm3JAEE (pass-rate and rating claims, sales message), the
  student-health Short 1AzDtNei664 (a clinic company's promotion, possibly filmed outside Cebu), wWejpYvS3Uw and
  Rv7AU2bKvDs (rooms before the renovation), h-If_v_LCxw (filmed at another venue), uploads from before the July 2024
  move, older versions of the intro film, the single-and-family-room clip, the typhoon clip, the whale
  shark Short `9cn`, "Korean Partners Visit", "x Superkid" (a Taiwanese agency), the school-corporation interviews and
  every peer-agency video.
- User decisions 2026-12-04:
  - Meals: the school confirmed three meals every day. The intro film's presenter (filmed earlier) says weekends and
    holidays have breakfast only; that Chinese line (2:13–2:17) now reads 周六、周日和节假日也提供三餐。, matching the
    school's own ※ note shown under it.
  - The 中国台湾 student interview (R7NEPa6_UbY, rated the school 7.5/10, said it suits intermediate learners more than
    beginners) is taken down.
  - Students saying their full name aloud is fine: they published it with the school, so they agreed to it being
    online. Captions and Chinese subtitles still show first names only.
  - Trimmed to what helps a student decide (user request: keep videos that help a sale and the school's environment;
    the interviews are of poor quality). All 校园 and 课程 videos stay. 访谈 keeps six: Kazuki (one-week stay, teachers
    prepare material for each level, classrooms and rooms in one building), Irene (teachers simplify words and teach
    what she asks for), the Japanese student on clean rooms, cleaning service and safety, Nuri (safety at night, what
    to bring, food nearby, internet and the generator), Orgil (6 one-to-one + 1 group + 1 special class a day, career
    use) and Quynh (ESL and IELTS, weekly mock test, weekly cleaning and sheets, three meals). 活动 keeps the Friday
    certificate ceremony, the Christmas party and pool-side yoga. Removed (files deleted): the other 16 interviews
    (repetitive or rambling pool-side Q&A, long ones up to 7 minutes, the Italian, Saudi, 中国台湾 and Vietnam/Japan
    Shorts) and six activity videos (Independence Day lunch, two more graduation films, Halloween, the Vietnamese
    Mid-Autumn event and Saudi National Day). Bring one back only if the user asks.

## Holiday table

The school's 2027 calendar (list page plus month grid), listed as the school wrote it (user decision 2026-12-03:
"按照学校的表格如实列出来，不需要更改内容"): every named day on the list page in Chinese, weekend days included;
EDSA (Feb 25) shown as the school's special working day (yellow); Aug 6 and Sep 9, circled on the month grid without a
name, as 学校假日; the two Eid days (TBA) only in the footnote. Do not drop, rename or reinterpret the school's days.

## Open questions

None at present (the five questions of 2026-12-03 were answered by the user the same day; see above).

Tests: `node node_modules/@angular/cli/bin/ng.js test --watch=false --browsers=ChromeHeadless --ts-config=tsconfig.cwa.spec.json --include=src/app/pages/philippines/curious-world-school/cwa-school-page.spec.ts --progress=false`
in the client directory (`course-price-years.spec.ts` also covers CWA).

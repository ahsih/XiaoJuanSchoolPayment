# School notes: talk

Record new decisions about this page here; AGENTS.md holds only rules that apply to every task.

## Page (shared Philippine template since 2026-12-03)

`/philippines-study/clark/talk-academy` renders `TalkSchoolPageComponent`
(`pages/philippines/clark-talk-school/talk-school-page.component.ts`) on the shared CIA template: compact layout,
three quote modes, 方案对比 and `layoutVersion: 2` quote images. The legacy `ClarkTalkSchoolComponent` (hotlinked
images from the school's website, no calculator) was removed. Sources and open questions:
`docs/talk-sources-2026-12-03.md`. The school's downloaded files are kept outside the repo in
`~/Documents/学校资料/菲律宾/克拉克/TALK/` (see its `索引.md`).

Files in `clark-talk-school/`:

- `talk-content-config.ts`: the content document (courses, rooms, local fees, returning-student rule, stay rules,
  quote-image copy). Prices come only from here: `applyPricingData` is a no-op and `TALK` is in
  `CONTENT_ONLY_PRICE_SCHOOL_CODES` and in `course-price-years.spec.ts`. The school code is cast because TALK is not
  in the employee editors.
- `talk-page-quote.ts`: `TalkPageStudent`, `TalkQuote` (adds the family-room sharing check across students),
  `TalkPlanComparison` (pure, mini-program-ready).
- `talk-page-content.ts`: page text, gallery, room profiles, dorm notes, timetable, course guides, holiday table, FAQ.
  `talk-page-profile.ts`: the template profile.

Tests: `node node_modules/@angular/cli/bin/ng.js test --watch=false --browsers=ChromeHeadless --ts-config=tsconfig.talk.spec.json --include=src/app/pages/philippines/clark-talk-school/talk-school-page.spec.ts --progress=false`
in the client directory. The spec checks every course, room and utility cell of the price list.

## Prices and quote rules (price list "Updated 2026 Sep")

- Registration 100 dollars, waived for returning students (student ID too, per the school's website).
- Courses per 4 weeks, priced in proportion to weeks (the 1-week column is a quarter): TALK4 680, TALK6 1,020,
  TALK4 Hybrid A/J 850, TALK6 Hybrid A/J 1,190, SENIOR 720, GOLF 340, BUSINESS 1,020, TOEIC 1,220, IELTS 1,320,
  1 Class 170, 1 Group 85. INTERNSHIP 2,650 and BARISTA 2,900 dollars are sold as 8 weeks only (stored as 1,325 and
  1,450 per 4 weeks; the quote requires exactly 8 weeks). Their classes follow the price list, 5 one-to-one + 3 hours
  OJT (user decision 2026-12-03; the website says 8 one-to-one). 1 Group, both Hybrids, IELTS, INTERNSHIP and BARISTA have no
  1-week price, so a row of them must be at least 2 weeks.
- Rooms per 4 weeks: Golden Tree (opposite the school) single 1,350, double 1,000 per person, family rooms per whole
  room 1,900 / 2,600 / 3,200 (2/3/4 persons); main building 3+1 (three students and one Filipino teacher) 750,
  quad 600 per person. 1/2/3 weeks are 45/65/85% of 4 weeks, by the student's total course weeks.
- Family rooms: one student books the whole room; other family members pick 「家庭房同住家人」 (room fee 0) in a group
  quote. `talkFamilyShareError` blocks sharers in a single quote and more sharers than the booked rooms' extra beds
  (family2 1, family3 2, family4 3). Meals (user decision 2026-12-03, "按照最新资料的说法"): the website, the newer
  source, says family rooms include weekday meals only from 2027-01-03, so family-room nights before that date have no
  meals at the same room price. Page notes, FAQ and dorm notes say so, and the quote shows it beside the total
  (`extraPaymentNote`) for a family-room stay starting before 2027-01-03.
- 「走读（不住宿）」 room fee 0, no utilities; it has no room profile (no photos).
- Local fees (pesos): SSP 7,800 once (stays are capped at 24 weeks; the school charges it twice from week 27).
  Visa extension, cumulative for a 30-day visa-free entry 5–8 weeks 5,130 / 9–12 11,540 / 13–16 16,080 /
  17–20 20,620 / 21–24 26,600, stored as steps [5130, 6410, 4540, 4540, 5980]; a 59-day entry starts at the second
  step (CIP method). ACR I-Card 4,500 with the first extension (the global rule, confirmed by the user 2026-12-03; the
  price list says "stays over 59 days"). Maintenance and utilities per person per week: single and family 1,375, double 1,250,
  3+1 1,125, quad 1,000. Deposit 5,000 (walk-in, individual) or 10,000 (family room, IELTS, TOEIC), charged per
  person (user decision 2026-12-03: 家庭押金按人收). Student ID 500. Optional, outside the total: Clark pickup 1,000 single / 500 per family member, Manila pickup
  5,500 single / 7,000 per family, textbooks 170–500 per book (from the deposit).
- No peak surcharge and no long-term discount in the price list.
- Not in the school's files and left off the page (user decision 2026-12-03, "没有的忽略不管"): curfew, minors' rules,
  parents who stay without studying, check-out day and extra nights.

## Offers (user decision 2026-12-03, "优惠放上面")

Both 2026 offers from the school's posters are in the offers section above the quote (`TALK_OFFERS`) and in the quote
as one 学校优惠 choice under 学生情况 (`TalkPageStudent.extraChoices`; left out of 方案对比). The posters do not say
whether they stack; the user decided (2026-12-04, "如果都符合，可以叠加") that a student who meets both conditions may
use both, so the choice has a fourth option 两项同时用 and both cards say so. Stacked, the free week comes off first
(course and room) and half price then applies to the tuition of the paid weeks; half price still needs 4 paid weeks,
not counting the free week (a cautious reading of 报名至少4周), so a stacked quote needs at least 5 weeks.

- 2026下半年学费半价 (`talk-half-price-2026`): tuition at 50% for every course, at least 4 course weeks, a school room
  (not walk-in), and the student helps the school's fortnightly social-media promotion. The poster says "until end of
  2026"; the user decided (2026-12-04) to count it by the course start, so the quote offers it only for courses
  starting by 2026-12-27, and the card keeps the school's own words 活动到2026年底 ("按照学校说的活动到年底").
- 圣诞节多送1周 (`talk-christmas-2026`): for courses starting 2026-12-20 or 12-27 (the poster's 2026-12-21–2027-01-01),
  pay N ≥ 2 weeks and study N + 1: the discount is the price of N + 1 weeks minus N weeks, course and room (1–3-week
  room rates included); local fees count every week. INTERNSHIP and BARISTA (8 weeks only) are left out.
- The cards hide from 2026-12-28, when no later start can use them; the choice disappears with them.

## Media

- Photos: the school's Drive folders (上課照片, 新校區照片, 房間照片, 餐食照片 and the PHOTO shortcut's New Campus and
  Dormitory folders), resized to at most 1,600 px with metadata removed, in `public/assets/talk/`. Left out: office
  photos (one shows a "TAIWANESE MANAGER" sign), bulletin boards, building exteriors with third-party shop signs,
  photos with Chinese text overlays, and the PHOTO/School Environment folder (outside businesses, hotels, restaurants).
- Room photos are filed by building, not by room type, so the Golden Tree rooms (single, double, family, family-share)
  share one profile and the main-building 3+1 and quad share another, as CIA's suite does.
- Videos (2026-12-03, `public/assets/talk/videos/`, user: "视频你加上中文字幕然后上"): the ten clips in 影片 are raw
  Mandarin takes (recorded 2026-04-21) of the school's Chinese-speaking manager, with retakes and off-camera prompts.
  Transcribed on the Mac with Apple's on-device `SpeechTranscriber` (zh-CN) and cut with AVFoundation; four clips keep
  their sound with burned-in Chinese subtitles (HiraginoSansGB-W6 44 px, fixed bottom, 720×1280, 30 fps):
  `new-campus` (IMG_6431), `courses` (IMG_6430), `library` (IMG_6432), `safety-golf` (IMG_6429). Left out: superlatives
  (克拉克最安全, 宿舍/餐食最好, 比其他旅行社便宜), the massage price in 台币, "相对于台湾", the dorm amenity list, the
  meal add-on and ACR statements that contradict the price list, and the clips IMG_6428 (intro only), IMG_6433–6437.
  The 3+1/quad walk-through (KakaoTalk, no speech) is whole and muted as `main-dorm-walk`, also the first item of the
  main-dorm room album. Subtitles: `docs/agents/subtitles/talk/*.srt`.


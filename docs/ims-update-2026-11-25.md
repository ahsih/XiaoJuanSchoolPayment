# IMS Academy page update (2026-11-25)

The user sent IMS's 2026-11-19 notice on the off-season 2+2 offer and the school's IMS-CHINA Google Drive folder, and
asked to update the IMS page. Per the standing decision for Philippine schools, the page moved onto the shared template.

## What changed

- `/philippines-study/cebu/ims-academy` now renders `ImsSchoolPageComponent` on the shared Philippine school template in
  CIA's compact layout, with `layoutVersion: 2` quote and comparison images. The old `ims-school.component.*`,
  `ims-student-quote.ts` and their specs were removed.
- `ims-page-content.ts` holds all page text and data, `ims-page-profile.ts` fills the template, `ims-page-quote.ts`
  calculates each student (`ImsPageStudent`, `ImsQuote`, `ImsPlanComparison`), and `ims-content-config.ts` (code `IMS`)
  holds prices, offers and local fees. `ims-pricing.ts` stays as the price-list transcription the document is built from.
  Prices come only from the content document (`applyPricingData` is a no-op); `SeedImsPricingAsync` is unchanged.
- `IMS_POLICY_VERSION` 1 moves a document saved for the former page once onto the new course names, class lines,
  walk-in choice, local fees and offers; saved prices and switches are kept. Because IMS has one price year and the
  employee editor edits only `tuition`, `cloneImsContentConfig` keeps `tuition2027` equal to it (guarantee courses use
  their 12-week package price). The editor now shows the 1/2/3-week ratio fields for IMS.
- Media: 32 campus and 9 room photos (WebP) in `public/assets/ims/campus/` and `rooms/`, and eight school videos in
  `videos/` (720p H.264 with posters, about 128 MB): from the Drive pack the campus film, pool party, business
  presentation and Power Speaking speech; from IMS's official YouTube channel (@IMSAcademy, user request: videos that
  build trust) three student interviews (Korean IELTS student, Vietnamese Premium ESL student, Vietnamese IELTS student)
  in a new 学员访谈 album group, and the Senior ESL class among the course videos. The old top-level
  `public/assets/ims/*.webp` files and `ims-campus-tour.mp4` were removed.
- Template additions used by IMS (optional, other schools unchanged): `PhPageStudent.hideReturning` hides the
  new/returning choice, and `PhSchoolQuote.registrationBaseNote` lets a school replace the registration-row note.

## Sources used

| File in the pack | Used for |
| --- | --- |
| 关于IMS淡季2+2推广优惠活动的执行说明 (2026-11-19) | 2+2 rules and tasks (3 notes + 1 video on 小红书/抖音 by Friday 12:00 of week 3, interview video in the last week), no 95折 on those four weeks |
| 2026 China price list (xlsx) | 26 courses, 4 rooms, 30/60/80% short stays, guarantee 12/16/20/24-week packages, extra-class prices, minor services |
| Off-season and long-stay offers (2026-09-30) | 300 dollars per four off-season weeks (75 a week for leftover weeks), long-stay tiers 50–400 on paid course weeks, group-class exchange periods |
| Registration notice (2026-10-16) | 100 dollars for every student, returning students too |
| Local-fee sheet (2026-07-01) | SSP 8,000, E-CARD 4,000, visa extensions, ACR I-CARD, books 3,000, ID 300, water/electricity 500 and air-conditioning 250 per room week, deposit, pickup and drop-off |
| 2026 Chinese brochure | Course lines and age limits, floors and facilities, daily timetable, family courses, junior class counts |
| Stay-in and walk-in regulations | Curfew and outing hours, dorm rules, meals and hours, cleaning and laundry, refund rules after arrival, walk-in fees |
| 2027 calendar, Christmas make-up poster, 2027 winter-camp posters | Holiday table, FAQ items (hidden after their dates) |

## Decisions

- Videos (2026-11-25 check): the campus film's study-room shot shows the flag of the Taiwan authorities on a wall,
  so it was cut, together with its ESL/IELTS/ETS TOEIC logo card (72 s now). The Vietnamese ESL interview has the
  same wall: its classroom shot keeps a gray mosaic over the flag row, and the sentence listing "Chinese, Taiwan" among
  countries, with flag stickers, was cut. Both interviews from YouTube end before the ims7.com card. The Senior ESL
  clip keeps its title card, group class and one-to-one class only: its class tables (Senior ESL 4 with only one-to-one
  classes) differ from the 2026 price list, and a door in the other shots carries a logo sign we could not identify.
  Not used: promo films repeating the campus film (and opening with an airport and a flag fountain), camp videos,
  Ayala-campus and pre-2024 uploads, the city day tour (shop signs) and the Working Holiday talk (Vietnamese subtitles).
  The Facebook page needs a login and its public video tab shows only 2019 clips. Card texts follow the videos' own
  captions and never name the students.
- Order: 思达启航 5% on the full tuition and room first, except the four 2+2 weeks (the school notice says they take no
  95折); then 2+2, the off-season offer and the long-stay tier.
- A week belongs to the month of its Wednesday; January, June, July and August are not off-season. The calendar marks
  2027-01-03–01-30 and 2027-05-30–08-28 as weeks without the off-season offer (no peak surcharge). For such
  school-only ranges the template now marks a month only when a covered class week has its Wednesday in it, so May is
  not marked; HANA's months are unchanged and ranges with a surcharge keep the old rule.
- Ages: most courses 15+; TOEIC Speaking, OPIc, TESOL and Parents ESL 20+ (the course table; one detail page says 15+);
  Senior ESL 50+; Junior courses 7–14 with a parent on Parents ESL. Guardian Service (450 dollars per 4 weeks) only in
  the off-season; School Management (2,100) any time; both are optional choices under 学生情况.
- Walk-in students pay only tuition and no water, electricity, air-conditioning or deposit; walk-in lunch is a reference.
- 2027 prices are not published: quotes use the 2026 list and say so.
- Refund section: the 思达启航 deposit rows word for word, then the school's post-entry rules. Not published: the agency
  refund account, agency-only extension rules, the penalty for sharing agency discounts, commission, the 2022 business
  permit (out of date, so no licence strip), addresses, phone numbers, social accounts and the nationality chart.
- The free 17:30–20:30 evening care for children (family page) and "evening care in peak season only" (course table)
  disagree; the page states both and asks the adviser to confirm.

## Verification

- `npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox --ts-config=tsconfig.ims.spec.json --include=src/app/pages/philippines/ims-school/ims-school-page.spec.ts --progress=false`: 16 passed.
- `tsconfig.quote-rules.spec.json` (`school-quote-rules.spec.ts`): 138 passed. `node scripts/verify-textbook-estimates.cjs`: 85 passed.
- `school-textbook-integration.spec.ts`: 49 passed, 35 failed; every school (IMS included) fails the same
  "production PNG renderer" test with NG0203 for `ExchangeRateService`, a known harness problem, not this change.
- `tsc --noEmit` for the app and the spec projects is clean. A full `ng build` was not run because C: had about 1 GB free.

## Family off-season offer (2026-12-03)

The user sent IMS's family-course poster ("IMS Family Course, special offers in off-season"), the school's notice on the
February 2027 family off-season offer, and the school's answer to our question, and asked to add the offer to the page
and the calculator.

| Source | Used for |
| --- | --- |
| Family-course poster | Class periods 2026/11/01–12/31 and 2027/02/01–06/04; children 4–15 with parents, parents' classes optional; children 300 dollars per 4 weeks |
| Notice on the February 2027 family offer | With parents: child 4–15 (document age under 15), parents may choose not to take classes. Without parents: child 7–15 (under 15), guardian fee required, the school arranges the guardian |
| School's answer (2026-12-03) | 亲子课程孩子只能-300 (never 2+2), a parent who also studies may join 2+2, counted per head. First read as "only the child gets 300"; the user corrected it the same day: offers are per head, so a studying parent takes the off-season 300 too, or 2+2 instead |
| IMS Chinese manager Eva, 2026-12-04 chat | A parent studying 12 weeks: 2+2 in the first month, then 600 off; the long-stay offer counts 10 weeks (50 dollars). The calculator already does this |
| IMS Chinese manager Eva, 2026-12-03 chat | A parent may only accompany without classes in the off-season; 4-year-olds with a parent and 6-year-olds are accepted; 2027/02/01 is off-season; a child of 15 or older takes adult courses only (no Junior) and may join 2+2; a parent uses 2+2 once. The user confirmed leftover weeks take the four-week average (75 dollars a week) |

Decisions:

- New rule `ims-family-off-season` (亲子淡季优惠, 75 dollars per course week, no minimum stay): Junior course weeks
  whose Wednesday falls in a class period (`IMS_FAMILY_OFFER_PERIODS`), so the week from 2027/05/30 counts and the week
  from 2027/01/31 belongs to February. Leftover weeks are counted at 75 dollars, the four-week average (user
  confirmed 2026-12-03), and a child staying only 1–3 weeks also takes 75 dollars a week (user decision 2026-12-03;
  adults keep the general offer's 4-week minimum). Junior weeks outside
  the periods (for example September 2027) take no off-season offer until IMS announces one.
- Junior weeks take the family offer instead of the general off-season offer and block 2+2. A parent on Parents
  ESL is an ordinary adult student (user decision 2026-12-03, per head): the general off-season offer, or 2+2 once
  instead; a child and a studying parent in February 2027 take 300 each (600 for the two). `IMS_POLICY_VERSION` 3
  replaces the version 2 offer texts that said parents take nothing. The 思达启航 5% and the long-stay tier are
  unchanged.
- The calculator adds the age 4–6 and a 家长是否同行 choice for children: 4–6 needs a parent; a child without a parent
  must take one of the minor services (Guardian Service 450 dollars per 4 weeks off-season, or School Management).
- A parent who only accompanies (家长陪读（不上课）, course `parent-companion`, user relaying IMS on 2026-12-04): no
  tuition, only room and registration, local fees as usual except textbooks (no classes); off-season only (an error in
  January and June–August); adults only; no 2+2, no off-season or long-stay offer (both are on course weeks), the
  思达启航 5% on the room. The course list shows 不收课程费. `IMS_POLICY_VERSION` 4 adds it to a saved document.
- Not published: the notice's room availability (January family double and triple rooms full; from 2027/01/31 one
  double and two triple rooms), because it changes daily. The poster's photo is not used (it is not a photo of IMS).
- `IMS_POLICY_VERSION` 2 adds the rule to a saved document and moves the 2+2, off-season and family-course lines onto
  the new wording where they still hold the version 1 defaults.
- The offer card and the FAQ item 亲子课程有优惠吗？ hide from 2027-06-04.

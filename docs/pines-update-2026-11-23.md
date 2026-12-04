# PINES page on the shared Philippine template (2026-11-23 school pack)

## Source material

The user supplied the PINES school pack on 2026-11-23. It contained:

- Morgan's notice.
- The school's Google Drive folder: the 2027 price list and promotions, the 2026-10 Chinese brochure, the before-registration guide and the payment/check-in guide, the IELTS mock and guarantee notes, the minor policy, and campus/room photos.
- The 2026 floor-by-floor campus video.
- Three PDFs: IELTS Q&A 2023, the Global Youth IELTS 中文介绍 and the Ground Portfolio.
- The pasted 2027 March/April holiday and make-up notice.
- The registration-date/arrival-date price rules.

The Cebu Blue Ocean material in the same message was handled in another session.

Later sources: the agent-portal estimator (`pinesportal.com`, 2026-12-04: per-week off-season offer, TOEIC Guarantee 2026 price, the fixed intake Sundays every other Sunday from 2026-12-13) and the `WELCOME BACK EVENT.pdf` with the school's WeChat text (2026-12-04: returning-student textbook benefit for entries 2026/12/27–2027/12/30; the poster's "Jan 1, 2027" differs, the rules' date is used).

## What changed

- `/philippines-study/baguio/pines-international-academy` now renders `PinesSchoolPageComponent` on the shared Philippine template. It uses CIA's compact layout and `layoutVersion: 2` quote and comparison images, like EV, CPI, CPILS and CELLA.
- Removed old files:
  - `pines-school-detail.component.*`
  - the unused `pines-school.component.*`
  - `pines-student-quote.ts` and its spec
- New pure modules:
  - `pines-page-content.ts`: all page text and data, including floors, gallery, room albums, course notes, practical guides, the 2027 March/April holidays, make-up Saturdays and FAQ.
  - `pines-page-profile.ts`: fills the template.
  - `pines-page-quote.ts`: the student calculation for the single, group and comparison quotes.
- `pines-content-config.ts` holds both price lists. `PINES_POLICY_VERSION` 20271123 replaces an older saved catalogue, fees, promotions and table copy once. It keeps media and the edited company lines of the image.
- Shared template change: the 1周 short-stay row is hidden when a school has no `'1'` ratio. PINES has only 2 weeks (65%) and 3 weeks (85%). Every other template school defines a 1-week ratio, so CIA is unchanged.
- Shared template fix: a room price card without a booking code (all PINES rooms) links to its album only through `rateIds`. Before, an empty code matched every profile without a booking code, so every card opened 单人房A. CIA rooms all have codes, so CIA is unchanged.
- Shared specs: `school-quote-rules.spec.ts` and `school-textbook-integration.spec.ts` now build `PinesSchoolPageComponent`.
- `tsconfig.pines.spec.json` runs only `pines-school-page.spec.ts`.
- SEO description and image were updated. The route was already in `prerender-school-routes.txt`.

## Price rules

- **Which list applies.** Tuition, rooms and promotions follow the **registration date**: the 2026 list through 2027-01-31 and the 2027 list from 2027-02-01. Local fees follow the **entry date**, the Monday class start after the Sunday arrival. The school's 2026-11-24 notice puts every entry from 2027-02-01 on 2027 fees, whenever the student registered, so a Sunday 2027-01-31 arrival already pays them.
- **Registration through 2027-01-31:**
  - Sida registration waiver.
  - 37.5 dollars (150 per 4 weeks) for every non-peak course week at any length, also when fewer than 4 weeks fall outside the peak. The school's agent portal words it "$150 per 4w — US$ 38 every 1 weeks" and its estimator gives 37.5 a week (checked 2026-12-04); before 2026-11-30 the page gave only 150 per full four weeks.
  - 100 dollars at 12 weeks.
  - 100 dollars at 16 weeks, plus 25 for every further two weeks.
- **Registration 2027-02-01 to 06-30, arriving from 2027-02-01:**
  - 25 dollars per non-peak course week, at any length (user answer 2026-11-24). The school's shortest study is 2 weeks, and it may refuse 2-week students in the summer peak; a 最短学习 stay-policy line says so.
  - 100 dollars at 12 weeks, plus 25 for every further week. Peak weeks count toward this length offer.
- **Sida 95% rate.** Taken off the full tuition and room price first; the school offers are subtracted after it (user rule 2026-11-24: the school files give no order, so the order cheaper for the student).
- **Peak surcharge.** 40 dollars per unique study/stay week for 2026/06/28–08/22, and 60 dollars for 2027/06/27–08/21. It is never discounted.
- **Guarantee courses** are fixed packages:
  - IELTS Guarantee runs 8 or 12 weeks.
  - TOEIC Guarantee runs 8 weeks: 2,140 on the 2026 list and 2,240 on the 2027 list (the agent-portal estimator of 2026-12-04 has it on both; it was first read as 2027 only).
  - The course list shows one package price per `/8周` or `/12周`.
- **Junior and family courses** keep their price in the summer peak and pay the peak surcharge like everyone else (user answer 2026-11-24).
- **Under-18 students** may take only:
  - Global Youth IELTS: ages 13–17, in the youth room. It is priced as a 4-bed room and holds at most 4 students in a 6-bed room, with a Filipino teacher (user answer 2026-11-24, as the Global Youth PDF says).
  - The junior family course: ages 7–15, with a parent on the Parents course.

- **Price list display until 2027-02-01:**
  - The course list shows the 2026 price, and each opened course shows its 2027 price.
  - Each room price group carries one line with the changed 2027 room prices (`pinesRoomGroupNotes`).
  - From 2027-02-01 only the 2027 prices are shown.

## 2027 local fees (entry from 2027-02-01)

**Included in the total:**

| Item | Amount |
| --- | --- |
| SSP | 7,800 |
| SSP I-Card | 4,500 |
| ACR I-Card | 4,000 with the first visa extension (30-day visa from week 5, 59-day from week 9) |
| Electricity/water | 3,800 per four weeks |
| Maintenance | 500 per week |
| Visa extensions | 4,940 / 6,210 / 4,240… |
| Textbooks | 1,500 (5 books) / 1,900 (6 books) per started 4 course weeks, IELTS 2,700 per started 12 weeks, by book tier (reference only) |
| Student ID | 200 |

**Reference rows, outside the total:**

- Pickup: 3,000.
- Points: 4,000 per four weeks.
- Room deposit: 100 dollars (the 2027 list's Hotel Deposit, confirmed 2026-11-24).
- Laundry.
- EB Pro.

## Media

- **Photos.** Campus and room photos are WebP files in `public/assets/pines/campus/` and `rooms/`, taken from the school's 2026 Drive folder.
  - Left out: photos with British Council or TOEIC logo signs, and the pre-merge campus folder.
  - The 4-bed and 6-bed rooms have the same beds and differ only in size (user answer 2026-11-24), so both albums share the photos.
  - The youth room has no album.
- **Video.** `public/assets/pines/videos/campus-tour-2026.mp4` is the school's floor-by-floor tour, cut to 61 seconds. The cut removes:
  - the skit
  - a coffee-chain shot
  - the pass-rate quiz
  - a score report with a student's name
  - a test-centre logo
  - the sign-off
- **视频号 clips (2026-11-24).** 13 clips from the user's PINES 视频号 pack, 720×1280 or 960×540 H.264 with poster frames:
  - 校园视频: 到校第一天, 前台和办公区, 咖啡厅和餐厅, 健身房和乒乓球, 洗衣房, 雅思官方考场 (after the campus tour).
  - 宿舍视频: 单人房B和C, 双人房A, 四人间, 六人间. Each also opens its room album (`roomVideos`); the 4-bed and 6-bed rooms are now two albums sharing the same photos.
  - 课程视频: 一对一口语课, 选修小组课教室, 瑜伽晨课.
  - Cuts: the laundry clip stops at 10.5 s, before a room list with students' full names; the test-room clip stops at 7.9 s, before the IELTS banners; the first-day video blurs a British Council poster at the frame edge (29.3–34.9 s). The first-day and gym clips were letterboxed landscape footage and were cut out of the vertical frame.
  - Not used: the pack's 雅思校区 clips, which show the former IELTS campus building (including triple rooms that are no longer offered), and the long raw drone and interview files.
- **Not published:** pass rates, teacher statistics, the school's email and the commission notice.

- **Student interviews (2026-12-04).** From the school's YouTube channel, kept whole with sound and English captions, Chinese subtitles directly above the captions, 1 Mbps 720p rendered with AVFoundation:
  - `student-jack-ielts`: "From 5.5 to 7.5 Jack's IELTS Guarantee Experience" (2024-12-13). Jack says he is from Taiwan; the subtitles say 中国台湾. The closing score report keeps the entrance and official scores; his name, photo and the report image are mosaicked. Filmed at the former IELTS campus, which the card text says.
  - `student-ivana-spain`: "From Spain to the Philippines" (2026-03-19). The school's website in the intro and on the studio banner is mosaicked whenever it is readable.
  - Rendered but not used: Ethan from Mongolia (2025-09-12), mostly about the former IELTS campus. Its street-address sign, the "BEST ENGLISH ACADEMY" sticker and the score report's name, photo and report image would need mosaics.
  - Not used: Ting from 中国台湾 (ivPskaVR4rw), who calls Taiwan "my country" in the audio; the 2026-11-26 campus tour (u1H6t-ZsEIc), because the page already opens with the 2026 tour.

## Removed from the page

- **Room availability feed.** The `/pines-room-availability` feed is no longer shown. Its school source has served only a 2026-09-02 cache split by the former Main and IELTS campuses. The server endpoint is unchanged.
- **Old export fallback.** The old page's desktop preview-before-download fallback and its Main/IELTS cross-campus check are gone. The template's shared save button is used instead.

## User answers (2026-11-24)

- **ACR.** ACR is charged whenever a visa extension is needed, at every Philippine school: a 30-day visa studying 5 or 6 weeks already pays it.
- **Textbooks.** Only a reference; students buy books at school as they progress. The 1,500 set has 5 books and the 1,900 set 6; books are changed every 4 weeks, so one set per started 4 course weeks. An IELTS 2,700 set lasts about 12 weeks.
- **4-bed and 6-bed rooms.** Same beds, different room sizes.
- **Eid holiday.** Keep it provisional.
- **Discount order.** Use the order that is better for the student (思达启航 95% first).
- **Exchange rate.** Keep the live rate; no ICBC markup.
- **Condo.** It is the building behind the teaching building. Write neither 校内 nor 校外, so PINES rooms have no location badge; the template shows the badge only for rooms with a location.
- **2027 regular offer.** 25 dollars for every non-peak week, with no minimum; the school's shortest study is 2 weeks, and the summer peak may not take 2-week students.
- **Youth room.** Priced as a 4-bed room; at most 4 students, placed in a 6-bed room.
- **Hotel Deposit.** Yes, the 100-dollar room deposit.
- **2027 local fees.** The school's notice: they follow the actual entry date, 2026 fees before 2027-02-01 and 2027 fees from then, whenever the student registered. The quote reads the entry date as the Monday after the Sunday arrival. The notice's lines for agencies (updating quotes, free cancellation when the rise makes a student cancel) are not published.
- `PINES_FEE_NOTE_VERSION` (20271125) applies these answers once to saved documents. It changes the untouched ACR and textbook notes, room badges, the youth-room and room-table notes, the 2027 regular offer, and adds the 最短学习 stay line.

## Open points to confirm with the school

- **Visa extension table.** It was read as for a 30-day entry; a 59-day entry starts one step later. The number of extensions follows the user rule of 2026-11-24: one per four weeks beyond the entry visa.
- **Official exam schedule.** The 2023 IELTS Q&A's official-exam schedule is marked 以考试中心当期安排为准.
- **Eid holiday.** The Eid date (2027-03-10) is provisional (kept so, user 2026-11-24).

## Tests

```powershell
npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox --ts-config=tsconfig.pines.spec.json --include=src/app/pages/philippines/pines-school/pines-school-page.spec.ts --progress=false
```

This spec has 12 tests. The cross-school `school-quote-rules.spec.ts` (138 tests) also passes with PINES on the template.

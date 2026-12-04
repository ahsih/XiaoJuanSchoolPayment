# Cebu Blue Ocean Academy (蓝海CBOA) update (2026-11-23)

The school sent a Google Drive folder with Pines and Cebu Blue Ocean material. The user asked for the CBOA page to be updated and the Pines files to be ignored.

## Sources used

- 2027 price list: tuition and rooms, the new EBE course and the Ocean Suites Couple Room.
- 2027 promotion sheet: 2026 offers for registrations up to 2027/01/31 and 2027 offers for registrations 2027/02/01–06/30.
- 2027 local-fee sheet: management, textbooks, visa, deposit, pickup and laundry.
- Brochure: course lines (classes per day, 1:1 and 4:1), room descriptions and Ocean Suites facilities.
- Minor-student notice: from 2026/08/23 entry, students under 18 may only take the Junior family course.
- Ocean Suites photos and videos, plus campus life photos.
- Agent-portal estimator (`pinesportal.com`, 2026-12-04): EGI Single-ocean 1,550 and Single-city room 1,350 on both lists, the Couple Room's 2026 price (900), the per-week off-season offer, and family courses priced in the peak at the normal price plus the peak fee; its Enrollment list gives the fixed intake Sundays (every other Sunday from 2026-12-13, the same list as Pines).
- `BlueOcean_Business_Courses_EN.pdf` (2026-12-04): Business English and EBE schedules and prices as on the page; Business English at most 8 weeks, EBE at most 12.
- `WELCOME BACK EVENT.pdf` and the school's WeChat text (2026-12-04): the Pines and Blue Ocean returning-student textbook benefit for entries 2026/12/27–2027/12/30 (the poster's "Jan 1, 2027" differs; the rules' date is used).

## Not published

- Agency-only rules: payment 5 days before entry, visit rules and commission (never public, user rule 2026-11-24).
- School contacts, website and address.
- The bank ATM shot in the Ocean Suites tour video, which was cut out.

## What changed

- The page moved onto the shared Philippine template in CIA's compact layout, with `layoutVersion: 2` quote and comparison images.
  - New files in `cebu-blue-ocean-school/`: `cboa-page-content.ts`, `cboa-page-profile.ts`, `cboa-page-quote.ts` and `cboa-school-page.component.ts`.
  - The old component and `blue-ocean-student-quote.ts` were removed.
- `cboa-content-config.ts` holds both price years: `tuition`/`fee` are the 2026 prices and `tuition2027`/`fee2027` the 2027 prices.
  - `CBOA_POLICY_VERSION` 1 replaces a saved document's catalogue, local fees, offers and peak dates once.
  - Media and edited image lines are kept.
- Tuition, rooms and offers follow the registration date. Local fees follow the entry date. Both switch on 2027/02/01.
- Peak: the school's own dates, 2027/06/27–08/21 at 60 dollars per unique study or accommodation week. These replace the CALA notice's 07/04–08/28. Family courses have no peak price, so a family course in the peak blocks the quote.
- Local fees:
  - ACR I-CARD is charged with the first visa extension.
  - Textbooks are now in the local-fee total as estimates for each course type.
  - Ocean Suites electricity and water is 1,000 pesos a week.
  - Deposit, EGI electricity and water (by meter), pickup, drop-off and laundry are reference rows outside the total.
- Seed (`SeedCebuBlueOceanPricingAsync`, insert-only):
  - Adds EBE and the Couple Room as 2027 rows.
  - Updates the price note and the peak fee notes.
  - Existing database rows are not changed.
- SEO: the school detail row now names 蓝海CBOA and uses the Ocean Suites pool photo.

## Follow-up (2026-11-24, user decisions)

- New rule for every school: nothing about agencies (commission, agency rules, rules that affect agencies) is published.
- Refunds: the page has a folded refund section.
  - School rule for students who leave after arrival: the first two weeks are not refunded and the rest is refunded at 70%.
  - The peak family camp's 300-dollar deposit per family is not refunded after the application is complete.
  - The 思达启航 deposit rule, in the same words as the other school pages: the 2,000-yuan deposit is never refunded; telling the adviser at least 4 weeks before entry allows a free date change or keeping the deposit for one year.
- Peak: only the latest notice's 2027/06/27–08/21 range at 60 dollars a week; the past 2026 range was removed.
- ACR I-CARD: charged with the first visa extension. A 30-day visa for 6 weeks pays it; a 59-day visa for 8 weeks does not.
- EGI dorm photos: the brochure's three embedded room photos are placed under the EGI price cards (`rooms/egi-01…03.webp`), for the school to check.
  - They are only 281, 144 and 134 px wide, so they look soft. Ask the school for the original files.
  - The brochure does not say which EGI room type they show, so all three EGI cards open the same photos.
- Exchange rates stay live (Frankfurter); no fixed rate.

## Official YouTube videos (2026-11-26)

User request: more videos that build trust, from the school's own YouTube channel (@cebublueoceanacademy). Facebook
was not checked (user decision 2026-11-26). Files are 720p H.264 in `public/assets/cebu-blue-ocean/videos/` with
`poster-<name>.jpg`; the hero album gains a 校园 chip and a 学员 chip.

| File | Source | Cuts |
| --- | --- | --- |
| `campus-tour-2025` | "Discover Cebu Blue Ocean Academy" (2025-02) | Removed the row of flags at the entrance (one was the Taiwan authorities' flag), the lobby wall with a test company's logo, the café counter with other brands' products and payment signs, and a notice board with QR codes. |
| `one-on-one-2024` | Short "One-on-One Classes" (2024-08), vertical | None. |
| `self-study-2024` | Short "Self-Study Time" (2024-08), vertical | None. |

The tour also shows the EGI single, twin and triple rooms, but in one clip, so it opens no room album. The separate
`egi-rooms` clip below holds only its twin and triple shots and opens the EGI room album.

### More clips from the same channel (2026-11-27)

The user chose to add four more; the hero album gains a 课程 chip, and the EGI price cards open with `egi-rooms`.

| File | Source | Cuts |
| --- | --- | --- |
| `pickup-first-day` | "How Cebu Blue Ocean Academy Welcomes You!" (2025) | Removed the opening road shots, the airport banner with a fast-food logo, two taxi-company shots, the road shots with a fast-food sign, the close-ups of a filled-in registration form and the end logo. |
| `textbooks-and-classes` | "Personalized English Learning" (2025) | Removed the intro logo, a third-party publisher's textbook, the IELTS logo shot, the PINES logo shot, a workbook page with QR codes, students holding certificates with their names and the end card. |
| `teacher-method` | "The Secret Behind My English Classes" (2025), English with subtitles | Starts after the intro and title card; ends before the end card. Students' first-name stickers and ordinary clothing brands remain. |
| `egi-rooms` | The 2025 school tour | Only the shots the school labels TWIN BED and TRIPLE BED (4 seconds). |

Not used: the activity films (long rows of small national flags that cannot be checked one by one) and the
family-course interview (it names two children).

Left out: clips with the Taiwan authorities' flag or Taiwan named as a country, clips with other companies' brands
(test centres, cafés, fast food, supermarkets), QR codes, students' full names, and trips that are not the school.

### Student interviews (2026-12-04)

User request: interviews of students who are not from the Chinese mainland, a few videos that help a student decide, campus first, Chinese subtitles. The two earlier videos of mainland Chinese students (`student-interview-diving`, `student-vlog`) were removed. The new videos are kept whole with the school's sound and English captions; Chinese subtitles (Hiragino Sans GB bold, about 6% of the height) sit directly above the English captions. They were rendered on the Mac with AVFoundation, without ffmpeg, at 1 Mbps 720p.

| File | Source (upload date) | Checks and changes |
| --- | --- | --- |
| `why-cboa` | "Why This English Academy is Different" (official short film) | None; English narration subtitled, "perfect match" softened to 很适合你. |
| `student-nao-japan` | Nao from Japan (1:48) | None. Subtitles from the video's burned-in English captions (YouTube captions were rate-limited). |
| `student-louise-korea` | Louise from South Korea, MBA student, two months (3:24) | None; the question cards are translated too. |
| `student-jun-vietnam` | "Buzz Sessions" with Jun from Vietnam, Intensive ESL 3 months (4:35) | The map shot at 0:46–0:50 labels Taiwan and does not show China's whole territory, so it is covered with a gray mosaic. "Ideal place" softened to 很适合你; the channel plug at the end is not translated. |

Checked on every frame at OCR level (every 2 s, then denser where text was found) and at the opening and ending: no contacts, QR codes, peer agencies or flags of the Taiwan authorities. Not used: QSXlMoemqyc (a student from the Chinese mainland) and LHdeqkCIx7w (Taiwanese students, no captions to translate).

## Checks

```powershell
npx ng test --watch=false --browsers=ChromeHeadlessNoGpu --karma-config=karma.blue-ocean.conf.js --ts-config=tsconfig.blue-ocean.spec.json --include=src/app/pages/philippines/cebu-blue-ocean-school/cboa-school-page.spec.ts
```

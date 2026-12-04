# Philinter page update, 2026-11-24

The user asked to update the Philinter (Cebu) page and supplied the school's Google Drive folder "Philinter 2026-2027" plus two PDFs (the 2025 Chinese integrated brochure and a 2026-03-02 simplified-Chinese brochure). This note records what each file was used for and what is still open.

## Sources used

| File in the pack | Used for |
| --- | --- |
| 2027 tuition sheet (updated 2026-11-04, marked 搶鮮看，尚未實施) | 2027 course and room prices, fixed course lengths, the two new courses (Booster Speaking, PTE), registration 150 dollars, junior room rules |
| 2026 tuition sheet | Room prices and registration 120 dollars, used for every quote until the school says when the 2027 sheet starts (course prices are unchanged in 2027) |
| Local-fee sheet, 2026-10-19 (dormitory and Azon) | SSP, E-card, ACR I-card, ARP, ID, visa extensions for 30-day and 59-day entries, water, electricity, maintenance, deposit tiers, pickup, early check-in and late check-out |
| Student handbook, 2026-10-19 | Timetable, first week, attendance and warnings, tests, course changes, curfew, facilities, health, housekeeping, room charges, refund rules |
| Dormitory and Azon new-student guides | Room and condo rules, shuttle, nearby shops, Azon Wi-Fi and gas |
| 2026 brochure | Course lines, Sparta and semi-Sparta courses, IELTS guarantee targets, exam venue |
| 2027 holiday poster | Weekday holidays in the 2027 calendar |
| Peak-season notice | 2027 summer 2027-07-04 to 08-28 at the 60-dollar association rate |
| Business permit, immigration accreditation, TESDA registration | Licence strip (text only) |

## Photos and videos

- 61 photos from the pack's photo folders and 12 clips from its video folders and the school's own channels, each viewed before use. Photos are WebP at most 1,400 px wide, never upscaled: rooms in `public/assets/philinter/rooms/` (校内单人间 4 + bathroom, 双人间 2, 三人间 2, Azon single 3, twin 1, triple 1, Azon kitchen, bathroom and shower), everything else in `gallery/`. The two outreach photos were removed again (local children, faces already blurred), leaving 59.
- Videos are 720p H.264 (two 540p sources stay 540p) with a poster frame each, about 104 MB. Cuts: the Azon clips end before shop signs, a mall and an email address; two interviews end before social-media handles; the “From Taiwan” bar in the pronunciation interview is covered with a gray mosaic.
- Left out: a 中国台湾 student video and review cards showing the Taiwan authorities' flag; a business review with “TAIWAN” and the school website on screen; clips with subscribe badges, a stock-photo URL, another company's slide, a streaming-service parody; the outreach video (close-ups of local children); photos with store logos, brand packaging, a contact line, lyrics, an unknown logo, masks, unclear room types or low resolution.
- Added 2026-11-25 (user request: more trust-building videos from the school's official YouTube and Facebook): eight clips from the official YouTube channel @PhilinterAcademy. Its Facebook page carries the same videos. Every clip was checked at one frame per second, corners and endings included.
  - `campus-tour-2026`: 2026-07 drone tour.
  - `school-overview-2026`: 2026-05 academics and facilities.
  - `international-staff`: 2026-03 international staff. The desk flags are the PRC, Laos and the Philippines.
  - `ielts-course`: 2025-02 IELTS course with the IELTS coordinator. The cycling YouTube/Facebook/Instagram/TikTok badges in the top right during 0:00–0:12 were removed with ffmpeg delogo.
  - `review-serena`: 2026-05, Vietnamese student, Advanced Business.
  - `review-timmy`: 2026-05, mainland-China student, two weeks. The opening montage of other students was cut, and the social badges at 1:02–1:14 were removed with delogo.
  - `review-olivia-luna`: 2024-12, mother and daughter.
  - `review-sunny-hayoon`: 2024-12, "Family Learning". The mother studied at Philinter 15 years earlier and came back with her daughter. The clip ends at 1:52 with a fade, before an outreach scene with local children.
  - `review-amy` is the channel's 2024-10 "Overcoming Fear" video; Amy is labelled CHINA there, so the page now says 中国大陆学员.
- Not used from the channel:
  - Student reviews labelled Taiwan: Shawn, Jerry, Andy, Eric's TOEIC review.
  - Reviews with social handles throughout or on the end card: Yumi, Theo (Theo's Booster Speaking is also a 2027-only course).
  - The ESL and TOEIC course videos (cycling handles in the corners).
  - The small-group video (website watermark throughout, email on the end card).
  - "Living and Learning" (TikTok handle).
  - "Discover Life at Philinter", which repeats the campus clips.
  - The Shorts (English tips and travel clips).
- The videos folder now holds 20 clips, about 212 MB.
- The older top-level photos `lobby` (a night pool), `one-on-one-room` (a large study room), `single-room`, `double-room`, `triple-room`, `study-hall`, `cafeteria-1/2`, `laundry` and the old holiday poster were deleted because they were unused or did not show what their names said. `condo-room` is the Azon tower and is labelled so.

Not published: the nationality chart, Wi-Fi passwords, the handbook's sensitive-topic list, agency rules (extensions only through the original agency, commission), the school's contacts and address, extra-class prices.

## Decisions

- The 2027 sheet is marked not yet in force and gives no start date or rule (by arrival or by registration). User decision 2026-11-24: until the school announces a start date, every student pays the 2026 prices (room `fee`, 120-dollar registration), whether arriving in 2026 or 2027. The page's room note and FAQ say so. Course prices are the same in both years. The 2027 room prices and the 150-dollar registration stay in the content document; setting `priceSwitchArrival` to the first Sunday arrival the school names makes stays from that date pay them and the room price list show them.
- The only dated rule in the pack is the 2027 peak surcharge, which goes by registration date: 60 dollars a week for students registered from 2026-11-02, 40 for those registered earlier. The quote charges 60 for every 2027 peak week, which is right for every new registration.
- Sida 10% on tuition and accommodation comes first; the 2026 low-season offer (300 dollars per 8 consecutive weeks in a campus triple or Azon single or twin, 2026-08-16 to 12-25, no guarantee courses) comes after it.
- Booster Speaking and PTE can only start from 2027-01-03 (`PHILINTER_NEW_COURSE_START`, separate from the price switch). IELTS Guarantee runs 8 or 12 weeks, the 16-week IELTS courses 16 weeks, Premium Speaking 8 weeks, Premium Junior Speaking 4 to 6 weeks, Booster Speaking 4 weeks, TOEIC Guarantee at least 12 weeks. Focus Industry cannot be booked directly.
- Junior courses only for under-18s, never in a single room; adults cannot take junior courses.
- Local fees follow the sheet exactly; textbooks are an estimate of 2,000 pesos per course type per started 4 weeks, because the sheet has none. Deposit and pickup stay outside the total.
- Summer and winter minimum stays (campus 8 weeks, Azon 4 weeks in summer; campus 6 weeks in winter) are shown as stay rules, not enforced by the quote.
- Prices come only from the content document; the database's older 4-week rows are not read.

## Checks

- `tsconfig.philinter.spec.json`: 13 focused tests (prices, offers, 2026 prices for 2027 arrivals and the optional 2027 switch, surcharge, fixed lengths, age rules, both local-fee sheets, long-term visa, upgrade of saved content).
- `school-quote-rules.spec.ts` and `unified-school-content-config.spec.ts` pass. In `school-textbook-integration.spec.ts` every school, Philinter included, fails only the PNG renderer test with an `ExchangeRateService` injection error that also happens on unchanged code.

## Check 2026-12-03: 2027 prices not yet in force

The user reported that the page still shows 2026 prices. The Drive folder 2027年課程簡章與價格表 now also holds “TUITION FEE UPDATE.png” (starting 1 January 2027: no tuition increase; registration and accommodation fees increase). The 2027 price list (updated 2026-11-04) matches the content document: registration 150; campus single, double and triple 1,600, 1,030 and 830; Azon 1,690, 1,100 and 890 (unchanged); every course tuition the same as 2026. The 2026-10-19 local-fee notice and the 2027 peak-surcharge notice match the page.

User decision 2026-12-03: the 2027 prices are not yet officially in force; keep the 2026 prices and wait for the school's notice. Nothing on the page changed.

When the notice comes: set `priceSwitchArrival` to the first Sunday arrival it names (2027-01-03 for a 1 January start) in the defaults and, through a policy-version upgrade, in saved documents; change the room note (2027 prices from that arrival, 2026 campus prices before it) and the FAQ “2027年入学按什么价格？”; update the spec's 2027 cases (4 weeks General ESL campus triple from 2027-01-03 = 150 + 900 + 830 − 173 = 1,707; 12 weeks = 4,821; 2027-07-04 with the peak = 1,947). Ask the school at the same time how the 2027 weeks of a stay starting in 2026 are charged, and whether the 120-dollar cancellation fee becomes 150.

## Update 2026-12-04: the school's 2027 price notice

Sources (received through WeChat; copies in `~/Documents/学校资料/菲律宾/宿务/Philinter/`):

| Source | Used for |
| --- | --- |
| The school's notice to partners (text pasted by the user, 2026-12-04) | Registrations up to 2026-12-31 pay the 2026 prices and from 2027-01-01 the 2027 prices. A 2026 registration that changes room type after the switch pays the 2027 price. Light ESL from 2027: 2 one-to-one + 2 small-group + 1 large-group classes, tuition unchanged. Weekend Special Program: Sat–Sun, 6 small-group classes a day, 1,000 pesos per student per week, optional, paid separately. PTE Academic is a new course. |
| `2027 PHILINTER TUITION -CN.xlsx` (title “2027 PRICELIST FOR JP/TW/CN/SA (updated on November 4, 2026)”; the IELTS tab says “FOR CN”) | Checked line by line against the content document: registration 150; rooms 1,600 / 1,030 / 830 and Azon 1,690 / 1,100 / 890; every course tuition equals the saved price (Premium and Booster Speaking 1,400, Intensive ESL 1,030, General ESL 900, IPS 1,170, Light ESL 790, IELTS Intensive 1,200, IELTS Guarantee 12 weeks 1,420, 8 weeks 1,580, PTE 1,170, TOEIC Regular 1,100, Focus Industry 1,280, Basic Business 1,150, Advanced Business 1,200, Junior ESL 1,340, Junior IELTS 1,490, IELTS 16 weeks 4,430 and 4,260 per 16 weeks); 1–3 weeks 45 / 65 / 85%. Every cell checked equals tuition plus room. No TOEIC Guarantee row. |
| `CN Brochure 2027 .pdf` (43 pages) | Booster Speaking: 4 one-to-one + 4 small-group + 2 evening speaking-task classes, only 4 weeks, open to all levels, a Saturday English activity. PTE Academic Intensive: 4 one-to-one + 3 small-group + 1 large-group class, 2 mission classes Mon–Thu, mock test Friday 9–11; 4–8 weeks; own laptop and headphones. Light ESL: 18 or older, the new 2 + 2 + 1 classes. Weekend Special Program: Sat–Sun 8:50–15:25, at least 5 students. TOEIC Guarantee is still a course (550 / 670 / 800 to 700 / 800 / 900). |

Hand checks (General ESL, campus triple, 思达启航 10%): a registration on 2026-12-31 for arrival 2027-01-03, 4 weeks = 120 + 900 + 810 − 171 = 1,659. A registration from 2027-01-01, 4 weeks = 150 + 900 + 830 − 173 = 1,707; 12 weeks = 150 + 2,700 + 2,490 − 519 = 4,821; two students = 2 × 1,707. The tests cover each of these.

Left out: PTE's “预计可提升10–25分” (a promised result), the Booster teachers' IELTS scores, the Teacher Training Program and the Premium Junior IELTS Camp (no price on the sheet).

TOEIC Guarantee has no row on the 2027 price list, so it is left off the page (user decision 2026-12-04: write only what the files give). PTE runs 4–8 weeks in the brochure but is priced for 1–24 weeks on the list: the note keeps the brochure's period and says to confirm a longer stay with the school. The school's 120-dollar pre-arrival cancellation fee is not shown (user decision 2026-12-04, Philinter only).

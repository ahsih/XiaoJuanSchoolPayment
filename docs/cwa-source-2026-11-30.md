# Curious World Academy (CWA) — source record (2026-11-30)

Internal record of what the CWA page (`pages/philippines/curious-world-school/`) takes from which file. Never cite these
sources on the page.

## Files received 2026-11-30 (WeChat, from the user)

| File | Date / version | Used for |
| --- | --- | --- |
| `CWA-2027年价格表.pdf` (6 pages, image) | 2027; registrations from 2027-01-01; local fees from 2027-01-03 | Every course+room+meals package price for 1–24 weeks (General English: ESL Standard / Intensive / Super Intensive and Workcation; Test course IELTS/TOEFL/TOEIC: Standard / Intensive / Super Intensive), VAT included, registration 150 dollars, short stays 45/65/85% of 4 weeks, 5+ weeks = 4 weeks ÷ 4 × weeks, long-term discount (8–11 weeks 20, 12–15 weeks 40, 16–19 weeks 60, 20–23 weeks 80, 24 weeks 100 dollars), course change after arrival 1,000 pesos, three meals every day (Monday–Sunday), extra night or night before 2,000 pesos, summer surcharge 60 dollars per week for study 2027/07/04–08/28. Local fee list: SSP 7,800, SSP E-CARD 4,500, ACR-I CARD 4,500 (from week 9), ID card 500, electricity 900 / water 400 / cleaning management 700 per week, airport transfer 1,600, deposit 1,500, visa extension for a 59-day visa (9–12 weeks 5,130, 13–16 weeks 11,530, 17–20 weeks 16,960, 21–24 weeks 21,390, cumulative), paid at the orientation. Summary pages: tuition per 4 weeks (General English 700; TOEIC, TOEFL, IELTS, Business, Working Holiday 800; Workcation Light 500, low season only), intensity add-on (Standard 0, Intensive +200, Super Intensive +300), daily lessons (Standard 4 one-to-one + 2 group + 1 optional group; Intensive 6 + 1 + 1 optional; Super Intensive 7 + 1 optional; Workcation 3 one-to-one, General English only, low season April–June and September–January), accommodation per 4 weeks (quad 700, triple 800, twin 900, single 1,400), parent-child: parents may book accommodation only. |
| Partner notice text (WeChat) | 2026-11-30 | 2027 list in force for every student registering from 2027-01-01; local fees changed; summer surcharge 60 dollars a week. The Google Drive link in the notice was not opened. |

## Files read 2026-12-03 (school Google Drive "CWA CN 中国", link from the partner notice)

| File | Date / version | Used for |
| --- | --- | --- |
| `2026年 价格表.pdf` (6 pages) | 2026 (Drive 2025-11-05) | Same course, room and long-term-discount prices as 2027, so registrations up to 2026-12-31 quote the same package prices. 2026 local fees: electricity 800, water 300, cleaning 600 a week, pickup 1,500 (other rows as 2027); used for arrivals before 2027-01-03. Its 2026 summer surcharge (25 dollars, 2026/06/28–08/29) is past and not used. |
| `2027 calendar curious world academy.pdf` | 2027 (Drive 2026-10-08) | Holiday table. Page 1 lists the holidays; the month grid on page 2 also marks Aug 6 and Sep 9 (shown as provisional). Eid dates are not fixed yet. |
| `CWA语言学校 宣传册.pdf` | Drive 2025-11-23 | Daily timetable, class length, group size, campus facts, dorm rules (curfew, outings, attendance). |
| `校园介绍`, `课程介绍` (Google Docs, Chinese) | Drive 2026-11-18 | Office and lobby hours, age rules (from 5; 5–15 with a guardian; 16–17 alone), course types. Their staff-nationality list (with a bare 台湾) is not used. |
| `入学前说明指南.pdf`, `入学指南.pdf`, `学生入住指南.pdf` | Drive 2026-01 | First day (Monday 08:00 lobby, orientation and level test), check-in and check-out, meals and hours, laundry, cleaning, clinic. |
| Textbook fee list (PDF) | — | First textbook free; later books about 1,000–1,800 pesos. Individual titles are not listed on the page. |
| Refund policy (Google Doc) | — | Not on the page (no refund section unless the user asks). |
| Off-season offer flyer `全年度淡季优惠` (image) | undated; its peak line 7/4–8/28 matches 2027 | Discounts by enrolled weeks (4/8/12/16/20/24 weeks: 300/650/1,000/1,350/1,700/2,050 dollars, none for 1–3 weeks), registration waived from 8 weeks, 5 online lessons after graduation; no offer for peak entries; the school may end it at any time. On the page since 2026-12-03 with the user's decisions (see below). |
| Photo folders 1–11 (campus, restaurant, accommodation, pool, lessons, lesson rooms, yoga, gym, nearby) | Drive 2024-10 to 2025-11 | Gallery and room photos in `public/assets/cwa/` (resized JPEG, metadata stripped). Left out: SM City, nearby shops, Zumba, panoramas, photos with brand logos, the welcome kit, the router shots with Wi-Fi labels, and single-room photos that show a second bed. |
| Room walk-through videos (twin, triple, quad) | Drive | Cut to 0:16 / 0:27 / 0:30, re-encoded H.264 1280×720 at about 2.2 Mbps with BT.709 colour (the HDR source turned green without it). The single-room video shows two beds and is left out; the promo films are left out. |

## Calculation choices

- Prices live in the content document `cwa-content-config.ts`; the page is on the shared template (`cwa-page-quote.ts`).
  `cwa-school-page.spec.ts` reproduces nine full rows of the school's table (1–24 weeks), the 24 local-fee totals of
  the 2027 list, two totals of the 2026 list, a group quote and the peak, Workcation and visa rules.
- The calculator offers 1–24 weeks, because the long-term discount past 24 weeks is not given.
- Business and Working Holiday are priced like the TEST course (800 tuition), as the summary page lists them.
- Local fees: the school's table assumes a 59-day entry visa. A 30-day entry adds a first extension of about 5,130
  pesos at week 5 and then follows the 59-day steps (user decision 2026-12-03).
- Local fees go by arrival date: from 2027-01-03 the 2027 amounts, before it the 2026 amounts (user decision
  2026-12-03).
- Workcation Light is blocked when any day of the course falls outside April–June or September–January.
- School fees (dollars) and local fees (pesos) are shown separately and never added.

## Removed from the page (not in the 2027 list)

- Weekend extra classes (12,000 yen a week) and extra one-to-one classes (6,000 yen a week).
- The 2026 summer surcharge note of about 5,000 yen a week and the registration fee range of 100–150 dollars.
- 英检 from the TEST course.

## Videos (2026-12-03)

| Source | Used for |
| --- | --- |
| School YouTube channel `@cwaschool`, "Curious World Academy Campus Tour" (2:37, about 2026-07) | `campus-tour.mp4` with Chinese subtitles; Wi-Fi label, a student's name tag and a clinic company's QR posters mosaicked |
| School YouTube channel `@cwaschool`: student interviews (2025-11 to 2026-05), Shorts (2026-05/06), events, intro film `Hm44BEM5hwc` (2026-01), drone and yoga clips | `CWA_OFFICIAL_VIDEOS` (2026-12-04) with Chinese subtitles and mosaics; details and exclusions in `docs/agents/schools/cwa.md` |
| School Drive folder 视频指南: `1cn`–`6cn`, `8cn`, `10cn` (the school's Chinese versions of its Shorts) | Same list, re-encoded with mosaics; they replace the YouTube copies of those Shorts |

## User decisions 2026-12-03 (answers to the open questions)

1. 30-day visa: use the cross-school rule. The first extension (30 to 59 days) is the usual Cebu fee of about 5,130
   pesos (B'Cebu, SMEAG Encanto, CPILS's 2027 note), then the school's 59-day steps; ACR with the first extension.
2. Parents' accommodation-only prices include meals.
3. Holidays (revised the same day): list the school's calendar as the school wrote it, without changes. Every named
   day on the list page, weekend days included; EDSA (Feb 25) as the school's special working day; Aug 6 and Sep 9
   (circled on the month grid, no name) as 学校假日; the two Eid days (TBA) in the footnote.
4. Local fees go by arrival date.
5. Off-season offer: the peak follows CPILS's 2027 offer blackout (class start 2027-05-31 to 08-29); it stacks with the
   long-term discount; it continues in 2027. Weeks between tiers take the highest tier reached (our reading of the
   flyer's 4-week tiers).

## Open questions

None at present.

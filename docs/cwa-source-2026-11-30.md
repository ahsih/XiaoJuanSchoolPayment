# Curious World Academy (CWA) — source record (2026-11-30)

Internal record of what the CWA page (`pages/philippines/curious-world-school/`) takes from which file. Never cite these
sources on the page.

## Files received 2026-11-30 (WeChat, from the user)

| File | Date / version | Used for |
| --- | --- | --- |
| `CWA-2027年价格表.pdf` (6 pages, image) | 2027; registrations from 2027-01-01; local fees from 2027-01-03 | Every course+room+meals package price for 1–24 weeks (General English: ESL Standard / Intensive / Super Intensive and Workcation; Test course IELTS/TOEFL/TOEIC: Standard / Intensive / Super Intensive), VAT included, registration 150 dollars, short stays 45/65/85% of 4 weeks, 5+ weeks = 4 weeks ÷ 4 × weeks, long-term discount (8–11 weeks 20, 12–15 weeks 40, 16–19 weeks 60, 20–23 weeks 80, 24 weeks 100 dollars), course change after arrival 1,000 pesos, three meals every day (Monday–Sunday), extra night or night before 2,000 pesos, summer surcharge 60 dollars per week for study 2027/07/04–08/28. Local fee list: SSP 7,800, SSP E-CARD 4,500, ACR-I CARD 4,500 (from week 9), ID card 500, electricity 900 / water 400 / cleaning management 700 per week, airport transfer 1,600, deposit 1,500, visa extension for a 59-day visa (9–12 weeks 5,130, 13–16 weeks 11,530, 17–20 weeks 16,960, 21–24 weeks 21,390, cumulative), paid at the orientation. Summary pages: tuition per 4 weeks (General English 700; TOEIC, TOEFL, IELTS, Business, Working Holiday 800; Workcation Light 500, low season only), intensity add-on (Standard 0, Intensive +200, Super Intensive +300), daily lessons (Standard 4 one-to-one + 2 group + 1 optional group; Intensive 6 + 1 + 1 optional; Super Intensive 7 + 1 optional; Workcation 3 one-to-one, General English only, low season April–June and September–January), accommodation per 4 weeks (quad 700, triple 800, twin 900, single 1,400), parent-child: parents may book accommodation only. |
| Partner notice text (WeChat) | 2026-11-30 | 2027 list in force for every student registering from 2027-01-01; local fees changed; summer surcharge 60 dollars a week. The Google Drive link in the notice was not opened. |

## Calculation choices

- `cwa-2027-pricing.ts` holds the four-week prices; `cwaPackageFee` reproduces every cell of the 2027 tables
  (`cwa-2027-pricing.spec.ts` checks nine full rows, 1–24 weeks, and the 24 local-fee totals). The calculator offers
  1–24 weeks only, because the long-term discount past 24 weeks is not given.
- Business and Working Holiday are priced like the TEST course (800 tuition), as the summary page lists them.
- Local fees: the school's table assumes a 59-day entry visa. On a 30-day entry the quote charges ACR from week 5 (cross-school
  rule) and shows the extension amount as 待学校确认, because the school gives no 30-day prices.
- Workcation Light is blocked when any day of the stay falls outside April–June or September–January.
- School fees (dollars) and local fees (pesos) are shown separately and never added.

## Removed from the page (not in the 2027 list)

- Weekend extra classes (12,000 yen a week) and extra one-to-one classes (6,000 yen a week).
- The 2026 summer surcharge note of about 5,000 yen a week and the registration fee range of 100–150 dollars.
- 英检 from the TEST course.

## Open questions

1. Prices for registrations before 2027-01-01: the page shows only the 2027 prices and says that registrations up to
   2026-12-31 follow the school's 2026 list, which we do not have on file.
2. Visa extension fees for a 30-day entry visa (the school's table covers a 59-day visa only).
3. Whether the parents' accommodation-only price includes meals.
4. Textbook fees are not in the price list.

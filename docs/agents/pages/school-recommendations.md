# Philippine school recommendation pages

Record for the `/philippines-study/recommendations/*` pages, which all come from one data-driven component, `pages/philippines/school-recommendation/` (`recommendationPages` in its `.ts`, chosen by the route's `recommendationKey`). Record new decisions about these pages here.

| Route | Key | Page |
| --- | --- | --- |
| `ielts-schools` | `ielts` | 雅思备考学校推荐 |
| `budget-schools` | `budget` | 性价比学校推荐 |
| `family-schools` | `family` | 亲子学校推荐 |
| `sparta-schools` | `sparta` | 斯巴达学校推荐 |
| `semi-sparta-schools` | `semiSparta` | 半斯巴达学校推荐 (added 2026-12-02) |
| `facility-schools` | `facility` | 环境设施好的学校推荐 (added 2026-12-02) |
| `beach-schools` | `beach` | 海景学校推荐 (added 2026-12-02) |
| `junior-camp` | `juniorCamp` | 青少年夏令营 |

Each page has an intro, keywords, a selection focus, four highlights, four recommended schools (one full row of four) and a four-line checklist. A new page needs its route in `app-routing.module.ts`, an `SEO_PAGES` entry in `services/seo.service.ts`, a sitemap line in server `Program.cs` and a line in `prerender-routes.txt`.

## 2026-12-02: 半斯巴达, 环境设施好 and 海景 pages

The user asked for these three school types on the 菲律宾游学 hub (`why-philippines.md`, 按需求选学校), so each got its own page. Their school lines repeat how the city guides (`cebu-study`, `baguio-study`, `clark-study`) already describe each school, with no new claims:

- 半斯巴达: EV Academy (SP1/SP2), CPI, PINES (半斯巴达为主), BECI EOP校区. Other schools the guides tag semi-Sparta: ICL, CG Banilad, Curious World, CPILS, English Fella 第二校区, Philinter, Genius (Cebu); WE Academy (Iloilo); E-Room (Bacolod, optional).
- 环境设施好: CIA, CPI, GLC (Cebu), WE Academy (Clark). Others the guides describe that way: EV Academy (现代综合校区), ELSA (自然度假校区), HLA, MONOL main campus, A&J.
- 海景: Cebu Blue Ocean, Genius English, SMEAG Encanto, QQ English Beach Front, all on Mactan. Winning's 海滨校区 is the fifth seaside school in the Cebu guide.

Wording follows the school-page rules: a sea-view room or a view of the sea is the school's allocation and is never promised (the beach page says so in its intro and checklist); room building, floor and roommates are the school's allocation; facility opening hours and extra charges follow the school's rules; no 第一/最好-style claims.

The by-style page's 半斯巴达学校 card (`school-library`) links to `semi-sparta-schools`.

Checks: open each changed page on desktop and phone widths and confirm the four school cards fill one row and nothing overflows.

# Back-office finance (planning)

The user's requirement document (`后台财务功能需求（给网站开发）.docx`, 2026-11-30, kept outside the repository) asks the employee backend to replace the finance spreadsheet: student records and orders (LX / OL), payment records (LS), school payments, company expenses, balances (BAL), a rules table, commissions, payroll, school commission checks, reminders and reports. Plan agreed so far: extend the existing student workbench (`StudentApplication`, `StudentPayment`, `SchoolCommissionPolicy`, the reminder service) instead of building a second system, and add a phase 0 first (roles, change log for every amount and status, fixed dropdown lists, Chinese date format, unsaved-change warnings, a to-do home page).

## Roles (user decision 2026-11-30)

- 管理 (Manager) is also finance: it confirms payments, records school payments, refunds, expenses and balance use, and checks commissions and payroll. There is no separate finance role.
- Employees are 管理, 顾问 (main consultant) and 助理顾问 (assistant consultant). A 顾问 sees only their own orders and commissions; a 助理顾问 only the orders they took part in. Admin stays the owner role.
- School content stays open (user decision 2026-11-30): 顾问 and 助理顾问 keep editing every school's page, prices and media as today (draft, then 管理 review and publish). Only students, orders, payments, commissions and payroll are limited to their own.

## Balance-payment reminders (user decision 2026-11-30)

Replaces today's 7-days / 1-day-before balance reminders and the requirement document's UK one-month rule.

- Course Monday: the Monday of the entry week; a Saturday or Sunday entry counts from the following Monday.
- Reminder week: CIA and every school outside the Philippines (UK, Ireland, Singapore and the other `westSchools`) start 4 weeks before the course Monday; every other Philippine school 3 weeks before. Remind from that Monday through Friday until 管理 confirms the balance.
- That Friday is the deadline and the final warning: if the balance is still unpaid, the school will cancel the place and keep the prepaid deposit. After it, the order shows red 已逾期.
- Example: entry Sunday 2026-12-27, course Monday 2026-12-28, other school, so remind 2026-12-07 to 2026-12-11 and warn on 2026-12-11.
- Reminders stop when the balance is confirmed, the order is cancelled or the student has started.
- Kept as is (owner decision 2026-12-01) after finance proposed UK 1 month, Ireland and Malaysia 3 weeks, Monday and Friday reminders then daily including weekends, and red only from the next Monday: the rule above stays.

## Exchange rates (user decision 2026-11-30)

Accounting uses the same live Frankfurter/ECB rates as quotes; there is no separate Xinhua middle-rate table. Every foreign-currency record stores the rate it used, with its date and source, so later rate changes never alter recorded amounts. School payments still record the original amount and, once known, the actual RMB deducted.

## Data migration (user decision 2026-11-30)

Migrate the existing student records, and import the finance spreadsheet, only after the new structure is built and tested. Until then staff keep using the current student workbench. Before migrating: back up the database, run the migration on a copy first and compare record counts and amounts.

## Phase 2 decisions (user decisions 2026-12-01)

- Offline main-consultant commission = (student money received − school actual cost − referral fee − assistant commission) × the consultant's rate. Assistant commission and referral fee are deducted first for every consultant, Zoe included (her 60% applies to what is left). The final commission is settled only after the school balance has been paid, so recording school payments (original amount and actual yuan) moves into phase 2.
- Staged payment (定金预发, 尾款补发, 不足冲回, 取消冲回) applies to Perrin and Lemon: prepayment = deposit received × rate, capped at the whole-order commission (Perrin ¥2,000 deposit → ¥1,020); after the school balance is paid, pay (whole-order commission − prepaid); a shortfall or a cancellation is taken back from later payroll, carried to the next month when one month is not enough. Lemon's rate is 60% from 2026-11 (was 50%).
- Finance review 2026-12-01 (Jenny, in the shared doc): the rate is chosen by the deposit date, so prepayment and top-up use the same rate. Zoe gets no prepayment: her whole-order commission is computed once it is final and accumulates until she is settled, at irregular times. Referral fees count in the student's start month and are paid with the next month's payroll. Base pay: Jenny ¥16,000, Lisa and Iris ¥2,000 each, Lemon and Perrin none.
- Assistant amounts per 4 weeks (rules table, effective dates): Lisa ¥300 from 2026-04-01, ¥400 from 2026-07-01 (regular after 3 months); Iris ¥300 from 2026-08-01, ¥400 from 2026-11-01.
- Online partner courses: "student payment" (the partner's 70% / 75%) is the yuan actually confirmed as received. 11 Talk orders record a course type, 固定课程 (70%) or 自由预约 (75%). Self-run course commission = deal price − purchased lessons × floor price; bonus lessons do not reduce it. Commission shares must add up to 100%; an order without shares does not enter payroll; each share is rounded to 0.01 with the remainder to the first person; Jenny takes no share; refunds and cancellations are taken back in the same shares. Agency orders (e.g. 优启思达's renewals) carry no internal commission.
- Reminders stay on the mini program and email; no SMS.
- Only Admin (the owner) can unlock a paid payroll month; differences go into the next month's payroll.
- Every person in the rules (Jenny, Lemon, Perrin, Zoe, Lisa, Iris) needs an employee account before phase 2 goes live; the owner invites Zoe.
- Go-live (finance review): import the 2026-12-01 spreadsheet (285 offline orders including LX-0218 and LX-0219, 129 online, 559 ledger rows, 14 balances) with original numbers, so new numbers continue at LX-0220, OL-0130 and LS-00561; also import the 629 open items of 问题明细 into the to-do list; stop today's daily balance reminder to the consultants' group so it is not sent twice.

## Still open

- Whether assistants earn on online partner courses (the requirement document's Lisa 15% / Iris none conflicts with what finance remembers).
- Whether Lemon's 60% also applies to online partner courses (still 50% in the requirement document).
- The 财务规则.md and 待办.md rule files mentioned in the requirement document were not received; phase 2 follows the requirement document until they are.

## Phase 0 built (2026-12-01, branch admin-phase0)

- Employee types: `SchoolUser.IsAssistantConsultant` marks a 助理顾问 (Identity role stays Staff). `/admin/staff-permissions` switches 顾问 / 助理顾问 / 管理 and lets Admin deactivate or restore an employee (`SchoolUser.DeactivatedAt`): login is refused, the security stamp rotates and `JwtSecurityStamp.ValidateAsync` also rejects deactivated users. Admin accounts cannot be deactivated there.
- Own students: `StudentApplication.ConsultantUserId` (主顾问) and `AssistantUserId` (助理顾问). `StudentOwnership` filters the list and every per-record endpoint for Staff; records linked to nobody stay visible to every employee until the data migration. A Staff create with no links links the creator; a Staff update cannot unlink. `/staff-permissions/directory` feeds the pickers. `ConsultantName` stays the student-facing consultant card.
- Change log: `ChangeLogEntry` rows (who, when, field, old, new, reason) for record fields (school, statuses, dates, links, fees), payments (submit, edit, confirm, return, delete), employee type and status, quote switch and receiving accounts. Changing fee amounts requires a reason (`ChangeReason`). `GET /student-applications/{id}/change-log`; the record card has 修改记录.
- Receiving accounts: `/admin/receiving-accounts` (管理), API `/finance/receiving-accounts` (new `/finance` proxy prefix). Once any active account exists, payments must pick one; a rename also renames the payments that use it.
- Balance reminders: `Services/BalanceDeadline.cs` (rule above) drives the student reminder service when a start date is known: every unpaid fee item each day of the reminder week, Friday final warning about cancellation and the prepaid deposit; fee items due before that week keep their 7-day / 1-day reminders. The 4-week schools are CIA and names matching `OverseasMarkers`; extend that list when an overseas school is added to the database. `admin-home/admin-todo.ts` mirrors the rule for the to-do page and must change with it.
- `/admin` is now 我的待办 (balance week and overdue, 14-day departures, returned payments, unsubmitted drafts, and for 管理 the review counts); the school list moved to `/admin/schools`.
- Also: login errors stay on the login page, Chinese paginator labels (`config/zh-paginator-intl.ts`), 25 schools per page, and `guard/unsaved-changes.guard.ts` plus beforeunload on the school content editor, quote-image editor and student workbench.
- Not done: native date inputs still follow the browser's language (a Chinese browser shows 2026/12/01).

## Phase 1 built (2026-12-01, branch admin-phase0)

- Orders stay `StudentApplication` (it already held one enrollment with members, course and room plans, fees, payments and documents), so the student portal and mini program are unchanged; the order fields reach employees only (`StudentApplicationDTO.order`, left out of the published snapshot). New fields: `OrderNumber` (LX-0001, generated on create, unique), `StudentProfileId`, `Country`, `PreviousApplicationId` (续费关联上一单), the student quote (`QuoteAmount`, `QuoteCurrencyCode`, `QuoteCnyAmount`, `QuoteRateDate`), referrer (`ReferrerProfileId` or `ReferrerName`, `ReferralFee`, `ReferralFeePaid`) and cancellation (`CancelReason`, `CancelledAt`). Rules: the enrollment date may not be after the start date; 已取消 needs a reason and refund handling; changing an existing quote or referral fee needs a change reason, like fees. The workbench statuses are unchanged (the requirement document's 已报名 / 签证服务 / 续费 list was not adopted; 续费 is the link to the earlier order).
- Student records: `StudentProfile`, one per person (passport name, Chinese name, gender, birth date with age, phone, email, WeChat, emergency contact, guardian required under 18, referrer, note). Same passport name (letters only, case-insensitive) plus same phone digits is refused with the existing record offered; a same passport name asks for confirmation. Staff see the records they created or whose orders they can see. Page `/admin/students`; the order editor picks or creates one (`components/student-profile-picker.component.ts`) and fills the order's name, phone and email from it when empty. Passport-page upload stays in the order's documents for now.
- School library: the order editor suggests course and room names of the chosen school (published page content, else the price tables) through a `datalist`; free text still works for older or special cases.
- Quote to order: on template school pages (not the locked CIA page) a signed-in employee sees 用这份报价新建订单 under the quote; it stores the school, course, room, weeks, start date, people and the USD total with its yuan amount and rate date in `sessionStorage` (`services/quote-order-draft.ts`) and opens `/admin/student-applications?fromQuote=1` in a new tab, which opens a new order prefilled with it.
- Ledger: confirming a student payment writes a `LedgerEntry` (LS-00001, 学生收款, stage = payment type, account, payer). A foreign-currency payment needs the yuan actually received (prefilled at the live rate; the row keeps rate, date and source). Confirmed payments cannot be edited or deleted, so ledger rows are never orphaned. Page `/admin/ledger` by month; Staff see rows of their own orders.
- Performance board: `/admin/performance` by month; an order is a deal in the month of its first confirmed payment; 主顾问 and 助理顾问 ranked separately by people, then course weeks; cancelled orders are left out; no money is shown, so every employee may see it.
- Numbering: the next number is one above the highest existing one. The spreadsheet import keeps its LX / LS numbers, so run the import before staff create orders in the new structure, or new numbers will collide with imported ones.
- Online orders (2026-12-01): `OnlineOrder` (OL-0001) with its own `OnlineOrderPayment`s, page `/admin/online-orders`, API `/online-orders`. Fields from the requirement document: student record (required), partner (思达启航, 11 Talk, CPILS), package, 25 or 50 minutes, months, lessons per month, purchased lessons (defaults to months × per month), bonus lessons, deal date, start date, expiry (defaults to start + months − 1 day), deal price in yuan, status (进行中, 已结束, 已取消 with a required reason), course account opened (yes or no only; the account and password are never stored), the 顾问 in charge and commission shares (several employees, adding up to 100%). A 顾问 sees orders they are in charge of or share in; orders linked to nobody stay visible to all. Payments need a screenshot (stored under `online/<order>/payments/` in the private student-documents folder) and, once receiving accounts exist, a listed account; confirming writes a ledger row with business type 线上课程 (`LedgerEntry.OnlineOrderId`; `StudentApplicationId` is now nullable). 全款收齐日期 is the date the confirmed yuan payments reach the deal price. Changing the deal price needs a reason. Student records list their online orders, and 我的待办 shows 管理 the online payments waiting for confirmation. The performance board still counts offline orders only.
- Not done in phase 1: school payments, refunds and expenses as ledger types, the phase 2 rules table and commissions.

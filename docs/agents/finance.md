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

## Exchange rates (user decision 2026-11-30)

Accounting uses the same live Frankfurter/ECB rates as quotes; there is no separate Xinhua middle-rate table. Every foreign-currency record stores the rate it used, with its date and source, so later rate changes never alter recorded amounts. School payments still record the original amount and, once known, the actual RMB deducted.

## Data migration (user decision 2026-11-30)

Migrate the existing student records, and import the finance spreadsheet, only after the new structure is built and tested. Until then staff keep using the current student workbench. Before migrating: back up the database, run the migration on a copy first and compare record counts and amounts.

## Still open

- The six open questions at the end of the requirement document.

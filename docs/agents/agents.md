# 代理中心 (partner agencies log in)

Partner agencies (`ReferralAgent`, see "Referrer types" in `finance.md`) log in at `/agent` and see the students they referred and their own 返佣. Employees settle each agency on the 代理 page (`/admin/referral-agents`). Built 2026-12-04 on branch `claude/agent-portal`.

## User decisions (2026-12-04)

- Every employee (owner, 管理, 主顾问, 助理顾问) may invite an agency's accounts. An agency may have several accounts: its 负责人 and its own 员工.
- An agency 员工 never sees the 返佣 we pay that agency: no profit, 待结算, 已结算, rule, settlement records or transfer screenshots. They see the students only.
- Everything else as recommended:
  - 返佣 is the existing 推荐费 of each order (the agency's rule: fixed yuan per student, or a percentage of the order's quote in yuan without local fees; still editable per order).
  - A fee counts in the start month and is 待结算 from the month after, the 推荐费 rule. A cancelled order earns nothing: what was already settled for it is taken back (扣回) in the next settlement.
  - Only the owner and 管理 mark a settlement, with the transfer screenshot (required unless the total is 0). The agency's 负责人 sees the settlement and its screenshot, and gets an email.
  - Agencies only look; they do not enter students. Only offline orders (`StudentApplication`) count; online orders (OL) are not linked to agencies.
  - For a percentage agency the 负责人 also sees each student's quote in yuan, so the 返佣 can be checked.

## Accounts

- Role `Agent` (seeded in `UserRoleInitialize`). Invitation codes `YG-AGT-…` carry `InvitationCode.ReferralAgentId` and `IsAgentStaff`; registration copies both to `SchoolUser`. A code of an archived (停用) agency is refused at registration.
- The 代理 page → 学生与账号 → 邀请负责人 / 邀请员工 makes a 7-day code and a ready message with `https://sidaqihang.com/register?code=…` (the register page fills the code in). Pending codes are listed and can be revoked by 管理, the owner or the employee who made them.
- 管理 and the owner switch an account between 负责人 and 员工 and deactivate or restore it. Deactivating sets `DeactivatedAt` and rotates the security stamp, so the agent is signed out at once.
- Login sends an Agent account to `/agent`. The portal is website-only (the mini program has no agent pages).

## What an agency sees (`GET /agent-portal/me`)

- Only orders whose `ReferralAgentId` is its agency: student name, school, start and end date, weeks, status group (未入学, 在读, 已结课, 保留, 已取消; past start or end dates count as 在读 / 已结课).
- 负责人 only: the 返佣 rule, per student the 返佣, settled amount and state (已结算 date, 待结算 ¥, 已取消 下次结算扣回 ¥, 预计 YYYY 年 MM 月结算, 保留中, 入学日期未定), totals (我的利润, 待结算, 已结算 and the last settlement date), the settlement records with each line and the screenshot (`GET /agent-portal/settlements/{id}/proof`).
- Never: order numbers, consultants, phone, email, passport, documents, payments, school costs or commission notices, internal notes, cancel reasons, other agencies or other students. The portal reads the account from the database on every call, so a deactivated account, an account without an agency or an archived agency is refused at once.
- `/agent` is `Disallow` in robots.txt and is not prerendered.

## Money states (`Services/Finance/AgentMoney.cs`)

- 应得 = the order's 推荐费, or 0 when the order is 已取消. 已结算 = the sum of its settlement lines; an order marked 已付 before settlements existed counts its fee as settled and gets an opening line (`IsOpening`, no ledger row) the first time it is settled.
- Outstanding = 应得 − 已结算: above 0 is 待结算 when the month after the start month has come and the order is not 保留, otherwise 未到结算; below 0 is 待扣回; 0 is 已结算 (or 无返佣 when nothing was ever owed).

## Settling (`/admin/referral-agents`)

- The agents table shows 返佣规则, 学生, 待结算 (number of students), 未到结算, 已结算 and accounts; 结算 opens the settle box with every payable student ticked. Deep link `?agent=<id>&settle=1` (the 推荐费 page links agency rows there instead of 标记已付, and the server refuses `PUT /finance/referrals/{id}/paid` for agency orders).
- 确认已付 sends the ticked orders, the total the screen showed, date (not in the future), method (银行转账, 微信, 支付宝, 现金, 其他), a note the agency sees, and the screenshot. The server refuses orders that are not this agency's or not payable now and a total that changed meanwhile (409). Each line writes a ledger row: 推荐费付款 (money out) or 推荐费退回 (money in, a 扣回), account = method, counterparty = agency. The order's `ReferralFeePaid` follows (paid when something is owed), so the 推荐费 page, the anomaly list and payroll stay right. The agency's active 负责人 get an email.
- The owner may undo a settlement (`DELETE`): its ledger rows and lines are removed and the orders go back to 待结算.
- Nothing else marks an agency fee paid (2026-12-04). The 推荐费 page links agency rows here, and in the 线下订单 order editor the 推荐费已付 box of an agency order is locked: it shows the saved state with a link 去代理页结算 (`?agent=<id>&settle=1`, opens in a new tab) or 看代理结算 when paid, and the editor sends the saved value back. The save path (`ApplyOrderAsync` in `StudentApplicationsController`) keeps an agency order's `ReferralFeePaid` as the settlements set it and refuses a create or update that asks to change it, with `ReferralsController.AgencyFeeMessage` (the 推荐费 page's message). An empty 推荐费 on an agency order no longer clears its 已付. Linking an order already marked 已付 to an agency is still allowed: that is the opening-line case for fees paid before settlements existed. Orders of a person referrer keep the box as before.
- Staff see the statement of their own orders only (`StudentOwnership.VisibleTo`) and no settlements.

## API

- Agent: `GET /agent-portal/me`, `GET /agent-portal/settlements/{id}/proof` (负责人 only).
- Employees, under `/finance/referral-agents`: `GET {id}/statement` (all employees), `POST {id}/settlements` (multipart, Admin/Manager), `GET settlements/{sid}/proof` (Admin/Manager), `DELETE settlements/{sid}` (Admin), `POST {id}/invitations` and `DELETE {id}/invitations/{invId}` (all employees; revoking: Admin/Manager or the creator), `PUT {id}/accounts/{userId}` (Admin/Manager). `GET /finance/referral-agents` now returns `due`, `dueCount`, `notDue`, `settled` and `accounts`.
- Data: `AgentSettlement` (agency, `PaidOn` wall-clock date, method, net amount, note, proof in the private MoneyFiles folder `agent-settlements/<agent>/<settlement>/`, author) with `AgentSettlementLine` (order, amount, `IsOpening`, `LedgerEntryId`); `SchoolUser.ReferralAgentId` / `IsAgentStaff`; `InvitationCode.ReferralAgentId` / `IsAgentStaff`. Migration `AddAgentAccountsAndSettlements`.

## Verified

- Settled-order agency lock, locally 2026-12-04: 9 API checks (another agency or none refused once settled, other edits save and reply `agentSettled`, the list flags only settled orders, an unsettled agency order and a non-agency order change referrer as before, after the owner's undo the agency can change) and the editor at 375 px and desktop.
- Order editor lock, locally 2026-12-04: 11 API checks (agency order ticked on create or edit refused, unticking a settled one refused, other edits and an empty fee keep 已付, person referrer ticks and unticks, 推荐费 page still refuses) and the editor at 375 px and desktop.
- Locally 2026-12-04: 86 API checks (invitations by Staff, 负责人 vs 员工 visibility, other agency hidden, no leaked fields, agents refused on employee and student endpoints, Staff statement scope, settle validations, ledger rows, opening lines, undo, account switch and deactivation, archived agency) and the desktop and 375 px layouts of `/agent` and the 代理 page.

## Limits and decisions

- An order settled with its agency keeps that agency (user decision 2026-12-04). Once the order has `AgentSettlementLines`, the save path (`ApplyOrderAsync`) refuses a change of `ReferralAgentId` (another agency, or none) with 这个订单的推荐费已经和代理结算过，不能直接改代理；请先在“代理”页撤销那次结算。 The order editor shows the agency locked with that hint and a link to `/admin/referral-agents?agent=<id>` (the order list and the order save send `order.agentSettled`; other replies leave it null and the editor keeps the known state). To move such an order, the owner undoes the settlement on the 代理 page first. An order without settlement lines, or a non-agency order, changes referrer as before.
- Agent login in the WeChat mini program: not planned (user decision 2026-12-04): agencies use `/agent` in the phone browser.

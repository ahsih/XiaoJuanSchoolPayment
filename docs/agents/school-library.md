# School file library (学校资料库)

Built 2026-12-01 on branch `admin-phase0` from the user's decisions of that day. Record later decisions about this feature here.

## What it is

Each school has a fixed library of files (规章制度, 新生手册, 假期表, 优惠信息, 其他) that staff upload once, review once and then give to the students enrolled at that school. Students mostly read them in the WeChat mini program 学员中心; the website `/student` shows the same list.

## User decisions (2026-12-01)

- Every employee uploads (Admin, 管理, 顾问, 助理顾问). Each new file and each replacement version is reviewed once, by a 主顾问 (Staff who is not `IsAssistantConsultant`), 管理 or the owner. Until it is approved nobody can give it to a student.
- Giving an approved file to a student needs no further review; any employee, assistants included, may add it to an order by hand.
- After the deposit is in and the contract is signed, the consultant presses 合同已签 on the order. From then on the student's account shows the approved 学生可见 files of the order's school (school-wide files plus files for the order's campus). Superseded: files open when the order is published (2026-12-02), and since 2026-12-05 each order ticks its files ("Files per order" below).
- Link, don't copy: a student always sees the current approved version, so an updated 假期表 reaches everyone at once (in their account; they are told only by 通知学生, below). Older versions stay in the history with uploader, reviewer and dates.
- Each file has school, optional campus, category, title, the year or dates it applies to (free text), and a visibility level (three levels since 2026-12-04, see "Visibility levels" below). Only 学生可见 files ever reach a student, by any route (合同已签 display, manual add, student link, 转发). Agency material (commission, agency rules, NET rates, payment deadlines) goes in 仅管理.
- The mini program is required; its release is planned with the user (below).

## Defaults chosen while building (confirmed by the user 2026-12-01 unless marked)

- A 主顾问 cannot approve their own upload (another 主顾问 or 管理 must); 管理 and the owner may approve their own, as they publish their own drafts (confirmed).
- (Superseded 2026-12-04 by "Visibility levels": 仅内部 used to mean the owner account only.)
- Only 管理 and the owner delete a file from the library (`ArchivedAt`; history and stored files are kept) (confirmed). An uploader may withdraw a version that was never approved; a document left with no version is removed.
- One waiting version per document: a new version can be uploaded only after the waiting one is approved, returned or withdrawn. Returning needs a reason.
- Adding a file (2026-12-03): the 上传资料 form takes a file by button, drag-and-drop or paste anywhere on the page while the form is open; a pasted screenshot is named `截图-日期-时间.png`. 上传新版本 uploads at once, so it takes a drop on its button or a paste while its 新版本说明 box has focus. Same types and 30MB limit for all three (`appFileDrop`, see AGENTS.md).
- 合同已签 can be taken back only by 管理 or the owner, with a reason (confirmed). A cancelled order (已取消) shows no automatic files and cannot be confirmed; files added by hand stay until removed.
- The order panel warns, but does not block, when the order has no confirmed payment yet.
- Campus: an order has an optional `Campus` (set in its 学校资料 panel, choosing from the campuses used in that school's library). A file without a campus goes to every 合同已签 order of the school; a file with a campus only to orders with the same campus. An order without a campus gets only school-wide files.
- Files: PDF, JPG, PNG, WebP, DOCX, XLSX up to 30 MB, checked by their first bytes. Browsers preview PDF and images; Word and Excel are downloaded (the mini program opens all of them with `wx.openDocument`).
- Links: staff 打开/下载 links last 1 hour; the student's own website links last 1 hour (the page makes new ones on every load). 复制学生链接 (a 24-hour raw file link) was replaced by 转发 on 2026-12-04 (below); file links it already handed out keep working until they run out.

## Code

- Models `Data/Models/SchoolLibrary.cs`: `SchoolLibraryDocument`, `SchoolLibraryFileVersion` (`ReviewStatus` PendingReview / Approved / Returned; `StorageKind` cos or local), `StudentLibraryGrant` (manual adds, unique per order and document). `StudentApplication` gained `ContractSignedAt`, `ContractSignedByUserId`, `ContractSignedByName` and `Campus` (shown read-only in `StudentOrderFieldsDTO`; never part of the student snapshot). Migration `20261201173915_AddSchoolLibrary`.
- `Services/SchoolLibraryService.cs`: storage, link signing, and `FilesForApplicationsAsync`, the one rule for what a student sees (used by the student endpoints, the order panel and its preview).
- Storage: with `TencentCos__Enabled=true`, objects go to the private bucket under `TencentCos:LibraryKeyPrefix` (default `<KeyPrefix>/library`, i.e. `school-media/library/schools/<school>/<version>.<ext>`, inside the prefix the COS key can already write) with `Cache-Control: private, no-store`; otherwise under `<StudentDocuments:RootPath>/school-library/<school>/`. Files are always streamed through the server (never a COS redirect), `no-store`, `noindex`.
- Signed links `/school-library/f/<version>?e=&p=&s=` are HMAC-signed with a key derived from the JWT signing key (purpose v staff, s student link, m student's own); a restart with the random fallback JWT key invalidates them. Student-purpose links are re-checked on every open (still 学生可见, approved, not deleted).
- Controller `Controllers/SchoolLibraryController.cs`, route `/school-library` (dev proxy entry added):
  - employees: `GET /school-library` (list with `canReview`, `canDelete`, `pendingCount`), `GET /{id}/versions`, `POST /` (multipart upload), `POST /{id}/versions`, `PUT /{id}`, `POST /versions/{v}/approve`, `POST /versions/{v}/return`, `DELETE /versions/{v}` (withdraw), `DELETE /{id}` (管理); each listed document carries `forwardPath`, `forwardTitle` and `forwardExpiresAt` when it may be forwarded;
  - anyone with a 转发 link: `GET /school-library/share/{token}` (no sign-in; see 转发 below);
  - an order: `GET /applications/{id}`, `POST /applications/{id}/contract-signed` `{ campus }`, `POST .../contract-signed/undo` `{ reason }` (管理), `PUT .../campus`, `POST .../grants` `{ documentId }`, `DELETE .../grants/{documentId}`; same access rule as the order workbench (`StudentOwnership`);
  - students: `GET /school-library/me` (groups per order with `downloadPath` and `viewUrl`), `GET /school-library/me/files/{documentId}` (JWT download for the mini program).
  - Uploads, reviews, visibility changes and deletions are written to `ChangeLogEntries` (`EntityType` SchoolLibrary); 合同已签, campus and manual adds are written to the order's 修改记录.
- Website: `/admin/school-library` (`pages/admin-school-library/`; since 2026-12-03 no menu item: it opens as the 资料 tab of each school workspace, and the cross-school page stays for the review links in 我的待办): filters, upload, review, versions, edit, copy link, and side-by-side comparison of any two versions (two columns on desktop, stacked at phone width, Esc closes). The order dialog has `components/student-library-panel.component.ts` (合同已签, campus, what the student sees now and after confirming, manual add and remove); the order card shows a 合同已签 tag. `/student` has a 学校资料 section. Client service `services/school-library.service.ts`.
- Mini program (`../SiDaQiHangWeChat`): `utils/student-api.ts` `getMySchoolFiles()`, and a 学校资料 panel in `pages/student/student` that opens files with the existing `onOpenFile` / `openPrivateFile` (download with the JWT, then `wx.openDocument` or image preview).

## Release order

1. Deploy the website and API (the migration runs on startup). Nothing changes for students until a file is approved and an order is confirmed.
2. Release the mini program with the 学校资料 panel. Older mini program versions simply do not show the section; the website `/student` shows it at once. The download domain is the already-configured `sidaqihang.com`.

## Local check (2026-12-01)

Run against a separate local database `SchoolPayment_library_test` with COS off (local disk storage). An API script covered 40 checks, all passing: an assistant's CPILS upload cannot be approved by the assistant, given to a student or linked until a 主顾问 approves it; after 合同已签 and approval the CPILS student sees and downloads it (JWT path and signed link); another student does not; the assistant adds it to a PINES student by hand without review; 仅内部 files never show, cannot be added or linked; version 2 waits while students keep version 1, then reaches both students; a 主顾问 cannot approve their own upload; switching to 仅内部 hides the file at once; 合同已签 is in the order log. In the browser: the library page, side-by-side comparison at 1280 px (two columns) and 390 px (stacked), the order panel and `/student` at 390 px, with no horizontal overflow. COS storage itself was not exercised locally (it would write to the real bucket); check one upload after deploying. Commands: `dotnet build XiaoJuanSchoolPayment.Server/XiaoJuanSchoolPayment.Server.csproj`, `npm --prefix xiaojuanschoolpayment.client run build`, and `npm run typecheck` in the mini program repo.

## Visibility levels (user decision 2026-12-04)

The user asked for a switch on every file with three levels, so that some files stay away from 助理顾问 and from partner agencies (代理), who will get library access later:

| Value | Label | Who sees it |
| --- | --- | --- |
| `Student` | 可给学生 (学生可见 until 2026-12-05) | the students whose orders tick it ("Files per order" below), and everyone in the company |
| `Internal` | 仅内部 | everyone in the company (老板, 管理, 主顾问, 助理顾问) and, once agencies get library access, agencies; never students |
| `Leads` | 仅管理 | 老板, 管理 and 主顾问 only: commission, agency rules, NET rates and other agency-only material; never 助理顾问, agencies or students |

- This replaced the owner-only 仅内部 of 2026-12-01. Migration `LibraryVisibilityLevels` moved the files that were owner-only (two SMEAG 报价规则与佣金（代理专用） files) to 仅管理, so they did not open to the whole company.
- 仅管理 is the reviewer set (`Me.CanSeeLeads` = `CanReview`: 老板, 管理, 主顾问). For everyone else such files are left out of the list, the counts, 我的待办 and every endpoint (404), and they can neither upload nor switch a file into 仅管理 (`LeadsOnlyProblem`). Upload notices go to the reviewers (`Recipients.ContentReviewers`), who see every level.
- The switch: each file's level is a small select in its badge row (`changeVisibility`), saved at once after a confirmation that says who will see it; on failure it springs back. 仅管理 appears only for those who see it. Making a file 学生可见 still needs a reviewer (server and page); hiding one anyone may do. The edit form no longer has a 可见范围 field. The upload form offers the three levels with who sees each; filter chips 仅内部 and (for reviewers) 仅管理.
- Agencies: the `Agent` role still has no library access (`Employees` = Admin, Manager, Staff). When it is added, agencies see 学生可见 and 仅内部 files and never 仅管理.
- Leaving the 7 student handbooks with a bare 台湾 as 学生可见 was the user's choice the same day (they had already been approved).

## 我的待办 and student notices (added 2026-12-01)

- 我的待办 has a 学校资料库 panel from `GET /school-library/todo`: 等你审核的资料 (waiting versions this employee may review: 主顾问, 管理 and the owner; a 主顾问's own uploads are not counted) linking to the library's 待审核 tab, and 你上传后被退回的资料 (their uploads whose newest version was returned) linking to 已退回.
- 审核与发布 shows the same count as 学校资料待审核 with a link to the library's 待审核 list, and the count is part of its menu number and of the 等待审核或确认到账 tile on 我的待办 (2026-12-04). Before, the owner found nothing to approve there: 46 files uploaded under the owner's own account sat only in the 我的待办 panel, and the uploader never gets the 提醒 for their own upload.
- Students are told by email, and by WeChat when bound (the Progress template, `IStudentNotifications.SchoolFilesShared`), once per student even with several orders, when: 合同已签 opens files (已开放, every automatic file in one message); a file is added by hand (新增); a 学生可见 file is approved for the first time or made 学生可见 again (新增) or gets an approved new version (有更新), to every student who sees it; a campus picked after 合同已签 opens more files (新增, only the new ones). Nothing is sent for 仅内部 files, unapproved versions, orders without 合同已签 or students without an account. Checked locally: exactly three queued emails for 合同已签, a new version and a manual add, none for an approval before 合同已签 or for a 仅内部 file.

## 转发 to a student's WeChat (added 2026-12-04)

User request 2026-12-04: every library file can be 转发 to a student's WeChat. Built after `pages/video-share.md`; the defaults below were chosen while building and can be changed.

- **Which files:** only approved 学生可见 files (`SchoolLibraryService.IsGivable`). 仅内部 files never get the button, the list carries no link for them, and the share endpoint refuses them even on an older link; 待审核 or 已退回 files have no approved version and cannot be forwarded (the existing rule: nothing reaches a student before approval). A file with a newer version waiting is forwarded with its approved version. Every employee may forward, assistants included, like giving a file to an order by hand.
- **Admin button:** 转发 sits beside 打开/下载/对比 on the approved version (it replaced 复制学生链接). The link comes with the list, so the action runs inside the click: on a computer it copies 「title + line break + link」 to paste into a WeChat chat; on a phone (coarse pointer) it opens the system share sheet; inside WeChat it opens the student page itself with the one-time 「点右上角 ··· 发送给朋友」 hint, as `/video/` does. If the clipboard refuses, a box shows the link to copy by hand. A note under the file says 「链接长期有效，资料删除或改为仅内部后失效」 and has 看看学生打开的样子.
- **Link:** `https://sidaqihang.com/file/<token>`. The token is the document id (22 base64url characters) and a 128-bit HMAC of it (22 characters) with the library's link key, with no dot, because the SPA fallback (`{*path:nonfile}`) never serves a last segment with a dot. It points at the document, not a version: the student always sees the current approved version ("link, don't copy"), and every 转发 of one file gives the same link.
- **No end date (user decision 2026-12-04, 「有效期要长期有效的，除非这个文件我删除了」):** the link works until the file is deleted (删除 archives it), switched to 仅内部 or left without an approved version; it is checked on every open, so each of these stops it at once, and switching back to 学生可见 makes it work again. The first deployed version gave 7-day links with the expiry (base 36) between id and signature; those are still accepted until their date (`OldForwardLinkLifetime`). The links depend on the JWT key, which is kept in the `ServerSecrets` table since 2026-12-04; a changed `Jwt:Key` breaks every 转发 link already sent, so never rotate it casually.
- **No storage address leaves the server:** the page gets hour-long `/school-library/f/…?p=s` links made on each open (streamed through the server with range support, `no-store`, `noindex`), never a COS URL or a long-lived signature. The share data is `no-store`; `/file/` is `noindex` (`SECTION_SEO`) and disallowed in `robots.txt`; it is not in the sitemap, navigation or prerender lists.
- **Student page** (`pages/library-file-share/`, route `file/:token`): the site navbar, the file's category, title, school (full name), 适用 and update date, then the file: PDFs drawn page by page with pdf.js (`pdf-pages-viewer.ts`), so they show inside WeChat on Android, which has no PDF viewer; images inline (long-press to save in WeChat); Word and Excel as a card with the buttons. Below: 打开原文件, 下载 and 联系顾问 (the consultants' QR codes in a sheet, not a floating button, so nothing covers the document), a WeChat hint (「在浏览器打开」 to download) and 「这个链接长期有效，打开的总是这份资料的最新版本」. A broken or refused link shows the server's message and 联系顾问. The browser tab title is the forward title, which WeChat's ··· card uses.
- **Forward title** (`ForwardTitle`): the school's short name (the DB name without the leading country and city and a trailing 语言学校, e.g. 「TALK Academy」) plus the title, unless the title already names the school (its first word, such as TALK, as a whole word), e.g. 「TALK Academy 教师、雅思培训与教材介绍」, 「TALK 2026年行事历」.
- **pdf.js:** version 4.10.38, legacy build, self-hosted in `public/assets/pdfjs-4.10.38/` (`pdf.min.mjs`, `pdf.worker.min.mjs`, `cmaps/` for Chinese fonts, Apache-2.0 `LICENSE`), copied from the npm package rather than added as a dependency, and loaded at run time only on a PDF page (no CDN, which mainland China may block). `Program.cs` serves `.mjs` as JavaScript and `.bcmap` as binary. Pages are drawn when they come near the screen at up to 1.5× the screen's pixel ratio (capped for iOS canvas limits) and cleared far away. To update, copy the same files from a newer `pdfjs-dist` into a new versioned folder and change `PDFJS_BASE`.
- **Not done:** no mini program page; a consultant using the admin inside the mini program web-view gets the ··· hint like `/video/`. Forwards are not logged.

Checked locally 2026-12-04 against a separate database with COS off: an API script (38 checks: links only on approved 学生可见 files, page link (then 7 days, permanent since the same day) and hour-long file links, PDF inline with range requests, altered or swapped tokens refused, 仅内部 switch and deletion stop old links, `/file/` served by the SPA fallback, pdf.js and cmaps served with the right types, robots.txt); in the browser a 4-page TALK PDF and a calendar image at 375 px (no overflow, all pages drawn, title in the tab, robots `noindex`), and 转发 on the admin list (button only on the approved 学生可见 files). Tests: `npx ng test --watch=false --browsers=ChromeHeadless --ts-config=tsconfig.library-share.spec.json --include=src/app/pages/library-file-share/library-file-share.component.spec.ts --progress=false` (client folder, 5 specs).

## Related

- 中介发票, the 助理顾问 ledger filter and the order editor review (statuses: 已签合同 is the 合同已签 confirmation), decided the same day, are recorded in `finance.md`.

## 通知学生 (user decision 2026-12-04)

Approving a 学生可见 version, making a file 学生可见, 合同已签, a campus change and adding a file to an order no longer email or WeChat anybody. Each order whose student sees the file gets a waiting line in its 提醒学生 (`StudentNotice`, see `student-portal.md`).

- The library page shows `N 个学生还没通知` on the file and a 待通知学生 tab (`?status=notice`; 我的待办 links it as 学校资料更新了、还没通知学生). The badge opens the 通知学生 panel (it also opens by itself after approving): the line the students read, the waiting students this employee can see (顾问 their own students, 管理 and the owner everyone; others are only counted), all ticked, with how each can be reached, 发邮件 / 发微信, 通知选中的 N 个学生 and 选中的不用通知.
- Sending goes once per student account (several orders of one student get one message) and clears only that file's line; the rest of the order's notice keeps waiting. Students the system cannot reach are listed for their consultant.
- Endpoints: `GET /school-library/{id}/student-notice`, `POST /school-library/{id}/student-notice` (`{ applicationIds, email, weChat }`), `POST /school-library/{id}/student-notice/skip`; the document list carries `noticeWaiting`, the to-do `toNotify`.

## Files per order (user decision 2026-12-05)

The user wanted each order to choose which school files its student sees, so the library can hold many internal files and each student sees only what fits them. The user also asked for a preview of every file, with a download button, so the reviewer can check a file before approving it; reviewers stay 老板, 管理 and 主顾问 (the user kept 管理 when asked).

- **Label:** `Student` is shown as 可给学生 (it was 学生可见): the file may be given to a student, and nobody gets it unless their order has it ticked.
- **Checklist:** the order dialog's 学校资料 panel lists every approved 可给学生 file of the order's school (school-wide and the order's campus) with a box each, plus files of other campuses or schools that this order ticked (added from the select below the list). Any employee who sees the order ticks or unticks, without review (`PUT /school-library/applications/{id}/files/{documentId}` `{ show }`; the older `POST .../grants` and `DELETE .../grants/{documentId}` do the same). Each row says why: 默认勾选, 没有勾选, 勾选/取消勾选：name, or the system notes below. The student sees the ticked files only while the order is open (`OpensSchoolFiles`: published or 合同已签, school chosen, not cancelled); the panel says which.
- **Defaults:** 规章制度, 新生手册 and 假期表 of the order's school and campus (`SchoolLibraryService.DefaultCategories`) are ticked unless unticked; everything else is ticked by hand.
- **New files:** a file that becomes available to students for the first time (approved while 可给学生, or switched to 可给学生 after approval; `SchoolLibraryDocument.FirstGivableAt`) does not reach orders that are already open: each open order that would get it as a default gets an unticked row (`StudentLibraryGrant.Hidden`, shown as 报名后新增的资料，需要时勾选), so its consultant decides. Orders opened later get it as a default. The same happens when an edit moves a file into more orders' defaults (category or campus changed). Hiding a file and showing it again does not do this: everyone who had it gets it back.
- **Data:** `StudentLibraryGrant` is now one choice per order and document (`Hidden` = unticked). One rule in `SchoolLibraryService.FilesForApplicationsAsync`; the counts (`StudentCountsAsync`), 通知学生 recipients (`RecipientOrdersAsync`) and the panel (`ApplicationViewAsync`, `Choices`) follow it. 合同已签 queues 已开放 for every file that became visible with it.
- **Migration `LibraryOrderChoices`:** students of open orders kept every file they saw: the other categories of their school and campus became ticked rows (`系统：改版前学生已能看到`), and every approved 可给学生 file got `FirstGivableAt`, so approving or unhiding it later does not take it from anyone. Files still waiting for review (the 2026-12-04 upload batch) are new when approved: open orders get them only when ticked. Manual adds on orders that were not open are no longer shown until the order opens.
- **Preview:** every version (approved, waiting, returned, history) has 预览 and 下载 (打开 moved into the preview as 新窗口). The preview is a full-screen window: PDFs drawn page by page with the student page's pdf.js viewer (`PdfPagesViewer`, works on phones and in WeChat), images inline, Word and Excel with a download hint. A waiting version shows 审核通过 and 退回 in the window; the window closes after either. Esc closes it (one `onEscape` host listener: Angular keeps only one host listener per event, so the compare window shares it).
- **Checked locally** against `SchoolPayment_libvis_test` (COS off): an API script (25 checks: defaults, tick and untick, 仅内部 and unapproved files refused, campus defaults, a new 新生手册 not reaching an open order but reaching one opened later, counts, a new version reaching only orders that have the file, hide and unhide keeping choices and defaults, a recategorised file not pushed to open orders, the old routes, and the migration rolled back and forward keeping a file the student saw). In the browser: a real 4-page PDF and an image previewed at 1280 px and 375 px, approval from the preview, Esc, and the checklist at both widths.


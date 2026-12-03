# School file library (学校资料库)

Built 2026-12-01 on branch `admin-phase0` from the user's decisions of that day. Record later decisions about this feature here.

## What it is

Each school has a fixed library of files (规章制度, 新生手册, 假期表, 优惠信息, 其他) that staff upload once, review once and then give to the students enrolled at that school. Students mostly read them in the WeChat mini program 学员中心; the website `/student` shows the same list.

## User decisions (2026-12-01)

- Every employee uploads (Admin, 管理, 顾问, 助理顾问). Each new file and each replacement version is reviewed once, by a 主顾问 (Staff who is not `IsAssistantConsultant`), 管理 or the owner. Until it is approved nobody can give it to a student.
- Giving an approved file to a student needs no further review; any employee, assistants included, may add it to an order by hand.
- After the deposit is in and the contract is signed, the consultant presses 合同已签 on the order. From then on the student's account shows the approved 学生可见 files of the order's school (school-wide files plus files for the order's campus).
- Link, don't copy: a student always sees the current approved version, so an updated 假期表 reaches everyone at once. Older versions stay in the history with uploader, reviewer and dates.
- Each file has school, optional campus, category, title, the year or dates it applies to (free text), and visibility 学生可见 or 仅内部. 仅内部 files never reach a student, by any route (no 合同已签 display, no manual add, no student link). Agency material (commission, agency rules, NET rates, payment deadlines) must be 仅内部, which only the owner account can upload and see; the upload form tells other employees not to upload it.
- The mini program is required; its release is planned with the user (below).

## Defaults chosen while building (confirmed by the user 2026-12-01 unless marked)

- A 主顾问 cannot approve their own upload (another 主顾问 or 管理 must); 管理 and the owner may approve their own, as they publish their own drafts (confirmed).
- 仅内部 files are for the owner account (Admin) only (user decision 2026-12-01: commission material 只有总的管理账号可以看到): 管理, 主顾问 and 助理顾问 neither list, open, upload, review nor change them, and nobody else can switch a file into or out of 仅内部. Enforced in `SchoolLibraryController` (`IsOwner`); the page hides the option (`canSeeInternal`).
- (Superseded by the owner-only rule above: only the owner switches files into or out of 仅内部.)
- Only 管理 and the owner delete a file from the library (`ArchivedAt`; history and stored files are kept) (confirmed). An uploader may withdraw a version that was never approved; a document left with no version is removed.
- One waiting version per document: a new version can be uploaded only after the waiting one is approved, returned or withdrawn. Returning needs a reason.
- Adding a file (2026-12-03): the 上传资料 form takes a file by button, drag-and-drop or paste anywhere on the page while the form is open; a pasted screenshot is named `截图-日期-时间.png`. 上传新版本 uploads at once, so it takes a drop on its button or a paste while its 新版本说明 box has focus. Same types and 30MB limit for all three (`appFileDrop`, see AGENTS.md).
- 合同已签 can be taken back only by 管理 or the owner, with a reason (confirmed). A cancelled order (已取消) shows no automatic files and cannot be confirmed; files added by hand stay until removed.
- The order panel warns, but does not block, when the order has no confirmed payment yet.
- Campus: an order has an optional `Campus` (set in its 学校资料 panel, choosing from the campuses used in that school's library). A file without a campus goes to every 合同已签 order of the school; a file with a campus only to orders with the same campus. An order without a campus gets only school-wide files.
- Files: PDF, JPG, PNG, WebP, DOCX, XLSX up to 30 MB, checked by their first bytes. Browsers preview PDF and images; Word and Excel are downloaded (the mini program opens all of them with `wx.openDocument`).
- Links: staff 打开/下载 links last 1 hour; 复制学生链接 makes a 24-hour link for an approved 学生可见 file only; the student's own website links last 1 hour (the page makes new ones on every load).

## Code

- Models `Data/Models/SchoolLibrary.cs`: `SchoolLibraryDocument`, `SchoolLibraryFileVersion` (`ReviewStatus` PendingReview / Approved / Returned; `StorageKind` cos or local), `StudentLibraryGrant` (manual adds, unique per order and document). `StudentApplication` gained `ContractSignedAt`, `ContractSignedByUserId`, `ContractSignedByName` and `Campus` (shown read-only in `StudentOrderFieldsDTO`; never part of the student snapshot). Migration `20261201173915_AddSchoolLibrary`.
- `Services/SchoolLibraryService.cs`: storage, link signing, and `FilesForApplicationsAsync`, the one rule for what a student sees (used by the student endpoints, the order panel and its preview).
- Storage: with `TencentCos__Enabled=true`, objects go to the private bucket under `TencentCos:LibraryKeyPrefix` (default `<KeyPrefix>/library`, i.e. `school-media/library/schools/<school>/<version>.<ext>`, inside the prefix the COS key can already write) with `Cache-Control: private, no-store`; otherwise under `<StudentDocuments:RootPath>/school-library/<school>/`. Files are always streamed through the server (never a COS redirect), `no-store`, `noindex`.
- Signed links `/school-library/f/<version>?e=&p=&s=` are HMAC-signed with a key derived from the JWT signing key (purpose v staff, s student link, m student's own); a restart with the random fallback JWT key invalidates them. Student-purpose links are re-checked on every open (still 学生可见, approved, not deleted).
- Controller `Controllers/SchoolLibraryController.cs`, route `/school-library` (dev proxy entry added):
  - employees: `GET /school-library` (list with `canReview`, `canDelete`, `pendingCount`), `GET /{id}/versions`, `POST /` (multipart upload), `POST /{id}/versions`, `PUT /{id}`, `POST /versions/{v}/approve`, `POST /versions/{v}/return`, `DELETE /versions/{v}` (withdraw), `DELETE /{id}` (管理), `POST /versions/{v}/share-link`;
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

## 我的待办 and student notices (added 2026-12-01)

- 我的待办 has a 学校资料库 panel from `GET /school-library/todo`: 等你审核的资料 (waiting versions this employee may review: 主顾问, 管理 and the owner; a 主顾问's own uploads are not counted) linking to the library's 待审核 tab, and 你上传后被退回的资料 (their uploads whose newest version was returned) linking to 已退回.
- Students are told by email, and by WeChat when bound (the Progress template, `IStudentNotifications.SchoolFilesShared`), once per student even with several orders, when: 合同已签 opens files (已开放, every automatic file in one message); a file is added by hand (新增); a 学生可见 file is approved for the first time or made 学生可见 again (新增) or gets an approved new version (有更新), to every student who sees it; a campus picked after 合同已签 opens more files (新增, only the new ones). Nothing is sent for 仅内部 files, unapproved versions, orders without 合同已签 or students without an account. Checked locally: exactly three queued emails for 合同已签, a new version and a manual add, none for an approval before 合同已签 or for a 仅内部 file.

## Related

- 中介发票, the 助理顾问 ledger filter and the order editor review (statuses: 已签合同 is the 合同已签 confirmation), decided the same day, are recorded in `finance.md`.

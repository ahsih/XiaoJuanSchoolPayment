import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, Input, NgZone, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Observable } from 'rxjs';
import { SchoolDTO } from '../../../interfaces/school.dto';
import { SchoolService } from '../../../services/school.service';
import { FileDropDirective } from '../../components/file-drop.directive';
import { markVideoShareHint } from '../../components/video-share-hint';
import { PdfPagesViewer } from '../library-file-share/pdf-pages-viewer';
import {
  FORWARD_LASTS,
  LibraryNoticeDTO,
  LIBRARY_ACCEPT,
  LIBRARY_CATEGORIES,
  LIBRARY_MAX_BYTES,
  LIBRARY_VISIBILITIES,
  LibraryVisibility,
  SchoolLibraryDocumentDTO,
  SchoolLibraryFields,
  SchoolLibraryService,
  SchoolLibraryVersionDTO,
  libraryErrorText,
  libraryFileSize,
  libraryPreviewable,
  libraryVisibilityLabel,
  sharedFileKind,
} from '../../../services/school-library.service';

type StatusFilter = 'all' | 'pending' | 'returned' | 'internal' | 'leads' | 'notice';

/** 通知学生 for one file (user decision 2026-12-04): who waits, who is ticked, and the channels. */
interface NoticePanel {
  documentId: string;
  data: LibraryNoticeDTO | null;
  picked: Record<string, boolean>;
  email: boolean;
  weChat: boolean;
  result: string;
}

interface CompareItem {
  key: string;
  label: string;
  fileName: string;
  viewUrl: string;
  downloadUrl: string;
  frameUrl?: SafeResourceUrl;
}

/** One version opened in the 预览 dialog (user request 2026-12-05: read a file before approving it, without downloading). */
interface PreviewItem {
  doc: SchoolLibraryDocumentDTO;
  version: SchoolLibraryVersionDTO;
  kind: 'pdf' | 'image' | 'other';
}

interface EditDraft extends SchoolLibraryFields {
  documentId: string;
}

/**
 * 学校资料库 (user decisions 2026-12-01, docs/agents/school-library.md): every employee uploads a school's rules, handbook, holiday
 * calendar and offers; a 主顾问 or 管理 reviews each upload once; approved 可给学生 files reach the students whose orders tick them.
 * Staff preview files online, compare two side by side and 转发 an approved 可给学生 file to a student's WeChat.
 */
@Component({
  selector: 'app-admin-school-library',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, FileDropDirective],
  templateUrl: './admin-school-library.component.html',
  styleUrl: './admin-school-library.component.css',
})
export class AdminSchoolLibraryComponent implements OnInit, OnDestroy {
  /** Shown inside the school workspace (`/admin/school?schoolId=…`): one school only, no own page title. */
  @Input() embedded = false;
  private readonly library = inject(SchoolLibraryService);
  private readonly schoolsApi = inject(SchoolService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly route = inject(ActivatedRoute);
  private readonly zone = inject(NgZone);

  readonly categories = LIBRARY_CATEGORIES;
  readonly accept = LIBRARY_ACCEPT;
  readonly maxBytes = LIBRARY_MAX_BYTES;
  readonly fileSize = libraryFileSize;
  readonly visibilities = LIBRARY_VISIBILITIES;
  readonly visibilityLabel = libraryVisibilityLabel;

  schools: SchoolDTO[] = [];
  documents: SchoolLibraryDocumentDTO[] = [];
  canReview = false;
  canDelete = false;
  canSeeLeads = false;
  pendingCount = 0;
  loading = true;
  busy = false;
  message = '';
  messageKind: 'success' | 'error' | '' = '';

  schoolFilter = '';
  categoryFilter = '';
  statusFilter: StatusFilter = 'all';
  search = '';

  showUpload = false;
  upload = this.emptyUpload();
  uploadFile: File | null = null;

  editing: EditDraft | null = null;
  historyOpen: Record<string, SchoolLibraryVersionDTO[] | 'loading'> = {};
  versionNotes: Record<string, string> = {};

  notice: NoticePanel | null = null;

  compare: CompareItem[] = [];
  comparing = false;

  preview: PreviewItem | null = null;
  previewState: 'loading' | 'ready' | 'failed' = 'loading';
  previewPages = 0;
  private previewViewer: PdfPagesViewer | null = null;

  /** The PDF container appears with the dialog; pdf.js draws the pages then, as on the student's /file/ page. */
  @ViewChild('previewPdf')
  set previewPdfHost(host: ElementRef<HTMLElement> | undefined) {
    if (!host || this.previewViewer || this.preview?.kind !== 'pdf') return;
    const viewer = new PdfPagesViewer(host.nativeElement, this.preview.version.viewUrl, {
      ready: count => this.zone.run(() => {
        this.previewPages = count;
        this.previewState = 'ready';
      }),
      failed: () => this.zone.run(() => (this.previewState = 'failed')),
    });
    this.previewViewer = viewer;
    // Drawing runs outside Angular: scrolling a long PDF should not run change detection.
    this.zone.runOutsideAngular(() => void viewer.open());
  }

  ngOnDestroy(): void {
    this.previewViewer?.destroy();
  }

  ngOnInit(): void {
    const status = this.route.snapshot.queryParamMap.get('status');
    if (status === 'pending' || status === 'returned' || status === 'notice') this.statusFilter = status;
    this.schoolFilter = this.route.snapshot.queryParamMap.get('schoolId') ?? '';
    this.schoolsApi.getSchools().subscribe({
      next: list => this.schools = [...list].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')),
      error: () => this.show('error', '学校列表读取失败，请刷新页面。'),
    });
    this.load();
  }

  load(): void {
    this.loading = true;
    this.library.list().subscribe({
      next: result => {
        this.documents = result.documents;
        this.canReview = result.canReview;
        this.canDelete = result.canDelete;
        this.canSeeLeads = result.canSeeLeads;
        this.pendingCount = result.pendingCount;
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.show('error', libraryErrorText(error, '资料库读取失败，请稍后刷新。'));
      },
    });
  }

  get visibleDocuments(): SchoolLibraryDocumentDTO[] {
    const term = this.search.trim().toLowerCase();
    return this.documents.filter(doc =>
      (!this.schoolFilter || doc.schoolId === this.schoolFilter) &&
      (!this.categoryFilter || doc.category === this.categoryFilter) &&
      (this.statusFilter !== 'pending' || !!doc.pending) &&
      (this.statusFilter !== 'returned' || !!doc.returned) &&
      (this.statusFilter !== 'notice' || !!doc.noticeWaiting) &&
      (this.statusFilter !== 'internal' || doc.visibility === 'Internal') &&
      (this.statusFilter !== 'leads' || doc.visibility === 'Leads') &&
      (!term || `${doc.title} ${doc.schoolName} ${doc.campus ?? ''} ${doc.appliesTo}`.toLowerCase().includes(term)));
  }

  get returnedCount(): number {
    return this.documents.filter(doc => !!doc.returned).length;
  }

  campusOptions(schoolId: string): string[] {
    return [...new Set(this.documents.filter(doc => doc.schoolId === schoolId && doc.campus).map(doc => doc.campus!))].sort();
  }

  // ---------- upload ----------

  toggleUpload(): void {
    this.showUpload = !this.showUpload;
    if (this.showUpload && this.schoolFilter && !this.upload.schoolId) this.upload.schoolId = this.schoolFilter;
  }

  /** The file button, drag-and-drop and paste all arrive here after the shared type and size checks. */
  onUploadFiles(files: File[]): void {
    this.uploadFile = files[0] ?? this.uploadFile;
  }

  onFileError(message: string): void {
    this.show('error', message);
  }

  submitUpload(): void {
    const u = this.upload;
    if (!u.schoolId || !u.title.trim() || !u.appliesTo.trim() || !this.uploadFile) {
      this.show('error', '请选择学校，填写标题和适用时间，并选择文件。');
      return;
    }
    if (u.visibility === 'Student' && !window.confirm('确认这份资料可以给学生看？佣金、代理规则、NET 价等中介资料要选“仅管理”。')) return;
    this.busy = true;
    this.library.create(u.schoolId, {
      campus: u.campus.trim() || undefined,
      category: u.category,
      title: u.title.trim(),
      appliesTo: u.appliesTo.trim(),
      visibility: u.visibility,
    }, u.note.trim(), this.uploadFile).subscribe({
      next: created => {
        this.busy = false;
        this.documents = [created, ...this.documents];
        this.pendingCount++;
        this.upload = this.emptyUpload();
        this.uploadFile = null;
        this.showUpload = false;
        this.show('success', `已上传“${created.title}”，等待主顾问或管理审核；审核通过前不会给学生。`);
      },
      error: error => {
        this.busy = false;
        this.show('error', libraryErrorText(error, '上传失败，请稍后再试。'));
      },
    });
  }

  uploadVersion(doc: SchoolLibraryDocumentDTO, files: File[]): void {
    const file = files[0];
    if (!file || this.busy) return;
    this.busy = true;
    this.library.uploadVersion(doc.id, (this.versionNotes[doc.id] ?? '').trim(), file).subscribe({
      next: updated => {
        this.busy = false;
        this.versionNotes[doc.id] = '';
        this.replace(updated);
        delete this.historyOpen[doc.id];
        this.pendingCount++;
        this.show('success', `“${doc.title}”的新版本已上传，审核通过后学生看到的才会换成新版本。`);
      },
      error: error => {
        this.busy = false;
        this.show('error', libraryErrorText(error, '上传失败，请稍后再试。'));
      },
    });
  }

  // ---------- review ----------

  approve(doc: SchoolLibraryDocumentDTO, version: SchoolLibraryVersionDTO): void {
    // Who gets it (user decision 2026-12-05): each order ticks its files; 规章制度, 新生手册 and 假期表 are ticked for orders opened later.
    const basic = ['规章制度', '新生手册', '假期表'].includes(doc.category);
    const audience = doc.visibility === 'Leads' ? '这份是仅管理资料，只有老板、管理和主顾问能看到。'
      : doc.visibility === 'Internal' ? '这份是仅内部资料，公司员工都能看到，学生看不到。'
      : doc.current ? '已经拿到这份资料的学生会看到新版本，但不会自动通知：通过后点“通知学生”再发。'
      : basic ? `这是${doc.category}：以后报名的学生默认能看到；已经报名的学生不会自动看到，要给的话在订单的“学校资料”里勾选。`
      : '通过后在订单的“学校资料”里勾选给哪些学生。';
    if (!window.confirm(`审核通过“${doc.title}”第 ${version.versionNumber} 版？${audience}`)) return;
    this.run(this.library.approve(version.id), updated => {
      this.replace(updated);
      this.pendingCount = Math.max(0, this.pendingCount - 1);
      delete this.historyOpen[doc.id];
      if (this.preview?.version.id === version.id) this.closePreview();
      this.show('success', `已通过“${doc.title}”第 ${version.versionNumber} 版。` + (updated.noticeWaiting
        ? `${updated.noticeWaiting} 个学生已经能看到，还没通知：点这份资料的“通知学生”。` : ''));
      if (updated.noticeWaiting) this.openNotice(updated);
    }, '审核失败，请稍后再试。');
  }

  returnVersion(doc: SchoolLibraryDocumentDTO, version: SchoolLibraryVersionDTO): void {
    const reason = window.prompt(`退回“${doc.title}”第 ${version.versionNumber} 版的原因（上传人会看到）：`)?.trim();
    if (!reason) return;
    this.run(this.library.returnVersion(version.id, reason), updated => {
      this.replace(updated);
      this.pendingCount = Math.max(0, this.pendingCount - 1);
      delete this.historyOpen[doc.id];
      if (this.preview?.version.id === version.id) this.closePreview();
      this.show('success', `已退回“${doc.title}”第 ${version.versionNumber} 版。`);
    }, '退回失败，请稍后再试。');
  }

  withdraw(doc: SchoolLibraryDocumentDTO, version: SchoolLibraryVersionDTO): void {
    const last = doc.versionCount <= 1;
    if (!window.confirm(last ? `撤回并删除“${doc.title}”？这份资料只有这一个版本。` : `撤回“${doc.title}”第 ${version.versionNumber} 版？`)) return;
    this.run(this.library.withdraw(version.id), () => {
      if (version.reviewStatus === 'PendingReview') this.pendingCount = Math.max(0, this.pendingCount - 1);
      this.dropCompare(version.id);
      this.load();
      this.show('success', '已撤回。');
    }, '撤回失败，请稍后再试。');
  }

  archive(doc: SchoolLibraryDocumentDTO): void {
    const students = doc.studentCount ? `现在有 ${doc.studentCount} 个订单的学生能看到它，删除后会一起消失。` : '';
    if (!window.confirm(`从资料库删除“${doc.title}”？${students}历史记录会保留。`)) return;
    this.run(this.library.archive(doc.id), () => {
      this.documents = this.documents.filter(item => item.id !== doc.id);
      if (doc.pending) this.pendingCount = Math.max(0, this.pendingCount - 1);
      this.show('success', `已删除“${doc.title}”。`);
    }, '删除失败，请稍后再试。');
  }

  // ---------- edit ----------

  startEdit(doc: SchoolLibraryDocumentDTO): void {
    this.editing = {
      documentId: doc.id,
      campus: doc.campus ?? '',
      category: doc.category,
      title: doc.title,
      appliesTo: doc.appliesTo,
      visibility: doc.visibility,
    };
  }

  saveEdit(doc: SchoolLibraryDocumentDTO): void {
    const draft = this.editing;
    if (!draft) return;
    // 可见范围 is changed with the switch on the file, not here; the edit keeps the file's current level.
    this.run(this.library.update(doc.id, {
      campus: draft.campus?.trim() || undefined,
      category: draft.category,
      title: draft.title.trim(),
      appliesTo: draft.appliesTo.trim(),
      visibility: doc.visibility,
    }), updated => {
      this.replace(updated);
      this.editing = null;
      this.show('success', '已保存。');
    }, '保存失败，请稍后再试。');
  }

  // ---------- 可见范围 switch ----------

  /**
   * The switch on each file (user request 2026-12-04): 可给学生, 仅内部 or 仅管理, saved at once after a confirmation that
   * says who will see it. 仅管理 is offered only to 老板, 管理 and 主顾问; making a file 可给学生 needs a reviewer (server rule too).
   */
  changeVisibility(doc: SchoolLibraryDocumentDTO, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const next = select.value as LibraryVisibility;
    if (next === doc.visibility || this.busy) {
      select.value = doc.visibility;
      return;
    }
    const question = next === 'Student'
      ? `把“${doc.title}”改成可给学生？之后可以在订单里勾选给哪些学生；已经报名的学生不会自动看到。确认这不是佣金、代理规则或 NET 价等中介资料？`
      : next === 'Internal'
        ? `把“${doc.title}”改成仅内部？学生看不到；公司所有人都能看到，包括助理顾问，以后也包括代理。`
        : `把“${doc.title}”改成仅管理？只有老板、管理和主顾问能看到，助理顾问、代理和学生都看不到。`;
    if (!window.confirm(question)) {
      select.value = doc.visibility;
      return;
    }
    this.busy = true;
    this.library.update(doc.id, {
      campus: doc.campus || undefined,
      category: doc.category,
      title: doc.title,
      appliesTo: doc.appliesTo,
      visibility: next,
    }).subscribe({
      next: updated => {
        this.busy = false;
        this.replace(updated);
        this.show('success', `“${doc.title}”已改成${libraryVisibilityLabel(next)}。`);
      },
      error: error => {
        this.busy = false;
        select.value = doc.visibility;
        this.show('error', libraryErrorText(error, '可见范围没改成，请稍后再试。'));
      },
    });
  }

  // ---------- history ----------

  toggleHistory(doc: SchoolLibraryDocumentDTO): void {
    if (this.historyOpen[doc.id]) {
      delete this.historyOpen[doc.id];
      return;
    }
    this.historyOpen[doc.id] = 'loading';
    this.library.versions(doc.id).subscribe({
      next: versions => this.historyOpen[doc.id] = versions,
      error: error => {
        delete this.historyOpen[doc.id];
        this.show('error', libraryErrorText(error, '历史版本读取失败。'));
      },
    });
  }

  historyOf(doc: SchoolLibraryDocumentDTO): SchoolLibraryVersionDTO[] | null {
    const value = this.historyOpen[doc.id];
    return Array.isArray(value) ? value : null;
  }

  // ---------- 转发 to a student's WeChat ----------

  /** The notice under the file last forwarded; `url` is set when the link must be copied by hand. */
  forwarded: { documentId: string; text: string; url?: string } | null = null;

  /**
   * 转发 (user request 2026-12-04, docs/agents/school-library.md): sends the file's /file/ page, which a student opens in
   * WeChat. The link comes with the list, so the share sheet and the clipboard run inside the tap. Inside WeChat the page
   * itself opens and WeChat's ··· menu forwards it, as for a /video/ link; on a phone the system share sheet opens; on
   * a computer the title and link are copied for pasting into a WeChat chat.
   */
  forward(doc: SchoolLibraryDocumentDTO): void {
    const path = doc.forwardPath;
    if (!path) return;
    const title = doc.forwardTitle || doc.title;
    const url = `${window.location.origin}${path}`;
    if (/MicroMessenger/i.test(navigator.userAgent)) {
      markVideoShareHint(path);
      window.location.assign(path);
      return;
    }
    if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
      navigator.share({ title, text: title, url }).then(
        () => this.forwardNote(doc, `已转发“${title}”。${FORWARD_LASTS}`),
        error => {
          if ((error as DOMException)?.name !== 'AbortError') this.copyForward(doc, title, url);
        },
      );
      return;
    }
    this.copyForward(doc, title, url);
  }

  selectAll(event: Event): void {
    (event.target as HTMLInputElement).select();
  }

  private copyForward(doc: SchoolLibraryDocumentDTO, title: string, url: string): void {
    const byHand = () => this.forwardNote(doc, `没能自动复制，请复制下面的链接发给学生。${FORWARD_LASTS}`, url);
    try {
      Promise.race([
        navigator.clipboard.writeText(`${title}\n${url}`).then(() => true),
        new Promise<boolean>(resolve => setTimeout(() => resolve(false), 1500)),
      ]).then(
        copied => (copied ? this.forwardNote(doc, `已复制“${title}”的链接，到微信里粘贴发给学生即可。${FORWARD_LASTS}`) : byHand()),
        byHand,
      );
    } catch {
      byHand();
    }
  }

  private forwardNote(doc: SchoolLibraryDocumentDTO, text: string, url?: string): void {
    this.forwarded = { documentId: doc.id, text, url };
  }

  // ---------- preview ----------

  openPreview(doc: SchoolLibraryDocumentDTO, version: SchoolLibraryVersionDTO): void {
    this.closePreview();
    const byName = /\.pdf$/i.test(version.originalFileName) ? 'pdf' : this.isImage(version.originalFileName) ? 'image' : 'other';
    const kind = sharedFileKind(version.contentType);
    this.preview = { doc, version, kind: kind === 'other' ? byName : kind };
    this.previewState = 'loading';
    this.previewPages = 0;
  }

  /** Esc closes the preview first, then the comparison (Angular keeps one host listener per event, so both share this one). */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.preview) this.closePreview();
    else this.closeCompare();
  }

  closePreview(): void {
    this.previewViewer?.destroy();
    this.previewViewer = null;
    this.preview = null;
  }

  // ---------- compare ----------

  isCompared(version: SchoolLibraryVersionDTO): boolean {
    return this.compare.some(item => item.key === version.id);
  }

  toggleCompare(doc: SchoolLibraryDocumentDTO, version: SchoolLibraryVersionDTO): void {
    if (this.isCompared(version)) {
      this.dropCompare(version.id);
      return;
    }
    if (this.compare.length >= 2) this.compare.shift();
    this.compare.push({
      key: version.id,
      label: `${doc.schoolName}${doc.campus ? ' · ' + doc.campus : ''} · ${doc.title} · 第 ${version.versionNumber} 版`,
      fileName: version.originalFileName,
      viewUrl: version.viewUrl,
      downloadUrl: version.downloadUrl,
    });
  }

  startCompare(): void {
    this.compare = this.compare.map(item => ({
      ...item,
      frameUrl: libraryPreviewable(item.fileName) ? this.sanitizer.bypassSecurityTrustResourceUrl(item.viewUrl) : undefined,
    }));
    this.comparing = true;
  }

  isImage(fileName: string): boolean {
    return /\.(png|jpe?g|webp)$/i.test(fileName);
  }

  closeCompare(): void {
    this.comparing = false;
  }

  clearCompare(): void {
    this.compare = [];
    this.comparing = false;
  }

  // ---------- display helpers ----------

  statusText(doc: SchoolLibraryDocumentDTO): string {
    if (doc.current) return `已通过 · 第 ${doc.current.versionNumber} 版`;
    if (doc.pending) return '待审核';
    if (doc.returned) return '已退回';
    return '';
  }

  // ---------- internals ----------

  private dropCompare(versionId: string): void {
    this.compare = this.compare.filter(item => item.key !== versionId);
    if (this.compare.length < 2) this.comparing = false;
  }

  get noticeCount(): number {
    return this.documents.filter(doc => !!doc.noticeWaiting).length;
  }

  // ---------- 通知学生 (user decision 2026-12-04) ----------

  /** Opens the file's 通知学生 panel: the students who see it but were not told, all ticked, with both channels. */
  openNotice(doc: SchoolLibraryDocumentDTO): void {
    if (this.notice?.documentId === doc.id) {
      this.notice = null;
      return;
    }
    const panel: NoticePanel = { documentId: doc.id, data: null, picked: {}, email: true, weChat: true, result: '' };
    this.notice = panel;
    this.library.noticeRecipients(doc.id).subscribe({
      next: data => {
        panel.data = data;
        for (const recipient of data.recipients) panel.picked[recipient.applicationId] = true;
        this.setWaiting(doc.id, data.recipients.length);
      },
      error: error => {
        this.notice = null;
        this.show('error', libraryErrorText(error, '读取要通知的学生失败，请稍后再试。'));
      },
    });
  }

  pickedIds(panel: NoticePanel): string[] {
    return (panel.data?.recipients ?? []).filter(r => panel.picked[r.applicationId]).map(r => r.applicationId);
  }

  pickAll(panel: NoticePanel, on: boolean): void {
    for (const recipient of panel.data?.recipients ?? []) panel.picked[recipient.applicationId] = on;
  }

  /** How the system reaches one student with the channels ticked: 邮件和微信, 邮件, 微信, or 收不到. */
  reachText(panel: NoticePanel, recipient: { canEmail: boolean; canWeChat: boolean }): string {
    const email = recipient.canEmail && (panel.email || (panel.weChat && !recipient.canWeChat));
    const weChat = recipient.canWeChat && panel.weChat;
    if (!email && !weChat) return recipient.canEmail || recipient.canWeChat ? '这次不发' : '收不到：没有邮箱，也没开微信提醒';
    return [email ? '邮件' : '', weChat ? '微信' : ''].filter(Boolean).join('和');
  }

  sendNotice(doc: SchoolLibraryDocumentDTO, panel: NoticePanel): void {
    const ids = this.pickedIds(panel);
    if (!ids.length || (!panel.email && !panel.weChat)) return;
    this.run(this.library.sendNotice(doc.id, ids, panel.email, panel.weChat), result => {
      panel.result = [
        `“${doc.title}”已通知 ${result.sent} 个学生。`,
        ...result.notes,
        ...(result.failed.length ? [`发不了（请顾问自己告诉学生）：${result.failed.join('、')}`] : []),
      ].join(' ');
      // Shown at the top too: once nobody waits, the file leaves the 待通知学生 tab and its panel closes.
      this.show(result.failed.length ? 'error' : 'success', panel.result);
      this.reloadNotice(doc, panel);
    }, '通知没有发出去，请稍后再试。');
  }

  skipNotice(doc: SchoolLibraryDocumentDTO, panel: NoticePanel): void {
    const ids = this.pickedIds(panel);
    if (!ids.length) return;
    this.run(this.library.skipNotice(doc.id, ids), result => {
      panel.result = `“${doc.title}”：已记下 ${result.skipped} 个学生不用通知。`;
      this.show('success', panel.result);
      this.reloadNotice(doc, panel);
    }, '没有保存成功，请稍后再试。');
  }

  private reloadNotice(doc: SchoolLibraryDocumentDTO, panel: NoticePanel): void {
    this.library.noticeRecipients(doc.id).subscribe({
      next: data => {
        panel.data = data;
        panel.picked = {};
        for (const recipient of data.recipients) panel.picked[recipient.applicationId] = true;
        this.setWaiting(doc.id, data.recipients.length);
        if (!data.recipients.length && this.notice === panel) this.notice = null;
      },
    });
  }

  private setWaiting(documentId: string, count: number): void {
    this.documents = this.documents.map(doc => doc.id === documentId ? { ...doc, noticeWaiting: count } : doc);
  }

  private replace(updated: SchoolLibraryDocumentDTO): void {
    this.documents = this.documents.map(doc => doc.id === updated.id ? updated : doc);
  }

  private run<T>(call: Observable<T>, done: (value: T) => void, fallback: string): void {
    if (this.busy) return;
    this.busy = true;
    call.subscribe({
      next: value => {
        this.busy = false;
        done(value);
      },
      error: error => {
        this.busy = false;
        this.show('error', libraryErrorText(error, fallback));
      },
    });
  }

  private emptyUpload() {
    return {
      schoolId: '',
      campus: '',
      category: '新生手册',
      title: '',
      appliesTo: '',
      visibility: 'Student' as LibraryVisibility,
      note: '',
    };
  }

  private show(kind: 'success' | 'error', text: string): void {
    this.messageKind = kind;
    this.message = text;
  }
}

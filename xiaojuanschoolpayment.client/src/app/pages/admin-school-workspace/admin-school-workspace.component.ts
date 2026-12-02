import { CommonModule, NgComponentOutlet } from '@angular/common';
import { Component, DoCheck, ElementRef, OnDestroy, OnInit, Type, ViewChild, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Route, Router, RouterModule, Routes } from '@angular/router';
import { SchoolDTO } from '../../../interfaces/school.dto';
import { SchoolContentEditorDTO } from '../../../interfaces/school-content.dto';
import { AuthService } from '../../../services/auth.service';
import { SchoolContentService } from '../../../services/school-content.service';
import { SchoolQuoteAccessService } from '../../../services/school-quote-access.service';
import { SchoolService } from '../../../services/school.service';
import { QUOTE_PAGES } from '../../config/quote-pages';
import {
  SchoolWorkspaceEntry,
  SchoolWorkspacePage,
  normalizeSchoolName,
  schoolWorkspaceByKey,
  schoolWorkspaceFor,
  workspaceQuotePages,
} from '../../config/school-workspaces';
import { HasUnsavedChanges } from '../../../guard/unsaved-changes.guard';
import { AdminSchoolContentComponent } from '../admin-school-content/admin-school-content.component';
import { AdminSchoolLibraryComponent } from '../admin-school-library/admin-school-library.component';
import { AdminSchoolQuoteImageComponent } from '../admin-school-quote-image/admin-school-quote-image.component';

type ContentTab = 'courses' | 'rooms' | 'fees' | 'rules' | 'media';
type WorkspaceTab = 'quote' | ContentTab | 'quote-image' | 'library';

interface TabItem { id: WorkspaceTab; label: string; icon: string }

const CONTENT_TABS: readonly ContentTab[] = ['courses', 'rooms', 'fees', 'rules', 'media'];

/**
 * One window per school (user request 2026-12-02, CIA first, then every school): quote, page content, quote image and
 * school files under one header, so employees no longer jump between separate screens or out to the public page to
 * quote. The quote tab shows the public page's own calculator (published prices), so it works the same when the
 * website's quote is switched to employees only. Which tabs a school has comes from `config/school-workspaces.ts`.
 */
@Component({
  selector: 'app-admin-school-workspace',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule,
    NgComponentOutlet,
    AdminSchoolContentComponent,
    AdminSchoolQuoteImageComponent,
    AdminSchoolLibraryComponent,
  ],
  templateUrl: './admin-school-workspace.component.html',
  styleUrl: './admin-school-workspace.component.css',
})
export class AdminSchoolWorkspaceComponent implements OnInit, DoCheck, OnDestroy, HasUnsavedChanges {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly schoolService = inject(SchoolService);
  private readonly contentService = inject(SchoolContentService);
  private readonly quoteAccessService = inject(SchoolQuoteAccessService);
  private readonly auth = inject(AuthService);

  @ViewChild(AdminSchoolContentComponent) private contentEditor?: AdminSchoolContentComponent;
  @ViewChild(AdminSchoolQuoteImageComponent) private quoteImageEditor?: AdminSchoolQuoteImageComponent;
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private tabsObserver?: ResizeObserver;

  /** The editors' sticky save bars sit just below the tab row, whose height changes when it wraps. */
  @ViewChild('tabRow') set tabRow(row: ElementRef<HTMLElement> | undefined) {
    this.tabsObserver?.disconnect();
    if (!row || typeof ResizeObserver === 'undefined') return;
    this.tabsObserver = new ResizeObserver(() => {
      const height = Math.ceil(row.nativeElement.getBoundingClientRect().height);
      this.host.nativeElement.style.setProperty('--workspace-tabs-height', `${height}px`);
    });
    this.tabsObserver.observe(row.nativeElement);
  }

  readonly quoteTab: TabItem = { id: 'quote', label: '报价', icon: 'calculate' };
  readonly contentTabs: TabItem[] = [
    { id: 'courses', label: '课程与学费', icon: 'menu_book' },
    { id: 'rooms', label: '住宿', icon: 'bed' },
    { id: 'fees', label: '当地杂费', icon: 'receipt_long' },
    { id: 'rules', label: '优惠与规则', icon: 'percent' },
    { id: 'media', label: '照片视频', icon: 'perm_media' },
  ];
  readonly imageTab: TabItem = { id: 'quote-image', label: '报价图片', icon: 'image' };
  readonly libraryTab: TabItem = { id: 'library', label: '学校资料', icon: 'folder_open' };

  school?: SchoolDTO;
  workspace?: SchoolWorkspaceEntry;
  /** The school's pages with an online quote; a school with campuses has one per campus. */
  quotePages: SchoolWorkspacePage[] = [];
  quotePage?: SchoolWorkspacePage;
  pageComponent?: Type<unknown>;
  pageLoadFailed = false;
  private readonly pageComponents = new Map<string, Type<unknown>>();
  editor?: SchoolContentEditorDTO<unknown>;
  employeeOnlyQuote = false;
  tab: WorkspaceTab = 'quote';
  /**
   * The content editor and the quote-image editor each hold their own copy of the same draft, so only one of them
   * is open at a time. An open editor stays mounted (hidden) on 报价 and 学校资料, so switching never loses edits and
   * never needs a confirm() dialog (some browsers, such as in-app panes, never show it and the click seemed dead).
   */
  contentOpen = false;
  imageOpen = false;
  private lastContentTab?: ContentTab;
  loading = true;
  errorMessage = '';

  get contentTab(): ContentTab | undefined {
    return (CONTENT_TABS as readonly string[]).includes(this.tab) ? (this.tab as ContentTab) : undefined;
  }

  get hasQuote(): boolean {
    return this.quotePages.length > 0;
  }

  /** 课程、住宿、杂费、优惠、照片视频 and 报价图片 are edited in the unified editors; other schools keep their older tables. */
  get editable(): boolean {
    return !!this.workspace?.editable;
  }

  /** The page 打开官网 opens: the quote campus shown, else the school's main page. */
  get publicPath(): string | undefined {
    return this.quotePage?.path ?? this.workspace?.pages[0]?.path;
  }

  get quoteSwitchLocked(): boolean {
    return !!this.quotePage && QUOTE_PAGES.some(page => page.locked && page.path === this.quotePage!.path);
  }

  get schoolInitial(): string {
    return (this.workspace?.shortName ?? this.school?.name ?? '?').slice(0, 1).toUpperCase();
  }

  ngOnInit(): void {
    const requested = this.route.snapshot.queryParamMap.get('tab');
    const schoolId = this.route.snapshot.queryParamMap.get('schoolId');
    const byKey = schoolWorkspaceByKey(this.route.snapshot.queryParamMap.get('key'));
    const requestedPage = this.route.snapshot.queryParamMap.get('page');
    this.schoolService.getSchools().subscribe({
      next: schools => {
        const school = (schools ?? []).find(item => schoolId
          ? item.id === schoolId
          : !!byKey && byKey.names.some(name => normalizeSchoolName(name) === normalizeSchoolName(item.name)));
        if (!school) {
          this.loading = false;
          this.errorMessage = '没有找到这所学校，请从学校列表重新进入。';
          return;
        }
        const workspace = schoolWorkspaceFor(school.name);
        const quotePages = workspaceQuotePages(workspace);
        const tab = requested && this.isTab(requested) && this.tabAvailable(requested, workspace, quotePages)
          ? requested
          : quotePages.length ? 'quote' : workspace.editable ? 'courses' : 'library';
        // The embedded editors read the school from ?schoolId=, so show them only once the address carries it.
        const ready = schoolId && tab === requested
          ? Promise.resolve(true)
          : this.router.navigate([], { relativeTo: this.route, queryParams: { schoolId: school.id, key: null, tab }, queryParamsHandling: 'merge', replaceUrl: true });
        void ready.then(() => {
          this.school = school;
          this.workspace = workspace;
          this.quotePages = quotePages;
          this.tab = tab;
          this.loading = false;
          const page = quotePages.find(item => item.path === requestedPage) ?? quotePages[0];
          if (page) this.showQuotePage(page);
          this.loadStatus();
        });
      },
      error: () => {
        this.loading = false;
        this.errorMessage = '学校列表读取失败，请刷新页面重试。';
      },
    });
  }

  ngOnDestroy(): void {
    this.tabsObserver?.disconnect();
  }

  /** 打开报价 of another campus of the same school. */
  selectQuotePage(page: SchoolWorkspacePage): void {
    if (page.path === this.quotePage?.path) return;
    void this.router.navigate([], { relativeTo: this.route, queryParams: { page: page.path }, queryParamsHandling: 'merge', replaceUrl: true });
    this.showQuotePage(page);
    this.loadStatus();
  }

  selectTab(tab: WorkspaceTab): void {
    if (tab === this.tab) return;
    if (this.contentTab) this.lastContentTab = this.contentTab;
    this.tab = tab;
    void this.router.navigate([], { relativeTo: this.route, queryParams: { tab }, queryParamsHandling: 'merge', replaceUrl: true });
    this.loadStatus();
  }

  ngDoCheck(): void {
    // 保存草稿后离开: go once the save went through; stay (and show the editor's error) if it failed.
    if (this.leaveAfterSave && !this.dirtyEditor?.isSaving) {
      if (!this.contentHasEdits && !this.imageHasEdits) {
        this.leaveAfterSave = false;
        setTimeout(() => this.leave());
      }
      else if (this.dirtyEditor?.statusKind === 'error' || this.dirtyEditor?.statusKind === 'warning') this.leaveAfterSave = false;
    }
    // Open the editor the tab needs, unless the other one still has unsaved edits (then the sync card shows).
    if (!this.editable) return;
    if (this.contentTab && !this.contentOpen && !this.imageHasEdits) {
      this.imageOpen = false;
      this.contentOpen = true;
    } else if (this.tab === 'quote-image' && !this.imageOpen && !this.contentHasEdits) {
      this.contentOpen = false;
      this.imageOpen = true;
    }
  }

  /** A link out of the workspace stopped because of unsaved edits; the leave bar asks in the page, never with confirm(). */
  leaveUrl?: string;
  private leaveAfterSave = false;
  private leaving = false;

  /** Leaving the workspace (menu, 全部学校, back button) with unsaved edits asks first, as the older editor pages do. */
  get hasUnsavedChanges(): boolean {
    return !this.leaving && (this.contentHasEdits || this.imageHasEdits);
  }

  get dirtyEditor(): AdminSchoolContentComponent | AdminSchoolQuoteImageComponent | undefined {
    return this.contentHasEdits ? this.contentEditor : this.imageHasEdits ? this.quoteImageEditor : undefined;
  }

  blockLeave(nextUrl: string): void {
    this.leaveUrl = nextUrl;
    this.leaveAfterSave = false;
  }

  saveAndLeave(): void {
    const editor = this.dirtyEditor;
    if (!editor) {
      this.leave();
      return;
    }
    this.leaveAfterSave = true;
    editor.saveDraft();
  }

  leave(): void {
    const url = this.leaveUrl;
    if (!url) return;
    this.leaving = true;
    this.leaveUrl = undefined;
    this.leaveAfterSave = false;
    void this.router.navigateByUrl(url).then(done => { if (!done) this.leaving = false; });
  }

  stay(): void {
    this.leaveUrl = undefined;
    this.leaveAfterSave = false;
  }

  get contentHasEdits(): boolean {
    return this.contentOpen && !!this.contentEditor?.hasUnsavedChanges;
  }

  get imageHasEdits(): boolean {
    return this.imageOpen && !!this.quoteImageEditor?.hasUnsavedChanges;
  }

  /** The other editor still holds unsaved edits of the shared draft. */
  get syncBlock(): 'content' | 'image' | null {
    if (this.contentTab && !this.contentOpen && this.imageHasEdits) return 'image';
    if (this.tab === 'quote-image' && !this.imageOpen && this.contentHasEdits) return 'content';
    return null;
  }

  get blockingEditor(): { isSaving: boolean; statusMessage: string; statusKind: string } | undefined {
    return this.syncBlock === 'content' ? this.contentEditor : this.syncBlock === 'image' ? this.quoteImageEditor : undefined;
  }

  saveBlockingDraft(): void {
    if (this.syncBlock === 'content') this.contentEditor?.saveDraft();
    else if (this.syncBlock === 'image') this.quoteImageEditor?.saveDraft();
  }

  discardBlockingEdits(): void {
    if (this.syncBlock === 'content') this.contentOpen = false;
    else this.imageOpen = false;
  }

  backToBlockingEditor(): void {
    this.selectTab(this.syncBlock === 'content' ? (this.lastContentTab ?? 'courses') : 'quote-image');
  }

  isActive(tab: WorkspaceTab): boolean {
    return this.tab === tab;
  }

  private isTab(tab: string): tab is WorkspaceTab {
    return tab === 'quote' || tab === 'quote-image' || tab === 'library' || (CONTENT_TABS as readonly string[]).includes(tab);
  }

  private tabAvailable(tab: WorkspaceTab, workspace: SchoolWorkspaceEntry, quotePages: SchoolWorkspacePage[]): boolean {
    if (tab === 'quote') return quotePages.length > 0;
    if (tab === 'library') return true;
    return workspace.editable;
  }

  /** The public page's component, found by its route, so every campus page works without a list of imports. */
  private showQuotePage(page: SchoolWorkspacePage): void {
    this.quotePage = page;
    this.pageLoadFailed = false;
    const cached = this.pageComponents.get(page.path);
    this.pageComponent = cached;
    if (cached) return;
    void loadRouteComponent(this.router.config, page.path.replace(/^\//, '')).then(component => {
      if (this.quotePage?.path !== page.path) return;
      if (!component) {
        this.pageLoadFailed = true;
        return;
      }
      this.pageComponents.set(page.path, component);
      this.pageComponent = component;
    }, () => {
      if (this.quotePage?.path === page.path) this.pageLoadFailed = true;
    });
  }

  private loadStatus(): void {
    if (!this.school || !this.workspace) return;
    if (this.editable) {
      this.contentService.getEditor<unknown>(this.school.id).subscribe({ next: editor => (this.editor = editor), error: () => undefined });
    }
    const quotePath = this.quotePage?.path;
    if (!quotePath) return;
    this.quoteAccessService.list(true).subscribe({
      next: entries => (this.employeeOnlyQuote = entries.some(entry => entry.pagePath === quotePath && entry.employeeOnly)),
      error: () => undefined,
    });
  }
}

/** Finds a top-level page route by its full path and loads its standalone component. */
async function loadRouteComponent(routes: Routes, path: string, prefix = ''): Promise<Type<unknown> | undefined> {
  const route = findRoute(routes, path, prefix);
  if (!route) return undefined;
  if (route.component) return route.component;
  if (!route.loadComponent) return undefined;
  const loaded = await route.loadComponent();
  return (loaded && typeof loaded === 'object' && 'default' in loaded ? loaded.default : loaded) as Type<unknown>;
}

function findRoute(routes: Routes, path: string, prefix: string): Route | undefined {
  for (const route of routes) {
    const full = [prefix, route.path ?? ''].filter(Boolean).join('/');
    if (full === path && (route.component || route.loadComponent)) return route;
    if (route.children && (full === '' || path.startsWith(full + '/'))) {
      const found = findRoute(route.children, path, full);
      if (found) return found;
    }
  }
  return undefined;
}

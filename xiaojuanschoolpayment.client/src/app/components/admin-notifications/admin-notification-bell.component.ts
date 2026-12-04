import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscription, filter, interval } from 'rxjs';
import { EmployeeNotificationDTO, EmployeeWeChatStatusDTO, NoticeSettingDTO } from '../../../interfaces/employee-notification.dto';
import { EmployeeNotificationService } from '../../../services/employee-notification.service';
import { NOTICE_CATEGORIES, linkPath, noticeIcon, noticeTime, titleWithUnread } from './admin-notification-format';

const DESKTOP_KEY = 'adminDesktopNotify';

export interface NoticeSettingGroup {
  key: string;
  label: string;
  items: NoticeSettingDTO[];
}
const POLL_MS = 60_000;

/**
 * The 提醒 bell beside the admin menu (user request 2026-12-04). It polls the unread number every minute, shows it on the bell
 * and in the browser tab, and lists the reminders in a panel: open one to go straight to the work, mark it read or unread, or
 * mark all read. With 桌面通知 on, a new reminder also pops up on the computer while the backend tab is in the background.
 * 提醒设置 (the gear): every employee turns off the kinds the owner lets them turn off; the owner also switches each kind on or
 * off for everybody and decides which kinds employees may turn off (全员设置).
 */
@Component({
  selector: 'app-admin-notification-bell',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './admin-notification-bell.component.html',
  styleUrl: './admin-notification-bell.component.css',
})
export class AdminNotificationBellComponent implements OnInit, OnDestroy {
  private readonly api = inject(EmployeeNotificationService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly subscriptions = new Subscription();

  /** Tells the admin layout when the panel opens or closes, so the sidebar can sit above the page meanwhile. */
  @Output() readonly openChange = new EventEmitter<boolean>();
  readonly categories = NOTICE_CATEGORIES;
  readonly icon = noticeIcon;
  unread = 0;
  open = false;
  view: 'unread' | 'all' = 'unread';
  category = '';
  items: EmployeeNotificationDTO[] = [];
  hasMore = false;
  loading = false;
  failed = false;
  /** Rings the bell for a moment when a new reminder arrives while the page is open. */
  ringing = false;
  desktopOn = false;
  /** The reminder list, or 提醒设置. */
  mode: 'list' | 'settings' = 'list';
  settingsView: 'mine' | 'company' = 'mine';
  canManage = false;
  /** 微信提醒 (2026-12-04): shown in 我的提醒 once the staff WeChat template is configured. */
  weChat?: EmployeeWeChatStatusDTO;
  settingGroups: NoticeSettingGroup[] = [];
  settingsLoading = false;
  settingsFailed = false;
  settingsMessage = '';
  /** The line being saved; one at a time keeps the switches simple. */
  saving = '';
  private settings: NoticeSettingDTO[] = [];
  private since?: string;
  private polling = false;
  private lastPoll = 0;
  private now = new Date();

  ngOnInit(): void {
    this.desktopOn = this.readDesktopSetting();
    this.subscriptions.add(this.api.unread$.subscribe((count) => {
      this.unread = count;
      this.showInTab();
    }));
    this.poll();
    this.subscriptions.add(interval(POLL_MS).subscribe(() => this.poll()));
    // Another page may set its own tab title; the number goes back in front. A page change also refreshes the count, at most
    // every 15 seconds, so a review done a moment ago clears its reminder without waiting a minute.
    this.subscriptions.add(this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.showInTab();
      if (Date.now() - this.lastPoll > 15_000) this.poll();
    }));
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.title.setTitle(titleWithUnread(this.title.getTitle(), 0));
  }

  @HostListener('document:visibilitychange')
  onVisible(): void {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible' && Date.now() - this.lastPoll > 15_000) this.poll();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) this.close();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.open && !this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  toggle(): void {
    if (this.open) {
      this.close();
      return;
    }
    this.open = true;
    this.mode = 'list';
    this.openChange.emit(true);
    // Unread first; when nothing is unread the panel shows the latest reminders instead of an empty list.
    this.view = this.unread > 0 ? 'unread' : 'all';
    this.load();
  }

  close(): void {
    if (!this.open) return;
    this.open = false;
    this.openChange.emit(false);
  }

  setView(view: 'unread' | 'all'): void {
    if (this.view === view) return;
    this.view = view;
    this.load();
  }

  setCategory(category: string): void {
    this.category = this.category === category ? '' : category;
    this.load();
  }

  load(more = false): void {
    if (this.loading) return;
    this.loading = true;
    this.failed = false;
    this.now = new Date();
    const before = more && this.items.length ? this.items[this.items.length - 1].createdAt : undefined;
    this.api.list({ before, unreadOnly: this.view === 'unread', category: this.category || undefined }).subscribe({
      next: (list) => {
        this.items = more ? [...this.items, ...list.items] : list.items;
        this.hasMore = list.hasMore;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.failed = true;
      },
    });
  }

  /** Opens the work the reminder is about; following a link to the page already open re-opens it so it reads the new target. */
  follow(item: EmployeeNotificationDTO): void {
    if (!item.readAt) this.setRead(item, true);
    this.close();
    const link = item.link;
    if (!link) return;
    if (linkPath(this.router.url) === linkPath(link)) {
      void this.router.navigateByUrl('/admin', { skipLocationChange: true }).then(() => this.router.navigateByUrl(link));
    } else {
      void this.router.navigateByUrl(link);
    }
  }

  toggleRead(item: EmployeeNotificationDTO, event: Event): void {
    event.stopPropagation();
    this.setRead(item, !item.readAt);
  }

  readAll(): void {
    this.api.readAll(this.category || undefined).subscribe({
      next: () => {
        const stamp = new Date().toISOString();
        this.items = this.view === 'unread' ? [] : this.items.map((item) => (item.readAt ? item : { ...item, readAt: stamp }));
        this.hasMore = this.view === 'unread' ? false : this.hasMore;
        this.poll(true);
      },
    });
  }

  async toggleDesktop(): Promise<void> {
    if (this.desktopOn) {
      this.desktopOn = false;
      this.saveDesktopSetting(false);
      return;
    }
    if (typeof Notification === 'undefined') {
      window.alert('这个浏览器不支持桌面通知。');
      return;
    }
    const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (permission !== 'granted') {
      window.alert('浏览器没有允许通知。请在地址栏左边的网站设置里把“通知”改为允许，再打开桌面通知。');
      return;
    }
    this.desktopOn = true;
    this.saveDesktopSetting(true);
  }

  openSettings(): void {
    this.mode = 'settings';
    this.settingsMessage = '';
    this.loadSettings();
  }

  backToList(): void {
    this.mode = 'list';
  }

  setSettingsView(view: 'mine' | 'company'): void {
    if (this.settingsView === view) return;
    this.settingsView = view;
    this.settingsMessage = '';
    this.groupSettings();
  }

  loadSettings(): void {
    this.settingsLoading = true;
    this.settingsFailed = false;
    this.api.settings().subscribe({
      next: (result) => {
        this.canManage = result.canManage;
        this.weChat = result.weChat?.available ? result.weChat : undefined;
        this.settings = result.items;
        if (!this.canManage) this.settingsView = 'mine';
        this.groupSettings();
        this.settingsLoading = false;
      },
      error: () => {
        this.settingsLoading = false;
        this.settingsFailed = true;
      },
    });
  }

  /** 我的提醒: whether this employee gets the kind, or why they cannot turn it off. */
  mineState(item: NoticeSettingDTO): 'on' | 'off' | 'required' | 'stopped' {
    if (!item.enabled) return 'stopped';
    if (!item.staffMayMute) return 'required';
    return item.muted ? 'off' : 'on';
  }

  toggleMine(item: NoticeSettingDTO): void {
    if (this.saving || this.mineState(item) === 'required' || this.mineState(item) === 'stopped') return;
    const muted = !item.muted;
    item.muted = muted;
    this.save(item, this.api.setMine(item.key, muted), () => (item.muted = !muted));
  }

  /** Whether this employee gets the kind at all; WeChat follows it. */
  receives(item: NoticeSettingDTO): boolean {
    const state = this.mineState(item);
    return state === 'on' || state === 'required';
  }

  toggleWeChat(item: NoticeSettingDTO): void {
    if (this.saving || !this.receives(item)) return;
    const weChat = !item.weChat;
    item.weChat = weChat;
    this.save(item, this.api.setMineWeChat(item.key, weChat), () => (item.weChat = !weChat));
  }

  /** 全员设置: 发送 (enabled) or 员工可关 (staffMayMute). */
  toggleCompany(item: NoticeSettingDTO, field: 'enabled' | 'staffMayMute'): void {
    if (this.saving || (field === 'staffMayMute' && !item.enabled)) return;
    const before = { enabled: item.enabled, staffMayMute: item.staffMayMute, isDefault: item.isDefault };
    item[field] = !item[field];
    item.isDefault = item.enabled && item.staffMayMute === !item.needsAction;
    this.save(item, this.api.setCompany(item.key, item.enabled, item.staffMayMute), () => Object.assign(item, before));
  }

  trackByKey(_: number, item: { key: string }): string {
    return item.key;
  }

  timeOf(item: EmployeeNotificationDTO): string {
    return noticeTime(item.createdAt, this.now);
  }

  categoryLabel(key: string): string {
    return this.categories.find((item) => item.key === key)?.label ?? '';
  }

  trackById(_: number, item: EmployeeNotificationDTO): string {
    return item.id;
  }

  private save(item: NoticeSettingDTO, request: Observable<void>, undo: () => void): void {
    this.saving = item.key;
    this.settingsMessage = '';
    request.subscribe({
      next: () => (this.saving = ''),
      error: (error: HttpErrorResponse) => {
        undo();
        this.saving = '';
        this.settingsMessage = error.error?.message ?? '没有保存成功，请再试一次。';
      },
    });
  }

  private groupSettings(): void {
    const visible = this.settingsView === 'company' ? this.settings : this.settings.filter((item) => item.appliesToMe);
    this.settingGroups = this.categories
      .map((category) => ({ key: category.key, label: category.label, items: visible.filter((item) => item.category === category.key) }))
      .filter((group) => group.items.length > 0);
  }

  private setRead(item: EmployeeNotificationDTO, read: boolean): void {
    const request = read ? this.api.markRead(item.id) : this.api.markUnread(item.id);
    item.readAt = read ? new Date().toISOString() : null;
    this.api.adjustUnread(read ? -1 : 1);
    request.subscribe({ error: () => this.poll(true) });
  }

  private poll(force = false): void {
    if (this.polling && !force) return;
    this.polling = true;
    this.lastPoll = Date.now();
    this.api.unread(this.since).subscribe({
      next: (result) => {
        this.polling = false;
        const first = this.since === undefined;
        this.since = result.now;
        if (first || result.fresh.length === 0) return;
        this.ring();
        this.popUp(result.fresh);
        if (this.open) this.load();
      },
      error: () => (this.polling = false),
    });
  }

  private ring(): void {
    this.ringing = true;
    window.setTimeout(() => (this.ringing = false), 1600);
  }

  /** A desktop pop-up only while the backend tab is in the background; on the page itself the bell rings. */
  private popUp(fresh: EmployeeNotificationDTO[]): void {
    if (!this.desktopOn || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') return;
    for (const item of fresh.slice(0, 3)) {
      const popup = new Notification(item.title, { body: item.body ?? '', tag: item.id, icon: '/favicon.ico' });
      popup.onclick = () => {
        window.focus();
        popup.close();
        this.follow(item);
      };
    }
  }

  private showInTab(): void {
    const next = titleWithUnread(this.title.getTitle(), this.unread);
    if (next !== this.title.getTitle()) this.title.setTitle(next);
  }

  private readDesktopSetting(): boolean {
    try {
      return localStorage.getItem(DESKTOP_KEY) === '1' && typeof Notification !== 'undefined' && Notification.permission === 'granted';
    } catch {
      return false;
    }
  }

  private saveDesktopSetting(on: boolean): void {
    try {
      if (on) localStorage.setItem(DESKTOP_KEY, '1');
      else localStorage.removeItem(DESKTOP_KEY);
    } catch {
      // Private mode: the switch lasts until the page closes.
    }
  }
}

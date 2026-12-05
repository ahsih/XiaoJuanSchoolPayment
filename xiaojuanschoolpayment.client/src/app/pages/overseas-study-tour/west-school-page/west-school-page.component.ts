import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, HostListener, Input, OnDestroy, PLATFORM_ID, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import {
  SIDA_PHILIPPINES_CONSULTANTS,
  SidaConsultant,
  consultantsInTodaysOrder,
} from '../../../components/sida-consultants';
import { canShareVideo, videoShareLabel, videoSharePath, videoShareTitle } from '../../../components/video-share';
import { inMiniProgramWebView, markVideoShareHint, openMiniProgramVideoPage } from '../../../components/video-share-hint';
import { WestImage, WestPromo, WestSchoolProfile, WestVideo } from './west-school-profile';

function chinaToday(timestamp = Date.now()): string {
  return new Date(timestamp + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Shared page layout for schools outside the Philippines. The school passes its profile and projects its own
 * quote calculator into the quote section (`<div quote>`).
 */
@Component({
  selector: 'app-west-school-page',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  templateUrl: './west-school-page.component.html',
  styleUrls: ['./west-school-page.component.css', './west-school-page-sections.css'],
})
export class WestSchoolPageComponent implements OnDestroy {
  @Input({ required: true }) profile!: WestSchoolProfile;

  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly today = chinaToday();

  priceTab = 0;
  lightbox: { photos: WestImage[]; index: number } | null = null;

  get p(): WestSchoolProfile {
    return this.profile;
  }

  get activePromos(): WestPromo[] {
    return this.profile.promos.filter(promo => promo.until >= this.today);
  }

  get consultants(): SidaConsultant[] {
    const names: string[] = this.profile.consultants.names;
    return consultantsInTodaysOrder(SIDA_PHILIPPINES_CONSULTANTS.filter(item => names.includes(item.name)), item => item.name);
  }

  get callConsultant(): SidaConsultant | undefined {
    return this.consultants.find(item => !!item.phoneHref);
  }

  get heroPhotos(): WestImage[] {
    return [this.profile.hero.image, ...this.profile.hero.photos];
  }

  daysLeft(promo: WestPromo): number {
    const end = Date.parse(`${promo.until}T00:00:00Z`);
    const now = Date.parse(`${this.today}T00:00:00Z`);
    return Math.max(0, Math.round((end - now) / 86400000));
  }

  go(id: string, event?: Event): void {
    event?.preventDefault();
    if (!this.browser) return;
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  openPhotos(photos: WestImage[], index = 0): void {
    if (!photos.length) return;
    this.lightbox = { photos, index: Math.min(Math.max(index, 0), photos.length - 1) };
  }

  closePhotos(): void {
    this.lightbox = null;
  }

  stepPhoto(step: number, event?: Event): void {
    event?.stopPropagation();
    if (!this.lightbox) return;
    const count = this.lightbox.photos.length;
    this.lightbox = { ...this.lightbox, index: (this.lightbox.index + step + count) % count };
  }

  @HostListener('document:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (!this.lightbox) return;
    if (event.key === 'Escape') this.closePhotos();
    if (event.key === 'ArrowRight') this.stepPhoto(1);
    if (event.key === 'ArrowLeft') this.stepPhoto(-1);
  }

  // ---------- 转发 one video (profile.videoShare; GEC first, user report 2026-12-05) ----------
  // Same behaviour as the Philippine template's shareVideo (docs/agents/pages/video-share.md).

  /** The short note after 转发 is used (链接已复制 …), shown for a few seconds. */
  videoShareNotice = '';
  private videoShareNoticeTimer?: ReturnType<typeof setTimeout>;
  private videoButtonTouch: { x: number; y: number } | null = null;

  canShare(video: WestVideo): boolean {
    return !!this.profile.videoShare && canShareVideo(video.src);
  }

  /**
   * In iPhone WeChat a tap on a button over a video often never reaches its click: the video takes it and starts
   * playing. So a tap is handled when the finger lifts (cancelled, then the button's click runs once); a finger that
   * moves more than a few pixels is a scroll and is left alone.
   */
  videoButtonTouchStart(event: TouchEvent): void {
    const touch = event.changedTouches[0];
    this.videoButtonTouch = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  videoButtonTouchEnd(event: TouchEvent): void {
    const origin = this.videoButtonTouch;
    const touch = event.changedTouches[0];
    const button = event.currentTarget;
    this.videoButtonTouch = null;
    if (!origin || !touch || !event.cancelable || !(button instanceof HTMLElement)) return;
    if (Math.abs(touch.clientX - origin.x) > 12 || Math.abs(touch.clientY - origin.y) > 12) return;
    event.preventDefault();
    button.click();
  }

  /**
   * Sends one video on its own: inside the mini program its native video page (one-tap 转发给朋友), elsewhere in
   * WeChat the /video/ page with the one-time ··· hint, otherwise the phone's share menu or a copied link.
   */
  async shareVideo(video: WestVideo, event?: Event): Promise<void> {
    event?.stopPropagation();
    const share = this.profile.videoShare;
    if (!share || !this.browser) return;
    const label = videoShareLabel(share.schoolName, this.videoShareNumber(video.src));
    const title = videoShareTitle(video.title, [share.schoolName, ...(share.otherNames ?? [])]);
    const shape = video.shape ?? share.shape ?? 'wide';
    const path = videoSharePath({ src: video.src, poster: video.poster, shape, label, title });
    if (!path) return;
    if (/MicroMessenger/i.test(navigator.userAgent)) {
      if (inMiniProgramWebView() && (await openMiniProgramVideoPage(path.slice('/video/'.length), title))) return;
      markVideoShareHint(path);
      window.location.assign(path);
      return;
    }
    const url = `${window.location.origin}${path}`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return;
      }
    }
    let copied = false;
    try {
      copied = await Promise.race([
        navigator.clipboard.writeText(url).then(() => true),
        new Promise<boolean>(resolve => setTimeout(() => resolve(false), 1500)),
      ]);
    } catch { /* no clipboard access: show the link to copy by hand */ }
    this.showVideoShareNotice(copied ? '视频链接已复制，粘贴发给好友即可' : `长按复制链接：${url}`);
  }

  /** The video's 1-based number on this page (the corner code GEC-03): the video section, then the junior video. */
  private videoShareNumber(src: string): number {
    const sources = [...this.profile.videos.items.map(item => item.src)];
    const junior = this.profile.junior?.video?.src;
    if (junior && sources.indexOf(junior) < 0) sources.push(junior);
    if (sources.indexOf(src) < 0) sources.push(src);
    return sources.indexOf(src) + 1;
  }

  private showVideoShareNotice(text: string): void {
    clearTimeout(this.videoShareNoticeTimer);
    this.videoShareNotice = text;
    this.videoShareNoticeTimer = setTimeout(() => (this.videoShareNotice = ''), 6000);
  }

  ngOnDestroy(): void {
    clearTimeout(this.videoShareNoticeTimer);
  }

  private touchX: number | null = null;

  touchStart(event: TouchEvent): void {
    this.touchX = event.touches[0]?.clientX ?? null;
  }

  touchEnd(event: TouchEvent): void {
    if (this.touchX === null) return;
    const delta = (event.changedTouches[0]?.clientX ?? this.touchX) - this.touchX;
    this.touchX = null;
    if (Math.abs(delta) > 40) this.stepPhoto(delta < 0 ? 1 : -1);
  }
}

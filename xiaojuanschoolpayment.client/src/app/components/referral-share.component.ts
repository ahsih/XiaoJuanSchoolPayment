import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { referralLink } from '../../services/referral-code';
import {
  REFERRAL_POSTER_HEIGHT,
  REFERRAL_POSTER_WIDTH,
  ReferralPosterContext,
  drawReferralPoster,
} from './referral-poster-renderer';

interface MyReferral {
  referralCode?: string;
  canShare: boolean;
  schoolName?: string;
  schoolPhotoUrl?: string;
  startDate?: string;
  codeImageAvailable: boolean;
}

/**
 * 分享喜报 in the student portal (推荐分享, user decision 2026-12-01): once the contract is signed the student can make a 录取喜报
 * image with their own mini program code, and copy their referral link. Friends who come through either count as referred.
 */
@Component({
  selector: 'app-referral-share',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="referral-share" *ngIf="referral?.canShare && referral?.referralCode">
      <h2>分享喜报</h2>
      <p class="muted">生成一张录取喜报发朋友圈。朋友扫图上的小程序码或打开你的推荐链接来咨询，以后报名就算你推荐的，你会收到推荐费。图上没有你的姓名和证件信息。</p>
      <div class="actions">
        <button type="button" class="primary" (click)="makePoster()" [disabled]="busy">{{ busy ? '正在生成…' : posterUrl ? '重新生成' : '生成录取喜报' }}</button>
        <button type="button" (click)="copyLink()">{{ copied ? '已复制' : '复制推荐链接' }}</button>
      </div>
      <p class="error" *ngIf="error" role="alert">{{ error }}</p>
      <figure *ngIf="posterUrl">
        <img [src]="posterUrl" alt="录取喜报" />
        <figcaption><a [href]="posterUrl" download="录取喜报.png">下载图片</a>，手机上也可以长按图片保存。</figcaption>
      </figure>
    </section>
  `,
  styles: [`
    .referral-share { margin: 24px 0; padding: 20px; border-radius: 16px; background: #fff; border: 1px solid #dfe8e2; }
    h2 { margin: 0 0 8px; }
    .muted { color: #5f6f66; margin: 0 0 16px; line-height: 1.6; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; }
    button { padding: 10px 18px; border-radius: 999px; border: 1px solid #145c3d; background: #fff; color: #145c3d; font: inherit; cursor: pointer; }
    button.primary { background: #ff5b00; border-color: #ff5b00; color: #fff; }
    button:disabled { opacity: .6; cursor: default; }
    .error { color: #b3261e; }
    figure { margin: 16px 0 0; }
    img { display: block; width: 100%; max-width: 375px; border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,.12); }
    figcaption { margin-top: 8px; color: #5f6f66; }
  `],
})
export class ReferralShareComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  referral: MyReferral | null = null;
  posterUrl = '';
  busy = false;
  copied = false;
  error = '';

  ngOnInit(): void {
    this.http.get<MyReferral>('/referrals/mine', { headers: this.headers() }).subscribe({
      next: (referral) => (this.referral = referral),
      error: () => (this.referral = null),
    });
  }

  ngOnDestroy(): void {
    if (this.posterUrl) URL.revokeObjectURL(this.posterUrl);
  }

  async copyLink(): Promise<void> {
    const code = this.referral?.referralCode;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(referralLink(code));
      this.copied = true;
      setTimeout(() => (this.copied = false), 2000);
    } catch {
      this.error = `复制不了，请手动复制：${referralLink(code)}`;
    }
  }

  async makePoster(): Promise<void> {
    if (!this.referral || this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      const [photo, code] = await Promise.all([
        this.referral.schoolPhotoUrl ? this.loadImage(this.referral.schoolPhotoUrl).catch(() => undefined) : Promise.resolve(undefined),
        this.referral.codeImageAvailable ? this.loadCode().catch(() => undefined) : Promise.resolve(undefined),
      ]);
      const canvas = document.createElement('canvas');
      const scale = 2;
      canvas.width = REFERRAL_POSTER_WIDTH * scale;
      canvas.height = REFERRAL_POSTER_HEIGHT * scale;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('canvas');
      context.scale(scale, scale);
      drawReferralPoster(context as unknown as ReferralPosterContext<HTMLImageElement>, { schoolName: this.referral.schoolName ?? '' }, { photo, code });
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('blob');
      if (this.posterUrl) URL.revokeObjectURL(this.posterUrl);
      this.posterUrl = URL.createObjectURL(blob);
      if (!code) this.error = '小程序码暂时生成不了，喜报上先不带码。可以先发推荐链接，稍后再生成。';
    } catch {
      this.error = '喜报没有生成成功，请稍后再试。';
    } finally {
      this.busy = false;
    }
  }

  private async loadCode(): Promise<HTMLImageElement> {
    const blob = await firstValueFrom(this.http.get('/referrals/mine/code', { headers: this.headers(), responseType: 'blob' }));
    const url = URL.createObjectURL(blob);
    try {
      return await this.loadImage(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  private loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(src));
      image.src = src;
    });
  }

  private headers(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

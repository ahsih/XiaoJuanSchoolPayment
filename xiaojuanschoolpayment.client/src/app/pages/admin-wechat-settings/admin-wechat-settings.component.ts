import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

interface WeChatSettings {
  appId: string;
  appSecretSet: boolean;
  savedAt?: string | null;
}

/**
 * 微信小程序密钥 (user request 2026-12-04): the owner pastes the mini program's AppSecret here instead of editing the server.
 * The server asks WeChat to check it before saving and never sends it back; the page only shows whether one is set.
 */
@Component({
  selector: 'app-admin-wechat-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  styleUrls: ['../admin-finance.css'],
  styles: [`
    .card { max-width: 720px; padding: 18px 20px; border: 1px solid #e6ecf0; border-radius: 14px; background: #fff; }
    .status { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin-bottom: 14px; }
    .status b { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 99px; font-size: 14px; }
    .status b.on { background: #e9f6ef; color: #0f5f49; }
    .status b.off { background: #fdecec; color: #b42318; }
    .status small { color: #697782; }
    .status mat-icon { width: 18px; height: 18px; font-size: 18px; }
    ol { margin: 0 0 16px; padding-left: 20px; color: #344b43; line-height: 1.8; }
    ol a { color: #006b4f; font-weight: 700; }
    form { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    form input { flex: 1 1 280px; font-family: ui-monospace, Menlo, monospace; }
    button { padding: 9px 18px; border: 0; border-radius: 9px; background: #12805c; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
    button:disabled { opacity: .55; cursor: default; }
    .message { margin: 12px 0 0; padding: 8px 12px; border-radius: 9px; font-size: 14px; }
    .message.error { background: #fdecec; color: #8a1c12; }
    .message.ok { background: #e9f6ef; color: #0f5f49; }
    .note { margin: 14px 0 0; color: #697782; font-size: 13px; line-height: 1.6; }
  `],
  template: `
    <div class="fin-page">
      <header class="page-heading">
        <div>
          <span class="eyebrow">员工管理 · 只有老板能看到</span>
          <h1>微信小程序密钥</h1>
          <p>小程序的“微信一键登录”、给学生和员工发的微信提醒，以及推荐用的小程序码，都要用这个密钥。粘贴到这里就能用，不用登录服务器。</p>
        </div>
      </header>

      <p class="state" *ngIf="loading">正在读取…</p>
      <section class="card" *ngIf="!loading">
        <div class="status">
          <b [class.on]="settings?.appSecretSet" [class.off]="!settings?.appSecretSet">
            <mat-icon>{{ settings?.appSecretSet ? 'check_circle' : 'error' }}</mat-icon>{{ settings?.appSecretSet ? '已设置，微信登录可以用' : '还没有设置，微信登录暂未开通' }}
          </b>
          <small *ngIf="settings?.savedAt">上次保存：{{ settings?.savedAt | date: 'yyyy-MM-dd HH:mm' }}</small>
          <small *ngIf="settings?.appId">小程序 AppID：{{ settings?.appId }}</small>
        </div>

        <ol>
          <li>打开 <a href="https://mp.weixin.qq.com/" target="_blank" rel="noopener noreferrer">微信小程序后台</a> → 开发管理 → 开发设置，在“AppSecret(小程序密钥)”旁点“生成”（以后要换就点“重置”）。</li>
          <li>用管理员的微信扫码确认，复制弹出来的密钥。它只显示一次。</li>
          <li>粘贴到下面，点“保存”。网站会先请微信核对，对了才保存，马上生效。</li>
        </ol>

        <form (submit)="$event.preventDefault(); save()">
          <input type="password" name="appSecret" [(ngModel)]="appSecret" autocomplete="off" spellcheck="false"
                 placeholder="粘贴小程序密钥（AppSecret）" aria-label="小程序密钥" />
          <button type="submit" [disabled]="saving || !appSecret.trim()">{{ saving ? '正在请微信核对…' : '保存' }}</button>
        </form>
        <p class="message error" *ngIf="error" role="alert">{{ error }}</p>
        <p class="message ok" *ngIf="saved" role="status">保存好了，微信核对通过。小程序的微信登录现在可以用了。</p>
        <p class="note">保存后这里不会再显示密钥，只显示“已设置”。以后在小程序后台重置了密钥，旧的会立刻失效，要把新的粘贴到这里再保存一次。</p>
      </section>
    </div>
  `,
})
export class AdminWeChatSettingsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/system-settings/wechat';
  settings: WeChatSettings | null = null;
  loading = true;
  saving = false;
  appSecret = '';
  error = '';
  saved = false;

  ngOnInit(): void {
    this.http.get<WeChatSettings>(this.apiUrl, { headers: this.headers() }).subscribe({
      next: (settings) => { this.settings = settings; this.loading = false; },
      error: () => { this.loading = false; this.error = '读取失败，请刷新再试。'; },
    });
  }

  save(): void {
    const appSecret = this.appSecret.trim();
    if (!appSecret || this.saving) return;
    this.saving = true;
    this.error = '';
    this.saved = false;
    this.http.put<WeChatSettings>(this.apiUrl, { appSecret }, { headers: this.headers() }).subscribe({
      next: (settings) => {
        this.settings = settings;
        this.saving = false;
        this.saved = true;
        this.appSecret = '';
      },
      error: (error) => {
        this.saving = false;
        const body = error?.error;
        this.error = (typeof body === 'string' ? body : body?.message) || '没有保存成功，请稍后再试。';
      },
    });
  }

  private headers(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}

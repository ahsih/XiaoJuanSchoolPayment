import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import {
  PassportOcrResultDTO,
  StudentServiceDTO,
  StudentServiceService,
  StudentTravelDTO,
  serviceErrorText,
  studentLinkUrl,
} from '../../services/student-service.service';
import { CourierTracking, courierTracking } from './courier-tracking';
import { AdminAskService } from './admin-ask.service';

/**
 * 学生服务 of one order (user decisions 2026-12-02, docs/agents/student-portal.md): red-flag checks, the student's own link, booking
 * confirmation, travel (SIM card, flight, entry QR code, pickup, arrival), follow-up calls, the student's feedback, the school
 * application text and WeChat message templates. Everything here saves at once, outside the order's draft review.
 */
@Component({
  selector: 'app-student-service-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <section class="ss">
      <h3><mat-icon>support_agent</mat-icon>学生服务 <small>保存后马上生效，不用等审核</small></h3>
      <p class="ss-msg" *ngIf="message">{{ message }}</p>
      <ng-container *ngIf="view as v">
        <h4>检查 <small>{{ redCount(v) ? '标红项改好，或确认无误后勾选，才能提交审核' : '没有要处理的标红项' }}</small></h4>
        <ul class="ss-checks">
          <li *ngFor="let check of v.checks" [class.red]="check.level === 'red'" [class.warn]="check.level === 'warn'">
            <label *ngIf="check.level === 'red'; else infoLine">
              <input type="checkbox" [checked]="accepted.has(check.key)" (change)="toggle(check.key)" />{{ check.text }}<em>确认无误</em>
            </label>
            <ng-template #infoLine><span>{{ check.text }}</span></ng-template>
          </li>
          <li *ngIf="pinyinWarning" class="red"><span>{{ pinyinWarning }}</span></li>
        </ul>
        <div class="ss-row" *ngIf="redCount(v)">
          <button type="button" (click)="saveChecked()" [disabled]="busy">保存核对</button>
          <small *ngIf="v.checkedAt">上次 {{ v.checkedByName }} 核对于 {{ v.checkedAt | date: 'MM-dd HH:mm' }}</small>
        </div>

        <div class="ss-row">
          <button type="button" (click)="readPassport()" [disabled]="busy">识别护照首页</button>
          <small>读出护照号、生日、有效期和性别，用机读码校验；只填学生档案里空着的项，不一样的会列出来</small>
        </div>
        <div class="ss-ocr" *ngIf="ocr">
          <p>{{ ocr.passportName }} · {{ ocr.passportNumber }} · {{ ocr.gender }} · 生日 {{ ocr.birthDate | date: 'yyyy-MM-dd' }} · 有效期至 {{ ocr.expiry | date: 'yyyy-MM-dd' }}
            <b [class.bad]="!ocr.mrzValid">{{ ocr.mrzValid ? '机读码校验通过' : '机读码校验没通过' }}</b></p>
          <p class="ss-warn" *ngIf="ocr.warning">{{ ocr.warning }}</p>
          <p *ngIf="ocr.filled.length">已填入学生档案：{{ ocr.filled.join('、') }}</p>
          <p class="ss-warn" *ngFor="let line of ocr.differences">{{ line }}</p>
        </div>

        <h4>学生专属链接 <small>学生用订单里的邮箱注册或登录后才能看（转发给别人也打不开）：报名内容、报价单、学校资料，也能自己上传证件</small></h4>
        <p class="ss-warn" *ngIf="!v.published">管理还没审核发布这张订单：学生打开链接只会看到“顾问正在准备”。</p>
        <div class="ss-row">
          <span *ngIf="v.linkActive">链接有效到 {{ v.linkExpiresAt | date: 'yyyy-MM-dd' }}{{ v.linkLastOpenedAt ? '，学生最近打开 ' + (v.linkLastOpenedAt | date: 'MM-dd HH:mm') : '，学生还没打开过' }}</span>
          <button type="button" (click)="createLink()" [disabled]="busy">{{ v.linkActive ? '重新生成（旧链接作废）' : '生成链接' }}</button>
          <button type="button" *ngIf="v.linkActive" (click)="revokeLink()" [disabled]="busy">作废</button>
        </div>
        <div class="ss-row" *ngIf="linkUrl">
          <input class="ss-url" [value]="linkUrl" readonly aria-label="学生专属链接" />
          <button type="button" (click)="copy(template('link'))">复制链接和话术</button>
        </div>

        <h4>报名确认</h4>
        <p [class.ss-warn]="!v.bookingConfirmedAt || v.bookingChanged">
          {{ v.bookingConfirmedAt ? (v.bookingConfirmedBy + ' 确认于 ' + (v.bookingConfirmedAt | date: 'yyyy-MM-dd HH:mm')) : '学生还没有确认报名内容。' }}
          {{ v.bookingChanged ? '确认以后报名内容改过，请学生在链接里重新确认。' : '' }}
        </p>
        <button type="button" (click)="recordConfirmed()" [disabled]="busy">学生已在微信确认（截图存到订单资料）</button>

        <h4>出行</h4>
        <div class="ss-grid">
          <label>手机卡快递公司<input [(ngModel)]="travel.simCarrier" maxlength="50" /></label>
          <label>快递单号
            <span class="ss-track">
              <input [(ngModel)]="travel.simTrackingNumber" maxlength="60" />
              <a *ngIf="tracking as track" [href]="track.url" target="_blank" rel="noopener noreferrer">查物流</a>
            </span>
            <small *ngIf="tracking?.needsPhoneDigits">顺丰会要寄件人或收件人手机后 4 位</small>
          </label>
          <label>航班号<input [(ngModel)]="travel.arrivalFlight" maxlength="30" placeholder="如 PR337" /></label>
          <label>到达时间（当地）<input type="datetime-local" [(ngModel)]="arrivalLocal" /></label>
          <label class="ss-check"><input type="checkbox" [(ngModel)]="travel.hasReturnTicket" />已有回程或离境机票</label>
          <label class="ss-check"><input type="checkbox" [(ngModel)]="travel.arrived" />学生已安全到校</label>
          <label class="ss-wide">接机说明（学生能看到）<textarea rows="2" [(ngModel)]="travel.pickupNote" maxlength="1000"></textarea></label>
        </div>
        <div class="ss-row">
          <button type="button" (click)="saveTravel()" [disabled]="busy">保存出行信息</button>
          <label class="ss-file">上传入境二维码（eTravel）<input type="file" accept="image/*,.pdf" (change)="uploadQr($event)" [disabled]="busy" /></label>
          <button type="button" *ngIf="v.travel.entryQrUrl" (click)="openQr()">查看二维码</button>
        </div>

        <ng-container *ngIf="v.followUps.length">
          <h4>回访</h4>
          <ul class="ss-list">
            <li *ngFor="let item of v.followUps">
              <span>{{ item.due | date: 'MM-dd' }} {{ item.label }}</span>
              <small *ngIf="item.doneText; else doButton">已完成 {{ item.doneText }}</small>
              <ng-template #doButton><button type="button" (click)="markFollowUp(item.key)" [disabled]="busy">完成</button></ng-template>
            </li>
          </ul>
        </ng-container>

        <ng-container *ngIf="v.feedback.length">
          <h4>学生反馈</h4>
          <ul class="ss-list">
            <li *ngFor="let item of v.feedback">
              <span><b>{{ item.category }}</b> {{ item.message }} <small>{{ item.createdAt | date: 'MM-dd HH:mm' }}</small></span>
              <small *ngIf="item.resolvedAt; else resolveBox">{{ item.resolvedByName }}：{{ item.resolution }}</small>
              <ng-template #resolveBox>
                <span class="ss-row"><input [(ngModel)]="resolutions[item.id]" placeholder="怎么处理的" maxlength="1000" /><button type="button" (click)="resolve(item.id)" [disabled]="busy">处理完</button></span>
              </ng-template>
            </li>
          </ul>
        </ng-container>

        <h4>发给学校的报名信息 <small>英文，按学校常问的顺序</small></h4>
        <textarea class="ss-form" rows="8" readonly [value]="v.schoolForm" aria-label="学校报名信息"></textarea>
        <button type="button" (click)="copy(v.schoolForm)">复制</button>

        <h4>微信话术</h4>
        <div class="ss-row">
          <button type="button" *ngFor="let t of templates" (click)="copy(template(t.key))">{{ t.label }}</button>
        </div>

        <ng-container *ngIf="canManage">
          <h4>证件文件</h4>
          <button type="button" (click)="purge()" [disabled]="busy">删除护照等证件文件（结课满 12 个月后）</button>
        </ng-container>
      </ng-container>
    </section>
  `,
  styles: [`
    .ss { border-top: 1px solid #e3e8ef; margin-top: 16px; padding-top: 12px; }
    .ss h3 { display: flex; align-items: center; gap: 6px; margin: 0 0 6px; font-size: 16px; }
    .ss h3 small, .ss h4 small { color: #667085; font-weight: 400; font-size: 12px; }
    .ss h4 { margin: 14px 0 6px; font-size: 14px; }
    .ss-checks, .ss-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
    .ss-checks li { font-size: 13px; color: #475467; }
    .ss-checks li.red { color: #b42318; }
    .ss-checks li.warn { color: #b54708; }
    .ss-checks em { margin-left: 6px; font-style: normal; color: #667085; font-size: 12px; }
    .ss-list li { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; justify-content: space-between; font-size: 13px; }
    .ss-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 6px 0; font-size: 13px; }
    .ss-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
    .ss-grid label { display: grid; gap: 3px; font-size: 12px; color: #475467; }
    .ss-grid .ss-wide { grid-column: 1 / -1; }
    .ss-grid .ss-check { display: flex; align-items: center; gap: 6px; font-size: 13px; }
    .ss-track { display: flex; align-items: center; gap: 8px; }
    .ss-track input { flex: 1 1 auto; min-width: 0; }
    .ss-track a { flex: none; color: #1570ef; font-size: 13px; font-weight: 600; text-decoration: none; }
    .ss-track a:hover { text-decoration: underline; }
    .ss-grid label small { color: #667085; font-size: 11px; }
    .ss input:not([type=checkbox]):not([type=file]), .ss textarea { border: 1px solid #d0d5dd; border-radius: 6px; padding: 6px 8px; font: inherit; font-size: 13px; }
    .ss-url { flex: 1 1 260px; }
    .ss-form { width: 100%; font-family: ui-monospace, Menlo, monospace; font-size: 12px; }
    .ss button { border: 1px solid #d0d5dd; background: #fff; border-radius: 6px; padding: 5px 10px; font-size: 13px; cursor: pointer; }
    .ss button:disabled { opacity: .5; cursor: default; }
    .ss-file { font-size: 13px; }
    .ss-warn { color: #b54708; font-size: 13px; margin: 4px 0; }
    .ss-ocr { background: #f9fafb; border-radius: 6px; padding: 6px 10px; font-size: 13px; }
    .ss-ocr p { margin: 3px 0; }
    .ss-ocr b { margin-left: 6px; color: #067647; }
    .ss-ocr b.bad { color: #b42318; }
    .ss-msg { background: #f2f4f7; border-radius: 6px; padding: 6px 10px; font-size: 13px; }
  `],
})
export class StudentServicePanelComponent implements OnChanges {
  private readonly api = inject(StudentServiceService);
  private readonly ask = inject(AdminAskService);
  @Input({ required: true }) applicationId = '';
  @Input() studentName = '';
  @Input() schoolName = '';
  @Input() startDate?: string;
  /** 管理 and the owner: may delete identity files after the retention period. */
  @Input() canManage = false;
  /** Set by the order editor when the Chinese name's pinyin differs from the passport name. */
  @Input() pinyinWarning = '';

  view: StudentServiceDTO | null = null;
  ocr: PassportOcrResultDTO | null = null;
  travel: StudentTravelDTO = { hasReturnTicket: false, arrived: false };
  arrivalLocal = '';
  accepted = new Set<string>();
  resolutions: Record<string, string> = {};
  linkUrl = '';
  /** The link carries a one-time invitation code: the student registers first. */
  linkNeedsRegistration = false;
  busy = false;
  message = '';

  /** 查物流: 快递100's query page for the number typed above (no API, nothing read back). */
  get tracking(): CourierTracking | null {
    return courierTracking(this.travel.simCarrier, this.travel.simTrackingNumber);
  }

  readonly templates = [
    { key: 'link', label: '发链接' },
    { key: 'documents', label: '催资料' },
    { key: 'balance', label: '催尾款' },
    { key: 'departure', label: '行前提醒' },
    { key: 'arrival', label: '到校问候' },
  ];

  ngOnChanges(): void {
    this.linkUrl = '';
    this.load();
  }

  redCount(view: StudentServiceDTO): number {
    return view.checks.filter((check) => check.level === 'red').length;
  }

  toggle(key: string): void {
    if (this.accepted.has(key)) this.accepted.delete(key); else this.accepted.add(key);
  }

  saveChecked(): void {
    this.run(this.api.markChecked(this.applicationId, [...this.accepted]), '已保存核对');
  }

  createLink(): void {
    this.busy = true;
    this.api.createLink(this.applicationId).subscribe({
      next: (created) => {
        this.linkUrl = studentLinkUrl(created.token, created.invitationCode);
        this.linkNeedsRegistration = !!created.invitationCode;
        this.busy = false;
        this.message = '链接已生成：复制发给学生（这个链接只显示这一次，关掉后要重新生成）';
        this.load();
      },
      error: (error) => this.fail(error, '生成链接失败'),
    });
  }

  revokeLink(): void {
    this.linkUrl = '';
    this.run(this.api.revokeLink(this.applicationId), '链接已作废');
  }

  recordConfirmed(): void {
    this.run(this.api.recordBookingConfirmed(this.applicationId), '已记录学生微信确认');
  }

  saveTravel(): void {
    const travel: StudentTravelDTO = { ...this.travel, arrivalAt: this.arrivalLocal ? `${this.arrivalLocal}:00` : null };
    this.run(this.api.saveTravel(this.applicationId, travel), '出行信息已保存，学生链接里马上能看到');
  }

  uploadQr(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) this.run(this.api.uploadEntryQr(this.applicationId, file), '入境二维码已上传，学生链接里会大图显示');
  }

  openQr(): void {
    this.api.entryQr(this.applicationId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener');
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: (error) => this.fail(error, '打不开二维码'),
    });
  }

  markFollowUp(key: string): void {
    this.run(this.api.markFollowUp(this.applicationId, key), '已记录回访');
  }

  resolve(id: string): void {
    const text = (this.resolutions[id] ?? '').trim();
    if (!text) { this.message = '请写一下怎么处理的'; return; }
    this.run(this.api.resolveFeedback(this.applicationId, id, text), '已处理');
  }

  readPassport(): void {
    this.busy = true;
    this.message = '正在识别…';
    this.api.readPassport(this.applicationId).subscribe({
      next: (result) => { this.busy = false; this.ocr = result; this.message = ''; this.load(); },
      error: (error) => this.fail(error, '识别失败'),
    });
  }

  async purge(): Promise<void> {
    if (!(await this.ask.confirm({ title: '删除这张订单的证件文件？', message: '护照首页、证件照、签证材料和入境二维码都会删除，删除后不能恢复。', okText: '删除', danger: true }))) return;
    this.busy = true;
    this.api.purgeIdentityFiles(this.applicationId).subscribe({
      next: (count) => { this.busy = false; this.message = `已删除 ${count} 个证件文件`; this.load(); },
      error: (error) => this.fail(error, '删除失败'),
    });
  }

  /** WeChat message templates (user decision 2026-12-02): one tap copies the text with the student's name, school and date. */
  template(key: string): string {
    const name = this.studentName || '同学';
    const school = this.schoolName || '学校';
    const date = this.startDate ? this.startDate.slice(0, 10) : '';
    const link = this.linkUrl || '（请先在“学生专属链接”里生成链接）';
    switch (key) {
      case 'link':
        return `${name}你好，这是你的报名专属链接：${link}\n${this.linkNeedsRegistration ? '第一次打开请用你报名时留的邮箱注册（邀请码已经带在链接里），' : '打开后用你的思达启航账号登录，'}就能看到你的报名内容、报价单、${school}的介绍和资料，以及出行安排。为了保护你的资料，别人拿到这个链接也看不到。护照等证件也可以在这里自己上传，上传后自动加水印，只用于办理入学。请先核对报名内容，没问题点“确认”。`;
      case 'documents':
        return `${name}你好，办理${school}入学还需要你补充一些资料。打开你的专属链接就能看到还差哪些，可以直接在链接里上传，也可以发给我。`;
      case 'balance':
        return `${name}你好，${school}的尾款请在截止日前付清，金额和截止日在你专属链接的“费用”里。付好后把付款截图发给我，或者在链接里上传。人民币金额按付款当天的汇率计算。`;
      case 'departure':
        return `${name}你好，${date ? date + ' ' : ''}就要出发去${school}了。请再看一下专属链接里的行前说明和学校资料；入境二维码我们会在到达前 3 天内填好放到链接里，记得截图保存到相册。`;
      default:
        return `${name}你好，到${school}了吗？一切还顺利吗？住宿、课程或生活上有任何问题，随时告诉我，也可以在专属链接里点“我有问题”。`;
    }
  }

  copy(text: string): void {
    navigator.clipboard?.writeText(text).then(
      () => (this.message = '已复制'),
      () => (this.message = '复制失败，请手动选中复制'),
    );
  }

  private load(): void {
    if (!this.applicationId) return;
    this.api.service(this.applicationId).subscribe({
      next: (view) => {
        this.view = view;
        this.accepted = new Set(view.checkedFlags);
        this.travel = { ...view.travel };
        this.arrivalLocal = view.travel.arrivalAt ? view.travel.arrivalAt.slice(0, 16) : '';
      },
      error: (error) => this.fail(error, '读取学生服务失败'),
    });
  }

  private run(request: ReturnType<StudentServiceService['markChecked']>, done: string): void {
    this.busy = true;
    request.subscribe({
      next: () => { this.busy = false; this.message = done; this.load(); },
      error: (error) => this.fail(error, '保存失败'),
    });
  }

  private fail(error: unknown, fallback: string): void {
    this.busy = false;
    this.message = serviceErrorText(error, fallback);
  }
}

import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import {
  PassportOcrResultDTO,
  StudentServiceDTO,
  StudentServiceService,
  StudentTravelDTO,
  StudentWeChatBindDTO,
  serviceErrorText,
  studentLinkUrl,
} from '../../services/student-service.service';
import { CourierTracking, courierTracking } from './courier-tracking';
import { AdminAskService } from './admin-ask.service';
import { chinaToday } from '../../services/exchange-rate-rules';
import { BRAND } from '../pages/about-sida/about/brand-facts';
import { FileDropDirective } from './file-drop.directive';
import { FilePreviewService } from './file-preview.component';
import { FinanceService } from '../../services/finance.service';
import { ExpenseClaimDTO } from '../../interfaces/student-order.dto';

/** A reimbursement ticked beside the SIM tracking number or the entry QR code (owner decision 2026-12-04). */
interface ClaimDraft { on: boolean; again: boolean; amount: number | null; platform: string; proof: File | null; }

/**
 * 学生服务 of one order (user decisions 2026-12-02, docs/agents/student-portal.md): red-flag checks, the student's own link, booking
 * confirmation, travel (SIM card, flight, entry QR code, pickup, arrival), follow-up calls, the student's feedback, the school
 * application text. Everything here saves at once, outside the order's draft review.
 */
@Component({
  selector: 'app-student-service-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, FileDropDirective],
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

        <h4>学生专属链接 <small>学生用订单里的邮箱登录网站或思达启航小程序，就能直接看到自己的订单；链接是另一种打开方式，转发给别人也打不开</small></h4>
        <p class="ss-warn" *ngIf="!v.published">管理还没审核发布这张订单：学生打开链接只会看到“顾问正在准备”。</p>
        <div class="ss-row">
          <span *ngIf="v.linkActive">链接有效到 {{ v.linkExpiresAt | date: 'yyyy-MM-dd' }}{{ v.linkLastOpenedAt ? '，学生最近打开 ' + (v.linkLastOpenedAt | date: 'MM-dd HH:mm') : '，学生还没打开过' }}</span>
          <button type="button" (click)="createLink()" [disabled]="busy">{{ v.linkActive ? '重新生成（旧链接作废）' : '生成链接' }}</button>
          <button type="button" *ngIf="v.linkActive" (click)="revokeLink()" [disabled]="busy">作废</button>
        </div>
        <div class="ss-row" *ngIf="linkUrl">
          <input class="ss-url" [value]="linkUrl" readonly aria-label="学生专属链接" />
          <button type="button" (click)="copy(linkUrl)">复制链接</button>
        </div>

        <h4>微信一键登录 <small>学生在小程序点“微信一键登录”，扫码或输入绑定码，就绑上这张订单，不用注册、不用密码</small></h4>
        <p [class.ss-warn]="!v.weChat.weChatLogin">
          {{ v.weChat.weChatLogin ? '学生已经用微信登录，资料会自动同步到小程序。' : v.weChat.accountLinked ? '学生有账号，但还没用微信登录过。' : '学生还没有账号。' }}
          {{ v.weChat.codeActive ? '绑定码有效到 ' + (v.weChat.codeExpiresAt | date: 'yyyy-MM-dd') + '。' : '' }}
        </p>
        <div class="ss-row">
          <button type="button" (click)="createWeChatCode()" [disabled]="busy">{{ v.weChat.codeActive ? '重新生成绑定码（旧码作废）' : '生成绑定码' }}</button>
        </div>
        <div class="ss-bind" *ngIf="bind">
          <img *ngIf="bind.qrImage" [src]="bind.qrImage" alt="学生扫码绑定订单的小程序码" />
          <div>
            <p>绑定码 <b class="ss-code">{{ bind.code }}</b> <small>30 天内有效，只能用一次</small></p>
            <p *ngIf="!bind.qrImage" class="ss-warn">小程序码没生成出来（微信接口没配好或暂时不通），学生在小程序里输入绑定码也一样。</p>
            <button type="button" (click)="copy(bindText())">复制发给学生的话</button>
          </div>
        </div>

        <h4 [id]="'ss-travel-' + applicationId">出行</h4>
        <p class="ss-renewal" *ngIf="v.renewalNote"><mat-icon>autorenew</mat-icon>{{ v.renewalNote }}</p>
        <div class="ss-grid">
          <ng-container *ngIf="!v.inSchool">
          <label>手机卡快递公司<input [(ngModel)]="travel.simCarrier" maxlength="50" /></label>
          <label>快递单号
            <span class="ss-track">
              <input [(ngModel)]="travel.simTrackingNumber" maxlength="60" />
              <a *ngIf="tracking as track" [href]="track.url" target="_blank" rel="noopener noreferrer">查物流</a>
            </span>
            <small *ngIf="tracking?.needsPhoneDigits">顺丰会要寄件人或收件人手机后 4 位</small>
          </label>
          <div class="ss-wide ss-claim">
            <ng-container *ngIf="claimOf('手机卡') as claim">
              <small>手机卡报销 {{ claim.number }} ¥{{ claim.amount }} · {{ claim.status }}（{{ claim.employeeName }}）</small>
              <button *ngIf="!sim.again" type="button" class="ss-link" (click)="sim.again = true; sim.on = true">再报一张</button>
            </ng-container>
            <ng-container *ngIf="!claimOf('手机卡') || sim.again">
              <label class="ss-check"><input type="checkbox" [(ngModel)]="sim.on" />我垫付了手机卡，要报销</label>
              <span class="ss-claim-fields" *ngIf="sim.on">
                <label>金额（元）<input type="number" step="0.01" min="0" [(ngModel)]="sim.amount" /></label>
                <label>平台订单号<input [(ngModel)]="sim.platform" maxlength="80" placeholder="淘宝、拼多多等" /></label>
                <label>付款截图<input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" (change)="sim.proof = fileOf($event)" /></label>
                <button type="button" (click)="submitClaim('手机卡', sim)" [disabled]="busy">只提交报销</button>
                <small>保存出行信息时会一起提交；截图和订单号至少填一个，老板批准后随工资发</small>
              </span>
            </ng-container>
          </div>
          </ng-container>
          <label>航班号<input [(ngModel)]="travel.arrivalFlight" maxlength="30" placeholder="如 PR337" /></label>
          <label>起飞时间（北京时间）<input type="datetime-local" [(ngModel)]="departureLocal" /><small>当天会出现在“今日待办”</small></label>
          <label>到达时间（当地）<input type="datetime-local" [(ngModel)]="arrivalLocal" /></label>
          <label class="ss-check"><input type="checkbox" [(ngModel)]="travel.hasReturnTicket" />已有回程或离境机票</label>
          <label class="ss-wide">接机说明（学生能看到）<textarea rows="2" [(ngModel)]="travel.pickupNote" maxlength="1000"></textarea></label>
        </div>
        <div class="ss-row">
          <button type="button" (click)="saveTravel()" [disabled]="busy">保存出行信息</button>
          <span class="ss-ok" *ngIf="v.travel.arrived; else arriveButton">已到校{{ v.travel.arrivedAt ? ' ' + (v.travel.arrivedAt | date: 'MM-dd HH:mm') : '' }}</span>
          <ng-template #arriveButton><button type="button" class="ss-primary" (click)="markArrived()" [disabled]="busy">确认学生已到校</button></ng-template>
          <label class="ss-file ss-drop" *ngIf="!v.inSchool" appFileDrop="self" fileDropAccept=".png,.jpg,.jpeg,.webp,.pdf" [fileDropMaxBytes]="maxQrBytes" [fileDropDisabled]="busy"
                 (filesSelected)="uploadQr($event)" (fileDropError)="message = $event">
            {{ v.travel.entryQrUrl ? '换一张入境二维码' : '上传入境二维码' }}<small>选文件、拖进来，或点这里后粘贴截图</small>
            <input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" [disabled]="busy" />
          </label>
          <button type="button" *ngIf="v.travel.entryQrUrl" (click)="openQr()">查看二维码</button>
        </div>
        <div class="ss-claim" *ngIf="!v.inSchool">
          <ng-container *ngIf="claimOf('入境二维码') as claim">
            <small>入境二维码代填费报销 {{ claim.number }} ¥{{ claim.amount }} · {{ claim.status }}（{{ claim.employeeName }}）</small>
            <button *ngIf="!qr.again" type="button" class="ss-link" (click)="qr.again = true; qr.on = true">再报一次</button>
          </ng-container>
          <ng-container *ngIf="!claimOf('入境二维码') || qr.again">
            <label class="ss-check"><input type="checkbox" [(ngModel)]="qr.on" />代填入境二维码有费用，要报销</label>
            <span class="ss-claim-fields" *ngIf="qr.on">
              <label>金额（元）<input type="number" step="0.01" min="0" [(ngModel)]="qr.amount" /></label>
              <label>平台订单号<input [(ngModel)]="qr.platform" maxlength="80" placeholder="可选" /></label>
              <label>付款截图<input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" (change)="qr.proof = fileOf($event)" /></label>
              <button type="button" (click)="submitClaim('入境二维码', qr)" [disabled]="busy">只提交报销</button>
              <small>上传入境二维码时会一起提交；截图和订单号至少填一个</small>
            </span>
          </ng-container>
        </div>

        <ng-container *ngIf="v.followUps.length">
          <h4>回访 <small>办完点“标记”；不标记就一直留在我的待办</small></h4>
          <ul class="ss-list">
            <li *ngFor="let item of v.followUps" [id]="'ss-follow-' + item.key + '-' + applicationId" [class.done]="item.doneText">
              <span>{{ item.due | date: 'MM-dd' }} {{ item.label }}</span>
              <small *ngIf="item.doneText; else doButton">{{ markWord(item.key) }} {{ item.doneText }}
                <button type="button" class="ss-undo" *ngIf="item.key !== 'review-check'" (click)="unmarkFollowUp(item.key)" [disabled]="busy">撤销</button>
              </small>
              <ng-template #doButton>
                <small *ngIf="item.key === 'review-check'; else plainDone">在下面“小红书评价”确认</small>
                <ng-template #plainDone><button type="button" class="ss-mark" (click)="markFollowUp(item.key)" [disabled]="busy">标记{{ markWord(item.key) }}</button></ng-template>
              </ng-template>
            </li>
          </ul>
        </ng-container>

        <h4 [id]="'ss-review-' + applicationId">小红书评价 <small>结课后问学生愿不愿意发小红书评价；发布满 1 个月链接还在，送 3 节一对一线上课</small></h4>
        <ng-container *ngIf="v.socialReview.link as link; else noReview">
          <p>
            <a [href]="link" target="_blank" rel="noopener noreferrer">打开学生的小红书</a>
            · {{ v.socialReview.postedAt | date: 'yyyy-MM-dd' }} 登记
            <ng-container *ngIf="v.socialReview.checkedAt; else waitCheck">
              · <b [class.ss-ok]="v.socialReview.rewarded" [class.ss-bad]="!v.socialReview.rewarded">{{ v.socialReview.rewarded ? '已送 3 节课' : '链接已删除，不送课' }}</b>
              <small>（{{ v.socialReview.checkedBy }} {{ v.socialReview.checkedAt | date: 'MM-dd' }}）</small>
            </ng-container>
            <ng-template #waitCheck> · {{ reviewDue(v) ? '已满 1 个月，请打开链接确认' : (v.socialReview.checkDue | date: 'MM-dd') + ' 满 1 个月' }}</ng-template>
          </p>
          <div class="ss-row" *ngIf="!v.socialReview.checkedAt">
            <button type="button" class="ss-primary" *ngIf="reviewDue(v)" (click)="checkReview(true)" [disabled]="busy">链接还在，已送 3 节课</button>
            <button type="button" (click)="checkReview(false)" [disabled]="busy">链接已删除，不送课</button>
          </div>
        </ng-container>
        <ng-template #noReview><p class="ss-hint">学生发了以后，把分享链接（或整段分享文字）贴在这里，1 个月后“今日待办”会提醒检查。</p></ng-template>
        <div class="ss-row">
          <input class="ss-url" [(ngModel)]="reviewText" maxlength="1000" placeholder="粘贴小红书分享链接或分享文字" aria-label="小红书链接" />
          <button type="button" (click)="saveReview()" [disabled]="busy || !reviewText.trim()">{{ v.socialReview.link ? '换成这个链接' : '登记链接' }}</button>
        </div>

        <ng-container *ngIf="v.feedback.length">
          <h4 [id]="'ss-feedback-' + applicationId">学生反馈</h4>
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
    .ss-list li.done > span { color: #667085; }
    .ss-list .ss-mark { border-color: #12805c; background: #12805c; color: #fff; font-weight: 600; }
    .ss-list .ss-undo { margin-left: 6px; padding: 0 8px; font-size: 12px; }
    /* The line a 我的待办 chip opened (user request 2026-12-04). */
    .ss-focus { animation: ss-focus 3.2s ease-out; border-radius: 6px; }
    @keyframes ss-focus { 0%, 60% { background-color: #fff4d6; box-shadow: 0 0 0 3px #f59e0b; } 100% { box-shadow: 0 0 0 3px transparent; } }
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
    .ss-drop { display: inline-grid; gap: 2px; padding: 6px 10px; border: 1px dashed #98a2b3; border-radius: 8px; cursor: pointer; }
    .ss-drop small { color: #667085; font-size: 11px; }
    .ss-drop input { font-size: 12px; }
    .ss-warn { color: #b54708; font-size: 13px; margin: 4px 0; }
    .ss-renewal { display: flex; gap: 6px; align-items: flex-start; margin: 0 0 8px; padding: 8px 10px; border-radius: 8px; background: #eef4ff; color: #1d3f8f; font-size: 13px; }
    .ss-renewal mat-icon { font-size: 18px; width: 18px; height: 18px; flex: none; }
    .ss-ocr { background: #f9fafb; border-radius: 6px; padding: 6px 10px; font-size: 13px; }
    .ss-ocr p { margin: 3px 0; }
    .ss-ocr b { margin-left: 6px; color: #067647; }
    .ss-ocr b.bad { color: #b42318; }
    .ss-primary { border-color: #12805c !important; background: #12805c !important; color: #fff; font-weight: 600; }
    .ss-ok { color: #067647; font-weight: 600; font-size: 13px; }
    .ss-bad { color: #b42318; }
    .ss-hint { color: #667085; font-size: 13px; margin: 4px 0; }
    .ss-bind { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; background: #f6fef9; border: 1px solid #abefc6; border-radius: 8px; padding: 8px 12px; font-size: 13px; }
    .ss-bind img { width: 120px; height: 120px; }
    .ss-bind p { margin: 3px 0; }
    .ss-code { font-family: ui-monospace, Menlo, monospace; font-size: 20px; letter-spacing: 2px; color: #101828; }
    .ss-msg { background: #f2f4f7; border-radius: 6px; padding: 6px 10px; font-size: 13px; }
    .ss-claim { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; margin: 6px 0; font-size: 13px; }
    .ss-claim > small { color: #475467; }
    .ss-claim-fields { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: flex-end; }
    .ss-claim-fields label { display: grid; gap: 2px; font-size: 12px; color: #475467; }
    .ss-claim-fields input[type=number] { width: 90px; }
    .ss-claim-fields small { flex-basis: 100%; color: #667085; font-size: 12px; }
    .ss-link { padding: 0; border: 0; background: none; color: #006b4f; font-size: 12px; text-decoration: underline; cursor: pointer; }
  `],
})
export class StudentServicePanelComponent implements OnChanges {
  private readonly api = inject(StudentServiceService);
  private readonly ask = inject(AdminAskService);
  private readonly preview = inject(FilePreviewService);
  private readonly finance = inject(FinanceService);
  @Input({ required: true }) applicationId = '';
  @Input() studentName = '';
  @Input() schoolName = '';
  @Input() startDate?: string;
  /** 管理 and the owner: may delete identity files after the retention period. */
  @Input() canManage = false;
  /** Set by the order editor when the Chinese name's pinyin differs from the passport name. */
  @Input() pinyinWarning = '';
  /**
   * Where the panel opens: travel (出行, the 提醒 to-do list's 填单号 / 上传二维码), or from a 我的待办 chip follow-<key> (that 回访
   * line), review (小红书评价) or feedback (学生反馈), which also light up (user request 2026-12-04).
   */
  @Input() scrollTo = '';
  /** Fires after every save, so the order list can refresh its reminders (a tracking number or QR closes them). */
  @Output() readonly changed = new EventEmitter<void>();
  readonly maxQrBytes = 15 * 1024 * 1024;

  view: StudentServiceDTO | null = null;
  ocr: PassportOcrResultDTO | null = null;
  travel: StudentTravelDTO = { hasReturnTicket: false, arrived: false };
  arrivalLocal = '';
  departureLocal = '';
  reviewText = '';
  /** The code and 小程序码 right after creating them; the server keeps only a hash. */
  bind: StudentWeChatBindDTO | null = null;
  accepted = new Set<string>();
  resolutions: Record<string, string> = {};
  linkUrl = '';
  /** The link carries a one-time invitation code: the student registers first. */
  linkNeedsRegistration = false;
  busy = false;
  message = '';
  /** Claims on this order (anyone's), so a SIM card or QR fee is not claimed twice. */
  claims: ExpenseClaimDTO[] = [];
  private defaults = { simCard: 36.8, entryQr: 2 };
  sim: ClaimDraft = this.draft(36.8);
  qr: ClaimDraft = this.draft(2);

  /** 查物流: 快递100's query page for the number typed above (no API, nothing read back). */
  get tracking(): CourierTracking | null {
    return courierTracking(this.travel.simCarrier, this.travel.simTrackingNumber);
  }


  private scrolled = false;

  ngOnChanges(): void {
    this.scrolled = false;
    this.linkUrl = '';
    this.bind = null;
    this.reviewText = '';
    this.load();
    this.finance.expenseClaimDefaults().subscribe({
      next: (defaults) => {
        this.defaults = defaults;
        this.sim = this.draft(defaults.simCard);
        this.qr = this.draft(defaults.entryQr);
      },
    });
    this.loadClaims();
  }

  claimOf(kind: string): ExpenseClaimDTO | undefined {
    return this.claims.find((claim) => claim.kind === kind && claim.status !== '已退回');
  }

  fileOf(event: Event): File | null {
    return (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  /** Submits a ticked claim; a second one of the same kind for this student asks for the reason. */
  submitClaim(kind: '手机卡' | '入境二维码', draft: ClaimDraft, reason?: string): void {
    const problem = this.claimProblem(draft);
    if (problem) { this.message = problem; return; }
    this.finance.addExpenseClaim({
      kind, amount: Number(draft.amount), studentApplicationId: this.applicationId, platformOrderNumber: draft.platform, proof: draft.proof,
      duplicateReason: reason, note: this.studentName ? `${this.studentName}${kind === '手机卡' ? ' 手机卡' : ' 代填入境二维码'}` : undefined,
    }).subscribe({
      next: (claim) => {
        this.message = `${this.message ? this.message + '；' : ''}${kind}报销 ${claim.number} 已提交，老板批准后随工资发`;
        if (kind === '手机卡') this.sim = this.draft(this.defaults.simCard); else this.qr = this.draft(this.defaults.entryQr);
        this.loadClaims();
      },
      error: (error) => {
        if (error?.status === 409) {
          const why = window.prompt(`${typeof error.error === 'string' ? error.error : '这个学生已经报销过'}\n\n请写原因：`)?.trim();
          if (why) this.submitClaim(kind, draft, why);
          return;
        }
        this.message = serviceErrorText(error, '报销提交失败');
      },
    });
  }

  private claimProblem(draft: ClaimDraft): string {
    if (!draft.on) return '';
    if (!(Number(draft.amount) > 0)) return '请填写报销金额。';
    if (!draft.proof && !draft.platform.trim()) return '报销要上传付款截图，或填写平台订单号。';
    return '';
  }

  private draft(amount: number): ClaimDraft {
    return { on: false, again: false, amount, platform: '', proof: null };
  }

  private loadClaims(): void {
    this.finance.expenseClaims({ applicationId: this.applicationId }).subscribe({ next: (claims) => (this.claims = claims), error: () => (this.claims = []) });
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

  saveTravel(): void {
    const travel: StudentTravelDTO = {
      ...this.travel,
      arrivalAt: this.arrivalLocal ? `${this.arrivalLocal}:00` : null,
      departureAt: this.departureLocal ? `${this.departureLocal}:00` : null,
    };
    const problem = this.claimProblem(this.sim);
    if (problem) { this.message = problem; return; }
    this.run(this.api.saveTravel(this.applicationId, travel), '出行信息已保存，学生链接里马上能看到',
      this.sim.on ? () => this.submitClaim('手机卡', this.sim) : undefined);
  }

  uploadQr(files: File[]): void {
    const file = files[0];
    if (!file) return;
    const problem = this.claimProblem(this.qr);
    if (problem) { this.message = problem; return; }
    this.run(this.api.uploadEntryQr(this.applicationId, file), '入境二维码已上传，学生链接里会大图显示',
      this.qr.on ? () => this.submitClaim('入境二维码', this.qr) : undefined);
  }

  openQr(): void {
    this.preview.open(this.api.entryQr(this.applicationId), `${this.studentName || '学生'}-入境二维码.png`);
  }

  markArrived(): void {
    this.run(this.api.markArrived(this.applicationId), '已确认到校，“今日待办”里的出发提醒会消失');
  }

  saveReview(): void {
    this.run(this.api.saveSocialReview(this.applicationId, this.reviewText.trim()), '小红书链接已登记，1 个月后提醒检查');
    this.reviewText = '';
  }

  async checkReview(rewarded: boolean): Promise<void> {
    if (!rewarded && !(await this.ask.confirm({ title: '链接已删除，不送课？', okText: '不送课', danger: true }))) return;
    this.run(this.api.checkSocialReview(this.applicationId, rewarded), rewarded ? '已记录送 3 节课' : '已记录：链接删除，不送课');
  }

  reviewDue(v: StudentServiceDTO): boolean {
    const due = v.socialReview.checkDue;
    return !!due && due.slice(0, 10) <= chinaToday();
  }

  createWeChatCode(): void {
    this.busy = true;
    this.api.createWeChatCode(this.applicationId).subscribe({
      next: (bind) => { this.busy = false; this.bind = bind; this.message = '绑定码已生成，复制发给学生'; this.load(); },
      error: (error) => this.fail(error, '生成绑定码失败'),
    });
  }

  bindText(): string {
    const code = this.bind?.code ?? '';
    const open = this.bind?.qrImage
      ? '用微信扫我发的小程序码，点“微信一键登录”就好'
      : `在微信里搜索小程序“${BRAND.wechatMiniProgram}”，点“我的” → “学员登录” → “微信一键登录”，输入绑定码 ${code}`;
    return `${this.studentName ? this.studentName + '你好，' : ''}${open}。登录后能看到你的报名、报价单和出行信息，不用另外注册，也不用记密码。`
      + `${this.bind?.qrImage ? `（扫不了的话：搜索小程序“${BRAND.wechatMiniProgram}”→ 我的 → 学员登录，输入绑定码 ${code}）` : ''}绑定码 30 天内有效，只能用一次。`;
  }

  /** The mark's word: 已祝福 for a birthday, 已核对 for the 小红书 check, else 已回访 (the same as 我的待办's button). */
  markWord(key: string): string {
    return key.startsWith('birthday-') ? '已祝福' : key === 'review-check' ? '已核对' : '已回访';
  }

  markFollowUp(key: string): void {
    this.run(this.api.markFollowUp(this.applicationId, key), `${this.markWord(key)}，我的待办里这一条不再显示`);
  }

  /** 撤销 a mark made by mistake: the follow-up is open again (and back on 我的待办 when it is due). */
  unmarkFollowUp(key: string): void {
    this.run(this.api.unmarkFollowUp(this.applicationId, key), '已撤销标记');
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
        this.departureLocal = view.travel.departureAt ? view.travel.departureAt.slice(0, 16) : '';
        if (this.scrollTo && !this.scrolled) {
          this.scrolled = true;
          // Once now and once after the window has finished opening and the sections above have loaded (a smooth scroll while the
          // window still opens is lost). A single line goes to the middle, clear of the window's sticky header, and lights up.
          const where = this.scrollTo;
          const line = where !== 'travel';
          const go = () => {
            const target = document.getElementById(`ss-${where}-${this.applicationId}`) ?? document.getElementById(`ss-travel-${this.applicationId}`);
            target?.scrollIntoView({ block: line ? 'center' : 'start' });
            return target;
          };
          window.setTimeout(go, 50);
          window.setTimeout(() => {
            const target = go();
            if (!line || !target) return;
            target.classList.add('ss-focus');
            window.setTimeout(() => target.classList.remove('ss-focus'), 3200);
          }, 600);
        }
      },
      error: (error) => this.fail(error, '读取学生服务失败'),
    });
  }

  private run(request: Observable<unknown>, done: string, after?: () => void): void {
    this.busy = true;
    request.subscribe({
      next: () => { this.busy = false; this.message = done; this.load(); this.changed.emit(); after?.(); },
      error: (error) => this.fail(error, '保存失败'),
    });
  }

  private fail(error: unknown, fallback: string): void {
    this.busy = false;
    this.message = serviceErrorText(error, fallback);
  }
}

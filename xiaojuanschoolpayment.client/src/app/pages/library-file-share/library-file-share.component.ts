import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, ElementRef, NgZone, OnDestroy, OnInit, PLATFORM_ID, ViewChild, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import {
  SchoolLibraryService,
  SharedLibraryFileDTO,
  forwardUntil,
  libraryErrorText,
  libraryFileSize,
  sharedFileKind,
} from '../../../services/school-library.service';
import { seoTitle } from '../../../services/seo.service';
import { consultantsInTodaysOrder, SIDA_PHILIPPINES_CONSULTANTS } from '../../components/sida-consultants';
import { takeVideoShareHint, wechatForwardLabel } from '../../components/video-share-hint';
import { PdfPagesViewer } from './pdf-pages-viewer';

/**
 * /file/:token — one school-library file 转发 to a student's WeChat (user request 2026-12-04,
 * docs/agents/school-library.md). It shows the file's title, school and dates and the file itself (PDF pages drawn
 * in the page, so they open inside WeChat on Android too; images inline; Word and Excel through a button), the
 * 打开原文件 and 下载 buttons and the consultants' WeChat QR codes. No sign-in: the link is the permission, and the
 * server checks it on every open (approved 学生可见 files only, 7 days).
 */
@Component({
  selector: 'app-library-file-share',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './library-file-share.component.html',
  styleUrls: ['./library-file-share.component.css'],
})
export class LibraryFileShareComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly library = inject(SchoolLibraryService);
  private readonly titleService = inject(Title);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly zone = inject(NgZone);

  readonly fileSize = libraryFileSize;

  state: 'loading' | 'ready' | 'error' = 'loading';
  errorText = '';
  file: SharedLibraryFileDTO | null = null;
  kind: 'pdf' | 'image' | 'other' = 'other';
  until = '';
  inWeChat = false;

  pdfState: 'loading' | 'ready' | 'failed' = 'loading';
  pageCount = 0;
  imageFailed = false;
  private viewer: PdfPagesViewer | null = null;

  /** Every consultant in today's order, as on the school pages and /video/. */
  readonly consultants = consultantsInTodaysOrder(SIDA_PHILIPPINES_CONSULTANTS, consultant => consultant.name);
  consultantIndex = 0;
  consultOpen = false;

  /** Set when a consultant tapped 转发 inside WeChat: points at WeChat's ··· menu, which forwards this page. */
  forwardHint = '';

  /** The PDF pages' container appears once the file is known; the viewer starts then. */
  @ViewChild('pdfPages')
  set pdfHost(host: ElementRef<HTMLElement> | undefined) {
    if (!host || this.viewer || !this.file || this.kind !== 'pdf') return;
    const viewer = new PdfPagesViewer(host.nativeElement, this.file.viewUrl, {
      ready: count => this.zone.run(() => {
        this.pageCount = count;
        this.pdfState = 'ready';
      }),
      failed: () => this.zone.run(() => (this.pdfState = 'failed')),
    });
    this.viewer = viewer;
    // Drawing runs outside Angular: scrolling a long PDF should not run change detection.
    this.zone.runOutsideAngular(() => void viewer.open());
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.inWeChat = /MicroMessenger/i.test(navigator.userAgent);
    if (takeVideoShareHint(window.location.pathname)) this.forwardHint = wechatForwardLabel();
    const token = this.route.snapshot.paramMap.get('token') ?? '';
    this.library.shared(token).subscribe({
      next: file => {
        this.file = file;
        this.kind = sharedFileKind(file.contentType);
        this.until = forwardUntil(file.expiresAt);
        this.state = 'ready';
        // WeChat's ··· 发送给朋友 card takes the page title.
        this.titleService.setTitle(seoTitle({ title: file.title, description: '', keywords: '' }));
      },
      error: error => {
        this.errorText = libraryErrorText(error, '这份资料暂时打不开，请联系顾问。');
        this.state = 'error';
      },
    });
  }

  ngOnDestroy(): void {
    this.viewer?.destroy();
  }

  get consultant() {
    return this.consultants[this.consultantIndex] ?? this.consultants[0];
  }
}

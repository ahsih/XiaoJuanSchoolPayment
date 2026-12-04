import {
  ApplicationRef, ChangeDetectorRef, Component, ComponentRef, EnvironmentInjector, EventEmitter, HostListener, Injectable, OnDestroy, Output,
  createComponent, inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MatIconModule } from '@angular/material/icon';
import { Observable } from 'rxjs';

const IMAGE_TYPES: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', bmp: 'image/bmp',
};

function extension(fileName: string): string {
  const match = /\.([a-z0-9]+)$/i.exec(fileName.trim());
  return match ? match[1].toLowerCase() : '';
}

/** Whether a file can be shown on the page: images and PDFs, by type or, when the server sent none, by file name. */
function previewType(blob: Blob, fileName: string): string | null {
  const type = blob.type.toLowerCase();
  if (type.startsWith('image/') && type !== 'image/heic') return type;
  if (type === 'application/pdf') return type;
  const ext = extension(fileName);
  if (ext === 'pdf') return 'application/pdf';
  if (IMAGE_TYPES[ext] && ext !== 'heic') return IMAGE_TYPES[ext];
  return null;
}

/**
 * The receipt or file viewer (user request 2026-12-04: "点击一下，把那个凭证自动放大，如果我要下载再单独点击下载"): an image fills
 * the screen and a click shows it at full size, a PDF shows inline, and 下载 saves it. Files that cannot be shown (Word, Excel,
 * HEIC) are saved straight away, as before.
 */
@Component({
  selector: 'app-file-preview',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="fp-backdrop" (click)="close()" role="dialog" aria-modal="true" [attr.aria-label]="fileName">
      <header class="fp-bar" (click)="$event.stopPropagation()">
        <strong [title]="fileName">{{ fileName }}</strong>
        <span class="fp-hint" *ngIf="kind === 'image'">{{ zoomed ? '点图片缩小' : '点图片看原图' }}</span>
        <button type="button" class="fp-download" *ngIf="url" (click)="download()"><mat-icon>download</mat-icon>下载</button>
        <button type="button" class="fp-close" (click)="close()" aria-label="关闭" title="关闭（Esc）"><mat-icon>close</mat-icon></button>
      </header>
      <div class="fp-body" [class.zoomed]="zoomed">
        <p class="fp-state" *ngIf="kind === 'loading'">正在打开…</p>
        <p class="fp-state" *ngIf="kind === 'error'">打不开这个文件，请稍后再试。</p>
        <img *ngIf="kind === 'image' && url" [src]="url" [alt]="fileName" [class.zoomed]="zoomed" (click)="$event.stopPropagation(); toggleZoom()">
        <iframe *ngIf="kind === 'pdf' && safeUrl" [src]="safeUrl" [title]="fileName" (click)="$event.stopPropagation()"></iframe>
      </div>
    </div>
  `,
  styles: [`
    :host { position: fixed; inset: 0; z-index: 2000; }
    .fp-backdrop { position: absolute; inset: 0; display: flex; flex-direction: column; background: rgba(15, 23, 32, .86); }
    .fp-bar { display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: #fff; box-shadow: 0 1px 0 rgba(0, 0, 0, .08); }
    .fp-bar strong { flex: 1; min-width: 0; overflow: hidden; color: #172b3a; font-size: 15px; text-overflow: ellipsis; white-space: nowrap; }
    .fp-hint { color: #6b7c8a; font-size: 13px; white-space: nowrap; }
    .fp-bar button { display: inline-flex; align-items: center; gap: 4px; min-height: 36px; padding: 0 12px; border-radius: 8px; font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; }
    .fp-bar mat-icon { width: 20px; height: 20px; font-size: 20px; }
    .fp-download { border: 1px solid #006b4f; background: #006b4f; color: #fff; }
    .fp-close { border: 1px solid #d3dce3; background: #fff; color: #33475a; }
    .fp-body { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 16px; overflow: auto; }
    .fp-body.zoomed { display: block; text-align: center; }
    .fp-body img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 4px; background: #fff; cursor: zoom-in; box-shadow: 0 8px 30px rgba(0, 0, 0, .35); }
    .fp-body img.zoomed { max-width: none; max-height: none; cursor: zoom-out; }
    .fp-body iframe { width: min(1000px, 100%); height: 100%; border: 0; border-radius: 4px; background: #fff; }
    .fp-state { margin: 0; color: #fff; font-size: 15px; }
    @media (max-width: 640px) {
      .fp-hint { display: none; }
      .fp-bar { padding: 8px 10px; }
      .fp-body { padding: 8px; }
    }
  `],
})
export class FilePreviewComponent implements OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);
  // The viewer sits outside the page's component tree and redraws itself, so an error elsewhere on the page never leaves it blank.
  private readonly changes = inject(ChangeDetectorRef);
  @Output() readonly closed = new EventEmitter<void>();
  fileName = '';
  kind: 'loading' | 'image' | 'pdf' | 'error' = 'loading';
  zoomed = false;
  url = '';
  safeUrl: SafeResourceUrl | null = null;

  show(blob: Blob, type: string): void {
    this.url = URL.createObjectURL(blob.type === type ? blob : new Blob([blob], { type }));
    if (type === 'application/pdf') {
      this.safeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.url);
      this.kind = 'pdf';
    } else {
      this.kind = 'image';
    }
    this.changes.detectChanges();
  }

  fail(): void {
    this.kind = 'error';
    this.changes.detectChanges();
  }

  toggleZoom(): void {
    this.zoomed = !this.zoomed;
    this.changes.detectChanges();
  }

  download(): void {
    if (!this.url) return;
    const link = document.createElement('a');
    link.href = this.url;
    link.download = this.fileName;
    link.click();
  }

  @HostListener('document:keydown.escape')
  close(): void {
    this.closed.emit();
  }

  ngOnDestroy(): void {
    if (this.url) URL.revokeObjectURL(this.url);
  }
}

/** Opens a file fetched with the employee's or student's token in the viewer; only one viewer is open at a time. */
@Injectable({ providedIn: 'root' })
export class FilePreviewService {
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(EnvironmentInjector);
  private current: ComponentRef<FilePreviewComponent> | null = null;

  open(file: Observable<Blob>, fileName: string): void {
    this.close();
    const ref = createComponent(FilePreviewComponent, { environmentInjector: this.injector });
    ref.instance.fileName = fileName;
    ref.instance.closed.subscribe(() => this.close());
    this.appRef.attachView(ref.hostView);
    document.body.appendChild(ref.location.nativeElement);
    ref.changeDetectorRef.detectChanges();
    this.current = ref;
    file.subscribe({
      next: (blob) => {
        if (this.current !== ref) return;
        const type = previewType(blob, fileName);
        if (type) {
          ref.instance.show(blob, type);
          return;
        }
        // Not something a browser shows (a Word or Excel file, a HEIC photo): save it, as these buttons always did.
        this.close();
        save(blob, fileName);
      },
      error: () => {
        if (this.current === ref) ref.instance.fail();
      },
    });
  }

  close(): void {
    if (!this.current) return;
    const ref = this.current;
    this.current = null;
    this.appRef.detachView(ref.hostView);
    ref.destroy();
  }
}

function save(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

import { Directive, ElementRef, EventEmitter, Input, NgZone, OnDestroy, OnInit, Output, inject } from '@angular/core';

/**
 * Where a pasted file (Ctrl/⌘+V) may land in this upload box:
 * - `page`: anywhere on the page, unless the paste is aimed at another upload box (the newest page box wins);
 * - `form`: only when the cursor or the last click is inside the box's form, dialog or `[data-file-paste-scope]`;
 * - `self`: only when the cursor or the last click is inside the box itself;
 * - `off`: no paste, only the file button and drag-and-drop.
 */
export type FilePasteMode = 'page' | 'form' | 'self' | 'off';

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  m4v: 'video/x-m4v',
};

const EXTENSION_BY_MIME: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

const TYPE_LABELS: Record<string, string> = {
  pdf: 'PDF', png: 'PNG', jpg: 'JPG', jpeg: 'JPG', webp: 'WebP', gif: 'GIF', docx: 'Word', xlsx: 'Excel',
  mp4: 'MP4', webm: 'WebM', mov: 'MOV', m4v: 'M4V', quicktime: 'MOV', 'x-m4v': 'M4V',
};

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

/** True when the file fits an `accept` string such as `.pdf,.png` or `image/png,video/*`. */
export function fileMatchesAccept(file: File, accept: string): boolean {
  const tokens = accept.split(',').map(token => token.trim().toLowerCase()).filter(Boolean);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || MIME_BY_EXTENSION[extensionOf(name)] || '').toLowerCase();
  return tokens.some(token => {
    if (token.startsWith('.')) return name.endsWith(token);
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

/** Readable list of the accepted types for an error message, e.g. "PDF、PNG、JPG 或 WebP". */
export function acceptLabel(accept: string): string {
  const labels: string[] = [];
  for (const raw of accept.split(',')) {
    const token = raw.trim().toLowerCase();
    if (!token) continue;
    const key = token.startsWith('.') ? token.slice(1) : token.split('/')[1] ?? token;
    const label = token === 'image/*' ? '图片' : token === 'video/*' ? '视频' : TYPE_LABELS[key] ?? key.toUpperCase();
    if (!labels.includes(label)) labels.push(label);
  }
  return labels.length > 1 ? `${labels.slice(0, -1).join('、')} 或 ${labels[labels.length - 1]}` : labels[0] ?? '';
}

/** Clipboard images arrive as "image.png" (or nameless); give them a dated name the team can recognise later. */
export function namePastedFile(file: File, now = new Date()): File {
  const extension = extensionOf(file.name) || EXTENSION_BY_MIME[file.type.toLowerCase()] || '';
  const base = file.name.replace(/\.[^.]*$/, '').trim();
  const generic = !base || !extensionOf(file.name) || /^(image|blob|untitled|clipboard|pasted graphic(?: \d+)?|screenshot)$/i.test(base);
  if (!generic) return file;
  const pad = (value: number) => String(value).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const prefix = file.type.startsWith('image/') ? '截图' : '粘贴文件';
  return new File([file], `${prefix}-${stamp}${extension ? '.' + extension : ''}`, { type: file.type, lastModified: file.lastModified });
}

function hasFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}

function clipboardFiles(data: DataTransfer | null): File[] {
  if (!data) return [];
  const files = Array.from(data.files ?? []);
  if (files.length) return files;
  return Array.from(data.items ?? [])
    .filter(item => item.kind === 'file')
    .map(item => item.getAsFile())
    .filter((file): file is File => !!file);
}

function isTextField(target: EventTarget | null): boolean {
  const element = target instanceof Element ? target : null;
  return !!element?.closest('textarea, [contenteditable=""], [contenteditable="true"], input:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit])');
}

// One document-wide listener routes each paste to a single upload box.
const zones = new Set<FileDropDirective>();
let lastPointerTarget: Node | null = null;
let documentListeners: (() => void) | null = null;

function routePaste(event: ClipboardEvent): void {
  const files = clipboardFiles(event.clipboardData);
  if (!files.length) return;
  const types = Array.from(event.clipboardData?.types ?? []);
  // Copying cells from Excel or text from Word also puts a picture on the clipboard: inside a text field that is a text paste.
  if (isTextField(event.target) && (types.includes('text/html') || types.includes('text/rtf'))) return;

  const target = event.target instanceof Node ? event.target : null;
  const candidates = Array.from(zones).filter(zone => zone.canPaste());
  // The box whose form (or, for `self`, the box itself) holds the node; the innermost one wins,
  // e.g. a payment form inside the order dialog.
  const boxAround = (node: Node | null) => {
    if (!node) return undefined;
    const scoped = candidates
      .map(zone => ({ zone, scope: zone.mode === 'self' ? zone.host : zone.scope() }))
      .filter((entry): entry is { zone: FileDropDirective; scope: Element } => !!entry.scope && entry.scope.contains(node));
    scoped.sort((a, b) => (a.scope === b.scope ? 0 : a.scope.contains(b.scope) ? 1 : b.scope.contains(a.scope) ? -1 : 0));
    return scoped[0]?.zone;
  };

  // The focused field counts before the last click.
  let chosen = candidates.find(zone => !!target && zone.host.contains(target)) ?? boxAround(target) ?? boxAround(lastPointerTarget);
  if (!chosen) {
    // Boxes that appeared together count as one moment; then the first on the page wins.
    const pageZones = candidates.filter(zone => zone.mode === 'page');
    const newest = Math.max(...pageZones.map(zone => zone.registeredAt));
    chosen = pageZones.find(zone => newest - zone.registeredAt < 300);
  }
  if (!chosen) return;
  event.preventDefault();
  chosen.receive(files, 'paste');
}

function guardDragOver(event: DragEvent): void {
  if (!hasFiles(event) || !zones.size) return;
  const target = event.target instanceof Node ? event.target : null;
  if (Array.from(zones).some(zone => !!target && zone.host.contains(target))) return;
  // A file dropped beside the box would make the browser open it and lose the form, so refuse it here.
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
}

function guardDrop(event: DragEvent): void {
  if (!hasFiles(event) || !zones.size) return;
  zones.forEach(zone => zone.clearOver());
  const target = event.target instanceof Node ? event.target : null;
  if (!Array.from(zones).some(zone => !!target && zone.host.contains(target))) event.preventDefault();
}

function rememberPointer(event: Event): void {
  lastPointerTarget = event.target instanceof Node ? event.target : null;
}

function listenOnDocument(): void {
  if (documentListeners || typeof document === 'undefined') return;
  document.addEventListener('paste', routePaste, true);
  document.addEventListener('dragover', guardDragOver);
  document.addEventListener('drop', guardDrop);
  document.addEventListener('pointerdown', rememberPointer, true);
  documentListeners = () => {
    document.removeEventListener('paste', routePaste, true);
    document.removeEventListener('dragover', guardDragOver);
    document.removeEventListener('drop', guardDrop);
    document.removeEventListener('pointerdown', rememberPointer, true);
    lastPointerTarget = null;
  };
}

/**
 * Turns an upload box into one place that takes a file three ways: its own file button
 * (`<input type="file">` inside the box), dragging files onto the box, and pasting a file or
 * screenshot. All three pass the same type and size checks and arrive through `filesSelected`.
 * Remove the inner input's own `(change)` handler when adding this directive.
 */
@Directive({
  selector: '[appFileDrop]',
  standalone: true,
})
export class FileDropDirective implements OnInit, OnDestroy {
  private readonly zone = inject(NgZone);
  readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;

  /** Paste mode; an empty attribute means `form`. */
  @Input('appFileDrop') set pasteMode(value: FilePasteMode | '' | null | undefined) {
    this.mode = value || 'form';
  }
  /** The same `accept` string as the file input. */
  @Input() fileDropAccept = '';
  /** Largest allowed file in bytes; empty = no size check. */
  @Input() fileDropMaxBytes: number | null = null;
  /** Multi-file boxes take every file; single-file boxes take the first one. */
  @Input() fileDropMultiple = false;
  @Input() fileDropDisabled: boolean | null = false;

  @Output() readonly filesSelected = new EventEmitter<File[]>();
  /** A Chinese message for a file that failed the type or size check. */
  @Output() readonly fileDropError = new EventEmitter<string>();

  mode: FilePasteMode = 'form';
  registeredAt = 0;
  private depth = 0;
  private flashTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly cleanups: (() => void)[] = [];

  ngOnInit(): void {
    this.host.classList.add('file-drop-zone');
    this.registeredAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (typeof document === 'undefined') return;
    this.zone.runOutsideAngular(() => {
      this.on('dragenter', event => this.dragEnter(event as DragEvent));
      this.on('dragover', event => this.dragOver(event as DragEvent));
      this.on('dragleave', event => this.dragLeave(event as DragEvent));
      this.on('drop', event => this.drop(event as DragEvent));
      this.on('change', event => this.picked(event));
      zones.add(this);
      listenOnDocument();
    });
  }

  ngOnDestroy(): void {
    this.cleanups.forEach(cleanup => cleanup());
    if (this.flashTimer) clearTimeout(this.flashTimer);
    zones.delete(this);
    if (!zones.size && documentListeners) {
      documentListeners();
      documentListeners = null;
    }
  }

  canPaste(): boolean {
    return this.mode !== 'off' && !this.fileDropDisabled && this.host.isConnected && this.host.getClientRects().length > 0;
  }

  scope(): Element | null {
    return this.host.closest('[data-file-paste-scope], form, [role="dialog"], dialog');
  }

  clearOver(): void {
    this.depth = 0;
    this.host.classList.remove('file-drop-over');
  }

  /** Runs the shared checks and hands the accepted files to the page. */
  receive(files: File[], source: 'picker' | 'drop' | 'paste'): void {
    if (this.fileDropDisabled || !files.length) return;
    const named = source === 'paste' ? files.map(file => namePastedFile(file)) : files;
    const wanted = this.fileDropMultiple ? named : named.slice(0, 1);
    const accepted: File[] = [];
    let error = '';
    for (const file of wanted) {
      if (!fileMatchesAccept(file, this.fileDropAccept)) {
        error ||= `“${file.name}”的格式不能上传，请选择 ${acceptLabel(this.fileDropAccept)} 文件。`;
      } else if (this.fileDropMaxBytes && file.size > this.fileDropMaxBytes) {
        error ||= `文件不能超过 ${Math.round(this.fileDropMaxBytes / 1024 / 1024)}MB，请压缩后再上传。`;
      } else {
        accepted.push(file);
      }
    }
    this.zone.run(() => {
      if (error) this.fileDropError.emit(error);
      if (accepted.length) this.filesSelected.emit(accepted);
    });
    if (accepted.length && source !== 'picker') this.flash();
  }

  private on(type: string, handler: (event: Event) => void): void {
    this.host.addEventListener(type, handler);
    this.cleanups.push(() => this.host.removeEventListener(type, handler));
  }

  private picked(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    if (!input || input.tagName !== 'INPUT' || input.type !== 'file') return;
    const files = Array.from(input.files ?? []);
    // Clear the input so choosing the same file again (after an error, say) still counts.
    input.value = '';
    this.receive(files, 'picker');
  }

  private dragEnter(event: DragEvent): void {
    if (!hasFiles(event)) return;
    event.preventDefault();
    this.depth++;
    if (!this.fileDropDisabled) this.host.classList.add('file-drop-over');
  }

  private dragOver(event: DragEvent): void {
    if (!hasFiles(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = this.fileDropDisabled ? 'none' : 'copy';
  }

  private dragLeave(event: DragEvent): void {
    if (!hasFiles(event)) return;
    this.depth = Math.max(0, this.depth - 1);
    if (!this.depth) this.host.classList.remove('file-drop-over');
  }

  private drop(event: DragEvent): void {
    if (!hasFiles(event)) return;
    event.preventDefault();
    this.clearOver();
    this.receive(Array.from(event.dataTransfer?.files ?? []), 'drop');
  }

  /** A short glow shows where a dropped or pasted file landed. */
  private flash(): void {
    const rect = this.host.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) this.host.scrollIntoView({ block: 'center', behavior: 'smooth' });
    this.host.classList.add('file-drop-flash');
    if (this.flashTimer) clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => this.host.classList.remove('file-drop-flash'), 1200);
  }
}

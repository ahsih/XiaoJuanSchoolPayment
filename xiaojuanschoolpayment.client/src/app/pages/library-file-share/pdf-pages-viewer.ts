/**
 * Draws a PDF page by page into a container with pdf.js, for the /file/ pages (docs/agents/school-library.md).
 * WeChat's own browser on Android has no PDF viewer, so the pages are drawn on canvases. pdf.js 4.10.38 (legacy
 * build, Apache-2.0) is self-hosted under /assets/pdfjs-4.10.38/ and loaded only when a PDF is shown; no CDN.
 * Pages are drawn when they come near the screen and cleared again far away, so a long handbook does not use up a
 * phone's canvas memory. Browser only.
 */

const PDFJS_BASE = '/assets/pdfjs-4.10.38/';

interface PdfViewport {
  width: number;
  height: number;
}

interface PdfRenderTask {
  promise: Promise<void>;
  cancel(): void;
}

interface PdfPage {
  getViewport(options: { scale: number }): PdfViewport;
  render(options: { canvasContext: CanvasRenderingContext2D; viewport: PdfViewport }): PdfRenderTask;
  cleanup(): void;
}

interface PdfDocument {
  numPages: number;
  getPage(pageNumber: number): Promise<PdfPage>;
  destroy(): Promise<void>;
}

interface PdfLoadingTask {
  promise: Promise<PdfDocument>;
  destroy(): Promise<void>;
}

interface PdfJs {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(options: Record<string, unknown>): PdfLoadingTask;
}

let pdfJs: Promise<PdfJs> | null = null;

function loadPdfJs(): Promise<PdfJs> {
  if (!pdfJs) {
    const base = new URL(PDFJS_BASE, document.baseURI).href;
    // A runtime URL, so the bundler leaves the file alone and the browser loads it as a module.
    const src = `${base}pdf.min.mjs`;
    pdfJs = (import(/* @vite-ignore */ src) as Promise<PdfJs>).then(lib => {
      lib.GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.mjs`;
      return lib;
    });
    pdfJs.catch(() => (pdfJs = null));
  }
  return pdfJs;
}

/** Largest canvas drawn for one page: iOS refuses canvases above about 16.7 million pixels. */
const MAX_CANVAS_PIXELS = 12_000_000;
const MAX_CANVAS_WIDTH = 2400;

interface PageSlot {
  number: number;
  element: HTMLElement;
  canvas: HTMLCanvasElement;
  drawnWidth: number;
  task: PdfRenderTask | null;
  /** True from the start of a draw until it ends; a second draw waits for the next scroll. */
  busy: boolean;
  /** Raised by every release, so a draw that was under way when its page left the screen is thrown away. */
  generation: number;
}

export interface PdfPagesCallbacks {
  /** The document opened: its page count. */
  ready(pageCount: number): void;
  /** pdf.js or the file could not be loaded; the page shows its open-the-file buttons instead. */
  failed(): void;
}

export class PdfPagesViewer {
  private loading: PdfLoadingTask | null = null;
  private pdf: PdfDocument | null = null;
  private slots: PageSlot[] = [];
  private near: IntersectionObserver | null = null;
  private far: IntersectionObserver | null = null;
  private resizeTimer: ReturnType<typeof setTimeout> | undefined;
  private lastWidth = 0;
  private destroyed = false;
  private readonly onResize = () => {
    clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => this.redrawAfterResize(), 250);
  };

  constructor(
    private readonly host: HTMLElement,
    private readonly url: string,
    private readonly callbacks: PdfPagesCallbacks,
  ) {}

  async open(): Promise<void> {
    try {
      const lib = await loadPdfJs();
      if (this.destroyed) return;
      this.loading = lib.getDocument({
        url: this.url,
        cMapUrl: new URL(`${PDFJS_BASE}cmaps/`, document.baseURI).href,
        cMapPacked: true,
        isEvalSupported: false,
      });
      const pdf = await this.loading.promise;
      if (this.destroyed) {
        void pdf.destroy();
        return;
      }
      this.pdf = pdf;
      const first = (await pdf.getPage(1)).getViewport({ scale: 1 });
      this.buildSlots(pdf.numPages, first.width / first.height);
      this.callbacks.ready(pdf.numPages);
    } catch {
      if (!this.destroyed) this.callbacks.failed();
    }
  }

  destroy(): void {
    this.destroyed = true;
    clearTimeout(this.resizeTimer);
    window.removeEventListener('resize', this.onResize);
    this.near?.disconnect();
    this.far?.disconnect();
    this.slots.forEach(slot => this.release(slot));
    this.slots = [];
    void this.loading?.destroy();
    this.loading = null;
    this.pdf = null;
  }

  private buildSlots(pageCount: number, ratio: number): void {
    this.host.replaceChildren();
    this.lastWidth = this.host.clientWidth;
    this.near = new IntersectionObserver(entries => entries.forEach(entry => {
      const slot = this.slotOf(entry.target);
      if (slot && entry.isIntersecting) void this.draw(slot);
    }), { rootMargin: '120% 0px' });
    this.far = new IntersectionObserver(entries => entries.forEach(entry => {
      const slot = this.slotOf(entry.target);
      if (slot && !entry.isIntersecting) this.release(slot);
    }), { rootMargin: '500% 0px' });

    for (let number = 1; number <= pageCount; number++) {
      const element = document.createElement('div');
      element.className = 'pdf-page';
      element.style.aspectRatio = `${ratio}`;
      element.dataset['page'] = String(number);
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-label', `第 ${number} 页`);
      const label = document.createElement('span');
      label.className = 'pdf-page-number';
      label.textContent = `${number} / ${pageCount}`;
      element.append(canvas, label);
      this.host.append(element);
      const slot: PageSlot = { number, element, canvas, drawnWidth: 0, task: null, busy: false, generation: 0 };
      this.slots.push(slot);
      this.near.observe(element);
      this.far.observe(element);
    }
    window.addEventListener('resize', this.onResize);
  }

  private slotOf(target: Element): PageSlot | undefined {
    return this.slots[Number((target as HTMLElement).dataset['page']) - 1];
  }

  private async draw(slot: PageSlot): Promise<void> {
    const cssWidth = slot.element.clientWidth;
    if (!this.pdf || slot.busy || !cssWidth || slot.drawnWidth === cssWidth) return;
    slot.busy = true;
    const generation = slot.generation;
    try {
      const page = await this.pdf.getPage(slot.number);
      if (this.destroyed || generation !== slot.generation) return;
      const natural = page.getViewport({ scale: 1 });
      slot.element.style.aspectRatio = `${natural.width / natural.height}`;
      // Sharp enough to pinch-zoom a little on a phone, capped for memory.
      let pixelWidth = Math.min(cssWidth * Math.min(window.devicePixelRatio || 1, 2) * 1.5, MAX_CANVAS_WIDTH);
      const pixelHeight = (pixelWidth * natural.height) / natural.width;
      if (pixelWidth * pixelHeight > MAX_CANVAS_PIXELS) pixelWidth *= Math.sqrt(MAX_CANVAS_PIXELS / (pixelWidth * pixelHeight));
      const viewport = page.getViewport({ scale: pixelWidth / natural.width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.setAttribute('aria-label', `第 ${slot.number} 页`);
      const context = canvas.getContext('2d');
      if (!context) return;
      slot.task = page.render({ canvasContext: context, viewport });
      await slot.task.promise;
      if (this.destroyed || generation !== slot.generation) {
        canvas.width = 0;
        canvas.height = 0;
        return;
      }
      // Swap in the finished drawing, so a redraw never shows a blank page.
      slot.canvas.replaceWith(canvas);
      slot.canvas.width = 0;
      slot.canvas.height = 0;
      slot.canvas = canvas;
      slot.drawnWidth = cssWidth;
      page.cleanup();
    } catch {
      // Cancelled because the page scrolled far away, or one page failed: it is drawn again when it comes back.
    } finally {
      slot.task = null;
      slot.busy = false;
    }
  }

  private release(slot: PageSlot): void {
    slot.generation++;
    slot.task?.cancel();
    slot.task = null;
    if (!slot.drawnWidth) return;
    slot.canvas.width = 0;
    slot.canvas.height = 0;
    slot.drawnWidth = 0;
  }

  /** After a rotation or a wider window, pages on screen are drawn again at the new width. */
  private redrawAfterResize(): void {
    const width = this.host.clientWidth;
    if (!width || Math.abs(width - this.lastWidth) < this.lastWidth * 0.1) return;
    this.lastWidth = width;
    const viewportHeight = window.innerHeight;
    this.slots.forEach(slot => {
      if (!slot.drawnWidth) return;
      const box = slot.element.getBoundingClientRect();
      if (box.bottom > -viewportHeight && box.top < viewportHeight * 2) void this.draw(slot);
      else this.release(slot);
    });
  }
}

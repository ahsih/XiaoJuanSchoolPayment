import { isPlatformBrowser } from '@angular/common';
import { AfterViewInit, Component, Injector, NgZone, OnInit, PLATFORM_ID, ViewChild, ViewContainerRef } from '@angular/core';
import { blockVideoDownloads } from './components/video-no-download';
import { captureReferralCode } from '../services/referral-code';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit, AfterViewInit {

  @ViewChild('quoteExporterHost', { read: ViewContainerRef })
  private quoteExporterHost?: ViewContainerRef;

  constructor(private readonly injector: Injector) {}

  async ngOnInit() {
    captureReferralCode();
    const { SeoService } = await import('../services/seo.service');
    this.injector.get(SeoService).init();
  }

  async ngAfterViewInit(): Promise<void> {
    // No page offers its videos for download (components/video-no-download.ts). Outside Angular: inside the zone each
    // observer callback would run change detection, which re-creates some page lists and loops forever.
    if (isPlatformBrowser(this.injector.get(PLATFORM_ID)) && typeof MutationObserver !== 'undefined') {
      this.injector.get(NgZone).runOutsideAngular(() => blockVideoDownloads(document));
    }
    const { PhilippinesQuoteImageExporterComponent } = await import(
      './components/philippines-quote-image-exporter.component'
    );
    this.quoteExporterHost?.createComponent(PhilippinesQuoteImageExporterComponent);
  }

  title = 'xiaojuanschoolpayment.client';
}

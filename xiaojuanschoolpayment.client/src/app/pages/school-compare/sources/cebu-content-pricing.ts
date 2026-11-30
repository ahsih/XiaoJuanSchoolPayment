// Shared by the Cebu comparison sources GLC, BTES, Genius, CBOA and B'Cebu: a school on the shared template whose
// page takes its prices only from its content document. It is the page's own mapping (syncSingleCoursePrices, then
// applyCiaQuoteContent), kept in one pricing object. Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';

export const isContentFor = (code: string, value: unknown): value is CiaContentConfig => {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === code
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions) && !!content.quoteImageSettings;
};

/**
 * `extend` adds the school's own pricing fields; `after` is the page's afterContentApplied (and any list filter the
 * page applies) and runs for the defaults too.
 */
export function cebuContentPricing<P extends CiaQuotePricing>(
  code: string,
  defaults: CiaContentConfig,
  clone: (value: CiaContentConfig) => CiaContentConfig,
  extend: (pricing: CiaQuotePricing, content: () => CiaContentConfig) => P,
  after: (pricing: P, content: CiaContentConfig) => void = () => undefined,
): { pricing: P; applyPublished(value: unknown): void } {
  let applied = syncSingleCoursePrices(clone(defaults));
  const pricing = extend(createCiaQuotePricing(applied), () => applied);
  applyCiaQuoteContent(pricing, applied);
  after(pricing, applied);
  return {
    pricing,
    applyPublished: value => {
      if (!isContentFor(code, value)) return;
      applied = syncSingleCoursePrices(clone(value));
      applyCiaQuoteContent(pricing, applied);
      after(pricing, applied);
    },
  };
}

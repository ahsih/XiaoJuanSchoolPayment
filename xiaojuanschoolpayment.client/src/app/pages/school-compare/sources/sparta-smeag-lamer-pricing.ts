// Shared by the comparison sources of CG Sparta, SMEAG Capital, SMEAG Encanto and EV La Mer: the pricing object a
// school page builds from its content document (applyCiaQuoteContent after syncSingleCoursePrices).
// Keep this file free of Angular, DOM and storage access.
import type { CiaContentConfig } from '../../philippines/cia-school/cia-content-config';
import { applyCiaQuoteContent, createCiaQuotePricing, type CiaQuotePricing } from '../../philippines/cia-school/cia-quote-engine';
import { syncSingleCoursePrices } from '../../philippines/school-page/course-price-years';

const isDocumentFor = (code: string, value: unknown): value is CiaContentConfig => {
  const content = value as Partial<CiaContentConfig> | null;
  return !!content && content.schemaVersion === 1 && content.schoolCode === code
    && Array.isArray(content.courses) && Array.isArray(content.rooms) && Array.isArray(content.localFees)
    && !!content.quoteSettings && Array.isArray(content.quoteSettings.promotions) && !!content.quoteImageSettings;
};

/**
 * Pricing from one content document, updated in place by a published revision exactly as the page does it.
 * `onApplied` runs after a valid published revision (for settings the shared mapping does not carry).
 */
export function contentPricingFor<P extends CiaQuotePricing>(
  code: string,
  defaults: CiaContentConfig,
  clone: (value: CiaContentConfig) => CiaContentConfig,
  extend: (pricing: CiaQuotePricing, content: () => CiaContentConfig) => P,
  onApplied: (content: CiaContentConfig) => void = () => undefined,
): { pricing: P; applyPublished(value: unknown): void } {
  let applied = syncSingleCoursePrices(clone(defaults));
  const pricing = extend(createCiaQuotePricing(applied), () => applied);
  applyCiaQuoteContent(pricing, applied);
  return {
    pricing,
    applyPublished: value => {
      if (!isDocumentFor(code, value)) return;
      applied = syncSingleCoursePrices(clone(value));
      applyCiaQuoteContent(pricing, applied);
      onApplied(applied);
    },
  };
}

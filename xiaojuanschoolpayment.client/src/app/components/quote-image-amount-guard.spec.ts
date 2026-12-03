import { quoteMoney } from './school-quote-plan';
import { quoteShowsNonFiniteAmount } from './quote-image-download-button.component';

// The quote image is refused when an amount could not be computed, never because a course is named "Infinity" (WALES).
describe('quote image non-finite amount guard', () => {
  it('refuses amounts the calculator could not compute', () => {
    for (const text of [
      `${quoteMoney(Number.NaN)}美元`, `约${quoteMoney(Number.NaN)}人民币`, `${quoteMoney(Number.POSITIVE_INFINITY)}比索`,
      `${Number.POSITIVE_INFINITY}美元`, `约${Number.POSITIVE_INFINITY}元`, `$${Number.POSITIVE_INFINITY}`, `¥ ${Number.POSITIVE_INFINITY}`,
      `${Number.NEGATIVE_INFINITY}`, `合计：${Number.NEGATIVE_INFINITY}`, `${Number.POSITIVE_INFINITY}%`,
    ]) {
      expect(quoteShowsNonFiniteAmount(text)).withContext(text).toBeTrue();
    }
    expect(quoteShowsNonFiniteAmount({ paymentItems: [{ label: '学费', amount: 'NaN美元' }] })).toBeTrue();
    expect(quoteShowsNonFiniteAmount({ totals: ['1,000美元', '∞人民币'] })).toBeTrue();
  });

  it('accepts course names that contain Infinity', () => {
    const quote = {
      title: 'WALES 4周报价',
      paymentItems: [{ label: '学费', detail: 'Infinity Lite 综合英语 4周', amount: '750美元' }],
      optionalFeeItems: [{ label: '加一对一课（EEP／Infinity）', amount: '2,000比索' }],
      localFeeItems: [{ label: '教材费', note: 'EEP Lite、EEP和Infinity Lite为1,500比索。', amount: '1,500比索' }],
      notes: ['Infinity、EEP、TOEIC', 'Infinity综合英语', 'EEP-Infinity Intensive', 'Infinity PRO 职场英语'],
      conversionRates: { usdToCny: 7, phpPerCny: 8.2 },
    };
    expect(quoteShowsNonFiniteAmount(quote)).toBeFalse();
  });
});

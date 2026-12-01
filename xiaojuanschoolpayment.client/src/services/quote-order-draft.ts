/**
 * Quote to order (finance phase 1): an employee who has worked out a quote on a school page opens a new order prefilled with it.
 * The draft travels in localStorage (so it reaches the new tab), is read once within 10 minutes by the student workbench and is removed there. Browser-only.
 */
export interface QuoteOrderDraft {
  /** The database school name (`pricingSchoolName`), matched against the workbench's school list. */
  schoolName: string;
  course: string;
  room: string;
  weeks: number;
  startDate: string;
  people: number;
  quoteAmount: number;
  quoteCurrencyCode: string;
  quoteCnyAmount?: number;
  quoteRateDate?: string;
  /** The page the quote came from, for the internal note. */
  source: string;
}

const KEY = 'sida.quote-order-draft';

export function saveQuoteOrderDraft(draft: QuoteOrderDraft): void {
  localStorage.setItem(KEY, JSON.stringify({ ...draft, savedAt: Date.now() }));
}

export function takeQuoteOrderDraft(): QuoteOrderDraft | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(KEY);
  localStorage.removeItem(KEY);
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw) as QuoteOrderDraft & { savedAt?: number };
    if (!draft?.savedAt || Date.now() - draft.savedAt > 10 * 60 * 1000) return null;
    return draft && typeof draft.schoolName === 'string' ? draft : null;
  } catch {
    return null;
  }
}

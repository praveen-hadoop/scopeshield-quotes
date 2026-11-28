export const CURRENCIES = ["USD", "EUR", "GBP", "INR", "AED", "QAR", "CAD", "AUD"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const DEFAULT_CURRENCY: Currency = "USD";

export function formatMoney(amount: number, currency: string): string {
  const code = (CURRENCIES as readonly string[]).includes(currency) ? currency : DEFAULT_CURRENCY;
  return new Intl.NumberFormat("en", { style: "currency", currency: code }).format(amount || 0);
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function lineTotal(quantity: number, unitPrice: number): number {
  return round2((Number(quantity) || 0) * (Number(unitPrice) || 0));
}

export function computeTotals(
  items: { quantity: number; unit_price: number }[],
  taxPercent: number,
  extras: number[] = [],
) {
  const subtotal = round2(
    items.reduce((s, i) => s + lineTotal(i.quantity, i.unit_price), 0) +
      extras.reduce((s, e) => s + (Number(e) || 0), 0),
  );
  const tax = round2((subtotal * (Number(taxPercent) || 0)) / 100);
  return { subtotal, tax, total: round2(subtotal + tax) };
}

/** Reads "Net 30", "within 14 days" etc. Falls back to 14 days. */
export function dueDaysFromTerms(terms: string): number {
  const m = /(\d{1,3})/.exec(terms || "");
  return m && m[1] ? Number(m[1]) : 14;
}

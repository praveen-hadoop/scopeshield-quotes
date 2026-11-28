import { describe, expect, it } from "vitest";
import { computeTotals, dueDaysFromTerms, formatMoney } from "./money";

describe("money", () => {
  it("applies tax percent on subtotal including approved change orders", () => {
    const t = computeTotals([{ quantity: 2, unit_price: 500 }], 10, [250]);
    expect(t).toEqual({ subtotal: 1250, tax: 125, total: 1375 });
  });
  it("defaults to USD for unknown currency", () => {
    expect(formatMoney(10, "XYZ")).toBe("$10.00");
  });
  it("formats in chosen currency", () => {
    expect(formatMoney(10, "EUR")).toBe("€10.00");
  });
  it("reads due days from payment terms, default 14", () => {
    expect(dueDaysFromTerms("Net 30")).toBe(30);
    expect(dueDaysFromTerms("On receipt")).toBe(14);
  });
});

import { describe, expect, it } from "vitest";
import { billedChanges, fillReply, formatDate, localDate, mailtoUrl, recoveredByCurrency, whatsappUrl, withLink } from "./shield";

describe("fillReply", () => {
  it("replaces every price placeholder", () => {
    expect(fillReply("It is {price}. Yes, {price}.", "$40", true)).toBe("It is $40. Yes, $40.");
  });
  it("adds the price when a charge reply forgot the placeholder", () => {
    expect(fillReply("Happy to help.", "$40", true)).toBe("Happy to help.\n\nPrice: $40");
  });
  it("leaves goodwill replies alone", () => {
    expect(fillReply("On the house.", "$40", false)).toBe("On the house.");
  });
});

describe("sharing", () => {
  it("encodes WhatsApp and email text", () => {
    const text = withLink("Hi & thanks", "https://x.test/share/abc");
    expect(whatsappUrl(text)).toContain("Hi%20%26%20thanks");
    expect(mailtoUrl("a@b.test", "Quote", text)).toMatch(/^mailto:a@b\.test\?subject=Quote&body=/);
  });
});

describe("recoveredByCurrency", () => {
  it("groups by currency and ignores pending changes on invoiced quotes", () => {
    expect(
      recoveredByCurrency([
        { currency: "USD", status: "approved", change_orders: [{ amount: 100, status: "approved" }, { amount: 50, status: "pending" }] },
        { currency: "USD", status: "invoiced", change_orders: [{ amount: 70, status: "pending" }] },
        { currency: "QAR", status: "sent", change_orders: [{ amount: 20, status: "pending" }] },
      ]),
    ).toEqual([
      { currency: "USD", approved: 100, pending: 50 },
      { currency: "QAR", approved: 0, pending: 20 },
    ]);
  });
});

describe("billedChanges", () => {
  it("keeps only changes approved before the invoice", () => {
    const changes = [
      { id: "a", status: "approved" },
      { id: "b", status: "approved" },
      { id: "c", status: "pending" },
    ];
    const approvals = [
      { change_order_id: "a", approved_at: "2026-01-01T00:00:00Z" },
      { change_order_id: "b", approved_at: "2026-01-03T00:00:00Z" },
    ];
    expect(billedChanges(changes, approvals, "2026-01-02T00:00:00Z").map((c) => c.id)).toEqual(["a"]);
  });
});

describe("invoice dates", () => {
  it("uses the local calendar day, even just after midnight", () => {
    expect(localDate(0, new Date(2026, 10, 29, 0, 30))).toBe("2026-11-29");
    expect(localDate(14, new Date(2026, 11, 25, 23, 30))).toBe("2027-01-08");
  });
  it("shows a stored day as the same day", () => {
    expect(formatDate("2026-12-12")).toContain("12");
    expect(formatDate("2026-12-12")).toContain("Dec");
  });
});

/** Pure helpers for the Scope-Creep Shield, sharing and invoicing. */

export type Verdict = "in_scope" | "out_of_scope" | "needs_clarity";

export const VERDICT_LABEL: Record<Verdict, string> = {
  in_scope: "In scope",
  out_of_scope: "Out of scope",
  needs_clarity: "Needs clarity",
};

/** Puts the current price into the AI's reply. A charge reply always ends up showing a price. */
export function fillReply(template: string, price: string, mustShowPrice: boolean): string {
  if (template.includes("{price}")) return template.split("{price}").join(price);
  return mustShowPrice ? `${template}\n\nPrice: ${price}` : template;
}

export function withLink(message: string, link: string, label = "Approve it here"): string {
  return `${message.trim()}\n\n${label}: ${link}`;
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function mailtoUrl(email: string, subject: string, body: string): string {
  const to = encodeURIComponent(email.trim()).replace(/%40/g, "@");
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

type RecoveredQuote = {
  currency: string;
  status: string;
  change_orders: { amount: number; status: string }[];
};

/** Approved and still-waiting change-order amounts (before tax), grouped by currency. */
export function recoveredByCurrency(quotes: RecoveredQuote[]) {
  const map = new Map<string, { currency: string; approved: number; pending: number }>();
  for (const q of quotes) {
    for (const c of q.change_orders) {
      const row = map.get(q.currency) ?? { currency: q.currency, approved: 0, pending: 0 };
      if (c.status === "approved") row.approved += Number(c.amount) || 0;
      // A change still pending on an invoiced quote can no longer be approved.
      else if (q.status !== "invoiced") row.pending += Number(c.amount) || 0;
      map.set(q.currency, row);
    }
  }
  return [...map.values()].sort((a, b) => b.approved - a.approved || b.pending - a.pending);
}

/** Change orders that belong on an invoice: approved no later than the moment it was created. */
export function billedChanges<T extends { id: string; status: string }>(
  changes: T[],
  approvals: { change_order_id: string | null; approved_at: string }[],
  invoiceCreatedAt: string,
): T[] {
  const cutoff = Date.parse(invoiceCreatedAt);
  return changes.filter((c) => {
    if (c.status !== "approved") return false;
    const a = approvals.find((x) => x.change_order_id === c.id);
    return !a || Date.parse(a.approved_at) <= cutoff;
  });
}

export function formatDate(value: string): string {
  // A plain YYYY-MM-DD is a calendar day. Without a time it would be read as UTC
  // and show as the day before west of Greenwich.
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });
}

/** A calendar day, optionally some days ahead, as YYYY-MM-DD in the user's own time zone. */
export function localDate(daysAhead = 0, from = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + daysAhead);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

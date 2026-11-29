import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Ban, Check, Loader2 } from "lucide-react";
import { PageLoading } from "@/components/PageLoading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { computeTotals, formatMoney, lineTotal } from "@/lib/money";
import { formatDate } from "@/lib/shield";

export const Route = createFileRoute("/share/$token")({
  ssr: false,
  pendingComponent: () => <PageLoading className="theme-light" />,
  head: () => ({
    meta: [
      { title: "Your quote — ScopeShield" },
      { name: "description", content: "Review and approve your quote." },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
      { name: "theme-color", content: "#F5F5F7" },
    ],
  }),
  component: SharedQuotePage,
});

type Shared = {
  quote: { title: string; scope_summary: string; revision_policy: string; currency: string; tax_percent: number; status: string; created_at: string };
  business_name: string | null;
  client: { name: string } | null;
  items: { id: string; description: string; quantity: number; unit_price: number }[];
  scope: { id: string; type: "included" | "excluded"; text: string }[];
  change_orders: { id: string; description: string; amount: number; status: "pending" | "approved" }[];
  approvals: { id: string; change_order_id: string | null; client_name: string; approved_at: string }[];
};

function SharedQuotePage() {
  const { token } = Route.useParams();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["shared", token],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_shared_quote", { _token: token });
      if (error) throw error;
      return data as unknown as Shared | null;
    },
  });

  return (
    <div className="theme-light min-h-screen">
      <main className="mx-auto max-w-xl px-4 py-6 sm:py-10">
        {isLoading ? <div className="card-surface h-96 animate-pulse" />
          : error ? (
            <div className="card-surface p-6"><h1 className="text-2xl font-bold">We couldn't load this quote</h1><p className="mt-2 text-muted-foreground">Check your connection and try again.</p><Button className="mt-5" onClick={() => refetch()}>Try again</Button></div>
          ) : !data ? (
            <div className="card-surface p-6"><h1 className="text-2xl font-bold">This link isn't valid</h1><p className="mt-2 text-muted-foreground">Ask the sender for a new link.</p></div>
          ) : <SharedQuote token={token} d={data} reload={async () => { await refetch(); }} />}
      </main>
    </div>
  );
}

function SharedQuote({ token, d, reload }: { token: string; d: Shared; reload: () => Promise<void> }) {
  const { quote: q } = d;
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const money = (n: number) => formatMoney(n, q.currency);
  const approvedChanges = d.change_orders.filter((c) => c.status === "approved");
  const pending = q.status === "invoiced" ? [] : d.change_orders.filter((c) => c.status === "pending");
  const totals = computeTotals(d.items, q.tax_percent, approvedChanges.map((c) => c.amount));
  const quoteApproval = d.approvals.find((a) => !a.change_order_id);
  const needsQuoteApproval = !quoteApproval && (q.status === "draft" || q.status === "sent");

  // Shown next to the first approve button on the page, so nobody has to scroll back up.
  const nameField = (
    <section className="card-surface space-y-2 p-5">
      <Label htmlFor="approver">Your full name</Label>
      <Input id="approver" autoComplete="name" maxLength={200} value={name} onChange={(e) => setName(e.target.value)} placeholder="Type your name to approve" />
    </section>
  );

  async function approve(changeId?: string) {
    if (!name.trim()) {
      toast.error("Type your name to approve");
      document.getElementById("approver")?.focus();
      return;
    }
    setBusy(changeId ?? "quote");
    const { error } = await supabase.rpc("approve_shared", { _token: token, _client_name: name.trim(), ...(changeId ? { _change_order_id: changeId } : {}) });
    if (error) toast.error("Couldn't record your approval. Please try again.");
    else toast.success("Approved. Thank you!");
    await reload();
    setBusy(null);
  }

  return (
    <div className="space-y-4">
      <header className="px-1">
        <p className="text-sm font-semibold">{d.business_name || "Your web designer"}</p>
        <h1 className="mt-3 text-3xl font-bold">{q.title}</h1>
        <p className="mt-1 text-muted-foreground">Prepared for {d.client?.name ?? "you"} · {formatDate(q.created_at)}</p>
      </header>

      {pending.length > 0 && nameField}

      {pending.map((c) => (
        <section key={c.id} className="card-surface overflow-hidden">
          <div className="bg-primary px-5 py-2 text-xs font-bold uppercase tracking-wide text-primary-foreground">Extra work waiting for your approval</div>
          <div className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="font-semibold">{c.description}</p>
              <p className="shrink-0 text-xl font-bold">+{money(c.amount)}</p>
            </div>
            <p className="text-sm text-muted-foreground">
              New total if approved: {money(computeTotals(d.items, q.tax_percent, [...approvedChanges.map((x) => x.amount), c.amount]).total)}
              {Number(q.tax_percent) > 0 ? " including tax" : ""}
            </p>
            <Button size="lg" className="w-full" disabled={busy !== null} onClick={() => approve(c.id)}>
              {busy === c.id ? <Loader2 className="animate-spin" /> : <Check />}Approve this change
            </Button>
          </div>
        </section>
      ))}

      <section className="card-surface space-y-5 p-5">
        {q.scope_summary && <p>{q.scope_summary}</p>}
        <ul className="divide-y border-y">
          {d.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
              <span>{i.description}{Number(i.quantity) !== 1 ? ` × ${i.quantity}` : ""}</span>
              <span className="shrink-0 font-medium">{money(lineTotal(i.quantity, i.unit_price))}</span>
            </li>
          ))}
          {approvedChanges.map((c) => {
            const a = d.approvals.find((x) => x.change_order_id === c.id);
            return (
              <li key={c.id} className="flex justify-between gap-4 py-3 text-sm">
                <span>{c.description}<span className="mt-0.5 block text-xs text-success">Approved change{a ? ` · ${a.client_name}, ${formatDate(a.approved_at)}` : ""}</span></span>
                <span className="shrink-0 font-medium">{money(c.amount)}</span>
              </li>
            );
          })}
        </ul>
        <dl className="space-y-1 text-sm">
          {Number(q.tax_percent) > 0 && (
            <>
              <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{money(totals.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Tax ({q.tax_percent}%)</dt><dd>{money(totals.tax)}</dd></div>
            </>
          )}
          <div className="flex justify-between text-xl font-bold"><dt>Total</dt><dd>{money(totals.total)}</dd></div>
        </dl>
      </section>

      <section className="card-surface grid gap-5 p-5 sm:grid-cols-2">
        {(["included", "excluded"] as const).map((type) => (
          <div key={type}>
            <h2 className="mb-2 font-bold">{type === "included" ? "Included" : "Not included"}</h2>
            <ul className="space-y-2 text-sm">
              {d.scope.filter((s) => s.type === type).map((s) => (
                <li key={s.id} className="flex gap-2">
                  {type === "included" ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> : <Ban className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
                  <span>{s.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {q.revision_policy && <p className="text-sm text-muted-foreground sm:col-span-2">{q.revision_policy}</p>}
      </section>

      {pending.length === 0 && needsQuoteApproval && nameField}

      {needsQuoteApproval ? (
        <Button size="lg" className="w-full" disabled={busy !== null} onClick={() => approve()}>
          {busy === "quote" ? <Loader2 className="animate-spin" /> : <Check />}Approve quote
        </Button>
      ) : quoteApproval ? (
        <p className="flex items-center gap-2 rounded-2xl bg-success-soft p-4 text-sm font-semibold text-success">
          <Check className="h-5 w-5 shrink-0" />Quote approved by {quoteApproval.client_name} on {formatDate(quoteApproval.approved_at)}
        </p>
      ) : null}

      <p className="pb-4 pt-2 text-center text-xs text-muted-foreground">Sent with ScopeShield</p>
    </div>
  );
}

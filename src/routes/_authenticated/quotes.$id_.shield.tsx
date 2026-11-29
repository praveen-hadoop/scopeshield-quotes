import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Check, HelpCircle, Loader2, Receipt, ShieldCheck } from "lucide-react";
import { AppShell, backCls } from "@/components/AppShell";
import { ShareActions } from "@/components/ShareActions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { checkScope, type ScopeVerdict } from "@/lib/ai.functions";
import { getQuoteFull, type QuoteFull } from "@/lib/data";
import { formatMoney, lineTotal } from "@/lib/money";
import { fillReply, VERDICT_LABEL, withLink } from "@/lib/shield";

export const Route = createFileRoute("/_authenticated/quotes/$id_/shield")({
  head: () => ({ meta: [{ title: "Scope-Creep Shield — ScopeShield" }, { name: "description", content: "Check a client request against the agreed scope." }] }),
  component: ShieldPage,
});

const EXAMPLES = [
  "Can you also add online ordering with card payments?",
  "Could you change the colour of the contact button?",
  "Can we make the site do a bit more for events?",
];

function ShieldPage() {
  const { id } = Route.useParams();
  const { data: q, error } = useQuery({ queryKey: ["quote", id], queryFn: () => getQuoteFull(id) });
  return (
    <AppShell back={<Link to="/quotes/$id" params={{ id }} className={backCls}>← Back to quote</Link>}>
      {error ? <p className="card-surface p-5">We couldn't load this quote. Go back and try again.</p>
        : !q ? <div className="card-surface h-64 animate-pulse" />
        : q.status === "invoiced" ? (
          <div className="card-surface p-6">
            <h1 className="text-2xl font-bold">This quote is already invoiced</h1>
            <p className="mt-2 text-muted-foreground">Create a new quote for any further work, so the issued invoice stays unchanged.</p>
            <Button asChild className="mt-5"><Link to="/quotes/new">New quote</Link></Button>
          </div>
        ) : <Shield q={q} />}
    </AppShell>
  );
}

function Shield({ q }: { q: QuoteFull }) {
  const check = useServerFn(checkScope);
  const [request, setRequest] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const [result, setResult] = useState<{ n: number; request: string; verdict: ScopeVerdict } | null>(null);

  async function run() {
    setBusy(true);
    setFailed("");
    setResult(null);
    try {
      const verdict = await check({ data: { quoteId: q.id, requestText: request } });
      setResult((r) => ({ n: (r?.n ?? 0) + 1, request, verdict }));
    } catch (e) {
      setFailed(e instanceof Error ? e.message : "Couldn't check the request");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="flex items-center gap-2 text-sm font-semibold text-primary"><ShieldCheck className="h-4 w-4" />Scope-Creep Shield</p>
        <h1 className="mt-1 text-3xl font-bold">What did your client ask for?</h1>
        <p className="mt-1 text-muted-foreground">Checked against “{q.title}” for {q.clients?.name ?? "your client"}.</p>
      </div>

      <section className="card-surface space-y-3 p-4 sm:p-5">
        <Label htmlFor="req" className="sr-only">Client request</Label>
        <Textarea id="req" rows={4} className="min-h-28 text-base" value={request} onChange={(e) => { setRequest(e.target.value); setResult(null); }} placeholder="Paste their message from WhatsApp or email" />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Try an example:</span>
          {EXAMPLES.map((x) => (
            <button key={x} type="button" onClick={() => { setRequest(x); setResult(null); }} className="min-h-9 rounded-2xl border px-3 py-2 text-left text-xs text-muted-foreground hover:text-foreground">{x}</button>
          ))}
        </div>
        <Button size="lg" className="w-full" onClick={run} disabled={busy || request.trim().length < 3}>
          {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
          {busy ? "Checking the scope…" : "Check scope"}
        </Button>
        {failed && <p role="alert" className="rounded-xl bg-destructive/15 p-3 text-sm text-destructive">{failed}</p>}
      </section>

      {result && <Result key={result.n} q={q} request={result.request} v={result.verdict} />}
    </div>
  );
}

const TONE = {
  in_scope: { box: "bg-success-soft text-success", Icon: Check, headline: "This is already covered." },
  out_of_scope: { box: "bg-primary text-primary-foreground", Icon: Receipt, headline: "This is extra work you can charge for." },
  needs_clarity: { box: "bg-warning-soft text-warning", Icon: HelpCircle, headline: "Ask one question before deciding." },
} as const;

function Result({ q, request, v }: { q: QuoteFull; request: string; v: ScopeVerdict }) {
  const qc = useQueryClient();
  const tone = TONE[v.verdict] ?? TONE.needs_clarity;
  const extra = v.verdict === "out_of_scope";
  const [description, setDescription] = useState(v.change_order.description);
  const [quantity, setQuantity] = useState(v.change_order.quantity || 1);
  const [price, setPrice] = useState(v.change_order.unit_price);
  const [tab, setTab] = useState<"charge" | "goodwill">("charge");
  const [edited, setEdited] = useState<{ charge?: string; goodwill?: string }>({});
  const [added, setAdded] = useState(false);
  const [saving, setSaving] = useState(false);

  const amount = lineTotal(quantity, price);
  const priceText = formatMoney(amount, q.currency) + (Number(q.tax_percent) > 0 ? ` plus ${q.tax_percent}% tax` : "");
  const charge = edited.charge ?? fillReply(v.reply, priceText, extra);
  const goodwill = edited.goodwill ?? v.goodwill_reply;
  const showCharge = !extra || tab === "charge";
  const message = showCharge ? charge : goodwill;
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/share/${q.share_token}`;
  const subject = `${q.title}: your request`;

  async function addToQuote() {
    if (!description.trim() || amount <= 0) { toast.error("Add a description and a price above zero"); return; }
    setSaving(true);
    const label = quantity === 1 ? description.trim() : `${description.trim()} × ${quantity}`;
    const { error } = await supabase.from("change_orders").insert({ quote_id: q.id, request_text: request, description: label, amount, status: "pending" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setAdded(true);
    toast.success("Added to the quote. Now send the approval link.");
    await qc.invalidateQueries();
  }

  return (
    <div className="space-y-4" aria-live="polite">
      <section className={`rounded-3xl p-5 ${tone.box}`}>
        <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide"><tone.Icon className="h-5 w-5" />{VERDICT_LABEL[v.verdict]}</div>
        <h2 className="mt-2 text-2xl font-bold">{tone.headline}</h2>
        <p className="mt-2 text-sm opacity-90">{v.reason}</p>
      </section>

      {extra && (
        <section className="card-surface space-y-3 p-4 sm:p-5">
          <h3 className="text-lg font-bold">Change order</h3>
          <div className="space-y-2"><Label htmlFor="cod">Description</Label><Input id="cod" value={description} disabled={added} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="grid grid-cols-[6rem_1fr] gap-3">
            <div className="space-y-2"><Label htmlFor="coq">Quantity</Label><Input id="coq" type="number" inputMode="decimal" min={0} disabled={added} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></div>
            <div className="space-y-2"><Label htmlFor="cop">Unit price ({q.currency})</Label><Input id="cop" type="number" inputMode="decimal" min={0} disabled={added} value={price} onChange={(e) => setPrice(Number(e.target.value))} /></div>
          </div>
          <div className="flex items-center justify-between border-t pt-3"><span className="text-muted-foreground">Extra amount</span><span className="text-2xl font-bold">{formatMoney(amount, q.currency)}</span></div>
        </section>
      )}

      <section className="card-surface space-y-3 p-4 sm:p-5">
        {extra ? (
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1" role="tablist" aria-label="Reply style">
            {(["charge", "goodwill"] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-11 rounded-xl text-sm font-semibold ${tab === t ? "bg-card text-foreground shadow" : "text-muted-foreground"}`}>
                {t === "charge" ? "Charge for it" : "Goodwill"}
              </button>
            ))}
          </div>
        ) : <h3 className="text-lg font-bold">{v.verdict === "needs_clarity" ? "Question to send" : "Reply to send"}</h3>}
        <Textarea
          aria-label="Reply"
          rows={6}
          className="min-h-36 text-base"
          value={message}
          onChange={(e) => setEdited((x) => ({ ...x, [showCharge ? "charge" : "goodwill"]: e.target.value }))}
        />
        {extra && tab === "charge" && !added ? (
          <Button size="lg" className="w-full" onClick={addToQuote} disabled={saving}>
            {saving ? <Loader2 className="animate-spin" /> : <Receipt />}Add to quote and get approval link
          </Button>
        ) : (
          <ShareActions message={extra && tab === "charge" ? withLink(message, link) : message} subject={subject} email={q.clients?.email ?? ""} />
        )}
        {extra && tab === "charge" && added && <p className="text-sm text-muted-foreground">The approval link is added when you send or copy this message.</p>}
        {extra && tab === "goodwill" && <p className="text-sm text-muted-foreground">{added ? "You already added this change to the quote." : "Nothing is added to the quote."}</p>}
        {v.verdict === "needs_clarity" && <p className="text-sm text-muted-foreground">When they answer, paste the reply above and check again.</p>}
      </section>

      {added && (
        <Button asChild variant="outline" className="w-full"><Link to="/quotes/$id" params={{ id: q.id }}>View on the quote</Link></Button>
      )}
    </div>
  );
}

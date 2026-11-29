import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Ban, Check, ExternalLink, FileText, Link2, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { AppShell, StatusPill, backCls } from "@/components/AppShell";
import { ShareActions, copyText } from "@/components/ShareActions";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getQuoteFull, getProfile, quoteTotals, type QuoteFull } from "@/lib/data";
import { dueDaysFromTerms, formatMoney, lineTotal } from "@/lib/money";
import { formatDate, withLink, localDate } from "@/lib/shield";

export const Route = createFileRoute("/_authenticated/quotes/$id")({
  head: () => ({ meta: [{ title: "Quote — ScopeShield" }, { name: "description", content: "Quote details." }, { property: "og:title", content: "Quote — ScopeShield" }, { property: "og:description", content: "Quote details." }] }),
  component: QuoteDetail,
});

function QuoteDetail() {
  const { id } = Route.useParams();
  // Refreshes while open, so a client's approval shows up without reloading.
  const { data: q, error } = useQuery({ queryKey: ["quote", id], queryFn: () => getQuoteFull(id), refetchInterval: 8000 });
  return (
    <AppShell back={<Link to="/dashboard" className={backCls}>← Dashboard</Link>}>
      {q ? <Detail q={q} />
        : error ? <p className="card-surface p-5">We couldn't load this quote.</p>
        : <div className="card-surface h-64 animate-pulse" />}
    </AppShell>
  );
}

function Detail({ q }: { q: QuoteFull }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const t = quoteTotals(q);
  const money = (n: number) => formatMoney(n, q.currency);
  const invoice = q.invoices[0];
  const invoiced = q.status === "invoiced";
  const locked = invoiced || q.status === "approved";
  const pending = q.change_orders.filter((c) => c.status === "pending");
  const quoteApproval = q.approvals.find((a) => !a.change_order_id);
  const link = `${window.location.origin}/share/${q.share_token}`;
  const intro = quoteApproval || invoiced
    ? `Here is the latest on your project, “${q.title}”.`
    : `Here is your quote for “${q.title}”. Total: ${money(t.total)}.`;

  async function markSent() {
    if (q.status !== "draft") return;
    await supabase.from("quotes").update({ status: "sent" }).eq("id", q.id).eq("status", "draft");
    await qc.invalidateQueries();
  }

  async function removeChange(changeId: string) {
    const { error } = await supabase.from("change_orders").delete().eq("id", changeId).eq("status", "pending");
    if (error) toast.error(error.message); else toast.success("Change removed");
    await qc.invalidateQueries();
  }

  async function toInvoice() {
    setBusy(true);
    try {
      const fresh = await getQuoteFull(q.id);
      if (fresh.invoices[0]) { navigate({ to: "/invoices/$id", params: { id: fresh.invoices[0].id } }); return; }
      const p = await getProfile();
      const { count } = await supabase.from("invoices").select("id", { count: "exact", head: true });
      const due = localDate(dueDaysFromTerms(p.payment_terms));
      const { data, error } = await supabase.from("invoices").insert({ quote_id: q.id, invoice_number: `INV-${new Date().getFullYear()}-${String((count ?? 0) + 1).padStart(4, "0")}`, issue_date: localDate(), due_date: due, total: quoteTotals(fresh).total }).select("id").single();
      if (error) throw error;
      const updated = await supabase.from("quotes").update({ status: "invoiced" }).eq("id", q.id);
      if (updated.error) throw updated.error;
      await qc.invalidateQueries();
      navigate({ to: "/invoices/$id", params: { id: data.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't create invoice");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <StatusPill status={q.status} />
        <h1 className="mt-2 text-3xl font-bold">{q.title}</h1>
        <p className="text-muted-foreground">{q.clients?.name}</p>
        <p className="mt-3 text-4xl font-extrabold tracking-tighter">{money(t.total)}</p>
        {quoteApproval && <p className="mt-2 flex items-center gap-2 text-sm text-success"><Check className="h-4 w-4" />Approved by {quoteApproval.client_name} on {formatDate(quoteApproval.approved_at)}</p>}
      </div>

      {!invoiced && (
        <Button asChild size="lg" className="w-full"><Link to="/quotes/$id/shield" params={{ id: q.id }}><ShieldCheck />Client asked for something extra</Link></Button>
      )}

      {q.change_orders.length > 0 && (
        <section className="card-surface p-4 sm:p-5">
          <h2 className="mb-2 text-lg font-bold">Changes</h2>
          <ul className="divide-y">
            {q.change_orders.map((c) => {
              const a = q.approvals.find((x) => x.change_order_id === c.id);
              return (
                <li key={c.id} className="flex items-start gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{c.description}</div>
                    {c.request_text && <div className="line-clamp-2 text-sm text-muted-foreground">“{c.request_text}”</div>}
                    {a && <div className="text-xs text-success">Approved by {a.client_name} on {formatDate(a.approved_at)}</div>}
                  </div>
                  <div className="shrink-0 space-y-1 text-right"><div className="font-semibold">+{money(c.amount)}</div><StatusPill status={c.status} /></div>
                  {c.status === "pending" && !invoiced && (
                    <Button variant="ghost" size="icon" aria-label={`Remove ${c.description}`} onClick={() => removeChange(c.id)}><Trash2 /></Button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="card-surface space-y-3 p-4 sm:p-5">
        <h2 className="text-lg font-bold">Send to your client</h2>
        <p className="text-sm text-muted-foreground">
          {pending.length > 0 && !invoiced ? "They can approve the extra work from their phone, without an account."
            : quoteApproval || invoiced ? "Send your client the latest version of this quote."
            : "They can read and approve it from their phone, without an account."}
        </p>
        <ShareActions message={withLink(intro, link, "View it here")} subject={q.title} email={q.clients?.email ?? ""} onShare={markSent} />
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={async () => { if (await copyText(link, "Link copied")) await markSent(); }}><Link2 />Copy link</Button>
          <Button asChild variant="outline"><a href={`/share/${q.share_token}`} target="_blank" rel="noreferrer"><ExternalLink />Client view</a></Button>
        </div>
      </section>

      <section className="card-surface space-y-4 p-4 sm:p-5">
        <p>{q.scope_summary}</p>
        <ul className="divide-y border-y">
          {q.quote_items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-3 text-sm"><span>{i.description} × {i.quantity}</span><span className="shrink-0">{money(lineTotal(i.quantity, i.unit_price))}</span></li>
          ))}
        </ul>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["included", "excluded"] as const).map((type) => (
            <div key={type}>
              <h2 className="mb-2 font-bold">{type === "included" ? "Included" : "Not included"}</h2>
              <ul className="space-y-2 text-sm">
                {q.scope_items.filter((s) => s.type === type).map((s) => (
                  <li key={s.id} className="flex gap-2">
                    {type === "included" ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> : <Ban className="mt-0.5 h-4 w-4 shrink-0 text-warning" />}
                    <span>{s.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {q.revision_policy && <p className="text-sm text-muted-foreground">{q.revision_policy}</p>}
        <dl className="space-y-1 border-t pt-3 text-sm">
          {Number(q.tax_percent) > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Tax ({q.tax_percent}%)</dt><dd>{money(t.tax)}</dd></div>}
          <div className="flex justify-between text-lg font-bold"><dt>Total with approved changes</dt><dd>{money(t.total)}</dd></div>
        </dl>
      </section>

      {invoice ? (
        <Button asChild size="lg" className="w-full" variant="secondary"><Link to="/invoices/$id" params={{ id: invoice.id }}><FileText />View invoice {invoice.invoice_number}</Link></Button>
      ) : (
        <div className="space-y-2">
          <Button size="lg" className="w-full" variant="secondary" onClick={toInvoice} disabled={q.status !== "approved" || busy}><FileText />{busy ? "Creating…" : "Convert to invoice"}</Button>
          {q.status !== "approved" && <p className="text-center text-sm text-muted-foreground">Available once your client approves the quote.</p>}
          {q.status === "approved" && pending.length > 0 && <p className="text-center text-sm text-warning">{pending.length} change{pending.length > 1 ? "s" : ""} still waiting for approval won't be on the invoice.</p>}
        </div>
      )}

      {locked ? (
        <p className="text-center text-sm text-muted-foreground">The quote is locked because it was approved. Add further work as a change.</p>
      ) : (
        <Button asChild variant="outline" className="w-full"><Link to="/quotes/$id/edit" params={{ id: q.id }}><Pencil />Edit quote</Link></Button>
      )}
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { AppShell, backCls } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getProfile, getQuoteFull } from "@/lib/data";
import { computeTotals, formatMoney, lineTotal } from "@/lib/money";
import { billedChanges, formatDate } from "@/lib/shield";

export const Route = createFileRoute("/_authenticated/invoices/$id")({
  head: () => ({ meta: [{ title: "Invoice — ScopeShield" }, { name: "description", content: "Printable invoice." }, { property: "og:title", content: "Invoice — ScopeShield" }, { property: "og:description", content: "Printable invoice." }] }),
  component: InvoiceView,
});

function InvoiceView() {
  const { id } = Route.useParams();
  const { data, error } = useQuery({ queryKey: ["invoice", id], queryFn: async () => {
    const { data: inv, error } = await supabase.from("invoices").select("*").eq("id", id).single();
    if (error) throw error;
    const [q, profile] = await Promise.all([getQuoteFull(inv.quote_id), getProfile()]);
    return { inv, q, profile };
  } });
  if (!data) return <AppShell>{error ? <p className="card-surface p-5">We couldn't load this invoice.</p> : <div className="card-surface h-64 animate-pulse" />}</AppShell>;
  const { inv, q, profile } = data;
  const changes = billedChanges(q.change_orders, q.approvals, inv.created_at);
  const t = computeTotals(q.quote_items, q.tax_percent, changes.map((c) => c.amount));
  const money = (n: number) => formatMoney(n, q.currency);
  return (
    <AppShell back={<Link to="/quotes/$id" params={{ id: q.id }} className={backCls}>← Back to quote</Link>}>
      <Button size="lg" className="no-print mb-4 w-full" onClick={() => window.print()}><Printer />Print or save as PDF</Button>
      <div className="theme-light rounded-[22px]">
      <section className="card-surface print-plain space-y-6 p-5 sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Invoice</h1>
            <p className="text-muted-foreground">{inv.invoice_number}</p>
          </div>
          <p className="text-right font-semibold">{profile.business_name || "Your business"}</p>
        </header>
        <dl className="grid grid-cols-3 gap-3 text-sm">
          <div><dt className="text-muted-foreground">Billed to</dt><dd className="font-medium">{q.clients?.name}</dd></div>
          <div><dt className="text-muted-foreground">Issued</dt><dd className="font-medium">{formatDate(inv.issue_date)}</dd></div>
          <div><dt className="text-muted-foreground">Due</dt><dd className="font-medium">{formatDate(inv.due_date)}</dd></div>
        </dl>
        <ul className="divide-y border-y">
          {q.quote_items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-3 text-sm"><span>{i.description} × {i.quantity}</span><span className="shrink-0">{money(lineTotal(i.quantity, i.unit_price))}</span></li>
          ))}
          {changes.map((c) => (
            <li key={c.id} className="flex justify-between gap-4 py-3 text-sm"><span><span className="mr-2 rounded bg-primary px-1.5 py-0.5 text-xs font-bold text-primary-foreground">Approved change</span>{c.description}</span><span className="shrink-0">{money(c.amount)}</span></li>
          ))}
        </ul>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{money(t.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Tax ({q.tax_percent}%)</dt><dd>{money(t.tax)}</dd></div>
          <div className="flex justify-between text-2xl font-bold"><dt>Total due</dt><dd>{money(t.total)}</dd></div>
        </dl>
        {profile.payment_terms && <p className="text-sm text-muted-foreground">{profile.payment_terms}</p>}
      </section>
      </div>
    </AppShell>
  );
}

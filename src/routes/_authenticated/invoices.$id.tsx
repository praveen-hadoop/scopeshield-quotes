import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getQuoteFull, quoteTotals } from "@/lib/data";
import { formatMoney, lineTotal } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/invoices/$id")({
  head: () => ({ meta: [{ title: "Invoice — QuoteForge" }, { name: "description", content: "Printable invoice." }, { property: "og:title", content: "Invoice — QuoteForge" }, { property: "og:description", content: "Printable invoice." }] }),
  component: InvoiceView,
});

function InvoiceView() {
  const { id } = Route.useParams();
  const { data } = useQuery({ queryKey: ["invoice", id], queryFn: async () => {
    const { data: inv, error } = await supabase.from("invoices").select("*").eq("id", id).single();
    if (error) throw error;
    return { inv, q: await getQuoteFull(inv.quote_id) };
  } });
  if (!data) return <AppShell><div className="card-surface h-64 animate-pulse" /></AppShell>;
  const { inv, q } = data;
  const t = quoteTotals(q);
  return (
    <AppShell>
      <Button className="no-print mb-4 w-full" onClick={() => window.print()}>Print</Button>
      <section className="card-surface print-plain space-y-3 p-6">
        <h1 className="text-2xl font-bold">Invoice {inv.invoice_number}</h1>
        <p className="text-sm text-muted-foreground">Issued {inv.issue_date} · Due {inv.due_date} · {q.clients?.name}</p>
        {q.quote_items.map((i) => <div key={i.id} className="flex justify-between text-sm"><span>{i.description} × {i.quantity}</span><span>{formatMoney(lineTotal(i.quantity, i.unit_price), q.currency)}</span></div>)}
        {q.change_orders.filter((c) => c.status === "approved").map((c) => <div key={c.id} className="flex justify-between text-sm"><span>Change: {c.description}</span><span>{formatMoney(c.amount, q.currency)}</span></div>)}
        <div className="flex justify-between border-t pt-2 text-sm"><span>Tax ({q.tax_percent}%)</span><span>{formatMoney(t.tax, q.currency)}</span></div>
        <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{formatMoney(t.total, q.currency)}</span></div>
      </section>
    </AppShell>
  );
}

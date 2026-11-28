import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, StatusPill, backCls } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getQuoteFull, getProfile, quoteTotals } from "@/lib/data";
import { dueDaysFromTerms, formatMoney, lineTotal } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/quotes/$id")({
  head: () => ({ meta: [{ title: "Quote — QuoteForge" }, { name: "description", content: "Quote details." }, { property: "og:title", content: "Quote — QuoteForge" }, { property: "og:description", content: "Quote details." }] }),
  component: QuoteDetail,
});

function QuoteDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: q } = useQuery({ queryKey: ["quote", id], queryFn: () => getQuoteFull(id) });
  if (!q) return <AppShell><div className="card-surface h-64 animate-pulse" /></AppShell>;
  const t = quoteTotals(q);

  async function toInvoice() {
    if (!q) return;
    try {
      const p = await getProfile();
      const { count } = await supabase.from("invoices").select("id", { count: "exact", head: true });
      const due = new Date(Date.now() + dueDaysFromTerms(p.payment_terms) * 864e5).toISOString().slice(0, 10);
      const { data, error } = await supabase.from("invoices").insert({ quote_id: q.id, invoice_number: `INV-${new Date().getFullYear()}-${String((count ?? 0) + 1).padStart(4, "0")}`, due_date: due, total: t.total }).select("id").single();
      if (error) throw error;
      await supabase.from("quotes").update({ status: "invoiced" }).eq("id", q.id);
      await qc.invalidateQueries();
      navigate({ to: "/invoices/$id", params: { id: data.id } });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't create invoice"); }
  }

  return (
    <AppShell back={<Link to="/dashboard" className={backCls}>← Dashboard</Link>}>
      <div className="mb-6"><StatusPill status={q.status} /><h1 className="mt-2 text-3xl font-bold">{q.title}</h1><p className="text-muted-foreground">{q.clients?.name}</p></div>
      <div className="mb-6 grid grid-cols-2 gap-3">
        <Button asChild variant="outline"><Link to="/quotes/$id/edit" params={{ id }}>Edit</Link></Button>
        <Button onClick={toInvoice} disabled={q.status !== "approved"}>Convert to invoice</Button>
      </div>
      <section className="card-surface space-y-4 p-5">
        <p>{q.scope_summary}</p>
        {q.quote_items.map((i) => <div key={i.id} className="flex justify-between text-sm"><span>{i.description} × {i.quantity}</span><span>{formatMoney(lineTotal(i.quantity, i.unit_price), q.currency)}</span></div>)}
        <div><h2 className="font-bold">Included</h2><ul className="list-disc pl-5 text-sm">{q.scope_items.filter((s) => s.type === "included").map((s) => <li key={s.id}>{s.text}</li>)}</ul></div>
        <div><h2 className="font-bold">Not included</h2><ul className="list-disc pl-5 text-sm">{q.scope_items.filter((s) => s.type === "excluded").map((s) => <li key={s.id}>{s.text}</li>)}</ul></div>
        <p className="text-sm text-muted-foreground">{q.revision_policy}</p>
        <div className="flex justify-between border-t pt-3 text-lg font-bold"><span>Total</span><span>{formatMoney(t.total, q.currency)}</span></div>
      </section>
    </AppShell>
  );
}

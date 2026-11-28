import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus, FileText, ChevronRight } from "lucide-react";
import { AppShell, StatusPill } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatMoney } from "@/lib/money";
import { quoteTotals } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — QuoteForge" },
      { name: "description", content: "Your quotes and invoices." },
      { property: "og:title", content: "Dashboard — QuoteForge" },
      { property: "og:description", content: "Your quotes and invoices." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const [q, i] = await Promise.all([
        supabase.from("quotes").select("id, title, status, currency, tax_percent, created_at, clients(name), quote_items(quantity, unit_price), change_orders(amount, status)").order("created_at", { ascending: false }).limit(100),
        supabase.from("invoices").select("id, invoice_number, total, status, issue_date, quotes(title, currency, clients(name))").order("created_at", { ascending: false }).limit(100),
      ]);
      if (q.error) throw q.error;
      if (i.error) throw i.error;
      return { quotes: q.data, invoices: i.data };
    },
  });

  return (
    <AppShell>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Your work</p>
          <h1 className="text-3xl font-bold">Dashboard</h1>
        </div>
      </div>
      <Button asChild size="lg" className="mb-10 w-full"><Link to="/quotes/new"><Plus className="h-5 w-5" />New quote</Link></Button>

      {isLoading ? (
        <div className="space-y-3">{[0, 1, 2].map((k) => <div key={k} className="card-surface h-20 animate-pulse" />)}</div>
      ) : !data || (data.quotes.length === 0 && data.invoices.length === 0) ? (
        <div className="card-surface px-6 py-12 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary-soft text-primary"><FileText className="h-6 w-6" /></div>
          <h2 className="mt-5 text-xl font-bold">No quotes yet</h2>
          <p className="mx-auto mt-2 max-w-xs text-muted-foreground">Describe your next job in a sentence and QuoteForge will draft a clear, scoped quote.</p>
        </div>
      ) : (
        <>
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Quotes</h2>
            <div className="space-y-3">
              {data.quotes.map((q) => (
                <Link key={q.id} to="/quotes/$id" params={{ id: q.id }} className="card-surface flex items-center gap-3 p-4 transition hover:border-primary/40">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{q.title || "Untitled quote"}</div>
                    <div className="truncate text-sm text-muted-foreground">{q.clients?.name ?? "No client"}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{formatMoney(quoteTotals(q).total, q.currency)}</div>
                    <StatusPill status={q.status} />
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </section>
          {data.invoices.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Invoices</h2>
              <div className="space-y-3">
                {data.invoices.map((inv) => (
                  <Link key={inv.id} to="/invoices/$id" params={{ id: inv.id }} className="card-surface flex items-center gap-3 p-4 transition hover:border-primary/40">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{inv.invoice_number}</div>
                      <div className="truncate text-sm text-muted-foreground">{inv.quotes?.clients?.name ?? ""} · {inv.quotes?.title}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{formatMoney(inv.total, inv.quotes?.currency ?? "USD")}</div>
                      <StatusPill status={inv.status} />
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </AppShell>
  );
}

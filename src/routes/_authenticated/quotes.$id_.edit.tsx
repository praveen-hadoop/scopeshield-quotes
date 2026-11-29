import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell, backCls } from "@/components/AppShell";
import { QuoteEditor } from "@/components/QuoteEditor";
import { getQuoteFull } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/quotes/$id_/edit")({
  head: () => ({ meta: [{ title: "Edit quote — ScopeShield" }, { name: "description", content: "Edit your quote." }, { property: "og:title", content: "Edit quote — ScopeShield" }, { property: "og:description", content: "Edit your quote." }] }),
  component: EditQuote,
});

function EditQuote() {
  const { id } = Route.useParams();
  const { data: q } = useQuery({ queryKey: ["quote", id], queryFn: () => getQuoteFull(id) });
  return (
    <AppShell title="Edit quote" back={<Link to="/quotes/$id" params={{ id }} className={backCls}>← Back to quote</Link>}>
      {!q ? <div className="card-surface h-64 animate-pulse" /> : q.status === "approved" || q.status === "invoiced" ? (
        <p className="card-surface p-5">This quote was approved, so it can't be edited. Add further work as a change from the quote page.</p>
      ) : (
        <QuoteEditor
          quoteId={id}
          initial={{
            clientId: q.client_id, clientName: q.clients?.name ?? "", clientEmail: q.clients?.email ?? "", description: "",
            title: q.title, scopeSummary: q.scope_summary, revisionPolicy: q.revision_policy, currency: q.currency, taxPercent: Number(q.tax_percent),
            items: q.quote_items.map((i) => ({ description: i.description, quantity: Number(i.quantity), unit_price: Number(i.unit_price) })),
            included: q.scope_items.filter((s) => s.type === "included").map((s) => s.text),
            excluded: q.scope_items.filter((s) => s.type === "excluded").map((s) => s.text),
          }}
        />
      )}
    </AppShell>
  );
}

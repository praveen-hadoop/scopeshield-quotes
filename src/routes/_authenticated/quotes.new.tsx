import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell, backCls } from "@/components/AppShell";
import { QuoteEditor } from "@/components/QuoteEditor";
import { getProfile } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/quotes/new")({
  head: () => ({ meta: [{ title: "New quote — ScopeShield" }, { name: "description", content: "Draft a scoped quote with AI." }, { property: "og:title", content: "New quote — ScopeShield" }, { property: "og:description", content: "Draft a scoped quote with AI." }] }),
  component: NewQuote,
});

function NewQuote() {
  const { data: profile, isLoading } = useQuery({ queryKey: ["profile"], queryFn: getProfile });
  return (
    <AppShell title="New quote" back={<Link to="/dashboard" className={backCls}>← Dashboard</Link>}>
      {isLoading ? <div className="card-surface h-64 animate-pulse" /> : (
        <QuoteEditor
          initial={{
            clientName: "", clientEmail: "", description: "", title: "", scopeSummary: "", revisionPolicy: "",
            currency: profile?.currency ?? "USD", taxPercent: Number(profile?.default_tax_percent ?? 0),
            items: [], included: [], excluded: [],
          }}
        />
      )}
    </AppShell>
  );
}

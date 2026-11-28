import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ShieldCheck, Sparkles, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QuoteForge — Quotes that stop scope creep" },
      { name: "description", content: "Write clear web design quotes with AI, check client requests against scope, and send priced change orders." },
      { property: "og:title", content: "QuoteForge — Quotes that stop scope creep" },
      { property: "og:description", content: "Clear Included / Not Included scope, priced change orders, one-click invoices." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) navigate({ to: "/dashboard" }); });
  }, [navigate]);
  const features = [
    { icon: Sparkles, t: "Quotes in a minute", d: "Describe the job. Get line items, an Included list and a Not Included list." },
    { icon: ShieldCheck, t: "Scope-Creep Shield", d: "Paste the client's “one more thing”. Get a verdict and a priced change order." },
    { icon: FileText, t: "One-click invoices", d: "Approved quote plus approved changes, ready to print." },
  ];
  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col px-6 py-10">
      <div className="flex items-center gap-2 font-display text-lg font-bold">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-foreground text-sm">Q</span>QuoteForge
      </div>
      <div className="mt-16">
        <h1 className="text-5xl font-bold leading-[1.05]">Get paid for the extra work.</h1>
        <p className="mt-5 text-lg text-muted-foreground">Quotes and invoices for freelance web designers, with scope so clear that “just one more thing” becomes a priced change order.</p>
      </div>
      <div className="mt-10 flex flex-col gap-3">
        <Button asChild size="lg"><Link to="/auth" search={{ mode: "signup" }}>Create free account</Link></Button>
        <Button asChild size="lg" variant="outline"><Link to="/auth" search={{ mode: "login" }}>Log in</Link></Button>
      </div>
      <div className="mt-14 space-y-3">
        {features.map((f) => (
          <div key={f.t} className="card-surface flex gap-4 p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><f.icon className="h-5 w-5" /></span>
            <div><div className="font-semibold">{f.t}</div><div className="text-sm text-muted-foreground">{f.d}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

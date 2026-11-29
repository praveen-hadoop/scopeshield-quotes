import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Check, ShieldCheck, Sparkles, Smartphone } from "lucide-react";
import { Brand } from "@/components/AppShell";
import { DemoButton } from "@/components/DemoButton";
import { resetLinkPending } from "@/lib/reset-link";
import { LiveExample } from "@/components/LiveExample";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ScopeShield — From quote to paid change" },
      { name: "description", content: "Write clear web design quotes with AI, check client requests against scope, and get priced changes approved." },
      { property: "og:title", content: "ScopeShield — From quote to paid change" },
      { property: "og:description", content: "Clear scope, priced change orders, approval on your client's phone, one-click invoices." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const STEPS = [
  { Icon: Sparkles, t: "Write the scope", d: "Describe the job. AI drafts line items, what's included and what isn't." },
  { Icon: ShieldCheck, t: "Check each new ask", d: "Paste the request. Get in scope, out of scope or needs clarity, with a reply to send." },
  { Icon: Smartphone, t: "Get a yes, then invoice", d: "Your client approves on their phone. Approved changes land on the invoice." },
];

const CLIENT_POINTS = [
  "No account needed: they open your link and type their name.",
  "Send it by WhatsApp, email or a copied link.",
  "Approved changes go straight on to the invoice.",
  "Quote in USD, EUR, GBP, INR, AED, QAR, CAD or AUD.",
];

/** A still picture of the approval screen, built from the demo's café quote. */
function ClientExample() {
  return (
    <figure aria-label="Example of the screen your client approves on" className="theme-light mx-auto w-full max-w-sm select-none space-y-3 rounded-3xl p-4">
      <figcaption className="px-1">
        <span className="block text-xs text-muted-foreground">Example · what your client sees</span>
        <span className="mt-2 block text-xl font-bold">Café menu website</span>
      </figcaption>
      <div className="card-surface overflow-hidden">
        <p className="bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wide text-primary-foreground">Extra work waiting for your approval</p>
        <div className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-4">
            <p className="text-sm font-semibold">Table booking form with email alerts</p>
            <p className="shrink-0 text-lg font-bold">+$450.00</p>
          </div>
          <p className="text-sm text-muted-foreground">New total if approved: $1,530.00</p>
          <div className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-medium text-primary-foreground">
            <Check className="h-4 w-4" />Approve this change
          </div>
        </div>
      </div>
    </figure>
  );
}

function Index() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) navigate({ to: resetLinkPending() ? "/reset-password" : "/dashboard" }); });
  }, [navigate]);
  return (
    <div className="mx-auto max-w-5xl px-5 pb-8">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-5 focus:top-3 focus:z-10 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground">Skip to content</a>
      <header className="flex h-16 items-center justify-between">
        <Brand />
        <Button asChild variant="ghost"><Link to="/auth" search={{ mode: "login" }}>Log in</Link></Button>
      </header>

      <main id="main">
        <div className="grid items-center gap-10 pt-8 lg:grid-cols-2 lg:gap-16 lg:pt-16">
          <div className="enter">
            <p className="text-sm font-semibold text-primary">Quotes and invoices for freelance web designers</p>
            <h1 className="mt-3 text-5xl font-extrabold leading-[1.02] tracking-tighter sm:text-6xl">From quote to <span className="text-primary">paid change.</span></h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">When a client asks for “just one more thing”, know in seconds whether it's extra, and get their approval before you build it.</p>
            <div className="mt-8 flex max-w-sm flex-col gap-3">
              <DemoButton />
              <Button asChild size="lg" variant="outline"><Link to="/auth" search={{ mode: "signup" }}>Create free account</Link></Button>
              <p className="text-center text-sm text-muted-foreground">The demo needs no email or password.</p>
            </div>
          </div>
          <LiveExample />
        </div>

        <section aria-labelledby="how" className="mt-20 lg:mt-28">
          <h2 id="how" className="text-3xl font-bold">How ScopeShield works</h2>
          <ol className="mt-6 grid gap-3 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.t} className="card-surface p-5">
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-soft text-primary"><s.Icon className="h-5 w-5" /></span>
                  <span className="text-sm text-muted-foreground">{i + 1}</span>
                </div>
                <h3 className="mt-4 font-bold">{s.t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="client" className="mt-20 grid items-center gap-8 lg:mt-28 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 id="client" className="text-3xl font-bold">Your client approves on their phone</h2>
            <ul className="mt-5 space-y-3">
              {CLIENT_POINTS.map((point) => (
                <li key={point} className="flex gap-3 text-muted-foreground"><Check className="mt-1 h-4 w-4 shrink-0 text-primary" />{point}</li>
              ))}
            </ul>
          </div>
          <ClientExample />
        </section>

        <section aria-labelledby="try" className="card-surface mt-20 px-5 py-10 text-center lg:mt-28 lg:py-14">
          <h2 id="try" className="text-3xl font-bold">Try ScopeShield with two sample quotes</h2>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">Check a client request, price the extra work and see the invoice. No email or password needed.</p>
          <DemoButton className="mx-auto mt-6 flex w-full max-w-sm" />
        </section>
      </main>

      <footer className="mt-12 flex flex-col items-center gap-3 border-t pt-8 text-center sm:flex-row sm:justify-between sm:text-left">
        <Brand />
        <p className="text-sm text-muted-foreground">Quotes, scope checks and invoices for freelance web designers.</p>
        <Button asChild variant="ghost"><Link to="/auth" search={{ mode: "login" }}>Log in</Link></Button>
      </footer>
    </div>
  );
}

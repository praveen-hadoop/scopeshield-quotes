import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ShieldCheck, Sparkles, Smartphone } from "lucide-react";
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

function Index() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) navigate({ to: resetLinkPending() ? "/reset-password" : "/dashboard" }); });
  }, [navigate]);
  return (
    <div className="mx-auto max-w-5xl px-5 pb-14">
      <header className="flex h-16 items-center justify-between">
        <Brand />
        <Button asChild variant="ghost"><Link to="/auth" search={{ mode: "login" }}>Log in</Link></Button>
      </header>

      <main>
        <div className="grid items-center gap-10 pt-8 lg:grid-cols-2 lg:gap-16 lg:pt-16">
          <div>
            <p className="text-sm font-semibold text-primary">For freelance web designers</p>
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

        <ol className="mt-16 grid gap-3 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="card-surface p-5">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-soft text-primary"><s.Icon className="h-5 w-5" /></span>
                <span className="text-sm text-muted-foreground">{i + 1}</span>
              </div>
              <h2 className="mt-4 font-bold">{s.t}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}

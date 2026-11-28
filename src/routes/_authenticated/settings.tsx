import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { getProfile, type Profile } from "@/lib/data";
import { CURRENCIES } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — QuoteForge" }, { name: "description", content: "Business defaults." }, { property: "og:title", content: "Settings — QuoteForge" }, { property: "og:description", content: "Business defaults." }] }),
  component: () => {
    const { data } = useQuery({ queryKey: ["profile"], queryFn: getProfile });
    return <AppShell title="Settings">{data ? <Form p={data} /> : <div className="card-surface h-64 animate-pulse" />}</AppShell>;
  },
});

function Form({ p }: { p: Profile }) {
  const [v, setV] = useState(p);
  async function save() {
    const { error } = await supabase.from("profiles").update({ business_name: v.business_name, currency: v.currency, default_tax_percent: Number(v.default_tax_percent) || 0, payment_terms: v.payment_terms }).eq("id", p.id);
    if (error) toast.error(error.message); else toast.success("Saved");
  }
  return (
    <div className="card-surface space-y-4 p-5">
      <div className="space-y-2"><Label>Business name</Label><Input value={v.business_name} onChange={(e) => setV({ ...v, business_name: e.target.value })} /></div>
      <div className="space-y-2"><Label>Default currency</Label><select className="h-12 w-full rounded-xl border border-input bg-card px-3" value={v.currency} onChange={(e) => setV({ ...v, currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></div>
      <div className="space-y-2"><Label>Default tax %</Label><Input type="number" value={v.default_tax_percent} onChange={(e) => setV({ ...v, default_tax_percent: Number(e.target.value) })} /></div>
      <div className="space-y-2"><Label>Payment terms</Label><Input value={v.payment_terms} onChange={(e) => setV({ ...v, payment_terms: e.target.value })} /></div>
      <Button size="lg" className="w-full" onClick={save}>Save</Button>
    </div>
  );
}

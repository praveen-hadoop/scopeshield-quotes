import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { LogOut } from "lucide-react";
import { AppShell, useSignOut } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { getProfile, type Profile } from "@/lib/data";
import { CURRENCIES } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — ScopeShield" }, { name: "description", content: "Business defaults." }, { property: "og:title", content: "Settings — ScopeShield" }, { property: "og:description", content: "Business defaults." }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data } = useQuery({ queryKey: ["profile"], queryFn: getProfile });
  const signOut = useSignOut();
  return (
    <AppShell title="Settings">
      {data ? <Form p={data} /> : <div className="card-surface h-64 animate-pulse" />}
      <Button variant="outline" className="mt-4 w-full md:hidden" onClick={signOut}><LogOut />Sign out</Button>
    </AppShell>
  );
}

function Form({ p }: { p: Profile }) {
  const [v, setV] = useState(p);
  const qc = useQueryClient();
  async function save() {
    const { error } = await supabase.from("profiles").update({ business_name: v.business_name, currency: v.currency, default_tax_percent: Number(v.default_tax_percent) || 0, payment_terms: v.payment_terms }).eq("id", p.id);
    if (error) { toast.error(error.message); return; }
    await qc.invalidateQueries({ queryKey: ["profile"] });
    toast.success("Saved");
  }
  return (
    <div className="card-surface space-y-4 p-5">
      <div className="space-y-2"><Label htmlFor="bn">Business name</Label><Input id="bn" value={v.business_name} onChange={(e) => setV({ ...v, business_name: e.target.value })} placeholder="Shown to clients on quotes and invoices" /></div>
      <div className="space-y-2"><Label htmlFor="dc">Default currency</Label><select id="dc" className="h-12 w-full rounded-xl border border-input bg-card px-3" value={v.currency} onChange={(e) => setV({ ...v, currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></div>
      <div className="space-y-2"><Label htmlFor="tx">Default tax %</Label><Input id="tx" type="number" inputMode="decimal" min={0} value={v.default_tax_percent} onChange={(e) => setV({ ...v, default_tax_percent: Number(e.target.value) })} /></div>
      <div className="space-y-2"><Label htmlFor="pt">Payment terms</Label><Input id="pt" value={v.payment_terms} onChange={(e) => setV({ ...v, payment_terms: e.target.value })} /></div>
      <Button size="lg" className="w-full" onClick={save}>Save</Button>
    </div>
  );
}

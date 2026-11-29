import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Sparkles, Plus, X, Check, Ban, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { generateQuote } from "@/lib/ai.functions";
import { CURRENCIES, computeTotals, formatMoney, lineTotal } from "@/lib/money";

type Item = { description: string; quantity: number; unit_price: number };
export type EditorValue = {
  clientId?: string | null;
  clientName: string;
  clientEmail: string;
  description: string;
  title: string;
  scopeSummary: string;
  revisionPolicy: string;
  currency: string;
  taxPercent: number;
  items: Item[];
  included: string[];
  excluded: string[];
};

const JOB_EXAMPLES = [
  { label: "Bakery website", text: "Five page website for a bakery with logo, contact form and hosting setup" },
  { label: "Dental clinic", text: "Four page website for a dental clinic: home, services, team and contact, with an appointment request form. No online payments." },
  { label: "Photographer portfolio", text: "One page portfolio website for a photographer with a photo gallery and contact form" },
];

export function QuoteEditor({ initial, quoteId }: { initial: EditorValue; quoteId?: string }) {
  const [v, setV] = useState<EditorValue>(initial);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasDraft, setHasDraft] = useState(!!quoteId);
  const gen = useServerFn(generateQuote);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const set = <K extends keyof EditorValue>(k: K, val: EditorValue[K]) => setV((p) => ({ ...p, [k]: val }));
  const totals = computeTotals(v.items, v.taxPercent);

  async function runAI() {
    setGenerating(true);
    try {
      const r = await gen({ data: { description: v.description, clientName: v.clientName, currency: v.currency } });
      setV((p) => ({
        ...p,
        title: r.title,
        scopeSummary: r.scope_summary,
        revisionPolicy: r.revision_policy,
        items: r.line_items,
        included: r.included,
        excluded: r.excluded,
      }));
      setHasDraft(true);
      toast.success("Quote drafted. Review and edit anything.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't generate the quote");
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    if (!v.clientName.trim()) { toast.error("Add the client's name"); return; }
    if (!v.title.trim()) { toast.error("Add a project title"); return; }
    setSaving(true);
    try {
      let clientId = v.clientId ?? null;
      if (clientId) {
        const { error } = await supabase.from("clients").update({ name: v.clientName.trim(), email: v.clientEmail.trim() }).eq("id", clientId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("clients").insert({ name: v.clientName.trim(), email: v.clientEmail.trim() }).select("id").single();
        if (error) throw error;
        clientId = data.id;
      }
      const fields = {
        client_id: clientId,
        title: v.title.trim(),
        scope_summary: v.scopeSummary,
        revision_policy: v.revisionPolicy,
        currency: v.currency,
        tax_percent: Number(v.taxPercent) || 0,
      };
      let id = quoteId;
      if (id) {
        const { error } = await supabase.from("quotes").update(fields).eq("id", id);
        if (error) throw error;
        await supabase.from("quote_items").delete().eq("quote_id", id);
        await supabase.from("scope_items").delete().eq("quote_id", id);
      } else {
        const { data, error } = await supabase.from("quotes").insert(fields).select("id").single();
        if (error) throw error;
        id = data.id;
      }
      const qid = id;
      const items = v.items.filter((i) => i.description.trim()).map((i, idx) => ({ quote_id: qid, description: i.description.trim(), quantity: Number(i.quantity) || 0, unit_price: Number(i.unit_price) || 0, position: idx }));
      const scope = [
        ...v.included.filter((t) => t.trim()).map((t, idx) => ({ quote_id: qid, type: "included", text: t.trim(), position: idx })),
        ...v.excluded.filter((t) => t.trim()).map((t, idx) => ({ quote_id: qid, type: "excluded", text: t.trim(), position: idx })),
      ];
      if (items.length) { const { error } = await supabase.from("quote_items").insert(items); if (error) throw error; }
      if (scope.length) { const { error } = await supabase.from("scope_items").insert(scope); if (error) throw error; }
      await qc.invalidateQueries();
      toast.success("Quote saved");
      navigate({ to: "/quotes/$id", params: { id: qid } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="card-surface space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="cn">Client name</Label><Input id="cn" value={v.clientName} onChange={(e) => set("clientName", e.target.value)} placeholder="Rosie's Bakery" /></div>
          <div className="space-y-2"><Label htmlFor="ce">Client email</Label><Input id="ce" type="email" value={v.clientEmail} onChange={(e) => set("clientEmail", e.target.value)} placeholder="rosie@bakery.com" /></div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="desc">Describe the job</Label>
          <Textarea id="desc" rows={5} className="min-h-32 text-base" value={v.description} onChange={(e) => set("description", e.target.value)} placeholder="Five page website for a bakery with logo, contact form and hosting setup" />
          {!hasDraft && !v.description.trim() && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">Try an example:</span>
              {JOB_EXAMPLES.map((x) => (
                <button key={x.label} type="button" onClick={() => set("description", x.text)} className="min-h-9 rounded-full border px-3 text-xs text-muted-foreground hover:text-foreground">{x.label}</button>
              ))}
            </div>
          )}
        </div>
        <Button size="lg" className="w-full" onClick={runAI} disabled={generating || v.description.trim().length < 10}>
          {generating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
          {generating ? "Drafting your quote…" : hasDraft ? "Regenerate with AI" : "Generate quote with AI"}
        </Button>
        {!hasDraft && (
          <button type="button" className="min-h-11 w-full text-sm text-muted-foreground" onClick={() => setHasDraft(true)}>or write it manually</button>
        )}
      </section>

      {hasDraft && (
        <>
          <section className="card-surface space-y-4 p-5">
            <div className="space-y-2"><Label htmlFor="t">Project title</Label><Input id="t" value={v.title} onChange={(e) => set("title", e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="s">Scope summary</Label><Textarea id="s" rows={3} value={v.scopeSummary} onChange={(e) => set("scopeSummary", e.target.value)} /></div>
          </section>

          <section className="card-surface p-5">
            <h2 className="mb-4 text-lg font-bold">Line items</h2>
            <div className="space-y-3">
              {v.items.map((it, idx) => (
                <div key={idx} className="rounded-2xl bg-muted/60 p-3">
                  <div className="flex gap-2">
                    <Input aria-label="Description" value={it.description} onChange={(e) => set("items", v.items.map((x, j) => (j === idx ? { ...x, description: e.target.value } : x)))} placeholder="Description" />
                    <Button variant="ghost" size="icon" aria-label="Remove item" onClick={() => set("items", v.items.filter((_, j) => j !== idx))}><X className="h-4 w-4" /></Button>
                  </div>
                  <div className="mt-2 grid grid-cols-[5rem_1fr_auto] items-center gap-2">
                    <Input aria-label="Quantity" type="number" inputMode="decimal" min={0} value={it.quantity} onChange={(e) => set("items", v.items.map((x, j) => (j === idx ? { ...x, quantity: Number(e.target.value) } : x)))} />
                    <Input aria-label="Unit price" type="number" inputMode="decimal" min={0} value={it.unit_price} onChange={(e) => set("items", v.items.map((x, j) => (j === idx ? { ...x, unit_price: Number(e.target.value) } : x)))} />
                    <div className="min-w-20 text-right text-sm font-semibold">{formatMoney(lineTotal(it.quantity, it.unit_price), v.currency)}</div>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="mt-3 w-full" onClick={() => set("items", [...v.items, { description: "", quantity: 1, unit_price: 0 }])}><Plus className="h-4 w-4" />Add item</Button>
          </section>

          <ScopeList title="Included" icon={<Check className="h-4 w-4" />} tone="text-success bg-success-soft" values={v.included} onChange={(x) => set("included", x)} />
          <ScopeList title="Not included" icon={<Ban className="h-4 w-4" />} tone="text-warning bg-warning-soft" values={v.excluded} onChange={(x) => set("excluded", x)} />

          <section className="card-surface space-y-4 p-5">
            <div className="space-y-2"><Label htmlFor="rp">Revision policy</Label><Input id="rp" value={v.revisionPolicy} onChange={(e) => set("revisionPolicy", e.target.value)} placeholder="2 rounds of revisions included" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cur">Currency</Label>
                <select id="cur" className="h-12 w-full rounded-xl border border-input bg-card px-3" value={v.currency} onChange={(e) => set("currency", e.target.value)}>
                  {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="space-y-2"><Label htmlFor="tax">Tax %</Label><Input id="tax" type="number" inputMode="decimal" min={0} value={v.taxPercent} onChange={(e) => set("taxPercent", Number(e.target.value))} /></div>
            </div>
            <dl className="space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatMoney(totals.subtotal, v.currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Tax ({v.taxPercent || 0}%)</dt><dd>{formatMoney(totals.tax, v.currency)}</dd></div>
              <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{formatMoney(totals.total, v.currency)}</dd></div>
            </dl>
          </section>

          <div className="no-print sticky bottom-24 z-10 md:bottom-4">
            <Button size="lg" className="w-full shadow-lg" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save quote"}</Button>
          </div>
        </>
      )}
    </div>
  );
}

function ScopeList({ title, icon, tone, values, onChange }: { title: string; icon: React.ReactNode; tone: string; values: string[]; onChange: (v: string[]) => void }) {
  return (
    <section className="card-surface p-5">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><span className={`grid h-7 w-7 place-items-center rounded-lg ${tone}`}>{icon}</span>{title}</h2>
      <div className="space-y-2">
        {values.map((t, idx) => (
          <div key={idx} className="flex gap-2">
            <Input aria-label={`${title} item`} value={t} onChange={(e) => onChange(values.map((x, j) => (j === idx ? e.target.value : x)))} />
            <Button variant="ghost" size="icon" aria-label="Remove" onClick={() => onChange(values.filter((_, j) => j !== idx))}><X className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
      <Button variant="outline" className="mt-3 w-full" onClick={() => onChange([...values, ""])}><Plus className="h-4 w-4" />Add</Button>
    </section>
  );
}

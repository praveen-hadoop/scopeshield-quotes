import { supabase } from "@/integrations/supabase/client";
import { computeTotals } from "./money";

export type Profile = {
  id: string; business_name: string; currency: string; default_tax_percent: number; payment_terms: string;
};

export async function getProfile(): Promise<Profile> {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error("Not signed in");
  const { data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  if (data) return data;
  const { data: created, error } = await supabase.from("profiles").insert({ id: uid }).select("*").single();
  if (error) throw error;
  return created;
}

export async function getQuoteFull(id: string) {
  const { data, error } = await supabase
    .from("quotes")
    .select("*, clients(id, name, email), quote_items(*), scope_items(*), change_orders(*), approvals(*), invoices(id, invoice_number)")
    .eq("id", id)
    .single();
  if (error) throw error;
  data.quote_items.sort((a, b) => a.position - b.position);
  data.scope_items.sort((a, b) => a.position - b.position);
  data.change_orders.sort((a, b) => a.created_at.localeCompare(b.created_at));
  return data;
}
export type QuoteFull = Awaited<ReturnType<typeof getQuoteFull>>;

export function quoteTotals(q: {
  tax_percent: number;
  quote_items: { quantity: number; unit_price: number }[];
  change_orders?: { amount: number; status: string }[];
}, onlyApprovedCOs = true) {
  const cos = (q.change_orders ?? []).filter((c) => !onlyApprovedCOs || c.status === "approved").map((c) => c.amount);
  return computeTotals(q.quote_items, q.tax_percent, cos);
}

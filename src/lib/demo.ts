import { supabase } from "@/integrations/supabase/client";
import { getProfile } from "./data";

type SeedQuote = {
  client: { name: string; email: string };
  title: string;
  summary: string;
  status: "sent" | "approved";
  items: [string, number, number][];
  included: string[];
  excluded: string[];
  change?: { request: string; description: string; amount: number };
};

const REVISIONS = "2 rounds of revisions included; further rounds are billed separately.";

const SAMPLES: SeedQuote[] = [
  {
    client: { name: "Harbour Café", email: "owner@harbourcafe.example" },
    title: "Café menu website",
    summary: "A three-page website with an online menu and location details.",
    status: "approved",
    items: [
      ["Design and build 3 responsive pages", 1, 900],
      ["Menu setup with photos supplied by client", 1, 180],
    ],
    included: ["3 responsive pages: Home, Menu, Visit", "1 online menu", "2 rounds of revisions"],
    excluded: ["Table booking", "Online ordering", "Photography", "Copywriting", "Monthly maintenance"],
    change: { request: "Can we take table bookings on the site?", description: "Table booking form with email alerts", amount: 450 },
  },
  {
    client: { name: "Sunrise Bakery", email: "hello@sunrisebakery.example" },
    title: "Bakery website redesign",
    summary: "A five-page responsive website for a local bakery, with a logo refresh, contact form and hosting setup.",
    status: "sent",
    items: [
      ["Design and build 5 responsive pages", 1, 1800],
      ["Logo refresh", 1, 300],
      ["Contact form and map", 1, 150],
      ["Hosting and domain setup", 1, 120],
    ],
    included: [
      "5 responsive pages: Home, Menu, About, Gallery, Contact",
      "1 logo refresh",
      "1 contact form with map",
      "Hosting and domain setup",
      "2 rounds of revisions",
    ],
    excluded: ["Online ordering or card payments", "Copywriting", "Product photography", "Extra pages beyond 5", "Monthly maintenance", "SEO campaigns"],
  },
];

async function approveSample(token: string, changeId?: string) {
  const { error } = await supabase.rpc("approve_shared", { _token: token, _client_name: "Sam (sample)", ...(changeId ? { _change_order_id: changeId } : {}) });
  if (error) throw error;
}

/** Fills an empty demo account with two sample quotes. Safe to call more than once. */
async function seedDemo() {
  const { count, error: countError } = await supabase.from("quotes").select("id", { count: "exact", head: true });
  if (countError) throw countError;
  if (count) return;

  const profile = await getProfile();
  await supabase.from("profiles").update({ business_name: "Maya Studio (demo)" }).eq("id", profile.id);

  for (const s of SAMPLES) {
    const client = await supabase.from("clients").insert(s.client).select("id").single();
    if (client.error) throw client.error;
    const quote = await supabase
      .from("quotes")
      .insert({ client_id: client.data.id, title: s.title, scope_summary: s.summary, revision_policy: REVISIONS, currency: "USD" })
      .select("id, share_token")
      .single();
    if (quote.error) throw quote.error;
    const quote_id = quote.data.id;

    const items = await supabase
      .from("quote_items")
      .insert(s.items.map(([description, quantity, unit_price], position) => ({ quote_id, description, quantity, unit_price, position })));
    if (items.error) throw items.error;

    const scope = await supabase.from("scope_items").insert([
      ...s.included.map((text, position) => ({ quote_id, type: "included", text, position })),
      ...s.excluded.map((text, position) => ({ quote_id, type: "excluded", text, position })),
    ]);
    if (scope.error) throw scope.error;

    const sent = await supabase.from("quotes").update({ status: "sent" }).eq("id", quote_id);
    if (sent.error) throw sent.error;

    // Sample approvals go through the same step a client uses on the share page.
    if (s.status === "approved") await approveSample(quote.data.share_token);
    if (s.change) {
      const change = await supabase
        .from("change_orders")
        .insert({ quote_id, request_text: s.change.request, description: s.change.description, amount: s.change.amount, status: "pending" })
        .select("id")
        .single();
      if (change.error) throw change.error;
      await approveSample(quote.data.share_token, change.data.id);
    }
  }
}

/** One-tap demo: a throwaway anonymous account with sample data. */
export async function startDemo() {
  const { data } = await supabase.auth.getSession();
  // Someone with a real account keeps their own data: never add samples to it.
  if (data.session && !data.session.user.is_anonymous) return;
  if (!data.session) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      console.error("Demo sign-in failed", error.message);
      throw new Error("The demo is switched off right now. Create a free account to try it.");
    }
  }
  await seedDemo();
}

import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, Plus, Settings, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export function Logo() {
  return (
    <Link to="/dashboard" className="flex items-center gap-2 font-display text-lg font-bold">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-foreground text-sm">Q</span>
      QuoteForge
    </Link>
  );
}

export function AppShell({ children, title, back }: { children: ReactNode; title?: string; back?: ReactNode }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="min-h-screen pb-28 md:pb-10">
      <header className="no-print sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            <Link to="/dashboard" className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>Dashboard</Link>
            <Link to="/settings" className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>Settings</Link>
            <button onClick={signOut} className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground">Sign out</button>
          </nav>
          <button onClick={signOut} aria-label="Sign out" className="grid h-11 w-11 place-items-center rounded-xl text-muted-foreground md:hidden"><LogOut className="h-5 w-5" /></button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 pt-6">
        {back}
        {title && <h1 className="mb-6 text-3xl font-bold">{title}</h1>}
        {children}
      </main>
      <nav className="no-print fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-3 items-center px-6 py-2">
          <Link to="/dashboard" className="flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground" activeProps={{ className: "text-primary" }}><LayoutGrid className="h-5 w-5" />Home</Link>
          <Link to="/quotes/new" className="mx-auto -mt-8 grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg" aria-label="New quote"><Plus className="h-7 w-7" /></Link>
          <Link to="/settings" className="flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground" activeProps={{ className: "text-primary" }}><Settings className="h-5 w-5" />Settings</Link>
        </div>
      </nav>
    </div>
  );
}

const STATUS: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-primary-soft text-accent-foreground",
  approved: "bg-success-soft text-success",
  invoiced: "bg-secondary text-foreground",
  pending: "bg-warning-soft text-warning",
  unpaid: "bg-warning-soft text-warning",
  paid: "bg-success-soft text-success",
};
export function StatusPill({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${STATUS[status] ?? STATUS["draft"]}`}>{status}</span>;
}

export const backCls = "no-print mb-3 inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground";

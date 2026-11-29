import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, Plus, Settings, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 text-lg font-bold tracking-tight ${className}`}>
      <span aria-hidden className="grid h-8 w-8 place-items-center rounded-[10px] bg-primary text-sm font-extrabold text-primary-foreground">S</span>
      ScopeShield
    </span>
  );
}

export function Logo() {
  return <Link to="/dashboard" className="flex min-h-11 items-center"><Brand /></Link>;
}

export function useSignOut() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  return async function signOut() {
    await qc.cancelQueries();
    const { data } = await supabase.auth.getSession();
    const demo = data.session?.user.is_anonymous;
    await supabase.auth.signOut();
    qc.clear();
    navigate({ to: demo ? "/" : "/auth", replace: true });
  };
}

function useIsDemo() {
  const { data } = useQuery({
    queryKey: ["is-demo"],
    queryFn: async () => !!(await supabase.auth.getSession()).data.session?.user.is_anonymous,
  });
  return !!data;
}

const NAV = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutGrid },
  { to: "/quotes/new", label: "New quote", Icon: Plus },
  { to: "/settings", label: "Settings", Icon: Settings },
] as const;

export function AppShell({ children, title, back }: { children: ReactNode; title?: string; back?: ReactNode }) {
  const signOut = useSignOut();
  const demo = useIsDemo();
  return (
    <div className="min-h-screen pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-12 md:pl-60 print:p-0">
      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r bg-card/60 p-4 md:flex">
        <div className="px-2"><Logo /></div>
        <nav className="mt-8 space-y-1">
          {NAV.map(({ to, label, Icon }) => (
            <Link key={to} to={to} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground" activeProps={{ className: "bg-accent !text-primary" }}>
              <Icon className="h-4 w-4" />{label}
            </Link>
          ))}
        </nav>
        <button onClick={signOut} className="mt-auto flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
          <LogOut className="h-4 w-4" />{demo ? "Leave demo" : "Sign out"}
        </button>
      </aside>

      {/* Phone header */}
      <header className="no-print sticky top-0 z-20 border-b bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:hidden">
        <div className="flex h-14 items-center justify-between px-5">
          <Logo />
          <button onClick={signOut} aria-label={demo ? "Leave demo" : "Sign out"} className="grid h-11 w-11 place-items-center rounded-xl text-muted-foreground"><LogOut className="h-5 w-5" /></button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-5 sm:px-6 md:pt-10">
        {demo && <p className="no-print mb-4 rounded-xl bg-primary-soft px-4 py-2.5 text-sm">You're in the demo with sample data. Change anything you like.</p>}
        {back}
        {title && <h1 className="mb-6 text-3xl font-bold">{title}</h1>}
        {children}
      </main>

      {/* Phone tab bar */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-20 border-t bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-3 items-center px-6 py-1.5">
          <Link to="/dashboard" className="flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground" activeProps={{ className: "!text-primary" }}><LayoutGrid className="h-5 w-5" />Home</Link>
          <Link to="/quotes/new" className="mx-auto -mt-8 grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background" aria-label="New quote"><Plus className="h-7 w-7" /></Link>
          <Link to="/settings" className="flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground" activeProps={{ className: "!text-primary" }}><Settings className="h-5 w-5" />Settings</Link>
        </div>
      </nav>
    </div>
  );
}

const STATUS: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-secondary text-foreground",
  approved: "bg-success-soft text-success",
  invoiced: "bg-primary-soft text-foreground",
  pending: "bg-warning-soft text-warning",
  unpaid: "bg-warning-soft text-warning",
  paid: "bg-success-soft text-success",
};
export function StatusPill({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${STATUS[status] ?? STATUS["draft"]}`}>{status}</span>;
}

export const backCls = "no-print mb-3 inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground";

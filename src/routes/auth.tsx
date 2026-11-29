import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Mail } from "lucide-react";
import { Brand } from "@/components/AppShell";
import { DemoButton } from "@/components/DemoButton";
import { PasswordInput } from "@/components/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

type Mode = "login" | "signup" | "forgot";

const TITLES: Record<Mode, string> = { login: "Welcome back", signup: "Create your account", forgot: "Reset your password" };
const ACTIONS: Record<Mode, string> = { login: "Log in", signup: "Sign up", forgot: "Send reset link" };

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: Mode } => {
    const mode = s["mode"];
    return mode === "login" || mode === "signup" || mode === "forgot" ? { mode } : {};
  },
  head: () => ({
    meta: [
      { title: "Log in — ScopeShield" },
      { name: "description", content: "Log in or create your ScopeShield account." },
      { property: "og:title", content: "Log in — ScopeShield" },
      { property: "og:description", content: "Log in or create your ScopeShield account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(search.mode ?? "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [wrong, setWrong] = useState(false);

  function changeMode(next: Mode) {
    setWrong(false);
    setMode(next);
  }

  async function sendReset() {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/reset-password" });
    if (error) throw error;
    setMode("forgot");
    setSent(true);
  }

  async function emailResetLink() {
    setBusy(true);
    try {
      await sendReset();
      setWrong(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setWrong(false);
    try {
      if (mode === "forgot") {
        await sendReset();
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/dashboard" } });
        if (error) throw error;
        if (data.session) navigate({ to: "/dashboard" });
        else setSent(true);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/dashboard" });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      if (message === "Invalid login credentials") setWrong(true);
      else toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <Link to="/" className="mb-8 flex min-h-11 items-center self-start"><Brand /></Link>
      {sent ? (
        <div className="card-surface p-6">
          <h1 className="text-2xl font-bold">Check your email</h1>
          {mode === "forgot" ? (
            <p className="mt-2 text-muted-foreground">If an account exists for <b className="text-foreground">{email}</b>, we sent a link to set a new password. Check your spam folder too.</p>
          ) : (
            <p className="mt-2 text-muted-foreground">We sent a confirmation link to <b className="text-foreground">{email}</b>. Click it to finish creating your account.</p>
          )}
          <Button variant="outline" className="mt-6 w-full" onClick={() => { setSent(false); changeMode("login"); }}>Back to log in</Button>
        </div>
      ) : (
        <>
          <form onSubmit={submit} className="card-surface space-y-5 p-6">
            <h1 className="text-3xl font-bold">{TITLES[mode]}</h1>
            <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => { setEmail(e.target.value); setWrong(false); }} /></div>
            {mode !== "forgot" && (
              <div className="space-y-2"><Label htmlFor="password">Password</Label><PasswordInput id="password" minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} required value={password} onChange={(e) => { setPassword(e.target.value); setWrong(false); }} />{mode === "signup" && <p className="text-sm text-muted-foreground">At least 6 characters.</p>}</div>
            )}
            {mode === "login" && (
              <button type="button" className="-mt-3 flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4" onClick={() => changeMode("forgot")}>Forgot password?</button>
            )}
            {wrong && mode === "login" && (
              <div role="alert" className="space-y-3 rounded-2xl bg-warning-soft p-4 text-sm">
                <p>That email and password do not match. Try again, or get a link to set a new password.</p>
                <Button type="button" variant="secondary" className="w-full" onClick={emailResetLink} disabled={busy}><Mail />Email me a reset link</Button>
              </div>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? "Please wait…" : ACTIONS[mode]}</Button>
            <button type="button" className="min-h-11 w-full text-sm text-muted-foreground" onClick={() => changeMode(mode === "login" ? "signup" : "login")}>
              {mode === "login" ? "New here? Create an account" : mode === "signup" ? "Already have an account? Log in" : "Back to log in"}
            </button>
          </form>
          <p className="my-4 text-center text-sm text-muted-foreground">Just looking?</p>
          <DemoButton variant="outline" className="w-full" />
        </>
      )}
    </div>
  );
}

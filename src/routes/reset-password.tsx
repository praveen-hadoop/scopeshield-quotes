import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Brand } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/PasswordInput";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { resetLinkDone } from "@/lib/reset-link";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Set a new password — ScopeShield" }, { name: "robots", content: "noindex" }],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"checking" | "ready" | "expired">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Read the link error before the sign-in client processes the address.
    const linkFailed = new URLSearchParams(window.location.hash.slice(1)).has("error");
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (active) setStatus(!linkFailed && user?.email && !user.is_anonymous ? "ready" : "expired");
    });
    return () => {
      active = false;
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("The two passwords do not match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    resetLinkDone();
    toast.success("Password updated");
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <Link to="/" className="mb-8 flex min-h-11 items-center self-start">
        <Brand />
      </Link>
      {status === "checking" && (
        <div className="card-surface p-6 text-muted-foreground">Checking your link…</div>
      )}
      {status === "expired" && (
        <div className="card-surface p-6">
          <h1 className="text-2xl font-bold">This link does not work</h1>
          <p className="mt-2 text-muted-foreground">
            It may have expired or been used already. Ask for a new one.
          </p>
          <Button asChild size="lg" className="mt-6 w-full">
            <Link to="/auth" search={{ mode: "forgot" }}>
              Send a new link
            </Link>
          </Button>
        </div>
      )}
      {status === "ready" && (
        <form onSubmit={submit} className="card-surface space-y-5 p-6">
          <h1 className="text-3xl font-bold">Set a new password</h1>
          <div className="space-y-2">
            <Label htmlFor="password">New password</Label>
            <PasswordInput
              id="password"
              minLength={6}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">At least 6 characters.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Type it again</Label>
            <PasswordInput
              id="confirm"
              minLength={6}
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Please wait…" : "Save new password"}
          </Button>
        </form>
      )}
    </div>
  );
}

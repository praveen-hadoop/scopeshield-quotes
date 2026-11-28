import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Play } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { startDemo } from "@/lib/demo";

export function DemoButton(props: Pick<ButtonProps, "variant" | "className">) {
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  async function go() {
    setBusy(true);
    try {
      await startDemo();
      await qc.invalidateQueries();
      navigate({ to: "/dashboard" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't start the demo");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button type="button" size="lg" onClick={go} disabled={busy} {...props}>
      {busy ? <Loader2 className="animate-spin" /> : <Play />}
      {busy ? "Setting up the demo…" : "Try the demo"}
    </Button>
  );
}

import { Loader2 } from "lucide-react";

/** Shown while a page is still loading, so the screen is never blank. */
export function PageLoading({ className = "" }: { className?: string }) {
  return (
    <div role="status" className={`flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-muted-foreground ${className}`}>
      <Loader2 aria-hidden className="h-8 w-8 animate-spin" />
      <p className="text-sm">Loading…</p>
    </div>
  );
}

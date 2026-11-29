import { useEffect, useState } from "react";
import { Check, ShieldCheck } from "lucide-react";

const LAST = 4;

/** A looping, scripted walk-through for the home page. It uses no AI and no data. */
export function LiveExample() {
  const [step, setStep] = useState(LAST);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let n = 0;
    setStep(0);
    const timer = window.setInterval(() => {
      n = (n + 1) % (LAST + 3); // hold the finished state for a moment
      setStep(Math.min(n, LAST));
    }, 1500);
    return () => window.clearInterval(timer);
  }, []);

  const show = (at: number) => `transition duration-500 ${step >= at ? "opacity-100 translate-y-0" : "opacity-25 translate-y-1"}`;

  return (
    <figure className="card-surface space-y-3 p-4 sm:p-5" aria-label="Example: a client request becomes a paid change">
      <figcaption className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Example · Bakery website</span>
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-primary" />How it works</span>
      </figcaption>
      <div className={`mr-8 rounded-2xl rounded-bl-md bg-secondary p-4 text-sm ${show(0)}`}>
        “Can you also add online ordering with card payments?”
      </div>
      <div className={`rounded-2xl border p-4 ${show(1)}`}>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">Out of scope</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">The quote lists online ordering and card payments as not included.</p>
      </div>
      <div className={`flex items-center justify-between gap-3 rounded-2xl border p-4 ${show(2)}`}>
        <div>
          <div className="text-sm font-semibold">Change order</div>
          <div className="text-sm text-muted-foreground">Online ordering and payments</div>
        </div>
        <div className="text-xl font-bold">$1,200</div>
      </div>
      <div className={`flex items-center gap-3 rounded-2xl bg-success-soft p-4 text-sm font-medium text-success ${show(3)}`}>
        <Check className="h-4 w-4 shrink-0" />Approved by the client on their phone
      </div>
      <div className={`flex items-center justify-between rounded-2xl bg-primary p-4 text-primary-foreground ${show(4)}`}>
        <span className="text-sm font-semibold">Added to the invoice</span>
        <span className="text-xl font-bold">+$1,200</span>
      </div>
    </figure>
  );
}

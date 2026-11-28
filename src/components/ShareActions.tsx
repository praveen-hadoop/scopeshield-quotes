import { toast } from "sonner";
import { Copy, Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { mailtoUrl, whatsappUrl } from "@/lib/shield";

export async function copyText(text: string, done = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
    return true;
  } catch {
    toast.error("Couldn't copy. Select the text and copy it yourself.");
    return false;
  }
}

/** WhatsApp, email and copy buttons for one ready-to-send message. */
export function ShareActions({ message, subject, email, onShare }: { message: string; subject: string; email: string; onShare?: () => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <Button asChild variant="secondary" className="h-14 flex-col gap-1 text-xs">
        <a href={whatsappUrl(message)} target="_blank" rel="noreferrer" onClick={onShare}><MessageCircle />WhatsApp</a>
      </Button>
      <Button asChild variant="secondary" className="h-14 flex-col gap-1 text-xs">
        <a href={mailtoUrl(email, subject, message)} onClick={onShare}><Mail />Email</a>
      </Button>
      <Button type="button" variant="secondary" className="h-14 flex-col gap-1 text-xs" onClick={async () => { if (await copyText(message)) onShare?.(); }}>
        <Copy />Copy
      </Button>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useSignOut } from "@/lib/auth";
import { countdownParts, myLockQuery } from "@/lib/locks";

/** Full-screen countdown shown to a person the admin has locked out. */
export function LockScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const signOut = useSignOut();
  const { data: lock } = useQuery({ ...myLockQuery(user?.id ?? ""), enabled: !!user });
  const [now, setNow] = useState(() => Date.now());
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!user || !lock) return null;
  const left = new Date(lock.locked_until).getTime() - now;
  if (left <= 0) return null;
  const p = countdownParts(left);

  async function send() {
    setSending(true);
    const { error } = await supabase.rpc("submit_lock_appeal", { _text: text });
    setSending(false);
    if (error) { toast.error(error.message); return; }
    setText("");
    toast.success("Sent to the admin 🩷");
    queryClient.invalidateQueries({ queryKey: ["my-lock", user!.id] });
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-background px-4 py-10">
      <div className="mx-auto max-w-md space-y-6 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-rose-gradient text-primary-foreground shadow-glow">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-semibold">Your journal is locked</h1>
        {lock.reason && <p className="text-muted-foreground">Reason: {lock.reason}</p>}
        <div className="grid grid-cols-4 gap-2">
          {(["days", "hours", "minutes", "seconds"] as const).map((k) => (
            <div key={k} className="paper-card p-3">
              <p className="text-3xl font-bold tabular-nums text-primary">{String(p[k]).padStart(2, "0")}</p>
              <p className="text-xs text-muted-foreground">{k}</p>
            </div>
          ))}
        </div>
        <div className="paper-card space-y-3 p-4 text-left">
          <p className="font-semibold">Want access back sooner?</p>
          <p className="text-sm text-muted-foreground">Write your reason or an apology. The admin can unlock you early.</p>
          {lock.appeal && (
            <p className="rounded-md bg-secondary p-2 text-sm">
              <span className="font-semibold">You sent:</span> {lock.appeal}
            </p>
          )}
          <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={4} placeholder="I'm sorry because…" />
          <Button variant="hero" className="w-full" disabled={sending || !text.trim()} onClick={send}>
            {lock.appeal ? "Send a new message" : "Send to admin"}
          </Button>
        </div>
        <Button variant="ghost" onClick={signOut}>Sign out</Button>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Lock, Unlock } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { lockUntil, type LockUnit } from "@/lib/locks";

type Lock = { locked_until: string; reason: string; appeal: string | null; appeal_at: string | null };

export function LockUserControls({ userId, name, lock }: { userId: string; name: string; lock?: Lock | undefined }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("1");
  const [unit, setUnit] = useState<LockUnit>("hours");
  const [reason, setReason] = useState("");
  const active = lock && new Date(lock.locked_until).getTime() > Date.now();

  async function lockNow() {
    try {
      const until = lockUntil(Number(amount), unit).toISOString();
      const { error } = await supabase.from("user_locks").upsert(
        { user_id: userId, locked_until: until, reason: reason.trim(), appeal: null, appeal_at: null },
        { onConflict: "user_id" },
      );
      if (error) throw error;
      toast.success(`${name} is locked`);
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["admin-locks"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't lock");
    }
  }
  async function unlock() {
    const { error } = await supabase.from("user_locks").delete().eq("user_id", userId);
    if (error) { toast.error(error.message); return; }
    toast.success(`${name} is unlocked`);
    qc.invalidateQueries({ queryKey: ["admin-locks"] });
  }

  return (
    <>
      {active ? (
        <Button variant="ghost" size="icon" onClick={unlock} aria-label={`Unlock ${name}`}><Unlock /></Button>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Lock ${name}`}><Lock /></Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Lock {name}</DialogTitle></DialogHeader>
            <div className="flex gap-2">
              <Input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className="w-24" />
              <Select value={unit} onValueChange={(v) => setUnit(v as LockUnit)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="seconds">Seconds</SelectItem>
                  <SelectItem value="minutes">Minutes</SelectItem>
                  <SelectItem value="hours">Hours</SelectItem>
                  <SelectItem value="days">Days</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (they'll see it)" maxLength={300} />
            <Button variant="hero" onClick={lockNow}>Lock account</Button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

export function LockStatus({ lock }: { lock?: Lock | undefined }) {
  if (!lock || new Date(lock.locked_until).getTime() <= Date.now()) return null;
  return (
    <div className="mt-2 w-full rounded-md bg-secondary p-2 text-xs">
      <p className="font-semibold">🔒 Locked until {new Date(lock.locked_until).toLocaleString()}</p>
      {lock.appeal && <p className="mt-1">💬 Their message: {lock.appeal}</p>}
    </div>
  );
}

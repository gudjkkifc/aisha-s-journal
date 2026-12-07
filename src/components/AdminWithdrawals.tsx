import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { adminWithdrawalsQuery } from "@/lib/rewards";

export function AdminWithdrawals() {
  const { data, isPending, error } = useQuery(adminWithdrawalsQuery);
  const client = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [references, setReferences] = useState<Record<string, string>>({});
  async function review(id: string, status: "paid" | "declined") {
    if (status === "paid" && !references[id]?.trim()) { toast.error("Enter the M-Pesa reference after sending the payment."); return; }
    setBusy(id);
    const { error } = await supabase.rpc("review_withdrawal", { _id: id, _status: status, _reference: references[id]?.trim() || "" });
    setBusy(null);
    if (error) { toast.error(error.message); return; }
    await client.invalidateQueries({ queryKey: ["withdrawals"] });
    toast.success(status === "paid" ? "Request marked paid" : "Request declined; balance released");
  }
  if (isPending) return <Skeleton className="h-40 w-full" />;
  if (error) return <p className="text-destructive">Couldn't load withdrawal requests.</p>;
  return <section>
    <h2 className="text-2xl font-semibold">Withdrawal requests</h2>
    <p className="mb-5 mt-2 text-sm text-muted-foreground">Send payment through M-Pesa first, then record the transaction reference. Marking paid does not transfer money.</p>
    {!data?.length ? <p className="text-muted-foreground">No withdrawal requests yet.</p> : <ul className="space-y-3">{data.map((r) => <li key={r.id} className="paper-card space-y-3 p-4">
      <div className="flex flex-wrap justify-between gap-2"><div><p className="font-semibold">{r.profiles?.display_name || "Journal writer"} · KSh {r.amount}</p><p className="text-sm text-muted-foreground">M-Pesa +{r.mpesa_number}</p></div><span className="text-sm font-medium capitalize text-primary">{r.status}</span></div>
      <p className="break-all text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()} · {r.id}</p>
      {r.status === "pending" ? <div className="flex flex-wrap gap-2">
        <Input value={references[r.id] ?? ""} onChange={(e) => setReferences((prev) => ({ ...prev, [r.id]: e.target.value }))} placeholder="M-Pesa transaction reference" aria-label={`M-Pesa reference for ${r.id}`} className="min-w-0 flex-1 basis-48" />
        <Button variant="soft" disabled={busy === r.id} onClick={() => review(r.id, "paid")}>{busy === r.id ? <Loader2 className="animate-spin" /> : <Check />} Mark paid</Button>
        <Button variant="outline" disabled={busy === r.id} onClick={() => review(r.id, "declined")}><X /> Decline</Button>
      </div> : r.payment_reference && <p className="text-sm text-muted-foreground">Reference: {r.payment_reference}</p>}
    </li>)}</ul>}
  </section>;
}
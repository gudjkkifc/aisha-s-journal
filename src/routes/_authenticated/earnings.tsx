import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Flame, Loader2, PenLine, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { rewardsQuery, withdrawalsQuery } from "@/lib/rewards";
import { availableBalance, kenyaDay, normalizeMpesa, withdrawalEmailLink, writingStreak } from "@/lib/reward-rules";

export const Route = createFileRoute("/_authenticated/earnings")({
  head: () => ({ meta: [
    { title: "Writing rewards — My journal" },
    { name: "description", content: "Your daily writing streak, journal earnings and M-Pesa withdrawal requests." },
    { property: "og:title", content: "Writing rewards — My journal" },
    { property: "og:description", content: "Your daily writing streak, journal earnings and M-Pesa withdrawal requests." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Earnings,
});

function Earnings() {
  const { user } = Route.useRouteContext();
  const client = useQueryClient();
  const rewards = useQuery(rewardsQuery(user.id));
  const withdrawals = useQuery(withdrawalsQuery(user.id));
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const balance = availableBalance(rewards.data ?? [], withdrawals.data ?? []);
  const streak = writingStreak((rewards.data ?? []).map((r) => r.earned_at), kenyaDay(new Date()));
  const earned = (rewards.data ?? []).reduce((n, r) => n + r.amount, 0);

  async function request(e: React.FormEvent) {
    e.preventDefault();
    const mpesa = normalizeMpesa(phone);
    const value = Number(amount);
    if (!mpesa) { toast.error("Enter a valid Kenyan M-Pesa number."); return; }
    if (!Number.isInteger(value) || value < 1 || value > balance) { toast.error("Enter a whole-shilling amount within your available balance."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.rpc("request_withdrawal", { _amount: value, _mpesa: mpesa });
      if (error) throw error;
      await client.invalidateQueries({ queryKey: ["withdrawals"] });
      setAmount("");
      toast.success("Request saved. Tap Email admin to send the notification.");
    } catch (err) { toast.error(err instanceof Error ? err.message : "Couldn't save your request."); }
    finally { setBusy(false); }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pb-20 pt-8">
      <p className="font-script text-2xl text-primary">a little every day ♡</p>
      <h1 className="text-4xl font-semibold">Writing rewards</h1>
      {rewards.isPending || withdrawals.isPending ? <Skeleton className="mt-6 h-36 w-full" /> : rewards.isError || withdrawals.isError ? (
        <p className="mt-6 text-destructive">Couldn't load your rewards. Please refresh.</p>
      ) : <>
        <div className="my-8 grid grid-cols-2 gap-6 border-y py-6 sm:grid-cols-3">
          <div><Flame className="mb-2 h-5 w-5 text-primary" /><p className="font-display text-3xl font-semibold">{streak} {streak === 1 ? "day" : "days"}</p><p className="text-sm text-muted-foreground">Writing streak</p></div>
          <div><Wallet className="mb-2 h-5 w-5 text-primary" /><p className="font-display text-3xl font-semibold">KSh {balance}</p><p className="text-sm text-muted-foreground">Available</p></div>
          <div><p className="font-display text-3xl font-semibold sm:mt-7">KSh {earned}</p><p className="text-sm text-muted-foreground">Total earned</p></div>
        </div>
        <p className="text-sm text-muted-foreground">Earn KSh 1 once for each new entry with written text. Photo, video and voice-only entries don't earn money. Writing days follow Kenya time; edits don't earn extra.</p>
        <Button asChild variant="soft" className="mt-4"><Link to="/journal/new"><PenLine /> Write an entry</Link></Button>
        <section className="mt-10 border-t pt-6">
          <h2 className="text-2xl font-semibold">Request a withdrawal</h2>
          <p className="mt-2 text-sm text-muted-foreground">Send a request to the admin with your M-Pesa number to receive payment. The admin pays manually; pending requests reserve that amount.</p>
          <form onSubmit={request} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="withdraw-amount">Amount (KSh)</Label><Input id="withdraw-amount" type="number" min="1" max={balance} step="1" value={amount} onChange={(e) => setAmount(e.target.value)} required disabled={busy || balance < 1} /></div>
            <div className="space-y-2"><Label htmlFor="mpesa-number">M-Pesa number</Label><Input id="mpesa-number" type="tel" inputMode="tel" autoComplete="tel" placeholder="07… or 01…" value={phone} onChange={(e) => setPhone(e.target.value)} required disabled={busy || balance < 1} /></div>
            <Button type="submit" variant="hero" disabled={busy || balance < 1} className="sm:col-span-2">{busy ? <Loader2 className="animate-spin" /> : <Bell />} Request withdrawal</Button>
          </form>
        </section>
        <section className="mt-10 border-t pt-6">
          <h2 className="mb-4 text-2xl font-semibold">Your requests</h2>
          {!withdrawals.data?.length ? <p className="text-sm text-muted-foreground">No withdrawals requested yet.</p> : <ul className="space-y-3">{withdrawals.data.map((r) => (
            <li key={r.id} className="paper-card flex flex-wrap items-center justify-between gap-3 p-4">
              <div><p className="font-semibold">KSh {r.amount} · <span className="capitalize">{r.status}</span></p><p className="text-xs text-muted-foreground">+{r.mpesa_number} · {new Date(r.created_at).toLocaleDateString()}</p>{r.payment_reference && <p className="mt-1 break-all text-xs text-muted-foreground">M-Pesa reference: {r.payment_reference}</p>}</div>
              {r.status === "pending" && <Button asChild variant="soft" size="sm"><a href={withdrawalEmailLink(r)}><Bell /> Email admin</a></Button>}
            </li>
          ))}</ul>}
          <p className="mt-4 text-xs text-muted-foreground">Email admin opens a prepared email to shakesian6@gmail.com. Send it from your email app; it isn't sent automatically.</p>
        </section>
      </>}
    </main>
  );
}
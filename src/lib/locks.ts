import { supabase } from "@/integrations/supabase/client";

export type LockUnit = "seconds" | "minutes" | "hours" | "days";
const UNIT_MS: Record<LockUnit, number> = { seconds: 1000, minutes: 60_000, hours: 3_600_000, days: 86_400_000 };

export function lockUntil(amount: number, unit: LockUnit, now = Date.now()) {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Pick a time longer than zero");
  return new Date(now + amount * UNIT_MS[unit]);
}

/** Splits remaining ms into days / hours / minutes / seconds for the clock. */
export function countdownParts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

export const myLockQuery = (userId: string) => ({
  queryKey: ["my-lock", userId],
  refetchInterval: 30_000,
  queryFn: async () => {
    const { data, error } = await supabase.from("user_locks").select("*").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const allLocksQuery = {
  queryKey: ["admin-locks"],
  refetchInterval: 30_000,
  queryFn: async () => {
    const { data, error } = await supabase.from("user_locks").select("*");
    if (error) throw error;
    return data;
  },
};

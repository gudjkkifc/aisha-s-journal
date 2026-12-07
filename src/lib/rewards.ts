import { supabase } from "@/integrations/supabase/client";

export const rewardsQuery = (userId: string) => ({
  queryKey: ["rewards", userId],
  queryFn: async () => {
    const { data, error } = await supabase.from("entry_rewards").select("*").eq("user_id", userId).order("earned_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const withdrawalsQuery = (userId: string) => ({
  queryKey: ["withdrawals", userId],
  queryFn: async () => {
    const { data, error } = await supabase.from("withdrawal_requests").select("*").eq("user_id", userId).order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const adminWithdrawalsQuery = {
  queryKey: ["withdrawals", "admin"],
  refetchInterval: 30_000,
  queryFn: async () => {
    const { data, error } = await supabase.from("withdrawal_requests").select("*, profiles(display_name)").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
};
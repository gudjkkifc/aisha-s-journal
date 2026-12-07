export const ENTRY_REWARD_KSH = 1;
export const WITHDRAWAL_EMAIL = "shakesian6@gmail.com";

export function kenyaDay(iso: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

function previousDay(day: string) {
  return new Date(new Date(`${day}T12:00:00Z`).getTime() - 86400000).toISOString().slice(0, 10);
}

export function writingStreak(dates: string[], today: string): number {
  const days = new Set(dates.map(kenyaDay));
  let cursor = days.has(today) ? today : previousDay(today);
  let count = 0;
  while (days.has(cursor)) {
    count++;
    cursor = previousDay(cursor);
  }
  return count;
}

export function availableBalance(rewards: { amount: number }[], requests: { amount: number; status: string }[]) {
  return rewards.reduce((sum, r) => sum + r.amount, 0) - requests.filter((r) => r.status === "pending" || r.status === "paid").reduce((sum, r) => sum + r.amount, 0);
}

export function normalizeMpesa(value: string): string | null {
  const digits = value.replace(/[\s+-]/g, "");
  const normalized = /^0[17]\d{8}$/.test(digits) ? `254${digits.slice(1)}` : /^[17]\d{8}$/.test(digits) ? `254${digits}` : digits;
  return /^254[17]\d{8}$/.test(normalized) ? normalized : null;
}

export function withdrawalEmailLink(request: { id: string; amount: number; mpesa_number: string }) {
  const subject = `My journal withdrawal request — KSh ${request.amount}`;
  const body = `Please pay my My journal withdrawal request.\n\nRequest: ${request.id}\nAmount: KSh ${request.amount}\nM-Pesa number: +${request.mpesa_number}\n\nThank you.`;
  return `mailto:${WITHDRAWAL_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
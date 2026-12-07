import { describe, expect, it } from "vitest";
import { availableBalance, ENTRY_REWARD_KSH, kenyaDay, normalizeMpesa, withdrawalEmailLink, writingStreak } from "@/lib/reward-rules";

describe("writing rewards", () => {
  it("earns KSh 1 for each rewarded entry", () => {
    expect(ENTRY_REWARD_KSH).toBe(1);
    expect(availableBalance([{ amount: ENTRY_REWARD_KSH }, { amount: ENTRY_REWARD_KSH }], [])).toBe(2);
  });
  it("reserves pending money and subtracts paid money but releases declined money", () => {
    expect(availableBalance([{ amount: 10 }], [{ amount: 3, status: "pending" }, { amount: 2, status: "paid" }, { amount: 4, status: "declined" }])).toBe(5);
  });
  it("counts consecutive writing days once per day and keeps yesterday's streak", () => {
    const dates = ["2026-12-05T08:00:00Z", "2026-12-06T08:00:00Z", "2026-12-06T09:00:00Z"];
    expect(writingStreak(dates, "2026-12-07")).toBe(2);
    expect(writingStreak(dates, "2026-12-08")).toBe(0);
  });
  it("uses Kenya's midnight for streaks", () => {
    expect(kenyaDay("2026-12-06T21:00:00Z")).toBe("2026-12-07");
  });
  it("accepts Kenyan M-Pesa numbers and rejects invalid numbers", () => {
    expect(normalizeMpesa("0712345678")).toBe("254712345678");
    expect(normalizeMpesa("+254 112 345 678")).toBe("254112345678");
    expect(normalizeMpesa("123")).toBeNull();
  });
  it("addresses withdrawal requests to the requested admin email and includes the M-Pesa number", () => {
    const link = withdrawalEmailLink({ id: "request-1", amount: 1, mpesa_number: "254712345678" });
    expect(link.startsWith("mailto:shakesian6@gmail.com?")).toBe(true);
    expect(decodeURIComponent(link)).toContain("M-Pesa number: +254712345678");
  });
});
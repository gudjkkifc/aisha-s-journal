import { describe, expect, it } from "vitest";
import { countdownParts, lockUntil } from "@/lib/locks";

describe("user locks", () => {
  it("locks for the chosen seconds, minutes, hours or days", () => {
    expect(lockUntil(30, "seconds", 0).getTime()).toBe(30_000);
    expect(lockUntil(5, "minutes", 0).getTime()).toBe(300_000);
    expect(lockUntil(2, "hours", 0).getTime()).toBe(7_200_000);
    expect(lockUntil(1, "days", 0).getTime()).toBe(86_400_000);
  });
  it("rejects zero time", () => {
    expect(() => lockUntil(0, "hours")).toThrow();
  });
  it("shows the clock as days, hours, minutes, seconds", () => {
    expect(countdownParts(90_061_000)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1 });
  });
});

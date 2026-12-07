import { describe, expect, it } from "vitest";

import { DEFAULT_HUE, normalizeHue } from "@/lib/theme";

describe("site colour", () => {
  it("defaults to pink", () => {
    expect(DEFAULT_HUE).toBe(355);
    expect(normalizeHue(undefined)).toBe(355);
  });
  it("keeps any chosen colour on the wheel", () => {
    expect(normalizeHue(400)).toBe(40);
    expect(normalizeHue(-20)).toBe(340);
    expect(normalizeHue("230")).toBe(230);
  });
});

import { describe, expect, it } from "vitest";
import { MAX_VIDEO_BYTES, validateVideo } from "@/lib/journal";

describe("video attachments", () => {
  it("accepts a video up to 50 MB", () => {
    expect(MAX_VIDEO_BYTES).toBe(50 * 1024 * 1024);
    expect(validateVideo({ type: "video/mp4", size: 50 * 1024 * 1024 })).toBeNull();
    expect(validateVideo({ type: "video/mp4", size: 50 * 1024 * 1024 + 1 })).not.toBeNull();
  });
  it("rejects non-video files", () => {
    expect(validateVideo({ type: "image/jpeg", size: 100 })).not.toBeNull();
    expect(validateVideo({ type: "video/webm", size: 100 })).toBeNull();
  });
});
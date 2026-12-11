import { afterEach, describe, expect, it, vi } from "vitest";

import { cancelPush, sendPush } from "@/lib/push.server";

const keys = { appId: "test-app", gatewayKey: "gateway-test", connectionKey: "connection-test" };

afterEach(() => vi.restoreAllMocks());

describe("OneSignal push", () => {
  it("targets a plan reminder to its owner's external ID and scheduled time", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"id":"notification-1"}'));
    const result = await sendPush(keys, {
      title: "Plan reminder", message: "Time for your plan", userIds: ["owner-1"],
      sendAfter: new Date("2026-12-12T09:00:00Z"), url: "https://example.com/calendar",
    });
    expect(result).toBe("notification-1");
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://connector-gateway.lovable.dev/udc_onesignal/notifications?c=push");
    const request = fetchMock.mock.calls[0]?.[1];
    const body = JSON.parse(String(request?.body));
    expect(body.include_aliases).toEqual({ external_id: ["owner-1"] });
    expect(body.included_segments).toBeUndefined();
    expect(body.send_after).toBe("2026-12-12 09:00:00 GMT+0000");
    expect(body.target_channel).toBe("push");
    expect(request?.headers).toEqual({
      Authorization: "Bearer gateway-test",
      "X-Connection-Api-Key": "connection-test",
      "Content-Type": "application/json",
    });
  });

  it("sends announcements to subscribed devices", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"id":"announcement-1"}'));
    await sendPush(keys, { title: "New feature", message: "New feature available" });
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.included_segments).toEqual(["Total Subscriptions"]);
    expect(body.include_aliases).toBeUndefined();
  });

  it("does not claim success without a notification ID", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"id":""}'));
    expect(await sendPush(keys, { title: "Update", message: "Update" })).toBeNull();
  });

  it("surfaces provider rejection even with an HTTP success status", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"errors":["No subscribed devices"]}'));
    await expect(sendPush(keys, { title: "Update", message: "Update" })).rejects.toThrow("No subscribed devices");
  });

  it("surfaces cancellation failures", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("Service unavailable", { status: 503 }));
    await expect(cancelPush(keys, "notification-1")).rejects.toThrow("503");
  });
});

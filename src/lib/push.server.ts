// Server-only: sends phone notifications through OneSignal (used by Median's push add-on).
// Callers read the app and connector credentials from process.env inside their handler.

export type PushKeys = { appId: string; gatewayKey: string; connectionKey: string };

type PushMessage = {
  title: string;
  message: string;
  /** Page to open when the notification is tapped. */
  url?: string;
  /** Only these signed-in users (by account id); omit to send to everyone subscribed. */
  userIds?: string[];
  /** Deliver later instead of now. */
  sendAfter?: Date;
};

const API = "https://connector-gateway.lovable.dev/udc_onesignal";

function authHeaders(keys: PushKeys, includeJson = false): Record<string, string> {
  return {
    Authorization: `Bearer ${keys.gatewayKey}`,
    "X-Connection-Api-Key": keys.connectionKey,
    ...(includeJson ? { "Content-Type": "application/json" } : {}),
  };
}

function oneSignalTime(d: Date) {
  return d.toISOString().replace("T", " ").replace(/\.\d+Z$/, " GMT+0000");
}

/** Returns the scheduled notification id, or null if OneSignal didn't create one. */
export async function sendPush(keys: PushKeys, msg: PushMessage): Promise<string | null> {
  const body: Record<string, unknown> = {
    app_id: keys.appId,
    target_channel: "push",
    headings: { en: msg.title },
    contents: { en: msg.message || msg.title },
  };
  if (msg.userIds?.length) body["include_aliases"] = { external_id: msg.userIds };
  else body["included_segments"] = ["Total Subscriptions"];
  if (msg.url) body["data"] = { targetUrl: msg.url };
  if (msg.sendAfter) body["send_after"] = oneSignalTime(msg.sendAfter);

  const res = await fetch(`${API}/notifications?c=push`, {
    method: "POST",
    headers: authHeaders(keys, true),
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`OneSignal send failed [${res.status}]: ${text}`);
    throw new Error(`OneSignal request failed [${res.status}]: ${text}`);
  }
  try {
    const json = JSON.parse(text) as { id?: string; errors?: unknown };
    if (json.errors && !json.id) {
      console.error(`OneSignal rejected notification: ${text}`);
      throw new Error(`OneSignal couldn't send this notification: ${JSON.stringify(json.errors)}`);
    }
    return json.id || null;
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error("OneSignal returned an unreadable response.");
    throw error;
  }
}

export async function cancelPush(keys: PushKeys, notificationId: string) {
  const res = await fetch(
    `${API}/notifications/${encodeURIComponent(notificationId)}?app_id=${encodeURIComponent(keys.appId)}`,
    { method: "DELETE", headers: authHeaders(keys) },
  );
  if (!res.ok && res.status !== 404) {
    const text = await res.text();
    console.error(`OneSignal cancel failed [${res.status}]: ${text}`);
    throw new Error(`OneSignal cancellation failed [${res.status}]: ${text}`);
  }
}

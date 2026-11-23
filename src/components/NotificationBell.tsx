import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bell, CalendarDays, Megaphone, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/lib/auth";
import { announcementsQuery, SEEN_KEY } from "@/lib/announcements";
import { dayKey, formatEventTime, myEventsQuery, planReminderAt, upcomingEvents } from "@/lib/plans";

const REMINDED_KEY = "journal-onsite-reminded";

/** Pops a phone/computer notification while the site is open, falling back to an on-screen toast. */
function notify(title: string, body: string) {
  toast(title, { description: body });
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, icon: "/favicon.svg" });
    }
  } catch {
    /* some phones only allow notifications from installed apps */
  }
}

export function NotificationBell() {
  const { user } = useAuth();
  const { data: news = [] } = useQuery({ ...announcementsQuery, enabled: !!user, refetchInterval: 60_000 });
  const { data: events = [] } = useQuery({ ...myEventsQuery(user?.id ?? ""), enabled: !!user });
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("unsupported");
  const firstNews = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    setSeenAt(localStorage.getItem(SEEN_KEY));
    if ("Notification" in window) setPerm(Notification.permission);
  }, []);

  // New announcement arrives while the site is open.
  useEffect(() => {
    const newest = news[0];
    if (!newest) return;
    if (firstNews.current === undefined) {
      firstNews.current = newest.id;
      return;
    }
    if (firstNews.current !== newest.id) {
      firstNews.current = newest.id;
      notify(newest.kind === "feature" ? "New feature ✨" : "New update 📣", newest.title);
    }
  }, [news]);

  // Plan reminders fire on-site when their time comes.
  useEffect(() => {
    if (!events.length) return;
    const check = () => {
      const done: string[] = JSON.parse(localStorage.getItem(REMINDED_KEY) ?? "[]");
      const now = Date.now();
      for (const e of events) {
        const at = planReminderAt(e.event_date, e.event_time).getTime();
        if (at <= now && now - at < 6 * 3600_000 && !done.includes(e.id)) {
          done.push(e.id);
          notify("Plan reminder ⏰", `${e.title}${e.event_time ? ` at ${formatEventTime(e.event_time)}` : " today"}`);
        }
      }
      localStorage.setItem(REMINDED_KEY, JSON.stringify(done.slice(-200)));
    };
    check();
    const t = setInterval(check, 30_000);
    return () => clearInterval(t);
  }, [events]);

  const upcoming = useMemo(() => upcomingEvents(events, dayKey(new Date()), 3), [events]);
  const unread = news.filter((a) => !seenAt || a.created_at > seenAt).length;

  function markRead(open: boolean) {
    if (!open || !news[0]) return;
    localStorage.setItem(SEEN_KEY, news[0].created_at);
    setSeenAt(news[0].created_at);
  }

  async function allow() {
    if (!("Notification" in window)) return;
    setPerm(await Notification.requestPermission());
  }

  if (!user) return null;
  return (
    <Popover onOpenChange={markRead}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell />
          {unread > 0 && (
            <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3">
        <p className="font-semibold">Notifications</p>
        {perm === "default" && (
          <Button size="sm" variant="hero" className="w-full" onClick={allow}>
            <Bell /> Allow notifications on this device
          </Button>
        )}
        {perm === "denied" && (
          <p className="text-xs text-muted-foreground">Notifications are blocked in your browser settings. You'll still see them here.</p>
        )}
        {upcoming.map((e) => (
          <Link key={e.id} to="/calendar" className="flex gap-2 rounded-md p-2 text-sm hover:bg-secondary">
            <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
            <span>
              <span className="font-medium">{e.title}</span>
              <span className="block text-xs text-muted-foreground">
                {new Date(e.event_date + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                {e.event_time ? ` · ${formatEventTime(e.event_time)}` : ""}
              </span>
            </span>
          </Link>
        ))}
        {news.slice(0, 5).map((a) => {
          const Icon = a.kind === "feature" ? Sparkles : Megaphone;
          return (
            <div key={a.id} className="flex gap-2 rounded-md p-2 text-sm">
              <Icon className="h-4 w-4 shrink-0 text-primary" />
              <span>
                <span className="font-medium">{a.title}</span>
                {a.body && <span className="block text-xs text-muted-foreground">{a.body}</span>}
              </span>
            </div>
          );
        })}
        {!upcoming.length && !news.length && <p className="text-sm text-muted-foreground">Nothing new yet 🩷</p>}
      </PopoverContent>
    </Popover>
  );
}

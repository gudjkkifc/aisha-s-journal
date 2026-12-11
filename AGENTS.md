<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Data access goes through the browser Supabase client with RLS as the guard (entries, profiles, storage); why: entry privacy is enforced in the database, not in UI code.
- Admin status lives only in `public.user_roles` and is checked with `has_role()`; why: prevents privilege escalation via editable profile data.
- Photos, videos, voice notes and avatars live in the private `journal-media` bucket under `<user_id>/...` and are shown via signed URLs; why: storage policies key on the first folder segment.
- Signed-in pages live under `src/routes/_authenticated/`; auth state comes from the single `AuthProvider` in `src/lib/auth.tsx`; why: one auth listener, one gate.
- Admin account deletion runs in a `requireSupabaseAuth` server function that checks `has_role()` before using the service-role client; why: deleting logins needs admin auth APIs that must never reach the browser.
- Site colour is one `--hue` CSS variable on `<html>` that every theme token derives from, saved per user on `profiles.theme_hue`; why: one value re-tints the whole design system.

- Entry videos use a separate video_paths array and the shared private media upload/signing helpers; why: videos retain the same writer/admin privacy and deletion lifecycle as photos.
- UserAvatar supports an opt-in full-picture dialog on admin surfaces; why: profile inspection reuses signed private URLs without changing ordinary avatar controls.
- OneSignal calls use the linked connector gateway from server functions; sends count as accepted only when its response contains a notification ID, and cancellation is scoped to the caller's own plan; why: keep provider credentials server-side, avoid false delivery claims and cancelling another user's reminders.

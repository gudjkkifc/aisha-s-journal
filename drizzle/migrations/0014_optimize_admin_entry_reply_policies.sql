DROP POLICY "Writer or admins can read entry replies" ON public.admin_entry_replies;
CREATE POLICY "Writer or admins can read entry replies"
  ON public.admin_entry_replies
  FOR SELECT TO authenticated
  USING (
    (select public.has_role((select auth.uid()), 'admin'::public.app_role))
    OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role))
    OR EXISTS (
      SELECT 1 FROM public.entries e
      WHERE e.id = entry_id AND e.user_id = (select auth.uid())
    )
  );
DROP POLICY "Admins can add entry replies" ON public.admin_entry_replies;
CREATE POLICY "Admins can add entry replies"
  ON public.admin_entry_replies
  FOR INSERT TO authenticated
  WITH CHECK (
    admin_id = (select auth.uid())
    AND (
      (select public.has_role((select auth.uid()), 'admin'::public.app_role))
      OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role))
    )
  );
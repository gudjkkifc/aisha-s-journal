CREATE TABLE public.admin_entry_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid NOT NULL REFERENCES public.entries(id) ON DELETE CASCADE,
  admin_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_entry_replies_entry_created_idx
  ON public.admin_entry_replies (entry_id, created_at, id);
GRANT SELECT, INSERT ON public.admin_entry_replies TO authenticated;
GRANT ALL ON public.admin_entry_replies TO service_role;
ALTER TABLE public.admin_entry_replies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Writer or admins can read entry replies"
  ON public.admin_entry_replies
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.entries e
      WHERE e.id = entry_id AND e.user_id = auth.uid()
    )
  );
CREATE POLICY "Admins can add entry replies"
  ON public.admin_entry_replies
  FOR INSERT TO authenticated
  WITH CHECK (
    admin_id = auth.uid()
    AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
    )
  );
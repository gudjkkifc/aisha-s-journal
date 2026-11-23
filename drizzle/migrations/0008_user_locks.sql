CREATE TABLE public.user_locks (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  locked_until timestamptz NOT NULL,
  reason text NOT NULL DEFAULT '',
  appeal text,
  appeal_at timestamptz,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_locks TO authenticated;
GRANT ALL ON public.user_locks TO service_role;
ALTER TABLE public.user_locks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own lock or admin read" ON public.user_locks FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin insert locks" ON public.user_locks FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin update locks" ON public.user_locks FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin delete locks" ON public.user_locks FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.submit_lock_appeal(_text text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF length(trim(coalesce(_text,''))) = 0 OR length(_text) > 2000 THEN
    RAISE EXCEPTION 'Message must be 1-2000 characters';
  END IF;
  UPDATE public.user_locks SET appeal = trim(_text), appeal_at = now()
  WHERE user_id = auth.uid() AND locked_until > now();
END $$;
REVOKE ALL ON FUNCTION public.submit_lock_appeal(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_lock_appeal(text) TO authenticated;
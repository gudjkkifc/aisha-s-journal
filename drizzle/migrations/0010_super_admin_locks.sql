INSERT INTO public.user_roles (user_id, role)
SELECT id, 'super_admin'::public.app_role FROM auth.users WHERE lower(email) = 'shakesian64@gmail.com'
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.can_lock(_actor uuid, _target uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _actor <> _target
    AND NOT public.has_role(_target, 'super_admin')
    AND (
      public.has_role(_actor, 'super_admin')
      OR (public.has_role(_actor, 'admin') AND NOT public.has_role(_target, 'admin'))
    )
$$;

DROP POLICY IF EXISTS "Admin insert locks" ON public.user_locks;
DROP POLICY IF EXISTS "Admin update locks" ON public.user_locks;
DROP POLICY IF EXISTS "Admin delete locks" ON public.user_locks;
CREATE POLICY "Lockers insert locks" ON public.user_locks FOR INSERT TO authenticated
  WITH CHECK (public.can_lock(auth.uid(), user_id));
CREATE POLICY "Lockers update locks" ON public.user_locks FOR UPDATE TO authenticated
  USING (public.can_lock(auth.uid(), user_id)) WITH CHECK (public.can_lock(auth.uid(), user_id));
CREATE POLICY "Lockers delete locks" ON public.user_locks FOR DELETE TO authenticated
  USING (public.can_lock(auth.uid(), user_id));

-- Keep the super admin role on sign-up too.
CREATE OR REPLACE FUNCTION public.grant_super_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lower(NEW.email) = 'shakesian64@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'super_admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS on_auth_user_super_admin ON auth.users;
CREATE TRIGGER on_auth_user_super_admin AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.grant_super_admin();
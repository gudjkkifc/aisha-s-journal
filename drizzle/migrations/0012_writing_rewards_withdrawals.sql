CREATE TABLE public.entry_rewards (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 entry_id uuid NOT NULL UNIQUE,
 amount integer NOT NULL DEFAULT 1 CHECK (amount = 1),
 earned_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.entry_rewards TO authenticated;
GRANT ALL ON public.entry_rewards TO service_role;
ALTER TABLE public.entry_rewards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner or admin reads rewards" ON public.entry_rewards FOR SELECT TO authenticated USING (auth.uid()=user_id OR public.has_role(auth.uid(),'admin'));
CREATE TABLE public.withdrawal_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 amount integer NOT NULL CHECK (amount > 0),
 mpesa_number text NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','declined')),
 created_at timestamptz NOT NULL DEFAULT now(),
 reviewed_at timestamptz,
 reviewed_by uuid,
 payment_reference text NOT NULL DEFAULT ''
);
GRANT SELECT ON public.withdrawal_requests TO authenticated;
GRANT ALL ON public.withdrawal_requests TO service_role;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner or admin reads withdrawals" ON public.withdrawal_requests FOR SELECT TO authenticated USING (auth.uid()=user_id OR public.has_role(auth.uid(),'admin'));
CREATE FUNCTION public.award_typed_entry() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF length(btrim(NEW.body)) > 0 THEN
  INSERT INTO public.entry_rewards(user_id,entry_id) VALUES(NEW.user_id,NEW.id) ON CONFLICT(entry_id) DO NOTHING;
 END IF;
 RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.award_typed_entry() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER reward_typed_entry AFTER INSERT OR UPDATE OF body ON public.entries FOR EACH ROW EXECUTE FUNCTION public.award_typed_entry();
CREATE FUNCTION public.request_withdrawal(_amount integer,_mpesa text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _user uuid := auth.uid(); _balance bigint; _id uuid;
BEGIN
 IF _user IS NULL THEN RAISE EXCEPTION 'Sign in to request a withdrawal'; END IF;
 IF _amount IS NULL OR _amount < 1 THEN RAISE EXCEPTION 'Enter a positive whole-shilling amount'; END IF;
 IF _mpesa IS NULL OR _mpesa !~ '^254[17][0-9]{8}$' THEN RAISE EXCEPTION 'Enter a valid Kenyan M-Pesa number'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user::text,0));
 SELECT COALESCE((SELECT sum(amount) FROM public.entry_rewards WHERE user_id=_user),0)-COALESCE((SELECT sum(amount) FROM public.withdrawal_requests WHERE user_id=_user AND status IN ('pending','paid')),0) INTO _balance;
 IF _amount > _balance THEN RAISE EXCEPTION 'Amount exceeds your available balance'; END IF;
 INSERT INTO public.withdrawal_requests(user_id,amount,mpesa_number) VALUES(_user,_amount,_mpesa) RETURNING id INTO _id;
 RETURN _id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.request_withdrawal(integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.request_withdrawal(integer,text) TO authenticated;
CREATE FUNCTION public.review_withdrawal(_id uuid,_status text,_reference text DEFAULT '') RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _target uuid;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin only'; END IF;
 IF _status IS NULL OR _status NOT IN ('paid','declined') THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 IF _status='paid' AND length(btrim(COALESCE(_reference,'')))=0 THEN RAISE EXCEPTION 'Enter the M-Pesa transaction reference after paying'; END IF;
 SELECT user_id INTO _target FROM public.withdrawal_requests WHERE id=_id;
 IF _target IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_target::text,0));
 UPDATE public.withdrawal_requests SET status=_status, reviewed_at=now(), reviewed_by=auth.uid(), payment_reference=btrim(COALESCE(_reference,'')) WHERE id=_id AND status='pending';
 IF NOT FOUND THEN RAISE EXCEPTION 'This request was already reviewed'; END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.review_withdrawal(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.review_withdrawal(uuid,text,text) TO authenticated;
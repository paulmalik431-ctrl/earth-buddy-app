
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- RPC: store hashed OTP
CREATE OR REPLACE FUNCTION public.set_phone_otp(
  p_user_id uuid,
  p_phone text,
  p_code text,
  p_expires_at timestamptz
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  INSERT INTO public.phone_verifications (user_id, phone_e164, verification_code, expires_at, attempts, updated_at)
  VALUES (p_user_id, p_phone, extensions.crypt(p_code, extensions.gen_salt('bf', 8)), p_expires_at, 0, now())
  ON CONFLICT (user_id) DO UPDATE SET
    phone_e164 = EXCLUDED.phone_e164,
    verification_code = EXCLUDED.verification_code,
    expires_at = EXCLUDED.expires_at,
    attempts = 0,
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.set_phone_otp(uuid, text, text, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_phone_otp(uuid, text, text, timestamptz) TO service_role;

-- RPC: verify OTP using constant-time crypt comparison
CREATE OR REPLACE FUNCTION public.verify_phone_otp(
  p_user_id uuid,
  p_phone text,
  p_code text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_row record;
BEGIN
  SELECT phone_e164, verification_code, expires_at, attempts
  INTO v_row
  FROM public.phone_verifications
  WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'no_pending');
  END IF;

  IF v_row.phone_e164 <> p_phone THEN
    RETURN jsonb_build_object('ok', false, 'error', 'phone_mismatch');
  END IF;

  IF now() > v_row.expires_at THEN
    RETURN jsonb_build_object('ok', false, 'error', 'expired');
  END IF;

  IF extensions.crypt(p_code, v_row.verification_code) <> v_row.verification_code THEN
    UPDATE public.phone_verifications
       SET attempts = COALESCE(attempts, 0) + 1, updated_at = now()
     WHERE user_id = p_user_id;
    RETURN jsonb_build_object('ok', false, 'error', 'invalid');
  END IF;

  DELETE FROM public.phone_verifications WHERE user_id = p_user_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.verify_phone_otp(uuid, text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_phone_otp(uuid, text, text) TO service_role;

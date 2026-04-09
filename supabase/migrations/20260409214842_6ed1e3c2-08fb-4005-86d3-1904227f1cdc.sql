CREATE OR REPLACE FUNCTION public.enforce_role_assignment()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Allow service_role context
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Allow postgres owner or supabase_admin context
  IF session_user = 'postgres' OR current_setting('role', true) = 'supabase_admin' THEN
    RETURN NEW;
  END IF;

  -- Allow supabase_auth_admin (used by Supabase Auth during signup triggers)
  IF session_user = 'supabase_auth_admin' THEN
    RETURN NEW;
  END IF;

  -- Allow authenticated admins
  IF has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;
  
  RAISE EXCEPTION 'Only admins or system processes can assign roles';
END;
$function$;
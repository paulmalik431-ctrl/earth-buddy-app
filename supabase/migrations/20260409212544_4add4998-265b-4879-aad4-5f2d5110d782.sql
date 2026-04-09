
CREATE OR REPLACE FUNCTION public.enforce_role_assignment()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Allow if called by service_role (includes triggers fired from auth.users inserts)
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Allow if called within a SECURITY DEFINER context (e.g. handle_new_user_role trigger)
  IF session_user = 'postgres' OR current_setting('role', true) = 'supabase_admin' THEN
    RETURN NEW;
  END IF;
  
  IF has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;
  
  RAISE EXCEPTION 'Only admins or system processes can assign roles';
END;
$function$;

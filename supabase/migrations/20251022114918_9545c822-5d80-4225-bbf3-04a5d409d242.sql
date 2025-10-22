-- Update the trigger function to properly handle first_name and last_name from signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name, full_name, avatar_url, username)
  VALUES (
    new.id,
    -- Extract first_name from metadata or use email username as fallback
    COALESCE(
      new.raw_user_meta_data->>'first_name',
      new.raw_user_meta_data->>'firstName',
      split_part(new.email, '@', 1)
    ),
    -- Extract last_name from metadata
    COALESCE(
      new.raw_user_meta_data->>'last_name',
      new.raw_user_meta_data->>'lastName'
    ),
    -- Build full_name from first + last or use provided full_name
    COALESCE(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'fullName',
      TRIM(
        CONCAT(
          COALESCE(new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'firstName', ''),
          ' ',
          COALESCE(new.raw_user_meta_data->>'last_name', new.raw_user_meta_data->>'lastName', '')
        )
      )
    ),
    new.raw_user_meta_data->>'avatar_url',
    COALESCE(
      new.raw_user_meta_data->>'username',
      split_part(new.email, '@', 1)
    )
  );
  RETURN new;
END;
$$;
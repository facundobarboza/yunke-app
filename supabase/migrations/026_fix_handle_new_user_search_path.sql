-- =============================================================================
-- MIGRATION: Fix sign-up trigger (schema-qualified profiles insert)
-- =============================================================================
-- Sign-up failed with "Database error saving new user". The trigger on
-- auth.users runs as supabase_auth_admin, whose search_path is `auth`, and
-- handle_new_user() inserted into an unqualified `profiles` table, which
-- resolved to the non-existent auth.profiles.
--
-- Same behavior as the live function (COALESCE to ''), now with a fixed empty
-- search_path and a schema-qualified table.
--
-- Aplicar manualmente en el SQL Editor de Supabase Dashboard o via CLI --linked
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, nombre, apellido)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nombre', ''),
    COALESCE(NEW.raw_user_meta_data->>'apellido', '')
  );
  RETURN NEW;
END;
$$;

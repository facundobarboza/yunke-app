-- =============================================================================
-- MIGRATION: In-app account deletion
-- =============================================================================
-- Required by App Store guideline 5.1.1(v) and Google Play's account deletion
-- policy.
--
-- 1. Audit columns that point at a user must not block the deletion. The
--    history is kept and only the author is cleared (ON DELETE SET NULL):
--      - asistencias.created_by -> profiles(id)
--      - user_roles.assigned_by -> auth.users(id)
--    The constraints are looked up by column, not by name, because the live
--    database may have been created from different setup scripts.
-- 2. delete_own_account(): lets an authenticated user delete their own auth
--    user. profiles and user_roles rows cascade with it. If any other foreign
--    key still blocks the delete, the whole statement fails and nothing is
--    removed.
--    Admin accounts (any role with the 'ver_admin' permission, the same rule
--    the app uses for isAdmin) cannot delete themselves from the app.
--    public.has_permission() is not reused because it has no fixed
--    search_path and would not resolve its tables under search_path = ''.
--
-- The avatar file in storage is removed by the app before calling the RPC.
--
-- Aplicar manualmente en el SQL Editor de Supabase Dashboard o via CLI --linked
-- =============================================================================

DO $$
DECLARE
  fk RECORD;
BEGIN
  FOR fk IN
    SELECT c.conname, c.conrelid::regclass AS tbl
    FROM pg_constraint c
    JOIN pg_attribute a
      ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
    WHERE c.contype = 'f'
      AND (
        (c.conrelid = 'public.asistencias'::regclass AND a.attname = 'created_by')
        OR (c.conrelid = 'public.user_roles'::regclass AND a.attname = 'assigned_by')
      )
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', fk.tbl, fk.conname);
  END LOOP;
END $$;

ALTER TABLE public.asistencias
  ADD CONSTRAINT asistencias_created_by_fkey
  FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_assigned_by_fkey
  FOREIGN KEY (assigned_by) REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON rp.role_id = ur.role_id
    JOIN public.permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = current_user_id
      AND p.code = 'ver_admin'
  ) THEN
    RAISE EXCEPTION 'Admin accounts cannot be deleted from the app'
      USING ERRCODE = '42501';
  END IF;

  DELETE FROM auth.users WHERE id = current_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;

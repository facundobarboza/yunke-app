-- =============================================================================
-- MIGRATION: Restaurar policies RLS de las tablas RBAC
-- =============================================================================
-- fix_enable_rls_all_tables.sql habilita RLS en todas las tablas de public y
-- APP_TABLES_RLS.sql asume que las policies de 009 ya existen. En la base no
-- existían: roles, permissions, role_permissions y user_roles quedaron con RLS
-- activo y 0 policies, por lo que la app las veía vacías (los permisos del
-- usuario seguían funcionando porque se leen con RPCs SECURITY DEFINER).
--
-- Recrea exactamente las policies de 009. Es idempotente y transaccional.
-- Aplicada manualmente en el SQL Editor de Supabase el 2026-12-02.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- ROLES
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Roles select for authenticated" ON roles;
CREATE POLICY "Roles select for authenticated" ON roles
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Roles insert for gestionar_roles" ON roles;
CREATE POLICY "Roles insert for gestionar_roles" ON roles
  FOR INSERT WITH CHECK (has_permission(auth.uid(), 'gestionar_roles'));

DROP POLICY IF EXISTS "Roles update for gestionar_roles" ON roles;
CREATE POLICY "Roles update for gestionar_roles" ON roles
  FOR UPDATE USING (has_permission(auth.uid(), 'gestionar_roles'));

DROP POLICY IF EXISTS "Roles delete for gestionar_roles" ON roles;
CREATE POLICY "Roles delete for gestionar_roles" ON roles
  FOR DELETE USING (has_permission(auth.uid(), 'gestionar_roles'));

-- ---------------------------------------------------------------------------
-- PERMISSIONS
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Permissions select for authenticated" ON permissions;
CREATE POLICY "Permissions select for authenticated" ON permissions
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Permissions insert for gestionar_permisos" ON permissions;
CREATE POLICY "Permissions insert for gestionar_permisos" ON permissions
  FOR INSERT WITH CHECK (has_permission(auth.uid(), 'gestionar_permisos'));

DROP POLICY IF EXISTS "Permissions update for gestionar_permisos" ON permissions;
CREATE POLICY "Permissions update for gestionar_permisos" ON permissions
  FOR UPDATE USING (has_permission(auth.uid(), 'gestionar_permisos'));

DROP POLICY IF EXISTS "Permissions delete for gestionar_permisos" ON permissions;
CREATE POLICY "Permissions delete for gestionar_permisos" ON permissions
  FOR DELETE USING (has_permission(auth.uid(), 'gestionar_permisos'));

-- ---------------------------------------------------------------------------
-- ROLE_PERMISSIONS
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Role permissions select for gestionar_roles" ON role_permissions;
CREATE POLICY "Role permissions select for gestionar_roles" ON role_permissions
  FOR SELECT USING (has_permission(auth.uid(), 'gestionar_roles'));

DROP POLICY IF EXISTS "Role permissions insert for gestionar_roles" ON role_permissions;
CREATE POLICY "Role permissions insert for gestionar_roles" ON role_permissions
  FOR INSERT WITH CHECK (has_permission(auth.uid(), 'gestionar_roles'));

DROP POLICY IF EXISTS "Role permissions update for gestionar_roles" ON role_permissions;
CREATE POLICY "Role permissions update for gestionar_roles" ON role_permissions
  FOR UPDATE USING (has_permission(auth.uid(), 'gestionar_roles'));

DROP POLICY IF EXISTS "Role permissions delete for gestionar_roles" ON role_permissions;
CREATE POLICY "Role permissions delete for gestionar_roles" ON role_permissions
  FOR DELETE USING (has_permission(auth.uid(), 'gestionar_roles'));

-- ---------------------------------------------------------------------------
-- USER_ROLES
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "User roles select for gestionar_roles" ON user_roles;
CREATE POLICY "User roles select for gestionar_roles" ON user_roles
  FOR SELECT USING (has_permission(auth.uid(), 'gestionar_roles'));

DROP POLICY IF EXISTS "User roles insert for gestionar_roles" ON user_roles;
CREATE POLICY "User roles insert for gestionar_roles" ON user_roles
  FOR INSERT WITH CHECK (has_permission(auth.uid(), 'gestionar_roles'));

DROP POLICY IF EXISTS "User roles update for gestionar_roles" ON user_roles;
CREATE POLICY "User roles update for gestionar_roles" ON user_roles
  FOR UPDATE USING (has_permission(auth.uid(), 'gestionar_roles'));

DROP POLICY IF EXISTS "User roles delete for gestionar_roles" ON user_roles;
CREATE POLICY "User roles delete for gestionar_roles" ON user_roles
  FOR DELETE USING (has_permission(auth.uid(), 'gestionar_roles'));

COMMIT;

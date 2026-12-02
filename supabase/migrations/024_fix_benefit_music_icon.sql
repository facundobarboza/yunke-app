-- =============================================================================
-- MIGRATION: Corregir nombre de ícono de música en beneficios
-- =============================================================================
-- El selector de íconos del formulario de beneficios ofrecía
-- 'music-note-outline', que no existe en Ionicons (el nombre correcto es
-- 'musical-note-outline'). Los beneficios guardados con ese valor se
-- mostraban sin ícono.
--
-- Aplicar manualmente en el SQL Editor de Supabase Dashboard o via CLI --linked
-- =============================================================================

UPDATE beneficios
SET icono = 'musical-note-outline'
WHERE icono = 'music-note-outline';

-- =============================================================================
-- BYLO — Migración 0002: agregar type a services
-- =============================================================================
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- =============================================================================

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'service'
  CHECK (type IN ('service', 'product'));

COMMENT ON COLUMN public.services.type IS 'Tipo de ítem: service (tiene duración) o product (solo precio)';

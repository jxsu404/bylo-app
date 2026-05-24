-- Personalización del negocio: descripción y foto de perfil
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS profile_photo_url TEXT;

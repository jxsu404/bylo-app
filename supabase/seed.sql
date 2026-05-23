-- =============================================================================
-- BYLO — Seed data para desarrollo
-- =============================================================================
-- Ejecutar SOLO después de haber creado al menos un usuario en Supabase Auth.
-- Reemplazar el owner_id por el UUID real del usuario de prueba.
-- =============================================================================

-- Reemplaza este UUID con el del usuario de prueba (Supabase Auth → Users)
-- \set test_owner '00000000-0000-0000-0000-000000000000'

-- insert into public.businesses (owner_id, name, slug, whatsapp_phone, country, bot_active, custom_instructions)
-- values (
--   :'test_owner',
--   'Barbería Don Pepe',
--   'donpepe',
--   '+50688880000',
--   'CR',
--   true,
--   'Atender en tono amigable y casual. Nunca dar descuentos sin consultar.'
-- );

-- Una vez creada la barbería, insertar servicios:
-- insert into public.services (business_id, name, price, duration_minutes, description)
-- select id, 'Corte clásico', 8000, 30, 'Corte tradicional con tijera y máquina' from public.businesses where slug = 'donpepe'
-- union all select id, 'Corte + barba', 12000, 45, 'Corte completo con arreglo de barba' from public.businesses where slug = 'donpepe'
-- union all select id, 'Degradé', 9000, 35, 'Corte estilo fade' from public.businesses where slug = 'donpepe'
-- union all select id, 'Diseño de barba', 7000, 25, 'Solo barba con perfilado' from public.businesses where slug = 'donpepe';

-- Horarios L-V 9-19, S 9-15, D cerrado:
-- insert into public.business_hours (business_id, day_of_week, open_time, close_time, is_closed)
-- select id, 0, '09:00', '19:00', false from public.businesses where slug = 'donpepe'
-- union all select id, 1, '09:00', '19:00', false from public.businesses where slug = 'donpepe'
-- union all select id, 2, '09:00', '19:00', false from public.businesses where slug = 'donpepe'
-- union all select id, 3, '09:00', '19:00', false from public.businesses where slug = 'donpepe'
-- union all select id, 4, '09:00', '19:00', false from public.businesses where slug = 'donpepe'
-- union all select id, 5, '09:00', '15:00', false from public.businesses where slug = 'donpepe'
-- union all select id, 6, null, null, true from public.businesses where slug = 'donpepe';

-- FAQs de ejemplo:
-- insert into public.faqs (business_id, question, answer, order_index)
-- select id, '¿Aceptan tarjeta?', 'Sí, aceptamos tarjeta y SINPE Móvil.', 1 from public.businesses where slug = 'donpepe'
-- union all select id, '¿Atienden niños?', 'Sí, atendemos a partir de los 5 años.', 2 from public.businesses where slug = 'donpepe';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { slugify } from '@/lib/utils';

const ServiceSchema = z.object({
  name: z.string().min(1).max(80),
  price: z.number().min(0),
  duration_minutes: z.number().min(0).max(480).optional(),
  description: z.string().optional(),
  type: z.enum(['service', 'product']).default('service'),
});

const HourSchema = z.object({
  day_of_week: z.number().min(0).max(6),
  open_time: z.string().nullable(),
  close_time: z.string().nullable(),
  is_closed: z.boolean(),
});

const OnboardingSchema = z.object({
  name: z.string().min(2).max(100),
  whatsapp_phone: z.string().min(8).max(20),
  country: z.string().default('CR'),
  services: z.array(ServiceSchema).min(1),
  hours: z.array(HourSchema).length(7),
});

export async function POST(request: NextRequest) {
  const supabase = createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = OnboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'invalid input', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { name, whatsapp_phone, country, services, hours } = parsed.data;

  // Generar slug único (agregar sufijo si ya existe)
  let slug = slugify(name);
  const { data: existing } = await supabase
    .from('businesses')
    .select('slug')
    .eq('slug', slug)
    .maybeSingle();

  if (existing) {
    slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  // 1. Crear el negocio
  const { data: business, error: bizError } = await supabase
    .from('businesses')
    .insert({
      owner_id: user.id,
      name,
      slug,
      whatsapp_phone,
      country,
      bot_active: false,
    })
    .select()
    .single();

  if (bizError || !business) {
    return NextResponse.json({ error: bizError?.message ?? 'error creating business' }, { status: 500 });
  }

  // 2. Crear servicios
  const { error: servicesError } = await supabase
    .from('services')
    .insert(
      services.map((s) => ({
        business_id: business.id,
        name: s.name,
        price: s.price,
        duration_minutes: s.type === 'product' ? 0 : (s.duration_minutes ?? 30),
        description: s.description ?? null,
        active: true,
        type: s.type,
      }))
    );

  if (servicesError) {
    // Rollback manual: borrar el negocio
    await supabase.from('businesses').delete().eq('id', business.id);
    return NextResponse.json({ error: servicesError.message }, { status: 500 });
  }

  // 3. Crear horarios
  const { error: hoursError } = await supabase
    .from('business_hours')
    .insert(
      hours.map((h) => ({
        business_id: business.id,
        day_of_week: h.day_of_week,
        open_time: h.is_closed ? null : h.open_time,
        close_time: h.is_closed ? null : h.close_time,
        is_closed: h.is_closed,
      }))
    );

  if (hoursError) {
    await supabase.from('businesses').delete().eq('id', business.id);
    return NextResponse.json({ error: hoursError.message }, { status: 500 });
  }

  return NextResponse.json({ business }, { status: 201 });
}

import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

async function getBusiness(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from('businesses')
    .select('*')
    .eq('owner_id', userId)
    .maybeSingle();
  return data;
}

// GET — cargar todo
export async function GET() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const admin = createAdminClient();
  const business = await getBusiness(user.id);
  if (!business) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const [{ data: services }, { data: hours }, { data: faqs }] = await Promise.all([
    admin.from('services').select('*').eq('business_id', business.id).order('created_at'),
    admin.from('business_hours').select('*').eq('business_id', business.id).order('day_of_week'),
    admin.from('faqs').select('*').eq('business_id', business.id).order('order_index'),
  ]);

  return NextResponse.json({ business, services: services ?? [], hours: hours ?? [], faqs: faqs ?? [] });
}

// PATCH — actualizar negocio
export async function PATCH(request: NextRequest) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const admin = createAdminClient();
  const business = await getBusiness(user.id);
  if (!business) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const body = await request.json();
  const allowed = ['name', 'whatsapp_phone', 'country', 'custom_instructions'];
  const update: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) update[key] = body[key];
  }

  const { data, error } = await admin
    .from('businesses')
    .update(update)
    .eq('id', business.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ business: data });
}

import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

async function getBusiness(userId: string) {
  return (await createAdminClient().from('businesses').select('id').eq('owner_id', userId).maybeSingle()).data;
}

// POST — crear servicio/producto
export async function POST(request: NextRequest) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const business = await getBusiness(user.id);
  if (!business) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const body = await request.json();
  const admin = createAdminClient();

  const { data, error } = await admin
    .from('services')
    .insert({
      business_id: business.id,
      name: body.name,
      price: Number(body.price),
      duration_minutes: body.type === 'product' ? 0 : Number(body.duration_minutes ?? 0),
      description: body.description ?? null,
      type: body.type ?? 'service',
      active: true,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ service: data });
}

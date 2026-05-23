import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

async function getBusiness(userId: string) {
  return (await createAdminClient().from('businesses').select('id').eq('owner_id', userId).maybeSingle()).data;
}

// PATCH — editar
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const business = await getBusiness(user.id);
  if (!business) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const body = await request.json();
  const admin = createAdminClient();

  const { data, error } = await admin
    .from('services')
    .update({
      name: body.name,
      price: Number(body.price),
      duration_minutes: body.type === 'product' ? 0 : Number(body.duration_minutes ?? 0),
      description: body.description ?? null,
      active: body.active ?? true,
      type: body.type,
    })
    .eq('id', params.id)
    .eq('business_id', business.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ service: data });
}

// DELETE — eliminar
export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const business = await getBusiness(user.id);
  if (!business) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const admin = createAdminClient();
  const { error } = await admin
    .from('services')
    .delete()
    .eq('id', params.id)
    .eq('business_id', business.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

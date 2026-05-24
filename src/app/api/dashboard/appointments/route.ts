import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const admin = createAdminClient();

  const { data: business } = await admin
    .from('businesses')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle();

  if (!business) return NextResponse.json({ appointments: [] });

  const { data: appointments } = await admin
    .from('appointments')
    .select('*, customers(id, name, phone)')
    .eq('business_id', business.id)
    .order('scheduled_at', { ascending: true });

  return NextResponse.json({ appointments: appointments ?? [] });
}

export async function PATCH(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const admin = createAdminClient();
  const { data: business } = await admin
    .from('businesses')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle();

  if (!business) return NextResponse.json({ error: 'business not found' }, { status: 404 });

  const { id, status } = await request.json();
  if (!id || !status) return NextResponse.json({ error: 'missing fields' }, { status: 400 });

  const { error } = await admin
    .from('appointments')
    .update({ status })
    .eq('id', id)
    .eq('business_id', business.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}

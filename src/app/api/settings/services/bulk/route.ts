import { NextRequest, NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const admin = createAdminClient();
  const { data: business } = await admin
    .from('businesses')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle();

  if (!business) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const { services } = await request.json();
  if (!Array.isArray(services) || services.length === 0) {
    return NextResponse.json({ error: 'no services' }, { status: 400 });
  }

  const toInsert = services.map((s: {
    name: string;
    price: number;
    duration_minutes?: number;
    description?: string | null;
    type?: 'service' | 'product';
  }) => ({
    business_id: business.id,
    name: String(s.name).trim(),
    price: Number(s.price) || 0,
    duration_minutes: Number(s.duration_minutes) || 30,
    description: s.description ? String(s.description).trim() : null,
    type: s.type === 'product' ? 'product' : 'service',
    active: true,
  }));

  const { data, error } = await admin
    .from('services')
    .insert(toInsert)
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ services: data, count: data.length });
}

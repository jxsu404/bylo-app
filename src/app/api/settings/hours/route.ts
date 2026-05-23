import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

async function getBusiness(userId: string) {
  return (await createAdminClient().from('businesses').select('id').eq('owner_id', userId).maybeSingle()).data;
}

// PUT — reemplazar todos los horarios
export async function PUT(request: NextRequest) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const business = await getBusiness(user.id);
  if (!business) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const { hours } = await request.json() as {
    hours: { day_of_week: number; is_closed: boolean; open_time: string | null; close_time: string | null }[]
  };

  const admin = createAdminClient();

  // Upsert por día
  const upsertData = hours.map((h) => ({
    business_id: business.id,
    day_of_week: h.day_of_week,
    is_closed: h.is_closed,
    open_time: h.is_closed ? null : h.open_time,
    close_time: h.is_closed ? null : h.close_time,
  }));

  const { error } = await admin
    .from('business_hours')
    .upsert(upsertData, { onConflict: 'business_id,day_of_week' });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

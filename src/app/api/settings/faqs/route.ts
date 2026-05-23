import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

async function getBusiness(userId: string) {
  return (await createAdminClient().from('businesses').select('id').eq('owner_id', userId).maybeSingle()).data;
}

export async function POST(request: NextRequest) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const business = await getBusiness(user.id);
  if (!business) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const { question, answer } = await request.json();
  const admin = createAdminClient();

  const { count } = await admin.from('faqs').select('*', { count: 'exact', head: true }).eq('business_id', business.id);

  const { data, error } = await admin.from('faqs').insert({
    business_id: business.id,
    question,
    answer,
    order_index: (count ?? 0),
  }).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ faq: data });
}

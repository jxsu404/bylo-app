import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Autenticar
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const admin = createAdminClient();

  // Verificar que el usuario es dueño del negocio de esta conversación
  const { data: conv } = await admin
    .from('conversations')
    .select('id, status, business_id, businesses(owner_id), customers(name, phone)')
    .eq('id', params.id)
    .single();

  if (!conv) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const biz = Array.isArray(conv.businesses) ? conv.businesses[0] : conv.businesses;
  if (biz?.owner_id !== user.id) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const { data: messages } = await admin
    .from('messages')
    .select('id, role, content, created_at')
    .eq('conversation_id', params.id)
    .order('created_at', { ascending: true });

  return NextResponse.json({
    messages: messages ?? [],
    status: conv.status,
    customer: Array.isArray(conv.customers) ? conv.customers[0] : conv.customers,
  });
}

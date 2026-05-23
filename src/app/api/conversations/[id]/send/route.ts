import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { createClient } from '@/lib/supabase/server';
import { sendMessage } from '@/lib/whatsapp/service';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Autenticar al usuario
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { text } = await request.json();
  if (!text?.trim()) return NextResponse.json({ error: 'empty text' }, { status: 400 });

  const admin = createAdminClient();

  // Obtener la conversación con datos del cliente y negocio
  const { data: conv } = await admin
    .from('conversations')
    .select('id, status, business_id, customers(phone), businesses(owner_id, kapso_account_id)')
    .eq('id', params.id)
    .single();

  if (!conv) return NextResponse.json({ error: 'not found' }, { status: 404 });

  // Verificar que el usuario es dueño del negocio
  const biz = Array.isArray(conv.businesses) ? conv.businesses[0] : conv.businesses;
  if (biz?.owner_id !== user.id) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const customer = Array.isArray(conv.customers) ? conv.customers[0] : conv.customers;
  if (!customer?.phone || !biz?.kapso_account_id) {
    return NextResponse.json({ error: 'missing phone or kapso_account_id' }, { status: 400 });
  }

  // Enviar mensaje por WhatsApp
  let sentId = '';
  try {
    sentId = await sendMessage({
      to: customer.phone,
      text: text.trim(),
      phoneNumberId: biz.kapso_account_id,
    });
  } catch (e) {
    console.error('[send] Kapso error:', e);
    return NextResponse.json({ error: 'failed to send' }, { status: 500 });
  }

  // Guardar en DB
  const { data: msg } = await admin
    .from('messages')
    .insert({
      conversation_id: conv.id,
      role: 'assistant',
      content: text.trim(),
      whatsapp_message_id: sentId || null,
    })
    .select()
    .single();

  await admin
    .from('conversations')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', conv.id);

  return NextResponse.json({ message: msg });
}

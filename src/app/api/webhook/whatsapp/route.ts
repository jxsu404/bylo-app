import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import {
  parseInboundWebhook,
  sendMessage,
  showTyping,
  verifyWebhookSignature,
} from '@/lib/whatsapp/service';
import { generateReply, type ChatTurn } from '@/lib/ai/claude';
import { buildSystemPrompt, shouldEscalateToHuman } from '@/lib/ai/prompts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_HISTORY = 10;

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-kapso-signature');

  // En desarrollo, no exigimos firma. En producción, sí.
  if (process.env.NODE_ENV === 'production') {
    if (!verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: 'invalid signature' },
        { status: 401 }
      );
    }
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const inbound = parseInboundWebhook(payload);
  const supabase = createAdminClient();

  // 1. Identificar el negocio por kapso_account_id
  const { data: business, error: bizErr } = await supabase
    .from('businesses')
    .select('*')
    .eq('kapso_account_id', inbound.businessAccountId)
    .single();

  if (bizErr || !business) {
    console.error('[webhook] business not found:', inbound.businessAccountId);
    return NextResponse.json({ error: 'business not found' }, { status: 404 });
  }

  if (!business.bot_active) {
    return NextResponse.json({ status: 'bot inactive' });
  }

  // 2. Upsert customer
  const { data: customer } = await supabase
    .from('customers')
    .upsert(
      {
        business_id: business.id,
        phone: inbound.fromPhone,
        status: 'new',
      },
      { onConflict: 'business_id,phone', ignoreDuplicates: false }
    )
    .select()
    .single();

  if (!customer) {
    return NextResponse.json({ error: 'customer upsert failed' }, { status: 500 });
  }

  // 3. Obtener / crear conversación activa
  const { data: existingConv } = await supabase
    .from('conversations')
    .select('*')
    .eq('business_id', business.id)
    .eq('customer_id', customer.id)
    .neq('status', 'closed')
    .order('last_message_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const conversation =
    existingConv ??
    (
      await supabase
        .from('conversations')
        .insert({
          business_id: business.id,
          customer_id: customer.id,
          status: 'bot',
        })
        .select()
        .single()
    ).data;

  if (!conversation) {
    return NextResponse.json({ error: 'conversation failed' }, { status: 500 });
  }

  // 4. Guardar mensaje entrante
  await supabase.from('messages').insert({
    conversation_id: conversation.id,
    role: 'user',
    content: inbound.text,
    whatsapp_message_id: inbound.externalId,
  });

  // Si la conversación ya está en modo human, no respondemos automáticamente
  if (conversation.status === 'human') {
    return NextResponse.json({ status: 'human-handled' });
  }

  // 5. Verificar escalación
  const { count: botMessageCount } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('conversation_id', conversation.id)
    .eq('role', 'assistant');

  if (shouldEscalateToHuman(inbound.text, botMessageCount || 0)) {
    await supabase
      .from('conversations')
      .update({ status: 'human' })
      .eq('id', conversation.id);

    await sendMessage({
      to: inbound.fromPhone,
      text: `Claro, en un momento ${business.name} te atiende personalmente 🙌`,
      businessAccountId: inbound.businessAccountId,
    });
    return NextResponse.json({ status: 'escalated' });
  }

  // 6. Cargar contexto del negocio
  const [{ data: services }, { data: hours }, { data: faqs }] =
    await Promise.all([
      supabase.from('services').select('*').eq('business_id', business.id),
      supabase
        .from('business_hours')
        .select('*')
        .eq('business_id', business.id),
      supabase
        .from('faqs')
        .select('*')
        .eq('business_id', business.id)
        .order('order_index'),
    ]);

  // 7. Cargar últimos N mensajes para contexto
  const { data: history } = await supabase
    .from('messages')
    .select('role, content')
    .eq('conversation_id', conversation.id)
    .order('created_at', { ascending: true })
    .limit(MAX_HISTORY);

  const chatHistory: ChatTurn[] = (history || [])
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

  // 8. Generar respuesta con Claude
  await showTyping(inbound.fromPhone, inbound.businessAccountId);

  const systemPrompt = buildSystemPrompt({
    business,
    services: services || [],
    hours: hours || [],
    faqs: faqs || [],
  });

  const reply = await generateReply({
    systemPrompt,
    history: chatHistory,
  });

  // 9. Enviar respuesta y guardar
  const sentId = await sendMessage({
    to: inbound.fromPhone,
    text: reply,
    businessAccountId: inbound.businessAccountId,
  });

  await supabase.from('messages').insert({
    conversation_id: conversation.id,
    role: 'assistant',
    content: reply,
    whatsapp_message_id: sentId,
  });

  await supabase
    .from('conversations')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', conversation.id);

  return NextResponse.json({ status: 'ok', reply });
}

// Endpoint GET para verificación inicial de webhook (algunos proveedores lo requieren)
export async function GET(request: NextRequest) {
  const challenge = request.nextUrl.searchParams.get('challenge');
  if (challenge) return new NextResponse(challenge);
  return NextResponse.json({ status: 'webhook ready' });
}

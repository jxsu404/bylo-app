import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import {
  parseInboundWebhook,
  sendMessage,
  showTyping,
  verifyWebhookSignature,
  type KapsoInboundPayload,
  type KapsoWebhookPayload,
} from '@/lib/whatsapp/service';
import { generateReply, type ChatTurn } from '@/lib/ai/claude';
import { buildSystemPrompt, shouldEscalateToHuman } from '@/lib/ai/prompts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_HISTORY = 10;

export async function POST(request: NextRequest) {
  const rawBody = await request.text();

  // Kapso usa X-Webhook-Signature
  const signature = request.headers.get('x-webhook-signature');

  if (process.env.NODE_ENV === 'production') {
    if (!verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: 'invalid signature' }, { status: 401 });
    }
  }

  let wrapper: KapsoWebhookPayload;
  try {
    wrapper = JSON.parse(rawBody) as KapsoWebhookPayload;
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  // Kapso envía los eventos en wrapper.data[]
  const payload: KapsoInboundPayload | undefined = wrapper.data?.[0] ?? (wrapper as unknown as KapsoInboundPayload);

  if (!payload) {
    return NextResponse.json({ status: 'ignored', reason: 'empty data' });
  }

  // Solo procesar mensajes de texto por ahora
  if (payload.message?.type !== 'text') {
    console.log('[webhook] ignored - type:', payload.message?.type);
    return NextResponse.json({ status: 'ignored', reason: 'non-text message' });
  }

  const inbound = parseInboundWebhook(payload);

  if (!inbound.text.trim()) {
    return NextResponse.json({ status: 'ignored', reason: 'empty text' });
  }

  const supabase = createAdminClient();

  // 1. Identificar el negocio por phone_number_id (kapso_account_id)
  const { data: business, error: bizErr } = await supabase
    .from('businesses')
    .select('*')
    .eq('kapso_account_id', inbound.phoneNumberId)
    .single();

  console.log('[webhook] phoneNumberId:', inbound.phoneNumberId, '| text:', inbound.text);
  console.log('[webhook] GOOGLE_API_KEY set:', !!process.env.GOOGLE_API_KEY, '| model:', process.env.GEMINI_MODEL || 'gemini-2.0-flash (default)');

  if (bizErr || !business) {
    console.error('[webhook] business not found for phone_number_id:', inbound.phoneNumberId);
    return NextResponse.json({ error: 'business not found' }, { status: 404 });
  }

  console.log('[webhook] business found:', business.name, '| bot_active:', business.bot_active);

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
        name: inbound.contactName ?? null,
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
        .insert({ business_id: business.id, customer_id: customer.id, status: 'bot' })
        .select()
        .single()
    ).data;

  if (!conversation) {
    return NextResponse.json({ error: 'conversation failed' }, { status: 500 });
  }

  // 4. Deduplicar: ignorar si ya guardamos este mensaje
  const { count: dup } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('whatsapp_message_id', inbound.externalId);

  if ((dup ?? 0) > 0) {
    return NextResponse.json({ status: 'duplicate' });
  }

  // Guardar mensaje entrante
  await supabase.from('messages').insert({
    conversation_id: conversation.id,
    role: 'user',
    content: inbound.text,
    whatsapp_message_id: inbound.externalId,
  });

  await supabase
    .from('conversations')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', conversation.id);

  // Si la conversación está en modo human, no respondemos
  if (conversation.status === 'human') {
    return NextResponse.json({ status: 'human-handled' });
  }

  // 5. Verificar escalación
  const { count: botMsgCount } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('conversation_id', conversation.id)
    .eq('role', 'assistant');

  if (shouldEscalateToHuman(inbound.text, botMsgCount ?? 0)) {
    await supabase
      .from('conversations')
      .update({ status: 'human' })
      .eq('id', conversation.id);

    await sendMessage({
      to: inbound.fromPhone,
      text: `Claro, en un momento ${business.name} te atiende personalmente 🙌`,
      phoneNumberId: inbound.phoneNumberId,
    });
    return NextResponse.json({ status: 'escalated' });
  }

  // 6. Cargar contexto del negocio + citas próximas (14 días)
  const in14Days = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  const [{ data: services }, { data: hours }, { data: faqs }, { data: upcomingAppointments }] = await Promise.all([
    supabase.from('services').select('*').eq('business_id', business.id).eq('active', true),
    supabase.from('business_hours').select('*').eq('business_id', business.id),
    supabase.from('faqs').select('*').eq('business_id', business.id).order('order_index'),
    supabase
      .from('appointments')
      .select('scheduled_at, duration_minutes, service_name, status')
      .eq('business_id', business.id)
      .in('status', ['pending', 'confirmed'])
      .gte('scheduled_at', new Date().toISOString())
      .lte('scheduled_at', in14Days)
      .order('scheduled_at', { ascending: true }),
  ]);

  // 7. Historial de conversación
  const { data: history } = await supabase
    .from('messages')
    .select('role, content')
    .eq('conversation_id', conversation.id)
    .order('created_at', { ascending: true })
    .limit(MAX_HISTORY);

  const chatHistory: ChatTurn[] = (history ?? [])
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

  // 8. Indicador de "escribiendo" + llamada a Claude
  await showTyping(inbound.externalId, inbound.phoneNumberId);

  const systemPrompt = buildSystemPrompt({
    business,
    services: services ?? [],
    hours: hours ?? [],
    faqs: faqs ?? [],
    appointments: upcomingAppointments ?? [],
  });

  let reply: string;
  try {
    reply = await generateReply({
      systemPrompt,
      history: chatHistory,
      onScheduleAppointment: async (args) => {
        try {
          // Buscar el servicio en la DB para obtener su id y duración
          const { data: svc } = await supabase
            .from('services')
            .select('id, duration_minutes')
            .eq('business_id', business.id)
            .ilike('name', `%${args.service_name}%`)
            .maybeSingle();

          // Construir el timestamp combinando fecha + hora
          const scheduledAt = new Date(`${args.date}T${args.time}:00`);

          const { error: insertErr } = await supabase.from('appointments').insert({
            business_id: business.id,
            customer_id: customer.id,
            conversation_id: conversation.id,
            service_id: svc?.id ?? null,
            service_name: args.service_name,
            scheduled_at: scheduledAt.toISOString(),
            duration_minutes: svc?.duration_minutes ?? 30,
            status: 'confirmed',
            notes: args.notes ?? null,
          });

          if (insertErr) {
            console.error('[webhook] Appointment insert error:', insertErr.message);
            return {
              success: false,
              confirmationMessage: 'No se pudo guardar la cita, pedile al cliente que llame directamente.',
            };
          }

          console.log('[webhook] Appointment created:', args.service_name, args.date, args.time);
          return {
            success: true,
            confirmationMessage: `Cita agendada exitosamente para ${args.service_name} el ${args.date} a las ${args.time}.`,
          };
        } catch (err) {
          console.error('[webhook] Failed to create appointment:', err);
          return {
            success: false,
            confirmationMessage: 'No se pudo guardar la cita, pedile al cliente que llame directamente.',
          };
        }
      },
    });

    // Guardar respuesta si está vacía
    if (!reply) {
      console.warn('[webhook] AI returned empty reply — using fallback');
      reply = `Disculpá, tuve un problemita técnico. ¿Me podés repetir lo que necesitás? 🙏`;
    }

    console.log('[webhook] AI reply:', reply.substring(0, 100));
  } catch (e) {
    const errMsg = e instanceof Error ? e.message : String(e);
    console.error('[webhook] generateReply failed:', errMsg);

    // Enviar fallback al cliente en lugar de silencio
    const fallback = business.whatsapp_phone
      ? `Lo siento, estoy teniendo problemas técnicos. Escribinos directamente al ${business.whatsapp_phone} 🙏`
      : `Lo siento, estoy teniendo problemas técnicos en este momento. Por favor intenta de nuevo en unos minutos 🙏`;

    try {
      await sendMessage({
        to: inbound.fromPhone,
        text: fallback,
        phoneNumberId: inbound.phoneNumberId,
      });
    } catch (sendErr) {
      console.error('[webhook] Could not send fallback message:', sendErr);
    }

    return NextResponse.json({ status: 'ai-error', error: errMsg });
  }

  // 9. Enviar respuesta y guardar en DB
  let sentId = '';
  try {
    sentId = await sendMessage({
      to: inbound.fromPhone,
      text: reply,
      phoneNumberId: inbound.phoneNumberId,
    });
    console.log('[webhook] Message sent, id:', sentId);
  } catch (e) {
    console.error('[webhook] sendMessage failed:', e);
  }

  await supabase.from('messages').insert({
    conversation_id: conversation.id,
    role: 'assistant',
    content: reply,
    whatsapp_message_id: sentId || null,
  });

  await supabase
    .from('conversations')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', conversation.id);

  return NextResponse.json({ status: 'ok' });
}

// Verificación de webhook
export async function GET(request: NextRequest) {
  const challenge = request.nextUrl.searchParams.get('challenge');
  if (challenge) return new NextResponse(challenge);
  return NextResponse.json({ status: 'webhook ready' });
}

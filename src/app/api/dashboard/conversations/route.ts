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
    .select('id, bot_active')
    .eq('owner_id', user.id)
    .maybeSingle();

  if (!business) return NextResponse.json({ conversations: [], stats: null });

  const [
    { count: totalConversations },
    { count: activeBot },
    { count: humanPending },
    { count: totalCustomers },
    { data: conversations },
  ] = await Promise.all([
    admin.from('conversations').select('*', { count: 'exact', head: true }).eq('business_id', business.id).neq('status', 'closed'),
    admin.from('conversations').select('*', { count: 'exact', head: true }).eq('business_id', business.id).eq('status', 'bot'),
    admin.from('conversations').select('*', { count: 'exact', head: true }).eq('business_id', business.id).eq('status', 'human'),
    admin.from('customers').select('*', { count: 'exact', head: true }).eq('business_id', business.id),
    admin.from('conversations')
      .select('id, status, last_message_at, customers(id, name, phone)')
      .eq('business_id', business.id)
      .neq('status', 'closed')
      .order('last_message_at', { ascending: false })
      .limit(20),
  ]);

  // Último mensaje por conversación
  const convIds = (conversations ?? []).map((c) => c.id);
  const { data: lastMessages } = convIds.length > 0
    ? await admin
        .from('messages')
        .select('conversation_id, content, role, created_at')
        .in('conversation_id', convIds)
        .order('created_at', { ascending: false })
    : { data: [] };

  const lastMsgMap: Record<string, { content: string; role: string }> = {};
  for (const msg of lastMessages ?? []) {
    if (!lastMsgMap[msg.conversation_id]) {
      lastMsgMap[msg.conversation_id] = { content: msg.content, role: msg.role };
    }
  }

  return NextResponse.json({
    stats: {
      totalConversations: totalConversations ?? 0,
      activeBot: activeBot ?? 0,
      humanPending: humanPending ?? 0,
      totalCustomers: totalCustomers ?? 0,
    },
    conversations: (conversations ?? []).map((c) => ({
      ...c,
      lastMsg: lastMsgMap[c.id] ?? null,
    })),
    botActive: business.bot_active,
  });
}

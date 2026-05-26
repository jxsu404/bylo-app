import { requireOperator } from '@/lib/api/auth';
import { apiOk, handleApiError } from '@/lib/api/responses';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { admin, business } = await requireOperator();
    const { searchParams } = new URL(request.url);
    const showClosed = searchParams.get('showClosed') === 'true';

    const conversationsQuery = admin
      .from('conversations')
      .select('id, status, last_message_at, customers(id, name, phone)')
      .eq('business_id', business.id)
      .order('last_message_at', { ascending: false })
      .limit(40);

    if (!showClosed) {
      conversationsQuery.neq('status', 'closed');
    }

    const [
      { count: totalConversations },
      { count: activeBot },
      { count: humanPending },
      { count: totalCustomers },
      { data: conversations },
    ] = await Promise.all([
      admin.from('conversations').select('*', { count: 'exact', head: true })
        .eq('business_id', business.id).neq('status', 'closed'),
      admin.from('conversations').select('*', { count: 'exact', head: true })
        .eq('business_id', business.id).eq('status', 'bot'),
      admin.from('conversations').select('*', { count: 'exact', head: true })
        .eq('business_id', business.id).eq('status', 'human'),
      admin.from('customers').select('*', { count: 'exact', head: true })
        .eq('business_id', business.id),
      conversationsQuery,
    ]);

    // Último mensaje por conversación (una sola query, agrupado client-side)
    const convIds = (conversations ?? []).map((c) => c.id);
    const lastMsgByConv: Record<string, { content: string; role: string }> = {};
    if (convIds.length > 0) {
      const { data: lastMessages } = await admin
        .from('messages')
        .select('conversation_id, content, role, created_at')
        .in('conversation_id', convIds)
        .order('created_at', { ascending: false });
      for (const msg of lastMessages ?? []) {
        if (!lastMsgByConv[msg.conversation_id]) {
          lastMsgByConv[msg.conversation_id] = { content: msg.content, role: msg.role };
        }
      }
    }

    return apiOk({
      stats: {
        totalConversations: totalConversations ?? 0,
        activeBot: activeBot ?? 0,
        humanPending: humanPending ?? 0,
        totalCustomers: totalCustomers ?? 0,
      },
      conversations: (conversations ?? []).map((c) => ({
        ...c,
        lastMsg: lastMsgByConv[c.id] ?? null,
      })),
      botActive: business.bot_active,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

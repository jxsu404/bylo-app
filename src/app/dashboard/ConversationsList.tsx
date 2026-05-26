'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { createClient } from '@/lib/supabase/client';

interface Conversation {
  id: string;
  status: string;
  last_message_at: string | null;
  customers: { id: string; name: string | null; phone: string } | null;
  lastMsg: { content: string; role: string } | null;
}

interface Stats {
  totalConversations: number;
  activeBot: number;
  humanPending: number;
  totalCustomers: number;
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    bot: 'bg-blue-50 text-blue-600 border border-blue-200',
    human: 'bg-amber-50 text-amber-600 border border-amber-200',
    closed: 'bg-gray-100 text-gray-500 border border-gray-200',
  };
  const labels: Record<string, string> = { bot: 'Bot', human: 'Humano', closed: 'Cerrado' };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${styles[status] ?? styles.closed}`}>
      {labels[status] ?? status}
    </span>
  );
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Ahora';
  if (mins < 60) return `Hace ${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Hace ${hrs}h`;
  return `Hace ${Math.floor(hrs / 24)}d`;
}

export default function ConversationsList({ businessId }: { businessId: string }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [upcomingAppts, setUpcomingAppts] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [showClosed, setShowClosed] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const showClosedRef = useRef(showClosed);
  showClosedRef.current = showClosed;

  async function fetchData(closed?: boolean) {
    const useClosed = closed ?? showClosedRef.current;
    try {
      const [convData, apptData] = await Promise.all([
        api.get<{ conversations: Conversation[]; stats: Stats | null }>(
          `/api/dashboard/conversations${useClosed ? '?showClosed=true' : ''}`,
        ),
        api.get<{ appointments: { scheduled_at: string; status: string }[] }>('/api/dashboard/appointments'),
      ]);
      setConversations(convData.conversations ?? []);
      setStats(convData.stats ?? null);
      const now = new Date();
      setUpcomingAppts(
        (apptData.appointments ?? []).filter(
          (a) => new Date(a.scheduled_at) >= now && a.status !== 'cancelled' && a.status !== 'completed',
        ).length,
      );
    } catch {
      // ignorar errores de red transitorios
    } finally {
      setLoading(false);
    }
  }

  // Realtime — suscripción a mensajes y conversaciones del negocio
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`dashboard:${businessId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        () => { void fetchData(); },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `business_id=eq.${businessId}`,
        },
        () => { void fetchData(); },
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    // Carga inicial
    void fetchData();

    // Fallback polling cada 30s (por si el WebSocket se cae)
    const fallback = setInterval(() => void fetchData(), 30_000);

    return () => {
      void supabase.removeChannel(channel);
      clearInterval(fallback);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  // Re-fetch cuando cambia el toggle de cerradas
  useEffect(() => {
    void fetchData(showClosed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showClosed]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bylo-card p-5 animate-pulse">
              <div className="h-3 bg-border rounded w-2/3 mb-2" />
              <div className="h-8 bg-border rounded w-1/3" />
            </div>
          ))}
        </div>
        <div className="bylo-card p-8 text-center text-stone text-sm">Cargando…</div>
      </div>
    );
  }

  const statCards = stats ? [
    { label: 'Conversaciones totales', value: stats.totalConversations, color: 'text-ink' },
    { label: 'Atendidas por bot', value: stats.activeBot, color: 'text-blue-600' },
    { label: 'Esperando humano', value: stats.humanPending, color: 'text-amber-600' },
    { label: 'Clientes únicos', value: stats.totalCustomers, color: 'text-green' },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {statCards.map((s) => (
          <div key={s.label} className="bylo-card p-5">
            <p className="text-xs text-stone uppercase tracking-wide">{s.label}</p>
            <p className={`mt-1 text-3xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Acceso rápido a citas */}
      <Link
        href="/dashboard/citas"
        className="bylo-card p-5 flex items-center justify-between hover:shadow-md transition-shadow group"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">📅</span>
          <div>
            <p className="font-semibold text-sm text-ink">Citas agendadas</p>
            <p className="text-xs text-stone mt-0.5">
              {upcomingAppts > 0
                ? `${upcomingAppts} cita${upcomingAppts !== 1 ? 's' : ''} próxima${upcomingAppts !== 1 ? 's' : ''}`
                : 'Sin citas próximas'}
            </p>
          </div>
        </div>
        <span className="text-stone group-hover:text-ink transition-colors">→</span>
      </Link>

      {/* Lista */}
      <div className="bylo-card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <h2 className="font-semibold text-lg">Conversaciones</h2>
            {/* Indicador realtime */}
            <span
              title={realtimeConnected ? 'En vivo' : 'Reconectando…'}
              className={`inline-block h-2 w-2 rounded-full ${realtimeConnected ? 'bg-green animate-pulse' : 'bg-amber-400'}`}
            />
          </div>
          <div className="flex items-center gap-3">
            {stats && stats.humanPending > 0 && (
              <span className="text-xs font-medium text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-0.5">
                {stats.humanPending} esperando atención
              </span>
            )}
            {/* Toggle históricas */}
            <button
              onClick={() => setShowClosed((v) => !v)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                showClosed
                  ? 'bg-ink text-white border-ink'
                  : 'bg-white text-stone border-border hover:border-ink hover:text-ink'
              }`}
            >
              {showClosed ? 'Ocultar cerradas' : 'Ver históricas'}
            </button>
          </div>
        </div>

        {conversations.length === 0 ? (
          <div className="px-6 py-12 text-center text-stone text-sm">
            {showClosed
              ? 'No hay conversaciones cerradas.'
              : 'Aún no hay conversaciones. Cuando alguien te escriba, aparecerán aquí.'}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {conversations.map((conv) => {
              const customer = Array.isArray(conv.customers)
                ? (conv.customers as unknown as { name: string | null; phone: string }[])[0]
                : conv.customers;
              return (
                <li key={conv.id}>
                  <Link
                    href={`/dashboard/conversaciones/${conv.id}`}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-mist transition-colors"
                  >
                    <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-white text-sm font-bold ${conv.status === 'closed' ? 'bg-gray-400' : 'bg-ink'}`}>
                      {(customer?.name ?? customer?.phone ?? '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm truncate">
                          {customer?.name ?? customer?.phone ?? 'Desconocido'}
                        </span>
                        <StatusBadge status={conv.status} />
                      </div>
                      <p className="text-xs text-stone truncate mt-0.5">
                        {conv.lastMsg
                          ? `${conv.lastMsg.role === 'assistant' ? 'Bot: ' : ''}${conv.lastMsg.content}`
                          : 'Sin mensajes'}
                      </p>
                    </div>
                    <span className="text-xs text-stone flex-shrink-0">
                      {conv.last_message_at ? timeAgo(conv.last_message_at) : ''}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

interface Appointment {
  id: string;
  service_name: string;
  scheduled_at: string;
  duration_minutes: number;
  status: AppointmentStatus;
  notes: string | null;
  customers: {
    id: string;
    name: string | null;
    phone: string;
  } | null;
}

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
  completed: 'Completada',
};

const STATUS_COLORS: Record<AppointmentStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  completed: 'bg-stone-100 text-stone-600',
};

function formatDateTime(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat('es-CR', {
    timeZone: 'America/Costa_Rica',
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
  const time = new Intl.DateTimeFormat('es-CR', {
    timeZone: 'America/Costa_Rica',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
  return { date, time };
}

function isUpcoming(iso: string): boolean {
  return new Date(iso) >= new Date();
}

export default function CitasPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'upcoming' | 'all'>('upcoming');
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchAppointments = useCallback(async () => {
    const res = await fetch('/api/dashboard/appointments');
    if (res.ok) {
      const data = await res.json();
      setAppointments(data.appointments ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAppointments();
    const interval = setInterval(fetchAppointments, 30000);
    return () => clearInterval(interval);
  }, [fetchAppointments]);

  async function updateStatus(id: string, status: AppointmentStatus) {
    setUpdating(id);
    await fetch('/api/dashboard/appointments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    await fetchAppointments();
    setUpdating(null);
  }

  const filtered = appointments.filter((a) => {
    if (filter === 'upcoming') {
      return isUpcoming(a.scheduled_at) && a.status !== 'cancelled' && a.status !== 'completed';
    }
    return true;
  });

  // Group by date
  const grouped: Record<string, Appointment[]> = {};
  for (const appt of filtered) {
    const { date } = formatDateTime(appt.scheduled_at);
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(appt);
  }

  const upcoming = appointments.filter(
    (a) => isUpcoming(a.scheduled_at) && a.status !== 'cancelled' && a.status !== 'completed'
  ).length;

  if (loading) {
    return (
      <main className="min-h-screen bg-mist flex items-center justify-center">
        <div className="text-stone text-sm">Cargando citas...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-mist">
      <header className="border-b border-border bg-white sticky top-0 z-10">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="text-stone hover:text-ink text-sm">
              ← Panel
            </Link>
            <span className="text-border">|</span>
            <span className="font-semibold text-ink">Citas agendadas</span>
          </div>
          {upcoming > 0 && (
            <span className="text-xs bg-green text-white px-3 py-1 rounded-full font-medium">
              {upcoming} próxima{upcoming !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {(
            [
              { label: 'Próximas', value: appointments.filter((a) => isUpcoming(a.scheduled_at) && a.status !== 'cancelled').length, color: 'text-green' },
              { label: 'Confirmadas', value: appointments.filter((a) => a.status === 'confirmed').length, color: 'text-ink' },
              { label: 'Pendientes', value: appointments.filter((a) => a.status === 'pending').length, color: 'text-amber-600' },
              { label: 'Completadas', value: appointments.filter((a) => a.status === 'completed').length, color: 'text-stone' },
            ] as const
          ).map((stat) => (
            <div key={stat.label} className="bg-white rounded-xl border border-border p-4 text-center">
              <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
              <div className="text-xs text-stone mt-1">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('upcoming')}
            className={`px-4 py-2 text-sm rounded-lg font-medium transition-colors ${
              filter === 'upcoming' ? 'bg-ink text-white' : 'bg-white border border-border text-stone hover:text-ink'
            }`}
          >
            Próximas
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 text-sm rounded-lg font-medium transition-colors ${
              filter === 'all' ? 'bg-ink text-white' : 'bg-white border border-border text-stone hover:text-ink'
            }`}
          >
            Todas
          </button>
        </div>

        {/* Appointments list */}
        {Object.keys(grouped).length === 0 ? (
          <div className="bg-white rounded-2xl border border-border p-12 text-center">
            <div className="text-4xl mb-3">📅</div>
            <p className="text-stone font-medium">
              {filter === 'upcoming' ? 'No hay citas próximas' : 'No hay citas registradas'}
            </p>
            <p className="text-sm text-stone/70 mt-1">
              El bot agendará citas automáticamente cuando los clientes las soliciten por WhatsApp.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).map(([date, appts]) => (
              <div key={date}>
                <h2 className="text-xs font-semibold text-stone uppercase tracking-wider mb-3 px-1">
                  {date}
                </h2>
                <div className="space-y-3">
                  {appts.map((appt) => {
                    const { time } = formatDateTime(appt.scheduled_at);
                    const customer = appt.customers;
                    return (
                      <div
                        key={appt.id}
                        className={`bg-white rounded-xl border border-border p-4 flex items-start gap-4 transition-opacity ${
                          appt.status === 'cancelled' || appt.status === 'completed' ? 'opacity-60' : ''
                        }`}
                      >
                        {/* Time block */}
                        <div className="text-center min-w-[52px]">
                          <div className="text-lg font-bold text-ink leading-none">{time}</div>
                          <div className="text-xs text-stone mt-0.5">{appt.duration_minutes} min</div>
                        </div>

                        {/* Divider */}
                        <div className="w-px self-stretch bg-border" />

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-ink text-sm">{appt.service_name}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[appt.status]}`}>
                              {STATUS_LABELS[appt.status]}
                            </span>
                          </div>
                          {customer && (
                            <div className="text-sm text-stone mt-1">
                              {customer.name || 'Sin nombre'} · {customer.phone}
                            </div>
                          )}
                          {appt.notes && (
                            <div className="text-xs text-stone/70 mt-1 italic">"{appt.notes}"</div>
                          )}
                        </div>

                        {/* Actions */}
                        {appt.status !== 'cancelled' && appt.status !== 'completed' && (
                          <div className="flex gap-2 shrink-0">
                            {appt.status === 'pending' && (
                              <button
                                onClick={() => updateStatus(appt.id, 'confirmed')}
                                disabled={updating === appt.id}
                                className="text-xs px-3 py-1.5 rounded-lg bg-green text-white font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
                              >
                                Confirmar
                              </button>
                            )}
                            {appt.status === 'confirmed' && (
                              <button
                                onClick={() => updateStatus(appt.id, 'completed')}
                                disabled={updating === appt.id}
                                className="text-xs px-3 py-1.5 rounded-lg bg-ink text-white font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
                              >
                                Completar
                              </button>
                            )}
                            <button
                              onClick={() => updateStatus(appt.id, 'cancelled')}
                              disabled={updating === appt.id}
                              className="text-xs px-3 py-1.5 rounded-lg border border-border text-stone font-medium hover:text-red-600 hover:border-red-300 disabled:opacity-50 transition-colors"
                            >
                              Cancelar
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

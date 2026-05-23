'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

// ─── Tipos ───────────────────────────────────────────────────────────────────

type Item = {
  id: string;
  name: string;
  price: string;
  duration_minutes: string;
  type: 'service' | 'product';
};

type DayHours = {
  is_closed: boolean;
  open_time: string;
  close_time: string;
};

type FormData = {
  name: string;
  whatsapp_phone: string;
  country: string;
  services: Item[];
  hours: DayHours[];
};

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const DEFAULT_HOURS: DayHours[] = [
  { is_closed: false, open_time: '09:00', close_time: '18:00' },
  { is_closed: false, open_time: '09:00', close_time: '18:00' },
  { is_closed: false, open_time: '09:00', close_time: '18:00' },
  { is_closed: false, open_time: '09:00', close_time: '18:00' },
  { is_closed: false, open_time: '09:00', close_time: '18:00' },
  { is_closed: false, open_time: '09:00', close_time: '15:00' },
  { is_closed: true,  open_time: '09:00', close_time: '18:00' },
];

const emptyItem = (type: 'service' | 'product'): Item => ({
  id: Math.random().toString(36).slice(2),
  name: '',
  price: '',
  duration_minutes: '30',
  type,
});

// ─── Componente principal ─────────────────────────────────────────────────────

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<FormData>({
    name: '',
    whatsapp_phone: '',
    country: 'CR',
    services: [emptyItem('service')],
    hours: DEFAULT_HOURS,
  });

  // ── Handlers generales ────────────────────────────────────────────────────

  function setField<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  // ── Items (servicios + productos) ────────────────────────────────────────

  function updateItem(id: string, field: keyof Item, value: string) {
    setField(
      'services',
      form.services.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  }

  function addItem(type: 'service' | 'product') {
    setField('services', [...form.services, emptyItem(type)]);
  }

  function removeItem(id: string) {
    if (form.services.length === 1) return;
    setField('services', form.services.filter((s) => s.id !== id));
  }

  // ── Horarios ──────────────────────────────────────────────────────────────

  function updateHour(index: number, field: keyof DayHours, value: string | boolean) {
    const updated = [...form.hours];
    const current = updated[index] ?? DEFAULT_HOURS[index] ?? DEFAULT_HOURS[0]!;
    updated[index] = { ...current, [field]: value } as DayHours;
    setField('hours', updated);
  }

  // ── Validaciones por paso ─────────────────────────────────────────────────

  function validateStep1() {
    if (!form.name.trim()) return 'El nombre del negocio es obligatorio.';
    if (!form.whatsapp_phone.trim()) return 'El número de WhatsApp es obligatorio.';
    return null;
  }

  function validateStep2() {
    if (form.services.length === 0) return 'Agregá al menos un servicio o producto.';
    for (const s of form.services) {
      if (!s.name.trim()) return 'Todos los ítems deben tener nombre.';
      if (!s.price || isNaN(Number(s.price)) || Number(s.price) < 0)
        return 'Todos los ítems deben tener un precio válido.';
    }
    return null;
  }

  function goNext() {
    const err = step === 1 ? validateStep1() : step === 2 ? validateStep2() : null;
    if (err) { setError(err); return; }
    setError(null);
    setStep((s) => s + 1);
  }

  function goBack() {
    setError(null);
    setStep((s) => s - 1);
  }

  // ── Submit final ──────────────────────────────────────────────────────────

  async function handleSubmit() {
    setLoading(true);
    setError(null);

    const payload = {
      name: form.name.trim(),
      whatsapp_phone: form.whatsapp_phone.trim(),
      country: form.country,
      services: form.services.map((s) => ({
        name: s.name.trim(),
        price: Number(s.price),
        duration_minutes: Number(s.duration_minutes),
      })),
      hours: form.hours.map((h, i) => ({
        day_of_week: i,
        is_closed: h.is_closed,
        open_time: h.is_closed ? null : h.open_time,
        close_time: h.is_closed ? null : h.close_time,
      })),
    };

    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Error al guardar. Intentá de nuevo.');
        setLoading(false);
        return;
      }

      router.push('/dashboard');
    } catch {
      setError('Error de red. Verificá tu conexión.');
      setLoading(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <main className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-6 py-4">
          <Link href="/">
            <Image src="/logo.png" alt="Bylo" width={80} height={27} />
          </Link>
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex items-center gap-2">
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    n < step
                      ? 'bg-green text-white'
                      : n === step
                      ? 'bg-ink text-white'
                      : 'bg-mist text-stone'
                  }`}
                >
                  {n < step ? '✓' : n}
                </div>
                {n < 3 && (
                  <div className={`h-px w-6 ${n < step ? 'bg-green' : 'bg-border'}`} />
                )}
              </div>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-6 py-12">
        {/* ── Paso 1: Datos del negocio ── */}
        {step === 1 && (
          <div>
            <div className="bylo-kicker">── Paso 1 de 3</div>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight">
              Tu negocio
            </h1>
            <p className="mt-2 text-stone">
              Esta info la usa el bot para presentarse a tus clientes.
            </p>

            <div className="mt-10 space-y-5">
              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  Nombre del negocio <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  placeholder="Ej: Barbería Don Pepe"
                  className="bylo-input w-full"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  Número de WhatsApp Business <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={form.whatsapp_phone}
                  onChange={(e) => setField('whatsapp_phone', e.target.value)}
                  placeholder="+50688880000"
                  className="bylo-input w-full"
                />
                <p className="mt-1.5 text-xs text-stone">
                  Incluí el código de país. Ej: +506 para Costa Rica.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">País</label>
                <select
                  value={form.country}
                  onChange={(e) => setField('country', e.target.value)}
                  className="bylo-input w-full"
                >
                  <option value="CR">🇨🇷 Costa Rica</option>
                  <option value="MX">🇲🇽 México</option>
                  <option value="CO">🇨🇴 Colombia</option>
                  <option value="GT">🇬🇹 Guatemala</option>
                  <option value="PA">🇵🇦 Panamá</option>
                  <option value="US">🇺🇸 Estados Unidos</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ── Paso 2: Servicios y Productos ── */}
        {step === 2 && (
          <div>
            <div className="bylo-kicker">── Paso 2 de 3</div>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight">
              Lo que ofrecés
            </h1>
            <p className="mt-2 text-stone">
              El bot usará estos precios para cotizar. Podés editarlos después.
            </p>

            {/* ── Servicios ── */}
            <div className="mt-10">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-lg">✂️</span>
                <h2 className="font-display text-lg font-bold">Servicios</h2>
                <span className="text-xs text-stone">(tienen duración)</span>
              </div>

              <div className="space-y-4">
                {form.services.filter((s) => s.type === 'service').length === 0 && (
                  <p className="text-sm text-stone italic py-2">Sin servicios aún.</p>
                )}
                {form.services
                  .filter((s) => s.type === 'service')
                  .map((item, idx) => (
                    <div key={item.id} className="bylo-card p-5">
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm font-semibold text-stone">
                          Servicio {idx + 1}
                        </span>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-xs text-stone hover:text-red-500 transition-colors"
                        >
                          Eliminar
                        </button>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="sm:col-span-3">
                          <label className="block text-xs font-medium mb-1 text-stone uppercase tracking-wide">
                            Nombre
                          </label>
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                            placeholder="Ej: Corte clásico"
                            className="bylo-input w-full"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium mb-1 text-stone uppercase tracking-wide">
                            Precio (₡)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={item.price}
                            onChange={(e) => updateItem(item.id, 'price', e.target.value)}
                            placeholder="8000"
                            className="bylo-input w-full"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium mb-1 text-stone uppercase tracking-wide">
                            Duración
                          </label>
                          <select
                            value={item.duration_minutes}
                            onChange={(e) =>
                              updateItem(item.id, 'duration_minutes', e.target.value)
                            }
                            className="bylo-input w-full"
                          >
                            {[15, 20, 30, 45, 60, 75, 90, 120].map((m) => (
                              <option key={m} value={m}>{m} min</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                <button
                  onClick={() => addItem('service')}
                  className="w-full rounded-xl border-2 border-dashed border-border py-3 text-sm font-medium text-stone hover:border-green hover:text-green transition-colors"
                >
                  + Agregar servicio
                </button>
              </div>
            </div>

            {/* ── Productos ── */}
            <div className="mt-10">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-lg">📦</span>
                <h2 className="font-display text-lg font-bold">Productos</h2>
                <span className="text-xs text-stone">(artículos físicos)</span>
              </div>

              <div className="space-y-4">
                {form.services.filter((s) => s.type === 'product').length === 0 && (
                  <p className="text-sm text-stone italic py-2">Sin productos aún.</p>
                )}
                {form.services
                  .filter((s) => s.type === 'product')
                  .map((item, idx) => (
                    <div key={item.id} className="bylo-card p-5">
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm font-semibold text-stone">
                          Producto {idx + 1}
                        </span>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-xs text-stone hover:text-red-500 transition-colors"
                        >
                          Eliminar
                        </button>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium mb-1 text-stone uppercase tracking-wide">
                            Nombre
                          </label>
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                            placeholder="Ej: Queso manchego"
                            className="bylo-input w-full"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium mb-1 text-stone uppercase tracking-wide">
                            Precio (₡)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={item.price}
                            onChange={(e) => updateItem(item.id, 'price', e.target.value)}
                            placeholder="3500"
                            className="bylo-input w-full"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                <button
                  onClick={() => addItem('product')}
                  className="w-full rounded-xl border-2 border-dashed border-border py-3 text-sm font-medium text-stone hover:border-green hover:text-green transition-colors"
                >
                  + Agregar producto
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Paso 3: Horarios ── */}
        {step === 3 && (
          <div>
            <div className="bylo-kicker">── Paso 3 de 3</div>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight">
              Horarios
            </h1>
            <p className="mt-2 text-stone">
              El bot informará estos horarios a tus clientes y no agendará fuera de ellos.
            </p>

            <div className="mt-10 bylo-card divide-y divide-border overflow-hidden">
              {DAYS.map((day, i) => {
                const h = form.hours[i] ?? DEFAULT_HOURS[i]!;
                return (
                  <div key={day} className="flex items-center gap-4 px-5 py-4">
                    {/* Toggle abierto/cerrado */}
                    <button
                      onClick={() => updateHour(i, 'is_closed', !h.is_closed)}
                      className={`relative h-6 w-10 flex-shrink-0 rounded-full transition-colors ${
                        h.is_closed ? 'bg-border' : 'bg-green'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          h.is_closed ? 'left-0.5' : 'left-[18px]'
                        }`}
                      />
                    </button>

                    {/* Nombre del día */}
                    <span
                      className={`w-24 text-sm font-semibold flex-shrink-0 ${
                        h.is_closed ? 'text-stone' : 'text-ink'
                      }`}
                    >
                      {day}
                    </span>

                    {/* Horas o "Cerrado" */}
                    {h.is_closed ? (
                      <span className="text-sm text-stone italic">Cerrado</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={h.open_time}
                          onChange={(e) => updateHour(i, 'open_time', e.target.value)}
                          className="bylo-input w-28 text-sm"
                        />
                        <span className="text-stone text-sm">–</span>
                        <input
                          type="time"
                          value={h.close_time}
                          onChange={(e) => updateHour(i, 'close_time', e.target.value)}
                          className="bylo-input w-28 text-sm"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Error ── */}
        {error && (
          <div className="mt-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* ── Navegación ── */}
        <div className="mt-10 flex items-center justify-between">
          {step > 1 ? (
            <button onClick={goBack} className="bylo-btn-secondary">
              ← Atrás
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button onClick={goNext} className="bylo-btn-primary">
              Continuar →
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="bylo-btn-primary disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Guardando…' : 'Crear mi negocio ✓'}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

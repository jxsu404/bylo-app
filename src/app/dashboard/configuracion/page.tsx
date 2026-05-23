'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Business {
  id: string; name: string; whatsapp_phone: string | null;
  country: string; custom_instructions: string | null;
}
interface Service {
  id: string; name: string; price: number;
  duration_minutes: number; description: string | null;
  active: boolean; type: 'service' | 'product';
}
interface Hour {
  id?: string; day_of_week: number;
  is_closed: boolean; open_time: string | null; close_time: string | null;
}
interface Faq { id: string; question: string; answer: string; order_index: number; }

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const DEFAULT_HOURS: Hour[] = DAYS.map((_, i) => ({
  day_of_week: i, is_closed: i === 0, open_time: '08:00', close_time: '18:00',
}));

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ConfiguracionPage() {
  const [tab, setTab] = useState<'negocio' | 'servicios' | 'horarios' | 'faqs'>('negocio');
  const [business, setBusiness] = useState<Business | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [hours, setHours] = useState<Hour[]>(DEFAULT_HOURS);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => {
        setBusiness(d.business);
        setServices(d.services ?? []);
        if (d.hours?.length) setHours(d.hours);
        setFaqs(d.faqs ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-mist">
      <span className="text-stone text-sm">Cargando…</span>
    </div>
  );

  return (
    <main className="min-h-screen bg-mist">
      <header className="border-b border-border bg-white sticky top-0 z-10">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link href="/dashboard">
            <Image src="/logo.png" alt="Bylo" width={80} height={27} />
          </Link>
          <Link href="/dashboard" className="text-sm text-stone hover:text-ink">← Dashboard</Link>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="mb-8">
          <div className="bylo-kicker">── Configuración</div>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">Tu negocio</h1>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 rounded-xl bg-white border border-border p-1 mb-8">
          {(['negocio', 'servicios', 'horarios', 'faqs'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 rounded-lg py-2 text-sm font-medium capitalize transition-colors ${
                tab === t ? 'bg-ink text-white' : 'text-stone hover:text-ink'
              }`}
            >
              {t === 'negocio' ? 'Negocio' : t === 'servicios' ? 'Servicios' : t === 'horarios' ? 'Horarios' : 'FAQs'}
            </button>
          ))}
        </div>

        {tab === 'negocio' && business && (
          <NegocioTab business={business} onSave={setBusiness} />
        )}
        {tab === 'servicios' && (
          <ServiciosTab services={services} onUpdate={setServices} />
        )}
        {tab === 'horarios' && (
          <HorariosTab hours={hours} onUpdate={setHours} />
        )}
        {tab === 'faqs' && (
          <FaqsTab faqs={faqs} onUpdate={setFaqs} />
        )}
      </div>
    </main>
  );
}

// ─── Tab: Negocio ─────────────────────────────────────────────────────────────

function NegocioTab({ business, onSave }: { business: Business; onSave: (b: Business) => void }) {
  const [form, setForm] = useState({ ...business });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save() {
    setSaving(true); setSaved(false);
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const d = await res.json();
      onSave(d.business);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
    setSaving(false);
  }

  return (
    <div className="bylo-card p-6 space-y-5">
      <div>
        <label className="block text-sm font-semibold mb-1.5">Nombre del negocio</label>
        <input className="bylo-input w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div>
        <label className="block text-sm font-semibold mb-1.5">Teléfono de WhatsApp</label>
        <input className="bylo-input w-full" value={form.whatsapp_phone ?? ''} onChange={(e) => setForm({ ...form, whatsapp_phone: e.target.value })} placeholder="+50688001234" />
      </div>
      <div>
        <label className="block text-sm font-semibold mb-1.5">País</label>
        <select className="bylo-input w-full" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>
          <option value="CR">Costa Rica</option>
          <option value="GT">Guatemala</option>
          <option value="HN">Honduras</option>
          <option value="SV">El Salvador</option>
          <option value="NI">Nicaragua</option>
          <option value="PA">Panamá</option>
          <option value="MX">México</option>
          <option value="CO">Colombia</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-semibold mb-1.5">Instrucciones personalizadas para el bot</label>
        <textarea
          className="bylo-input w-full h-28 resize-none"
          value={form.custom_instructions ?? ''}
          onChange={(e) => setForm({ ...form, custom_instructions: e.target.value })}
          placeholder="Ej: Siempre saludá con el nombre del cliente. No ofrezcas descuentos sin consultar primero."
        />
        <p className="mt-1 text-xs text-stone">El bot tendrá en cuenta estas instrucciones al responder.</p>
      </div>
      <button onClick={save} disabled={saving} className="bylo-btn-primary disabled:opacity-60">
        {saving ? 'Guardando…' : saved ? '✓ Guardado' : 'Guardar cambios'}
      </button>
    </div>
  );
}

// ─── Tab: Servicios ───────────────────────────────────────────────────────────

const EMPTY_SERVICE = { name: '', price: '', duration_minutes: '', description: '', type: 'service' as const };

function ServiciosTab({ services, onUpdate }: { services: Service[]; onUpdate: (s: Service[]) => void }) {
  const [editing, setEditing] = useState<Service | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY_SERVICE);
  const [saving, setSaving] = useState(false);

  async function saveNew() {
    setSaving(true);
    const res = await fetch('/api/settings/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const d = await res.json();
      onUpdate([...services, d.service]);
      setAdding(false);
      setForm(EMPTY_SERVICE);
    }
    setSaving(false);
  }

  async function saveEdit() {
    if (!editing) return;
    setSaving(true);
    const res = await fetch(`/api/settings/services/${editing.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editing),
    });
    if (res.ok) {
      const d = await res.json();
      onUpdate(services.map((s) => s.id === d.service.id ? d.service : s));
      setEditing(null);
    }
    setSaving(false);
  }

  async function remove(id: string) {
    if (!confirm('¿Eliminar este ítem?')) return;
    const res = await fetch(`/api/settings/services/${id}`, { method: 'DELETE' });
    if (res.ok) onUpdate(services.filter((s) => s.id !== id));
  }

  const grouped = {
    service: services.filter((s) => s.type === 'service'),
    product: services.filter((s) => s.type === 'product'),
  };

  return (
    <div className="space-y-6">
      {(['service', 'product'] as const).map((type) => (
        <div key={type} className="bylo-card overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h2 className="font-semibold">{type === 'service' ? '✂️ Servicios' : '🛍️ Productos'}</h2>
          </div>
          <ul className="divide-y divide-border">
            {grouped[type].length === 0 && (
              <li className="px-6 py-4 text-sm text-stone">Sin {type === 'service' ? 'servicios' : 'productos'} aún.</li>
            )}
            {grouped[type].map((s) => (
              <li key={s.id} className="px-6 py-4">
                {editing?.id === s.id ? (
                  <ServiceForm
                    form={editing}
                    onChange={(f) => setEditing(f as Service)}
                    onSave={saveEdit}
                    onCancel={() => setEditing(null)}
                    saving={saving}
                    type={type}
                  />
                ) : (
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-sm">{s.name}</p>
                      <p className="text-xs text-stone mt-0.5">
                        ₡{s.price.toLocaleString('es-CR')}
                        {type === 'service' && s.duration_minutes > 0 && ` · ${s.duration_minutes} min`}
                        {s.description && ` · ${s.description}`}
                      </p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <button onClick={() => setEditing(s)} className="text-xs text-stone hover:text-ink border border-border rounded-lg px-3 py-1.5">Editar</button>
                      <button onClick={() => remove(s.id)} className="text-xs text-red-500 hover:text-red-700 border border-red-100 rounded-lg px-3 py-1.5">Eliminar</button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {adding && form.type === type ? (
            <div className="px-6 py-4 border-t border-border">
              <ServiceForm
                form={form}
                onChange={setForm}
                onSave={saveNew}
                onCancel={() => setAdding(false)}
                saving={saving}
                type={type}
              />
            </div>
          ) : (
            <div className="px-6 py-4 border-t border-border">
              <button
                onClick={() => { setAdding(true); setForm({ ...EMPTY_SERVICE, type }); }}
                className="text-sm text-stone hover:text-ink"
              >
                + Agregar {type === 'service' ? 'servicio' : 'producto'}
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function ServiceForm({
  form, onChange, onSave, onCancel, saving, type,
}: {
  form: typeof EMPTY_SERVICE | Service;
  onChange: (f: typeof EMPTY_SERVICE) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
  type: 'service' | 'product';
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold mb-1">Nombre</label>
          <input className="bylo-input w-full text-sm" value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value } as typeof EMPTY_SERVICE)} placeholder={type === 'service' ? 'Corte de pelo' : 'Shampoo'} />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Precio (₡)</label>
          <input type="number" className="bylo-input w-full text-sm" value={form.price} onChange={(e) => onChange({ ...form, price: e.target.value } as typeof EMPTY_SERVICE)} placeholder="5000" />
        </div>
      </div>
      {type === 'service' && (
        <div>
          <label className="block text-xs font-semibold mb-1">Duración (minutos)</label>
          <input type="number" className="bylo-input w-full text-sm" value={form.duration_minutes} onChange={(e) => onChange({ ...form, duration_minutes: e.target.value } as typeof EMPTY_SERVICE)} placeholder="30" />
        </div>
      )}
      <div>
        <label className="block text-xs font-semibold mb-1">Descripción (opcional)</label>
        <input className="bylo-input w-full text-sm" value={form.description ?? ''} onChange={(e) => onChange({ ...form, description: e.target.value } as typeof EMPTY_SERVICE)} />
      </div>
      <div className="flex gap-2">
        <button onClick={onSave} disabled={saving || !form.name} className="bylo-btn-primary text-sm disabled:opacity-60">
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
        <button onClick={onCancel} className="bylo-btn-secondary text-sm">Cancelar</button>
      </div>
    </div>
  );
}

// ─── Tab: Horarios ────────────────────────────────────────────────────────────

function HorariosTab({ hours, onUpdate }: { hours: Hour[]; onUpdate: (h: Hour[]) => void }) {
  const [local, setLocal] = useState<Hour[]>(hours);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function update(idx: number, patch: Partial<Hour>) {
    setLocal((prev) => prev.map((h, i) => i === idx ? { ...h, ...patch } : h));
  }

  async function save() {
    setSaving(true); setSaved(false);
    const res = await fetch('/api/settings/hours', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hours: local }),
    });
    if (res.ok) {
      onUpdate(local);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
    setSaving(false);
  }

  return (
    <div className="bylo-card overflow-hidden">
      <ul className="divide-y divide-border">
        {local.map((h, i) => (
          <li key={h.day_of_week} className="flex items-center gap-4 px-6 py-4">
            <span className="w-24 text-sm font-medium">{DAYS[h.day_of_week]}</span>
            <button
              onClick={() => update(i, { is_closed: !h.is_closed })}
              className={`relative h-6 w-10 rounded-full transition-colors flex-shrink-0 ${h.is_closed ? 'bg-border' : 'bg-green'}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${h.is_closed ? 'left-0.5' : 'left-[18px]'}`} />
            </button>
            {h.is_closed ? (
              <span className="text-sm text-stone">Cerrado</span>
            ) : (
              <div className="flex items-center gap-2 text-sm">
                <input type="time" value={h.open_time ?? '08:00'} onChange={(e) => update(i, { open_time: e.target.value })} className="bylo-input py-1 px-2 text-sm" />
                <span className="text-stone">—</span>
                <input type="time" value={h.close_time ?? '18:00'} onChange={(e) => update(i, { close_time: e.target.value })} className="bylo-input py-1 px-2 text-sm" />
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="px-6 py-4 border-t border-border">
        <button onClick={save} disabled={saving} className="bylo-btn-primary disabled:opacity-60">
          {saving ? 'Guardando…' : saved ? '✓ Guardado' : 'Guardar horarios'}
        </button>
      </div>
    </div>
  );
}

// ─── Tab: FAQs ────────────────────────────────────────────────────────────────

function FaqsTab({ faqs, onUpdate }: { faqs: Faq[]; onUpdate: (f: Faq[]) => void }) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ question: '', answer: '' });
  const [saving, setSaving] = useState(false);

  async function saveNew() {
    setSaving(true);
    const res = await fetch('/api/settings/faqs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const d = await res.json();
      onUpdate([...faqs, d.faq]);
      setAdding(false);
      setForm({ question: '', answer: '' });
    }
    setSaving(false);
  }

  async function saveEdit(faq: Faq) {
    setSaving(true);
    const res = await fetch(`/api/settings/faqs/${faq.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: faq.question, answer: faq.answer }),
    });
    if (res.ok) {
      const d = await res.json();
      onUpdate(faqs.map((f) => f.id === d.faq.id ? d.faq : f));
      setEditingId(null);
    }
    setSaving(false);
  }

  async function remove(id: string) {
    if (!confirm('¿Eliminar esta FAQ?')) return;
    const res = await fetch(`/api/settings/faqs/${id}`, { method: 'DELETE' });
    if (res.ok) onUpdate(faqs.filter((f) => f.id !== id));
  }

  return (
    <div className="bylo-card overflow-hidden">
      <ul className="divide-y divide-border">
        {faqs.length === 0 && !adding && (
          <li className="px-6 py-8 text-center text-stone text-sm">
            Agregá preguntas frecuentes para que el bot las use al responder.
          </li>
        )}
        {faqs.map((faq) => (
          <li key={faq.id} className="px-6 py-4">
            {editingId === faq.id ? (
              <FaqForm
                form={{ question: faq.question, answer: faq.answer }}
                onChange={(f) => onUpdate(faqs.map((x) => x.id === faq.id ? { ...x, ...f } : x))}
                onSave={() => saveEdit(faqs.find((f) => f.id === faq.id)!)}
                onCancel={() => setEditingId(null)}
                saving={saving}
              />
            ) : (
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-sm">{faq.question}</p>
                  <p className="text-xs text-stone mt-1">{faq.answer}</p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => setEditingId(faq.id)} className="text-xs text-stone hover:text-ink border border-border rounded-lg px-3 py-1.5">Editar</button>
                  <button onClick={() => remove(faq.id)} className="text-xs text-red-500 border border-red-100 rounded-lg px-3 py-1.5">Eliminar</button>
                </div>
              </div>
            )}
          </li>
        ))}
        {adding && (
          <li className="px-6 py-4 border-t border-border">
            <FaqForm
              form={form}
              onChange={setForm}
              onSave={saveNew}
              onCancel={() => setAdding(false)}
              saving={saving}
            />
          </li>
        )}
      </ul>
      {!adding && (
        <div className="px-6 py-4 border-t border-border">
          <button onClick={() => setAdding(true)} className="text-sm text-stone hover:text-ink">+ Agregar pregunta</button>
        </div>
      )}
    </div>
  );
}

function FaqForm({ form, onChange, onSave, onCancel, saving }: {
  form: { question: string; answer: string };
  onChange: (f: { question: string; answer: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-semibold mb-1">Pregunta</label>
        <input className="bylo-input w-full text-sm" value={form.question} onChange={(e) => onChange({ ...form, question: e.target.value })} placeholder="¿Cuánto cuesta un corte?" />
      </div>
      <div>
        <label className="block text-xs font-semibold mb-1">Respuesta</label>
        <textarea className="bylo-input w-full text-sm h-20 resize-none" value={form.answer} onChange={(e) => onChange({ ...form, answer: e.target.value })} placeholder="El corte de hombre cuesta ₡5.000 e incluye lavado." />
      </div>
      <div className="flex gap-2">
        <button onClick={onSave} disabled={saving || !form.question || !form.answer} className="bylo-btn-primary text-sm disabled:opacity-60">
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
        <button onClick={onCancel} className="bylo-btn-secondary text-sm">Cancelar</button>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import type { Tables } from '@/lib/supabase/types';

type Business = Tables<'businesses'>;

export default function ConectarPage() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [phoneNumberId, setPhoneNumberId] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('businesses')
        .select('*')
        .eq('owner_id', user.id)
        .limit(1)
        .maybeSingle();

      if (data) {
        setBusiness(data);
        setPhoneNumberId(data.kapso_account_id ?? '');
      }
      setLoading(false);
    }
    load();
  }, []);

  async function handleSave() {
    if (!business || !phoneNumberId.trim()) return;
    setSaving(true);
    setError(null);

    const supabase = createClient();
    const { error: err } = await supabase
      .from('businesses')
      .update({ kapso_account_id: phoneNumberId.trim() })
      .eq('id', business.id);

    if (err) {
      setError(err.message);
    } else {
      setSaved(true);
      setBusiness({ ...business, kapso_account_id: phoneNumberId.trim() });
    }
    setSaving(false);
  }

  async function toggleBot(active: boolean) {
    if (!business) return;
    const supabase = createClient();
    await supabase
      .from('businesses')
      .update({ bot_active: active })
      .eq('id', business.id);
    setBusiness({ ...business, bot_active: active });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <span className="text-stone text-sm">Cargando…</span>
      </div>
    );
  }

  const isConnected = !!(business?.kapso_account_id);

  return (
    <main className="min-h-screen bg-mist">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link href="/dashboard">
            <Image src="/logo.png" alt="Bylo" width={80} height={27} />
          </Link>
          <Link href="/dashboard" className="text-sm text-stone hover:text-ink">
            ← Volver al dashboard
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-12 space-y-8">
        <div>
          <div className="bylo-kicker">── WhatsApp</div>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight">
            Conectar WhatsApp
          </h1>
          <p className="mt-2 text-stone">
            Seguí estos pasos para que el bot responda desde tu número real.
          </p>
        </div>

        {/* Aviso número dedicado */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-6 py-5">
          <p className="font-semibold text-amber-800">⚠️ Necesitás un número dedicado para el bot</p>
          <p className="mt-2 text-sm text-amber-700">
            WhatsApp no permite que un número esté en la app normal <strong>y</strong> en la API al mismo tiempo.
            Si conectás tu número personal, perdés acceso a la app de WhatsApp en ese número.
          </p>
          <p className="mt-3 text-sm text-amber-700 font-medium">¿Cómo lo resuelven la mayoría de negocios?</p>
          <ul className="mt-2 text-sm text-amber-700 space-y-1 list-disc list-inside">
            <li><strong>SIM dedicada</strong> — una línea prepago barata solo para el bot (la más común)</li>
            <li><strong>Número virtual</strong> — servicios como Zadarma, Google Voice o tu operadora local ofrecen números por ~$2–5/mes</li>
          </ul>
          <p className="mt-3 text-sm text-amber-700">
            Tu número personal sigue intacto. Los clientes escriben al número del bot y vos gestionás todo desde el dashboard de Bylo.
          </p>
        </div>

        {/* Paso 1 */}
        <div className="bylo-card p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-ink text-white text-sm font-bold">
              1
            </div>
            <div className="flex-1">
              <h2 className="font-semibold text-lg">Conectá tu número en Kapso</h2>
              <p className="mt-1 text-sm text-stone">
                Entrá a tu cuenta de Kapso, andá a <strong>Phone Numbers</strong> y
                conectá el número de WhatsApp Business que usará el bot.
              </p>
              <a
                href="https://app.kapso.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="bylo-btn-secondary mt-4 text-sm"
              >
                Abrir Kapso →
              </a>
            </div>
          </div>
        </div>

        {/* Paso 2 */}
        <div className="bylo-card p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-ink text-white text-sm font-bold">
              2
            </div>
            <div className="flex-1">
              <h2 className="font-semibold text-lg">Copiá el Phone Number ID</h2>
              <p className="mt-1 text-sm text-stone">
                En Kapso, seleccioná el número conectado y copiá el{' '}
                <strong>Phone Number ID</strong> (un número largo, ej:{' '}
                <code className="bg-mist px-1.5 py-0.5 rounded text-xs">123456789012345</code>).
              </p>

              <div className="mt-4">
                <label className="block text-sm font-semibold mb-1.5">
                  Phone Number ID
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={phoneNumberId}
                    onChange={(e) => { setPhoneNumberId(e.target.value); setSaved(false); }}
                    placeholder="123456789012345"
                    className="bylo-input flex-1"
                  />
                  <button
                    onClick={handleSave}
                    disabled={saving || !phoneNumberId.trim()}
                    className="bylo-btn-primary disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {saving ? 'Guardando…' : saved ? '✓ Guardado' : 'Guardar'}
                  </button>
                </div>
                {error && (
                  <p className="mt-2 text-sm text-red-600">{error}</p>
                )}
                {saved && (
                  <p className="mt-2 text-sm text-green-600">
                    ✓ Phone Number ID guardado correctamente.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Paso 3 */}
        <div className="bylo-card p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-ink text-white text-sm font-bold">
              3
            </div>
            <div className="flex-1">
              <h2 className="font-semibold text-lg">Configurá el webhook en Kapso</h2>
              <p className="mt-1 text-sm text-stone">
                En Kapso, andá a <strong>Webhooks</strong> y pegá esta URL:
              </p>
              <div className="mt-3 flex items-center gap-2">
                <code className="flex-1 rounded-lg bg-mist px-4 py-2.5 text-sm font-mono text-ink break-all">
                  {process.env.NEXT_PUBLIC_APP_URL ?? 'https://tu-dominio.vercel.app'}
                  /api/webhook/whatsapp
                </code>
                <button
                  onClick={() => {
                    const url = `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/api/webhook/whatsapp`;
                    navigator.clipboard.writeText(url);
                  }}
                  className="bylo-btn-secondary text-xs flex-shrink-0"
                >
                  Copiar
                </button>
              </div>
              <p className="mt-3 text-sm text-stone">
                Seleccioná el evento <strong>whatsapp.message.received</strong>.
                <br />
                Copiá el <strong>Webhook Secret</strong> que Kapso genera y pegalo en{' '}
                <code className="bg-mist px-1 py-0.5 rounded text-xs">.env.local</code>{' '}
                como <code className="bg-mist px-1 py-0.5 rounded text-xs">KAPSO_WEBHOOK_SECRET</code>.
              </p>
            </div>
          </div>
        </div>

        {/* Paso 4: Activar bot */}
        <div className={`bylo-card p-6 ${!isConnected ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="flex items-start gap-4">
            <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-white text-sm font-bold ${isConnected ? 'bg-green' : 'bg-border'}`}>
              4
            </div>
            <div className="flex-1">
              <h2 className="font-semibold text-lg">Activar el bot</h2>
              <p className="mt-1 text-sm text-stone">
                Una vez configurado el webhook, activá el bot para que empiece a responder.
              </p>
              <div className="mt-4 flex items-center gap-4">
                <button
                  onClick={() => toggleBot(!business?.bot_active)}
                  className={`relative h-7 w-12 rounded-full transition-colors ${
                    business?.bot_active ? 'bg-green' : 'bg-border'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                      business?.bot_active ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
                <span className="text-sm font-medium">
                  {business?.bot_active ? (
                    <span className="text-green">Bot activo — respondiendo mensajes</span>
                  ) : (
                    <span className="text-stone">Bot inactivo</span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Estado final */}
        {isConnected && business?.bot_active && (
          <div className="rounded-2xl bg-green-light border border-green/20 px-6 py-5">
            <p className="font-semibold text-green">🟢 Bot activo y configurado</p>
            <p className="mt-1 text-sm text-stone">
              Escribile a tu número de WhatsApp para probarlo.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

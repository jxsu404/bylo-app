'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });

    if (error) {
      setError(
        error.message === 'User already registered'
          ? 'Ya existe una cuenta con ese email. ¿Querés entrar?'
          : error.message
      );
      setLoading(false);
      return;
    }

    setSent(true);
  }

  if (sent) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-mist px-6">
        <div className="w-full max-w-sm text-center">
          <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-light">
            <span className="text-3xl">📬</span>
          </div>
          <h1 className="font-display text-2xl font-extrabold">Revisá tu email</h1>
          <p className="mt-3 text-stone">
            Te mandamos un enlace de confirmación a{' '}
            <span className="font-medium text-ink">{email}</span>.
            <br />
            Hacé clic en el enlace para activar tu cuenta.
          </p>
          <p className="mt-6 text-sm text-stone">
            ¿No llegó?{' '}
            <button
              onClick={() => setSent(false)}
              className="text-green font-medium hover:underline"
            >
              Intentar de nuevo
            </button>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-mist px-6">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <Link href="/" className="mb-10 flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-green" />
          <span className="font-display text-2xl font-extrabold">bylo</span>
        </Link>

        <div className="bylo-card p-8">
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            Crear cuenta gratis
          </h1>
          <p className="mt-1 text-sm text-stone">
            ¿Ya tenés cuenta?{' '}
            <Link href="/login" className="text-green font-medium hover:underline">
              Entrar
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-1.5">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
                className="bylo-input w-full"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1.5">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className="bylo-input w-full"
              />
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {error}{' '}
                {error.includes('Ya existe') && (
                  <Link href="/login" className="font-medium underline">
                    Entrar aquí.
                  </Link>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="bylo-btn-primary w-full justify-center disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Creando cuenta…' : 'Crear cuenta gratis'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-stone">
            Al registrarte aceptás nuestros{' '}
            <Link href="/terms" className="hover:underline">
              Términos de servicio
            </Link>{' '}
            y{' '}
            <Link href="/privacy" className="hover:underline">
              Política de privacidad
            </Link>
            .
          </p>
        </div>
      </div>
    </main>
  );
}

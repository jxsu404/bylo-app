import Link from 'next/link';
import Image from 'next/image';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import ConversationsList from './ConversationsList';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();
  const { data: business } = await admin
    .from('businesses')
    .select('*')
    .eq('owner_id', user.id)
    .maybeSingle();

  if (!business) redirect('/onboarding');

  return (
    <main className="min-h-screen bg-mist">
      <header className="border-b border-border bg-white sticky top-0 z-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/dashboard">
            <Image src="/logo.png" alt="Bylo" width={80} height={27} />
          </Link>
          <div className="flex items-center gap-6">
            <span className="text-sm text-stone">{business.name}</span>
            <Link href="/dashboard/configuracion" className="text-sm text-stone hover:text-ink">
              ✏️ Editar negocio
            </Link>
            <Link href="/dashboard/citas" className="text-sm text-stone hover:text-ink">
              📅 Citas
            </Link>
            <Link href="/dashboard/conectar" className="text-sm text-stone hover:text-ink">
              ⚙ WhatsApp
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10 space-y-8">
        {/* Encabezado */}
        <div className="flex items-start justify-between">
          <div>
            <div className="bylo-kicker">── {business.name}</div>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
              Panel de control
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-stone">Bot</span>
            <div className={`relative h-7 w-12 rounded-full transition-colors ${business.bot_active ? 'bg-green' : 'bg-border'}`}>
              <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${business.bot_active ? 'left-[22px]' : 'left-0.5'}`} />
            </div>
            <span className={`text-sm font-medium ${business.bot_active ? 'text-green' : 'text-stone'}`}>
              {business.bot_active ? 'Activo' : 'Inactivo'}
            </span>
          </div>
        </div>

        {/* Stats + Conversaciones — se actualizan solos */}
        <ConversationsList businessId={business.id} />
      </div>
    </main>
  );
}

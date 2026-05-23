import Link from 'next/link';

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-mist">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-green" />
            <span className="font-display text-xl font-extrabold">bylo</span>
          </div>
          <Link href="/" className="text-sm text-stone hover:text-ink">
            Ir a landing
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="bylo-kicker">── Dashboard</div>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight">
          Panel de control
        </h1>
        <p className="mt-2 text-stone">
          Pronto verás aquí tus conversaciones, clientes y métricas.
        </p>

        <div className="mt-12 bylo-card p-12 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-stone">
            En construcción
          </p>
          <p className="mt-4 text-lg">
            El dashboard real se construye en la Fase 3 del roadmap.
          </p>
        </div>
      </div>
    </main>
  );
}

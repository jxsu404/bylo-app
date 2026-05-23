import Link from 'next/link';
import Image from 'next/image';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white">
      <nav className="sticky top-0 z-50 border-b border-border bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center">
            <Image src="/logo.png" alt="Bylo" width={96} height={32} priority />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-stone hover:text-ink"
            >
              Entrar
            </Link>
            <Link
              href="/onboarding"
              className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              Crear mi link gratis
            </Link>
          </div>
        </div>
      </nav>

      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="font-mono text-xs uppercase tracking-widest text-green">
          ── WhatsApp + IA para negocios pequeños
        </div>
        <h1 className="mt-6 max-w-3xl font-display text-5xl font-extrabold leading-[0.95] tracking-tightest md:text-7xl">
          Tus clientes te escriben.
          <br />
          <span className="text-green">Bylo agenda la cita.</span>
        </h1>
        <p className="mt-8 max-w-xl text-lg text-stone">
          Cotización conversacional, agendamiento de citas y fidelización
          automática por WhatsApp. Para barberías, peluquerías, manicuristas,
          veterinarias y cualquier negocio de servicios.
        </p>
        <div className="mt-10 flex gap-3">
          <Link
            href="/onboarding"
            className="rounded-full bg-ink px-6 py-3 font-medium text-white hover:bg-ink/90"
          >
            Empezar gratis
          </Link>
          <Link
            href="#demo"
            className="rounded-full border border-border px-6 py-3 font-medium text-ink hover:bg-mist"
          >
            Ver demo
          </Link>
        </div>
      </section>

      <footer className="border-t border-border bg-ink py-12 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <Image src="/logo.png" alt="Bylo" width={80} height={27} className="brightness-0 invert" />
          <p className="mt-2 font-mono text-xs uppercase tracking-widest text-white/40">
            v0.1.0 · pre-mvp
          </p>
        </div>
      </footer>
    </main>
  );
}

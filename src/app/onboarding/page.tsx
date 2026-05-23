import Link from 'next/link';
import Image from 'next/image';

export default function OnboardingPage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link href="/">
            <Image src="/logo.png" alt="Bylo" width={80} height={27} />
          </Link>
          <span className="font-mono text-xs uppercase tracking-widest text-stone">
            Onboarding · paso 1 de 3
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="bylo-kicker">── Bienvenido</div>
        <h1 className="mt-3 font-display text-5xl font-extrabold tracking-tightest">
          Configura tu negocio
        </h1>
        <p className="mt-4 text-lg text-stone">
          En menos de 3 minutos tendrás tu asistente de WhatsApp listo para
          responder a tus clientes.
        </p>

        <div className="mt-12 bylo-card p-12 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-stone">
            En construcción
          </p>
          <p className="mt-4 text-lg">
            El formulario real se construye en la Fase 1 del roadmap.
          </p>
        </div>
      </div>
    </main>
  );
}

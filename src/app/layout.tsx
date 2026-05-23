import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Bylo · Tus clientes te escriben. Bylo agenda la cita.',
  description:
    'Asistente conversacional de WhatsApp para negocios de servicios. Cotiza, agenda y fideliza por el canal que tus clientes ya usan.',
  icons: {
    icon: '/logo_simple.png',
    apple: '/logo_simple.png',
  },
  openGraph: {
    title: 'Bylo',
    description: 'Tus clientes te escriben. Bylo agenda la cita.',
    type: 'website',
    images: ['/logo.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body text-ink antialiased">{children}</body>
    </html>
  );
}

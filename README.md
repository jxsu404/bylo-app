# Bylo

> Asistente conversacional de WhatsApp para negocios de servicios pequeños.
> Cotiza, agenda y fideliza por el canal que tus clientes ya usan.

---

## Stack

- **Frontend / Backend:** Next.js 14 (App Router) + TypeScript
- **Base de datos / Auth / Realtime:** Supabase (PostgreSQL)
- **IA conversacional:** Claude API (`claude-sonnet-4-6`)
- **WhatsApp:** Kapso (wrapper de Meta Cloud API)
- **Estilos:** Tailwind CSS
- **Deployment:** Vercel

---

## Inicio rápido

### 1. Prerrequisitos

- Node.js >= 18.17.0
- Cuenta de [Supabase](https://supabase.com)
- Cuenta de [Anthropic Console](https://console.anthropic.com)
- Cuenta de [Kapso](https://app.kapso.ai)

### 2. Instalación

```bash
cd "Project B.Y.L.O"
npm install
cp .env.example .env.local
# Edita .env.local con tus credenciales reales
```

### 3. Configurar base de datos

Ejecuta la migración inicial en tu proyecto de Supabase:

```bash
# Desde el SQL Editor de Supabase, copia y ejecuta:
# supabase/migrations/0001_initial_schema.sql
```

### 4. Correr en desarrollo

```bash
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000).

---

## Estructura del proyecto

```
Project B.Y.L.O/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/                # API routes (webhooks, AI, businesses)
│   │   ├── dashboard/          # Panel del negocio
│   │   ├── onboarding/         # Flujo de registro
│   │   └── (auth)/             # Login / signup
│   ├── components/             # Componentes React
│   ├── lib/
│   │   ├── supabase/           # Cliente Supabase (server + browser)
│   │   ├── ai/                 # Claude SDK y system prompts
│   │   └── whatsapp/           # Kapso SDK abstraction
│   ├── types/                  # TypeScript types
│   └── styles/                 # CSS globales
├── supabase/
│   └── migrations/             # Schema SQL
└── docs/                       # Documentación interna
```

---

## Documentación

- [`docs/SETUP.md`](docs/SETUP.md) — Setup detallado de Supabase, Kapso, Claude
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Decisiones de arquitectura
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Roadmap de desarrollo (14 semanas)

---

## Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run start` | Servidor de producción |
| `npm run lint` | Linter |
| `npm run type-check` | Validación de tipos TS |

---

## Equipo

Bylo nació en el Hackathon Costa Rica Tech Week 2026 (Microsoft, Sabana Sur).

---

**Versión:** 0.1.0 · **Stage:** Pre-MVP

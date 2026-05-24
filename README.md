# BYLO — Asistente de WhatsApp para negocios de servicios

> Bylo permite a negocios pequeños (peluquerías, spas, clínicas, etc.) atender, cotizar y agendar citas automáticamente por WhatsApp usando IA.

---

## Stack

| Capa | Tecnología |
|---|---|
| Frontend + Backend | Next.js 14 (App Router) + TypeScript |
| Base de datos + Auth | Supabase (PostgreSQL + RLS) |
| IA conversacional | Google Gemini 1.5 Flash (`@google/generative-ai`) |
| WhatsApp | Kapso (wrapper de Meta Cloud API) |
| Estilos | Tailwind CSS |
| Deploy | Vercel |

---

## Inicio rápido

### 1. Prerrequisitos

- Node.js >= 18.17.0
- Cuenta en [Supabase](https://supabase.com)
- API key de [Google AI Studio](https://aistudio.google.com/app/apikey) (gratis, sin tarjeta)
- Cuenta en [Kapso](https://app.kapso.ai) con número de WhatsApp conectado

### 2. Clonar e instalar

```bash
git clone https://github.com/jxsu404/bylo-app.git
cd bylo-app
npm install
cp .env.example .env.local
# Editar .env.local con las credenciales reales (ver docs/SETUP.md)
```

### 3. Base de datos

Ejecutar en el **SQL Editor de Supabase** en este orden:

```
supabase/migrations/0001_initial_schema.sql        ← tablas base + RLS
supabase/migrations/0002_services_type.sql          ← campo type en services
supabase/migrations/0003_appointments.sql           ← tabla de citas
supabase/migrations/0004_business_customization.sql ← descripción y foto
```

### 4. Correr en desarrollo

```bash
npm run dev
# → http://localhost:3000
```

Para recibir mensajes de WhatsApp en local se necesita ngrok:

```bash
ngrok http 3000
# Pegar la URL HTTPS en Kapso: https://xxx.ngrok.io/api/webhook/whatsapp
```

---

## Estructura del proyecto

```
src/
├── app/
│   ├── api/
│   │   ├── webhook/whatsapp/   ← Recibe mensajes de WhatsApp (Kapso)
│   │   ├── dashboard/          ← APIs del panel (conversaciones, citas)
│   │   └── settings/           ← CRUD configuración del negocio
│   ├── dashboard/
│   │   ├── page.tsx            ← Panel principal (conversaciones)
│   │   └── citas/              ← Gestión de citas agendadas
│   ├── onboarding/             ← Registro inicial del negocio
│   └── (auth)/                 ← Login / Signup
├── lib/
│   ├── ai/
│   │   ├── claude.ts           ← Cliente Gemini + function calling
│   │   └── prompts.ts          ← System prompt dinámico por negocio
│   ├── supabase/               ← Clientes server/browser + tipos DB
│   └── whatsapp/               ← Abstracción de la API de Kapso
└── types/                      ← Tipos TypeScript globales

supabase/migrations/            ← Migraciones SQL (correr en orden)
docs/                           ← Documentación detallada
```

---

## Variables de entorno

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      ← NUNCA commitear

# Google Gemini (gratis en aistudio.google.com/app/apikey)
GOOGLE_API_KEY=
GEMINI_MODEL=gemini-1.5-flash

# Kapso (WhatsApp)
KAPSO_API_KEY=
KAPSO_BASE_URL=https://api.kapso.ai/v1
KAPSO_WEBHOOK_SECRET=
```

Ver [`docs/SETUP.md`](docs/SETUP.md) para instrucciones detalladas de cada servicio.

---

## Flujo principal

```
Cliente WhatsApp → Kapso → POST /api/webhook/whatsapp
                                    ↓
                           Identifica el negocio (kapso_account_id)
                                    ↓
                           Upsert customer en Supabase
                                    ↓
                           Carga historial + contexto del negocio
                                    ↓
                           Gemini 1.5 Flash (con function calling)
                                    ↓
                    ¿Agenda cita? → INSERT en appointments
                                    ↓
                           Respuesta vía Kapso → WhatsApp
```

---

## Costos de IA

Gemini 1.5 Flash da **1,500 requests/día gratis** — suficiente para ~300 conversaciones diarias sin pagar nada. Con billing activado el costo es ~$0.0002 por mensaje ($10 duran ~6 meses con 3 clientes activos).

---

## Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run lint` | Linter |
| `npm run type-check` | Validación de tipos TS |

---

## Troubleshooting frecuente

| Error | Solución |
|---|---|
| `Missing GOOGLE_API_KEY` | Crear key en aistudio.google.com y agregarla a `.env.local` |
| `429 Too Many Requests` | Crear nueva API key en proyecto nuevo en AI Studio |
| `relation "businesses" does not exist` | Correr los 4 SQLs en Supabase en orden |
| Webhook 401 | `KAPSO_WEBHOOK_SECRET` no coincide con el de Kapso |
| Webhook 404 "business not found" | Completar el onboarding del negocio |
| Bot no responde | Revisar logs del terminal: `[webhook] generateReply failed` |

---

## Documentación

- [`docs/SETUP.md`](docs/SETUP.md) — Setup completo paso a paso
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Decisiones de arquitectura
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Roadmap de desarrollo

---

Bylo nació en el Hackathon Costa Rica Tech Week 2026.  
**Versión:** 0.1.0 · **Stage:** Pre-MVP

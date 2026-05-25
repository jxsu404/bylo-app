<div align="center">

<img src="docs/images/bylo-wordmark.png" alt="Bylo" height="60" />

<br/>
<br/>

**Asistente conversacional de WhatsApp para negocios de servicios**

Bylo atiende, cotiza y agenda citas automáticamente — sin que el dueño toque el teléfono.

<br/>

[![Next.js](https://img.shields.io/badge/Next.js_14-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)

[![Version](https://img.shields.io/badge/versión-0.1.0-6C47FF?style=flat-square)](https://github.com/jxsu404/bylo-app)
[![Stage](https://img.shields.io/badge/stage-pre--MVP-orange?style=flat-square)](#)
[![Hackathon](https://img.shields.io/badge/Costa_Rica_Tech_Week_2026-🏆-green?style=flat-square)](#)

</div>

---

## ¿Qué hace Bylo?

Un cliente escribe por WhatsApp. Bylo responde, le muestra los servicios disponibles, le da el precio, le busca el horario libre y agenda la cita — todo en segundos, sin que el dueño del negocio intervenga.

```
Cliente  →  "Hola, quiero un corte mañana por la tarde ¿cuánto cobran?"
Bylo     →  "¡Hola! Un corte de caballero cuesta ₡8,000. Tengo disponible
             mañana a las 2pm, 3:30pm y 5pm. ¿Cuál te queda mejor?"
Cliente  →  "3:30 perfecto"
Bylo     →  "¡Listo! Te agendé para mañana martes 27/05 a las 3:30pm.
             Te mando recordatorio el día antes 🙌"
```

---

## Pantallas

### 💬 Conversación real por WhatsApp

El bot atiende, cotiza y agenda — en lenguaje natural, 24/7.

<img src="docs/images/chat-whatsapp.webp" alt="Conversación de WhatsApp con Bylo" width="380" />

---

### 📋 Panel de control

Vista general: conversaciones activas, citas próximas y clientes únicos en tiempo real.

<img src="docs/images/dashboard.png" alt="Dashboard de Bylo" width="900" />

---

### ⚙️ Configuración del negocio

Nombre, teléfono, país e instrucciones personalizadas para el bot.

<img src="docs/images/config-negocio.png" alt="Configuración del negocio" width="680" />

---

### 🛠️ Catálogo de servicios

Importación con IA — pegás una lista en cualquier formato y el bot la organiza solo.

<img src="docs/images/config-servicios.webp" alt="Catálogo de servicios" width="680" />

---

### 🕐 Horarios de atención

Toggle por día, apertura y cierre. El bot solo ofrece citas en horario activo.

<img src="docs/images/config-horarios.png" alt="Horarios de atención" width="680" />

---

## Características principales

### Para el cliente final
- Cotización instantánea por WhatsApp, sin descargar ninguna app
- Agendamiento en lenguaje natural ("mañana por la tarde")
- Recordatorio automático 24h antes de la cita

### Para el negocio
- **Dashboard en tiempo real** — cada nueva reserva aparece al instante
- **CRM integrado** — historial de cada cliente, cuántas veces ha venido, cuánto ha gastado
- **Programa de fidelidad** — puntos canjeables, notificaciones automáticas de recompensas
- **Calendario visual** — vista semanal, mover citas con un clic
- **Onboarding de 3 minutos** — nombre del negocio, servicios, horario y listo

### Económico por diseño
Gemini 1.5 Flash da **1,500 requests/día gratis** — suficiente para ~300 conversaciones diarias.
Con billing activo: ~$0.0002 por mensaje. **$10 duran ~6 meses** con 3 negocios activos.

---

## Stack tecnológico

| Capa | Tecnología | Por qué |
|---|---|---|
| Frontend + API | **Next.js 14** (App Router) + TypeScript | Full-stack en un solo repo, edge-ready |
| Base de datos + Auth | **Supabase** (PostgreSQL + RLS) | Auth gratis, realtime, RLS por negocio |
| IA conversacional | **Google Gemini 1.5 Flash** | 1,500 req/día gratis, function calling nativo |
| WhatsApp | **Kapso** (wrapper Meta Cloud API) | Sin pagar $15/mes de Meta directamente |
| Estilos | **Tailwind CSS** | Prototipado rápido |
| Deploy | **Vercel** | Preview URLs gratis, integración Next.js perfecta |

---

## Arquitectura del sistema

```
┌─────────────────────────────────────────────────────────┐
│                     WhatsApp (cliente)                  │
└──────────────────────────┬──────────────────────────────┘
                           │  mensaje entrante
                           ▼
┌─────────────────────────────────────────────────────────┐
│                    Kapso (Meta Cloud API)                │
└──────────────────────────┬──────────────────────────────┘
                           │  POST /api/webhook/whatsapp
                           ▼
┌─────────────────────────────────────────────────────────┐
│                   Next.js API Route                     │
│                                                         │
│  1. Identifica negocio por kapso_account_id             │
│  2. Upsert customer en Supabase                         │
│  3. Carga historial de conversación                     │
│  4. Carga catálogo de servicios + horarios              │
│  5. Llama a Gemini con function calling                 │
│                                                         │
│  Functions disponibles para el modelo:                  │
│   › get_available_slots(service, date_range)            │
│   › book_appointment(customer, service, slot)           │
│   › get_service_price(service)                          │
└──────────────────────────┬──────────────────────────────┘
                           │
            ┌──────────────┼──────────────┐
            ▼              ▼              ▼
       Supabase       Supabase        Kapso API
    (SELECT slots)  (INSERT appt)   (send reply)
```

---

## Inicio rápido

### Prerrequisitos

- Node.js >= 18.17.0
- Cuenta en [Supabase](https://supabase.com) (gratis)
- API key de [Google AI Studio](https://aistudio.google.com) (gratis, sin tarjeta)
- Cuenta en [Kapso](https://app.kapso.ai) con número de WhatsApp conectado

### Instalación

```bash
git clone https://github.com/jxsu404/bylo-app.git
cd bylo-app
npm install
cp .env.example .env.local
```

Editar `.env.local` con tus credenciales:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...        # ← nunca commitear

# Google Gemini (gratis en aistudio.google.com)
GOOGLE_API_KEY=AIza...
GEMINI_MODEL=gemini-1.5-flash

# Kapso (WhatsApp)
KAPSO_API_KEY=kap_...
KAPSO_BASE_URL=https://api.kapso.ai/v1
KAPSO_WEBHOOK_SECRET=bylo_...
```

### Base de datos

Ejecutar en el **SQL Editor de Supabase**, en orden:

```bash
supabase/migrations/0001_initial_schema.sql        # tablas base + RLS
supabase/migrations/0002_services_type.sql          # campo type en services
supabase/migrations/0003_appointments.sql           # tabla de citas
supabase/migrations/0004_business_customization.sql # descripción y foto del negocio
```

### Correr en desarrollo

```bash
npm run dev
# → http://localhost:3000
```

Para recibir mensajes reales de WhatsApp en local:

```bash
ngrok http 3000
# Pegar la URL HTTPS en Kapso → Webhook URL:
# https://xxxx.ngrok.io/api/webhook/whatsapp
```

---

## Estructura del proyecto

```
bylo-app/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── webhook/whatsapp/   ← Recibe mensajes de WhatsApp (Kapso)
│   │   │   ├── dashboard/          ← APIs del panel (conversaciones, citas)
│   │   │   └── settings/           ← CRUD configuración del negocio
│   │   ├── dashboard/
│   │   │   ├── page.tsx            ← Panel principal (conversaciones)
│   │   │   └── citas/              ← Gestión de citas agendadas
│   │   ├── onboarding/             ← Registro inicial del negocio
│   │   └── (auth)/                 ← Login / Signup
│   ├── lib/
│   │   ├── ai/
│   │   │   ├── gemini.ts           ← Cliente Gemini + function calling
│   │   │   └── prompts.ts          ← System prompt dinámico por negocio
│   │   ├── supabase/               ← Clientes server/browser + tipos DB
│   │   └── whatsapp/               ← Abstracción de la API de Kapso
│   └── types/                      ← Tipos TypeScript globales
├── supabase/
│   └── migrations/                 ← 4 SQLs, correr en orden
└── docs/                           ← Documentación detallada
```

---

## Comandos

```bash
npm run dev          # servidor de desarrollo en localhost:3000
npm run build        # build de producción
npm run lint         # ESLint
npm run type-check   # validación TypeScript
```

---

## Solución de problemas frecuentes

| Error | Causa | Solución |
|---|---|---|
| `Missing GOOGLE_API_KEY` | Key no configurada | Crear key en [aistudio.google.com](https://aistudio.google.com) |
| `429 Too Many Requests` | Límite de Gemini alcanzado | Crear nueva API key en proyecto nuevo |
| `relation "businesses" does not exist` | Migraciones no corridas | Ejecutar los 4 SQLs en Supabase en orden |
| Webhook 401 | Secret no coincide | Verificar `KAPSO_WEBHOOK_SECRET` con el de Kapso |
| Webhook 404 "business not found" | Negocio sin onboarding | Completar el onboarding del negocio |
| Bot no responde | Error en el modelo | Revisar logs: `[webhook] generateReply failed` |

---

## Documentación

- [`docs/SETUP.md`](docs/SETUP.md) — Setup completo paso a paso
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Decisiones de arquitectura y trade-offs
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Roadmap de desarrollo

---

## Roadmap

### v0.2 — Estabilización
- [ ] Tests de integración del webhook
- [ ] Rate limiting por negocio
- [ ] Notificaciones push al dashboard cuando llega una cita

### v0.3 — Multimodal
- [ ] Soporte para imágenes en WhatsApp (fotos de referencia de cortes)
- [ ] Catálogo visual de servicios

### v1.0 — Multi-tenant completo
- [ ] Panel de superadmin
- [ ] Planes y facturación
- [ ] Soporte para múltiples números por negocio

---

<div align="center">

<img src="docs/images/bylo-mark.png" alt="Bylo mark" height="32" />

<br/>

Bylo nació en el **Hackathon Costa Rica Tech Week 2026**

**v0.1.0** · Pre-MVP · Hecho con ☕ en Costa Rica

</div>

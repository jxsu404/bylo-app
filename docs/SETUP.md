# Setup — Bylo

Guía paso a paso para correr Bylo en local desde cero.

---

## 1. Supabase (base de datos)

1. Crear cuenta en [supabase.com](https://supabase.com) y crear un proyecto nuevo.
2. Dashboard del proyecto → **Settings → API** → copiar:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` ⚠️ nunca compartir
3. Ir a **SQL Editor** y ejecutar las migraciones **en este orden exacto**:

```
supabase/migrations/0001_initial_schema.sql        ← tablas principales + RLS
supabase/migrations/0002_services_type.sql          ← campo type en services
supabase/migrations/0003_appointments.sql           ← tabla de citas
supabase/migrations/0004_business_customization.sql ← descripción y foto del negocio
```

> Si ejecutás en orden incorrecto puede haber errores de foreign key. Siempre 0001 → 0002 → 0003 → 0004.

---

## 2. Google Gemini (IA conversacional)

Bylo usa **Google Gemini 1.5 Flash** — no usa Anthropic/Claude.

### Crear API key gratis (sin tarjeta)

1. Ir a [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Click **"Create API key"** → **"Create API key in new project"**
3. Darle un nombre (ej. `bylo-dev`)
4. Copiar la key → pegar en `.env.local` como `GOOGLE_API_KEY`

### Límites del free tier (Nivel 0, sin tarjeta)

| Modelo | Requests/día gratis | Equivale a |
|---|---|---|
| `gemini-1.5-flash` | 1,500 | ~300 conversaciones/día |
| `gemini-2.0-flash` | 200 | ~40 conversaciones/día |

El modelo configurado por defecto es `gemini-1.5-flash` — es el más generoso en free tier.

### ⚠️ Si ves error 429 "quota exhausted"

La quota diaria se agotó (pasa si hacés muchas pruebas en un día). Soluciones:
- **Rápido:** Crear nueva API key en un proyecto nuevo (pasos arriba) → pegar en `.env.local`
- **Largo plazo:** Activar billing en [console.cloud.google.com/billing](https://console.cloud.google.com/billing) → $0.0002 por mensaje, $10 duran ~6 meses con 3 clientes

### Costo estimado en desarrollo

Durante desarrollo se consumen más requests que en producción porque:
- Se prueba la misma conversación varias veces
- Bugs (ej. bot en loop) generan requests extras por cada mensaje de prueba
- Diagnósticos y tests directos a la API

En producción real con 3 negocios activos: ~$1.60/mes.

---

## 3. Kapso (WhatsApp)

1. Crear cuenta en [app.kapso.ai](https://app.kapso.ai)
2. Conectar un número de WhatsApp Business (requiere Meta Business Manager)
3. Panel de Kapso → **API Keys** → crear key → copiar a `KAPSO_API_KEY`
4. En Kapso, configurar el webhook URL:
   - **Local:** usar [ngrok](https://ngrok.com) → `https://xxx.ngrok.io/api/webhook/whatsapp`
   - **Producción:** `https://tu-dominio.vercel.app/api/webhook/whatsapp`
5. Copiar el `Webhook Secret` → `KAPSO_WEBHOOK_SECRET`
6. El `Phone Number ID` de Kapso se registra automáticamente en el onboarding de Bylo

---

## 4. Instalación local

```bash
# 1. Clonar
git clone https://github.com/jxsu404/bylo-app.git
cd bylo-app

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env.local
# Editar .env.local con los valores reales de los pasos anteriores

# 4. Correr en desarrollo
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000) → crear cuenta → completar onboarding del negocio.

---

## 5. Probar el bot localmente

Para que Kapso pueda enviar mensajes al servidor local necesitás ngrok:

```bash
# Terminal 1 — servidor
npm run dev

# Terminal 2 — túnel público
ngrok http 3000
```

1. Copiar la URL HTTPS de ngrok (ej. `https://abc123.ngrok.io`)
2. En el panel de Kapso, actualizar el webhook a: `https://abc123.ngrok.io/api/webhook/whatsapp`
3. Escribir al número de WhatsApp conectado desde cualquier celular
4. Ver los logs en Terminal 1:

```
[webhook] phoneNumberId: xxx | text: hola
[webhook] GOOGLE_API_KEY set: true | model: gemini-1.5-flash
[webhook] business found: Mi Negocio | bot_active: true
[webhook] AI reply: ¡Hola! Soy el asistente de...
[webhook] Message sent, id: xxx
```

---

## 6. Deploy a Vercel

1. Push del repo a GitHub
2. En [vercel.com](https://vercel.com) → **Add New Project** → importar el repo
3. Agregar todas las variables de `.env.example` en los Environment Variables de Vercel
4. Deploy
5. Actualizar el webhook en Kapso al dominio de producción

---

## Troubleshooting

| Error en terminal | Causa | Solución |
|---|---|---|
| `Missing GOOGLE_API_KEY` | Falta la variable en `.env.local` | Crear key en AI Studio y agregarla |
| `429 Too Many Requests` | Quota de Gemini agotada | Nueva key en proyecto nuevo |
| `Your prepayment credits are depleted` | Créditos prepagos de Google Cloud agotados | Activar billing o crear nueva key |
| `relation "businesses" does not exist` | Migraciones no ejecutadas | Correr los 4 SQLs en Supabase en orden |
| `[webhook] business not found` | `kapso_account_id` no está en DB | Completar el onboarding del negocio |
| Webhook devuelve 401 | `KAPSO_WEBHOOK_SECRET` incorrecto | Verificar que coincida con el de Kapso |
| Bot no responde (silencio) | Error de IA | Buscar `[webhook] generateReply failed` en los logs |
| Bot responde con fallback genérico | Error de IA atrapado | El bot manda un mensaje de disculpa, revisar logs para el error real |

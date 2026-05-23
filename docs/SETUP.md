# Setup — Bylo

Guía paso a paso para correr Bylo en local.

---

## 1. Supabase

1. Crear cuenta en [supabase.com](https://supabase.com) y crear un proyecto nuevo.
2. En el dashboard del proyecto, ir a **Settings → API** y copiar:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (⚠ secreto, no compartir)
3. Ir a **SQL Editor**, crear un nuevo query y ejecutar el contenido de:
   ```
   supabase/migrations/0001_initial_schema.sql
   ```
4. (Opcional) En **Authentication → Providers** habilitar Email (ya viene activo por defecto).

---

## 2. Anthropic / Claude

1. Crear cuenta en [console.anthropic.com](https://console.anthropic.com).
2. Cargar saldo (mínimo $5 alcanza para semanas de desarrollo).
3. **Settings → API Keys → Create Key** → copiar al `.env.local` como `ANTHROPIC_API_KEY`.
4. Confirmar que el modelo `claude-sonnet-4-6` está disponible (debería estar por defecto).

**Costo estimado en desarrollo:** ~$0.001 por mensaje. Con 1000 mensajes de prueba ≈ $1.

---

## 3. Kapso (WhatsApp)

1. Crear cuenta en [app.kapso.ai](https://app.kapso.ai).
2. Plan **Free** alcanza para arrancar (2,000 mensajes/mes, 1 número).
3. Conectar un número de WhatsApp Business (requiere cuenta de Meta Business Manager).
4. En el panel de Kapso ir a **API Keys** → crear key → copiar a `.env.local` como `KAPSO_API_KEY`.
5. Configurar el webhook URL apuntando a tu app:
   - Local: usar [ngrok](https://ngrok.com) (`ngrok http 3000`) → `https://xxx.ngrok.io/api/webhook/whatsapp`
   - Producción: `https://app.bylo.com/api/webhook/whatsapp`
6. Copiar el `Webhook Secret` que Kapso muestra al crearlo → `KAPSO_WEBHOOK_SECRET`.

---

## 4. Local development

```bash
# Clonar (si aplica)
cd "Project B.Y.L.O"

# Instalar dependencias
npm install

# Configurar env
cp .env.example .env.local
# Editar .env.local con las credenciales

# Correr en desarrollo
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000).

---

## 5. Probar el webhook localmente

1. En una terminal correr el dev server: `npm run dev`
2. En otra terminal correr ngrok: `ngrok http 3000`
3. Copiar la URL HTTPS de ngrok (ej. `https://abc123.ngrok.io`)
4. Actualizar el webhook en Kapso a `https://abc123.ngrok.io/api/webhook/whatsapp`
5. Desde un WhatsApp de prueba, escribir al número conectado a Kapso.
6. Ver logs en la terminal del dev server.

---

## 6. Deploy a producción

### Vercel

1. Push del repo a GitHub.
2. En [vercel.com](https://vercel.com) → **Add New Project** → importar el repo.
3. Agregar todas las variables de entorno desde `.env.example`.
4. Deploy.
5. Actualizar el webhook de Kapso al dominio de producción.

---

## Troubleshooting

| Problema | Solución |
|---|---|
| `Missing ANTHROPIC_API_KEY` | Crear `.env.local` con la key |
| `relation "businesses" does not exist` | Ejecutar la migración SQL en Supabase |
| Webhook devuelve 401 | Verificar que `KAPSO_WEBHOOK_SECRET` coincida con el configurado en Kapso |
| Webhook devuelve 404 "business not found" | El `kapso_account_id` en la DB no coincide con el del payload. Verificar onboarding |
| Claude devuelve respuestas raras | Revisar el system prompt generado en `src/lib/ai/prompts.ts` |

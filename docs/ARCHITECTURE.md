# Arquitectura — Bylo

## Diagrama de flujo

```
┌──────────────┐
│ Cliente WA   │  escribe mensaje
└──────┬───────┘
       ▼
┌─────────────────┐
│ Kapso Platform  │  ← wraps Meta Cloud API
└──────┬──────────┘
       │  webhook POST (signed)
       ▼
┌──────────────────────────────────────────┐
│ Next.js /api/webhook/whatsapp            │
│                                          │
│  1. Verifica firma HMAC                  │
│  2. Identifica negocio (kapso_account_id)│
│  3. Upsert customer                      │
│  4. Get/create conversation              │
│  5. Save inbound message                 │
│  6. Check escalation triggers            │
│  7. Build system prompt + history        │
│  8. Call Claude API                      │
│  9. Send reply via Kapso                 │
│  10. Save outbound message               │
└──────────────────────────────────────────┘
       │
       ▼
┌──────────────────┐
│ Supabase         │
│ - businesses     │
│ - services       │
│ - conversations  │
│ - messages       │
│ - customers      │
└──────┬───────────┘
       │  Realtime subscription
       ▼
┌──────────────────┐
│ Dashboard Web    │  Negocio ve conversaciones en vivo
└──────────────────┘
```

---

## Decisiones de diseño

### Por qué Next.js App Router

- Mismo repo para frontend + backend (API routes)
- Server components reducen JS al cliente
- Vercel = deploy en 1 click
- File-based routing simple

### Por qué Supabase

- Postgres real (no NoSQL como Firebase)
- Auth incluida (email, OAuth) sin construir
- Realtime sobre tablas → dashboard live sin polling
- Row Level Security para multi-tenant sin custom logic
- Tier gratis cubre los primeros 50 negocios

### Por qué Claude (no GPT)

- Mejor en español latinoamericano
- Sigue instrucciones de "no inventes" más confiablemente
- `claude-sonnet-4-6` tiene buen balance precio/calidad
- Para tagging asíncrono usaremos `claude-haiku-4-5` (más barato)

### Por qué Kapso (no Meta directo)

- Setup en 2 minutos vs. 2 semanas de aprobación
- Multi-tenant nativo (cada negocio conecta SU número)
- Webhook con queue automático (resilient ante caídas)
- Free tier 2,000 msg/mes alcanza para piloto

### Abstracción de WhatsApp

`src/lib/whatsapp/service.ts` es la única interfaz que el resto del código usa.
`src/lib/whatsapp/kapso.ts` es la implementación. Si migramos a Meta directo,
solo cambia `kapso.ts` (1 archivo).

---

## Multi-tenancy

Un negocio = una fila en `businesses`. Cada usuario de Bylo (auth.users) puede
tener N negocios. La columna `owner_id` linkea el dueño.

Tablas hijas (services, conversations, customers, etc.) tienen `business_id`.

**Row Level Security** garantiza que un dueño solo ve sus datos. El webhook
bypassa RLS usando `SUPABASE_SERVICE_ROLE_KEY` porque necesita escribir en
nombre del sistema (no del usuario).

---

## Costos estimados (por negocio activo / mes)

| Concepto | Costo |
|---|---|
| Claude API (~500 mensajes) | $1-3 |
| Kapso (compartido) | $0.10-0.30 prorrateado |
| Supabase (compartido) | $0.05-0.10 prorrateado |
| Vercel | $0 (Hobby tier) |
| **Total / negocio** | **~$2-4** |
| **Precio venta (plan Profesional)** | **~$37** |
| **Margen bruto** | **~90%** |

---

## Escalamiento futuro

V1 (0-100 negocios): stack actual sin cambios.

V2 (100-1000 negocios):
- Mover webhook a queue (Upstash QStash) para procesamiento asíncrono
- Cache de system prompts en Redis
- Vector store (pgvector) para FAQs grandes

V3 (1000+):
- Kapso Platform plan o migración a Meta Cloud API directo
- Multi-región Supabase
- CDN para assets estáticos

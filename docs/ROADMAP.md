# Roadmap — Bylo

Plan de desarrollo a 14 semanas para llegar de prototipo a MVP funcional con
clientes piloto reales.

---

## Fase 0 · Setup (Semana 0) ✅

- [x] Crear estructura inicial del proyecto
- [x] Configurar Next.js + TypeScript + Tailwind
- [x] Schema SQL inicial
- [x] Abstracciones de Claude y Kapso
- [x] Documentación de setup

---

## Fase 1 · Fundación técnica (Semanas 1–3)

**Objetivo:** El proyecto corre con auth, DB conectada y onboarding básico funcional.

- [ ] Conectar Supabase real, ejecutar migración
- [ ] Auth completo: signup, login, logout (Supabase Auth UI o custom)
- [ ] Middleware de protección de rutas (`/dashboard` requiere auth)
- [ ] Formulario de onboarding conectado a DB:
  - [ ] Paso 1: datos del negocio (nombre, teléfono, país)
  - [ ] Paso 2: servicios (CRUD dinámico)
  - [ ] Paso 3: horarios (toggle por día + horas)
- [ ] Página de confirmación con slug generado
- [ ] Deploy en Vercel con dominio (`bylo.app` o equivalente)

**Entregable:** Un usuario puede registrarse, crear su negocio completo y verlo en su dashboard.

---

## Fase 2 · WhatsApp + IA (Semanas 4–6)

**Objetivo:** El bot responde mensajes reales por WhatsApp con la info del negocio.

- [ ] Crear cuenta Kapso, conectar primer número de prueba
- [ ] Implementar flujo de conexión de WhatsApp desde el dashboard (setup link de Kapso)
- [ ] Webhook funcional end-to-end (ya esqueletado en `/api/webhook/whatsapp`)
- [ ] System prompt dinámico funcionando con datos reales
- [ ] Historial de conversación (últimos 10 mensajes) inyectado
- [ ] Escalación al humano cuando el bot detecta triggers
- [ ] Toggle "bot activo / pausado" desde dashboard
- [ ] Logs de mensajes en Supabase, todos los inbound y outbound

**Entregable:** Un negocio piloto puede activar su bot y recibir respuestas inteligentes en su WhatsApp real.

---

## Fase 3 · Dashboard real (Semanas 7–9)

**Objetivo:** El negocio gestiona todo desde el panel sin tocar la DB.

- [ ] Vista de conversaciones en tiempo real (Supabase Realtime)
- [ ] Detalle de conversación: ver todos los mensajes, escribir respuesta manual
- [ ] Toggle "tomar control" → cambia conversación a modo `human`
- [ ] Lista de clientes con perfil básico (visitas, último mensaje, tags)
- [ ] CRUD de servicios desde dashboard
- [ ] CRUD de FAQs desde dashboard
- [ ] Configuración de horarios editable
- [ ] Preview del bot (sandbox para probar prompts antes de activar)

**Entregable:** Un dueño nunca necesita pedirle ayuda al equipo técnico para gestionar su negocio.

---

## Fase 4 · Etiquetado + fidelización (Semanas 10–12)

**Objetivo:** Construir el diferenciador real de Bylo — memoria + reactivación.

- [ ] Tagging automático post-conversación (job con Claude Haiku)
- [ ] Almacenar tags en `customers.tags` (jsonb)
- [ ] Vista de cliente con tags visibles + historial
- [ ] Contador automático de visitas (incrementa al confirmar booking)
- [ ] Sistema de recompensas configurable (visitas → recompensa)
- [ ] Vista "clientes inactivos" en dashboard (X días sin venir)
- [ ] Botón "enviar recordatorio" → manda template aprobada via Kapso
- [ ] Tracking de respuesta del cliente al recordatorio

**Entregable:** Un negocio puede ver quiénes son sus clientes VIP, quiénes no han vuelto, y reactivarlos con un clic.

---

## Fase 5 · Polish + primeros clientes (Semanas 13–14)

**Objetivo:** Producto listo para 5 clientes piloto reales.

- [ ] QA exhaustivo con 3-5 cuentas reales de prueba
- [ ] Ajuste de prompts según feedback real
- [ ] Onboarding asistido (videollamada de 30 min con cada piloto)
- [ ] Página de pricing + form de contacto
- [ ] Landing actualizada con casos de uso reales
- [ ] Términos de servicio + Política de privacidad
- [ ] Monitoreo básico (logs centralizados, alertas)
- [ ] Plan B: dashboard de soporte interno para resolver issues sin código

**Entregable:** 3-5 negocios piloto activos con bots funcionando. Feedback semanal estructurado.

---

## V2 (después de validación · meses 4-6)

- Sistema de bookings real con calendario
- Integración con Google Calendar
- Cobro con Stripe / SINPE
- Métricas para el negocio (mensajes, conversiones, retención)
- Plantillas pre-aprobadas de outbound para promociones
- Multi-staff por negocio

---

## V3 (meses 7-12)

- Templates pre-configurados por vertical (barbería, manicure, vet, etc.)
- Sistema de referidos entre negocios
- API pública para integraciones (POS, contabilidad)
- Expansión a México y Colombia

---

## Métricas de éxito por fase

| Fase | Métrica |
|---|---|
| Fase 1 | 100% del flujo de onboarding completable sin errores |
| Fase 2 | Bot responde correctamente >80% de mensajes de prueba |
| Fase 3 | Dueño usa el dashboard sin requerir asistencia técnica |
| Fase 4 | Bot detecta correctamente >70% de tags automáticos |
| Fase 5 | 3 de 5 pilotos dicen "pagaría por esto" |

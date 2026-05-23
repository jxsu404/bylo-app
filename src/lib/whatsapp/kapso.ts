/**
 * Kapso client wrapper — endpoints reales según docs.kapso.ai
 *
 * Endpoints clave:
 *   Send text:  POST /meta/whatsapp/v24.0/{phoneNumberId}/messages
 *   Auth:       X-Api-Key header
 *   Webhook:    X-Webhook-Signature (HMAC SHA256 del raw body)
 */

import { createHmac, timingSafeEqual } from 'node:crypto';

const KAPSO_BASE_URL = process.env.KAPSO_BASE_URL ?? 'https://api.kapso.ai';
const KAPSO_API_KEY  = process.env.KAPSO_API_KEY;

if (!KAPSO_API_KEY && process.env.NODE_ENV === 'production') {
  console.warn('[kapso] Missing KAPSO_API_KEY — mensajes salientes desactivados');
}

// ─── Tipos del payload de webhook entrante ────────────────────────────────────

// Un evento individual dentro del array data[]
export interface KapsoInboundEvent {
  message: {
    id: string;                      // wamid.xxx — ID único del mensaje
    timestamp: string;               // Unix epoch string
    type: 'text' | 'image' | 'audio' | 'document' | 'video';
    from: string;                    // teléfono del cliente (sin +)
    text?: { body: string };         // solo en type === 'text'
    kapso?: {
      content?: string;              // texto plano del mensaje
    };
  };
  conversation: {
    id: string;
    phone_number: string;
    contact_name?: string;           // nombre del contacto (directo en conversation)
    kapso?: {
      contact_name?: string;
    };
  };
  phone_number_id: string;           // ID del número de WA del negocio → kapso_account_id
  is_new_conversation?: boolean;
}

// El payload completo que envía Kapso (batch wrapper)
export interface KapsoWebhookPayload {
  type: string;                      // 'whatsapp.message.received'
  batch: boolean;
  data: KapsoInboundEvent[];
  batch_info?: {
    size: number;
    window_ms: number;
    conversation_id: string;
  };
}

// Alias para retrocompatibilidad
export type KapsoInboundPayload = KapsoInboundEvent;

// ─── Helper HTTP ──────────────────────────────────────────────────────────────

async function kapsoRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${KAPSO_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': KAPSO_API_KEY ?? '',
      ...init.headers,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Kapso ${response.status} ${path}: ${body}`);
  }

  return response.json() as Promise<T>;
}

// ─── Enviar texto ─────────────────────────────────────────────────────────────

export async function sendText(params: {
  to: string;
  text: string;
  phoneNumberId: string;   // kapso_account_id del negocio
}): Promise<{ messages: [{ id: string }] }> {
  return kapsoRequest(`/meta/whatsapp/v24.0/${params.phoneNumberId}/messages`, {
    method: 'POST',
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: params.to,
      type: 'text',
      text: { body: params.text },
    }),
  });
}

// ─── Marcar como leído (typing indicator aproximado) ─────────────────────────

export async function markAsRead(params: {
  messageId: string;
  phoneNumberId: string;
}): Promise<void> {
  try {
    await kapsoRequest(`/meta/whatsapp/v24.0/${params.phoneNumberId}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        status: 'read',
        message_id: params.messageId,
      }),
    });
  } catch {
    // No crítico
  }
}

// ─── Verificación de firma de webhook ────────────────────────────────────────

export function verifyWebhookSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const secret = process.env.KAPSO_WEBHOOK_SECRET;
  if (!signature || !secret) return false;

  // Kapso envía la firma en X-Webhook-Signature
  // El valor puede venir como "sha256=abc..." o directamente "abc..."
  const rawSig = signature.startsWith('sha256=') ? signature.slice(7) : signature;

  const expected = createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  try {
    return timingSafeEqual(Buffer.from(rawSig, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}

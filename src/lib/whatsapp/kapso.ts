/**
 * Kapso client wrapper.
 * Abstrae la API de Kapso detrás de una interfaz simple para que migrar a
 * Meta Cloud API directo o a otro proveedor sea un cambio aislado.
 *
 * Docs: https://docs.kapso.ai
 */

const KAPSO_BASE_URL = process.env.KAPSO_BASE_URL || 'https://api.kapso.ai/v1';
const KAPSO_API_KEY = process.env.KAPSO_API_KEY;

if (!KAPSO_API_KEY && process.env.NODE_ENV === 'production') {
  console.warn('[kapso] Missing KAPSO_API_KEY — outbound disabled');
}

export interface SendTextParams {
  to: string;
  text: string;
  accountId?: string;
}

export interface KapsoInboundMessage {
  message_id: string;
  account_id: string;
  from: string;
  to: string;
  text: string;
  timestamp: string;
  type: 'text' | 'image' | 'audio' | 'document';
}

async function kapsoRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${KAPSO_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${KAPSO_API_KEY}`,
      ...init.headers,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Kapso API error ${response.status} on ${path}: ${body}`
    );
  }

  return response.json() as Promise<T>;
}

export async function sendText({
  to,
  text,
  accountId,
}: SendTextParams): Promise<{ message_id: string }> {
  return kapsoRequest('/messages', {
    method: 'POST',
    body: JSON.stringify({
      to,
      type: 'text',
      text: { body: text },
      ...(accountId ? { account_id: accountId } : {}),
    }),
  });
}

export async function sendTypingIndicator(
  to: string,
  accountId?: string
): Promise<void> {
  await kapsoRequest('/messages/typing', {
    method: 'POST',
    body: JSON.stringify({
      to,
      ...(accountId ? { account_id: accountId } : {}),
    }),
  });
}

/**
 * Verifica la firma del webhook para evitar requests falsificados.
 * Kapso firma con HMAC SHA-256 usando KAPSO_WEBHOOK_SECRET.
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string | null
): boolean {
  if (!signature || !process.env.KAPSO_WEBHOOK_SECRET) return false;

  const crypto = require('node:crypto');
  const expected = crypto
    .createHmac('sha256', process.env.KAPSO_WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected)
  );
}

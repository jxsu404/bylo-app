/**
 * WhatsApp service layer.
 * Esta es la abstracción que usa el resto de la app. NO importa Kapso
 * directamente desde fuera de este archivo — siempre pasar por aquí.
 * Si en V2 migramos a Meta Cloud API directo, solo cambia este archivo.
 */

import * as kapso from './kapso';

export interface OutboundMessage {
  to: string;
  text: string;
  businessAccountId?: string;
}

export interface InboundMessage {
  externalId: string;
  businessAccountId: string;
  fromPhone: string;
  toPhone: string;
  text: string;
  receivedAt: Date;
}

export async function sendMessage(message: OutboundMessage): Promise<string> {
  const result = await kapso.sendText({
    to: message.to,
    text: message.text,
    accountId: message.businessAccountId,
  });
  return result.message_id;
}

export async function showTyping(
  to: string,
  businessAccountId?: string
): Promise<void> {
  try {
    await kapso.sendTypingIndicator(to, businessAccountId);
  } catch (err) {
    // Typing es nice-to-have — no rompemos si falla
    console.warn('[whatsapp] typing indicator failed:', err);
  }
}

export function parseInboundWebhook(
  payload: kapso.KapsoInboundMessage
): InboundMessage {
  return {
    externalId: payload.message_id,
    businessAccountId: payload.account_id,
    fromPhone: payload.from,
    toPhone: payload.to,
    text: payload.text,
    receivedAt: new Date(payload.timestamp),
  };
}

export const verifyWebhookSignature = kapso.verifyWebhookSignature;

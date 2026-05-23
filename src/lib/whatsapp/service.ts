/**
 * WhatsApp service layer — abstracción sobre Kapso.
 * El resto de la app NUNCA importa kapso.ts directamente.
 */

import * as kapso from './kapso';
export type { KapsoInboundPayload, KapsoWebhookPayload } from './kapso';

export interface OutboundMessage {
  to: string;
  text: string;
  phoneNumberId: string;   // kapso_account_id del negocio
}

export interface InboundMessage {
  externalId: string;       // wamid del mensaje
  phoneNumberId: string;    // kapso_account_id → identifica el negocio
  fromPhone: string;        // teléfono del cliente
  text: string;             // texto del mensaje
  contactName?: string;     // nombre del contacto si Kapso lo conoce
  receivedAt: Date;
}

export async function sendMessage(msg: OutboundMessage): Promise<string> {
  const result = await kapso.sendText({
    to: msg.to,
    text: msg.text,
    phoneNumberId: msg.phoneNumberId,
  });
  return result.messages[0]?.id ?? '';
}

export async function showTyping(
  messageId: string,
  phoneNumberId: string
): Promise<void> {
  // Kapso no tiene endpoint de typing — marcamos como leído (efecto similar)
  await kapso.markAsRead({ messageId, phoneNumberId });
}

export function parseInboundWebhook(
  payload: kapso.KapsoInboundPayload
): InboundMessage {
  const text =
    payload.message.text?.body ??
    payload.message.kapso?.content ??
    '';

  return {
    externalId:    payload.message.id,
    phoneNumberId: payload.phone_number_id,
    fromPhone:     payload.message.from,
    text,
    contactName:   payload.conversation.contact_name ?? payload.conversation.kapso?.contact_name,
    receivedAt:    new Date(Number(payload.message.timestamp) * 1000),
  };
}

export const verifyWebhookSignature = kapso.verifyWebhookSignature;

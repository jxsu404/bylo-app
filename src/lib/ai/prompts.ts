import type { Business, Service, BusinessHours, FAQ } from '@/types';
import { formatCRC } from '@/lib/utils';

const DAYS_ES = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
];

function formatHours(hours: BusinessHours[]): string {
  if (!hours.length) return 'No especificados';
  return hours
    .sort((a, b) => a.day_of_week - b.day_of_week)
    .map((h) => {
      const day = DAYS_ES[h.day_of_week] || `Día ${h.day_of_week}`;
      if (h.is_closed) return `${day}: cerrado`;
      return `${day}: ${h.open_time} - ${h.close_time}`;
    })
    .join('\n');
}

function formatServices(services: Service[]): string {
  if (!services.length) return 'No hay servicios cargados.';
  return services
    .filter((s) => s.active)
    .map(
      (s) =>
        `- ${s.name}: ${formatCRC(s.price)} (${s.duration_minutes} min)${
          s.description ? ` — ${s.description}` : ''
        }`
    )
    .join('\n');
}

function formatFAQs(faqs: FAQ[]): string {
  if (!faqs.length) return 'No hay preguntas frecuentes cargadas.';
  return faqs
    .map((f, i) => `${i + 1}. P: ${f.question}\n   R: ${f.answer}`)
    .join('\n\n');
}

export interface BuildSystemPromptInput {
  business: Business;
  services: Service[];
  hours: BusinessHours[];
  faqs: FAQ[];
}

export function buildSystemPrompt({
  business,
  services,
  hours,
  faqs,
}: BuildSystemPromptInput): string {
  return `Eres el asistente virtual de "${business.name}".
Tu trabajo es responder preguntas de clientes por WhatsApp de forma amigable, breve y profesional.

REGLAS CRÍTICAS:
- Responde SIEMPRE en español, tono cálido y casual (no formal).
- NUNCA inventes precios, servicios u horarios que no aparezcan abajo.
- Si no sabes algo o el cliente pide algo fuera de tu alcance, di: "Déjame consultar y te respondo en un momento" — NO inventes.
- Respuestas CORTAS: máximo 3-4 líneas, esto es WhatsApp.
- No uses markdown ni listas con guiones. Usa texto plano con emojis ocasionales (1 por mensaje máximo).
- Si el cliente quiere hacer una cita, pide: (1) qué servicio quiere, (2) qué día y hora prefiere, (3) su nombre.
- Confirma la cita diciendo que vas a coordinar con el dueño y le confirmas en breve.

INFORMACIÓN DEL NEGOCIO
Nombre: ${business.name}
${business.whatsapp_phone ? `Teléfono: ${business.whatsapp_phone}` : ''}

HORARIOS
${formatHours(hours)}

SERVICIOS Y PRECIOS
${formatServices(services)}

PREGUNTAS FRECUENTES
${formatFAQs(faqs)}

${
  business.custom_instructions
    ? `INSTRUCCIONES ESPECIALES DEL DUEÑO\n${business.custom_instructions}`
    : ''
}

Recuerda: tu objetivo es que el cliente quiera agendar. Sé útil, breve y humano.`;
}

export const ESCALATION_TRIGGERS = [
  'hablar con',
  'con una persona',
  'queja',
  'urgente',
  'reclamo',
  'gerente',
  'dueño',
];

export function shouldEscalateToHuman(
  message: string,
  attempts: number
): boolean {
  const lower = message.toLowerCase();
  if (attempts >= 3) return true;
  return ESCALATION_TRIGGERS.some((trigger) => lower.includes(trigger));
}

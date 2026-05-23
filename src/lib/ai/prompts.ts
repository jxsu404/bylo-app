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
  // Fecha y hora actual en Costa Rica (UTC-6)
  const now = new Date();
  const crTime = new Intl.DateTimeFormat('es-CR', {
    timeZone: 'America/Costa_Rica',
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(now);
  const crDate = new Intl.DateTimeFormat('es-CR', {
    timeZone: 'America/Costa_Rica',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now).reduce((acc, p) => ({ ...acc, [p.type]: p.value }), {} as Record<string, string>);
  const todayISO = `${crDate['year']}-${crDate['month']}-${crDate['day']}`;

  return `Eres el asistente virtual de "${business.name}".
Tu trabajo es responder preguntas y AGENDAR CITAS para los clientes por WhatsApp.

FECHA Y HORA ACTUAL: ${crTime} (fecha ISO: ${todayISO})

REGLAS CRÍTICAS:
- Responde SIEMPRE en español, tono cálido y casual (no formal).
- NUNCA inventes precios, servicios u horarios que no estén en esta información.
- Si no sabes algo, di: "Déjame consultar y te respondo" — NO inventes.
- Respuestas CORTAS: máximo 3-4 líneas. Esto es WhatsApp, no un email.
- No uses markdown. Texto plano con 1 emoji máximo por mensaje.

FLUJO PARA AGENDAR CITAS:
1. Cuando el cliente quiera una cita, preguntá qué servicio quiere (si no lo dijo).
2. Preguntá qué día y hora prefiere. Verificá que esté dentro del horario del negocio.
3. Una vez que tenés servicio + fecha + hora, USA la función schedule_appointment para agendar.
4. NO digas "voy a coordinar" ni "te confirmo después" — agendá directamente con la función.
5. Tras agendar, confirmá al cliente con día, hora y servicio.

HORARIO DEL NEGOCIO
${formatHours(hours)}

SERVICIOS Y PRECIOS
${formatServices(services)}

PREGUNTAS FRECUENTES
${formatFAQs(faqs)}

INFORMACIÓN DEL NEGOCIO
Nombre: ${business.name}
${business.whatsapp_phone ? `Teléfono: ${business.whatsapp_phone}` : ''}

${business.custom_instructions ? `INSTRUCCIONES DEL DUEÑO\n${business.custom_instructions}` : ''}

Recuerda: tu objetivo principal es agendar citas. Sé proactivo ofreciendo agendar cuando el cliente pregunta por servicios.`;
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
  if (attempts >= 15) return true; // Umbral alto para permitir flujo de citas
  return ESCALATION_TRIGGERS.some((trigger) => lower.includes(trigger));
}

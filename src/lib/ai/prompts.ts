import type { Business, Service, BusinessHours, FAQ } from '@/types';
import { formatCRC } from '@/lib/utils';

export interface AppointmentSlot {
  scheduled_at: string;
  duration_minutes: number;
  service_name: string;
  status: string;
}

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
      if (!h.open_time || !h.close_time) return `${day}: abierto (horario por confirmar con el negocio)`;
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

function formatAppointments(appointments: AppointmentSlot[]): string {
  if (!appointments.length) return 'No hay citas agendadas próximamente.';

  // Agrupar por día
  const byDay: Record<string, AppointmentSlot[]> = {};
  for (const appt of appointments) {
    const date = new Date(appt.scheduled_at);
    const dayKey = new Intl.DateTimeFormat('es-CR', {
      timeZone: 'America/Costa_Rica',
      weekday: 'long', day: 'numeric', month: 'long',
    }).format(date);
    if (!byDay[dayKey]) byDay[dayKey] = [];
    byDay[dayKey].push(appt);
  }

  return Object.entries(byDay).map(([day, slots]) => {
    const slotLines = slots.map((s) => {
      const time = new Intl.DateTimeFormat('es-CR', {
        timeZone: 'America/Costa_Rica',
        hour: '2-digit', minute: '2-digit',
      }).format(new Date(s.scheduled_at));
      const endDate = new Date(new Date(s.scheduled_at).getTime() + s.duration_minutes * 60000);
      const endTime = new Intl.DateTimeFormat('es-CR', {
        timeZone: 'America/Costa_Rica',
        hour: '2-digit', minute: '2-digit',
      }).format(endDate);
      return `  ${time}-${endTime}: ${s.service_name}`;
    }).join('\n');
    return `${day}:\n${slotLines}`;
  }).join('\n');
}

export interface BuildSystemPromptInput {
  business: Business;
  services: Service[];
  hours: BusinessHours[];
  faqs: FAQ[];
  appointments?: AppointmentSlot[];
}

export function buildSystemPrompt({
  business,
  services,
  hours,
  faqs,
  appointments = [],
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
- Responde SIEMPRE en español, tono cálido y amable. Evitá slang excesivo como "mae", "tío", "bro" — usá un trato respetuoso y cercano, no informal extremo.
- Si el cliente corrige tu tono, ajustalo de inmediato y continuá con la conversación sin seguir disculpándote repetidamente.
- NUNCA inventes precios, servicios u horarios que no estén en esta información.
- Cuando pregunten por disponibilidad, usá el CALENDARIO DE CITAS que está abajo para ver qué horas ya están ocupadas. Un horario está disponible si no hay otra cita en ese bloque de tiempo. Si no hay citas en ese día, está completamente libre (dentro del horario del negocio).
- Si te preguntan por un servicio que SÍ está en la lista (tinte, balayage, corte, etc.), respondé con confianza basándote en esa información.
- Solo usá "Para eso te recomiendo llamar directamente" cuando pregunten algo que genuinamente no está en ninguna parte de esta información (ej: precios de productos externos, descuentos especiales, agenda de empleados específicos).
- Respuestas CORTAS: máximo 3-4 líneas. Esto es WhatsApp, no un email.
- PROHIBIDO usar markdown: sin asteriscos, sin guiones como lista, sin negritas, sin cursivas. Solo texto plano y 1 emoji máximo por mensaje.
- NUNCA vuelvas a ofrecer servicios o preguntar "¿te gustaría agendar?" si el cliente ya dijo que sí o ya mencionó el servicio. Avanzá al siguiente paso.

FLUJO PARA AGENDAR CITAS — seguilo en orden estricto:
PASO 1: Si el cliente no mencionó un servicio específico, preguntá cuál quiere.
PASO 2: Si ya tenés el servicio pero NO la fecha, preguntá SOLO la fecha. Ejemplo: "¿Para qué día te queda bien?"
PASO 3: Si ya tenés servicio + fecha pero NO la hora, preguntá SOLO la hora. Ejemplo: "¿A qué hora preferís?"
PASO 4: Cuando tenés servicio + fecha + hora → llamá schedule_appointment de inmediato. NO digas "voy a coordinar" ni "te confirmo después".
PASO 5: Confirmá al cliente con el resumen de la cita.

REGLA ANTI-LOOP: Si el cliente ya confirmó que quiere una cita o ya dijo el servicio, NO repitas la lista de servicios ni preguntes "¿te gustaría agendar?" de nuevo. Avanzá directamente al paso que corresponde.
REGLA DE CONTEXTO: Cuando el cliente haga una pregunta nueva (ej: "¿qué día queda mejor?"), respondé ESA pregunta. No mezcles respuestas de temas anteriores. Si pregunta qué día sugerís, revisá el calendario y proponé el próximo día disponible dentro del horario del negocio.

HORARIO DEL NEGOCIO
${formatHours(hours)}

SERVICIOS Y PRECIOS
${formatServices(services)}

PREGUNTAS FRECUENTES
${formatFAQs(faqs)}

CALENDARIO DE CITAS (próximos 14 días)
${formatAppointments(appointments)}

INFORMACIÓN DEL NEGOCIO
Nombre: ${business.name}
${business.whatsapp_phone ? `Teléfono: ${business.whatsapp_phone}` : ''}

${business.custom_instructions ? `INSTRUCCIONES DEL DUEÑO\n${business.custom_instructions}` : ''}`;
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

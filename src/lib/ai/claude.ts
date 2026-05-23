import { GoogleGenerativeAI, type Tool } from '@google/generative-ai';

function getClient(): GoogleGenerativeAI {
  const key = process.env.GOOGLE_API_KEY;
  if (!key) throw new Error('Missing GOOGLE_API_KEY environment variable');
  return new GoogleGenerativeAI(key);
}

export const CLAUDE_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AppointmentRequest {
  service_name: string;
  date: string;   // YYYY-MM-DD
  time: string;   // HH:MM
  notes?: string;
}

export interface GenerateReplyParams {
  systemPrompt: string;
  history: ChatTurn[];
  maxTokens?: number;
  onScheduleAppointment?: (args: AppointmentRequest) => Promise<{ success: boolean; confirmationMessage: string }>;
}

// Tool definition para agendar citas
const SCHEDULE_TOOL: Tool = {
  functionDeclarations: [
    {
      name: 'schedule_appointment',
      description: 'Agenda una cita para el cliente una vez que se tiene toda la información necesaria: servicio, fecha y hora.',
      parameters: {
        type: 'OBJECT' as const,
        properties: {
          service_name: {
            type: 'STRING' as const,
            description: 'Nombre del servicio que quiere el cliente (ej: "Corte de pelo", "Manicure")',
          },
          date: {
            type: 'STRING' as const,
            description: 'Fecha de la cita en formato YYYY-MM-DD (ej: "2026-05-25")',
          },
          time: {
            type: 'STRING' as const,
            description: 'Hora de la cita en formato HH:MM (ej: "10:00")',
          },
          notes: {
            type: 'STRING' as const,
            description: 'Notas adicionales del cliente (opcional)',
          },
        },
        required: ['service_name', 'date', 'time'],
      },
    },
  ],
};

export async function generateReply({
  systemPrompt,
  history,
  maxTokens = 350,
  onScheduleAppointment,
}: GenerateReplyParams): Promise<string> {
  const genAI = getClient();

  const tools = onScheduleAppointment ? [SCHEDULE_TOOL] : [];

  const model = genAI.getGenerativeModel({
    model: CLAUDE_MODEL,
    systemInstruction: systemPrompt,
    generationConfig: { maxOutputTokens: maxTokens },
    tools,
  });

  // Convertir historial al formato de Gemini
  const geminiHistory = history.slice(0, -1).map((turn) => ({
    role: turn.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: turn.content }],
  }));

  const lastMessage = history[history.length - 1]?.content ?? '';
  const chat = model.startChat({ history: geminiHistory });
  const result = await chat.sendMessage(lastMessage);

  // Verificar si Gemini quiere llamar una función
  const functionCall = result.response.candidates?.[0]?.content?.parts?.find(
    (p) => 'functionCall' in p
  );

  if (functionCall && 'functionCall' in functionCall && onScheduleAppointment) {
    const { name, args } = functionCall.functionCall as { name: string; args: AppointmentRequest };

    if (name === 'schedule_appointment') {
      // Ejecutar la función
      const toolResult = await onScheduleAppointment(args);

      // Enviar el resultado de la función de vuelta a Gemini para que genere la respuesta final
      const finalResult = await chat.sendMessage([
        {
          functionResponse: {
            name: 'schedule_appointment',
            response: toolResult,
          },
        },
      ]);

      return finalResult.response.text().trim();
    }
  }

  return result.response.text().trim();
}

import { GoogleGenerativeAI } from '@google/generative-ai';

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

export interface GenerateReplyParams {
  systemPrompt: string;
  history: ChatTurn[];
  maxTokens?: number;
}

export async function generateReply({
  systemPrompt,
  history,
  maxTokens = 300,
}: GenerateReplyParams): Promise<string> {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: CLAUDE_MODEL,
    systemInstruction: systemPrompt,
    generationConfig: { maxOutputTokens: maxTokens },
  });

  // Convertir historial al formato de Gemini
  const geminiHistory = history.slice(0, -1).map((turn) => ({
    role: turn.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: turn.content }],
  }));

  const lastMessage = history[history.length - 1]?.content ?? '';

  const chat = model.startChat({ history: geminiHistory });
  const result = await chat.sendMessage(lastMessage);
  return result.response.text().trim();
}

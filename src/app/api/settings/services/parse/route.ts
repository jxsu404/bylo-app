import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export async function POST(request: NextRequest) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { text } = await request.json();
  if (!text?.trim()) return NextResponse.json({ error: 'no text' }, { status: 400 });

  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);
  const model = genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    generationConfig: { responseMimeType: 'application/json' },
  });

  const prompt = `Analizá este texto con servicios de salón/peluquería y devolvé SOLO un JSON array.

Reglas:
- name: nombre limpio del servicio (string)
- price: precio como número entero en colones costarricenses. Si viene con ₡ o CRC usalo tal cual. Si viene en otro formato estimalo.
- duration_minutes: duración en minutos (integer). Si no está escrita, estimala: corte ~30, tinte ~90, keratina ~150, barba ~20, manicure ~45, etc.
- description: descripción corta del servicio (string, máximo 80 caracteres) o null si no hay
- type: "service" para servicios, "product" para productos físicos

Solo devolvé el JSON array sin texto adicional, sin markdown, sin explicaciones.

Texto:
${text}`;

  try {
    const result = await model.generateContent(prompt);
    const raw = result.response.text().trim();
    const services = JSON.parse(raw);
    if (!Array.isArray(services)) throw new Error('not an array');
    return NextResponse.json({ services });
  } catch (e) {
    console.error('[parse] Gemini parse failed:', e);
    return NextResponse.json({ error: 'No pude procesar el texto. Intentá con un formato más claro.' }, { status: 422 });
  }
}

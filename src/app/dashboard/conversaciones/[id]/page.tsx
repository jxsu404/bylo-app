'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface Conversation {
  id: string;
  status: 'bot' | 'human' | 'closed';
  customers: { name: string | null; phone: string } | null;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-CR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export default function ConversationPage({ params }: { params: { id: string } }) {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const supabase = createClient();

    async function load() {
      const [{ data: conv }, { data: msgs }] = await Promise.all([
        supabase
          .from('conversations')
          .select('id, status, customers(name, phone)')
          .eq('id', params.id)
          .single(),
        supabase
          .from('messages')
          .select('id, role, content, created_at')
          .eq('conversation_id', params.id)
          .order('created_at', { ascending: true }),
      ]);

      if (conv) setConversation(conv as unknown as Conversation);
      if (msgs) setMessages(msgs as Message[]);
      setLoading(false);
    }

    load();

    // Polling cada 3 segundos vía API (usa admin client, sin problemas de RLS)
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/conversations/${params.id}/messages`);
        if (!res.ok) return;
        const data = await res.json();
        setMessages(data.messages ?? []);
        setConversation((prev) =>
          prev ? { ...prev, status: data.status, customers: data.customer } : prev
        );
      } catch {
        // ignorar errores de red
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [params.id]);

  // Scroll al último mensaje
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendHumanMessage() {
    if (!inputText.trim() || sending) return;
    setSending(true);
    const text = inputText.trim();
    setInputText('');

    const res = await fetch(`/api/conversations/${params.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });

    if (!res.ok) {
      setInputText(text); // restaurar si falló
      alert('No se pudo enviar el mensaje.');
    }
    setSending(false);
    inputRef.current?.focus();
  }

  async function toggleStatus() {
    if (!conversation) return;
    setToggling(true);
    const supabase = createClient();
    const newStatus = conversation.status === 'bot' ? 'human' : 'bot';
    await supabase
      .from('conversations')
      .update({ status: newStatus })
      .eq('id', params.id);
    setConversation({ ...conversation, status: newStatus });
    setToggling(false);
  }

  async function closeConversation() {
    if (!conversation || !confirm('¿Cerrar esta conversación? El bot no responderá más en este hilo.')) return;
    const supabase = createClient();
    await supabase
      .from('conversations')
      .update({ status: 'closed' })
      .eq('id', params.id);
    setConversation({ ...conversation, status: 'closed' });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <span className="text-stone text-sm">Cargando…</span>
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <span className="text-stone text-sm">Conversación no encontrada.</span>
      </div>
    );
  }

  const customer = conversation.customers;
  const customerName = customer?.name ?? customer?.phone ?? 'Desconocido';

  // Agrupar mensajes por día
  const grouped: { date: string; messages: Message[] }[] = [];
  for (const msg of messages) {
    const date = formatDate(msg.created_at);
    const last = grouped[grouped.length - 1];
    if (last && last.date === date) {
      last.messages.push(msg);
    } else {
      grouped.push({ date, messages: [msg] });
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-mist">
      {/* Header */}
      <header className="border-b border-border bg-white sticky top-0 z-10">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-stone hover:text-ink text-sm">
              ← Volver
            </Link>
            <Link href="/dashboard">
              <Image src="/logo.png" alt="Bylo" width={60} height={20} />
            </Link>
          </div>

          <div className="flex items-center gap-4">
            {/* Info del cliente */}
            <div className="text-right">
              <p className="text-sm font-semibold">{customerName}</p>
              <p className="text-xs text-stone">{customer?.phone}</p>
            </div>

            {/* Toggle bot/humano */}
            <button
              onClick={toggleStatus}
              disabled={toggling || conversation.status === 'closed'}
              className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors disabled:opacity-50 ${
                conversation.status === 'bot'
                  ? 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100'
                  : conversation.status === 'human'
                  ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100'
                  : 'bg-gray-100 text-gray-500 border-gray-200'
              }`}
            >
              {toggling ? '…' : conversation.status === 'bot' ? '🤖 Bot activo — tomar control' : conversation.status === 'human' ? '👤 Modo humano — devolver al bot' : 'Cerrado'}
            </button>

            {/* Cerrar conversación */}
            {conversation.status !== 'closed' && (
              <button
                onClick={closeConversation}
                className="text-xs font-medium px-3 py-1.5 rounded-full border border-border text-stone hover:text-red-600 hover:border-red-300 transition-colors"
                title="Cerrar conversación"
              >
                ✕ Cerrar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mensajes */}
      <div className="flex-1 overflow-y-auto" style={{ paddingBottom: conversation.status === 'human' ? '120px' : '0' }}>
        <div className="mx-auto max-w-3xl px-6 py-8 space-y-6">
          {messages.length === 0 && (
            <p className="text-center text-stone text-sm">Sin mensajes aún.</p>
          )}

          {grouped.map((group) => (
            <div key={group.date} className="space-y-3">
              {/* Separador de fecha */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-stone capitalize">{group.date}</span>
                <div className="flex-1 h-px bg-border" />
              </div>

              {group.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                      msg.role === 'user'
                        ? 'bg-white border border-border text-ink rounded-tl-sm'
                        : 'bg-ink text-white rounded-tr-sm'
                    }`}
                  >
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                    <p className={`mt-1 text-xs ${msg.role === 'user' ? 'text-stone' : 'text-white/60'}`}>
                      {formatTime(msg.created_at)}
                      {msg.role === 'assistant' && ' · Bot'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>
      {/* Input humano — solo visible en modo human */}
      {conversation.status === 'human' && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-border px-4 py-3 z-10">
          <div className="mx-auto max-w-3xl flex items-end gap-3">
            <textarea
              ref={inputRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendHumanMessage();
                }
              }}
              placeholder="Escribí tu respuesta… (Enter para enviar, Shift+Enter para nueva línea)"
              rows={2}
              className="bylo-input flex-1 resize-none text-sm"
              disabled={sending}
            />
            <button
              onClick={sendHumanMessage}
              disabled={sending || !inputText.trim()}
              className="bylo-btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
            >
              {sending ? '…' : 'Enviar'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

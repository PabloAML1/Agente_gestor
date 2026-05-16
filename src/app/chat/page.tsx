"use client";

import { useState, useRef, useEffect } from "react";
import { ChatBubble, TypingIndicator } from "@/components/ChatBubble";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

interface ChatSession {
  id: string;
  title: string;
  updated_at: string;
}

// ═══ Preguntas rápidas organizadas por categoría ═══
const QUICK_PROMPTS = [
  {
    category: "Trello & Tareas",
    icon: "📋",
    color: "#7c5cfc",
    items: [
      "¿Cuáles son las tareas activas con sus responsables?",
      "¿Qué tareas están próximas a vencer esta semana?",
      "¿Cuál es el estado actual del sprint?",
      "¿Qué tarjetas de Trello están en progreso?",
    ],
  },
  {
    category: "GitHub & Código",
    icon: "💻",
    color: "#06d6a0",
    items: [
      "Resume los últimos commits del proyecto",
      "¿Qué pull requests se han realizado?",
      "¿Quién ha sido el desarrollador más activo?",
      "¿Qué cambios de código se hicieron esta semana?",
    ],
  },
  {
    category: "Presupuesto",
    icon: "💰",
    color: "#fbbf24",
    items: [
      "¿Cuál es el estado actual del presupuesto?",
      "¿Cuánto dinero queda disponible?",
      "¿Qué categoría tiene mayor gasto?",
      "¿El costo del proyecto está dentro de lo planeado?",
    ],
  },
  {
    category: "Alertas & Riesgos",
    icon: "🚨",
    color: "#ff6b6b",
    items: [
      "¿Hay alguna alerta activa en el proyecto?",
      "¿Existen riesgos o bloqueos identificados?",
      "¿Qué análisis de tipo alert existe?",
    ],
  },
  {
    category: "Reportes & Documentos",
    icon: "📄",
    color: "#a78bfa",
    items: [
      "¿Cuál fue el último reporte generado?",
      "¿Qué documentos PDF se han subido?",
      "Resume los archivos recientes del proyecto",
    ],
  },
];

export default function ChatPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "¡Hola! Soy **Khapiy**, tu asistente de gestión de proyectos. Puedo ayudarte a:\n\n• Consultar el estado de las **tarjetas de Trello**\n• Analizar **commits** y **PRs** de GitHub\n• Revisar **reportes** anteriores\n• Consultar el **presupuesto** del proyecto\n• Ver **documentos** y archivos subidos\n\n¿En qué puedo ayudarte?",
      timestamp: new Date().toLocaleTimeString("es", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showSessions, setShowSessions] = useState(false);
  const [showQuickPrompts, setShowQuickPrompts] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const quickPromptsRef = useRef<HTMLDivElement>(null);

  // Cargar sesiones al inicio
  useEffect(() => {
    fetch("/api/chat")
      .then((res) => res.json())
      .then((data) => setSessions(data.sessions || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Cerrar menú al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (quickPromptsRef.current && !quickPromptsRef.current.contains(e.target as Node)) {
        setShowQuickPrompts(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Cargar mensajes de una sesión
  const loadSession = async (sessionId: string) => {
    setActiveSessionId(sessionId);
    try {
      const res = await fetch(`/api/chat?session_id=${sessionId}`);
      const data = await res.json();
      const loaded: Message[] = (data.messages || []).map(
        (m: { id: string; role: "user" | "assistant"; content: string; created_at: string }) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: new Date(m.created_at).toLocaleTimeString("es", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        })
      );
      setMessages(loaded.length > 0 ? loaded : []);
      setShowSessions(false);
    } catch {
      // silently fail
    }
  };

  // Nueva conversación
  const newConversation = () => {
    setActiveSessionId(null);
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: "¡Nueva conversación! ¿En qué puedo ayudarte?",
        timestamp: new Date().toLocaleTimeString("es", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);
    setShowSessions(false);
  };

  const sendMessage = async (overrideMessage?: string) => {
    const messageText = overrideMessage || input.trim();
    if (!messageText || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageText,
      timestamp: new Date().toLocaleTimeString("es", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);
    setShowQuickPrompts(false);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage.content,
          session_id: activeSessionId,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const assistantContent =
          data.response || data.output || JSON.stringify(data);

        // Guardar session_id si es nuevo
        if (data.session_id && !activeSessionId) {
          setActiveSessionId(data.session_id);
          // Refrescar lista de sesiones
          fetch("/api/chat")
            .then((res) => res.json())
            .then((d) => setSessions(d.sessions || []))
            .catch(() => {});
        }

        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: assistantContent,
            timestamp: new Date().toLocaleTimeString("es", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: "⚠️ No pude conectarme al agente. Verifica que el workflow esté activo en n8n.",
            timestamp: new Date().toLocaleTimeString("es", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "⚠️ Error de conexión. Verifica que Docker esté corriendo.",
          timestamp: new Date().toLocaleTimeString("es", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex h-screen">
      {/* Sessions sidebar */}
      <div
        className="w-64 flex-shrink-0 flex flex-col"
        style={{
          background: "var(--bg-primary)",
          borderRight: "1px solid var(--border-subtle)",
          display: showSessions || sessions.length > 0 ? "flex" : "none",
        }}
      >
        <div className="p-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            Conversaciones
          </h3>
          <button
            onClick={newConversation}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-sm cursor-pointer transition-all hover:scale-110"
            style={{ background: "var(--gradient-brand)", color: "white" }}
          >
            +
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-2 space-y-1">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="group flex items-center gap-1 px-1 rounded-xl transition-all"
              style={{
                background:
                  activeSessionId === s.id ? "var(--bg-hover)" : "transparent",
              }}
            >
              <button
                onClick={() => loadSession(s.id)}
                className="flex-1 text-left px-2 py-2.5 text-xs cursor-pointer"
                style={{
                  color:
                    activeSessionId === s.id
                      ? "var(--khapiy-primary-light)"
                      : "var(--text-secondary)",
                }}
              >
                <p className="font-medium truncate">{s.title}</p>
                <p className="mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {new Date(s.updated_at).toLocaleDateString("es", {
                    day: "2-digit",
                    month: "short",
                  })}
                </p>
              </button>
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  if (!confirm("¿Eliminar esta conversación?")) return;
                  await fetch(`/api/chat?session_id=${s.id}`, { method: "DELETE" });
                  setSessions((prev) => prev.filter((x) => x.id !== s.id));
                  if (activeSessionId === s.id) newConversation();
                }}
                className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-lg flex items-center justify-center cursor-pointer transition-all hover:bg-red-500/20"
                style={{ color: "var(--text-muted)" }}
                title="Eliminar chat"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div
          className="px-8 py-5 flex items-center gap-3"
          style={{
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--bg-secondary)",
          }}
        >
          {sessions.length > 0 && (
            <button
              onClick={() => setShowSessions(!showSessions)}
              className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer xl:hidden"
              style={{ background: "var(--bg-card)" }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
          )}
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold"
            style={{ background: "var(--gradient-brand)" }}
          >
            K
          </div>
          <div>
            <h1 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
              Chat con Khapiy
            </h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {activeSessionId ? "Conversación guardada" : "Nueva conversación"}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>
              En línea
            </span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-8 py-6 space-y-4">
          {messages.map((msg) => (
            <ChatBubble
              key={msg.id}
              role={msg.role}
              content={msg.content}
              timestamp={msg.timestamp}
            />
          ))}
          {isLoading && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div
          className="px-8 py-4"
          style={{
            borderTop: "1px solid var(--border-subtle)",
            background: "var(--bg-secondary)",
          }}
        >
          <div
            className="flex items-center gap-3 px-4 py-2 rounded-2xl"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            {/* Quick prompts button */}
            <div className="quick-prompts-trigger" ref={quickPromptsRef}>
              <button
                onClick={() => setShowQuickPrompts(!showQuickPrompts)}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                style={{
                  background: showQuickPrompts ? "var(--bg-hover)" : "transparent",
                  color: showQuickPrompts ? "var(--khapiy-primary)" : "var(--text-muted)",
                }}
                title="Preguntas rápidas"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </button>

              {/* Quick prompts dropdown */}
              {showQuickPrompts && (
                <div className="quick-prompts-menu">
                  {QUICK_PROMPTS.map((group) => (
                    <div key={group.category}>
                      <div className="qp-category">
                        {group.icon} {group.category}
                      </div>
                      {group.items.map((prompt) => (
                        <button
                          key={prompt}
                          className="qp-item"
                          onClick={() => sendMessage(prompt)}
                        >
                          <div
                            className="qp-icon"
                            style={{ background: `${group.color}15`, color: group.color }}
                          >
                            {group.icon}
                          </div>
                          {prompt}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribe tu pregunta o usa ❓ para sugerencias..."
              disabled={isLoading}
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-gray-500"
              style={{ color: "var(--text-primary)" }}
              id="chat-input"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || isLoading}
              className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer disabled:opacity-30"
              style={{
                background: input.trim() ? "var(--gradient-brand)" : "var(--bg-card)",
              }}
              id="chat-send"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

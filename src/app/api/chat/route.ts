import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const N8N_URL = process.env.N8N_INTERNAL_URL || "http://localhost:5678";

// Keywords para búsqueda inteligente en Supabase
const KEYWORD_MAP: Record<string, { table: string; filter?: Record<string, string> }> = {
  trello: { table: "analyses", filter: { type: "trello" } },
  tarjeta: { table: "analyses", filter: { type: "trello" } },
  sprint: { table: "analyses", filter: { type: "trello" } },
  tarea: { table: "analyses", filter: { type: "trello" } },
  commit: { table: "code_reviews" },
  push: { table: "code_reviews", filter: { event_type: "push" } },
  pull_request: { table: "code_reviews", filter: { event_type: "pull_request" } },
  codigo: { table: "code_reviews" },
  reporte: { table: "reports" },
  semanal: { table: "reports" },
  riesgo: { table: "analyses", filter: { type: "alert" } },
  bloqueo: { table: "analyses", filter: { type: "alert" } },
  alerta: { table: "analyses", filter: { type: "alert" } },
  presupuesto: { table: "budget_records" },
  gasto: { table: "budget_records" },
  dinero: { table: "budget_records" },
  costo: { table: "budget_records" },
  financiero: { table: "budget_records" },
};

function extractKeywords(message: string): string[] {
  const words = message.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\s+/);
  return [...new Set(words.filter((w) => w in KEYWORD_MAP))];
}

async function fetchFromN8N(path: string, body: object) {
  const urls = [
    `${N8N_URL}/webhook/${path}`,
    `${N8N_URL}/webhook-test/${path}`,
  ];

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60000),
      });
      if (response.ok) return await response.json();
    } catch {
      continue;
    }
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, session_id } = body;

    const supabase = await createClient();

    // 1. Crear o reutilizar sesión
    let currentSessionId = session_id;
    if (!currentSessionId) {
      const title = message.substring(0, 50) + (message.length > 50 ? "..." : "");
      const { data: session } = await supabase
        .from("chat_sessions")
        .insert({ title })
        .select("id")
        .single();
      currentSessionId = session?.id;
    }

    // 2. Guardar mensaje del usuario
    if (currentSessionId) {
      const keywords = extractKeywords(message);
      await supabase.from("chat_messages").insert({
        session_id: currentSessionId,
        role: "user",
        content: message,
        keywords,
      });
    }

    // 3. Buscar contexto relevante en Supabase por keywords
    const keywords = extractKeywords(message);
    let supabaseContext = "";

    for (const keyword of keywords) {
      const config = KEYWORD_MAP[keyword];
      if (!config) continue;

      let query = supabase.from(config.table).select("*").order("created_at", { ascending: false }).limit(5);

      if (config.filter) {
        for (const [key, value] of Object.entries(config.filter)) {
          query = query.eq(key, value);
        }
      }

      const { data } = await query;
      if (data && data.length > 0) {
        supabaseContext += `\n[Datos de ${config.table}]: ${JSON.stringify(data)}`;
      }
    }

    // 4. Enviar a n8n con contexto de Supabase
    const n8nPayload = {
      message,
      supabase_context: supabaseContext || "Sin contexto adicional de Supabase.",
    };

    const n8nResponse = await fetchFromN8N("khapiy-chat", n8nPayload);

    const assistantContent = n8nResponse
      ? n8nResponse.response || n8nResponse.output || JSON.stringify(n8nResponse)
      : "⚠️ No pude conectarme al agente. Verifica que el workflow esté activo en n8n.";

    // 5. Guardar respuesta del agente
    if (currentSessionId) {
      await supabase.from("chat_messages").insert({
        session_id: currentSessionId,
        role: "assistant",
        content: assistantContent,
        keywords,
      });

      // Actualizar timestamp de la sesión
      await supabase
        .from("chat_sessions")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", currentSessionId);
    }

    return NextResponse.json({
      response: assistantContent,
      session_id: currentSessionId,
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { response: "Error procesando la solicitud." },
      { status: 500 }
    );
  }
}

// GET: Obtener sesiones o mensajes de una sesión
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("session_id");

    if (sessionId) {
      // Obtener mensajes de una sesión
      const { data: messages } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });

      return NextResponse.json({ messages: messages || [] });
    } else {
      // Obtener lista de sesiones
      const { data: sessions } = await supabase
        .from("chat_sessions")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(20);

      return NextResponse.json({ sessions: sessions || [] });
    }
  } catch {
    return NextResponse.json({ sessions: [], messages: [] });
  }
}

// DELETE: Eliminar una sesión y todos sus mensajes
export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("session_id");

    if (!sessionId) {
      return NextResponse.json(
        { error: "session_id requerido" },
        { status: 400 }
      );
    }

    // CASCADE borra los mensajes automáticamente
    const { error } = await supabase
      .from("chat_sessions")
      .delete()
      .eq("id", sessionId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Error eliminando la sesión" },
      { status: 500 }
    );
  }
}

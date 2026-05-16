import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const N8N_URL = process.env.N8N_INTERNAL_URL || "http://localhost:5678";

// ═══ Sistema de detección por RAÍCES (stems) ═══
// Cada entrada mapea una raíz de palabra a su tabla en Supabase.
// Si el mensaje del usuario contiene una palabra que EMPIECE con alguna raíz, se activa.
// Ej: "tareas" empieza con "tarea" ✓, "commits" empieza con "commit" ✓
const STEM_MAP: { stem: string; table: string; filter?: Record<string, string> }[] = [
  // Trello
  { stem: "trello", table: "trello_tasks" },
  { stem: "tarjeta", table: "trello_tasks" },
  { stem: "sprint", table: "trello_tasks" },
  { stem: "tarea", table: "trello_tasks" },
  { stem: "actividad", table: "trello_tasks" },
  { stem: "responsable", table: "trello_tasks" },
  { stem: "venc", table: "trello_tasks" },  // vencer, vencimiento, vencidas
  { stem: "pendiente", table: "trello_tasks" },
  { stem: "progreso", table: "trello_tasks" },
  { stem: "activa", table: "trello_tasks" },

  // Documentos/PDFs
  { stem: "documento", table: "project_documents" },
  { stem: "pdf", table: "project_documents" },
  { stem: "archivo", table: "project_documents" },
  { stem: "subido", table: "project_documents" },
  { stem: "subir", table: "project_documents" },

  // Código / GitHub
  { stem: "commit", table: "code_reviews" },
  { stem: "push", table: "code_reviews", filter: { event_type: "push" } },
  { stem: "pull", table: "code_reviews", filter: { event_type: "pull_request" } },
  { stem: "codigo", table: "code_reviews" },
  { stem: "github", table: "code_reviews" },
  { stem: "desarroll", table: "code_reviews" },  // desarrollador, desarrolladores, desarrollo
  { stem: "rama", table: "code_reviews" },
  { stem: "branch", table: "code_reviews" },
  { stem: "cambio", table: "code_reviews" },

  // Reportes
  { stem: "reporte", table: "reports" },
  { stem: "semanal", table: "reports" },
  { stem: "informe", table: "reports" },

  // Alertas y riesgos
  { stem: "riesgo", table: "analyses", filter: { type: "alert" } },
  { stem: "bloqueo", table: "analyses", filter: { type: "alert" } },
  { stem: "alerta", table: "analyses", filter: { type: "alert" } },
  { stem: "alert", table: "analyses", filter: { type: "alert" } },
  { stem: "analisis", table: "analyses" },

  // Presupuesto
  { stem: "presupuesto", table: "budget_records" },
  { stem: "gasto", table: "budget_records" },
  { stem: "dinero", table: "budget_records" },
  { stem: "costo", table: "budget_records" },
  { stem: "financ", table: "budget_records" }, // financiero, finanzas
  { stem: "planeado", table: "budget_records" },
];

function extractKeywords(message: string): { table: string; filter?: Record<string, string> }[] {
  const normalized = message.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const words = normalized.split(/\s+/);

  const matched = new Map<string, { table: string; filter?: Record<string, string> }>();

  for (const entry of STEM_MAP) {
    // Revisar si alguna palabra del mensaje empieza con la raíz
    const found = words.some(w => w.startsWith(entry.stem));
    if (found) {
      const key = entry.table + (entry.filter ? JSON.stringify(entry.filter) : "");
      if (!matched.has(key)) {
        matched.set(key, { table: entry.table, filter: entry.filter });
      }
    }
  }

  return [...matched.values()];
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

    // 2. Guardar mensaje del usuario con las raíces detectadas
    if (currentSessionId) {
      const normalized = message.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const words = normalized.split(/\s+/);
      const detectedStems = STEM_MAP.filter(e => words.some((w: string) => w.startsWith(e.stem))).map(e => e.stem);
      await supabase.from("chat_messages").insert({
        session_id: currentSessionId,
        role: "user",
        content: message,
        keywords: [...new Set(detectedStems)],
      });
    }

    // 3. Buscar contexto relevante en Supabase
    const tablesToQuery = extractKeywords(message);
    let supabaseContext = "";

    for (const config of tablesToQuery) {
      try {
        if (config.table === "code_reviews") {
          let query = supabase
            .from("code_reviews")
            .select("event_type, branch, author, commit_count, commit_messages, repo, created_at")
            .order("created_at", { ascending: false })
            .limit(5);

          if (config.filter) {
            for (const [key, value] of Object.entries(config.filter)) {
              query = query.eq(key, value);
            }
          }

          const { data } = await query;
          if (data && data.length > 0) {
            const summary = data.map((c) => (
              `• ${c.event_type.toUpperCase()} en rama "${c.branch}" por ${c.author} — ${c.commit_count} commit(s), repo: ${c.repo}, fecha: ${c.created_at}. Mensajes: ${(c.commit_messages || []).slice(0, 3).join("; ")}`
            )).join("\n");
            supabaseContext += `\n[Actividad de código reciente]:\n${summary}`;
          }

        } else if (config.table === "analyses") {
          let query = supabase
            .from("analyses")
            .select("type, title, summary, created_at")
            .order("created_at", { ascending: false })
            .limit(3);

          if (config.filter) {
            for (const [key, value] of Object.entries(config.filter)) {
              query = query.eq(key, value);
            }
          }

          const { data } = await query;
          if (data && data.length > 0) {
            const summary = data.map(a => {
              const truncated = a.summary.length > 400 ? a.summary.substring(0, 400) + "..." : a.summary;
              return `• [${a.type.toUpperCase()}] ${a.title} (${a.created_at}): ${truncated}`;
            }).join("\n");
            supabaseContext += `\n[Análisis recientes]:\n${summary}`;
          }

        } else if (config.table === "budget_records") {
          const { data } = await supabase
            .from("budget_records")
            .select("total_spent, total_budget, usage_percentage, analysis, categories, created_at")
            .order("created_at", { ascending: false })
            .limit(1);

          if (data && data.length > 0) {
            const b = data[0];
            const cats = (b.categories || []).map((c: { name: string; spent: number; budget: number }) => `${c.name}: $${c.spent}/$${c.budget}`).join(", ");
            supabaseContext += `\n[Presupuesto]: Gastado $${b.total_spent} de $${b.total_budget} (${b.usage_percentage}% usado, fecha: ${b.created_at}). Categorías: ${cats}`;
          }

        } else if (config.table === "reports") {
          const { data } = await supabase
            .from("reports")
            .select("title, type, highlights, pdf_url, created_at")
            .order("created_at", { ascending: false })
            .limit(3);

          if (data && data.length > 0) {
            const summary = data.map(r => `• ${r.title} (${r.type}, ${r.created_at})${r.pdf_url ? ` — PDF: ${r.pdf_url}` : ""}`).join("\n");
            supabaseContext += `\n[Reportes generados]:\n${summary}`;
          }
        } else if (config.table === "trello_tasks") {
          const { data } = await supabase
            .from("trello_tasks")
            .select("name, list_name, assignees, due_date, start_date, is_completed")
            .order("updated_at", { ascending: false })
            .limit(10);

          if (data && data.length > 0) {
            const summary = data.map(t => {
              const status = t.is_completed ? "✅ Completada" : `📋 ${t.list_name}`;
              const resp = (t.assignees || []).join(", ") || "Sin asignar";
              const vence = t.due_date ? new Date(t.due_date).toLocaleDateString() : "Sin fecha";
              return `• ${t.name} — ${status} | Responsables: ${resp} | Vence: ${vence}`;
            }).join("\n");
            supabaseContext += `\n[Tareas del proyecto (Trello)]:\n${summary}`;
          }
        } else if (config.table === "project_documents") {
          const { data } = await supabase
            .from("project_documents")
            .select("file_name, summary, key_points, uploaded_at")
            .order("uploaded_at", { ascending: false })
            .limit(5);

          if (data && data.length > 0) {
            const summary = data.map(d => `• ${d.file_name} (subido: ${new Date(d.uploaded_at).toLocaleDateString()}): ${d.summary}. Puntos clave: ${(d.key_points || []).join(", ")}`).join("\n");
            supabaseContext += `\n[Documentos del proyecto]:\n${summary}`;
          }
        }
      } catch {
        continue;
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
        keywords: tablesToQuery.map(t => t.table),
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

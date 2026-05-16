import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    const { data: reports } = await supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });

    const formatted = (reports || []).map((r) => ({
      id: r.id,
      title: r.title,
      date: new Date(r.created_at).toLocaleDateString("es", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      type: r.type,
      pages: r.pages,
      highlights: r.highlights || [],
      content: r.content || null,
      downloadUrl: r.pdf_url || null,
    }));

    return NextResponse.json({ reports: formatted });
  } catch {
    return NextResponse.json({ reports: [] });
  }
}

// Trigger report generation via n8n webhook
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const N8N_URL = process.env.N8N_INTERNAL_URL || "http://localhost:5678";
    const supabase = await createClient();

    // ══ Recopilar contexto del proyecto desde Supabase ══

    // 1. Último presupuesto
    const { data: budgetData } = await supabase
      .from("budget_records")
      .select("total_spent, total_budget, usage_percentage, analysis, categories")
      .order("created_at", { ascending: false })
      .limit(1);

    // 2. Últimas tareas de Trello
    const { data: tasksData } = await supabase
      .from("trello_tasks")
      .select("name, list_name, due_date, assignees, is_completed, start_date")
      .order("updated_at", { ascending: false })
      .limit(10);

    // 3. Últimos registros de código
    const { data: codeData } = await supabase
      .from("code_reviews")
      .select("event_type, branch, author, commit_count, commit_messages, ai_analysis, repo, created_at")
      .order("created_at", { ascending: false })
      .limit(10);

    // 4. Documentos recientes
    const { data: docsData } = await supabase
      .from("project_documents")
      .select("file_name, summary, key_points, uploaded_at")
      .order("uploaded_at", { ascending: false })
      .limit(5);

    // 5. Stats generales
    const { count: totalTasks } = await supabase
      .from("trello_tasks")
      .select("id", { count: "exact", head: true });

    const { count: totalCommits } = await supabase
      .from("code_reviews")
      .select("id", { count: "exact", head: true });

    const { count: totalChats } = await supabase
      .from("chat_sessions")
      .select("id", { count: "exact", head: true });

    // ══ Construir contexto para el reporte ══
    const projectContext = {
      resumen: {
        total_tareas: totalTasks || 0,
        total_commits: totalCommits || 0,
        total_consultas_chat: totalChats || 0,
      },
      presupuesto: budgetData?.[0] || null,
      tareas_trello: (tasksData || []).map((t) => ({
        nombre: t.name,
        estado: t.list_name,
        responsables: t.assignees,
        fecha_inicio: t.start_date,
        fecha_vencimiento: t.due_date,
        esta_completada: t.is_completed
      })),
      actividad_codigo: (codeData || []).map((c) => ({
        tipo: c.event_type,
        rama: c.branch,
        autor: c.author,
        commits: c.commit_count,
        mensajes: c.commit_messages?.slice(0, 3),
        analisis_ia: c.ai_analysis?.substring(0, 200),
        repo: c.repo,
        fecha: c.created_at,
      })),
      documentos_proyecto: (docsData || []).map((d) => ({
        archivo: d.file_name,
        resumen: d.summary,
        puntos_clave: d.key_points,
        fecha_subida: d.uploaded_at
      })),
    };

    // ══ Enviar a n8n con todo el contexto ══
    const payload = {
      ...body,
      project_context: JSON.stringify(projectContext, null, 2),
    };

    const urls = [
      `${N8N_URL}/webhook/reports`,
      `${N8N_URL}/webhook-test/reports`,
    ];

    for (const url of urls) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(120000),
        });
        if (response.ok) {
          const data = await response.json();
          return NextResponse.json({ success: true, data });
        }
      } catch {
        continue;
      }
    }

    return NextResponse.json(
      { error: "No se pudo conectar con n8n. Verifica que el workflow esté activo." },
      { status: 502 }
    );
  } catch (error) {
    console.error("Report generation error:", error);
    return NextResponse.json(
      { error: "Error generando reporte" },
      { status: 500 }
    );
  }
}

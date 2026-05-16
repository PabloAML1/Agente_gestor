import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    // ══ Consultas en paralelo ══
    const [
      analysesRes, codeRes, reportsRes, budgetRes,
      tasksRes, docsRes
    ] = await Promise.all([
      supabase.from("analyses").select("id, type, created_at"),
      supabase.from("code_reviews").select("id, event_type, created_at"),
      supabase.from("reports").select("id, created_at"),
      supabase.from("budget_records").select("id, total_spent, total_budget, usage_percentage, created_at").order("created_at", { ascending: false }).limit(1),
      supabase.from("trello_tasks").select("id, name, list_name, assignees, due_date, start_date, is_completed, url, updated_at").order("updated_at", { ascending: false }),
      supabase.from("project_documents").select("id, file_name, file_url, summary, uploaded_at").order("uploaded_at", { ascending: false }).limit(5),
    ]);

    const analyses = analysesRes.data || [];
    const codeReviews = codeRes.data || [];
    const allTasks = tasksRes.data || [];
    const documents = docsRes.data || [];
    const budget = budgetRes.data?.[0] || null;

    // ══ Procesar tareas ══
    const now = new Date();
    const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);

    const completedTasks = allTasks.filter(t => t.is_completed);
    const activeTasks = allTasks.filter(t => !t.is_completed);
    const dueSoonTasks = activeTasks.filter(t => t.due_date && new Date(t.due_date) <= in48h);

    // Agrupar activas por lista
    const tasksByList: Record<string, typeof allTasks> = {};
    for (const task of activeTasks) {
      const list = task.list_name || "Sin lista";
      if (!tasksByList[list]) tasksByList[list] = [];
      tasksByList[list].push(task);
    }

    // ══ Actividad reciente (timeline) ══
    const { data: recentAnalyses } = await supabase
      .from("analyses")
      .select("id, type, title, summary, created_at")
      .order("created_at", { ascending: false })
      .limit(5);

    const { data: recentCode } = await supabase
      .from("code_reviews")
      .select("id, event_type, branch, author, repo, created_at")
      .order("created_at", { ascending: false })
      .limit(3);

    const activity = [
      ...(recentAnalyses || []).map(a => ({
        id: a.id,
        rawDate: a.created_at,
        date: formatTimeAgo(a.created_at),
        type: a.type as "trello" | "github" | "report" | "alert",
        title: a.title,
        summary: truncateClean(a.summary, 100),
      })),
      ...(recentCode || []).map(c => ({
        id: c.id,
        rawDate: c.created_at,
        date: formatTimeAgo(c.created_at),
        type: "github" as const,
        title: `${c.event_type === "push" ? "Push" : "PR"} en ${c.branch} — ${c.repo}`,
        summary: `Por ${c.author}`,
      })),
    ]
      .sort((a, b) => new Date(b.rawDate).getTime() - new Date(a.rawDate).getTime())
      .slice(0, 6)
      .map(({ rawDate, ...rest }) => rest);

    return NextResponse.json({
      metrics: {
        totalTasks: allTasks.length,
        completedTasks: completedTasks.length,
        activeTasks: activeTasks.length,
        dueSoonTasks: dueSoonTasks.length,
        codeChanges: codeReviews.length,
        totalAnalyses: analyses.length,
      },
      budget,
      tasksByList,
      recentCompleted: completedTasks.slice(0, 5).map(t => ({
        id: t.id,
        name: t.name,
        assignees: t.assignees,
        url: t.url,
        list_name: t.list_name,
      })),
      documents: documents.map(d => ({
        id: d.id,
        file_name: d.file_name,
        file_url: d.file_url,
        summary: truncateClean(d.summary || "", 120),
        full_summary: d.summary || "",
        uploaded_at: d.uploaded_at,
      })),
      recentActivity: activity,
      agentStatus: {
        n8n: "online",
        gemini: "online",
        trello: allTasks.length > 0 ? "online" : "pending",
        github: codeReviews.length > 0 ? "online" : "pending",
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({
      metrics: { totalTasks: 0, completedTasks: 0, activeTasks: 0, dueSoonTasks: 0, codeChanges: 0, totalAnalyses: 0 },
      budget: null,
      tasksByList: {},
      recentCompleted: [],
      documents: [],
      recentActivity: [],
      agentStatus: { n8n: "online", gemini: "online", trello: "pending", github: "pending" },
    });
  }
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return `Hace ${diffMins}m`;
  if (diffHours < 24) return `Hace ${diffHours}h`;
  if (diffDays < 7) return `Hace ${diffDays}d`;
  return date.toLocaleDateString("es", { day: "2-digit", month: "short" });
}

/** Limpia markdown y trunca a N caracteres */
function truncateClean(text: string, maxLen: number): string {
  const clean = text
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/#{1,4}\s*/g, "")
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > maxLen ? clean.substring(0, maxLen) + "..." : clean;
}

import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    // Métricas reales desde Supabase
    const [analysesRes, codeRes, reportsRes, budgetRes] = await Promise.all([
      supabase.from("analyses").select("id, type, created_at"),
      supabase.from("code_reviews").select("id, event_type, created_at"),
      supabase.from("reports").select("id, created_at"),
      supabase.from("budget_records").select("id, created_at"),
    ]);

    const analyses = analysesRes.data || [];
    const codeReviews = codeRes.data || [];
    const reports = reportsRes.data || [];
    const budgets = budgetRes.data || [];

    // Alertas activas
    const dueSoonTasks = analyses.filter((a) => a.type === "alert").length;

    // ══ Actividad reciente (todas las fuentes con created_at real) ══

    const { data: recentAnalysesFull } = await supabase
      .from("analyses")
      .select("id, type, title, summary, created_at")
      .order("created_at", { ascending: false })
      .limit(5);

    const { data: recentCodeFull } = await supabase
      .from("code_reviews")
      .select("id, event_type, branch, author, repo, created_at")
      .order("created_at", { ascending: false })
      .limit(3);

    const { data: recentReportsFull } = await supabase
      .from("reports")
      .select("id, title, type, created_at")
      .order("created_at", { ascending: false })
      .limit(3);

    const { data: recentBudgetFull } = await supabase
      .from("budget_records")
      .select("id, total_spent, total_budget, usage_percentage, created_at")
      .order("created_at", { ascending: false })
      .limit(2);

    // Combinar y ordenar por fecha real
    const activity = [
      ...(recentAnalysesFull || []).map((a) => ({
        id: a.id,
        rawDate: a.created_at,
        date: formatTimeAgo(a.created_at),
        type: a.type as "trello" | "github" | "report" | "alert",
        title: a.title,
        summary: truncateClean(a.summary, 100),
      })),
      ...(recentCodeFull || []).map((c) => ({
        id: c.id,
        rawDate: c.created_at,
        date: formatTimeAgo(c.created_at),
        type: "github" as const,
        title: `${c.event_type === "push" ? "Push" : "PR"} en ${c.branch} — ${c.repo}`,
        summary: `Por ${c.author}`,
      })),
      ...(recentReportsFull || []).map((r) => ({
        id: r.id,
        rawDate: r.created_at,
        date: formatTimeAgo(r.created_at),
        type: "report" as const,
        title: r.title,
        summary: `Reporte ${r.type} generado`,
      })),
      ...(recentBudgetFull || []).map((b) => ({
        id: b.id,
        rawDate: b.created_at,
        date: formatTimeAgo(b.created_at),
        type: "alert" as const,
        title: `Análisis de presupuesto`,
        summary: `$${b.total_spent} de $${b.total_budget} (${b.usage_percentage}% usado)`,
      })),
    ]
      .sort((a, b) => new Date(b.rawDate).getTime() - new Date(a.rawDate).getTime())
      .slice(0, 8)
      .map(({ rawDate, ...rest }) => rest);

    return NextResponse.json({
      metrics: {
        trelloAnalyses: analyses.filter((a) => a.type === "trello").length,
        codeChanges: codeReviews.length,
        dueSoonTasks,
        totalAnalyses: analyses.length + codeReviews.length + reports.length + budgets.length,
      },
      recentActivity: activity,
      agentStatus: {
        n8n: "online",
        gemini: "online",
        qdrant: "online",
        trello: analyses.some((a) => a.type === "trello") ? "online" : "pending",
        slack: "online",
        github: codeReviews.length > 0 ? "online" : "pending",
        nextReview: "En 12h",
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({
      metrics: { trelloAnalyses: 0, codeChanges: 0, dueSoonTasks: 0, totalAnalyses: 0 },
      recentActivity: [],
      agentStatus: {
        n8n: "online", gemini: "online", qdrant: "unknown",
        trello: "pending", slack: "pending", github: "pending",
        nextReview: "Sin programar",
      },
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

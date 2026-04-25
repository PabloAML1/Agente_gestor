import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const type = searchParams.get("type");

    // Detalle individual
    if (id) {
      const { data } = await supabase
        .from("analyses")
        .select("*")
        .eq("id", id)
        .single();

      if (!data) {
        return NextResponse.json({ error: "No encontrado" }, { status: 404 });
      }
      return NextResponse.json({ analysis: data });
    }

    const offset = (page - 1) * limit;

    let query = supabase
      .from("analyses")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (type) {
      query = query.eq("type", type);
    }

    const { data: analyses, count } = await query;

    const entries = (analyses || []).map((a) => ({
      id: a.id,
      date: new Date(a.created_at).toLocaleString("es", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      type: a.type,
      title: a.title,
      summary: a.summary,
    }));

    // Stats globales
    const { data: allAnalyses } = await supabase
      .from("analyses")
      .select("type, created_at");

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisWeek = (allAnalyses || []).filter(
      (a) => new Date(a.created_at) >= weekAgo
    );

    return NextResponse.json({
      entries,
      stats: {
        total: allAnalyses?.length || 0,
        thisWeek: thisWeek.length,
        alerts: (allAnalyses || []).filter((a) => a.type === "alert").length,
        reports: (allAnalyses || []).filter((a) => a.type === "report").length,
      },
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch {
    return NextResponse.json({
      entries: [],
      stats: { total: 0, thisWeek: 0, alerts: 0, reports: 0 },
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });
  }
}

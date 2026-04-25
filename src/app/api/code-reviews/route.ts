import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const type = searchParams.get("type"); // push, pull_request, merge
    const id = searchParams.get("id"); // Para detalle individual

    // Detalle de un registro específico
    if (id) {
      const { data } = await supabase
        .from("code_reviews")
        .select("*")
        .eq("id", id)
        .single();

      if (!data) {
        return NextResponse.json({ error: "No encontrado" }, { status: 404 });
      }
      return NextResponse.json({ review: data });
    }

    // Lista paginada
    const offset = (page - 1) * limit;

    let query = supabase
      .from("code_reviews")
      .select("id, event_type, branch, author, commit_count, repo, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (type) {
      query = query.eq("event_type", type);
    }

    const { data: reviews, count } = await query;

    // Stats
    const { data: allReviews } = await supabase
      .from("code_reviews")
      .select("event_type");

    const stats = {
      total: allReviews?.length || 0,
      pushes: allReviews?.filter((r) => r.event_type === "push").length || 0,
      pullRequests: allReviews?.filter((r) => r.event_type === "pull_request").length || 0,
      merges: allReviews?.filter((r) => r.event_type === "merge").length || 0,
    };

    return NextResponse.json({
      reviews: reviews || [],
      stats,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch {
    return NextResponse.json({ reviews: [], stats: { total: 0, pushes: 0, pullRequests: 0, merges: 0 }, pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } });
  }
}

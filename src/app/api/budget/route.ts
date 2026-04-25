import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    // Detalle individual
    if (id) {
      const { data } = await supabase
        .from("budget_records")
        .select("*")
        .eq("id", id)
        .single();

      if (!data) {
        return NextResponse.json({ error: "No encontrado" }, { status: 404 });
      }
      return NextResponse.json({ record: data });
    }

    // Lista: último registro + historial
    const { data: records } = await supabase
      .from("budget_records")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);

    const latest = records && records.length > 0 ? records[0] : null;

    return NextResponse.json({
      latest,
      history: records || [],
    });
  } catch {
    return NextResponse.json({ latest: null, history: [] });
  }
}

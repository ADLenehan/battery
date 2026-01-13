import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/session";
import { createClient } from "@supabase/supabase-js";

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("Missing Supabase configuration");
  }
  return createClient(url, key);
}

export async function GET(request: Request) {
  try {
    const session = await requireSession();
    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);

    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
    const offset = parseInt(searchParams.get("offset") || "0");
    const eventType = searchParams.get("eventType");

    // Get user's organizations
    const { data: memberships } = await supabase
      .from("org_members")
      .select("organization_id")
      .eq("user_id", session.user.id);

    const orgIds = memberships?.map((m) => m.organization_id) || [];

    if (orgIds.length === 0) {
      return NextResponse.json({ events: [], total: 0 });
    }

    // Build query
    let query = supabase
      .from("audit_logs")
      .select(
        `
        *,
        user:users(email, first_name, last_name)
      `,
        { count: "exact" }
      )
      .in("organization_id", orgIds)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (eventType) {
      query = query.eq("event_type", eventType);
    }

    const { data: events, count, error } = await query;

    if (error) {
      console.error("Audit logs fetch error:", error);
      return NextResponse.json(
        { error: "Failed to fetch audit logs" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      events,
      total: count || 0,
      limit,
      offset,
    });
  } catch (error) {
    if ((error as Error).message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("Audit logs API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

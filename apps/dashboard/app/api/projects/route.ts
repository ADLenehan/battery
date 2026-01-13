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

export async function GET() {
  try {
    const session = await requireSession();
    const supabase = getSupabaseClient();

    // Get user's organization memberships
    const { data: memberships, error: membershipError } = await supabase
      .from("org_members")
      .select("organization_id")
      .eq("user_id", session.user.id);

    if (membershipError) {
      console.error("Membership fetch error:", membershipError);
      return NextResponse.json(
        { error: "Failed to fetch memberships" },
        { status: 500 }
      );
    }

    const orgIds = memberships?.map((m) => m.organization_id) || [];

    if (orgIds.length === 0) {
      return NextResponse.json({ projects: [] });
    }

    // Get projects for all user's organizations
    const { data: projects, error: projectsError } = await supabase
      .from("projects")
      .select(
        `
        *,
        organization:organizations(id, name, slug)
      `
      )
      .in("organization_id", orgIds)
      .order("updated_at", { ascending: false });

    if (projectsError) {
      console.error("Projects fetch error:", projectsError);
      return NextResponse.json(
        { error: "Failed to fetch projects" },
        { status: 500 }
      );
    }

    return NextResponse.json({ projects });
  } catch (error) {
    if ((error as Error).message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("Projects API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const supabase = getSupabaseClient();
    const body = await request.json();

    const { name, slug, organizationId } = body;

    if (!name || !slug || !organizationId) {
      return NextResponse.json(
        { error: "name, slug, and organizationId are required" },
        { status: 400 }
      );
    }

    // Verify user is a member of the organization
    const { data: membership } = await supabase
      .from("org_members")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("user_id", session.user.id)
      .single();

    if (!membership) {
      return NextResponse.json(
        { error: "Not a member of this organization" },
        { status: 403 }
      );
    }

    // Create the project
    const { data: project, error: createError } = await supabase
      .from("projects")
      .insert({
        name,
        slug,
        organization_id: organizationId,
      })
      .select()
      .single();

    if (createError) {
      if (createError.code === "23505") {
        return NextResponse.json(
          { error: "A project with this slug already exists" },
          { status: 409 }
        );
      }
      console.error("Project create error:", createError);
      return NextResponse.json(
        { error: "Failed to create project" },
        { status: 500 }
      );
    }

    // Log audit event
    await supabase.from("audit_logs").insert({
      organization_id: organizationId,
      user_id: session.user.id,
      event_type: "deployment",
      action: "created",
      resource_type: "project",
      resource_id: project.id,
      resource_name: name,
      details: `Project "${name}" created`,
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    if ((error as Error).message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("Projects API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

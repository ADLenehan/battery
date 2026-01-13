import { NextResponse } from "next/server";
import { clearSession, getSession } from "@/lib/auth/session";
import { createClient } from "@supabase/supabase-js";

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    return null;
  }
  return createClient(url, key);
}

export async function POST() {
  const session = await getSession();
  const supabase = getSupabaseClient();

  if (session && supabase) {
    await supabase.from("audit_logs").insert({
      user_id: session.user.id,
      event_type: "access",
      action: "logged_out",
      resource_type: "user",
      resource_name: session.user.email,
      details: "User logged out",
    });
  }

  await clearSession();

  return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/login`);
}

export async function GET() {
  return POST();
}

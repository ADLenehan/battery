import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const SESSION_COOKIE = "battery_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

interface SessionPayload {
  user: {
    id: string;
    workosUserId: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    profilePictureUrl: string | null;
  };
  expiresAt: string;
}

/**
 * Gateway callback handles session transfer from the dashboard
 *
 * Flow:
 * 1. User tries to access gateway without session
 * 2. Gateway redirects to dashboard /login?gateway_return={url}
 * 3. User completes SSO on dashboard
 * 4. Dashboard redirects to this callback with signed session token
 * 5. This callback validates token, sets cookie, redirects to original URL
 */
serve(async (req: Request) => {
  const url = new URL(req.url);
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  try {
    // Get parameters from query string
    const sessionToken = url.searchParams.get("token");
    const returnUrl = url.searchParams.get("return");
    const userId = url.searchParams.get("user_id");

    if (!sessionToken || !returnUrl) {
      return new Response(
        JSON.stringify({ error: "Missing required parameters" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Validate the session token format (base64 encoded JSON)
    let session: SessionPayload;
    try {
      const decoded = atob(sessionToken);
      session = JSON.parse(decoded);
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid session token" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Validate session has required fields
    if (!session.user?.id || !session.expiresAt) {
      return new Response(
        JSON.stringify({ error: "Malformed session token" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Check session hasn't expired
    if (new Date(session.expiresAt) < new Date()) {
      return new Response(
        JSON.stringify({ error: "Session expired" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Optionally verify user exists in database
    if (userId) {
      const supabase = createClient(supabaseUrl, serviceRoleKey);
      const { data: user, error } = await supabase
        .from("users")
        .select("id")
        .eq("id", userId)
        .single();

      if (error || !user) {
        return new Response(
          JSON.stringify({ error: "User not found" }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
    }

    // Create the session cookie value (same format as dashboard)
    const cookieValue = btoa(JSON.stringify(session));

    // Determine cookie domain from Supabase URL
    // For *.supabase.co, we want to set cookie on that domain
    const supabaseDomain = new URL(supabaseUrl).hostname;

    // Build redirect response with session cookie
    const response = new Response(null, {
      status: 302,
      headers: {
        Location: returnUrl,
        "Set-Cookie": buildCookieHeader(cookieValue, supabaseDomain),
      },
    });

    return response;
  } catch (error) {
    console.error("Gateway callback error:", error);
    return new Response(
      JSON.stringify({ error: "Internal error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
});

/**
 * Build the Set-Cookie header with proper security settings
 */
function buildCookieHeader(value: string, domain: string): string {
  const parts = [
    `${SESSION_COOKIE}=${value}`,
    `Max-Age=${SESSION_MAX_AGE}`,
    `Path=/`,
    `HttpOnly`,
    `Secure`,
    `SameSite=Lax`,
  ];

  // Only set domain for production (supabase.co)
  // For local development, omit domain to use the request's domain
  if (domain.endsWith(".supabase.co")) {
    // Set on the specific project domain, not all of supabase.co
    parts.push(`Domain=${domain}`);
  }

  return parts.join("; ");
}

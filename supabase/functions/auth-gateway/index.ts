import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const SESSION_COOKIE = "battery_session";

interface Session {
  user: {
    id: string;
    workosUserId: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  };
  expiresAt: string;
}

interface ProjectInfo {
  id: string;
  organization_id: string;
  vercel_deployment_url: string;
  gateway_enabled: boolean;
  public_access: boolean;
}

/**
 * Parse session cookie and validate it
 */
function parseSession(cookieHeader: string | null): Session | null {
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";").reduce((acc, cookie) => {
    const [key, value] = cookie.trim().split("=");
    if (key && value) acc[key] = value;
    return acc;
  }, {} as Record<string, string>);

  const sessionCookie = cookies[SESSION_COOKIE];
  if (!sessionCookie) return null;

  try {
    const decoded = atob(sessionCookie);
    const session = JSON.parse(decoded) as Session;

    // Check expiration
    if (new Date(session.expiresAt) < new Date()) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

/**
 * Build the login redirect URL
 */
function buildLoginRedirect(
  dashboardUrl: string,
  returnUrl: string
): string {
  const loginUrl = new URL("/login", dashboardUrl);
  loginUrl.searchParams.set("gateway_return", returnUrl);
  return loginUrl.toString();
}

/**
 * Filter headers for proxying - remove hop-by-hop and internal headers
 */
function filterProxyHeaders(headers: Headers): Headers {
  const filtered = new Headers();
  const skipHeaders = new Set([
    "host",
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailers",
    "transfer-encoding",
    "upgrade",
    "cookie", // We'll handle cookies separately
  ]);

  headers.forEach((value, key) => {
    if (!skipHeaders.has(key.toLowerCase())) {
      filtered.set(key, value);
    }
  });

  return filtered;
}

serve(async (req: Request) => {
  const url = new URL(req.url);
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const dashboardUrl = Deno.env.get("BATTERY_DASHBOARD_URL") || "https://battery-dashboard.vercel.app";

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, Cookie",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  try {
    // Extract project ID from path: /auth-gateway/{projectId}/...
    const pathMatch = url.pathname.match(/^\/auth-gateway\/([^/]+)(\/.*)?$/);
    if (!pathMatch) {
      return new Response(
        JSON.stringify({ error: "Invalid gateway path" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const projectId = pathMatch[1];
    const proxyPath = pathMatch[2] || "/";

    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Fetch project info
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, organization_id, vercel_deployment_url, gateway_enabled, public_access")
      .eq("id", projectId)
      .single();

    if (projectError || !project) {
      return new Response(
        JSON.stringify({ error: "Project not found" }),
        {
          status: 404,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const projectInfo = project as ProjectInfo;

    // Check if gateway is enabled
    if (!projectInfo.gateway_enabled) {
      // Gateway disabled - redirect directly to Vercel URL
      if (projectInfo.vercel_deployment_url) {
        return Response.redirect(projectInfo.vercel_deployment_url, 302);
      }
      return new Response(
        JSON.stringify({ error: "Deployment not available" }),
        {
          status: 503,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Check for public access
    if (projectInfo.public_access) {
      // Public access enabled - proxy without auth
      return proxyToVercel(req, projectInfo, proxyPath, supabase, projectId);
    }

    // Parse and validate session
    const session = parseSession(req.headers.get("cookie"));

    if (!session) {
      // No valid session - redirect to login
      const returnUrl = req.url;
      const loginRedirect = buildLoginRedirect(dashboardUrl, returnUrl);
      return Response.redirect(loginRedirect, 302);
    }

    // Validate user has access to this project (org membership check)
    const { data: hasAccess } = await supabase.rpc("user_has_project_access", {
      p_user_id: session.user.id,
      p_project_id: projectId,
    });

    if (!hasAccess) {
      return new Response(
        JSON.stringify({
          error: "Access denied",
          message: "You do not have access to this application. Please contact your organization administrator."
        }),
        {
          status: 403,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Valid session with access - proxy to Vercel
    return proxyToVercel(req, projectInfo, proxyPath, supabase, projectId);
  } catch (error) {
    console.error("Gateway error:", error);
    return new Response(
      JSON.stringify({ error: "Internal gateway error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
});

/**
 * Proxy request to the Vercel deployment
 */
async function proxyToVercel(
  req: Request,
  project: ProjectInfo,
  path: string,
  supabase: ReturnType<typeof createClient>,
  projectId: string
): Promise<Response> {
  if (!project.vercel_deployment_url) {
    return new Response(
      JSON.stringify({ error: "Deployment URL not configured" }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  // Get bypass secret from vault
  let bypassSecret: string | null = null;
  try {
    const { data } = await supabase.rpc("get_bypass_secret", {
      p_project_id: projectId,
    });
    bypassSecret = data;
  } catch (error) {
    console.warn("Could not fetch bypass secret:", error);
  }

  // Build target URL
  const targetUrl = new URL(path, project.vercel_deployment_url);

  // Copy query parameters
  const originalUrl = new URL(req.url);
  originalUrl.searchParams.forEach((value, key) => {
    targetUrl.searchParams.set(key, value);
  });

  // Prepare headers for proxying
  const proxyHeaders = filterProxyHeaders(req.headers);

  // Add bypass header if we have a secret
  if (bypassSecret) {
    proxyHeaders.set("x-vercel-protection-bypass", bypassSecret);
  }

  // Forward the request
  const proxyRequest = new Request(targetUrl.toString(), {
    method: req.method,
    headers: proxyHeaders,
    body: req.body,
    redirect: "manual", // Handle redirects ourselves
  });

  try {
    const response = await fetch(proxyRequest);

    // Create response headers, filtering out hop-by-hop headers
    const responseHeaders = new Headers();
    response.headers.forEach((value, key) => {
      const skipHeaders = new Set([
        "transfer-encoding",
        "connection",
        "keep-alive",
      ]);
      if (!skipHeaders.has(key.toLowerCase())) {
        responseHeaders.set(key, value);
      }
    });

    // Handle redirects from the proxied app
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (location) {
        // Rewrite redirect to go through gateway
        const redirectUrl = new URL(location, project.vercel_deployment_url);
        if (redirectUrl.origin === new URL(project.vercel_deployment_url).origin) {
          // Internal redirect - rewrite to gateway URL
          const originalUrl = new URL(req.url);
          const gatewayRedirect = new URL(originalUrl.origin);
          gatewayRedirect.pathname = `/auth-gateway/${projectId}${redirectUrl.pathname}`;
          gatewayRedirect.search = redirectUrl.search;
          responseHeaders.set("location", gatewayRedirect.toString());
        }
      }
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Proxy error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to reach deployment" }),
      {
        status: 502,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

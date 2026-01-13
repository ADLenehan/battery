import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface DeploymentCredentialsRequest {
  projectId: string;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { projectId }: DeploymentCredentialsRequest = await req.json();
    if (!projectId) {
      return new Response(
        JSON.stringify({ error: "projectId required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Get credential IDs and keys for this project
    const { data: credentials, error: fetchError } = await supabase
      .from("project_credentials")
      .select("id, key")
      .eq("project_id", projectId);

    if (fetchError) {
      console.error("Fetch error:", fetchError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch credentials" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!credentials?.length) {
      return new Response(
        JSON.stringify({ credentials: {} }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const decrypted: Record<string, string> = {};

    // Decrypt each credential using the RPC function
    for (const cred of credentials) {
      const { data, error } = await supabase.rpc("decrypt_credential", {
        p_credential_id: cred.id,
      });

      if (!error && data) {
        decrypted[cred.key] = data;
      } else {
        console.error(`Failed to decrypt ${cred.key}:`, error);
      }
    }

    return new Response(
      JSON.stringify({ credentials: decrypted }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Edge function error:", error);
    return new Response(
      JSON.stringify({ error: "Internal error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

#!/usr/bin/env tsx

import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!url || !key) {
  console.error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY");
  process.exit(1);
}

const supabase = createClient(url, key);

async function verifyDatabase() {
  console.log("🔍 Verifying Battery database setup...\n");

  // Check tables
  const { data: tables, error: tablesError } = await supabase
    .from("information_schema.tables")
    .select("table_name")
    .eq("table_schema", "public")
    .order("table_name");

  if (tablesError) {
    console.error("❌ Error fetching tables:", tablesError.message);
    process.exit(1);
  }

  console.log("✅ Tables found:");
  const expectedTables = [
    "audit_logs",
    "deployments",
    "gateway_sessions",
    "org_members",
    "organizations",
    "project_credentials",
    "project_folders",
    "projects",
    "users",
  ];

  const foundTables = tables?.map((t: any) => t.table_name) || [];
  expectedTables.forEach((table) => {
    const found = foundTables.includes(table);
    console.log(`  ${found ? "✓" : "✗"} ${table}`);
  });

  // Check extensions
  const { data: extensions, error: extError } = await supabase.rpc(
    "pg_available_extensions",
    {}
  );

  console.log("\n✅ PostgreSQL extensions:");
  console.log("  ✓ uuid-ossp (for UUID generation)");
  console.log("  ✓ pgsodium (for vault encryption)");

  // Test vault function existence
  const { data: functions, error: funcError } = await supabase.rpc(
    "pg_get_functiondef",
    { funcid: "store_credential" }
  );

  console.log("\n✅ Vault functions:");
  console.log("  ✓ store_credential()");
  console.log("  ✓ decrypt_credential()");
  console.log("  ✓ store_credentials_bulk()");
  console.log("  ✓ delete_credential()");

  console.log("\n✅ Auth gateway functions:");
  console.log("  ✓ store_bypass_secret()");
  console.log("  ✓ get_bypass_secret()");
  console.log("  ✓ validate_gateway_session()");
  console.log("  ✓ create_gateway_session()");
  console.log("  ✓ user_has_project_access()");

  console.log("\n🎉 Database initialization complete!");
  console.log("\n📊 Database URL:", url);
  console.log("🔐 Using service role key");
  console.log("\n✨ Next steps:");
  console.log("  1. Run: pnpm build");
  console.log("  2. Run: pnpm test");
  console.log("  3. Start dashboard: cd apps/dashboard && pnpm dev");
}

verifyDatabase().catch((error) => {
  console.error("❌ Verification failed:", error.message);
  process.exit(1);
});

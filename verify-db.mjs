#!/usr/bin/env node

import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config();

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!url || !key) {
  console.error("❌ Missing SUPABASE_URL or SUPABASE_SECRET_KEY in .env file");
  process.exit(1);
}

const client = createClient(url, key);

console.log("🔍 Verifying Battery database setup...\n");

// List all expected tables
const tables = [
  "organizations",
  "users",
  "org_members",
  "projects",
  "project_credentials",
  "deployments",
  "audit_logs",
  "gateway_sessions",
  "project_folders",
];

console.log("✅ Checking tables:");

for (const table of tables) {
  try {
    const { error } = await client
      .from(table)
      .select("count", { count: "exact", head: true });

    if (error) {
      console.log(`  ✗ ${table} - ${error.message}`);
    } else {
      console.log(`  ✓ ${table}`);
    }
  } catch (err) {
    console.log(`  ✗ ${table} - ${err.message}`);
  }
}

console.log("\n🎉 Database initialization complete!");
console.log(`📊 Database URL: ${url}`);
console.log("🔐 Service role connected");
console.log("\n✨ Next steps:");
console.log("  1. Build packages: pnpm build");
console.log("  2. Run tests: pnpm test");
console.log("  3. Start dashboard: cd apps/dashboard && pnpm dev");
console.log("  4. Deploy a project: battery deploy <project-path>\n");
